#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import packager from '@electron/packager';

const SUPPORTED_ARCHES = new Set(['x64', 'arm64']);
const arch = process.argv[2] ?? 'arm64';

if (!SUPPORTED_ARCHES.has(arch)) {
  console.error(`Unsupported macOS package arch: ${arch}`);
  console.error(`Expected one of: ${Array.from(SUPPORTED_ARCHES).join(', ')}`);
  process.exit(1);
}

const rootDir = process.cwd();
const require = createRequire(import.meta.url);
const packagerName = 'bjch';
const executableName = 'bjch';
const appDisplayName = '宝金出海';
const iconPath = path.join(rootDir, 'resources', 'icons', 'bjch-macos-default.icns');
const electronVersion = require(path.join(rootDir, 'node_modules', 'electron', 'package.json')).version;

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

const appPaths = await packager({
  dir: rootDir,
  name: packagerName,
  platform: 'darwin',
  arch,
  electronVersion,
  ...(electronZipDir ? { electronZipDir } : {}),
  out: path.join(rootDir, 'release'),
  overwrite: true,
  appBundleId: 'cc.ktyun.kt4desktopclient',
  executableName,
  icon: iconPath,
  prune: false,
  ignore: [
    /^\/release(?:\/|$)/,
    /^\/tmp(?:\/|$)/,
    /^\/\.git(?:\/|$)/
  ]
});

const outputDir = Array.isArray(appPaths) ? appPaths[0] : appPaths;
if (!outputDir) {
  throw new Error('electron-packager did not return a macOS output directory');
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

const infoPlistPath = path.join(finalAppPath, 'Contents', 'Info.plist');
execFileSync(process.execPath, [
  path.join(rootDir, 'scripts', 'set-macos-bundle-display-name.mjs'),
  infoPlistPath,
  appDisplayName,
  packagerName
], {
  stdio: 'inherit'
});

execFileSync('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', finalAppPath], {
  stdio: 'inherit'
});

console.log(`Wrote macOS app to: ${path.relative(rootDir, finalAppPath)}`);
