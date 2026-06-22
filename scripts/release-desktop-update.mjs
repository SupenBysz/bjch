#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const rootDir = process.cwd();
const require = createRequire(import.meta.url);
const packageJson = require(path.join(rootDir, 'package.json'));
const releaseDir = path.join(rootDir, 'release');

loadEnvFiles();

const version = String(getArgValue('--version') || packageJson.version || '').trim();
const channel = String(getArgValue('--channel') || getEnv('KT4_DESKTOP_UPDATE_CHANNEL') || 'stable').trim();
const productName = String(packageJson.productName || packageJson.name || '').trim();
const dryRun = hasArg('--dry-run');
const skipMainUpload = hasArg('--skip-main-upload');
const skipGitHub = hasArg('--skip-github');
const skipOss = hasArg('--skip-oss');
const skipCdnRefresh = hasArg('--skip-cdn-refresh');
const skipAdminSync = hasArg('--skip-admin-sync');
const skipPublicVerify = hasArg('--skip-public-verify');
const failOnMissingOptional = parseBoolean(getArgValue('--strict') ?? getEnv('KT4_DESKTOP_RELEASE_STRICT') ?? 'false');

const github = {
  token: getEnv('GITHUB_TOKEN') || getEnv('KT4_DESKTOP_RELEASE_GITHUB_TOKEN'),
  owner: getArgValue('--github-owner') || getEnv('GITHUB_OWNER') || getEnv('KT4_DESKTOP_RELEASE_GITHUB_OWNER') || 'SupenBysz',
  repo: getArgValue('--github-repo') || getEnv('GITHUB_REPO') || getEnv('KT4_DESKTOP_RELEASE_GITHUB_REPO') || 'bjch'
};

const oss = {
  accessKeyId: getEnv('ALIYUN_ACCESS_KEY_ID') || getEnv('KT4_DESKTOP_RELEASE_ALIYUN_ACCESS_KEY_ID'),
  accessKeySecret: getEnv('ALIYUN_ACCESS_KEY_SECRET') || getEnv('KT4_DESKTOP_RELEASE_ALIYUN_ACCESS_KEY_SECRET'),
  bucket: getEnv('ALIYUN_OSS_BUCKET') || getEnv('KT4_DESKTOP_RELEASE_ALIYUN_OSS_BUCKET') || 'bjch-sz',
  endpoint: normalizeEndpoint(getEnv('ALIYUN_OSS_ENDPOINT') || getEnv('KT4_DESKTOP_RELEASE_ALIYUN_OSS_ENDPOINT') || 'https://bjch-sz.oss-cn-shenzhen.aliyuncs.com'),
  prefix: normalizeObjectPrefix(getEnv('KT4_DESKTOP_RELEASE_ALIYUN_OSS_PREFIX') || `bjch/public/desktop-updates/${channel}`)
};

const cdn = {
  accessKeyId: getEnv('ALIYUN_CDN_ACCESS_KEY_ID') || getEnv('ALIYUN_ACCESS_KEY_ID') || getEnv('KT4_DESKTOP_RELEASE_ALIYUN_ACCESS_KEY_ID'),
  accessKeySecret: getEnv('ALIYUN_CDN_ACCESS_KEY_SECRET') || getEnv('ALIYUN_ACCESS_KEY_SECRET') || getEnv('KT4_DESKTOP_RELEASE_ALIYUN_ACCESS_KEY_SECRET'),
  hosts: parseList(getArgValue('--cdn-hosts') || getEnv('KT4_DESKTOP_RELEASE_CDN_HOSTS') || 'download.entai.im,download.kysion.net')
};

const adminSync = {
  url: getArgValue('--admin-sync-url') || getEnv('KT4_DESKTOP_RELEASE_ADMIN_SYNC_URL') || 'https://api.bjch.cc/api/v1/admin/releases/desktop/sync',
  token: getEnv('KT4_DESKTOP_RELEASE_ADMIN_SYNC_TOKEN') || getEnv('KT4_ADMIN_ACCESS_TOKEN')
};

