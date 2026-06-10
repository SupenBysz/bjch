import fs from 'node:fs';
import path from 'node:path';

const PACKAGE_ENV_KEYS = new Set([
  'KT4_DESKTOP_UPDATE_CHANNEL',
  'KT4_DESKTOP_UPDATE_MANIFEST_URL',
  'KT4_DESKTOP_ENABLE_REMOTE_DEBUGGING',
  'KT4_REMOTE_DEBUGGING_PORT'
]);

export function writeDesktopPackageEnvDefaults({ rootDir, targetPath }) {
  if (!rootDir) {
    throw new Error('rootDir is required');
  }
  if (!targetPath) {
    throw new Error('targetPath is required');
  }

  const rootDefaultsPath = path.join(rootDir, '.env.defaults');
  const baseContents = fs.existsSync(rootDefaultsPath)
    ? fs.readFileSync(rootDefaultsPath, 'utf8')
    : '';
  const packageEnv = resolvePackageEnv(rootDir, baseContents);
  validatePackageEnv(packageEnv);

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, mergeEnvContents(baseContents, packageEnv));
}

function resolvePackageEnv(rootDir, baseContents) {
  const fileEnv = new Map();
  for (const envFileName of ['.env.local', '.env']) {
    const envFilePath = path.join(rootDir, envFileName);
    if (!fs.existsSync(envFilePath) || !fs.statSync(envFilePath).isFile()) {
      continue;
    }
    for (const [key, value] of parseEnvFile(fs.readFileSync(envFilePath, 'utf8'))) {
      if (PACKAGE_ENV_KEYS.has(key) && !fileEnv.has(key)) {
        fileEnv.set(key, value);
      }
    }
  }

  const baseEnv = parseEnvFile(baseContents);
  const result = new Map();
  for (const key of PACKAGE_ENV_KEYS) {
    const value = readProcessEnv(key) ?? fileEnv.get(key) ?? baseEnv.get(key);
    if (value != null && value.trim()) {
      result.set(key, value.trim());
    }
  }

  if (!result.has('KT4_DESKTOP_UPDATE_CHANNEL')) {
    result.set('KT4_DESKTOP_UPDATE_CHANNEL', 'stable');
  }
  return result;
}

function validatePackageEnv(packageEnv) {
  const channel = packageEnv.get('KT4_DESKTOP_UPDATE_CHANNEL');
  if (channel && !/^[a-z][a-z0-9_-]{0,31}$/.test(channel)) {
    throw new Error('KT4_DESKTOP_UPDATE_CHANNEL must use lowercase letters, numbers, _ or -');
  }

  const manifestUrl = packageEnv.get('KT4_DESKTOP_UPDATE_MANIFEST_URL') ?? '';
  if (!manifestUrl) {
    if (isTruthy(readProcessEnv('KT4_DESKTOP_PACKAGE_RELEASE')) || isTruthy(readProcessEnv('KT4_REQUIRE_DESKTOP_UPDATE_MANIFEST_URL'))) {
      throw new Error('KT4_DESKTOP_UPDATE_MANIFEST_URL is required for release packaging');
    }
    return;
  }

  let parsed;
  try {
    parsed = new URL(manifestUrl);
  } catch {
    throw new Error('KT4_DESKTOP_UPDATE_MANIFEST_URL must be a valid HTTPS URL');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('KT4_DESKTOP_UPDATE_MANIFEST_URL must use HTTPS');
  }
}

function mergeEnvContents(baseContents, packageEnv) {
  const seen = new Set();
  const lines = baseContents.replace(/\r\n/g, '\n').split('\n');
  const normalizedLines = lines.length > 0 && lines[lines.length - 1] === '' ? lines.slice(0, -1) : lines;
  const mergedLines = normalizedLines.map((line) => {
    const key = parseEnvLineKey(line);
    if (!key || !packageEnv.has(key)) {
      return line;
    }
    seen.add(key);
    return `${key}=${formatEnvValue(packageEnv.get(key) ?? '')}`;
  });

  for (const [key, value] of packageEnv.entries()) {
    if (!seen.has(key)) {
      mergedLines.push(`${key}=${formatEnvValue(value)}`);
    }
  }
  return `${mergedLines.join('\n')}\n`;
}

function parseEnvFile(contents) {
  const parsed = new Map();
  for (const line of String(contents ?? '').split(/\r?\n/)) {
    const key = parseEnvLineKey(line);
    if (!key) {
      continue;
    }
    let value = line.slice(line.indexOf('=') + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    parsed.set(key, value.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t'));
  }
  return parsed;
}

function parseEnvLineKey(line) {
  const trimmed = String(line ?? '').trim();
  if (!trimmed || trimmed.startsWith('#')) {
    return null;
  }
  const separatorIndex = trimmed.indexOf('=');
  if (separatorIndex <= 0) {
    return null;
  }
  return trimmed.slice(0, separatorIndex).trim();
}

function formatEnvValue(value) {
  const normalized = String(value ?? '');
  if (/^[A-Za-z0-9_./:@?&=%+~#-]*$/.test(normalized)) {
    return normalized;
  }
  return JSON.stringify(normalized);
}

function readProcessEnv(key) {
  const value = process.env[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function isTruthy(value) {
  return /^(1|true|yes|on)$/i.test(String(value ?? '').trim());
}
