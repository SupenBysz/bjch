#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { createRequire } from 'node:module';

const rootDir = process.cwd();
const require = createRequire(import.meta.url);
const rootPackage = require(path.join(rootDir, 'package.json'));
const version = String(rootPackage.version ?? '').trim();
const productName = String(rootPackage.productName ?? rootPackage.name ?? '').trim();
const channel = getArgValue('--channel') || process.env.KT4_DESKTOP_UPDATE_CHANNEL || 'stable';
const baseUrl = normalizeBaseUrl(getArgValue('--base-url') || process.env.KT4_DESKTOP_UPDATE_BASE_URL || '');
const releaseDir = path.join(rootDir, 'release');
const outputPath = path.join(releaseDir, `desktop-update-manifest-${version}.json`);

if (!version) {
  throw new Error('package.json version is required');
}
if (!productName) {
  throw new Error('package.json productName is required');
}
if (!baseUrl) {
  throw new Error('Missing update artifact base URL. Pass --base-url=https://...');
}

const packages = collectPackages();
if (packages.length === 0) {
  throw new Error(`No desktop installer artifacts found in ${releaseDir}`);
}

const manifest = {
  schemaVersion: 1,
  channel,
  latestVersion: version,
  publishedAt: new Date().toISOString(),
  releaseNotes: [],
  minSupportedVersion: null,
  packages
};

fs.mkdirSync(releaseDir, { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Wrote desktop update manifest: ${path.relative(rootDir, outputPath)}`);

function collectPackages() {
  const files = fs.existsSync(releaseDir) ? fs.readdirSync(releaseDir) : [];
  return files
    .map((fileName) => {
      const match = fileName.match(new RegExp(`^${escapeRegExp(productName)}-${escapeRegExp(version)}-(darwin|win)-(x64|arm64)\\.(pkg|msi)$`));
      if (!match) {
        return null;
      }
      const platform = match[1] === 'darwin' ? 'darwin' : 'win32';
      const arch = match[2];
      const filePath = path.join(releaseDir, fileName);
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) {
        return null;
      }
      return {
        platform,
        arch,
        fileName,
        downloadUrl: `${baseUrl}/${encodeURIComponent(fileName)}`,
        sha256: sha256File(filePath),
        size: stat.size
      };
    })
    .filter(Boolean)
    .sort((left, right) => `${left.platform}:${left.arch}`.localeCompare(`${right.platform}:${right.arch}`));
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function getArgValue(name) {
  const exact = process.argv.find((arg) => arg.startsWith(`${name}=`));
  if (exact) {
    return exact.slice(name.length + 1);
  }
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

function normalizeBaseUrl(value) {
  const trimmed = String(value ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '';
  }
  const url = new URL(trimmed);
  if (url.protocol !== 'https:') {
    throw new Error('Update artifact base URL must use HTTPS');
  }
  return url.toString().replace(/\/+$/, '');
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
