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

loadEnvFiles();

const version = String(rootPackage.version ?? '').trim();
const productName = String(rootPackage.productName ?? rootPackage.name ?? '').trim();
const channel = getArgValue('--channel') || getEnv('KT4_DESKTOP_UPDATE_CHANNEL') || 'stable';
const dryRun = hasArg('--dry-run');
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

if (!version) {
  throw new Error('package.json version is required');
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

const packageUploads = collectInstallerUploads();
if (packageUploads.length === 0) {
  throw new Error(`No desktop installer artifacts found in ${releaseDir}`);
}

const manifest = {
  schemaVersion: 1,
  channel,
  latestVersion: version,
  publishedAt: new Date().toISOString(),
  releaseNotes: [],
  minSupportedVersion: null,
  packages: packageUploads.map((item) => item.manifestPackage)
};
const versionedManifestFileName = `desktop-update-manifest-${version}.json`;
const currentManifestFileName = 'desktop-update-manifest.json';
const manifestBuffer = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
const versionedManifestPath = path.join(releaseDir, versionedManifestFileName);
const currentManifestPath = path.join(releaseDir, currentManifestFileName);

if (!dryRun) {
  fs.mkdirSync(releaseDir, { recursive: true });
  fs.writeFileSync(versionedManifestPath, manifestBuffer);
  fs.writeFileSync(currentManifestPath, manifestBuffer);
}

const manifestUploads = [
  {
    label: versionedManifestFileName,
    objectKey: joinObjectKey(prefix, versionedManifestFileName),
    contentType: 'application/json; charset=utf-8',
    body: manifestBuffer
  },
  {
    label: currentManifestFileName,
    objectKey: joinObjectKey(prefix, currentManifestFileName),
    contentType: 'application/json; charset=utf-8',
    body: manifestBuffer
  }
];
const uploads = [
  ...packageUploads.map((item) => ({
    label: item.fileName,
    objectKey: item.objectKey,
    contentType: item.contentType,
    body: fs.readFileSync(item.filePath)
  })),
  ...manifestUploads
];

printPlan({ uploads, manifestUrl: `${publicPrefixUrl}/${currentManifestFileName}` });

if (dryRun) {
  console.log('Dry run only. Nothing uploaded.');
  process.exit(0);
}

for (const upload of uploads) {
  await putS3Object(upload);
  console.log(`Uploaded ${upload.label} -> s3://${bucket}/${upload.objectKey}`);
}

console.log(`Desktop update manifest URL: ${publicPrefixUrl}/${currentManifestFileName}`);

function collectInstallerUploads() {
  const files = fs.existsSync(releaseDir) ? fs.readdirSync(releaseDir) : [];
  return files
    .map((fileName) => {
      const match = fileName.match(new RegExp(`^${escapeRegExp(productName)}-${escapeRegExp(version)}-(darwin|win)-(x64|arm64)\\.(pkg|msi)$`));
      if (!match) {
        return null;
      }
      const platform = match[1] === 'darwin' ? 'darwin' : 'win32';
      const arch = match[2];
      const extension = match[3];
      const filePath = path.join(releaseDir, fileName);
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
          sha256: sha256File(filePath),
          size: stat.size
        }
      };
    })
    .filter(Boolean)
    .sort((left, right) => `${left.manifestPackage.platform}:${left.manifestPackage.arch}`.localeCompare(`${right.manifestPackage.platform}:${right.manifestPackage.arch}`));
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
  for (const upload of uploads) {
    console.log(`- ${upload.label} -> s3://${bucket}/${upload.objectKey} (${upload.body.length} bytes)`);
  }
}

function loadEnvFiles() {
  const explicitPath = process.env.KT4_DESKTOP_UPDATE_ENV_FILE?.trim();
  const envFiles = [
    explicitPath ? path.resolve(explicitPath) : null,
    path.join(rootDir, '.env.local'),
    path.join(rootDir, '.env')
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
