import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ENV_FILE_CANDIDATES = ['.env.local', '.env'] as const;
const DEFAULT_ENV_FILE_CANDIDATES = ['.env.defaults'] as const;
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
  if (typeof process.resourcesPath === 'string' && process.resourcesPath.trim()) {
    collectAncestorDirs(process.resourcesPath, dirs);
  }
  return dirs;
}

function pushUnique(target: string[], value: string) {
  if (!target.includes(value)) {
    target.push(value);
  }
}

function collectExistingEnvFilePaths(
  dirs: string[],
  candidates: readonly string[],
  target: string[]
) {
  for (const dir of dirs) {
    for (const candidate of candidates) {
      const filePath = path.join(dir, candidate);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        pushUnique(target, filePath);
      }
    }
  }
}

function collectDefaultEnvFilePaths(dirs: string[], target: string[]) {
  for (const dir of dirs) {
    for (const candidate of DEFAULT_ENV_FILE_CANDIDATES) {
      const filePath = path.join(dir, candidate);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        pushUnique(target, filePath);
      }
    }
  }
}

function collectUserEnvFilePaths(target: string[]) {
  for (const userEnvDir of USER_ENV_DIR_CANDIDATES) {
    for (const candidate of ENV_FILE_CANDIDATES) {
      const userFilePath = path.join(userEnvDir, candidate);
      if (fs.existsSync(userFilePath) && fs.statSync(userFilePath).isFile()) {
        pushUnique(target, userFilePath);
      }
    }
  }
}

function resolveEnvFilePaths() {
  const envFilePaths: string[] = [];
  const explicitPath = process.env.KT4_DESKTOP_ENV_FILE?.trim();
  if (explicitPath) {
    pushUnique(envFilePaths, path.resolve(explicitPath));
  }

  const searchDirs = buildSearchDirs();
  collectExistingEnvFilePaths(searchDirs, ENV_FILE_CANDIDATES, envFilePaths);
  collectUserEnvFilePaths(envFilePaths);
  collectDefaultEnvFilePaths(searchDirs, envFilePaths);
  return envFilePaths;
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
  const envFilePaths = resolveEnvFilePaths();
  if (envFilePaths.length === 0) {
    return null;
  }

  for (const envFilePath of envFilePaths) {
    const contents = fs.readFileSync(envFilePath, 'utf8');
    const parsed = parseEnvFile(contents);
    for (const [key, value] of parsed.entries()) {
      if (process.env[key] == null || process.env[key] === '') {
        process.env[key] = value;
      }
    }
  }
  return envFilePaths[0];
}
