#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const targets = [
  'apps/desktop-renderer/src/App.tsx',
  'apps/desktop-main/src/index.ts',
  'apps/desktop-main/src/local-plugin-artifacts.ts',
  'apps/desktop-renderer/src/styles.css'
];

const patterns = [
  {
    id: 'browser-dialog',
    description: '浏览器原生弹窗调用',
    regexp: /\b(alert|confirm|prompt)\s*\(/g
  },
  {
    id: 'mantine-modal-import',
    description: 'Renderer Modal 依赖',
    regexp: /\bModal\b/g
  },
  {
    id: 'set-interval',
    description: '长期定时器入口',
    regexp: /\bsetInterval\s*\(/g
  },
  {
    id: 'high-frequency-32ms-interval',
    description: '32ms 高频定时器入口',
    regexp: /\bsetInterval\s*\([\s\S]{0,500}?,\s*32\s*\)/g
  },
  {
    id: 'mutation-observer',
    description: 'DOM MutationObserver 入口',
    regexp: /\bMutationObserver\b/g
  },
  {
    id: 'user-visible-english-error',
    description: '疑似英文错误提示',
    regexp: /['"][A-Z][A-Za-z0-9 _-]+(?:failed|unavailable|timeout|denied|invalid|not found)[A-Za-z0-9 _-]*['"]/gi
  }
];

function countLines(text) {
  if (!text) return 0;
  return text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length;
}

function countMatches(text, regexp) {
  const matches = text.match(regexp);
  return matches ? matches.length : 0;
}

function gitValue(args) {
  try {
    return execSync(`git ${args}`, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

const files = targets.map((relativePath) => {
  const absolutePath = path.join(repoRoot, relativePath);
  if (!existsSync(absolutePath)) {
    return { path: relativePath, exists: false };
  }
  const text = readFileSync(absolutePath, 'utf8');
  return {
    path: relativePath,
    exists: true,
    bytes: statSync(absolutePath).size,
    kib: Number((statSync(absolutePath).size / 1024).toFixed(1)),
    lines: countLines(text),
    patternCounts: Object.fromEntries(patterns.map((pattern) => [pattern.id, countMatches(text, pattern.regexp)]))
  };
});

const summary = {
  generatedAt: new Date().toISOString(),
  git: {
    branch: gitValue('rev-parse --abbrev-ref HEAD'),
    commit: gitValue('rev-parse --short HEAD'),
    dirty: gitValue('status --short') !== ''
  },
  patterns: patterns.map(({ id, description }) => ({ id, description })),
  files
};

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(`Desktop source governance scan @ ${summary.generatedAt}`);
  console.log(`Git: ${summary.git.branch} ${summary.git.commit}${summary.git.dirty ? ' dirty' : ''}`);
  for (const file of files) {
    if (!file.exists) {
      console.log(`- ${file.path}: missing`);
      continue;
    }
    const counts = Object.entries(file.patternCounts)
      .map(([key, value]) => `${key}=${value}`)
      .join(', ');
    console.log(`- ${file.path}: ${file.lines} lines, ${file.kib} KiB, ${counts}`);
  }
}
