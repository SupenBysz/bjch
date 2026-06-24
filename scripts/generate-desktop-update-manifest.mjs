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
const RELEASE_NOTES_MARKDOWN_MAX_LENGTH = 40_000;
const releaseNotesPayload = resolveReleaseNotes();
const baseUrl = normalizeBaseUrl(getArgValue('--base-url') || process.env.KT4_DESKTOP_UPDATE_BASE_URL || '');
const githubReleaseBaseUrl = normalizeBaseUrl(getArgValue('--github-release-base-url') || process.env.KT4_DESKTOP_UPDATE_GITHUB_RELEASE_BASE_URL || `https://github.com/SupenBysz/bjch/releases/download/v${version}`);
const kysionBaseUrl = normalizeBaseUrl(getArgValue('--kysion-base-url') || process.env.KT4_DESKTOP_UPDATE_KYSION_BASE_URL || replaceBaseUrlHost(baseUrl, 'download.kysion.net'));
const aliOssBaseUrl = normalizeBaseUrl(getArgValue('--ali-oss-base-url') || process.env.KT4_DESKTOP_UPDATE_ALI_OSS_BASE_URL || `https://bjch-sz.oss-cn-shenzhen.aliyuncs.com/bjch/public/desktop-updates/${channel}/${version}`);
const includeAliOssDownloadSource = parseBoolean(getArgValue('--include-ali-oss-source') ?? getEnv('KT4_DESKTOP_UPDATE_INCLUDE_ALI_OSS_SOURCE') ?? 'true');
const fallbackBaseUrl = normalizeBaseUrl(getArgValue('--fallback-base-url') || process.env.KT4_DESKTOP_UPDATE_FALLBACK_BASE_URL || replaceBaseUrlHost(baseUrl, 'asset.entai.im'));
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

const packages = attachIncrementalPackages(collectPackages(), collectIncrementalPackages());
if (packages.length === 0) {
  throw new Error(`No desktop installer artifacts found in ${releaseDir}`);
}

const manifest = {
  schemaVersion: 1,
  channel,
  latestVersion: version,
  publishedAt: new Date().toISOString(),
  releaseNotes: releaseNotesPayload.releaseNotes,
  releaseNotesMarkdown: releaseNotesPayload.releaseNotesMarkdown,
  releaseNotesFormat: releaseNotesPayload.releaseNotesFormat,
  minSupportedVersion: null,
  packages
};

