#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const trackedFiles = [
  'apps/desktop-main/src/index.ts',
  'apps/desktop-main/src/local-plugin-artifacts.ts',
  'apps/desktop-main/dist/local-plugin-artifacts.js',
  'apps/desktop-renderer/src/App.tsx',
  'apps/desktop-renderer/src/styles.css',
  'apps/desktop-renderer/src/i18n/t.ts',
  'apps/desktop-renderer/src/i18n/default-burmese-text.ts',
  'apps/desktop-renderer/src/app/modalRouter.tsx',
  'apps/desktop-renderer/src/components/QuickPhraseWorkspace.tsx',
  'apps/desktop-main/src/social-quick-toolbar-injection.ts',
  'apps/desktop-main/src/conversation-archive-runtime.ts'
];

function readText(filePath) {
  return readFileSync(filePath, 'utf8');
}

function countLines(text) {
  if (!text) return 0;
  return text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length;
}

function getGitValue(args, fallback = '') {
  try {
    return execSync(`git ${args}`, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return fallback;
  }
}

function collectFileStats(relativePath) {
  const absolutePath = path.join(repoRoot, relativePath);
  if (!existsSync(absolutePath)) {
    return { path: relativePath, exists: false, bytes: 0, lines: 0, imports: 0 };
  }
  const text = readText(absolutePath);
  const importMatches = text.match(/^import\s.+from\s['"][^'"]+['"];?/gm) ?? [];
  return {
    path: relativePath,
    exists: true,
    bytes: statSync(absolutePath).size,
    kib: Number((statSync(absolutePath).size / 1024).toFixed(1)),
    lines: countLines(text),
    imports: importMatches.length
  };
}

function collectDirectorySummary(relativePath) {
  const absolutePath = path.join(repoRoot, relativePath);
  if (!existsSync(absolutePath)) return { path: relativePath, exists: false, files: 0, bytes: 0 };
  const output = execSync(`find ${JSON.stringify(absolutePath)} -type f`, { encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter(Boolean);
  const bytes = output.reduce((sum, file) => sum + statSync(file).size, 0);
  return {
    path: relativePath,
    exists: true,
    files: output.length,
    bytes,
    kib: Number((bytes / 1024).toFixed(1))
  };
}

const fileStats = trackedFiles.map(collectFileStats);
const largestTrackedFiles = fileStats
  .filter((item) => item.exists)
  .sort((a, b) => b.bytes - a.bytes)
  .slice(0, 20);

const summary = {
  generatedAt: new Date().toISOString(),
  git: {
    branch: getGitValue('rev-parse --abbrev-ref HEAD'),
    commit: getGitValue('rev-parse --short HEAD'),
    dirty: getGitValue('status --short') !== ''
  },
  directories: [
    collectDirectorySummary('apps/desktop-main/src'),
    collectDirectorySummary('apps/desktop-renderer/src'),
    collectDirectorySummary('apps/desktop-main/dist'),
    collectDirectorySummary('apps/desktop-renderer/dist')
  ],
  files: fileStats,
  largestTrackedFiles
};

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(`Desktop performance baseline @ ${summary.generatedAt}`);
  console.log(`Git: ${summary.git.branch} ${summary.git.commit}${summary.git.dirty ? ' dirty' : ''}`);
  console.log('\nTracked files:');
  for (const item of largestTrackedFiles) {
    console.log(`- ${item.path}: ${item.lines} lines, ${item.kib} KiB, ${item.imports} imports`);
  }
  console.log('\nDirectories:');
  for (const item of summary.directories) {
    if (!item.exists) {
      console.log(`- ${item.path}: missing`);
      continue;
    }
    console.log(`- ${item.path}: ${item.files} files, ${item.kib} KiB`);
  }
}
