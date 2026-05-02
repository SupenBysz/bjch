import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ENV_FILE_CANDIDATES = ['.env.local', '.env'] as const;
const USER_ENV_DIR_CANDIDATES = [path.join(os.homedir(), '.kt4-desktop')] as const;

function collectAncestorDirs(startDir: string | undefined, target: string[]) {
  if (!startDir) {
    return;
  }
  let current = path.resolve(startDir);
  while (true) {
    if (!target.includes(current)) {
      target.push(current);
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
}

function buildSearchDirs() {
  const dirs: string[] = [];
  collectAncestorDirs(process.cwd(), dirs);
  collectAncestorDirs(__dirname, dirs);
  collectAncestorDirs(path.dirname(process.execPath), dirs);
  return dirs;
}

function resolveSearchDirEnvFilePath() {
  for (const dir of buildSearchDirs()) {
    for (const candidate of ENV_FILE_CANDIDATES) {
      const filePath = path.join(dir, candidate);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        return filePath;
      }
    }
  }
  return null;
}

function resolveUserEnvFilePath() {
  for (const candidate of ENV_FILE_CANDIDATES) {
    for (const userEnvDir of USER_ENV_DIR_CANDIDATES) {
      const userFilePath = path.join(userEnvDir, candidate);
      if (fs.existsSync(userFilePath) && fs.statSync(userFilePath).isFile()) {
        return userFilePath;
      }
    }
  }
  return null;
}

function resolveEnvFilePath() {
  const explicitPath = process.env.KT4_DESKTOP_ENV_FILE?.trim();
  if (explicitPath) {
    return path.resolve(explicitPath);
  }

  return resolveSearchDirEnvFilePath() ?? resolveUserEnvFilePath();
}

function parseEnvFile(contents: string) {
  const parsed = new Map<string, string>();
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
    value = value
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t');
    if (key) {
      parsed.set(key, value);
    }
  }
  return parsed;
}

export function loadDesktopEnv() {
  const envFilePath = resolveEnvFilePath();
  if (!envFilePath) {
    return null;
  }
  const contents = fs.readFileSync(envFilePath, 'utf8');
  const parsed = parseEnvFile(contents);
  for (const [key, value] of parsed.entries()) {
    if (process.env[key] == null || process.env[key] === '') {
      process.env[key] = value;
    }
  }
  return envFilePath;
}
