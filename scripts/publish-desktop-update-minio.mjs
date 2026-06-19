#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { createRequire } from 'node:module';

const rootDir = process.cwd();
const require = createRequire(import.meta.url);
const rootPackage = require(path.join(rootDir, 'package.json'));
const releaseDir = path.join(rootDir, 'release');
const MULTIPART_UPLOAD_THRESHOLD_BYTES = resolveMultipartUploadThresholdBytes();
const S3_UPLOAD_MAX_ATTEMPTS = 5;
const S3_UPLOAD_RETRY_BASE_DELAY_MS = 1000;
const RELEASE_NOTES_MARKDOWN_MAX_LENGTH = 40_000;

loadEnvFiles();

const MULTIPART_PART_SIZE_BYTES = resolveMultipartPartSizeBytes();
const MULTIPART_UPLOAD_CONCURRENCY = resolveMultipartUploadConcurrency();
const version = String(rootPackage.version ?? '').trim();
const productName = String(rootPackage.productName ?? rootPackage.name ?? '').trim();
const channel = getArgValue('--channel') || getEnv('KT4_DESKTOP_UPDATE_CHANNEL') || 'stable';
const releaseNotesPayload = resolveReleaseNotes();
const releaseNotes = releaseNotesPayload.releaseNotes;
const dryRun = hasArg('--dry-run');
const manifestOnly = hasArg('--manifest-only');
const packagesOnly = hasArg('--packages-only');
const endpoint = normalizeEndpoint(
  getArgValue('--endpoint') ||
    getEnv('KT4_DESKTOP_UPDATE_S3_ENDPOINT') ||
    getEnv('ASSET_S3_ENDPOINT')
);
const region =
  getArgValue('--region') ||
  getEnv('KT4_DESKTOP_UPDATE_S3_REGION') ||
  getEnv('ASSET_S3_REGION') ||
  'us-east-1';
const bucket =
  getArgValue('--bucket') ||
  getEnv('KT4_DESKTOP_UPDATE_S3_BUCKET') ||
  getEnv('ASSET_S3_BUCKET');
const accessKeyId =
  getArgValue('--access-key-id') ||
  getEnv('KT4_DESKTOP_UPDATE_S3_ACCESS_KEY_ID') ||
  getEnv('ASSET_S3_ACCESS_KEY_ID') ||
  getEnv('AWS_ACCESS_KEY_ID');
const secretAccessKey =
  getArgValue('--secret-access-key') ||
  getEnv('KT4_DESKTOP_UPDATE_S3_SECRET_ACCESS_KEY') ||
  getEnv('ASSET_S3_SECRET_ACCESS_KEY') ||
  getEnv('AWS_SECRET_ACCESS_KEY');
const forcePathStyle = parseBoolean(
  getArgValue('--force-path-style') ??
    getEnv('KT4_DESKTOP_UPDATE_S3_FORCE_PATH_STYLE') ??
    getEnv('ASSET_S3_FORCE_PATH_STYLE') ??
    'true'
);
const packageUploadFilter = parsePackageUploadFilter(
  getArgValue('--only-package') ||
    getEnv('KT4_DESKTOP_UPDATE_ONLY_PACKAGE')
);
const preserveExistingPackages = parseBoolean(
  getArgValue('--preserve-existing-packages') ??
    getEnv('KT4_DESKTOP_UPDATE_PRESERVE_EXISTING_PACKAGES') ??
    'false'
);
const prefix = normalizeObjectPrefix(
  getArgValue('--prefix') ||
    getEnv('KT4_DESKTOP_UPDATE_S3_PREFIX') ||
    `public/desktop-updates/${channel}`
);
const publicPrefixUrl = normalizePublicPrefixUrl(
  getArgValue('--public-base-url') ||
    getEnv('KT4_DESKTOP_UPDATE_PUBLIC_BASE_URL') ||
    derivePublicPrefixUrl({
      assetPublicBaseUrl: getEnv('ASSET_PUBLIC_BASE_URL'),
      bucket,
      prefix
    })
);
const githubReleaseBaseUrl = normalizePublicPrefixUrl(
  getArgValue('--github-release-base-url') ||
    getEnv('KT4_DESKTOP_UPDATE_GITHUB_RELEASE_BASE_URL') ||
    `https://github.com/SupenBysz/bjch/releases/download/v${version}`
);
const kysionCdnBaseUrl = normalizePublicPrefixUrl(
  getArgValue('--kysion-base-url') ||
    getEnv('KT4_DESKTOP_UPDATE_KYSION_BASE_URL') ||
    replacePublicPrefixHost(publicPrefixUrl, 'download.kysion.net')
);
const aliOssBaseUrl = normalizePublicPrefixUrl(
  getArgValue('--ali-oss-base-url') ||
    getEnv('KT4_DESKTOP_UPDATE_ALI_OSS_BASE_URL') ||
    'https://bjch-sz.oss-cn-shenzhen.aliyuncs.com/bjch/public/desktop-updates/' + channel
);
const includeAliOssDownloadSource = parseBoolean(
  getArgValue('--include-ali-oss-source') ??
    getEnv('KT4_DESKTOP_UPDATE_INCLUDE_ALI_OSS_SOURCE') ??
    'true'
);
const fallbackBaseUrl = normalizePublicPrefixUrl(
  getArgValue('--fallback-base-url') ||
    getEnv('KT4_DESKTOP_UPDATE_FALLBACK_BASE_URL') ||
    replacePublicPrefixHost(publicPrefixUrl, 'asset.entai.im')
);
const releaseAnnouncementServiceUrl = normalizeServiceBaseUrl(
  getArgValue('--announcement-service-url') ||
    getEnv('KT4_DESKTOP_RELEASE_ANNOUNCEMENT_SERVICE_URL') ||
    getEnv('KT4_ANNOUNCEMENT_SERVICE_URL')
);
const skipReleaseAnnouncement = parseBoolean(
  getArgValue('--skip-release-announcement') ??
    getEnv('KT4_DESKTOP_RELEASE_ANNOUNCEMENT_SKIP') ??
    'false'
);
const releaseAnnouncementRequired = parseBoolean(
  getArgValue('--release-announcement-required') ??
    getEnv('KT4_DESKTOP_RELEASE_ANNOUNCEMENT_REQUIRED') ??
    (releaseAnnouncementServiceUrl ? 'true' : 'false')
);