const publicManifestUrl = getArgValue('--public-manifest-url') ||
  getEnv('KT4_DESKTOP_RELEASE_PUBLIC_MANIFEST_URL') ||
  `https://api.bjch.cc/api/v1/releases/desktop/manifest?channel=${encodeURIComponent(channel)}`;

if (!version) {
  throw new Error('Release version is required. Set package.json version or pass --version.');
}
if (!channel) {
  throw new Error('Release channel is required. Pass --channel=beta or --channel=stable.');
}
if (!productName) {
  throw new Error('package.json productName is required.');
}

const packages = collectReleasePackages();
const packageKeys = new Set(packages.map((item) => buildReleaseArtifactKey(item)));
const incrementalPackages = collectIncrementalReleasePackages(packageKeys);
let manifestFiles = collectManifestFiles();

printHeader();
printCredentialStatus();
printPackagePlan(packages, incrementalPackages);
printManifestPlan(manifestFiles);

if (packages.length === 0) {
  throw new Error(`No installer artifacts found for ${version} in ${releaseDir}.`);
}

if (!dryRun && !skipMainUpload) {
  runNodeScript('scripts/publish-desktop-update-minio.mjs', buildForwardedPublishArgs());
  manifestFiles = collectManifestFiles();
  printRefreshedManifestPlan(manifestFiles);
} else {
  console.log(skipMainUpload ? 'Skip primary object storage upload.' : 'Dry run: primary object storage upload is not executed.');
}

if (!skipGitHub) {
  await publishGitHubRelease([...packages, ...incrementalPackages]);
} else {
  console.log('Skip GitHub Release mirror.');
}

if (!skipOss) {
  await publishOssMirror([
    ...packages.map((item) => item.upload),
    ...incrementalPackages.map((item) => item.upload),
    ...manifestFiles
  ]);
} else {
  console.log('Skip Alibaba OSS mirror.');
}

if (!skipCdnRefresh) {
  await refreshCdnManifests();
} else {
  console.log('Skip CDN refresh.');
}

if (!skipAdminSync) {
  await syncAdminSnapshot();
} else {
  console.log('Skip admin-service release snapshot sync.');
}

if (!skipPublicVerify) {
  await verifyPublicManifest();
} else {
  console.log('Skip public manifest verification.');
}

console.log('Desktop release automation finished.');

function printHeader() {
  console.log(`Desktop release version: ${version}`);
  console.log(`Desktop release channel: ${channel}`);
  console.log(`Dry run: ${dryRun ? 'yes' : 'no'}`);
}

function printCredentialStatus() {
  const rows = [
    ['GitHub token', Boolean(github.token)],
    ['Alibaba OSS credentials', Boolean(oss.accessKeyId && oss.accessKeySecret)],
    ['Alibaba CDN refresh credentials', Boolean(cdn.accessKeyId && cdn.accessKeySecret)],
    ['Admin sync token', Boolean(adminSync.token)]
  ];
  console.log('Credential status:');
  for (const [name, ok] of rows) {
    console.log(`- ${name}: ${ok ? 'configured' : 'missing'}`);
  }
}

function printPackagePlan(items, incrementalItems = []) {
  console.log('Package artifacts:');
  for (const item of items) {
    console.log(`- ${item.platform}/${item.arch}: ${item.fileName} (${item.size} bytes, sha256 ${item.sha256})`);
  }
  if (incrementalItems.length) {
    console.log('Incremental package artifacts:');
    for (const item of incrementalItems) {
      console.log(`- ${item.platform}/${item.arch}: ${item.fileName} (${item.size} bytes, sha256 ${item.sha256})`);
    }
  }
}

function printManifestPlan(items) {
  console.log('Manifest artifacts:');
  for (const item of items) {
    console.log(`- ${item.fileName} -> ${item.objectKey} (${item.body.length} bytes)`);
  }
}

