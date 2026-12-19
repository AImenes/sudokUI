// Run from the repository root with node scripts/make-icons.mjs.
// The two SVGs also serve as the masks in the app. Everything else is an export.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { iconStudies, iconSurface } from './brandIcons.mjs';
import { PNG } from 'pngjs';
import { chromium } from '@playwright/test';

const root = 'promo/brand';
const ink = '#222422';
const ivory = '#e4e3dc';
const shape = (name) => readFileSync(`src/ui/identity/${name}.svg`, 'utf8').replace(/^[^>]*>|<\/svg>\s*$/g, '').trim();
const mark = shape('mark');
const name = shape('name');
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="sudokUI">
${body}
</svg>
`;
const group = (x, y, scale, body) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const lockups = {
  mark: svg(100, 100, mark),
  name: svg(287, 61, name),
  horizontal: svg(409, 100, mark + group(122, 19.5, 1, name)),
  stacked: svg(287, 251, group(64.5, 0, 1.58, mark) + group(0, 190, 1, name))
};
const palette = { charcoal: ink, ivory, black: '#000000', white: '#ffffff', gold: '#f2c776' };
function save(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}

// Adaptive standalone favicon. The CSS in the tab follows the browser, independent of the game.
save('public/icon.svg', svg(100, 100, `<style>svg{color:${ink}}@media(prefers-color-scheme:dark){svg{color:${ivory}}}</style>\n${mark}`));

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM });
try {
  const page = await browser.newPage();
  async function png(path, source, width) {
    const base64 = await page.evaluate(async ([xml, w]) => {
      const image = new Image();
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = Math.round(w * image.height / image.width);
      canvas.getContext('2d').drawImage(image, 0, 0, w, canvas.height);
      return canvas.toDataURL().split(',')[1];
    }, [source, width]);
    const pixels = PNG.sync.read(Buffer.from(base64, 'base64'));
    save(path, PNG.sync.write(pixels, { deflateStrategy: 0 }));
  }

  for (const [variant, template] of Object.entries(lockups)) {
    for (const [colour, hex] of Object.entries(palette)) {
      const logo = template.replaceAll('currentColor', hex);
      save(`${root}/svg/${variant}-${colour}.svg`, logo);
      if (colour === 'charcoal' || colour === 'ivory') {
        await png(`${root}/png/${variant}-${colour}.png`, logo, variant === 'horizontal' ? 2048 : 1024);
      }
    }
  }

  // The maskable mark fits the W3C 80% safe circle, including its two corner squares.
  function icon(bg, fg, { rounded = false, scale = 0.755 } = {}) {
    const x = 50 * (1 - scale);
    return svg(100, 100, `<rect width="100" height="100" rx="${rounded ? 21.5 : 0}" fill="${bg}"/>` +
      group(x, x, scale, mark.replaceAll('currentColor', fg)));
  }
  const app = icon(ink, ivory, { rounded: true });
  for (const size of [192, 512]) await png(`public/icon-${size}.png`, app, size);
  const safe = icon(ink, ivory, { scale: 0.59 });
  // Keep the packaged launcher and splash in step with the web app.
  // Android's splash canvas is 300 dp, including the transparent margin.
  const res = 'android/app/src/main/res';
  const splash = svg(100, 100, group(33, 33, .34, mark.replaceAll('currentColor', ivory)));
  for (const [density, factor] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
    await png(`${res}/mipmap-${density}/ic_launcher.png`, app, 48 * factor);
    await png(`${res}/mipmap-${density}/ic_maskable.png`, safe, 82 * factor);
    await png(`${res}/drawable-${density}/splash.png`, splash, 300 * factor);
  }
  save(`${root}/svg/maskable.svg`, safe);
  await png('public/icon-maskable-512.png', safe, 512);
  await png('promo/play/icon-512.png', icon(ink, ivory), 512);
  await png('public/apple-touch-icon.png', icon(ink, ivory), 180);
  for (const [colour, bg, fg] of [['charcoal', ink, ivory], ['ivory', ivory, ink]]) {
    const tile = icon(bg, fg);
    save(`${root}/svg/app-${colour}.svg`, tile);
    await png(`${root}/png/app-${colour}.png`, tile, 1024);
    await png(`${root}/png/avatar-${colour}.png`, icon(bg, fg, { scale: 0.66 }), 800);
  }
  // Alternate launcher and editorial icons never enter the game bundle.
  for (const entry of iconStudies(mark)) {
    const dir = `${root}/icons/${entry.id}`;
    for (const [kind, widths] of [['app', [1024, 180, 64]], ['maskable', [512]], ['small', [32, 16]]]) {
      const master = svg(100, 100, iconSurface(entry, kind));
      save(`${dir}/${kind}.svg`, master);
      for (const width of widths) await png(`${dir}/${kind}-${width}.png`, master, width);
    }
  }
} finally {
  await browser.close();
}