if (!version) {
  throw new Error('package.json version is required');
}
if (manifestOnly && packagesOnly) {
  throw new Error('--manifest-only and --packages-only cannot be used together.');
}
if (!productName) {
  throw new Error('package.json productName is required');
}
if (!endpoint) {
  throw new Error('Missing MinIO endpoint. Set KT4_DESKTOP_UPDATE_S3_ENDPOINT.');
}
if (!bucket) {
  throw new Error('Missing MinIO bucket. Set KT4_DESKTOP_UPDATE_S3_BUCKET.');
}
if (!publicPrefixUrl) {
  throw new Error('Missing public update base URL. Set KT4_DESKTOP_UPDATE_PUBLIC_BASE_URL.');
}
if (!dryRun && (!accessKeyId || !secretAccessKey)) {
  throw new Error('Missing MinIO credentials. Set KT4_DESKTOP_UPDATE_S3_ACCESS_KEY_ID and KT4_DESKTOP_UPDATE_S3_SECRET_ACCESS_KEY.');
}

const incrementalUploads = collectIncrementalUploads();
const packageUploads = attachIncrementalUploads(collectInstallerUploads(), incrementalUploads);
if (packageUploads.length === 0) {
  throw new Error(`No desktop installer artifacts found in ${releaseDir}`);
}
const selectedPackageUploads = packageUploadFilter
  ? packageUploads.filter((item) => packageUploadFilter.matches(item.manifestPackage))
  : packageUploads;
const selectedPackageKeys = new Set(selectedPackageUploads.map((item) => buildManifestPackageKey(item.manifestPackage)));
const selectedIncrementalUploads = incrementalUploads.filter((item) => selectedPackageKeys.has(buildIncrementalUploadKey(item)));
if (!manifestOnly && packageUploadFilter && selectedPackageUploads.length === 0) {
  throw new Error(`No installer artifact matched --only-package=${packageUploadFilter.raw}`);
}

const publishedAt = new Date().toISOString();
const versionedManifestFileName = `desktop-update-manifest-${version}.json`;
const currentManifestFileName = 'desktop-update-manifest.json';
const historyManifestFileName = 'desktop-update-history.json';
const historyUrl = `${publicPrefixUrl}/${historyManifestFileName}`;
const manifestPackages = await buildManifestPackages({
  packageUploads,
  selectedPackageUploads,
  currentManifestUrl: `${publicPrefixUrl}/${currentManifestFileName}`
});
const manifest = {
  schemaVersion: 1,
  channel,
  latestVersion: version,
  publishedAt,
  releaseNotes,
  releaseNotesMarkdown: releaseNotesPayload.releaseNotesMarkdown,
  releaseNotesFormat: releaseNotesPayload.releaseNotesFormat,
  minSupportedVersion: null,
  historyUrl,
  packages: manifestPackages
};
const historyManifest = await buildUpdateHistoryManifest({
  current: {
    version,
    publishedAt,
    releaseNotes,
    releaseNotesMarkdown: releaseNotesPayload.releaseNotesMarkdown,
    releaseNotesFormat: releaseNotesPayload.releaseNotesFormat,
    minSupportedVersion: null
  },
  historyUrl
});
const manifestBuffer = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
const historyManifestBuffer = Buffer.from(`${JSON.stringify(historyManifest, null, 2)}\n`, 'utf8');
const versionedManifestPath = path.join(releaseDir, versionedManifestFileName);
const currentManifestPath = path.join(releaseDir, currentManifestFileName);
const historyManifestPath = path.join(releaseDir, historyManifestFileName);

if (!dryRun && !packagesOnly) {
  fs.mkdirSync(releaseDir, { recursive: true });
  fs.writeFileSync(versionedManifestPath, manifestBuffer);
  fs.writeFileSync(currentManifestPath, manifestBuffer);
  fs.writeFileSync(historyManifestPath, historyManifestBuffer);
}

const manifestUploads = [
  {
    label: versionedManifestFileName,
    objectKey: joinObjectKey(prefix, versionedManifestFileName),
    contentType: 'application/json; charset=utf-8',
    body: manifestBuffer
  },
  {
    label: historyManifestFileName,
    objectKey: joinObjectKey(prefix, historyManifestFileName),
    contentType: 'application/json; charset=utf-8',
    body: historyManifestBuffer
  },
  {
    label: currentManifestFileName,
    objectKey: joinObjectKey(prefix, currentManifestFileName),
    contentType: 'application/json; charset=utf-8',
    body: manifestBuffer
  }
];
const packageArtifactUploads = [
  ...selectedPackageUploads.map((item) => ({
    label: item.fileName,
    objectKey: item.objectKey,
    contentType: item.contentType,
    body: fs.readFileSync(item.filePath)
  })),
  ...selectedIncrementalUploads.map((item) => ({
    label: item.fileName,
    objectKey: item.objectKey,
    contentType: item.contentType,
    body: fs.readFileSync(item.filePath)
  }))
];
const uploads = packagesOnly ? packageArtifactUploads : manifestOnly ? manifestUploads : [...packageArtifactUploads, ...manifestUploads];