function printRefreshedManifestPlan(items) {
  console.log('Manifest artifacts after primary upload:');
  for (const item of items) {
    console.log(`- ${item.fileName} -> ${item.objectKey} (${item.body.length} bytes)`);
  }
}

function collectReleasePackages() {
  const files = fs.existsSync(releaseDir) ? fs.readdirSync(releaseDir) : [];
  const byKey = new Map();
  for (const fileName of files) {
    const match = fileName.match(new RegExp(`^${escapeRegExp(productName)}-${escapeRegExp(version)}-(darwin|win)-(x64|arm64)\\.(pkg|msi)$`));
    if (!match) {
      continue;
    }
    const platform = match[1] === 'darwin' ? 'darwin' : 'win32';
    const arch = match[2];
    const extension = match[3];
    const filePath = path.join(releaseDir, fileName);
    byKey.set(`${platform}:${arch}`, buildPackageRecord({ platform, arch, extension, fileName, filePath }));
  }
  for (const arch of ['x64', 'arm64']) {
    const key = `win32:${arch}`;
    if (byKey.has(key)) {
      continue;
    }
    const filePath = path.join(releaseDir, 'msi', `bjch-${version}-win-${arch}.msi`);
    if (!fs.existsSync(filePath)) {
      continue;
    }
    const fileName = `${productName}-${version}-win-${arch}.msi`;
    byKey.set(key, buildPackageRecord({ platform: 'win32', arch, extension: 'msi', fileName, filePath }));
  }
  return Array.from(byKey.values())
    .sort((left, right) => `${left.platform}:${left.arch}`.localeCompare(`${right.platform}:${right.arch}`));
}

function collectIncrementalReleasePackages(packageKeys) {
  const files = fs.existsSync(releaseDir) ? fs.readdirSync(releaseDir) : [];
  return files
    .map((fileName) => {
      const match = fileName.match(new RegExp(`^bjch-(.+)-to-${escapeRegExp(version)}-(darwin|win)-(x64|arm64)\\.kt4patch$`));
      if (!match) {
        return null;
      }
      const platform = match[2] === 'darwin' ? 'darwin' : 'win32';
      const arch = match[3];
      if (!packageKeys.has(`${platform}:${arch}`)) {
        return null;
      }
      const filePath = path.join(releaseDir, fileName);
      return buildIncrementalPackageRecord({ platform, arch, fileName, filePath });
    })
    .filter(Boolean)
    .sort((left, right) => `${left.platform}:${left.arch}:${left.fileName}`.localeCompare(`${right.platform}:${right.arch}:${right.fileName}`));
}

function buildReleaseArtifactKey(item) {
  return `${item.platform}:${item.arch}`;
}

function buildPackageRecord({ platform, arch, extension, fileName, filePath }) {
  const stat = fs.statSync(filePath);
  if (!stat.isFile()) {
    throw new Error(`Package artifact is not a file: ${filePath}`);
  }
  const objectKey = joinObjectKey(oss.prefix, version, fileName);
  const body = fs.readFileSync(filePath);
  return {
    platform,
    arch,
    extension,
    fileName,
    filePath,
    size: stat.size,
    sha256: sha256(body, 'hex'),
    githubAssetName: buildGitHubReleaseAssetName(fileName),
    upload: {
      label: fileName,
      fileName,
      objectKey,
      contentType: extension === 'pkg' ? 'application/octet-stream' : 'application/x-msi',
      body
    }
  };
}

function buildIncrementalPackageRecord({ platform, arch, fileName, filePath }) {
  const stat = fs.statSync(filePath);
  if (!stat.isFile()) {
    throw new Error(`Incremental package artifact is not a file: ${filePath}`);
  }
  const objectKey = joinObjectKey(oss.prefix, version, fileName);
  const body = fs.readFileSync(filePath);
  return {
    platform,
    arch,
    extension: 'kt4patch',
    fileName,
    filePath,
    size: stat.size,
    sha256: sha256(body, 'hex'),
    githubAssetName: fileName,
    upload: {
      label: fileName,
      fileName,
      objectKey,
      contentType: 'application/octet-stream',
      body
    }
  };
}

