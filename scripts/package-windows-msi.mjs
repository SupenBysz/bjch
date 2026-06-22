#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { signWindowsInstaller, verifyWindowsSignatureForRelease } from './windows-code-signing.mjs';

const SUPPORTED_ARCHES = new Set(['x64', 'arm64']);
const arch = process.argv[2] ?? 'x64';

if (!SUPPORTED_ARCHES.has(arch)) {
  console.error(`Unsupported Windows MSI arch: ${arch}`);
  console.error(`Expected one of: ${Array.from(SUPPORTED_ARCHES).join(', ')}`);
  process.exit(1);
}

const rootDir = process.cwd();
const require = createRequire(import.meta.url);
const rootPackage = require(path.join(rootDir, 'package.json'));
const publicVersion = normalizePublicVersion(rootPackage.version ?? '0.0.0');
const msiVersion = normalizeMsiVersion(publicVersion);
const sourceDir = path.join(rootDir, 'release', `bjch-win32-${arch}`);
const outputDir = path.join(rootDir, 'release', `msi-build-${arch}`);
const finalOutputDir = path.join(rootDir, 'release', 'msi');
const wxsPath = path.join(outputDir, `bjch-${publicVersion}-win-${arch}.wxs`);
const wixBuildWxsPath = path.join(outputDir, `bjch-${publicVersion}-win-${arch}.wix.wxs`);
const msiPath = path.join(outputDir, `bjch-${publicVersion}-win-${arch}.msi`);
const finalMsiPath = path.join(finalOutputDir, `bjch-${publicVersion}-win-${arch}.msi`);
const localizedMsiPath = path.join(rootDir, 'release', `宝金出海-${publicVersion}-win-${arch}.msi`);
const licenseRtfPath = path.join(outputDir, 'License.rtf');
const wixlArch = arch === 'arm64' ? 'x64' : arch;

const MSI_LANGUAGE = '2052';
const MSI_CULTURE = 'zh-CN';
const MSI_PRODUCT_NAME = '宝金出海';
const MSI_SHORTCUT_NAME = '宝金出海';
const MSI_INSTALL_FOLDER_NAME = 'BJCH';
const MSI_MANUFACTURER = 'KT4';
const MSI_LAUNCH_AFTER_INSTALL_CHECKBOX_TEXT = '立即启动宝金出海';
const MSI_CLOSE_RUNNING_APP_TITLE = '宝金出海安装程序';
const MSI_CLOSE_RUNNING_APP_PROMPT = [
  '检测到宝金出海正在运行。',
  '',
  '安装前需要关闭正在运行的程序，否则可能导致安装失败。',
  '是否立即关闭并继续安装？'
].join('\n');
const MSI_CLOSE_RUNNING_APP_FAILURE = [
  '无法关闭正在运行的宝金出海。',
  '',
  '请手动退出客户端后重新运行安装程序。'
].join('\n');
const MSI_UPGRADE_CODES = {
  x64: '58CFD5BF-50AC-5435-8589-B3EA96CEFE5D',
  arm64: '7AC60D94-4902-5F46-A3C6-6435C34125F0'
};
const MSI_REGISTRY_ROOT = 'HKCU';
const MSI_INSTALL_SCOPE = 'perUser';
const MSI_INSTALL_ROOT_ID = 'LocalAppDataFolder';

if (!fs.existsSync(sourceDir)) {
  throw new Error(`Windows app directory is missing: ${sourceDir}. Run package:win:${arch}:dir first.`);
}
if (!fs.existsSync(path.join(sourceDir, 'bjch.exe'))) {
  throw new Error(`Windows app executable is missing: ${path.join(sourceDir, 'bjch.exe')}`);
}

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });
fs.mkdirSync(finalOutputDir, { recursive: true });