printPlan({ uploads, manifestUrl: `${publicPrefixUrl}/${currentManifestFileName}` });
if (manifestOnly) {
  console.log('Manifest-only mode. Installer artifacts are reused and will not be uploaded.');
}
if (packagesOnly) {
  console.log('Packages-only mode. Update manifests are not written or uploaded.');
}
if (packageUploadFilter && !manifestOnly) {
  console.log(`Package upload filter: ${packageUploadFilter.raw}`);
}
if (preserveExistingPackages) {
  console.log('Preserving non-selected packages from existing manifest.');
}

if (dryRun) {
  console.log('Dry run only. Nothing uploaded.');
  process.exit(0);
}

for (const upload of uploads) {
  await uploadS3Object(upload);
  console.log(`Uploaded ${upload.label} -> s3://${bucket}/${upload.objectKey}`);
}

console.log(`Desktop update manifest URL: ${publicPrefixUrl}/${currentManifestFileName}`);
console.log(`Desktop update history URL: ${historyUrl}`);

if (shouldPublishReleaseAnnouncement()) {
  await publishReleaseAnnouncement().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    if (releaseAnnouncementRequired) {
      throw new Error(`Desktop release announcement failed: ${message}`);
    }
    console.warn(`Skip desktop release announcement: ${message}`);
  });
}


async function buildUpdateHistoryManifest({ current, historyUrl }) {
  const existingVersions = await loadExistingUpdateHistory(historyUrl);
  const byVersion = new Map();
  for (const item of [current, ...existingVersions]) {
    const normalized = normalizeUpdateHistoryEntry(item);
    if (!normalized) {
      continue;
    }
    const key = normalized.version.toLowerCase();
    if (!byVersion.has(key)) {
      byVersion.set(key, normalized);
    }
  }
  const versions = Array.from(byVersion.values())
    .sort((left, right) => compareReleaseVersions(right.version, left.version));

  return {
    schemaVersion: 1,
    channel,
    generatedAt: new Date().toISOString(),
    versions
  };
}

async function buildManifestPackages({ packageUploads, selectedPackageUploads, currentManifestUrl }) {
  const localPackages = packageUploads.map((item) => item.manifestPackage);
  if (!preserveExistingPackages || !packageUploadFilter) {
    return localPackages;
  }

  const existingPackages = await loadExistingManifestPackages(currentManifestUrl);
  const byKey = new Map();
  for (const item of existingPackages) {
    const key = buildManifestPackageKey(item);
    if (key) {
      byKey.set(key, item);
    }
  }
  for (const item of selectedPackageUploads.map((upload) => upload.manifestPackage)) {
    byKey.set(buildManifestPackageKey(item), item);
  }
  for (const item of localPackages) {
    const key = buildManifestPackageKey(item);
    if (key && !byKey.has(key)) {
      byKey.set(key, item);
    }
  }
  return Array.from(byKey.values())
    .sort((left, right) => `${left.platform}:${left.arch}`.localeCompare(`${right.platform}:${right.arch}`));
}

async function loadExistingManifestPackages(currentManifestUrl) {
  if (dryRun || !currentManifestUrl) {
    return [];
  }
  try {
    const response = await fetch(currentManifestUrl, {
      method: 'GET',
      headers: { accept: 'application/json' }
    });
    if (!response.ok) {
      console.warn(`Skip existing update manifest packages: ${response.status} ${response.statusText}`);
      return [];
    }
    const body = await response.json();
    return Array.isArray(body?.packages) ? body.packages.filter(Boolean) : [];
  } catch (error) {
    console.warn(`Skip existing update manifest packages: ${error instanceof Error ? error.message : String(error)}`);
    return [];
  }
}

function buildManifestPackageKey(item) {
  const platform = String(item?.platform ?? '').trim();
  const arch = String(item?.arch ?? '').trim();
  return platform && arch ? `${platform}:${arch}` : '';
}

async function loadExistingUpdateHistory(historyUrl) {
  if (dryRun || !historyUrl) {
    return [];
  }

  try {
    const response = await fetch(historyUrl, {
      method: 'GET',
      headers: { accept: 'application/json' }
    });
    if (response.status === 404) {
      return [];
    }
    if (!response.ok) {
      console.warn(`Skip existing update history: ${response.status} ${response.statusText}`);
      return [];
    }
    const body = await response.json();
    return Array.isArray(body?.versions) ? body.versions : [];
  } catch (error) {
    console.warn(`Skip existing update history: ${error instanceof Error ? error.message : String(error)}`);
    return [];
  }
}

function normalizeUpdateHistoryEntry(value) {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const entryVersion = String(value.version ?? '').trim();
  const entryPublishedAt = String(value.publishedAt ?? '').trim();
  if (!entryVersion || !entryPublishedAt) {
    return null;
  }
  const releaseNotesMarkdown = normalizeReleaseNotesMarkdown(value.releaseNotesMarkdown, entryVersion);
  return {
    version: entryVersion,
    publishedAt: entryPublishedAt,
    releaseNotes: normalizeReleaseNoteList(value.releaseNotes, entryVersion),
    releaseNotesMarkdown,
    releaseNotesFormat: normalizeReleaseNotesFormat(value.releaseNotesFormat, releaseNotesMarkdown),
    minSupportedVersion: typeof value.minSupportedVersion === 'string' && value.minSupportedVersion.trim()
      ? value.minSupportedVersion.trim()
      : null
  };
}