function collectManifestFiles() {
  const names = [
    'desktop-update-manifest.json',
    `desktop-update-manifest-${version}.json`,
    'desktop-update-history.json'
  ];
  const result = [];
  for (const fileName of names) {
    const filePath = path.join(releaseDir, fileName);
    if (!fs.existsSync(filePath)) {
      continue;
    }
    result.push({
      label: fileName,
      fileName,
      objectKey: joinObjectKey(oss.prefix, fileName),
      contentType: 'application/json; charset=utf-8',
      body: fs.readFileSync(filePath)
    });
  }
  return result;
}

function buildForwardedPublishArgs() {
  const args = [`--channel=${channel}`];
  const releaseNotesFile = getArgValue('--release-notes-file');
  if (releaseNotesFile) {
    args.push(`--release-notes-file=${releaseNotesFile}`);
  }
  const releaseNotes = getArgValue('--release-notes');
  if (releaseNotes) {
    args.push(`--release-notes=${releaseNotes}`);
  }
  const releaseNotesFormat = getArgValue('--release-notes-format');
  if (releaseNotesFormat) {
    args.push(`--release-notes-format=${releaseNotesFormat}`);
  }
  const preserveExistingPackages = getArgValue('--preserve-existing-packages');
  if (preserveExistingPackages) {
    args.push(`--preserve-existing-packages=${preserveExistingPackages}`);
  }
  const onlyPackage = getArgValue('--only-package');
  if (onlyPackage) {
    args.push(`--only-package=${onlyPackage}`);
  }
  if (hasArg('--packages-only')) {
    args.push('--packages-only');
  }
  if (hasArg('--manifest-only')) {
    args.push('--manifest-only');
  }
  if (hasArg('--skip-release-announcement')) {
    args.push('--skip-release-announcement');
  }
  return args;
}

function runNodeScript(scriptPath, args) {
  console.log(`Run ${scriptPath} ${args.join(' ')}`);
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: rootDir,
    env: process.env,
    stdio: 'inherit'
  });
  if (result.status !== 0) {
    throw new Error(`${scriptPath} failed with exit code ${result.status}`);
  }
}

