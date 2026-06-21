#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const [, , platform = process.platform, appRootArg, resourcesDirArg, version = '0.0.0'] = process.argv;

if (!appRootArg || !resourcesDirArg) {
  console.error('Usage: node scripts/generate-desktop-startup-security-manifest.mjs <platform> <appRoot> <resourcesDir> <version>');
  process.exit(1);
}

const appRoot = path.resolve(appRootArg);
const resourcesDir = path.resolve(resourcesDirArg);

const packagedAsarPath = path.join(appRoot, 'app.asar');
const packagedResourcesAsarPath = path.join(appRoot, 'resources', 'app.asar');
const isPackagedResourceRoot = fs.existsSync(packagedAsarPath);
const isPackagedAppRoot = fs.existsSync(packagedResourcesAsarPath);
const includeRoots = isPackagedResourceRoot
  ? [
      'app.asar',
      '.env.defaults'
    ]
  : isPackagedAppRoot
    ? [
        '.'
      ]
  : [
      'package.json',
      'apps/desktop-main/dist',
      'apps/desktop-preload/dist',
      'apps/desktop-renderer/dist'
    ];

function walkFiles(targetPath) {
  if (!fs.existsSync(targetPath)) {
    return [];
  }
  const stats = fs.statSync(targetPath);
  if (stats.isFile()) {
    return [targetPath];
  }
  if (!stats.isDirectory()) {
    return [];
  }
  return fs.readdirSync(targetPath, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === '.DS_Store') {
      return [];
    }
    return walkFiles(path.join(targetPath, entry.name));
  });
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function normalizeFilePath(filePath) {
  return path.relative(appRoot, filePath).split(path.sep).join('/');
}

function shouldIncludeFile(filePath) {
  const normalized = normalizeFilePath(filePath);
  if (normalized === 'resources/startup-security-manifest.json') {
    return false;
  }
  if (path.basename(filePath) === '.DS_Store') {
    return false;
  }
  return true;
}

const files = includeRoots
  .flatMap((relativePath) => walkFiles(path.join(appRoot, relativePath)))
  .filter((filePath) => fs.statSync(filePath).isFile())
  .filter(shouldIncludeFile)
  .map((filePath) => {
    const stats = fs.statSync(filePath);
    return {
      path: normalizeFilePath(filePath),
      sha256: sha256File(filePath),
      size: stats.size
    };
  })
  .sort((left, right) => left.path.localeCompare(right.path));

const digest = crypto
  .createHash('sha256')
  .update(JSON.stringify(files.map((file) => ({
    path: file.path,
    sha256: file.sha256,
    size: file.size
  }))))
  .digest('hex');

if (files.length === 0) {
  throw new Error(`Startup security manifest has no files. Check appRoot: ${appRoot}`);
}

const manifest = {
  schemaVersion: 1,
  appVersion: version,
  platform,
  generatedAt: new Date().toISOString(),
  root: isPackagedResourceRoot ? '.' : path.relative(resourcesDir, appRoot).split(path.sep).join('/') || '.',
  digest,
  files
};

fs.mkdirSync(resourcesDir, { recursive: true });
fs.writeFileSync(path.join(resourcesDir, 'startup-security-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.info(`[startup-security] wrote manifest for ${files.length} files`);
