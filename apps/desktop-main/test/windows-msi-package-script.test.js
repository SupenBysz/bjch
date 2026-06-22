'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

test('windows MSI package script closes running client before install and keeps launch checkbox optional', async () => {
  const repoRoot = path.resolve(__dirname, '../../..');
  const tempRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'kt4-msi-package-script-'));
  const fakeBinDir = path.join(tempRoot, 'bin');
  const sourceDir = path.join(tempRoot, 'release', 'bjch-win32-x64');

  try {
    await fsp.mkdir(fakeBinDir, { recursive: true });
    await fsp.mkdir(sourceDir, { recursive: true });
    await fsp.writeFile(path.join(tempRoot, 'package.json'), `${JSON.stringify({ version: '4.3.2' })}\n`);
    await fsp.writeFile(path.join(sourceDir, 'bjch.exe'), 'fake executable');

    const fakeWixlPath = path.join(fakeBinDir, process.platform === 'win32' ? 'wixl.cmd' : 'wixl');
    const fakeWixlScript = process.platform === 'win32'
      ? [
          '@echo off',
          'setlocal enabledelayedexpansion',
          'set "out="',
          ':loop',
          'if "%~1"=="" goto done',
          'if "%~1"=="-o" (',
          '  shift',
          '  set "out=%~1"',
          ')',
          'shift',
          'goto loop',
          ':done',
          'if "!out!"=="" for %%F in (*.wxs) do set "out=%%~dpnF.msi"',
          'if "!out!"=="" exit /b 2',
          'echo fake msi>"!out!"',
          'exit /b 0'
        ].join('\r\n')
      : [
          '#!/usr/bin/env bash',
          'out=""',
          'while [ "$#" -gt 0 ]; do',
          '  if [ "$1" = "-o" ]; then shift; out="$1"; fi',
          '  shift || true',
          'done',
          '[ -n "$out" ] || exit 2',
          'mkdir -p "$(dirname "$out")"',
          'printf "fake msi" > "$out"',
          'exit 0'
        ].join('\n');
    await fsp.writeFile(fakeWixlPath, fakeWixlScript);
    if (process.platform !== 'win32') {
      await fsp.chmod(fakeWixlPath, 0o755);
    }

    execFileSync(process.execPath, [
      path.join(repoRoot, 'scripts', 'package-windows-msi.mjs'),
      'x64'
    ], {
      cwd: tempRoot,
      env: {
        ...process.env,
        KT4_DESKTOP_PACKAGE_RELEASE: '',
        KT4_REQUIRE_WINDOWS_CODE_SIGNING: '',
        KT4_SKIP_WINDOWS_CODE_SIGNING: '1',
        KT4_TEST_FAKE_WINDOWS_MSI: '1',
        KT4_WINDOWS_SIGN_CERT_FILE: '',
        KT4_WINDOWS_SIGN_CERT_PASSWORD: '',
        KT4_WINDOWS_SIGN_CERT_SHA1: '',
        KT4_WINDOWS_SIGN_CERT_THUMBPRINT: '',
        KT4_WINDOWS_SIGN_STORE_LOCATION: '',
        KT4_WINDOWS_SIGN_CERT_STORE: '',
        KT4_WINDOWS_SIGNTOOL_PATH: '',
        PATH: `${fakeBinDir}${path.delimiter}${process.env.PATH ?? ''}`
      },
      stdio: 'pipe'
    });

    const wxs = await fsp.readFile(
      path.join(tempRoot, 'release', 'msi-build-x64', 'bjch-4.3.2-win-x64.wxs'),
      'utf8'
    );

    assert.match(wxs, /CustomAction Id="SetCloseRunningApplicationBeforeInstall" Property="WixQuietExecCmdLine"/);
    assert.match(wxs, /CustomAction Id="CloseRunningApplicationBeforeInstall" BinaryKey="WixCA" DllEntry="WixQuietExec"/);
    assert.match(wxs, /CustomAction Id="SetCloseRunningApplicationBeforeInstallSilent" Property="WixQuietExecCmdLine"/);
    assert.match(wxs, /CustomAction Id="CloseRunningApplicationBeforeInstallSilent" BinaryKey="WixCA" DllEntry="WixQuietExec"/);
    assert.match(wxs, /CustomAction Id="SetCleanupInstallFolderBeforeInstall" Property="WixQuietExecCmdLine"/);
    assert.match(wxs, /CustomAction Id="CleanupInstallFolderBeforeInstall" BinaryKey="WixCA" DllEntry="WixQuietExec"/);
    assert.match(wxs, /Publish Dialog="VerifyReadyDlg" Control="Install" Event="DoAction" Value="SetCloseRunningApplicationBeforeInstall" Order="1"/);
    assert.match(wxs, /Publish Dialog="VerifyReadyDlg" Control="Install" Event="DoAction" Value="CloseRunningApplicationBeforeInstall" Order="2"/);
    assert.match(wxs, /Custom Action="SetCloseRunningApplicationBeforeInstallSilent" Before="CloseRunningApplicationBeforeInstallSilent">UILevel &lt; 4 AND NOT REMOVE/);
    assert.match(wxs, /Custom Action="CloseRunningApplicationBeforeInstallSilent" Before="InstallValidate">UILevel &lt; 4 AND NOT REMOVE/);
    assert.match(wxs, /Custom Action="SetCleanupInstallFolderBeforeInstall" Before="CleanupInstallFolderBeforeInstall">NOT REMOVE/);
    assert.match(wxs, /Custom Action="CleanupInstallFolderBeforeInstall" After="RemoveExistingProducts">NOT REMOVE/);
    assert.match(wxs, /-EncodedCommand /);
    assert.match(wxs, /&quot;\[SystemFolder\]cmd\.exe&quot; \/d \/c set &quot;BJCH_INSTALL_ROOT=\[INSTALLFOLDER\]&quot; &amp;&amp; &quot;\[WindowsFolder\]Sysnative\\WindowsPowerShell\\v1\.0\\powershell\.exe&quot;/);
    assert.doesNotMatch(wxs, /-EncodedCommand [A-Za-z0-9+/=]+ &quot;\[INSTALLFOLDER\]&quot;/);
    assert.doesNotMatch(wxs, /-Command /);
    assert.doesNotMatch(wxs, /\[System\.IO\.Path\]/);
    assert.match(wxs, /WIXUI_EXITDIALOGOPTIONALCHECKBOXTEXT/);
    assert.match(wxs, /立即启动宝金出海/);
    assert.match(wxs, /WIXUI_EXITDIALOGOPTIONALCHECKBOX = 1 AND NOT Installed/);

    const commands = [...wxs.matchAll(/Value="(&quot;\[SystemFolder\]cmd\.exe[^"]+)"/g)].map((match) => match[1]);
    assert.ok(commands.length >= 3);
    const scripts = commands.map((command) => {
      const encoded = command.match(/-EncodedCommand ([A-Za-z0-9+/=]+)/)?.[1];
      assert.ok(encoded, `missing encoded PowerShell command: ${command}`);
      return Buffer.from(encoded, 'base64').toString('utf16le');
    });
    assert.match(scripts[0], /检测到宝金出海正在运行。`r`n`r`n安装前需要关闭正在运行的程序/);
    assert.match(scripts[0], /\$answer = \$wshell\.Popup\(\$dialogMessage, 0, \$dialogTitle, 49\)/);
    assert.match(scripts[1], /BJCH_INSTALLER_SHUTDOWN_/);
    assert.match(scripts[1], /NamedPipeClientStream/);
    assert.match(scripts[1], /Get-CimInstance Win32_Process -Filter "Name='bjch\.exe'"/);
    assert.match(scripts[1], /Security\.Principal\.WindowsIdentity\]::GetCurrent\(\)\.Name/);
    assert.match(scripts[1], /Security\.Principal\.WindowsIdentity\]::GetCurrent\(\)\.User\.Value/);
    assert.match(scripts[1], /function R/);
    assert.match(scripts[1], /BJCH_INSTALL_ROOT/);
    assert.match(scripts[1], /--installer-shutdown/);
    assert.match(scripts[1], /Start-Process -FilePath \$exe -ArgumentList '--installer-shutdown'/);
    assert.match(scripts[1], /Stop-Process -Id \$process\.Id -Force/);
    assert.doesNotMatch(scripts[1], /检测到宝金出海/);
    assert.doesNotMatch(scripts[1], /StartsWith\(\$root\)/);
    assert.match(scripts[2], /Remove-Item -Recurse -Force/);
    assert.match(scripts[2], /LOCALAPPDATA/);
    assert.match(scripts[2], /Programs/);
    assert.match(scripts[2], /BJCH/);
    assert.match(scripts[2], /\$resolvedRoot -ne \$expectedRoot/);
    for (const command of commands) {
      assert.ok(command.length < 8100, `custom action command is too long: ${command.length}`);
    }

    assert.ok(fs.existsSync(path.join(tempRoot, 'release', 'msi', 'bjch-4.3.2-win-x64.msi')));
    assert.ok(fs.existsSync(path.join(tempRoot, 'release', '宝金出海-4.3.2-win-x64.msi')));
  } finally {
    await fsp.rm(tempRoot, { recursive: true, force: true });
  }
});

