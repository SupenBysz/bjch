#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const result = {
    durationMinutes: 120,
    intervalMs: 60_000,
    output: '',
    noBuild: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--no-build') {
      result.noBuild = true;
      continue;
    }
    if (arg === '--duration-minutes') {
      result.durationMinutes = Number(argv[index + 1]);
      index += 1;
      continue;
    }
    if (arg === '--interval-ms') {
      result.intervalMs = Number(argv[index + 1]);
      index += 1;
      continue;
    }
    if (arg === '--output') {
      result.output = argv[index + 1] || '';
      index += 1;
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  if (!Number.isFinite(result.durationMinutes) || result.durationMinutes <= 0) {
    throw new Error('--duration-minutes must be a positive number');
  }
  if (!Number.isFinite(result.intervalMs) || result.intervalMs < 10_000) {
    throw new Error('--interval-ms must be at least 10000');
  }
  return result;
}

function printHelp() {
  console.log(`Usage: node scripts/desktop-runtime-diagnostics-run.mjs [options]

Options:
  --duration-minutes <n>  How long to keep the desktop app running. Default: 120.
  --interval-ms <n>       Runtime diagnostics sampling interval. Default: 60000.
  --output <path>         JSONL output path. Default: tmp/desktop-runtime-diagnostics/<stamp>.jsonl.
  --no-build              Skip npm run build:desktop-shell before launching Electron.
`);
}

function resolveOutputPath(input) {
  if (input) {
    return path.resolve(repoRoot, input);
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  return path.join(repoRoot, 'tmp', 'desktop-runtime-diagnostics', `runtime-performance-${stamp}.jsonl`);
}

function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      stdio: 'inherit',
      shell: process.platform === 'win32',
      ...options
    });
    child.on('error', reject);
    child.on('exit', (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`${command} ${args.join(' ')} failed with ${signal ?? code}`));
    });
  });
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const outputPath = resolveOutputPath(options.output);
  mkdirSync(path.dirname(outputPath), { recursive: true });

  if (!options.noBuild) {
    await runCommand('npm', ['run', 'build:desktop-shell']);
  }

  const electronEntry = path.join(repoRoot, 'apps', 'desktop-main', 'dist', 'index.js');
  if (!existsSync(electronEntry)) {
    throw new Error(`Missing desktop main entry: ${electronEntry}`);
  }

  const durationMs = Math.round(options.durationMinutes * 60_000);
  const electronBin = process.platform === 'win32'
    ? path.join(repoRoot, 'node_modules', '.bin', 'electron.cmd')
    : path.join(repoRoot, 'node_modules', '.bin', 'electron');
  const launchCommand = process.platform === 'win32' ? (process.env.ComSpec || 'cmd.exe') : electronBin;
  const launchArgs = process.platform === 'win32'
    ? ['/d', '/s', '/c', electronBin, electronEntry]
    : [electronEntry];
  const child = spawn(launchCommand, launchArgs, {
    cwd: repoRoot,
    stdio: 'inherit',
    shell: false,
    env: {
      ...process.env,
      KT4_DESKTOP_RUNTIME_DIAGNOSTICS: '1',
      KT4_DESKTOP_RUNTIME_DIAGNOSTICS_INTERVAL_MS: String(Math.round(options.intervalMs)),
      KT4_DESKTOP_RUNTIME_DIAGNOSTICS_PATH: outputPath
    }
  });

  console.log('[desktop-runtime-diagnostics] launched desktop app');
  console.log(`[desktop-runtime-diagnostics] output: ${outputPath}`);
  console.log(`[desktop-runtime-diagnostics] duration: ${options.durationMinutes} minutes`);

  let stoppedByTimer = false;
  const stopTimer = setTimeout(() => {
    console.log('[desktop-runtime-diagnostics] duration reached, stopping desktop app');
    stoppedByTimer = true;
    if (process.platform === 'win32') {
      spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'inherit' });
      return;
    }
    child.kill('SIGTERM');
  }, durationMs);
  stopTimer.unref?.();

  await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('exit', (code, signal) => {
      clearTimeout(stopTimer);
      if (stoppedByTimer || code === 0 || signal === 'SIGTERM') {
        resolve();
        return;
      }
      reject(new Error(`desktop app exited with ${signal ?? code}`));
    });
  });

  console.log(`[desktop-runtime-diagnostics] completed: ${outputPath}`);
}

main().catch((error) => {
  console.error('[desktop-runtime-diagnostics] failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