const componentRefs = ['ApplicationShortcut', 'DesktopShortcut'];
const installTree = renderDirectory(sourceDir, 'INSTALLFOLDER', '');
const mainExecutableFileId = stableId('F', 'bjch.exe');
const closeRunningAppInteractiveCommandLine = xmlAttr(buildPowerShellCommandLine(buildCloseRunningBjchPowerShellScript({
  interactive: true
}), { nonInteractive: false }));
const closeRunningAppSilentCommandLine = xmlAttr(buildPowerShellCommandLine(buildCloseRunningBjchPowerShellScript({
  interactive: false
}), { nonInteractive: true }));
const cleanupInstallFolderCommandLine = xmlAttr(buildPowerShellCommandLine(buildCleanupInstallFolderPowerShellScript(), {
  nonInteractive: true
}));
const wxs = `<?xml version="1.0" encoding="UTF-8"?>
<Wix xmlns="http://schemas.microsoft.com/wix/2006/wi">
  <Product Id="*" Name="${MSI_PRODUCT_NAME}" Language="${MSI_LANGUAGE}" Version="${msiVersion}" Manufacturer="${MSI_MANUFACTURER}" UpgradeCode="${MSI_UPGRADE_CODES[arch]}">
    <Package InstallerVersion="500" Compressed="yes" InstallScope="${MSI_INSTALL_SCOPE}" />
    <Property Id="ARPNOREPAIR" Value="1" />
    <Property Id="DISABLEADVTSHORTCUTS" Value="1" />
    <Property Id="WIXUI_EXITDIALOGOPTIONALCHECKBOXTEXT" Value="${xmlAttr(MSI_LAUNCH_AFTER_INSTALL_CHECKBOX_TEXT)}" />
    <Property Id="WixShellExecTarget" Value="[#${mainExecutableFileId}]" />
    <MajorUpgrade AllowSameVersionUpgrades="yes" DowngradeErrorMessage="A newer version of ${MSI_PRODUCT_NAME} is already installed." />
    <MediaTemplate EmbedCab="yes" />
    <UIRef Id="WixUI_Minimal" />
    <CustomAction Id="LaunchApplication" BinaryKey="WixCA" DllEntry="WixShellExec" Impersonate="yes" />
    <CustomAction Id="SetCloseRunningApplicationBeforeInstall" Property="WixQuietExecCmdLine" Value="${closeRunningAppInteractiveCommandLine}" Execute="immediate" />
    <CustomAction Id="CloseRunningApplicationBeforeInstall" BinaryKey="WixCA" DllEntry="WixQuietExec" Execute="immediate" Return="check" Impersonate="yes" />
    <CustomAction Id="SetCloseRunningApplicationBeforeInstallSilent" Property="WixQuietExecCmdLine" Value="${closeRunningAppSilentCommandLine}" Execute="immediate" />
    <CustomAction Id="CloseRunningApplicationBeforeInstallSilent" BinaryKey="WixCA" DllEntry="WixQuietExec" Execute="immediate" Return="check" Impersonate="yes" />
    <CustomAction Id="SetCleanupInstallFolderBeforeInstall" Property="WixQuietExecCmdLine" Value="${cleanupInstallFolderCommandLine}" Execute="immediate" />
    <CustomAction Id="CleanupInstallFolderBeforeInstall" BinaryKey="WixCA" DllEntry="WixQuietExec" Execute="immediate" Return="check" Impersonate="yes" />
    <UI>
      <Publish Dialog="VerifyReadyDlg" Control="Install" Event="DoAction" Value="SetCloseRunningApplicationBeforeInstall" Order="1">NOT REMOVE</Publish>
      <Publish Dialog="VerifyReadyDlg" Control="Install" Event="DoAction" Value="CloseRunningApplicationBeforeInstall" Order="2">NOT REMOVE</Publish>
      <Publish Dialog="ExitDialog" Control="Finish" Event="DoAction" Value="LaunchApplication">WIXUI_EXITDIALOGOPTIONALCHECKBOX = 1 AND NOT Installed</Publish>
    </UI>
    <InstallExecuteSequence>
      <Custom Action="SetCloseRunningApplicationBeforeInstallSilent" Before="CloseRunningApplicationBeforeInstallSilent">UILevel &lt; 4 AND NOT REMOVE</Custom>
      <Custom Action="CloseRunningApplicationBeforeInstallSilent" Before="InstallValidate">UILevel &lt; 4 AND NOT REMOVE</Custom>
      <Custom Action="SetCleanupInstallFolderBeforeInstall" Before="CleanupInstallFolderBeforeInstall">NOT REMOVE</Custom>
      <Custom Action="CleanupInstallFolderBeforeInstall" After="RemoveExistingProducts">NOT REMOVE</Custom>
    </InstallExecuteSequence>
    <Directory Id="TARGETDIR" Name="SourceDir">
      <Directory Id="${MSI_INSTALL_ROOT_ID}">
        <Directory Id="LocalProgramsFolder" Name="Programs">
          <Directory Id="INSTALLFOLDER" Name="${MSI_INSTALL_FOLDER_NAME}">
${indent(installTree, 10)}
          </Directory>
        </Directory>
      </Directory>
      <Directory Id="ProgramMenuFolder">
        <Directory Id="ApplicationProgramsFolder" Name="${MSI_PRODUCT_NAME}">
          <Component Id="ApplicationShortcut" Guid="${stableGuid(`start-menu-shortcut:${arch}`)}" Win64="yes">
            <Shortcut Id="ApplicationStartMenuShortcut" Name="${MSI_SHORTCUT_NAME}" Description="${MSI_SHORTCUT_NAME}" Target="[INSTALLFOLDER]bjch.exe" WorkingDirectory="INSTALLFOLDER" />
            <RemoveFolder Id="RemoveApplicationProgramsFolder" On="uninstall" />
            <RegistryValue Root="${MSI_REGISTRY_ROOT}" Key="Software\\KT4\\BJCH" Name="installed-${arch}" Type="integer" Value="1" KeyPath="yes" />
          </Component>
        </Directory>
      </Directory>
      <Directory Id="DesktopFolder">
        <Component Id="DesktopShortcut" Guid="${stableGuid(`desktop-shortcut:${arch}`)}" Win64="yes">
          <Shortcut Id="ApplicationDesktopShortcut" Name="${MSI_SHORTCUT_NAME}" Description="${MSI_SHORTCUT_NAME}" Target="[INSTALLFOLDER]bjch.exe" WorkingDirectory="INSTALLFOLDER" />
          <RegistryValue Root="${MSI_REGISTRY_ROOT}" Key="Software\\KT4\\BJCH" Name="desktop-shortcut-${arch}" Type="integer" Value="1" KeyPath="yes" />
        </Component>
      </Directory>
    </Directory>
    <Feature Id="DefaultFeature" Title="${MSI_PRODUCT_NAME}" Level="1">
${componentRefs.map((id) => `      <ComponentRef Id="${id}" />`).join('\n')}
    </Feature>
  </Product>
</Wix>
`;

