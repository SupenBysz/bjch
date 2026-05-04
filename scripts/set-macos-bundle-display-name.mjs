import { execFileSync } from 'node:child_process';

const plistPath = process.argv[2];
const displayName = process.argv[3] ?? '宝金出海';
const bundleName = process.argv[4] ?? displayName;

if (!plistPath) {
  console.error('Usage: node scripts/set-macos-bundle-display-name.mjs <Info.plist> [displayName] [bundleName]');
  process.exit(1);
}

execFileSync('/usr/bin/plutil', ['-replace', 'CFBundleDisplayName', '-string', displayName, plistPath], {
  stdio: 'inherit'
});
execFileSync('/usr/bin/plutil', ['-replace', 'CFBundleName', '-string', bundleName, plistPath], {
  stdio: 'inherit'
});
