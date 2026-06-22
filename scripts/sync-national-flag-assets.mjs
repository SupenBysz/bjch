import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const outputRoot = path.join(repoRoot, 'apps/desktop-renderer/src/assets/flags');
const assetOutputDir = path.join(outputRoot, 'twemoji');
const manifestPath = path.join(outputRoot, 'manifest.json');
const readmePath = path.join(outputRoot, 'README.md');

const unicodeEmojiTestUrl = 'https://www.unicode.org/Public/emoji/latest/emoji-test.txt';
const twemojiSvgBaseUrl = 'https://raw.githubusercontent.com/jdecked/twemoji/main/assets/svg';
const downloadConcurrency = 12;

function codepointsToEmoji(codepoints) {
  return String.fromCodePoint(...codepoints.map((value) => Number.parseInt(value, 16)));
}

function codepointsToSourceFile(codepoints) {
  return `${codepoints.map((value) => value.toLowerCase()).join('-')}.svg`;
}

function regionalIndicatorToCountryCode(codepoints) {
  if (codepoints.length !== 2 || codepoints.some((value) => !value.startsWith('1F1'))) {
    return '';
  }

  return codepoints
    .map((value) => {
      const offset = Number.parseInt(value, 16) - 0x1f1e6;
      if (offset < 0 || offset > 25) {
        return '';
      }
      return String.fromCharCode(65 + offset);
    })
    .join('');
}

function tagSequenceToFlagCode(codepoints) {
  if (codepoints[0] !== '1F3F4' || codepoints.at(-1) !== 'E007F') {
    return '';
  }

  const tag = codepoints
    .slice(1, -1)
    .map((value) => String.fromCharCode(Number.parseInt(value, 16) - 0xe0000))
    .join('')
    .toUpperCase();

  if (tag === 'GBENG') {
    return 'GB-ENG';
  }
  if (tag === 'GBSCT') {
    return 'GB-SCT';
  }
  if (tag === 'GBWLS') {
    return 'GB-WLS';
  }
  return '';
}

function parseFlagEntries(emojiTestText) {
  return emojiTestText
    .split(/\n/)
    .map((line) => {
      const match = line.match(/^([0-9A-F ]+?)\s*;\s*fully-qualified\s*#\s*(\S+)\s+E[\d.]+\s+flag:\s+(.+)$/);
      if (!match) {
        return null;
      }

      const codepoints = match[1].trim().split(/\s+/);
      const code = regionalIndicatorToCountryCode(codepoints) || tagSequenceToFlagCode(codepoints);
      if (!code) {
        return null;
      }

      const sourceFile = codepointsToSourceFile(codepoints);
      return {
        code,
        name: match[3].trim(),
        emoji: codepointsToEmoji(codepoints),
        codepoints,
        sourceFile,
        file: `twemoji/${code.toLowerCase()}.svg`
      };
    })
    .filter(Boolean)
    .sort((left, right) => left.code.localeCompare(right.code));
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.text();
}

async function fetchBytes(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function runPool(items, worker) {
  let index = 0;
  const workers = Array.from({ length: Math.min(downloadConcurrency, items.length) }, async () => {
    while (index < items.length) {
      const item = items[index++];
      await worker(item);
    }
  });
  await Promise.all(workers);
}

async function main() {
  const emojiTestText = await fetchText(unicodeEmojiTestUrl);
  const entries = parseFlagEntries(emojiTestText);

  if (entries.length < 250) {
    throw new Error(`Expected at least 250 flag assets, parsed ${entries.length}`);
  }

  await rm(assetOutputDir, { force: true, recursive: true });
  await mkdir(assetOutputDir, { recursive: true });

  await runPool(entries, async (entry) => {
    const bytes = await fetchBytes(`${twemojiSvgBaseUrl}/${entry.sourceFile}`);
    await writeFile(path.join(outputRoot, entry.file), bytes);
  });

  const existingReadme = await readFile(readmePath, 'utf8').catch(() => '');
  const manifest = {
    source: {
      indexUrl: unicodeEmojiTestUrl,
      imageUrl: 'https://github.com/jdecked/twemoji/tree/main/assets/svg',
      license: 'Twemoji graphics are licensed under CC-BY 4.0.',
      attribution: 'Twemoji graphics by Twitter and other contributors.'
    },
    count: entries.length,
    entries
  };

  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  if (!existingReadme) {
    await writeFile(
      readmePath,
      [
        '# Flag Assets',
        '',
        'This directory contains local SVG flag assets generated from Unicode RGI flag sequences and Twemoji SVG graphics.',
        '',
        '- Index source: https://www.unicode.org/Public/emoji/latest/emoji-test.txt',
        '- Image source: https://github.com/jdecked/twemoji/tree/main/assets/svg',
        '- License: Twemoji graphics are licensed under CC-BY 4.0.',
        '',
        'Regenerate with:',
        '',
        '```sh',
        'node scripts/sync-national-flag-assets.mjs',
        '```',
        ''
      ].join('\n')
    );
  }

  console.log(`Synced ${entries.length} flag assets to ${path.relative(repoRoot, assetOutputDir)}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