fs.writeFileSync(wxsPath, wxs);
fs.writeFileSync(
  licenseRtfPath,
  [
    '{\\rtf1\\ansi\\deff0',
    '{\\fonttbl{\\f0 Tahoma;}}',
    '\\fs18 宝金出海 / BJCH Desktop Client\\par',
    '\\par',
    '安装本软件即表示您同意按照所在组织的授权和使用规则使用本软件。\\par',
    '\\par',
    "By installing this software, you agree to use it according to your organization's license and usage rules.\\par",
    '}'
  ].join('\n')
);
fs.rmSync(msiPath, { force: true });
fs.rmSync(finalMsiPath, { force: true });
fs.rmSync(localizedMsiPath, { force: true });

if (arch === 'arm64') {
  console.warn('wixl does not support native arm64 MSI templates; building an x64 MSI database with arm64 application files.');
}

const shouldWriteFakeMsiForTests = process.env.KT4_TEST_FAKE_WINDOWS_MSI === '1';
const wixlPath = shouldWriteFakeMsiForTests ? null : findCommand('wixl');
if (shouldWriteFakeMsiForTests) {
  fs.writeFileSync(msiPath, 'fake msi');
} else if (wixlPath) {
  const wixl = spawnTool(wixlPath, ['--ext', 'ui', '--ext', 'util', '-a', wixlArch, '-D', `SourceDir=${sourceDir}`, '-o', msiPath, wxsPath], {
    cwd: outputDir,
    stdio: 'inherit'
  });
  if (wixl.status !== 0) {
    fs.rmSync(licenseRtfPath, { force: true });
    process.exit(wixl.status ?? 1);
  }
} else {
  const wixPath = findCommand('wix');
  if (!wixPath) {
    fs.rmSync(licenseRtfPath, { force: true });
    throw new Error('Neither wixl nor WiX Toolset wix command is available for MSI packaging.');
  }
  fs.copyFileSync(wxsPath, wixBuildWxsPath);
  const convert = spawnTool(wixPath, ['convert', wixBuildWxsPath], {
    cwd: outputDir,
    encoding: 'utf8'
  });
  if (convert.status !== 0 && !isWixConvertedSource(wixBuildWxsPath)) {
    process.stdout.write(convert.stdout ?? '');
    process.stderr.write(convert.stderr ?? '');
    fs.rmSync(licenseRtfPath, { force: true });
    process.exit(convert.status ?? 1);
  }
  if (convert.status !== 0) {
    console.warn('WiX source conversion completed with informational diagnostics; continuing with WiX build.');
  }
  const wix = spawnTool(wixPath, [
    'build',
    '-ext',
    'WixToolset.UI.wixext',
    '-ext',
    'WixToolset.Util.wixext',
    '-arch',
    wixlArch,
    '-culture',
    MSI_CULTURE,
    '-d',
    `SourceDir=${sourceDir}`,
    '-intermediatefolder',
    path.join(outputDir, 'obj'),
    '-o',
    msiPath,
    wixBuildWxsPath
  ], {
    cwd: outputDir,
    stdio: 'inherit'
  });
  if (wix.status !== 0) {
    fs.rmSync(licenseRtfPath, { force: true });
    process.exit(wix.status ?? 1);
  }
}
fs.rmSync(licenseRtfPath, { force: true });
await signWindowsInstaller({ filePath: msiPath });
await verifyWindowsSignatureForRelease(msiPath, 'Windows MSI installer');
fs.copyFileSync(msiPath, finalMsiPath);
fs.copyFileSync(msiPath, localizedMsiPath);
await verifyWindowsSignatureForRelease(finalMsiPath, 'Final Windows MSI installer');
await verifyWindowsSignatureForRelease(localizedMsiPath, 'Localized Windows MSI installer');