fs.mkdirSync(releaseDir, { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Wrote desktop update manifest: ${path.relative(rootDir, outputPath)}`);


function resolveReleaseNotes() {
  const releaseNotesFile = getArgValue('--release-notes-file') || getEnv('KT4_DESKTOP_UPDATE_RELEASE_NOTES_FILE');
  const inlineReleaseNotes = getArgValue('--release-notes') || getEnv('KT4_DESKTOP_UPDATE_RELEASE_NOTES');
  const requestedFormat = normalizeReleaseNotesFormat(
    getArgValue('--release-notes-format') || getEnv('KT4_DESKTOP_UPDATE_RELEASE_NOTES_FORMAT')
  );
  const raw = releaseNotesFile
    ? fs.readFileSync(path.resolve(releaseNotesFile), 'utf8')
    : inlineReleaseNotes || '';
  const shouldUseMarkdown = requestedFormat === 'markdown' ||
    (!requestedFormat && releaseNotesFile && /\.(md|markdown)$/i.test(releaseNotesFile));
  const releaseNotesMarkdown = shouldUseMarkdown ? normalizeReleaseNotesMarkdown(raw) : null;
  const uniqueNotes = shouldUseMarkdown
    ? extractPlainReleaseNotesFromMarkdown(raw)
    : extractPlainReleaseNotes(raw);
  if (uniqueNotes.length === 0 && !releaseNotesMarkdown && isTruthy(getEnv('KT4_DESKTOP_PACKAGE_RELEASE'))) {
    throw new Error('Release notes are required for release packaging. Set KT4_DESKTOP_UPDATE_RELEASE_NOTES or pass --release-notes-file.');
  }
  return {
    releaseNotes: uniqueNotes,
    releaseNotesMarkdown,
    releaseNotesFormat: releaseNotesMarkdown ? 'markdown' : 'plain-list'
  };
}

function extractPlainReleaseNotes(raw) {
  return Array.from(new Set(String(raw ?? '')
    .split(/\r?\n|[;；]/)
    .map((item) => item.replace(/^[-*]\s+/, '').trim())
    .filter(Boolean)
    .filter((item) => !isReleaseNotesStructuralHeading(item))));
}

function extractPlainReleaseNotesFromMarkdown(raw) {
  const withoutCodeBlocks = String(raw ?? '').replace(/```[\s\S]*?```/g, '\n');
  const notes = withoutCodeBlocks
    .split(/\r?\n/)
    .map((line) => {
      const cleaned = cleanMarkdownPlainText(line);
      return isMarkdownHeadingLine(line) && isReleaseNotesStructuralHeading(cleaned) ? '' : cleaned;
    })
    .filter(Boolean);
  return Array.from(new Set(notes));
}

function normalizeReleaseNotesMarkdown(raw) {
  const normalized = String(raw ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((line) => !isMarkdownHeadingLine(line) || !isReleaseNotesStructuralHeading(cleanMarkdownPlainText(line)))
    .join('\n')
    .trim();
  if (!normalized) {
    return null;
  }
  return normalized.length > RELEASE_NOTES_MARKDOWN_MAX_LENGTH
    ? normalized.slice(0, RELEASE_NOTES_MARKDOWN_MAX_LENGTH)
    : normalized;
}

function normalizeReleaseNotesFormat(value) {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  if (normalized !== 'markdown' && normalized !== 'plain-list') {
    throw new Error('Release notes format must be markdown or plain-list.');
  }
  return normalized;
}

function isMarkdownHeadingLine(value) {
  return /^\s{0,3}#{1,6}\s+\S/.test(value);
}

function cleanMarkdownPlainText(value) {
  return String(value ?? '')
    .replace(/^\s{0,3}#{1,6}\s+/, '')
    .replace(/^\s*[-*+]\s+/, '')
    .replace(/^\s*\d+[.)]\s+/, '')
    .replace(/^\s*>\s?/, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim();
}

function isReleaseNotesStructuralHeading(value) {
  const normalized = cleanMarkdownPlainText(value)
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) {
    return false;
  }

  const lower = normalized.toLowerCase();
  const structuralHeadings = new Set([
    '主要更新',
    '更新内容',
    '更新日志',
    '版本更新',
    'release notes',
    'what’s new',
    "what's new",
    'whats new',
    'main updates',
    'updates',
    'changes'
  ]);
  if (structuralHeadings.has(lower)) {
    return true;
  }

  const escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedProductName = productName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^(?:(?:${escapedProductName}|bjch|kt4|kt4 desktop|kt4-desktop|kt4 desktop client|kt4-desktop-client)\\s+)?v?${escapedVersion}$`, 'i').test(normalized);
}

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
        downloadSources: buildDownloadSources(fileName),
        sha256: sha256File(filePath),
        size: stat.size
      };
    })
    .filter(Boolean)
    .sort((left, right) => `${left.platform}:${left.arch}`.localeCompare(`${right.platform}:${right.arch}`));
}

function collectIncrementalPackages() {
  const files = fs.existsSync(releaseDir) ? fs.readdirSync(releaseDir) : [];
  return files
    .map((fileName) => {
      const match = fileName.match(new RegExp(`^bjch-(.+)-to-${escapeRegExp(version)}-(darwin|win)-(x64|arm64)\\.kt4patch$`));
      if (!match) {
        return null;
      }
      const fromVersion = match[1];
      const platform = match[2] === 'darwin' ? 'darwin' : 'win32';
      const arch = match[3];
      const filePath = path.join(releaseDir, fileName);
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) {
        return null;
      }
      const metadata = readIncrementalPackageMetadata(filePath);
      return {
        platform,
        arch,
        fromVersion,
        toVersion: version,
        format: 'kt4-file-delta-v1',
        fileName,
        downloadUrl: `${baseUrl}/${encodeURIComponent(fileName)}`,
        downloadSources: buildDownloadSources(fileName),
        sha256: sha256File(filePath),
        size: stat.size,
        ...pickIncrementalPackageMetadata(metadata)
      };
    })
    .filter(Boolean)
    .sort((left, right) => `${left.platform}:${left.arch}:${left.fromVersion}`.localeCompare(`${right.platform}:${right.arch}:${right.fromVersion}`));
}