function normalizeReleaseNoteList(value, entryVersion = version) {
  if (!Array.isArray(value)) {
    return [];
  }
  return Array.from(new Set(value
    .map((item) => String(item ?? '').trim())
    .filter(Boolean)
    .filter((item) => !isReleaseNotesStructuralHeading(item, entryVersion))));
}

function compareReleaseVersions(left, right) {
  const leftParts = parseReleaseVersionParts(left);
  const rightParts = parseReleaseVersionParts(right);
  for (let index = 0; index < Math.max(leftParts.length, rightParts.length); index += 1) {
    const leftValue = leftParts[index] ?? 0;
    const rightValue = rightParts[index] ?? 0;
    if (leftValue > rightValue) {
      return 1;
    }
    if (leftValue < rightValue) {
      return -1;
    }
  }
  return 0;
}

function parseReleaseVersionParts(value) {
  return String(value ?? '')
    .trim()
    .split(/[.-]/)
    .map((part) => Number.parseInt(part.replace(/\D+/g, '') || '0', 10))
    .filter((part) => Number.isFinite(part));
}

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

function normalizeReleaseNotesMarkdown(raw, entryVersion = version) {
  if (typeof raw !== 'string') {
    return null;
  }
  const normalized = raw
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((line) => !isMarkdownHeadingLine(line) || !isReleaseNotesStructuralHeading(cleanMarkdownPlainText(line), entryVersion))
    .join('\n')
    .trim();
  if (!normalized) {
    return null;
  }
  return normalized.length > RELEASE_NOTES_MARKDOWN_MAX_LENGTH
    ? normalized.slice(0, RELEASE_NOTES_MARKDOWN_MAX_LENGTH)
    : normalized;
}

function normalizeReleaseNotesFormat(value, markdown = null) {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) {
    return arguments.length >= 2 && markdown ? 'markdown' : null;
  }
  if (normalized !== 'markdown' && normalized !== 'plain-list') {
    if (arguments.length >= 2) {
      return markdown ? 'markdown' : 'plain-list';
    }
    throw new Error('Release notes format must be markdown or plain-list.');
  }
  if (arguments.length < 2) {
    return normalized;
  }
  return normalized === 'markdown' && markdown ? 'markdown' : 'plain-list';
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