console.log(`Wrote Windows MSI to: ${path.relative(rootDir, msiPath)}`);
console.log(`Wrote final Windows MSI copy to: ${path.relative(rootDir, finalMsiPath)}`);
console.log(`Wrote localized Windows MSI copy to: ${path.relative(rootDir, localizedMsiPath)}`);

function findCommand(command) {
  const check = process.platform === 'win32' ? 'where' : 'command';
  const args = process.platform === 'win32' ? [command] : ['-v', command];
  const result = spawnSync(check, args, {
    encoding: 'utf8',
    shell: process.platform !== 'win32'
  });
  if (result.status !== 0) {
    return null;
  }
  return String(result.stdout ?? '').split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? null;
}

function spawnTool(command, args, options) {
  return spawnSync(command, args, {
    ...options,
    shell: process.platform === 'win32' && /\.(?:cmd|bat)$/i.test(command)
  });
}

function isWixConvertedSource(filePath) {
  if (!fs.existsSync(filePath)) {
    return false;
  }
  const head = fs.readFileSync(filePath, 'utf8').slice(0, 512);
  return head.includes('http://wixtoolset.org/schemas/v4/wxs');
}

function normalizeMsiVersion(value) {
  const parts = `${value}`.trim().split('.').map((part) => part.replace(/\D+/g, '') || '0');
  while (parts.length < 3) {
    parts.push('0');
  }
  return parts.slice(0, 3).join('.');
}

