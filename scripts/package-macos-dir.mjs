#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { writeDesktopPackageEnvDefaults } from './desktop-package-env-defaults.mjs';

const SUPPORTED_ARCHES = new Set(['x64', 'arm64']);
const arch = process.argv[2] ?? 'arm64';

if (!SUPPORTED_ARCHES.has(arch)) {
  console.error(`Unsupported macOS package arch: ${arch}`);
  console.error(`Expected one of: ${Array.from(SUPPORTED_ARCHES).join(', ')}`);
  process.exit(1);
}

const currentNodeMajorVersion = Number.parseInt(process.versions.node.split('.')[0] ?? '0', 10);
if (
  currentNodeMajorVersion >= 24 &&
  process.env.KT4_MACOS_PACKAGER_NODE22_REEXEC !== '1'
) {
  execFileSync('npx', [
    '-y',
    'node@22',
    process.argv[1],
    ...process.argv.slice(2)
  ], {
    stdio: 'inherit',
    env: {
      ...process.env,
      KT4_MACOS_PACKAGER_NODE22_REEXEC: '1'
    }
  });
  process.exit(0);
}

const rootDir = process.cwd();
const require = createRequire(import.meta.url);
const packagerName = 'bjch';
const executableName = 'bjch';
const appDisplayName = '宝金出海';
const iconPath = path.join(rootDir, 'resources', 'icons', 'bjch-macos-default.icns');
const finalIconFileName = 'bjch-macos-default.icns';
const electronVersion = require(path.join(rootDir, 'node_modules', 'electron', 'package.json')).version;
const stagingDir = path.join(rootDir, 'tmp', `package-macos-app-source-${arch}`);
const macOSEntitlementsPath = path.join(rootDir, 'tmp', `package-macos-entitlements-${arch}.plist`);
const DEFAULT_MACOS_DEVELOPER_ID_APPLICATION = 'Developer ID Application: Huang Chapping (RQUQ8Y3S9H)';

function resolvePackagerBinPath() {
  const packagerModulePath = require.resolve('@electron/packager');
  let candidateDir = path.dirname(packagerModulePath);
  let packagerPackageJsonPath;

  while (candidateDir !== path.dirname(candidateDir)) {
    const candidatePackageJsonPath = path.join(candidateDir, 'package.json');
    if (fs.existsSync(candidatePackageJsonPath)) {
      const candidatePackageJson = JSON.parse(fs.readFileSync(candidatePackageJsonPath, 'utf8'));
      if (candidatePackageJson.name === '@electron/packager') {
        packagerPackageJsonPath = candidatePackageJsonPath;
        break;
      }
    }
    candidateDir = path.dirname(candidateDir);
  }

  if (!packagerPackageJsonPath) {
    throw new Error('Unable to locate @electron/packager package root');
  }

  const packagerPackageJson = JSON.parse(fs.readFileSync(packagerPackageJsonPath, 'utf8'));
  const binEntry = packagerPackageJson.bin?.['electron-packager'];

  if (typeof binEntry !== 'string' || binEntry.length === 0) {
    throw new Error('@electron/packager does not expose an electron-packager bin entry');
  }

  return path.resolve(path.dirname(packagerPackageJsonPath), binEntry);
}

