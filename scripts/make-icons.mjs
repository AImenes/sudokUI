// Generates sudokUI's icons without any native image deps: draws the mark
// (a gradient square, a 3x3 grid and "UI") pixel by pixel and encodes a
// minimal PNG using zlib. Run it with `node scripts/make-icons.mjs`; it
// writes:
//
// - public/icon-192.png and public/icon-512.png: the web app's icons
//   (src/content/manifest.ts, index.html), a rounded square with
//   see-through corners;
// - public/icon-maskable-512.png: the manifest's maskable icon, full bleed,
//   with the mark shrunk into the middle 80% circle that every mask keeps
//   (the W3C's safe zone). An Android launcher cuts it to its own shape,
//   and Bubblewrap makes the Play app's launcher icon from it
//   (android/twa-manifest.json, maskableIconUrl);
// - promo/play/icon-512.png: the Play Store listing's icon, a full square
//   with no transparency, as Play asks (it rounds the corners itself).
//   Uploaded by hand in Play Console (android/README.md); not served.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let c = ~0;
  for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, pixels) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter none
    pixels.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/** how far the maskable icon shrinks the mark: its grid's corners then sit
 * at 0.33 of the size from the middle, inside the safe zone's 0.4 */
const MASKABLE_MARK_SCALE = 0.8;

/**
 * One icon, size x size. `fullBleed` paints the whole square (no rounded,
 * see-through corners); `markScale` shrinks the grid and the "UI" about
 * the middle, leaving the gradient where it was.
 */
function drawIcon(size, { fullBleed = false, markScale = 1 } = {}) {
  const px = Buffer.alloc(size * size * 4);
  const mid = size / 2;
  const radius = size * 0.215;
  const gridMin = size * 0.207;
  const gridMax = size * 0.793;
  const gridW = size * 0.035;
  const borderW = size * 0.037;
  const cell = (gridMax - gridMin) / 3;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      // rounded-rect mask
      const cx = Math.max(radius - x, x - (size - 1 - radius), 0);
      const cy = Math.max(radius - y, y - (size - 1 - radius), 0);
      if (!fullBleed && cx * cx + cy * cy > radius * radius) {
        px[i + 3] = 0;
        continue;
      }
      // diagonal gradient #5b8fe0 -> #9b74d8
      const t = (x + y) / (2 * size);
      let r = Math.round(0x5b + (0x9b - 0x5b) * t);
      let g = Math.round(0x8f + (0x74 - 0x8f) * t);
      let b = Math.round(0xe0 + (0xd8 - 0xe0) * t);

      // where this pixel falls on the mark at full size (exactly x and y
      // when markScale is 1, so the web icons come out as they always have)
      const mx = mid + (x - mid) / markScale;
      const my = mid + (y - mid) / markScale;
      const inGrid = mx >= gridMin && mx <= gridMax && my >= gridMin && my <= gridMax;
      if (inGrid) {
        const onBorder =
          mx - gridMin < borderW ||
          gridMax - mx < borderW ||
          my - gridMin < borderW ||
          gridMax - my < borderW;
        const gx = (mx - gridMin) % cell;
        const gy = (my - gridMin) % cell;
        const onLine =
          (gx < gridW / 2 || cell - gx < gridW / 2 || gy < gridW / 2 || cell - gy < gridW / 2) &&
          !onBorder;
        if (onBorder) {
          r = g = b = 255;
        } else if (onLine) {
          r = Math.round(r + (255 - r) * 0.45);
          g = Math.round(g + (255 - g) * 0.45);
          b = Math.round(b + (255 - b) * 0.45);
        }
      }
      // blocky "UI" wordmark centred over the grid
      const bx = size * 0.30;
      const by = size * 0.355;
      const bw = size * 0.40;
      const bh = size * 0.29;
      if (mx >= bx && mx <= bx + bw && my >= by && my <= by + bh) {
        const u = (mx - bx) / bw; // 0..1 across the glyph box
        const v = (my - by) / bh;
        const inU =
          (u <= 0.16 && v <= 1) || // U left bar
          (u >= 0.44 && u <= 0.6) || // U right bar
          (u <= 0.6 && v >= 0.8); // U bottom bar
        const inI = u >= 0.84; // I bar
        if (inU || inI) {
          r = g = b = 255;
        }
      }
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
      px[i + 3] = 255;
    }
  }
  return encodePng(size, px);
}

for (const size of [192, 512]) {
  writeFileSync(join(here, '../public', `icon-${size}.png`), drawIcon(size));
  console.log(`wrote public/icon-${size}.png`);
}
writeFileSync(join(here, '../public/icon-maskable-512.png'), drawIcon(512, { fullBleed: true, markScale: MASKABLE_MARK_SCALE }));
console.log('wrote public/icon-maskable-512.png');
mkdirSync(join(here, '../promo/play'), { recursive: true });
writeFileSync(join(here, '../promo/play/icon-512.png'), drawIcon(512, { fullBleed: true }));
console.log('wrote promo/play/icon-512.png');
