#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { packager } from '@electron/packager';
import { createRequire } from 'node:module';
import { writeDesktopPackageEnvDefaults } from './desktop-package-env-defaults.mjs';
import { signWindowsAppDirectory, verifyWindowsSignatureForRelease } from './windows-code-signing.mjs';

const SUPPORTED_ARCHES = new Set(['x64', 'arm64']);
const arch = process.argv[2] ?? 'x64';

if (!SUPPORTED_ARCHES.has(arch)) {
  console.error(`Unsupported Windows package arch: ${arch}`);
  console.error(`Expected one of: ${Array.from(SUPPORTED_ARCHES).join(', ')}`);
  process.exit(1);
}

const rootDir = process.cwd();
const require = createRequire(import.meta.url);
const stagingDir = path.join(rootDir, 'tmp', `package-windows-app-source-${arch}`);
const rootPackage = require(path.join(rootDir, 'package.json'));
const electronVersion = require(path.join(rootDir, 'node_modules', 'electron', 'package.json')).version;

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

function writeStartupSecurityManifest(outputAppDir, outputResourcesDir) {
  execFileSync(process.execPath, [
    path.join(rootDir, 'scripts', 'generate-desktop-startup-security-manifest.mjs'),
    'win32',
    outputAppDir,
    outputResourcesDir,
    rootPackage.version ?? '0.0.0'
  ], {
    stdio: 'inherit'
  });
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
  fs.writeFileSync(
    path.join(stagingDir, 'package.json'),
    `${JSON.stringify(
      {
        name: rootPackage.name ?? 'bjch',
        version: rootPackage.version ?? '0.0.0',
        private: true,
        main: rootPackage.main ?? 'apps/desktop-main/dist/index.js'
      },
      null,
      2
    )}\n`
  );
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

const electronZipDir = findElectronZipDir(electronVersion, 'win32', arch);
prepareStagingDir();

fs.rmSync(path.join(rootDir, 'release', `bjch-win32-${arch}`), {
  recursive: true,
  force: true
});

await packager({
  dir: stagingDir,
  name: 'bjch',
  platform: 'win32',
  arch,
  electronVersion,
  ...(electronZipDir ? { electronZipDir } : {}),
  out: path.join(rootDir, 'release'),
  overwrite: true,
  executableName: 'bjch',
  icon: path.join(rootDir, 'resources', 'icons', 'bjch.ico'),
  prune: false,
  ignore: []
});

const outputResourcesDir = path.join(rootDir, 'release', `bjch-win32-${arch}`, 'resources');
const outputAppDir = path.join(rootDir, 'release', `bjch-win32-${arch}`);
await signWindowsAppDirectory({ appDir: outputAppDir });
await verifyWindowsSignatureForRelease(path.join(outputAppDir, 'bjch.exe'), 'Windows app executable');
copyPackagedEnvDefaults(outputResourcesDir);
writeStartupSecurityManifest(outputAppDir, outputResourcesDir);
