#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const rootDir = process.cwd();
const iconDir = path.join(rootDir, 'resources', 'icons');
const tmpRoot = path.join(rootDir, 'tmp', 'rounded-app-icons');
const swiftScriptPath = path.join(tmpRoot, 'render-rounded-icon.swift');

const profiles = [
  {
    name: 'default',
    sourcePng: path.join(iconDir, 'bjch-logo-dark.png'),
    roundedPng: path.join(iconDir, 'bjch-logo-dark-rounded.png'),
    icns: path.join(iconDir, 'bjch-macos-default.icns'),
    icoFiles: [path.join(iconDir, 'bjch.ico'), path.join(iconDir, 'bjch-dark.ico')]
  },
  {
    name: 'private',
    sourcePng: path.join(iconDir, 'bjch-logo-light.png'),
    roundedPng: path.join(iconDir, 'bjch-logo-light-rounded.png'),
    icns: path.join(iconDir, 'bjch-macos-private.icns'),
    icoFiles: [path.join(iconDir, 'bjch-light.ico')]
  }
];

const icoSizes = [16, 24, 32, 48, 64, 128, 256];

if (process.platform !== 'darwin') {
  throw new Error('Rounded app icon generation requires macOS AppKit and iconutil.');
}

fs.rmSync(tmpRoot, { recursive: true, force: true });
fs.mkdirSync(tmpRoot, { recursive: true });
fs.writeFileSync(swiftScriptPath, swiftRendererSource(), 'utf8');

for (const profile of profiles) {
  if (!fs.existsSync(profile.sourcePng)) {
    throw new Error(`Missing source icon: ${profile.sourcePng}`);
  }

  const workDir = path.join(tmpRoot, profile.name);
  const iconsetDir = path.join(workDir, `${profile.name}.iconset`);
  const icoPngDir = path.join(workDir, 'ico-png');
  fs.mkdirSync(workDir, { recursive: true });

  execFileSync('swift', [
    swiftScriptPath,
    profile.sourcePng,
    profile.roundedPng,
    iconsetDir,
    icoPngDir
  ], {
    cwd: rootDir,
    stdio: 'inherit'
  });

  fs.rmSync(profile.icns, { force: true });
  execFileSync('iconutil', ['-c', 'icns', iconsetDir, '-o', profile.icns], {
    cwd: rootDir,
    stdio: 'inherit'
  });

  const pngEntries = icoSizes.map((size) => ({
    size,
    buffer: fs.readFileSync(path.join(icoPngDir, `icon_${size}.png`))
  }));
  const icoBuffer = buildIco(pngEntries);
  for (const icoFile of profile.icoFiles) {
    fs.writeFileSync(icoFile, icoBuffer);
  }
}

console.log('Generated rounded app icons for macOS and Windows.');

function buildIco(entries) {
  const headerSize = 6;
  const directoryEntrySize = 16;
  const directorySize = entries.length * directoryEntrySize;
  let imageOffset = headerSize + directorySize;
  const header = Buffer.alloc(headerSize + directorySize);

  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);

  entries.forEach((entry, index) => {
    const offset = headerSize + index * directoryEntrySize;
    header.writeUInt8(entry.size >= 256 ? 0 : entry.size, offset);
    header.writeUInt8(entry.size >= 256 ? 0 : entry.size, offset + 1);
    header.writeUInt8(0, offset + 2);
    header.writeUInt8(0, offset + 3);
    header.writeUInt16LE(1, offset + 4);
    header.writeUInt16LE(32, offset + 6);
    header.writeUInt32LE(entry.buffer.length, offset + 8);
    header.writeUInt32LE(imageOffset, offset + 12);
    imageOffset += entry.buffer.length;
  });

  return Buffer.concat([header, ...entries.map((entry) => entry.buffer)]);
}

function swiftRendererSource() {
  return String.raw`import AppKit
import Foundation

let args = CommandLine.arguments
guard args.count == 5 else {
  FileHandle.standardError.write(Data("Usage: render-rounded-icon.swift <source.png> <rounded.png> <iconset-dir> <ico-png-dir>\n".utf8))
  exit(64)
}

let sourcePath = args[1]
let roundedPngPath = args[2]
let iconsetDir = args[3]
let icoPngDir = args[4]
let fileManager = FileManager.default

guard let sourceImage = NSImage(contentsOfFile: sourcePath) else {
  FileHandle.standardError.write(Data("Unable to load source icon: \(sourcePath)\n".utf8))
  exit(65)
}

try fileManager.createDirectory(atPath: iconsetDir, withIntermediateDirectories: true)
try fileManager.createDirectory(atPath: icoPngDir, withIntermediateDirectories: true)
try fileManager.createDirectory(atPath: URL(fileURLWithPath: roundedPngPath).deletingLastPathComponent().path, withIntermediateDirectories: true)

let iconsetSpecs: [(String, Int)] = [
  ("icon_16x16.png", 16),
  ("icon_16x16@2x.png", 32),
  ("icon_32x32.png", 32),
  ("icon_32x32@2x.png", 64),
  ("icon_128x128.png", 128),
  ("icon_128x128@2x.png", 256),
  ("icon_256x256.png", 256),
  ("icon_256x256@2x.png", 512),
  ("icon_512x512.png", 512),
  ("icon_512x512@2x.png", 1024)
]
let icoSizes = [16, 24, 32, 48, 64, 128, 256]

renderRoundedIcon(size: 1024, outputPath: roundedPngPath)
for spec in iconsetSpecs {
  renderRoundedIcon(size: spec.1, outputPath: URL(fileURLWithPath: iconsetDir).appendingPathComponent(spec.0).path)
}
for size in icoSizes {
  renderRoundedIcon(size: size, outputPath: URL(fileURLWithPath: icoPngDir).appendingPathComponent("icon_\(size).png").path)
}

func renderRoundedIcon(size: Int, outputPath: String) {
  guard let rep = NSBitmapImageRep(
    bitmapDataPlanes: nil,
    pixelsWide: size,
    pixelsHigh: size,
    bitsPerSample: 8,
    samplesPerPixel: 4,
    hasAlpha: true,
    isPlanar: false,
    colorSpaceName: .deviceRGB,
    bytesPerRow: 0,
    bitsPerPixel: 0
  ) else {
    FileHandle.standardError.write(Data("Unable to allocate bitmap for size \(size)\n".utf8))
    exit(66)
  }

  guard let context = NSGraphicsContext(bitmapImageRep: rep) else {
    FileHandle.standardError.write(Data("Unable to create graphics context for size \(size)\n".utf8))
    exit(67)
  }

  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = context
  context.imageInterpolation = .high
  context.shouldAntialias = true

  let rect = NSRect(x: 0, y: 0, width: size, height: size)
  NSColor.clear.setFill()
  rect.fill()

  let radius = CGFloat(size) * 0.2237
  let clipPath = NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius)
  clipPath.addClip()
  sourceImage.draw(in: rect, from: .zero, operation: .sourceOver, fraction: 1.0)

  NSGraphicsContext.restoreGraphicsState()

  guard let data = rep.representation(using: .png, properties: [:]) else {
    FileHandle.standardError.write(Data("Unable to encode PNG for size \(size)\n".utf8))
    exit(68)
  }

  do {
    try data.write(to: URL(fileURLWithPath: outputPath), options: .atomic)
  } catch {
    FileHandle.standardError.write(Data("Unable to write PNG \(outputPath): \(error)\n".utf8))
    exit(69)
  }
}
`;
}
