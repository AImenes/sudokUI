// Post-build step: writes the static pages (/learn/, the landing pages,
// each in English, Norwegian and Spanish) and the sitemap into dist/; the
// home pages /, /nb/ and /es/ are Vite's (src/content/home.ts). Runs after
// `vite build` (see the "build" script in package.json):
//
//   npx vite-node scripts/build-learn.ts [folder]
//
// The pages are plain HTML generated from the same content modules the app
// uses (src/content/), so the site and the in-app Learn dialog never drift.
import { mkdirSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildLearnPages, buildLearnAssets, buildSitemap } from '../src/content/learnPages';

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
writeFileSync(join(dist, 'sitemap.xml'), buildSitemap(pages));

console.log(
  `learn pages: wrote ${pages.length} pages, ${assets.length} diagrams and sitemap.xml to dist/`
);
