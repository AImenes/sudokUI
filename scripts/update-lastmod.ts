// Brings src/content/lastmod.json up to date: every address in the
// sitemap whose content is new or has changed since gets today's day
// (UTC), the others keep theirs, and an address no longer built leaves.
// Run it in the commit that changes a page, when tests/lastmod.test.ts
// asks for it:
//
//   npm run lastmod
//
// It builds the pages as the build does, the rating page's script under
// the name every hash gives it (src/content/lastmod.ts), and the home
// pages from index.html, so its hashes are the build's.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildLearnPages } from '../src/content/learnPages';
import { contentHashes, homePages, updatedTable, tableText, utcDay, HASHED_RATE_SCRIPT } from '../src/content/lastmod';
import type { DateTable } from '../src/content/lastmod';

const file = fileURLToPath(new URL('../src/content/lastmod.json', import.meta.url));
const template = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const table = JSON.parse(readFileSync(file, 'utf8')) as DateTable;
const hashes = await contentHashes([...homePages(template), ...buildLearnPages({ rateScript: HASHED_RATE_SCRIPT })]);
const today = utcDay(new Date());
const { table: next, changed, removed } = updatedTable(table, hashes, today);
writeFileSync(file, tableText(next));
console.log(
  changed.length || removed.length
    ? `lastmod.json: ${changed.length} address${changed.length === 1 ? '' : 'es'} dated ${today}${changed.length ? `\n  ${changed.join('\n  ')}` : ''}${
        removed.length ? `\n${removed.length} gone: ${removed.join(', ')}` : ''
      }`
    : `lastmod.json: all ${Object.keys(next).length} addresses already up to date`
);
