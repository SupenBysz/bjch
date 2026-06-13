#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();

const localeSourcePath = path.join(root, 'packages/contracts/src/desktop-ui-locale.ts');
const dictionaryPath = path.join(root, 'apps/desktop-renderer/src/i18n/t.ts');
const rendererSourceRoot = path.join(root, 'apps/desktop-renderer/src');

const dictionaryNames = {
  'zh-CN': 'zhCN',
  'en-US': 'enUS',
  'zh-TW': 'zhTW',
  'ja-JP': 'jaJP',
  'ko-KR': 'koKR',
  'th-TH': 'thTH',
  'vi-VN': 'viVN',
  'id-ID': 'idID',
  my: 'my',
  'es-ES': 'esES',
  'pt-BR': 'ptBR'
};

const identicalValueAllowlist = new Set([
  'AI',
  'API',
  'CDP',
  'GET',
  'GPT',
  'HEAD',
  'Host',
  'HTTP',
  'ID',
  'Info',
  'MinIO',
  'MSI',
  'OK',
  'PATCH',
  'PKG',
  'POST',
  'PUT',
  'Telegram',
  'URL',
  'Web',
  'WhatsApp'
]);

const binaryBranchAllowlist = new Set([
  'apps/desktop-renderer/src/i18n/t.ts',
  'apps/desktop-renderer/src/i18n/locales.ts'
]);

function readText(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function extractBlockAt(source, openBraceIndex) {
  let depth = 0;
  let quote = null;
  let escaping = false;
  let lineComment = false;
  let blockComment = false;

  for (let index = openBraceIndex; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (lineComment) {
      if (char === '\n') {
        lineComment = false;
      }
      continue;
    }

    if (blockComment) {
      if (char === '*' && next === '/') {
        blockComment = false;
        index += 1;
      }
      continue;
    }

    if (quote) {
      if (escaping) {
        escaping = false;
        continue;
      }
      if (char === '\\') {
        escaping = true;
        continue;
      }
      if (char === quote) {
        quote = null;
      }
      continue;
    }

    if (char === '/' && next === '/') {
      lineComment = true;
      index += 1;
      continue;
    }
    if (char === '/' && next === '*') {
      blockComment = true;
      index += 1;
      continue;
    }
    if (char === '\'' || char === '"' || char === '`') {
      quote = char;
      continue;
    }

    if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(openBraceIndex, index + 1);
      }
    }
  }

  throw new Error(`Could not close object block at ${openBraceIndex}`);
}

function extractConstObject(source, marker) {
  const markerIndex = source.indexOf(marker);
  if (markerIndex < 0) {
    throw new Error(`Missing object marker: ${marker}`);
  }
  const openBraceIndex = source.indexOf('{', markerIndex);
  if (openBraceIndex < 0) {
    throw new Error(`Missing opening brace for marker: ${marker}`);
  }
  return extractBlockAt(source, openBraceIndex);
}

function parseObjectEntries(block) {
  const keys = new Set();
  const values = new Map();
  const spreads = [];

  for (const match of block.matchAll(/\.\.\.([A-Za-z0-9_]+)/g)) {
    spreads.push(match[1]);
  }
  for (const match of block.matchAll(/'([^']+)'\s*:/g)) {
    keys.add(match[1]);
  }
  for (const match of block.matchAll(/'([^']+)'\s*:\s*'((?:\\.|[^'\\])*)'/g)) {
    values.set(match[1], match[2].replace(/\\'/g, '\''));
  }

  return { keys, values, spreads };
}

function getSupportedLocales() {
  const source = readText(localeSourcePath);
  const marker = 'export const SUPPORTED_DESKTOP_UI_LOCALES = [';
  const markerIndex = source.indexOf(marker);
  if (markerIndex < 0) {
    throw new Error('Missing SUPPORTED_DESKTOP_UI_LOCALES');
  }
  const openBracketIndex = source.indexOf('[', markerIndex);
  const closeBracketIndex = source.indexOf(']', openBracketIndex);
  if (openBracketIndex < 0 || closeBracketIndex < 0) {
    throw new Error('Could not parse SUPPORTED_DESKTOP_UI_LOCALES');
  }
  const block = source.slice(openBracketIndex, closeBracketIndex + 1);
  return [...block.matchAll(/'([^']+)'/g)].map((match) => match[1]);
}

function getLocaleBlockFromRecord(recordBlock, locale) {
  const marker = `'${locale}':`;
  const markerIndex = recordBlock.indexOf(marker);
  if (markerIndex < 0) {
    throw new Error(`Missing announcement dictionary for ${locale}`);
  }
  const openBraceIndex = recordBlock.indexOf('{', markerIndex);
  if (openBraceIndex < 0) {
    throw new Error(`Missing announcement dictionary block for ${locale}`);
  }
  return extractBlockAt(recordBlock, openBraceIndex);
}

function mergeDictionaryEntries(locale, entriesByName, entriesByLocale, announcementByLocale) {
  const dictionaryName = dictionaryNames[locale];
  const own = entriesByName.get(dictionaryName);
  if (!own) {
    throw new Error(`Missing dictionary object for ${locale}`);
  }

  const keys = new Set();
  const values = new Map();

  for (const spread of own.spreads) {
    const spreadEntry = entriesByName.get(spread);
    if (!spreadEntry) {
      throw new Error(`Unknown spread dictionary ${spread} in ${dictionaryName}`);
    }
    for (const key of spreadEntry.keys) {
      keys.add(key);
    }
    for (const [key, value] of spreadEntry.values) {
      values.set(key, value);
    }
  }

  for (const key of own.keys) {
    keys.add(key);
  }
  for (const [key, value] of own.values) {
    values.set(key, value);
  }

  const announcement = announcementByLocale.get(locale);
  if (!announcement) {
    throw new Error(`Missing announcement dictionary for ${locale}`);
  }
  for (const key of announcement.keys) {
    keys.add(key);
  }
  for (const [key, value] of announcement.values) {
    values.set(key, value);
  }

  entriesByLocale.set(locale, { keys, values });
}

function collectRendererFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectRendererFiles(fullPath));
      continue;
    }
    if (/\.(tsx?|mts|cts)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

function checkCompleteness(locales, entriesByLocale) {
  const allKeys = new Set();
  for (const locale of locales) {
    for (const key of entriesByLocale.get(locale)?.keys ?? []) {
      allKeys.add(key);
    }
  }

  const failures = [];
  for (const locale of locales) {
    const keys = entriesByLocale.get(locale)?.keys ?? new Set();
    const missing = [...allKeys].filter((key) => !keys.has(key)).sort();
    if (missing.length > 0) {
      failures.push({ locale, missing });
    }
  }
  return failures;
}

function checkIdenticalEnglishValues(locales, entriesByLocale) {
  const english = entriesByLocale.get('en-US')?.values ?? new Map();
  const failures = [];

  for (const locale of locales) {
    if (locale === 'en-US') {
      continue;
    }
    const values = entriesByLocale.get(locale)?.values ?? new Map();
    for (const [key, value] of values) {
      if (!value || !english.has(key)) {
        continue;
      }
      const englishValue = english.get(key);
      if (value !== englishValue) {
        continue;
      }
      if (identicalValueAllowlist.has(value) || identicalValueAllowlist.has(key)) {
        continue;
      }
      failures.push({ locale, key, value });
    }
  }

  return failures;
}

function checkBinaryBranches() {
  const files = collectRendererFiles(rendererSourceRoot);
  const matches = [];
  const patterns = [
    /isChineseDesktopUiLocale\([^)\n]+\)\s*\?/g,
    /\b(?:isChinese|isZh|zh)\s*\?/g,
    /\blocale\.startsWith\(['"]zh['"]\)\s*\?/g,
    /\[\s*isChineseDesktopUiLocale\([^)\n]+\)\s*\?\s*['"]zh/g
  ];

  for (const filePath of files) {
    const relative = path.relative(root, filePath).split(path.sep).join('/');
    if (binaryBranchAllowlist.has(relative)) {
      continue;
    }
    const source = readText(filePath);
    const lines = source.split('\n');
    lines.forEach((line, index) => {
      for (const pattern of patterns) {
        pattern.lastIndex = 0;
        if (pattern.test(line)) {
          matches.push({ file: relative, line: index + 1, text: line.trim() });
          break;
        }
      }
    });
  }

  return matches;
}

function main() {
  const locales = getSupportedLocales();
  const dictionarySource = readText(dictionaryPath);
  const entriesByName = new Map();
  const announcementByLocale = new Map();
  const entriesByLocale = new Map();

  for (const name of Object.values(dictionaryNames)) {
    const block = extractConstObject(dictionarySource, `const ${name}: TranslationDictionary = {`);
    entriesByName.set(name, parseObjectEntries(block));
  }

  const announcementBlock = extractConstObject(
    dictionarySource,
    'const announcementDictionaries: Record<DesktopUiLocale, TranslationDictionary> = {'
  );
  for (const locale of locales) {
    announcementByLocale.set(locale, parseObjectEntries(getLocaleBlockFromRecord(announcementBlock, locale)));
  }
  for (const locale of locales) {
    mergeDictionaryEntries(locale, entriesByName, entriesByLocale, announcementByLocale);
  }

  const completenessFailures = checkCompleteness(locales, entriesByLocale);
  const identicalEnglishFailures = checkIdenticalEnglishValues(locales, entriesByLocale);
  const binaryBranchMatches = checkBinaryBranches();

  console.log(`[desktop-i18n] locales: ${locales.join(', ')}`);
  for (const locale of locales) {
    console.log(`[desktop-i18n] ${locale}: keys=${entriesByLocale.get(locale).keys.size}`);
  }

  if (completenessFailures.length > 0) {
    console.error('\n[desktop-i18n] Missing translation keys:');
    for (const failure of completenessFailures) {
      console.error(`- ${failure.locale}: ${failure.missing.length}`);
      for (const key of failure.missing.slice(0, 40)) {
        console.error(`  ${key}`);
      }
      if (failure.missing.length > 40) {
        console.error(`  ... ${failure.missing.length - 40} more`);
      }
    }
  }

  if (identicalEnglishFailures.length > 0) {
    console.error('\n[desktop-i18n] Non-English values identical to en-US:');
    for (const failure of identicalEnglishFailures.slice(0, 80)) {
      console.error(`- ${failure.locale} ${failure.key}: ${failure.value}`);
    }
    if (identicalEnglishFailures.length > 80) {
      console.error(`... ${identicalEnglishFailures.length - 80} more`);
    }
  }

  if (binaryBranchMatches.length > 0) {
    console.error('\n[desktop-i18n] Binary zh/en UI branches remain:');
    for (const match of binaryBranchMatches.slice(0, 120)) {
      console.error(`- ${match.file}:${match.line} ${match.text}`);
    }
    if (binaryBranchMatches.length > 120) {
      console.error(`... ${binaryBranchMatches.length - 120} more`);
    }
  }

  if (completenessFailures.length || identicalEnglishFailures.length || binaryBranchMatches.length) {
    process.exitCode = 1;
    return;
  }

  console.log('[desktop-i18n] checks passed');
}

main();
