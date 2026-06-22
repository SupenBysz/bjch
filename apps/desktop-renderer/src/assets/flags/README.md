# Flag Assets

This directory contains local SVG flag assets generated from Unicode RGI flag sequences and Twemoji SVG graphics. The product request referenced the lets-emoji national flag page, whose table uses Twemoji image entries; the bundled files are sourced from the official Twemoji repository so the client has a clear redistributable source.

- Reference page: https://lets-emoji.com/national-flag-emoji/
- Index source: https://www.unicode.org/Public/emoji/latest/emoji-test.txt
- Image source: https://github.com/jdecked/twemoji/tree/main/assets/svg
- License: Twemoji graphics are licensed under CC-BY 4.0. See https://github.com/jdecked/twemoji/blob/main/LICENSE-GRAPHICS.
- Attribution: Twemoji graphics by Twitter and other contributors.

Regenerate with:

```sh
node scripts/sync-national-flag-assets.mjs
```