test('windows MSI package script keeps prerelease suffix in artifact names only', async () => {
  const repoRoot = path.resolve(__dirname, '../../..');
  const tempRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'kt4-msi-package-script-beta-'));
  const sourceDir = path.join(tempRoot, 'release', 'bjch-win32-x64');

  try {
    await fsp.mkdir(sourceDir, { recursive: true });
    await fsp.writeFile(path.join(tempRoot, 'package.json'), `${JSON.stringify({ version: '4.7.5-beta.1' })}\n`);
    await fsp.writeFile(path.join(sourceDir, 'bjch.exe'), 'fake executable');

    execFileSync(process.execPath, [
      path.join(repoRoot, 'scripts', 'package-windows-msi.mjs'),
      'x64'
    ], {
      cwd: tempRoot,
      env: {
        ...process.env,
        KT4_DESKTOP_PACKAGE_RELEASE: '',
        KT4_REQUIRE_WINDOWS_CODE_SIGNING: '',
        KT4_SKIP_WINDOWS_CODE_SIGNING: '1',
        KT4_TEST_FAKE_WINDOWS_MSI: '1',
        KT4_WINDOWS_SIGN_CERT_FILE: '',
        KT4_WINDOWS_SIGN_CERT_PASSWORD: '',
        KT4_WINDOWS_SIGN_CERT_SHA1: '',
        KT4_WINDOWS_SIGN_CERT_THUMBPRINT: '',
        KT4_WINDOWS_SIGN_STORE_LOCATION: '',
        KT4_WINDOWS_SIGN_CERT_STORE: '',
        KT4_WINDOWS_SIGNTOOL_PATH: ''
      },
      stdio: 'pipe'
    });

    const wxsPath = path.join(tempRoot, 'release', 'msi-build-x64', 'bjch-4.7.5-beta.1-win-x64.wxs');
    const wxs = await fsp.readFile(wxsPath, 'utf8');

    assert.match(wxs, /Version="4\.7\.5"/);
    assert.ok(fs.existsSync(path.join(tempRoot, 'release', 'msi', 'bjch-4.7.5-beta.1-win-x64.msi')));
    assert.ok(fs.existsSync(path.join(tempRoot, 'release', '宝金出海-4.7.5-beta.1-win-x64.msi')));
    assert.equal(fs.existsSync(path.join(tempRoot, 'release', 'msi', 'bjch-4.7.5-win-x64.msi')), false);
    assert.equal(fs.existsSync(path.join(tempRoot, 'release', '宝金出海-4.7.5-win-x64.msi')), false);
  } finally {
    await fsp.rm(tempRoot, { recursive: true, force: true });
  }
});
