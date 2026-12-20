// The web manifest (src/content/manifest.ts): what a browser reads to
// install sudokUI. Its id, start address and scope; the icons, the
// maskable one full bleed with its mark inside the safe zone, and the Play
// listing's full square; the shortcuts a long press on the installed icon
// offers, each an address the app opens as the shortcut says; and the
// install sheet's two pictures, which must be in public/ at the sizes the
// manifest gives and never in the service worker's precache. The built
// manifest is checked in the browser test (tests/e2e/manifest.spec.ts).
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { WEB_MANIFEST, MANIFEST_SCREENSHOTS, SCREENSHOTS_GLOB, MASKABLE_ICON } from '../src/content/manifest';
import { readAppLink } from '../src/content/share';

/** a PNG's width and height, from its header */
const pngSize = (path: string) => {
  const b = readFileSync(path);
  expect(String.fromCharCode(...b.subarray(1, 4))).toBe('PNG');
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return `${view.getUint32(16)}x${view.getUint32(20)}`;
};
/** whether a PNG has no see-through pixel at all, and whether its top-left corner is opaque */
const opaque = (path: string) => {
  const png = PNG.sync.read(readFileSync(path));
  let all = true;
  for (let i = 3; i < png.data.length; i += 4) if (png.data[i] !== 255) all = false;
  return { all, corner: png.data[3] === 255 };
};
const at = (url: string) => {
  const u = new URL(url, 'https://sudokui.app');
  return { pathname: u.pathname, search: u.search, hash: u.hash };
};

describe('the web manifest', () => {
  it('names the app by an id, starts at the home page and covers the whole site', () => {
    expect(WEB_MANIFEST).toMatchObject({ id: '/', start_url: '/', scope: '/', lang: 'en', display: 'standalone' });
  });

  it('has the rounded icons at their sizes and a maskable one of its own, full bleed, with nothing see-through', () => {
    expect(WEB_MANIFEST.icons.map((i) => [i.src, i.sizes, 'purpose' in i ? i.purpose : 'any'])).toEqual([
      ['icon-192.png', '192x192', 'any'],
      ['icon-512.png', '512x512', 'any'],
      [MASKABLE_ICON, '512x512', 'maskable']
    ]);
    for (const icon of WEB_MANIFEST.icons) expect(pngSize(`public/${icon.src}`)).toBe(icon.sizes);
    // the web icons keep their see-through rounded corners; the maskable one is opaque edge to edge
    expect(opaque(`public/icon-512.png`).corner).toBe(false);
    expect(pngSize('public/apple-touch-icon.png')).toBe('180x180');
    expect(opaque('public/apple-touch-icon.png').all).toBe(true);
    expect(opaque(`public/${MASKABLE_ICON}`).all).toBe(true);
  });

  it('keeps the maskable icon’s mark inside the middle 80% circle every launcher’s mask keeps', () => {
    const png = PNG.sync.read(readFileSync(`public/${MASKABLE_ICON}`));
    const mid = png.width / 2;
    let outside = 0;
    let markInside = 0;
    for (let y = 0; y < png.height; y++) {
      for (let x = 0; x < png.width; x++) {
        const i = (y * png.width + x) * 4;
        // Compare with the corner colour to include the anti-aliased edge of the ivory mark.
        const mark = png.data[i] !== png.data[0] || png.data[i + 1] !== png.data[1] || png.data[i + 2] !== png.data[2];
        const r = Math.hypot(x + 0.5 - mid, y + 0.5 - mid) / png.width;
        if (mark && r > 0.4) outside++;
        if (mark && r <= 0.4) markInside++;
      }
    }
    expect(outside).toBe(0);
    expect(markInside).toBeGreaterThan(png.width * png.height * 0.05);
  });

  it('has a full-square, opaque 512 x 512 icon for the Play listing, which the site does not serve', () => {
    const play = 'promo/play/icon-512.png';
    expect(pngSize(play)).toBe('512x512');
    expect(opaque(play).all).toBe(true);
    // a 32-bit PNG, as Play asks: 8 bits per channel (IHDR byte 24), red, green, blue and alpha (colour type 6)
    expect([...readFileSync(play).subarray(24, 26)]).toEqual([8, 6]);
    // Play takes at most 1 MB
    expect(readFileSync(play).length).toBeLessThan(1024 * 1024);
    expect(existsSync('public/promo')).toBe(false);
  });

  it('offers today’s daily and Learn on a long press, in English, each an address the app opens', () => {
    expect(WEB_MANIFEST.shortcuts.map((s) => [s.name, s.url])).toEqual([
      ['Today’s daily', '/#daily'],
      ['Learn', '/#learn=techniques']
    ]);
    // #daily is today's daily, whatever the day
    expect(readAppLink(at(WEB_MANIFEST.shortcuts[0].url), '2026-12-03')).toEqual({ daily: { date: '2026-12-03' } });
    // #learn= opens the guide and is no game link: the game on the board stays
    expect(readAppLink(at(WEB_MANIFEST.shortcuts[1].url))).toBeNull();
    for (const s of WEB_MANIFEST.shortcuts) {
      expect(s.short_name.length).toBeLessThanOrEqual(12);
      for (const icon of s.icons) expect(pngSize(`public/${icon.src}`)).toBe(icon.sizes);
    }
  });

  it('has a narrow and a wide picture for the install sheet, each a file of its size', () => {
    expect(MANIFEST_SCREENSHOTS.map((s) => s.form_factor)).toEqual(['narrow', 'wide']);
    expect(WEB_MANIFEST.screenshots).toBe(MANIFEST_SCREENSHOTS);
    for (const shot of MANIFEST_SCREENSHOTS) {
      expect(existsSync(`public/${shot.src}`)).toBe(true);
      expect(pngSize(`public/${shot.src}`)).toBe(shot.sizes);
      expect(shot.type).toBe('image/png');
      expect(shot.label.length).toBeGreaterThan(10);
    }
    const [narrow, wide] = MANIFEST_SCREENSHOTS.map((s) => s.sizes.split('x').map(Number));
    expect(narrow[1]).toBeGreaterThan(narrow[0]);
    expect(wide[0]).toBeGreaterThan(wide[1]);
  });

  it('keeps the pictures out of the service worker’s precache', () => {
    const config = new TextDecoder().decode(readFileSync('vite.config.ts'));
    expect(config).toMatch(/globIgnores: \[[^\]]*SCREENSHOTS_GLOB\]/);
    expect(config).toContain('manifest: WEB_MANIFEST');
    expect(MANIFEST_SCREENSHOTS.every((s) => s.src.startsWith(SCREENSHOTS_GLOB.replace('/**', '/')))).toBe(true);
  });
});