function attachIncrementalPackages(packages, incrementalPackages) {
  if (!incrementalPackages.length) {
    return packages;
  }
  const byKey = new Map(packages.map((item) => [`${item.platform}:${item.arch}`, item]));
  for (const item of incrementalPackages) {
    const parent = byKey.get(`${item.platform}:${item.arch}`);
    if (!parent) {
      continue;
    }
    const { platform: _platform, arch: _arch, ...incrementalPackage } = item;
    parent.incrementalPackages = [
      ...(parent.incrementalPackages ?? []),
      incrementalPackage
    ].sort((left, right) => `${left.fromVersion}:${left.fileName}`.localeCompare(`${right.fromVersion}:${right.fileName}`));
  }
  return packages;
}

function readIncrementalPackageMetadata(filePath) {
  const metadataPath = `${filePath}.json`;
  if (!fs.existsSync(metadataPath)) {
    return null;
  }
  const stat = fs.statSync(metadataPath);
  if (!stat.isFile()) {
    return null;
  }
  const contents = fs.readFileSync(metadataPath, 'utf8');
  return JSON.parse(contents);
}

function pickIncrementalPackageMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object') {
    return {};
  }
  const picked = {};
  for (const fieldName of ['basePayloadSha256', 'targetPayloadSha256', 'minClientVersion']) {
    const value = metadata[fieldName];
    if (typeof value === 'string' && value.trim()) {
      picked[fieldName] = value.trim();
    }
  }
  return picked;
}

function buildDownloadSources(fileName) {
  const encodedFileName = encodeURIComponent(fileName);
  const encodedGitHubAssetName = encodeURIComponent(buildGitHubReleaseAssetName(fileName));
  const sources = [
    { role: 'accelerated', type: 'github', label: 'GitHub', url: `${githubReleaseBaseUrl}/${encodedGitHubAssetName}` },
    { role: 'accelerated', type: 'cdn', region: 'overseas', label: '国外下载', url: `${baseUrl}/${encodedFileName}` },
    { role: 'accelerated', type: 'cdn', region: 'china', label: '国内加速', url: `${kysionBaseUrl}/${encodedFileName}` }
  ];
  if (includeAliOssDownloadSource && aliOssBaseUrl) {
    sources.push({ role: 'accelerated', type: 'oss', region: 'china', label: '国内 OSS', url: `${aliOssBaseUrl}/${encodedFileName}` });
  }
  sources.push({ role: 'fallback', type: 'asset', label: '兜底下载', url: `${fallbackBaseUrl}/${encodedFileName}` });
  return sources;
}

function buildGitHubReleaseAssetName(fileName) {
  const match = fileName.match(new RegExp(`^${escapeRegExp(productName)}-${escapeRegExp(version)}-(darwin|win)-(x64|arm64)\\.(pkg|msi)$`));
  if (!match) {
    return fileName;
  }
  return `bjch-${version}-${match[1]}-${match[2]}.${match[3]}`;
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function getEnv(name) {
  const value = process.env[name];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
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

function replaceBaseUrlHost(value, host) {
  if (!value || !host) {
    return '';
  }
  const url = new URL(value);
  url.host = host;
  url.protocol = 'https:';
  return url.toString().replace(/\/+$/, '');
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isTruthy(value) {
  return /^(1|true|yes|on)$/i.test(String(value ?? '').trim());
}

function parseBoolean(value) {
  return isTruthy(value);
}
