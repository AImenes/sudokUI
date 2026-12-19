// Optional contact sheet for choosing launcher artwork. Run after make-icons.mjs.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { iconStudies } from './brandIcons.mjs';

const root = 'promo/brand';
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<style>
@font-face{font-family:dm;src:url(data:font/woff2;base64,${readFileSync('src/ui/fonts/dm-sans.woff2').toString('base64')})}
body{margin:0;padding:65px 80px;background:#191b19;color:#e4e3dc;font:500 24px dm}
header{display:flex;justify-content:space-between;align-items:center;padding-bottom:36px;border-bottom:1px solid #434640}
header img{width:198px}h1{margin:0;font-size:35px;letter-spacing:-1px;font-weight:450}
main{display:grid;grid-template-columns:repeat(3,1fr);gap:42px 50px;margin:44px 0 38px}
article{display:flex;align-items:center;gap:34px}
aside{display:grid;gap:18px}
img{display:block}
.icon{border-radius:22%;box-shadow:0 0 0 1px #aab2a644}
.circle{border-radius:50%}
.name{text-transform:capitalize;font-size:28px;letter-spacing:-.7px}
section{display:flex;align-items:center;gap:20px}
footer{display:flex;align-items:center;justify-content:space-between;color:#b7bbb3;border-top:1px solid #434640;padding-top:26px;font-size:20px}
</style>
<header><img src="svg/horizontal-ivory.svg" alt="sudokUI"><h1>App icons</h1></header>
<main>${iconStudies('').filter(item => item.id !== 'winter').map(({ id }) => {
  const img = (name, size, style = '') => `<img class="icon ${style}" src="icons/${id}/${name}.png" width="${size}" alt="">`;
  return `<article>${img('app-1024', 196)}<aside><div class="name">${id}</div>
    <section>${img('app-64',64)}${img('maskable-512',64,'circle')}</section>
    <section>${img('small-32',32)}${img('small-16',16)}</section></aside></article>`;
}).join('')}</main>
<footer><span>Split S</span><span>Launcher &nbsp; 64 px &nbsp; / &nbsp; Desktop &nbsp; 32 px &nbsp; / &nbsp; Tab &nbsp; 16 px</span></footer></html>`;

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM });
try {
  const page = await browser.newPage({ viewport: { width: 1470, height: 800 } });
  await page.setContent(html.replace(/src="([^"]+)"/g, (_, path) => {
    const type = path.endsWith('.svg') ? 'svg+xml' : 'png';
    return `src="data:image/${type};base64,${readFileSync(`${root}/${path}`).toString('base64')}"`;
  }));
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, img => img.decode()));
  });
  await page.screenshot({ path: `${root}/art/icons.png`, fullPage: true });
} finally {
  await browser.close();
}
