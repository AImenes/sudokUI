// Post-build step: writes the static pages (/learn/, the landing pages,
// each in English, Norwegian and Spanish) and the sitemap into dist/; the
// home pages /, /nb/ and /es/ are Vite's (src/content/home.ts). Each
// address in the sitemap carries the day its content last changed, out of
// src/content/lastmod.json, never the build's day (src/content/lastmod.ts).
// Runs after `vite build` (see the "build" script in package.json):
//
//   npx vite-node scripts/build-learn.ts [folder]
//
// The pages are plain HTML generated from the same content modules the app
// uses (src/content/), so the site and the in-app Learn dialog never drift.
import { mkdirSync, writeFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildLearnPages, buildLearnAssets, buildSitemap } from '../src/content/learnPages';
import { contentHashes, homePages, lastmodOf } from '../src/content/lastmod';
import type { DateTable } from '../src/content/lastmod';
import table from '../src/content/lastmod.json';

// an explicit folder may be given, to match `vite build --outDir <folder>`
const dist = process.argv[2] ?? join(process.cwd(), 'dist');
if (!existsSync(dist)) {
  console.error(`${dist} not found: run \`vite build\` first`);
  process.exit(1);
}

// the rating page's script, as Vite named it (vite.config.ts, its second
// entry): the page imports it the first time a visitor presses Rate
const scripts = readdirSync(join(dist, 'assets')).filter((f) => /^ratePage-[\w-]+\.js$/.test(f));
if (scripts.length !== 1) {
  console.error(`expected one rating page script in ${dist}/assets, found ${scripts.length}: run a clean \`vite build\` first`);
  process.exit(1);
}
const RATE_SCRIPT = `/assets/${scripts[0]}`;

const pages = buildLearnPages({ rateScript: RATE_SCRIPT });
for (const page of pages) {
  const file = join(dist, page.path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page.html);
}
const assets = buildLearnAssets();
for (const asset of assets) {
  const file = join(dist, asset.path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, asset.content);
}
// the day each page's content last changed: its hash looked up in the
// table. The home pages are hashed as index.html filled in for each
// language (src/content/lastmod.ts, homePages), the same in every build
const template = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const hashes = await contentHashes([...homePages(template), ...pages]);
const { dates, stale } = lastmodOf(table as DateTable, hashes);
writeFileSync(join(dist, 'sitemap.xml'), buildSitemap(pages, dates));

console.log(
  `learn pages: wrote ${pages.length} pages, ${assets.length} diagrams and sitemap.xml to dist/, ${Object.keys(dates).length} of ${Object.keys(hashes).length} addresses with their lastmod`
);
// a page whose content changed since the table was brought up to date
// goes without a lastmod rather than with a wrong one; the build still
// succeeds, and tests/lastmod.test.ts fails until the table catches up
if (stale.length) {
  console.warn(
    `sitemap: no lastmod for ${stale.length} address${stale.length === 1 ? '' : 'es'} whose content is not the one src/content/lastmod.json has: run \`npm run lastmod\` and commit the table\n  ${stale.join('\n  ')}`
  );
}