async function publishGitHubRelease(items) {
  requireCredentials('GitHub token', github.token, !skipGitHub);
  console.log(`GitHub Release: ${github.owner}/${github.repo}@v${version}`);
  if (dryRun) {
    for (const item of items) {
      console.log(`- would upload ${item.githubAssetName} (${item.size} bytes)`);
    }
    return;
  }

  await ensureGitHubRepositoryInitialized();
  const release = await ensureGitHubRelease();
  const existingAssets = await githubRequestJson(release.assets_url);
  const byName = new Map(existingAssets.map((asset) => [asset.name, asset]));
  for (const item of items) {
    const existing = byName.get(item.githubAssetName);
    if (existing && Number(existing.size) === item.size) {
      console.log(`GitHub asset already current: ${item.githubAssetName}`);
      continue;
    }
    if (existing) {
      await githubRequest(`https://api.github.com/repos/${github.owner}/${github.repo}/releases/assets/${existing.id}`, {
        method: 'DELETE'
      });
      console.log(`Deleted stale GitHub asset: ${item.githubAssetName}`);
    }
    const uploadURL = release.upload_url.replace(/\{.*$/, '');
    const target = `${uploadURL}?name=${encodeURIComponent(item.githubAssetName)}`;
    await githubRequest(target, {
      method: 'POST',
      headers: { 'Content-Type': item.upload.contentType },
      body: item.upload.body
    });
    console.log(`Uploaded GitHub asset: ${item.githubAssetName}`);
  }
}

async function ensureGitHubRepositoryInitialized() {
  const readmeURL = `https://api.github.com/repos/${github.owner}/${github.repo}/contents/README.md`;
  const existing = await githubRequest(readmeURL, { method: 'GET', allow404: true });
  if (existing.status !== 404) {
    return;
  }
  await githubRequest(readmeURL, {
    method: 'PUT',
    body: Buffer.from(JSON.stringify({
      message: 'docs: initialize release asset repository',
      content: Buffer.from('BJCH Release Assets\n\nThis repository stores public desktop release assets only.\n', 'utf8').toString('base64')
    }), 'utf8'),
    headers: { 'Content-Type': 'application/json' }
  });
  console.log('Initialized empty GitHub release repository with README.md');
}

async function ensureGitHubRelease() {
  const releaseURL = `https://api.github.com/repos/${github.owner}/${github.repo}/releases/tags/v${encodeURIComponent(version)}`;
  const existing = await githubRequest(releaseURL, { method: 'GET', allow404: true });
  if (existing.status !== 404) {
    return JSON.parse(await existing.text());
  }
  return githubRequestJson(`https://api.github.com/repos/${github.owner}/${github.repo}/releases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: Buffer.from(JSON.stringify({
      tag_name: `v${version}`,
      name: `v${version}`,
      prerelease: version.includes('-'),
      draft: false
    }), 'utf8')
  });
}

async function githubRequestJson(url, options = {}) {
  const response = await githubRequest(url, options);
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function githubRequest(url, options = {}) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'kt4-desktop-release-automation',
    ...(options.headers || {})
  };
  if (github.token) {
    headers.Authorization = `Bearer ${github.token}`;
  }
  const response = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body
  });
  if (!response.ok && !(options.allow404 && response.status === 404)) {
    const text = await response.text().catch(() => '');
    throw new Error(`GitHub request failed: ${response.status} ${response.statusText} ${text.slice(0, 300)}`);
  }
  return response;
}

async function publishOssMirror(uploads) {
  requireCredentials('Alibaba OSS credentials', oss.accessKeyId && oss.accessKeySecret, !skipOss);
  console.log(`Alibaba OSS mirror: ${oss.bucket}/${oss.prefix}`);
  if (dryRun) {
    for (const upload of uploads) {
      console.log(`- would upload ${upload.objectKey} (${upload.body.length} bytes)`);
    }
    return;
  }
  for (const upload of uploads) {
    await putOssObject(upload);
    console.log(`Uploaded OSS object: ${upload.objectKey}`);
  }
}

async function putOssObject(upload) {
  const url = buildOssObjectUrl(upload.objectKey);
  const date = new Date().toUTCString();
  const contentMD5 = crypto.createHash('md5').update(upload.body).digest('base64');
  const ossHeaders = {
    'x-oss-object-acl': 'public-read'
  };
  const canonicalizedOssHeaders = Object.keys(ossHeaders)
    .sort()
    .map((key) => `${key}:${ossHeaders[key]}\n`)
    .join('');
  const canonicalResource = `/${oss.bucket}/${upload.objectKey}`;
  const stringToSign = ['PUT', contentMD5, upload.contentType, date, `${canonicalizedOssHeaders}${canonicalResource}`].join('\n');
  const signature = crypto.createHmac('sha1', oss.accessKeySecret).update(stringToSign).digest('base64');
  const response = await putObjectWithNodeHttp(url, {
    Authorization: `OSS ${oss.accessKeyId}:${signature}`,
    'Content-MD5': contentMD5,
    'Content-Type': upload.contentType,
    'Content-Length': upload.body.length,
    Connection: 'close',
    Date: date,
    ...ossHeaders
  }, upload.body);
  if (response.statusCode < 200 || response.statusCode >= 300) {
    throw new Error(`OSS upload failed for ${upload.objectKey}: ${response.statusCode} ${response.statusMessage} ${response.body.slice(0, 300)}`);
  }
}

function putObjectWithNodeHttp(url, headers, body) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const transport = target.protocol === 'http:' ? http : https;
    let settled = false;
    function settle(value) {
      if (settled) {
        return;
      }
      settled = true;
      resolve(value);
    }
    const request = transport.request({
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port || undefined,
      path: `${target.pathname}${target.search}`,
      method: 'PUT',
      headers,
      timeout: 15 * 60 * 1000
    }, (response) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      const complete = () => {
        settle({
          statusCode: response.statusCode ?? 0,
          statusMessage: response.statusMessage ?? '',
          body: Buffer.concat(chunks).toString('utf8')
        });
      };
      response.on('end', complete);
      response.on('close', complete);
    });
    request.on('timeout', () => {
      request.destroy(new Error(`OSS upload timed out after ${15 * 60}s`));
    });
    request.on('error', reject);
    request.end(body);
  });
}

function buildOssObjectUrl(objectKey) {
  const endpoint = new URL(oss.endpoint);
  const encodedKey = encodeObjectKey(objectKey);
  if (endpoint.hostname.startsWith(`${oss.bucket}.`) || endpoint.hostname.includes('oss-accesspoint')) {
    endpoint.pathname = `/${encodedKey}`;
    return endpoint.toString();
  }
  endpoint.pathname = `/${encodePathSegment(oss.bucket)}/${encodedKey}`;
  return endpoint.toString();
}

async function refreshCdnManifests() {
  requireCredentials('Alibaba CDN refresh credentials', cdn.accessKeyId && cdn.accessKeySecret, !skipCdnRefresh);
  const manifestPaths = [
    'desktop-update-manifest.json',
    `desktop-update-manifest-${version}.json`,
    'desktop-update-history.json'
  ];
  const urls = cdn.hosts.flatMap((host) => manifestPaths.map((name) => `https://${host}/${joinObjectKey(oss.prefix, name)}`));
  console.log('CDN refresh paths:');
  for (const url of urls) {
    console.log(`- ${url}`);
  }
  if (dryRun) {
    return;
  }
  const params = {
    Action: 'RefreshObjectCaches',
    Version: '2018-05-10',
    Format: 'JSON',
    AccessKeyId: cdn.accessKeyId,
    SignatureMethod: 'HMAC-SHA1',
    SignatureVersion: '1.0',
    SignatureNonce: crypto.randomUUID(),
    Timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    ObjectPath: urls.join('\n'),
    ObjectType: 'File'
  };
  const canonical = Object.keys(params).sort().map((key) => `${encodeAliyun(key)}=${encodeAliyun(params[key])}`).join('&');
  const stringToSign = `GET&%2F&${encodeAliyun(canonical)}`;
  const signature = crypto.createHmac('sha1', `${cdn.accessKeySecret}&`).update(stringToSign).digest('base64');
  const response = await fetch(`https://cdn.aliyuncs.com/?${canonical}&Signature=${encodeAliyun(signature)}`);
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`CDN refresh failed: ${response.status} ${response.statusText} ${text.slice(0, 300)}`);
  }
  const payload = text ? JSON.parse(text) : {};
  console.log(`CDN refresh accepted: ${payload.RefreshTaskId || payload.RequestId || 'OK'}`);
}