function normalizePublicVersion(value) {
  const normalized = `${value}`.trim();
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(normalized)) {
    throw new Error(`Invalid public desktop version for Windows MSI filename: ${value}`);
  }
  return normalized;
}

function powerShellSingleQuoted(value) {
  return String(value).replace(/'/g, "''");
}

function powerShellDoubleQuoted(value) {
  return `"${String(value)
    .replace(/`/g, '``')
    .replace(/\$/g, '`$')
    .replace(/"/g, '`"')
    .replace(/\r?\n/g, '`r`n')}"`;
}

function buildPowerShellCommandLine(script, options) {
  const compactScript = script
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join('; ');
  const encodedScript = Buffer.from(compactScript, 'utf16le').toString('base64');
  const args = ['-NoProfile'];
  if (options?.nonInteractive) {
    args.push('-NonInteractive');
  }
  args.push('-ExecutionPolicy', 'Bypass', '-EncodedCommand', encodedScript);
  const command = [
    `"[SystemFolder]cmd.exe"`,
    '/d',
    '/c',
    'set',
    '"BJCH_INSTALL_ROOT=[INSTALLFOLDER]"',
    '&&',
    `"[WindowsFolder]Sysnative\\WindowsPowerShell\\v1.0\\powershell.exe"`,
    args.join(' ')
  ].join(' ');
  if (command.length > 8100) {
    throw new Error(`Generated PowerShell custom action command is too long: ${command.length}`);
  }
  return command;
}

