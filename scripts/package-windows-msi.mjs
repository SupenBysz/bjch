#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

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
const version = normalizeMsiVersion(rootPackage.version ?? '0.0.0');
const sourceDir = path.join(rootDir, 'release', `bjch-win32-${arch}`);
const outputDir = path.join(rootDir, 'release', `msi-build-${arch}`);
const finalOutputDir = path.join(rootDir, 'release', 'msi');
const wxsPath = path.join(outputDir, `bjch-${version}-win-${arch}.wxs`);
const wixBuildWxsPath = path.join(outputDir, `bjch-${version}-win-${arch}.wix.wxs`);
const msiPath = path.join(outputDir, `bjch-${version}-win-${arch}.msi`);
const finalMsiPath = path.join(finalOutputDir, `bjch-${version}-win-${arch}.msi`);
const localizedMsiPath = path.join(rootDir, 'release', `宝金出海-${version}-win-${arch}.msi`);
const licenseRtfPath = path.join(outputDir, 'License.rtf');
const wixlArch = arch === 'arm64' ? 'x64' : arch;

const MSI_LANGUAGE = '2052';
const MSI_CULTURE = 'zh-CN';
const MSI_PRODUCT_NAME = '宝金出海';
const MSI_SHORTCUT_NAME = '宝金出海';
const MSI_INSTALL_FOLDER_NAME = 'BJCH';
const MSI_MANUFACTURER = 'KT4';
const MSI_LAUNCH_AFTER_INSTALL_CHECKBOX_TEXT = '立即启动宝金出海';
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
const wxs = `<?xml version="1.0" encoding="UTF-8"?>
<Wix xmlns="http://schemas.microsoft.com/wix/2006/wi">
  <Product Id="*" Name="${MSI_PRODUCT_NAME}" Language="${MSI_LANGUAGE}" Version="${version}" Manufacturer="${MSI_MANUFACTURER}" UpgradeCode="${MSI_UPGRADE_CODES[arch]}">
    <Package InstallerVersion="500" Compressed="yes" InstallScope="${MSI_INSTALL_SCOPE}" />
    <Property Id="ARPNOREPAIR" Value="1" />
    <Property Id="DISABLEADVTSHORTCUTS" Value="1" />
    <Property Id="WIXUI_EXITDIALOGOPTIONALCHECKBOXTEXT" Value="${xmlAttr(MSI_LAUNCH_AFTER_INSTALL_CHECKBOX_TEXT)}" />
    <Property Id="WixShellExecTarget" Value="[#${mainExecutableFileId}]" />
    <MajorUpgrade AllowSameVersionUpgrades="yes" DowngradeErrorMessage="A newer version of ${MSI_PRODUCT_NAME} is already installed." />
    <MediaTemplate EmbedCab="yes" />
    <UIRef Id="WixUI_Minimal" />
    <CustomAction Id="LaunchApplication" BinaryKey="WixCA" DllEntry="WixShellExec" Impersonate="yes" />
    <UI>
      <Publish Dialog="ExitDialog" Control="Finish" Event="DoAction" Value="LaunchApplication">WIXUI_EXITDIALOGOPTIONALCHECKBOX = 1 AND NOT Installed</Publish>
    </UI>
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

const wixlPath = findCommand('wixl');
if (wixlPath) {
  const wixl = spawnSync(wixlPath, ['--ext', 'ui', '--ext', 'util', '-a', wixlArch, '-D', `SourceDir=${sourceDir}`, '-o', msiPath, wxsPath], {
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
  const convert = spawnSync(wixPath, ['convert', wixBuildWxsPath], {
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
  const wix = spawnSync(wixPath, [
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
fs.copyFileSync(msiPath, finalMsiPath);
fs.copyFileSync(msiPath, localizedMsiPath);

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

function indent(value, spaces) {
  const prefix = ' '.repeat(spaces);
  return value
    .split('\n')
    .map((line) => (line ? `${prefix}${line}` : line))
    .join('\n');
}