function copyDirectory(source, destination) {
  if (!fs.existsSync(source)) {
    throw new Error(`Required package source is missing: ${source}`);
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.cpSync(source, destination, { recursive: true });
}

function copyFileIfExists(source, destination) {
  if (!fs.existsSync(source)) {
    return;
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}

function copyPackagedEnvDefaults(destinationDir) {
  const source = path.join(stagingDir, '.env.defaults');
  if (!fs.existsSync(source)) {
    throw new Error(`Required packaged env defaults are missing: ${source}`);
  }
  fs.mkdirSync(destinationDir, { recursive: true });
  fs.copyFileSync(source, path.join(destinationDir, '.env.defaults'));
}

function writeStartupSecurityManifest(outputResourcesDir) {
  execFileSync(process.execPath, [
    path.join(rootDir, 'scripts', 'generate-desktop-startup-security-manifest.mjs'),
    'darwin',
    outputResourcesDir,
    outputResourcesDir,
    readRootPackageJson().version ?? '0.0.0'
  ], {
    stdio: 'inherit'
  });
}

function isTruthy(value) {
  return /^(1|true|yes|on)$/i.test(String(value ?? '').trim());
}

function isReleasePackaging() {
  return isTruthy(process.env.KT4_DESKTOP_PACKAGE_RELEASE) || isTruthy(process.env.KT4_REQUIRE_MACOS_CODE_SIGNING);
}

function resolveMacOSSigningIdentity() {
  if (isTruthy(process.env.KT4_SKIP_MACOS_CODE_SIGNING)) {
    if (isReleasePackaging()) {
      throw new Error('KT4_SKIP_MACOS_CODE_SIGNING cannot be used for release packaging.');
    }
    return '-';
  }
  const configured = process.env.KT4_MACOS_SIGN_IDENTITY || process.env.KT4_MACOS_DEVELOPER_ID_APPLICATION;
  if (configured?.trim()) {
    return configured.trim();
  }
  return isReleasePackaging() ? DEFAULT_MACOS_DEVELOPER_ID_APPLICATION : '-';
}

function signMacOSApp(appPath) {
  const identity = resolveMacOSSigningIdentity();
  const entitlementsPath = identity !== '-' ? writeMacOSSigningEntitlements() : null;
  if (identity !== '-') {
    signNestedMacOSBundles(appPath, identity, entitlementsPath);
  }
  const args = ['--force', '--deep', '--sign', identity];
  if (identity !== '-') {
    args.push('--timestamp', '--options', 'runtime', '--entitlements', entitlementsPath);
  }
  args.push(appPath);
  execFileSync('/usr/bin/codesign', args, {
    stdio: 'inherit'
  });
  verifyMacOSAppSignature(appPath);
}

function writeMacOSSigningEntitlements() {
  fs.mkdirSync(path.dirname(macOSEntitlementsPath), { recursive: true });
  fs.writeFileSync(macOSEntitlementsPath, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.cs.allow-jit</key>
  <true/>
  <key>com.apple.security.cs.allow-unsigned-executable-memory</key>
  <true/>
</dict>
</plist>
`);
  return macOSEntitlementsPath;
}

function verifyMacOSAppSignature(appPath) {
  execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', '--verbose=2', appPath], {
    stdio: 'inherit'
  });
  if (!isReleasePackaging()) {
    return;
  }
  const result = spawnSync('/usr/bin/codesign', ['-dv', '--verbose=4', appPath], {
    encoding: 'utf8',
    stdio: 'pipe'
  });
  const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  if (result.status !== 0 || !/Authority=Developer ID Application:/i.test(output)) {
    throw new Error(`macOS release app is not signed with Developer ID Application: ${appPath}`);
  }
  verifyNestedMacOSMachOSignatures(appPath, output);
  verifyMacOSRuntimeEntitlements(appPath);
}

function signNestedMacOSBundles(appPath, identity, entitlementsPath) {
  const frameworksDir = path.join(appPath, 'Contents', 'Frameworks');
  if (!fs.existsSync(frameworksDir)) {
    return;
  }

  for (const filePath of collectFiles(frameworksDir).sort((left, right) => right.split(path.sep).length - left.split(path.sep).length)) {
    if (!isMachOFile(filePath)) {
      continue;
    }
    signMacOSPath(filePath, identity, {
      entitlementsPath: isAppProcessExecutable(filePath) ? entitlementsPath : null
    });
  }

  const bundles = collectBundles(frameworksDir);
  for (const bundlePath of bundles) {
    signMacOSPath(bundlePath, identity, {
      entitlementsPath: bundlePath.endsWith('.app') ? entitlementsPath : null
    });
  }
}

function collectFiles(rootPath) {
  const result = [];
  for (const entry of fs.readdirSync(rootPath, { withFileTypes: true })) {
    const fullPath = path.join(rootPath, entry.name);
    if (entry.isSymbolicLink()) {
      continue;
    }
    if (entry.isDirectory()) {
      result.push(...collectFiles(fullPath));
      continue;
    }
    if (entry.isFile()) {
      result.push(fullPath);
    }
  }
  return result;
}

function collectBundles(rootPath) {
  const result = [];
  function visit(currentPath) {
    for (const entry of fs.readdirSync(currentPath, { withFileTypes: true })) {
      const fullPath = path.join(currentPath, entry.name);
      if (entry.isSymbolicLink() || !entry.isDirectory()) {
        continue;
      }
      if (entry.name.endsWith('.app') || entry.name.endsWith('.framework')) {
        result.push(fullPath);
      }
      visit(fullPath);
    }
  }
  visit(rootPath);
  return result.sort((left, right) => right.split(path.sep).length - left.split(path.sep).length);
}

function signMacOSPath(targetPath, identity, options = {}) {
  const args = ['--force', '--sign', identity, '--timestamp', '--options', 'runtime'];
  if (options.entitlementsPath) {
    args.push('--entitlements', options.entitlementsPath);
  }
  args.push(targetPath);
  execFileSync('/usr/bin/codesign', args, {
    stdio: 'inherit'
  });
}

function isAppProcessExecutable(filePath) {
  return filePath.includes(`${path.sep}Contents${path.sep}MacOS${path.sep}`);
}

function isMachOFile(filePath) {
  let handle;
  try {
    handle = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(4);
    if (fs.readSync(handle, buffer, 0, buffer.length, 0) !== buffer.length) {
      return false;
    }
    const magic = buffer.toString('hex');
    return [
      'feedface',
      'cefaedfe',
      'feedfacf',
      'cffaedfe',
      'cafebabe',
      'bebafeca',
      'cafed00d',
      'd00dfeed'
    ].includes(magic);
  } catch {
    return false;
  } finally {
    if (handle != null) {
      fs.closeSync(handle);
    }
  }
}

function verifyNestedMacOSMachOSignatures(appPath, appSignatureOutput) {
  const expectedTeamId = appSignatureOutput.match(/^TeamIdentifier=(.+)$/m)?.[1]?.trim();
  if (!expectedTeamId) {
    throw new Error(`macOS release app is missing TeamIdentifier: ${appPath}`);
  }
  const offenders = [];
  for (const filePath of collectFiles(appPath)) {
    if (!isMachOFile(filePath)) {
      continue;
    }
    const result = spawnSync('/usr/bin/codesign', ['-dv', '--verbose=4', filePath], {
      encoding: 'utf8',
      stdio: 'pipe'
    });
    const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
    const teamId = output.match(/^TeamIdentifier=(.+)$/m)?.[1]?.trim() ?? null;
    if (result.status !== 0 || teamId !== expectedTeamId) {
      offenders.push(`${path.relative(appPath, filePath)} team=${teamId ?? 'missing'}`);
    }
  }
  if (offenders.length > 0) {
    throw new Error(`macOS release app contains Mach-O files not signed by ${expectedTeamId}:\n${offenders.join('\n')}`);
  }
}

function verifyMacOSRuntimeEntitlements(appPath) {
  const executablePaths = collectFiles(appPath).filter((filePath) => isMachOFile(filePath) && isAppProcessExecutable(filePath));
  const missing = [];
  for (const filePath of executablePaths) {
    const result = spawnSync('/usr/bin/codesign', ['-d', '--entitlements', ':-', filePath], {
      encoding: 'utf8',
      stdio: 'pipe'
    });
    const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
    if (!output.includes('com.apple.security.cs.allow-jit') || !output.includes('com.apple.security.cs.allow-unsigned-executable-memory')) {
      missing.push(path.relative(appPath, filePath));
    }
  }
  if (missing.length > 0) {
    throw new Error(`macOS release app process executables are missing Electron runtime entitlements:\n${missing.join('\n')}`);
  }
}

function readRootPackageJson() {
  return JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
}

function writeStagingPackageJson() {
  const rootPackage = readRootPackageJson();
  const packageJson = {
    name: rootPackage.name ?? packagerName,
    version: rootPackage.version ?? '0.0.0',
    private: true,
    main: rootPackage.main ?? 'apps/desktop-main/dist/index.js'
  };
  fs.writeFileSync(
    path.join(stagingDir, 'package.json'),
    `${JSON.stringify(packageJson, null, 2)}\n`
  );
}

function copyDesktopAppBuild(appName) {
  const sourceDir = path.join(rootDir, 'apps', appName);
  const targetDir = path.join(stagingDir, 'apps', appName);
  copyDirectory(path.join(sourceDir, 'dist'), path.join(targetDir, 'dist'));
  copyFileIfExists(path.join(sourceDir, 'package.json'), path.join(targetDir, 'package.json'));
}

function copyKt4PackageBuilds() {
  const packagesDir = path.join(rootDir, 'packages');
  const targetRoot = path.join(stagingDir, 'node_modules', '@kt4');
  fs.mkdirSync(targetRoot, { recursive: true });

  for (const entry of fs.readdirSync(packagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    const sourceDir = path.join(packagesDir, entry.name);
    const targetDir = path.join(targetRoot, entry.name);
    copyFileIfExists(path.join(sourceDir, 'package.json'), path.join(targetDir, 'package.json'));
    copyDirectory(path.join(sourceDir, 'dist'), path.join(targetDir, 'dist'));
  }
}

function prepareStagingDir() {
  fs.rmSync(stagingDir, { recursive: true, force: true });
  fs.mkdirSync(stagingDir, { recursive: true });

  writeStagingPackageJson();
  writeDesktopPackageEnvDefaults({ rootDir, targetPath: path.join(stagingDir, '.env.defaults') });
  copyDirectory(path.join(rootDir, 'resources'), path.join(stagingDir, 'resources'));
  copyDesktopAppBuild('desktop-main');
  copyDesktopAppBuild('desktop-preload');
  copyDesktopAppBuild('desktop-renderer');
  copyKt4PackageBuilds();
}

function findElectronZipDir(version, platform, targetArch) {
  const envDir = process.env.KT4_ELECTRON_ZIP_DIR || process.env.ELECTRON_ZIP_DIR;
  const cacheRoots = [
    envDir,
    path.join(os.homedir(), 'Library', 'Caches', 'electron'),
    path.join(os.homedir(), '.cache', 'electron')
  ].filter(Boolean);
  const zipName = `electron-v${version}-${platform}-${targetArch}.zip`;

  for (const cacheRoot of cacheRoots) {
    if (!fs.existsSync(cacheRoot)) {
      continue;
    }
    const directZipPath = path.join(cacheRoot, zipName);
    if (fs.existsSync(directZipPath)) {
      return cacheRoot;
    }
    for (const entry of fs.readdirSync(cacheRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) {
        continue;
      }
      const nestedDir = path.join(cacheRoot, entry.name);
      if (fs.existsSync(path.join(nestedDir, zipName))) {
        return nestedDir;
      }
    }
  }

  return undefined;
}

const electronZipDir = findElectronZipDir(electronVersion, 'darwin', arch);
prepareStagingDir();

fs.rmSync(path.join(rootDir, 'release', `${packagerName}-darwin-${arch}`), {
  recursive: true,
  force: true
});

const packagerBin = resolvePackagerBinPath();
const packagerArgs = [
  packagerBin,
  stagingDir,
  packagerName,
  '--platform=darwin',
  `--arch=${arch}`,
  `--electron-version=${electronVersion}`,
  ...(electronZipDir ? [`--electron-zip-dir=${electronZipDir}`] : []),
  `--out=${path.join(rootDir, 'release')}`,
  '--overwrite',
  '--app-bundle-id=cc.ktyun.kt4desktopclient',
  `--executable-name=${executableName}`,
  '--no-prune'
];

execFileSync(process.execPath, packagerArgs, {
  stdio: 'inherit'
});

const outputDir = path.join(rootDir, 'release', `${packagerName}-darwin-${arch}`);
if (!fs.existsSync(outputDir)) {
  throw new Error(`electron-packager did not write the expected macOS output directory: ${outputDir}`);
}

const generatedAppPath = path.join(outputDir, `${packagerName}.app`);
const finalAppPath = path.join(outputDir, `${appDisplayName}.app`);

if (!fs.existsSync(generatedAppPath)) {
  throw new Error(`Expected generated app bundle was not found: ${generatedAppPath}`);
}

if (generatedAppPath !== finalAppPath) {
  fs.rmSync(finalAppPath, { recursive: true, force: true });
  fs.renameSync(generatedAppPath, finalAppPath);
}

copyPackagedEnvDefaults(path.join(finalAppPath, 'Contents', 'Resources'));

const infoPlistPath = path.join(finalAppPath, 'Contents', 'Info.plist');
execFileSync(process.execPath, [
  path.join(rootDir, 'scripts', 'set-macos-bundle-display-name.mjs'),
  infoPlistPath,
  appDisplayName,
  packagerName
], {
  stdio: 'inherit'
});

const finalIconSourcePath = iconPath;
if (!fs.existsSync(finalIconSourcePath)) {
  throw new Error(`Required macOS app icon is missing: ${finalIconSourcePath}`);
}
const finalIconTargetPath = path.join(finalAppPath, 'Contents', 'Resources', finalIconFileName);
fs.mkdirSync(path.dirname(finalIconTargetPath), { recursive: true });
fs.copyFileSync(finalIconSourcePath, finalIconTargetPath);
execFileSync('/usr/bin/plutil', ['-replace', 'CFBundleIconFile', '-string', finalIconFileName, infoPlistPath], {
  stdio: 'inherit'
});

writeStartupSecurityManifest(path.join(finalAppPath, 'Contents', 'Resources'));
signMacOSApp(finalAppPath);

console.log(`Wrote macOS app to: ${path.relative(rootDir, finalAppPath)}`);