function isReleaseNotesStructuralHeading(value, entryVersion = version) {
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

  const normalizedVersion = String(entryVersion ?? '').trim();
  if (!normalizedVersion) {
    return false;
  }
  const escapedVersion = normalizedVersion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedProductName = productName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^(?:(?:${escapedProductName}|bjch|kt4|kt4 desktop|kt4-desktop|kt4 desktop client|kt4-desktop-client)\\s+)?v?${escapedVersion}$`, 'i').test(normalized);
}

function collectInstallerUploads() {
  const files = fs.existsSync(releaseDir) ? fs.readdirSync(releaseDir) : [];
  const uploads = files
    .map((fileName) => {
      const match = fileName.match(new RegExp(`^${escapeRegExp(productName)}-${escapeRegExp(version)}-(darwin|win)-(x64|arm64)\\.(pkg|msi)$`));
      if (!match) {
        return null;
      }
      const platform = match[1] === 'darwin' ? 'darwin' : 'win32';
      const arch = match[2];
      const extension = match[3];
      const filePath = path.join(releaseDir, fileName);
      return buildInstallerUpload({ filePath, fileName, platform, arch, extension });
    })
    .filter(Boolean);

  const existingKeys = new Set(uploads.map((item) => buildManifestPackageKey(item.manifestPackage)));
  for (const arch of ['x64', 'arm64']) {
    const internalMsiPath = path.join(releaseDir, 'msi', `bjch-${version}-win-${arch}.msi`);
    const key = `win32:${arch}`;
    if (existingKeys.has(key) || !fs.existsSync(internalMsiPath)) {
      continue;
    }
    const localizedFileName = `${productName}-${version}-win-${arch}.msi`;
    const upload = buildInstallerUpload({
      filePath: internalMsiPath,
      fileName: localizedFileName,
      platform: 'win32',
      arch,
      extension: 'msi'
    });
    if (upload) {
      uploads.push(upload);
      existingKeys.add(key);
    }
  }

  return uploads
    .sort((left, right) => `${left.manifestPackage.platform}:${left.manifestPackage.arch}`.localeCompare(`${right.manifestPackage.platform}:${right.manifestPackage.arch}`));
}

function collectIncrementalUploads() {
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
      const manifestIncrementalPackage = {
        fromVersion,
        toVersion: version,
        format: 'kt4-file-delta-v1',
        fileName,
        downloadUrl: `${publicPrefixUrl}/${encodePathSegment(version)}/${encodePathSegment(fileName)}`,
        downloadSources: buildDownloadSources(fileName),
        sha256: sha256File(filePath),
        size: stat.size,
        ...pickIncrementalPackageMetadata(metadata)
      };
      return {
        platform,
        arch,
        fileName,
        filePath,
        objectKey: joinObjectKey(prefix, version, fileName),
        contentType: 'application/octet-stream',
        manifestIncrementalPackage
      };
    })
    .filter(Boolean)
    .sort((left, right) => `${left.platform}:${left.arch}:${left.manifestIncrementalPackage.fromVersion}`.localeCompare(`${right.platform}:${right.arch}:${right.manifestIncrementalPackage.fromVersion}`));
}

function attachIncrementalUploads(packageUploads, incrementalUploads) {
  if (!incrementalUploads.length) {
    return packageUploads;
  }
  const byKey = new Map(packageUploads.map((item) => [buildManifestPackageKey(item.manifestPackage), item]));
  for (const item of incrementalUploads) {
    const parent = byKey.get(buildIncrementalUploadKey(item));
    if (!parent) {
      continue;
    }
    parent.manifestPackage.incrementalPackages = [
      ...(parent.manifestPackage.incrementalPackages ?? []),
      item.manifestIncrementalPackage
    ].sort((left, right) => `${left.fromVersion}:${left.fileName}`.localeCompare(`${right.fromVersion}:${right.fileName}`));
  }
  return packageUploads;
}

function buildIncrementalUploadKey(item) {
  return `${item.platform}:${item.arch}`;
}

function buildInstallerUpload({ filePath, fileName, platform, arch, extension }) {
  const stat = fs.statSync(filePath);
  if (!stat.isFile()) {
    return null;
  }
  const objectKey = joinObjectKey(prefix, version, fileName);
  return {
    fileName,
    filePath,
    objectKey,
    contentType: extension === 'pkg' ? 'application/octet-stream' : 'application/x-msi',
    manifestPackage: {
      platform,
      arch,
      fileName,
      downloadUrl: `${publicPrefixUrl}/${encodePathSegment(version)}/${encodePathSegment(fileName)}`,
      downloadSources: buildDownloadSources(fileName),
      sha256: sha256File(filePath),
      size: stat.size
    }
  };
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
  const encodedVersion = encodePathSegment(version);
  const encodedFileName = encodePathSegment(fileName);
  const encodedGitHubAssetName = encodePathSegment(buildGitHubReleaseAssetName(fileName));
  const sources = [
    {
      role: 'accelerated',
      type: 'github',
      label: 'GitHub',
      url: `${githubReleaseBaseUrl}/${encodedGitHubAssetName}`
    },
    {
      role: 'accelerated',
      type: 'cdn',
      region: 'overseas',
      label: '国外下载',
      url: `${publicPrefixUrl}/${encodedVersion}/${encodedFileName}`
    },
    {
      role: 'accelerated',
      type: 'cdn',
      region: 'china',
      label: '国内加速',
      url: `${kysionCdnBaseUrl}/${encodedVersion}/${encodedFileName}`
    }
  ];
  if (includeAliOssDownloadSource && aliOssBaseUrl) {
    sources.push({
      role: 'accelerated',
      type: 'oss',
      region: 'china',
      label: '国内 OSS',
      url: `${aliOssBaseUrl}/${encodedVersion}/${encodedFileName}`
    });
  }
  sources.push({
      role: 'fallback',
      type: 'asset',
      label: '兜底下载',
      url: `${fallbackBaseUrl}/${encodedVersion}/${encodedFileName}`
  });
  return sources;
}

function buildGitHubReleaseAssetName(fileName) {
  const match = fileName.match(new RegExp(`^${escapeRegExp(productName)}-${escapeRegExp(version)}-(darwin|win)-(x64|arm64)\\.(pkg|msi)$`));
  if (!match) {
    return fileName;
  }
  return `bjch-${version}-${match[1]}-${match[2]}.${match[3]}`;
}

async function uploadS3Object(upload) {
  if (upload.body.length > MULTIPART_UPLOAD_THRESHOLD_BYTES) {
    await putS3ObjectMultipart(upload);
    return;
  }
  await putS3Object(upload);
}

function shouldPublishReleaseAnnouncement() {
  return !skipReleaseAnnouncement &&
    !packagesOnly &&
    String(channel).trim().toLowerCase() === 'stable';
}

async function publishReleaseAnnouncement() {
  if (!releaseAnnouncementServiceUrl) {
    if (releaseAnnouncementRequired) {
      throw new Error('announcement service URL is not configured');
    }
    console.warn('Skip desktop release announcement: announcement service URL is not configured.');
    return;
  }
  const createURL = `${releaseAnnouncementServiceUrl}/api/v1/announcements/admin/manage/items`;
  const notesText = releaseNotesPayload.releaseNotesMarkdown ||
    (releaseNotes.length
    ? releaseNotes.map((note) => `- ${note}`).join('\n')
    : '新版本已发布，可前往版本更新重新检测并安装。');
  const body = {
    severity: 'success',
    placements: ['home_card', 'panel', 'modal'],
    locale: 'zh-CN',
    title: `客户端 V${version} 已发布`,
    summary: '新版本已发布，可前往版本更新重新检测并安装。',
    body: notesText,
    priority: 80,
    pinned: false,
    modalOnFirstSeen: false,
    startsAt: publishedAt,
    action: {
      type: 'route',
      label: '检查更新',
      route: 'app-update'
    },
    tags: ['desktop-release', `v${version}`]
  };
  const created = await announcementFetchJSON(createURL, {
    method: 'POST',
    body
  });
  const announcementId = String(created?.data?.id ?? created?.id ?? '').trim();
  if (!announcementId) {
    throw new Error('announcement create response did not include id');
  }
  await announcementFetchJSON(`${createURL}/${encodeURIComponent(announcementId)}/publish`, {
    method: 'POST'
  });
  console.log(`Published desktop release announcement: ${announcementId}`);
}

async function announcementFetchJSON(url, { method, body }) {
  const response = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-KT4-Actor-User-ID': 'desktop-release-publisher',
      'X-KT4-Actor-Username': 'desktop-release-publisher'
    },
    body: body == null ? undefined : JSON.stringify(body)
  });
  const text = await response.text().catch(() => '');
  let parsed = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }
  if (!response.ok) {
    throw new Error(`${method} ${url} failed: ${response.status} ${response.statusText} ${text.slice(0, 500)}`);
  }
  return parsed;
}

async function putS3Object(upload) {
  const bodyHash = sha256(upload.body, 'hex');
  const now = new Date();
  const amzDate = formatAmzDate(now);
  const dateStamp = amzDate.slice(0, 8);
  const targetUrl = buildS3ObjectUrl(upload.objectKey);
  const target = new URL(targetUrl);
  const host = target.host;
  const headersForSignature = {
    'content-type': upload.contentType,
    host,
    'x-amz-content-sha256': bodyHash,
    'x-amz-date': amzDate
  };
  const signedHeaders = Object.keys(headersForSignature).sort().join(';');
  const canonicalHeaders = Object.keys(headersForSignature)
    .sort()
    .map((key) => `${key}:${String(headersForSignature[key]).trim().replace(/\s+/g, ' ')}\n`)
    .join('');
  const canonicalRequest = [
    'PUT',
    target.pathname,
    target.search ? target.search.slice(1) : '',
    canonicalHeaders,
    signedHeaders,
    bodyHash
  ].join('\n');
  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256(Buffer.from(canonicalRequest, 'utf8'), 'hex')
  ].join('\n');
  const signingKey = getSignatureKey(secretAccessKey, dateStamp, region, 's3');
  const signature = hmac(signingKey, stringToSign, 'hex');
  const authorization = [
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}`,
    `SignedHeaders=${signedHeaders}`,
    `Signature=${signature}`
  ].join(', ');

  const response = await fetch(targetUrl, {
    method: 'PUT',
    headers: {
      Authorization: authorization,
      'Content-Type': upload.contentType,
      'X-Amz-Content-Sha256': bodyHash,
      'X-Amz-Date': amzDate
    },
    body: upload.body
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => '');
    throw new Error(`Upload failed for ${upload.label}: ${response.status} ${response.statusText} ${responseText.slice(0, 500)}`);
  }
}


