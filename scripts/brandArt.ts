// Shared vector artwork for link previews, banners and print. Nothing here is imported by the app.
import { readFileSync } from 'node:fs';
import { chromium, type Page } from '@playwright/test';

import { FIRST_PUZZLE } from '../src/content/firstPuzzle';

export const START = FIRST_PUZZLE.puzzle;
export const ink = '#222422';
export const ivory = '#e4e3dc';
export const muted = '#b7bbb3';
export const gold = '#f2c776';
const face = readFileSync('src/ui/fonts/dm-sans.woff2').toString('base64');
const lockup = readFileSync('promo/brand/svg/horizontal-ivory.svg', 'utf8').replace(/^[^>]*>|<\/svg>\s*$/g, '');
export const logo = (x: number, y: number, width: number, colour = ivory) =>
  `<g transform="translate(${x} ${y}) scale(${width / 409})">${lockup.replaceAll(ivory, colour)}</g>`;

export function art(w: number, h: number, contents: string, bg = ink) {
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
  <style>@font-face{font-family:DM;src:url(data:font/woff2;base64,${face}) format("woff2");font-weight:100 1000}
  text{font-family:DM,sans-serif;font-variant-numeric:tabular-nums}</style>
  <rect width="100%" height="100%" fill="${bg}"/>
  ${contents}
</svg>`;
}

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export function label(x: number, y: number, text: string, size: number, colour = ivory, weight = 500, spacing = -0.035, maxWidth?: number) {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}em" fill="${colour}"${maxWidth ? ` data-limit="${maxWidth}"` : ''}>${escape(text)}</text>`;
}

// Standard grid throughout. On the campaign artwork the givens draw an S.
// Paper uses a pale background so someone can fill the actual grid in pencil.
export function board(x: number, y: number, side: number, grid: string = START, style: 'pattern' | 'plain' | 'paper' = 'pattern') {
  const paper = style === 'paper';
  const base = paper ? '#e4e8dc' : '#303330';
  const cell = style === 'pattern' ? ivory : base;
  const digit = style === 'plain' ? ivory : ink;
  const inner = paper ? '#939d90' : '#585c56';
  const outer = paper ? '#354338' : '#858881';
  const fills = [], digits = [], lines = [];
  for (const [i, d] of [...grid].entries()) {
    if (d === '.') continue;
    const u = (i % 9) * 100;
    const v = Math.floor(i / 9) * 100;
    if (style === 'pattern') fills.push(`<rect x="${u}" y="${v}" width="100" height="100" fill="${cell}"/>`);
    digits.push(`<text x="${u + 50}" y="${v + 71}" text-anchor="middle">${d}</text>`);
  }
  for (let i = 1; i <= 8; i++) {
    const p = i * 100;
    lines.push(`<path stroke="${i % 3 ? inner : outer}" stroke-width="${i % 3 ? 1.6 : 5}" d="M${p} 0V900M0 ${p}H900"/>`);
  }
  return `<g transform="translate(${x} ${y}) scale(${side / 900})">
    <rect width="900" height="900" fill="${base}"/>
    ${fills.join('')}${lines.join('')}
    <rect width="900" height="900" rx="3" fill="none" stroke="${outer}" stroke-width="5"/>
    <g font-size="58" font-weight="620" fill="${digit}">${digits.join('')}</g>
  </g>`;
}

export function address(x: number, y: number, size: number, colour = ivory) {
  return label(x, y, 'sudokui.app', size, colour) +
    `<path transform="translate(${x + size * 5.9} ${y - size * 0.6}) scale(${size / 36})" d="M0 19L19 0M0 0H19V19" fill="none" stroke="${colour}" stroke-width="2.7"/>`;
}

export async function withCanvas(render: (page: Page) => Promise<void>) {
  const browser = await chromium.launch({ executablePath: process.env.OG_BROWSER || process.env.PW_CHROMIUM });
  try {
    await render(await browser.newPage());
  } finally {
    await browser.close();
  }
}

export async function draw(page: Page, svg: string, file: string) {
  await page.setContent(`<!doctype html><meta charset="UTF-8"><title>sudokUI</title>
    <style>body{margin:0}svg{display:block} @page{size:A4;margin:0} @media print{body>svg{width:210mm;height:296.8mm}}</style>${svg}`);
  const { width, height } = await page.evaluate(async () => {
    await document.fonts.ready;
    const el = document.querySelector('svg')!;
    const { width, height } = el.getBoundingClientRect();
    for (const text of el.querySelectorAll<SVGTextElement>('text[data-limit]')) {
      if (text.getComputedTextLength() > Number(text.dataset.limit)) {
        throw new Error(`Too wide: ${text.textContent} (${text.getComputedTextLength()})`);
      }
    }
    return { width, height };
  });
  await page.setViewportSize({ width, height });
  if (file.endsWith('.pdf')) await page.pdf({ path: file, printBackground: true, preferCSSPageSize: true });
  else await page.screenshot({ path: file });
}
