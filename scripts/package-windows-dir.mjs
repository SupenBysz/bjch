#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import packager from '@electron/packager';
import { createRequire } from 'node:module';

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
  copyFileIfExists(path.join(rootDir, '.env.defaults'), path.join(stagingDir, '.env.defaults'));
  copyDesktopAppBuild('desktop-main');
  copyDesktopAppBuild('desktop-preload');
  copyDesktopAppBuild('desktop-renderer');
  copyKt4PackageBuilds();
}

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
  out: path.join(rootDir, 'release'),
  overwrite: true,
  executableName: 'bjch',
  icon: path.join(rootDir, 'resources', 'icons', 'bjch.ico'),
  prune: false,
  ignore: []
});