async function putS3ObjectMultipart(upload) {
  const targetUrl = buildS3ObjectUrl(upload.objectKey);
  const uploadId = await createMultipartUpload(targetUrl, upload.contentType);
  const completedParts = [];
  const totalParts = Math.ceil(upload.body.length / MULTIPART_PART_SIZE_BYTES);
  const workerCount = Math.min(MULTIPART_UPLOAD_CONCURRENCY, totalParts);
  let nextPartNumber = 1;

  try {
    await Promise.all(Array.from({ length: workerCount }, async () => {
      while (true) {
        const partNumber = nextPartNumber;
        nextPartNumber += 1;
        if (partNumber > totalParts) {
          return;
        }
        const offset = (partNumber - 1) * MULTIPART_PART_SIZE_BYTES;
        const partBody = upload.body.subarray(offset, Math.min(offset + MULTIPART_PART_SIZE_BYTES, upload.body.length));
        const partUrl = new URL(targetUrl);
        partUrl.searchParams.set('partNumber', String(partNumber));
        partUrl.searchParams.set('uploadId', uploadId);
        const response = await signedS3FetchWithRetry(
          partUrl.toString(),
          {
            method: 'PUT',
            body: partBody,
            contentType: 'application/octet-stream'
          },
          {
            label: upload.label,
            operation: `multipart part ${partNumber}`
          }
        );
        if (!response.ok) {
          throw new Error(`multipart part ${partNumber} failed: ${response.status} ${response.statusText} ${await limitedResponseText(response)}`);
        }
        const etag = response.headers.get('etag');
        if (!etag) {
          throw new Error(`multipart part ${partNumber} did not return ETag`);
        }
        completedParts[partNumber - 1] = { partNumber, etag };
        console.log(`Uploaded multipart ${upload.label} part ${partNumber}/${totalParts}`);
      }
    }));

    await completeMultipartUpload(targetUrl, uploadId, completedParts);
  } catch (error) {
    await abortMultipartUpload(targetUrl, uploadId).catch(() => undefined);
    throw error;
  }
}

async function createMultipartUpload(targetUrl, contentType) {
  const url = new URL(targetUrl);
  url.searchParams.set('uploads', '');
  const response = await signedS3FetchWithRetry(
    url.toString(),
    {
      method: 'POST',
      body: Buffer.alloc(0),
      contentType
    },
    {
      operation: 'create multipart upload'
    }
  );
  const responseText = await response.text().catch(() => '');
  if (!response.ok) {
    throw new Error(`Create multipart upload failed: ${response.status} ${response.statusText} ${responseText.slice(0, 500)}`);
  }
  const uploadId = responseText.match(/<UploadId>([^<]+)<\/UploadId>/)?.[1];
  if (!uploadId) {
    throw new Error('Create multipart upload response did not include UploadId');
  }
  return unescapeXml(uploadId);
}

async function completeMultipartUpload(targetUrl, uploadId, completedParts) {
  const url = new URL(targetUrl);
  url.searchParams.set('uploadId', uploadId);
  const body = Buffer.from([
    '<CompleteMultipartUpload>',
    ...completedParts.map((part) => `<Part><PartNumber>${part.partNumber}</PartNumber><ETag>${escapeXml(part.etag)}</ETag></Part>`),
    '</CompleteMultipartUpload>'
  ].join(''), 'utf8');
  const response = await signedS3FetchWithRetry(
    url.toString(),
    {
      method: 'POST',
      body,
      contentType: 'application/xml; charset=utf-8'
    },
    {
      operation: 'complete multipart upload'
    }
  );
  if (!response.ok) {
    throw new Error(`Complete multipart upload failed: ${response.status} ${response.statusText} ${await limitedResponseText(response)}`);
  }
}