async function syncAdminSnapshot() {
  if (!adminSync.token) {
    const message = 'Admin sync token is missing. Set KT4_DESKTOP_RELEASE_ADMIN_SYNC_TOKEN.';
    if (failOnMissingOptional) {
      throw new Error(message);
    }
    console.warn(`Skip admin-service release snapshot sync: ${message}`);
    return;
  }
  console.log(`Admin release snapshot sync: ${adminSync.url}`);
  if (dryRun) {
    return;
  }
  const response = await fetch(adminSync.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminSync.token}`,
      'Content-Type': 'application/json',
      'X-Trace-Id': `desktop-release-${version}-${Date.now()}`
    },
    body: Buffer.from('{}', 'utf8')
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Admin release snapshot sync failed: ${response.status} ${response.statusText} ${text.slice(0, 300)}`);
  }
  console.log('Admin release snapshot sync completed.');
}

async function verifyPublicManifest() {
  console.log(`Verify public manifest: ${publicManifestUrl}`);
  if (dryRun) {
    return;
  }
  const url = new URL(publicManifestUrl);
  url.searchParams.set('cacheBust', String(Date.now()));
  const response = await fetch(url);
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Public manifest request failed: ${response.status} ${response.statusText} ${text.slice(0, 300)}`);
  }
  const manifest = JSON.parse(text);
  if (String(manifest.latestVersion || '') !== version) {
    throw new Error(`Public manifest latestVersion=${manifest.latestVersion}, want ${version}`);
  }
  const githubSources = [];
  for (const pkg of manifest.packages || []) {
    for (const source of pkg.downloadSources || []) {
      if (source.type === 'github') {
        githubSources.push(source.url);
      }
    }
    for (const incrementalPackage of pkg.incrementalPackages || []) {
      for (const source of incrementalPackage.downloadSources || []) {
        if (source.type === 'github') {
          githubSources.push(source.url);
        }
      }
    }
  }
  if (githubSources.length === 0) {
    throw new Error('Public manifest does not include GitHub download sources.');
  }
  for (const source of githubSources) {
    const isFullPackageAsset = /\/releases\/download\/v(?!v)[^/]+\/bjch-[^/]+-(darwin|win)-(x64|arm64)\.(pkg|msi)$/.test(source);
    const isIncrementalAsset = /\/releases\/download\/v(?!v)[^/]+\/bjch-[^/]+-to-[^/]+-(darwin|win)-(x64|arm64)\.kt4patch$/.test(source);
    if (!isFullPackageAsset && !isIncrementalAsset) {
      throw new Error(`Public manifest contains non-stable GitHub asset URL: ${source}`);
    }
  }
  console.log(`Public manifest verified: ${manifest.latestVersion}, GitHub sources=${githubSources.length}`);
}

function requireCredentials(label, ok, required) {
  if (ok) {
    return;
  }
  const message = `${label} is missing.`;
  if (required && !dryRun) {
    throw new Error(message);
  }
  console.warn(`Warning: ${message}`);
}

function buildGitHubReleaseAssetName(fileName) {
  const match = fileName.match(new RegExp(`^${escapeRegExp(productName)}-${escapeRegExp(version)}-(darwin|win)-(x64|arm64)\\.(pkg|msi)$`));
  if (!match) {
    return fileName;
  }
  return `bjch-${version}-${match[1]}-${match[2]}.${match[3]}`;
}

function loadEnvFiles() {
  const explicitPath = process.env.KT4_DESKTOP_RELEASE_ENV_FILE?.trim() || process.env.KT4_DESKTOP_UPDATE_ENV_FILE?.trim();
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
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    parsed.set(key, value.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t'));
  }
  return parsed;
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

function getEnv(name) {
  const value = process.env[name];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function parseBoolean(value) {
  return ['1', 'true', 'yes', 'on'].includes(String(value ?? '').trim().toLowerCase());
}

function parseList(value) {
  return String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
}

function normalizeEndpoint(value) {
  const input = String(value || '').trim();
  if (!input) {
    return '';
  }
  return input.replace(/\/+$/, '');
}

function normalizeObjectPrefix(value) {
  return String(value || '').trim().replace(/^\/+|\/+$/g, '');
}

function joinObjectKey(...parts) {
  return parts.map((part) => normalizeObjectPrefix(part)).filter(Boolean).join('/');
}

function encodePathSegment(value) {
  return encodeURIComponent(String(value)).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

function encodeObjectKey(objectKey) {
  return String(objectKey).split('/').map(encodePathSegment).join('/');
}

function encodeAliyun(value) {
  return encodeURIComponent(String(value))
    .replace(/\+/g, '%20')
    .replace(/\*/g, '%2A')
    .replace(/%7E/g, '~');
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sha256(buffer, encoding) {
  return crypto.createHash('sha256').update(buffer).digest(encoding);
}
