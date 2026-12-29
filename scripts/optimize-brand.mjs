/**
 * Glassbook
 * Copyright 2026 bitfischer.de
 *
 * @author  bitfischer.de
 * @version 1.0.0
 * @license MIT
 */

// Renders the app icons and favicon.ico from the SVG brand assets.
import fs from 'node:fs/promises';
import sharp from 'sharp';

const tile = 'static/brand/glassbook-mark.svg';
// Phones cut their own icon shape, so these get a background that reaches the edges.
const fullBleed = 'design/brand/glassbook-mark-full.svg';
// Wider gaps between the blades keep them visible in a browser tab.
const favicon = 'static/favicon.svg';

const render = (source, size) =>
  sharp(source, { density: Math.max(72, (72 * size * 2) / 512) })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();

await fs.mkdir('static/icons', { recursive: true });
for (const [filename, source, size] of [
  ['icon-192.png', tile, 192],
  ['icon-512.png', tile, 512],
  ['icon-maskable-512.png', fullBleed, 512],
  ['apple-touch-icon.png', fullBleed, 180]
]) {
  await fs.writeFile(`static/icons/${filename}`, await render(source, size));
}

// An .ico is a small directory followed by the images, which may be PNGs.
const sizes = [16, 32, 48, 64];
const images = await Promise.all(sizes.map((size) => render(favicon, size)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
images.forEach((image, index) => {
  const entry = 6 + 16 * index;
  header.writeUInt8(sizes[index], entry);
  header.writeUInt8(sizes[index], entry + 1);
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(image.length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += image.length;
});
await fs.writeFile('static/favicon.ico', Buffer.concat([header, ...images]));