async function abortMultipartUpload(targetUrl, uploadId) {
  const url = new URL(targetUrl);
  url.searchParams.set('uploadId', uploadId);
  await signedS3FetchWithRetry(
    url.toString(),
    {
      method: 'DELETE',
      body: Buffer.alloc(0),
      contentType: 'application/octet-stream'
    },
    {
      operation: 'abort multipart upload'
    }
  );
}

async function signedS3Fetch(targetUrl, { method, body, contentType }) {
  const bodyHash = sha256(body, 'hex');
  const now = new Date();
  const amzDate = formatAmzDate(now);
  const dateStamp = amzDate.slice(0, 8);
  const target = new URL(targetUrl);
  const host = target.host;
  const headersForSignature = {
    'content-type': contentType,
    host,
    'x-amz-content-sha256': bodyHash,
    'x-amz-date': amzDate
  };
  const signedHeaders = Object.keys(headersForSignature).sort().join(';');
  const canonicalHeaders = Object.keys(headersForSignature)
    .sort()
    .map((key) => `${key}:${String(headersForSignature[key]).trim().replace(/\s+/g, ' ')}\n`)
    .join('');
  const canonicalRequest = [
    method,
    target.pathname,
    canonicalQueryString(target),
    canonicalHeaders,
    signedHeaders,
    bodyHash
  ].join('\n');
  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256(Buffer.from(canonicalRequest, 'utf8'), 'hex')
  ].join('\n');
  const signingKey = getSignatureKey(secretAccessKey, dateStamp, region, 's3');
  const signature = hmac(signingKey, stringToSign, 'hex');
  const authorization = [
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}`,
    `SignedHeaders=${signedHeaders}`,
    `Signature=${signature}`
  ].join(', ');

  return fetch(targetUrl, {
    method,
    headers: {
      Authorization: authorization,
      'Content-Type': contentType,
      'X-Amz-Content-Sha256': bodyHash,
      'X-Amz-Date': amzDate
    },
    body: method === 'GET' || method === 'HEAD' ? undefined : body
  });
}

async function signedS3FetchWithRetry(targetUrl, options, context = {}) {
  for (let attempt = 1; attempt <= S3_UPLOAD_MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await signedS3Fetch(targetUrl, options);
      if (!isRetryableS3Status(response.status) || attempt === S3_UPLOAD_MAX_ATTEMPTS) {
        return response;
      }
      await response.arrayBuffer().catch(() => undefined);
      await waitBeforeS3Retry({ attempt, context, reason: `${response.status} ${response.statusText}` });
    } catch (error) {
      if (attempt === S3_UPLOAD_MAX_ATTEMPTS || !isRetryableS3Error(error)) {
        throw error;
      }
      await waitBeforeS3Retry({ attempt, context, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  throw new Error('S3 retry loop exhausted unexpectedly');
}

function isRetryableS3Status(status) {
  return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function isRetryableS3Error(error) {
  const message = error instanceof Error ? error.message : String(error);
  return /fetch failed|socket|ECONNRESET|ETIMEDOUT|EPIPE|UND_ERR_SOCKET/i.test(message);
}

async function waitBeforeS3Retry({ attempt, context, reason }) {
  const delayMs = Math.min(15000, S3_UPLOAD_RETRY_BASE_DELAY_MS * (2 ** (attempt - 1)));
  const target = [context.label, context.operation].filter(Boolean).join(' ');
  console.warn(`Retry S3 upload ${target || 'request'} after attempt ${attempt}: ${reason}`);
  await sleep(delayMs);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function canonicalQueryString(target) {
  return Array.from(target.searchParams.entries())
    .sort(([leftKey, leftValue], [rightKey, rightValue]) => leftKey === rightKey ? leftValue.localeCompare(rightValue) : leftKey.localeCompare(rightKey))
    .map(([key, value]) => `${encodeRfc3986(key)}=${encodeRfc3986(value)}`)
    .join('&');
}

function encodeRfc3986(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

async function limitedResponseText(response) {
  const responseText = await response.text().catch(() => '');
  return responseText.slice(0, 500);
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unescapeXml(value) {
  return String(value)
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function buildS3ObjectUrl(objectKey) {
  if (forcePathStyle) {
    return `${endpoint}/${encodePathSegment(bucket)}/${encodeObjectKey(objectKey)}`;
  }
  const url = new URL(endpoint);
  url.hostname = `${bucket}.${url.hostname}`;
  url.pathname = `/${encodeObjectKey(objectKey)}`;
  return url.toString();
}

function printPlan({ uploads, manifestUrl }) {
  console.log(`Desktop update channel: ${channel}`);
  console.log(`Desktop update version: ${version}`);
  console.log(`MinIO bucket/prefix: ${bucket}/${prefix}`);
  console.log(`Manifest URL: ${manifestUrl}`);
  console.log(`History URL: ${historyUrl}`);
  for (const upload of uploads) {
    console.log(`- ${upload.label} -> s3://${bucket}/${upload.objectKey} (${upload.body.length} bytes)`);
  }
}

