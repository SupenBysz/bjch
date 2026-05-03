#!/usr/bin/env node

import path from 'node:path';
import process from 'node:process';
import packager from '@electron/packager';

const SUPPORTED_ARCHES = new Set(['x64', 'arm64']);
const arch = process.argv[2] ?? 'x64';

if (!SUPPORTED_ARCHES.has(arch)) {
  console.error(`Unsupported Windows package arch: ${arch}`);
  console.error(`Expected one of: ${Array.from(SUPPORTED_ARCHES).join(', ')}`);
  process.exit(1);
}

const rootDir = process.cwd();

await packager({
  dir: rootDir,
  name: 'bjch',
  platform: 'win32',
  arch,
  out: path.join(rootDir, 'release'),
  overwrite: true,
  executableName: 'bjch',
  icon: path.join(rootDir, 'resources', 'icons', 'bjch.ico'),
  prune: false,
  ignore: [
    /^\/release(?:\/|$)/,
    /^\/tmp(?:\/|$)/,
    /^\/\.git(?:\/|$)/
  ]
});