function buildCloseRunningBjchPowerShellScript(options) {
  if (!options?.interactive) {
    return `
$ErrorActionPreference = 'SilentlyContinue'
$id = try { [Security.Principal.WindowsIdentity]::GetCurrent().Name.ToLowerInvariant() } catch { '' }
$sid = try { [Security.Principal.WindowsIdentity]::GetCurrent().User.Value } catch { '' }
$installRoot = if ($env:BJCH_INSTALL_ROOT -and $env:BJCH_INSTALL_ROOT.Trim()) { $env:BJCH_INSTALL_ROOT } else { Join-Path (Join-Path $env:LOCALAPPDATA 'Programs') 'BJCH' }
$pn = if ($sid) { 'BJCH_INSTALLER_SHUTDOWN_' + ($sid -replace '[^A-Za-z0-9_.-]', '_') } else { '' }
function R {
  if (-not $pn) { return }
  try {
    $c = New-Object IO.Pipes.NamedPipeClientStream('.', $pn, [IO.Pipes.PipeDirection]::InOut)
    $c.Connect(1200)
    $w = New-Object IO.StreamWriter($c)
    $w.AutoFlush = $true
    $w.WriteLine('shutdown')
    $w.Dispose()
    $c.Dispose()
  } catch {
  }
}
function Q {
  try {
    $exe = Join-Path $installRoot 'bjch.exe'
    if (Test-Path $exe) {
      Start-Process -FilePath $exe -ArgumentList '--installer-shutdown' -WindowStyle Hidden | Out-Null
    }
  } catch {
  }
}
function P {
  $ids = @()
  try {
    Get-CimInstance Win32_Process -Filter "Name='bjch.exe'" -ErrorAction SilentlyContinue | ForEach-Object {
      $o = $_.GetOwner()
      $n = if ($o -and $o.User) { if ($o.Domain) { "$($o.Domain)\\$($o.User)" } else { $o.User } } else { '' }
      if (-not $id -or -not $n -or $n.ToLowerInvariant() -eq $id) {
        $ids += $_.ProcessId
      }
    }
  } catch {
    $ids = @(Get-Process -Name 'bjch' -ErrorAction SilentlyContinue | ForEach-Object { $_.Id })
  }
  $ids | Sort-Object -Unique | ForEach-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue }
}
$processes = @(P)
if ($processes.Count -eq 0) { exit 0 }
R
Q
$deadline = (Get-Date).AddSeconds(8)
$remaining = @(P)
while ($remaining.Count -gt 0 -and (Get-Date) -lt $deadline) {
  Start-Sleep -Milliseconds 300
  $remaining = @(P)
}
if ($remaining.Count -eq 0) { exit 0 }
foreach ($process in $processes) {
  try {
    if ($process.MainWindowHandle -ne 0) {
      $process.CloseMainWindow() | Out-Null
    }
  } catch {}
}
$deadline = (Get-Date).AddSeconds(8)
$remaining = @(P)
while ($remaining.Count -gt 0 -and (Get-Date) -lt $deadline) {
  Start-Sleep -Milliseconds 300
  $remaining = @(P)
}
foreach ($process in @(P)) {
  try {
    Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
  } catch {}
}
Start-Sleep -Milliseconds 800
if (@(P).Count -gt 0) { exit 1 }
exit 0
`.trim();
  }

  const title = powerShellDoubleQuoted(MSI_CLOSE_RUNNING_APP_TITLE);
  const prompt = powerShellDoubleQuoted(MSI_CLOSE_RUNNING_APP_PROMPT);
  const failure = powerShellDoubleQuoted(MSI_CLOSE_RUNNING_APP_FAILURE);
  const interactive = options?.interactive ? '$true' : '$false';
  return `
$ErrorActionPreference = 'SilentlyContinue'
$interactive = ${interactive}
$id = try { [Security.Principal.WindowsIdentity]::GetCurrent().Name.ToLowerInvariant() } catch { '' }
$sid = try { [Security.Principal.WindowsIdentity]::GetCurrent().User.Value } catch { '' }
$installRoot = if ($env:BJCH_INSTALL_ROOT -and $env:BJCH_INSTALL_ROOT.Trim()) { $env:BJCH_INSTALL_ROOT } else { Join-Path (Join-Path $env:LOCALAPPDATA 'Programs') 'BJCH' }
$pn = if ($sid) { 'BJCH_INSTALLER_SHUTDOWN_' + ($sid -replace '[^A-Za-z0-9_.-]', '_') } else { '' }
$dialogTitle = ${title}
$dialogMessage = ${prompt}
$dialogFailure = ${failure}

function R {
  if (-not $pn) { return }
  try {
    $c = New-Object IO.Pipes.NamedPipeClientStream('.', $pn, [IO.Pipes.PipeDirection]::InOut)
    $c.Connect(1200)
    $w = New-Object IO.StreamWriter($c)
    $w.AutoFlush = $true
    $w.WriteLine('shutdown')
    $w.Dispose()
    $c.Dispose()
  } catch {
  }
}

function Q {
  try {
    $exe = Join-Path $installRoot 'bjch.exe'
    if (Test-Path $exe) {
      Start-Process -FilePath $exe -ArgumentList '--installer-shutdown' -WindowStyle Hidden | Out-Null
    }
  } catch {
  }
}

function P {
  $ids = @()
  try {
    Get-CimInstance Win32_Process -Filter "Name='bjch.exe'" -ErrorAction SilentlyContinue | ForEach-Object {
      $o = $_.GetOwner()
      $n = if ($o -and $o.User) { if ($o.Domain) { "$($o.Domain)\\$($o.User)" } else { $o.User } } else { '' }
      if (-not $id -or -not $n -or $n.ToLowerInvariant() -eq $id) {
        $ids += $_.ProcessId
      }
    }
  } catch {
    $ids = @(Get-Process -Name 'bjch' -ErrorAction SilentlyContinue | ForEach-Object { $_.Id })
  }
  $ids | Sort-Object -Unique | ForEach-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue }
}

$processes = @(P)
if ($processes.Count -eq 0) { exit 0 }
if ($interactive) {
  $wshell = New-Object -ComObject WScript.Shell
  $answer = $wshell.Popup($dialogMessage, 0, $dialogTitle, 49)
  if ($answer -ne 1) { exit 1602 }
}

R
Q
$deadline = (Get-Date).AddSeconds(8)
$remaining = @(P)
while ($remaining.Count -gt 0 -and (Get-Date) -lt $deadline) {
  Start-Sleep -Milliseconds 300
  $remaining = @(P)
}
if ($remaining.Count -eq 0) { exit 0 }

foreach ($process in $processes) {
  try {
    if ($process.MainWindowHandle -ne 0) {
      $process.CloseMainWindow() | Out-Null
    }
  } catch {}
}

$deadline = (Get-Date).AddSeconds(8)
$remaining = @(P)
while ($remaining.Count -gt 0 -and (Get-Date) -lt $deadline) {
  Start-Sleep -Milliseconds 300
  $remaining = @(P)
}

foreach ($process in @(P)) {
  try {
    Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
  } catch {}
}
Start-Sleep -Milliseconds 800

$remaining = @(P)
if ($remaining.Count -gt 0) {
  if ($interactive) {
    $wshell = New-Object -ComObject WScript.Shell
    $wshell.Popup($dialogFailure, 0, $dialogTitle, 16) | Out-Null
  }
  exit 1
}
exit 0
`.trim();
}

