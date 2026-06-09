import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';

const SIGNABLE_BINARY_EXTENSIONS = new Set(['.exe', '.dll', '.node']);
const DEFAULT_TIMESTAMP_URL = 'http://timestamp.digicert.com';

export function isWindowsReleasePackaging() {
  return isTruthy(process.env.KT4_DESKTOP_PACKAGE_RELEASE) || isTruthy(process.env.KT4_REQUIRE_WINDOWS_CODE_SIGNING);
}

export async function signWindowsAppDirectory({ appDir }) {
  const files = collectSignableBinaries(appDir);
  const mainExecutable = path.join(appDir, 'bjch.exe');
  if (fs.existsSync(mainExecutable) && !files.includes(mainExecutable)) {
    files.unshift(mainExecutable);
  }
  return signWindowsFiles(files, 'Windows app binary');
}

export async function signWindowsInstaller({ filePath }) {
  return signWindowsFiles([filePath], 'Windows installer');
}

export async function verifyWindowsSignatureForRelease(filePath, label) {
  const releaseRequired = isWindowsReleasePackaging();
  if (!releaseRequired) {
    return;
  }
  if (process.platform !== 'win32') {
    throw new Error(`${label} signature verification must run on the Windows builder.`);
  }
  const status = getAuthenticodeSignatureStatus(filePath);
  if (status !== 'Valid') {
    throw new Error(`${label} is not Authenticode signed: ${filePath} (${status || 'unknown'})`);
  }
}

function signWindowsFiles(files, label) {
  const releaseRequired = isWindowsReleasePackaging();
  if (isTruthy(process.env.KT4_SKIP_WINDOWS_CODE_SIGNING)) {
    if (releaseRequired) {
      throw new Error('KT4_SKIP_WINDOWS_CODE_SIGNING cannot be used for release packaging.');
    }
    console.warn(`[windows-signing] skipped ${label} signing by KT4_SKIP_WINDOWS_CODE_SIGNING.`);
    return { signed: false };
  }
  if (files.length === 0) {
    return { signed: false };
  }
  const config = resolveSigningConfig();
  if (!config.enabled) {
    if (releaseRequired) {
      throw new Error(config.reason);
    }
    console.warn(`[windows-signing] ${config.reason}`);
    return { signed: false };
  }
  if (process.platform !== 'win32') {
    if (releaseRequired) {
      throw new Error(`${label} signing must run on the Windows builder.`);
    }
    console.warn(`[windows-signing] skipped ${label} signing outside Windows.`);
    return { signed: false };
  }

  for (const filePath of files) {
    const args = buildSigntoolArgs(config, filePath);
    const result = spawnSync(config.signtoolPath, args, {
      encoding: 'utf8',
      stdio: 'pipe'
    });
    if (result.status !== 0) {
      process.stdout.write(result.stdout ?? '');
      process.stderr.write(result.stderr ?? '');
      throw new Error(`${label} signing failed: ${filePath}`);
    }
    const status = getAuthenticodeSignatureStatus(filePath);
    if (status !== 'Valid') {
      throw new Error(`${label} signature verification failed: ${filePath} (${status || 'unknown'})`);
    }
  }
  console.log(`[windows-signing] signed ${files.length} ${label} file(s).`);
  return { signed: true };
}

function resolveSigningConfig() {
  const signtoolPath = process.env.KT4_WINDOWS_SIGNTOOL_PATH || findCommand('signtool');
  if (!signtoolPath) {
    return {
      enabled: false,
      reason: 'Windows code signing is not configured: signtool is missing.'
    };
  }
  const certificateFile = process.env.KT4_WINDOWS_SIGN_CERT_FILE;
  const certificateThumbprint = process.env.KT4_WINDOWS_SIGN_CERT_SHA1 || process.env.KT4_WINDOWS_SIGN_CERT_THUMBPRINT;
  const certificateStoreLocation = process.env.KT4_WINDOWS_SIGN_STORE_LOCATION || process.env.KT4_WINDOWS_SIGN_CERT_STORE;
  if (!certificateFile && !certificateThumbprint) {
    return {
      enabled: false,
      reason: 'Windows code signing is not configured: set KT4_WINDOWS_SIGN_CERT_FILE or KT4_WINDOWS_SIGN_CERT_SHA1.'
    };
  }
  return {
    enabled: true,
    signtoolPath,
    certificateFile,
    certificatePassword: process.env.KT4_WINDOWS_SIGN_CERT_PASSWORD,
    certificateThumbprint,
    useMachineStore: isMachineCertificateStore(certificateStoreLocation),
    timestampUrl: process.env.KT4_WINDOWS_SIGN_TIMESTAMP_URL || DEFAULT_TIMESTAMP_URL
  };
}

function buildSigntoolArgs(config, filePath) {
  const args = ['sign', '/fd', 'SHA256', '/tr', config.timestampUrl, '/td', 'SHA256'];
  if (config.certificateThumbprint) {
    args.push('/sha1', config.certificateThumbprint);
    if (config.useMachineStore) {
      args.push('/sm');
    }
  } else {
    args.push('/f', config.certificateFile);
    if (config.certificatePassword) {
      args.push('/p', config.certificatePassword);
    }
  }
  args.push(filePath);
  return args;
}

function isMachineCertificateStore(value) {
  const normalized = String(value ?? '').trim().toLowerCase();
  return normalized === 'localmachine' || normalized === 'machine';
}

function collectSignableBinaries(rootDir) {
  const result = [];
  walk(rootDir, (filePath) => {
    if (SIGNABLE_BINARY_EXTENSIONS.has(path.extname(filePath).toLowerCase())) {
      result.push(filePath);
    }
  });
  result.sort((left, right) => {
    const leftMain = path.basename(left).toLowerCase() === 'bjch.exe' ? 0 : 1;
    const rightMain = path.basename(right).toLowerCase() === 'bjch.exe' ? 0 : 1;
    return leftMain - rightMain || left.localeCompare(right);
  });
  return result;
}

function walk(dirPath, onFile) {
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const entryPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walk(entryPath, onFile);
    } else if (entry.isFile()) {
      onFile(entryPath);
    }
  }
}

function getAuthenticodeSignatureStatus(filePath) {
  const script = '$s = Get-AuthenticodeSignature -LiteralPath $args[0]; $s.Status';
  const result = spawnSync('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-Command',
    script,
    filePath
  ], {
    encoding: 'utf8',
    stdio: 'pipe'
  });
  if (result.status !== 0) {
    return verifyWindowsSignatureWithSigntool(filePath) ? 'Valid' : 'Unknown';
  }
  return String(result.stdout ?? '').trim();
}

function verifyWindowsSignatureWithSigntool(filePath) {
  const signtoolPath = process.env.KT4_WINDOWS_SIGNTOOL_PATH || findCommand('signtool');
  if (!signtoolPath) {
    return false;
  }
  const result = spawnSync(signtoolPath, ['verify', '/pa', filePath], {
    encoding: 'utf8',
    stdio: 'pipe'
  });
  return result.status === 0;
}

function findCommand(command) {
  const check = process.platform === 'win32' ? 'where' : 'command';
  const args = process.platform === 'win32' ? [command] : ['-v', command];
  const result = spawnSync(check, args, {
    encoding: 'utf8',
    shell: process.platform !== 'win32'
  });
  if (result.status !== 0) {
    return null;
  }
  return String(result.stdout ?? '').split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? null;
}

function isTruthy(value) {
  return /^(1|true|yes|on)$/i.test(String(value ?? '').trim());
}