function loadEnvFiles() {
  const explicitPath = process.env.KT4_DESKTOP_UPDATE_ENV_FILE?.trim() || process.env.KT4_DESKTOP_RELEASE_ENV_FILE?.trim();
  const envFiles = [
    explicitPath ? path.resolve(explicitPath) : null,
    path.join(rootDir, '.env.release.local'),
    path.join(rootDir, '.env.local'),
    path.join(rootDir, '.env'),
    '/srv/kt4/env/desktop-release.env'
  ].filter(Boolean);

  for (const envFile of envFiles) {
    if (!fs.existsSync(envFile) || !fs.statSync(envFile).isFile()) {
      continue;
    }
    const parsed = parseEnvFile(fs.readFileSync(envFile, 'utf8'));
    for (const [key, value] of parsed.entries()) {
      if (process.env[key] == null || process.env[key] === '') {
        process.env[key] = value;
      }
    }
  }
}

function parseEnvFile(contents) {
  const parsed = new Map();
  for (const line of contents.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }
    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    parsed.set(key, value.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t'));
  }
  return parsed;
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

function hasArg(name) {
  return process.argv.includes(name);
}

function parseBoolean(value) {
  return !['0', 'false', 'no', 'off'].includes(String(value ?? '').trim().toLowerCase());
}

function resolveMultipartPartSizeBytes() {
  const raw =
    getArgValue('--multipart-part-size-mb') ||
    getEnv('KT4_DESKTOP_UPDATE_MULTIPART_PART_SIZE_MB') ||
    '16';
  const value = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(value) || value < 5 || value > 128) {
    throw new Error('KT4_DESKTOP_UPDATE_MULTIPART_PART_SIZE_MB must be an integer between 5 and 128');
  }
  return value * 1024 * 1024;
}

function resolveMultipartUploadThresholdBytes() {
  const raw =
    getArgValue('--multipart-threshold-mb') ||
    getEnv('KT4_DESKTOP_UPDATE_MULTIPART_THRESHOLD_MB') ||
    '80';
  const value = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(value) || value < 1 || value > 5120) {
    throw new Error('KT4_DESKTOP_UPDATE_MULTIPART_THRESHOLD_MB must be an integer between 1 and 5120');
  }
  return value * 1024 * 1024;
}

function resolveMultipartUploadConcurrency() {
  const raw =
    getArgValue('--multipart-concurrency') ||
    getEnv('KT4_DESKTOP_UPDATE_MULTIPART_CONCURRENCY') ||
    '1';
  const value = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(value) || value < 1 || value > 8) {
    throw new Error('KT4_DESKTOP_UPDATE_MULTIPART_CONCURRENCY must be an integer between 1 and 8');
  }
  return value;
}

function parsePackageUploadFilter(value) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return null;
  }
  const filters = raw.split(/[,;]/)
    .map((entry) => {
      const [platformRaw, archRaw] = entry.split(/[:/]/).map((part) => part.trim()).filter(Boolean);
      if (!platformRaw || !archRaw) {
        throw new Error('--only-package must be formatted as platform:arch, for example win32:x64 or win32:x64,win32:arm64');
      }
      const platform = platformRaw === 'win' ? 'win32' : platformRaw;
      return {
        platform,
        arch: archRaw
      };
    });
  if (!filters.length) {
    throw new Error('--only-package must include at least one platform:arch pair');
  }
  return {
    raw,
    matches: (item) => filters.some((filter) => item.platform === filter.platform && item.arch === filter.arch)
  };
}

function normalizeEndpoint(value) {
  const trimmed = String(value ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '';
  }
  const url = new URL(trimmed);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('MinIO endpoint must use HTTP or HTTPS');
  }
  return url.toString().replace(/\/+$/, '');
}

function normalizeServiceBaseUrl(value) {
  const trimmed = String(value ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '';
  }
  const url = new URL(trimmed);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('Service URL must use HTTP or HTTPS');
  }
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/+$/, '');
}

function normalizeObjectPrefix(value) {
  return String(value ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/{2,}/g, '/');
}

function normalizePublicPrefixUrl(value) {
  const trimmed = String(value ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '';
  }
  const url = new URL(trimmed);
  if (url.protocol !== 'https:') {
    throw new Error('Public update base URL must use HTTPS');
  }
  return url.toString().replace(/\/+$/, '');
}

function derivePublicPrefixUrl({ assetPublicBaseUrl, bucket, prefix }) {
  if (!assetPublicBaseUrl || !bucket || !prefix) {
    return '';
  }
  const root = normalizePublicPrefixUrl(assetPublicBaseUrl);
  return `${root}/${encodePathSegment(bucket)}/${prefix.split('/').map(encodePathSegment).join('/')}`;
}

function replacePublicPrefixHost(value, host) {
  if (!value || !host) {
    return '';
  }
  const url = new URL(value);
  url.host = host;
  url.protocol = 'https:';
  return url.toString().replace(/\/+$/, '');
}

function joinObjectKey(...parts) {
  return parts
    .map((part) => String(part ?? '').trim().replace(/^\/+|\/+$/g, ''))
    .filter(Boolean)
    .join('/');
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function sha256(value, encoding) {
  return crypto.createHash('sha256').update(value).digest(encoding);
}

function hmac(key, value, encoding) {
  return crypto.createHmac('sha256', key).update(value).digest(encoding);
}

function getSignatureKey(secret, dateStamp, regionName, serviceName) {
  const kDate = hmac(`AWS4${secret}`, dateStamp);
  const kRegion = hmac(kDate, regionName);
  const kService = hmac(kRegion, serviceName);
  return hmac(kService, 'aws4_request');
}

function formatAmzDate(date) {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, '');
}

function encodeObjectKey(key) {
  return key.split('/').map(encodePathSegment).join('/');
}

function encodePathSegment(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isTruthy(value) {
  return /^(1|true|yes|on)$/i.test(String(value ?? '').trim());
}