function buildCleanupInstallFolderPowerShellScript() {
  return `
$ErrorActionPreference = 'Stop'
$installRoot = if ($env:BJCH_INSTALL_ROOT -and $env:BJCH_INSTALL_ROOT.Trim()) { $env:BJCH_INSTALL_ROOT.Trim() } else { Join-Path (Join-Path $env:LOCALAPPDATA 'Programs') 'BJCH' }
if (-not $installRoot) { exit 0 }
$resolvedRoot = [IO.Path]::GetFullPath($installRoot).TrimEnd('\\')
$expectedRoot = [IO.Path]::GetFullPath((Join-Path (Join-Path $env:LOCALAPPDATA 'Programs') 'BJCH')).TrimEnd('\\')
if ($resolvedRoot -ne $expectedRoot) { exit 0 }
if (-not (Test-Path -LiteralPath $resolvedRoot)) { exit 0 }
Get-ChildItem -LiteralPath $resolvedRoot -Force | Remove-Item -Recurse -Force
exit 0
`.trim();
}

function renderDirectory(absDir, _parentId, relativeDir) {
  const entries = fs.readdirSync(absDir, { withFileTypes: true })
    .filter((entry) => entry.name !== '.DS_Store')
    .sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) {
        return a.isDirectory() ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });

  const lines = [];
  for (const entry of entries) {
    const absPath = path.join(absDir, entry.name);
    const relPath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      const directoryId = stableId('D', relPath);
      const children = renderDirectory(absPath, directoryId, relPath);
      lines.push(`<Directory Id="${directoryId}" Name="${xmlAttr(entry.name)}">`);
      if (children.trim()) {
        lines.push(indent(children, 2));
      }
      lines.push('</Directory>');
      continue;
    }
    if (!entry.isFile()) {
      continue;
    }
    const componentId = stableId('C', relPath);
    const fileId = stableId('F', relPath);
    componentRefs.push(componentId);
    lines.push(`<Component Id="${componentId}" Guid="${stableGuid(`file:${arch}:${relPath}`)}" Win64="yes">`);
    lines.push(`  <File Id="${fileId}" Name="${xmlAttr(entry.name)}" Source="$(var.SourceDir)/${xmlAttr(relPath)}" KeyPath="yes" />`);
    lines.push('</Component>');
  }
  return lines.join('\n');
}

function stableId(prefix, value) {
  return `${prefix}_${crypto.createHash('sha1').update(value).digest('hex').slice(0, 24)}`;
}

function stableGuid(value) {
  const hash = crypto.createHash('sha1').update(value).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.toString('hex').slice(0, 32).toUpperCase();
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function xmlAttr(value) {
  return `${value}`
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeMsiFormattedLiteral(value) {
  return `${value}`.replace(/[\[\]]/g, (character) => (character === '[' ? '[[]' : '[]]'));
}

function indent(value, spaces) {
  const prefix = ' '.repeat(spaces);
  return value
    .split('\n')
    .map((line) => (line ? `${prefix}${line}` : line))
    .join('\n');
}
