// The sitemap's <lastmod> (buildSitemap in learnPages.ts): the day each
// page's content last changed, and nothing else. Search engines use
// lastmod only while it proves true; a date that moves on every deploy, as
// the build's own date would, teaches them to ignore it on every page.
//
// So the date is never the build's. lastmod.json keeps, for every address
// in the sitemap, a hash of the page's content and the day that content
// was first committed, and the build (scripts/build-learn.ts) writes the
// day whose hash is the page's. Two builds of the same content write the
// same sitemap, on any day, from any clone, shallow or not. A page whose
// content has changed since the table was brought up to date gets no
// lastmod at all, rather than a guess (the build says which), and
// tests/lastmod.test.ts fails until `npm run lastmod` records the day.
//
// What counts as content: the page's HTML less its style elements (a new
// colour or margin is not news to a reader) and less the fingerprints Vite
// puts in the names of the files under /assets/ (as IndexNow's hash,
// scripts/indexnow.ts, pageHash). The words, the links, the title, the
// description and the structured data all count, as Google counts them.
// The home pages are the app itself: their content is index.html filled
// in for the language (home.ts), the head and the block crawlers read
// before the app mounts. The app's script changes on most deploys and is
// not the page's content, so it is not counted.
//
// The first days in the table were measured, not chosen: each page was
// rebuilt at every commit on main's first-parent line back to 2 October
// 2026, and got the day of the commit from which its content has stayed
// the same (9 December 2026; docs/search.md, "The sitemap's dates").
import type { Lang } from '../state/settings';
import { renderHome, homePath, HOME_LANGS } from './home';

/** a day in the table and the sitemap: a W3C date, the day in UTC */
export const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** one address in the table: its content's hash, and the day that content was first committed */
export interface Dated {
  date: string;
  hash: string;
}

/** lastmod.json: every address in the sitemap, by its path (/learn/x-wing/) */
export type DateTable = Record<string, Dated>;

/** a page as it is hashed: its address and its HTML */
export interface PageHtml {
  url: string;
  html: string;
}

/**
 * The rating page's script as every hash sees it: the build's name for it,
 * ratePage-<fingerprint>.js, with the fingerprint left out. The table and
 * its test build the pages with this name; the build, with the real one.
 */
export const HASHED_RATE_SCRIPT = '/assets/ratePage.js';

/** a Vite fingerprint in a file name under /assets/: index-CCtYCYTJ.js */
const FINGERPRINT = /(\/assets\/[^"'\s?#]*?)-[A-Za-z0-9_-]{8}(\.[a-z0-9]+)/g;

/** a page's content, as lastmod reads it: no style elements, no fingerprints */
export function contentOf(html: string): string {
  // The same template checked out on Windows must keep its publication day.
  return html.replace(/\r\n?/g, '\n').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '<style></style>').replace(FINGERPRINT, '$1$2');
}

/** the hash of a page's content: SHA-256, the first 16 hex digits */
export async function contentHash(html: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(contentOf(html))));
  return Array.from(digest.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** the home pages, /, /nb/ and /es/, as their content is hashed: index.html (the template) filled in for each language */
export function homePages(template: string): PageHtml[] {
  return HOME_LANGS.map((lang: Lang) => ({ url: homePath(lang), html: renderHome(template, lang) }));
}

/** the hash of every page, by its address, in the order given */
export async function contentHashes(pages: PageHtml[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const p of pages) out[p.url] = await contentHash(p.html);
  return out;
}

/**
 * The lastmod of every address whose content is the one the table
 * hashed; the others (changed since, or new) are listed as stale and get
 * none.
 */
export function lastmodOf(table: DateTable, hashes: Record<string, string>): { dates: Record<string, string>; stale: string[] } {
  const dates: Record<string, string> = {};
  const stale: string[] = [];
  for (const [url, hash] of Object.entries(hashes)) {
    const known = table[url];
    if (known && known.hash === hash && DAY.test(known.date)) dates[url] = known.date;
    else stale.push(url);
  }
  return { dates, stale };
}

/**
 * The table brought up to date on `today`: an address that is new, or
 * whose content changed, gets today; the others keep their day; an
 * address no longer built leaves. In the order of `hashes` (the sitemap's).
 */
export function updatedTable(
  table: DateTable,
  hashes: Record<string, string>,
  today: string
): { table: DateTable; changed: string[]; removed: string[] } {
  if (!DAY.test(today)) throw new Error(`${today} is not a day (YYYY-MM-DD)`);
  const next: DateTable = {};
  const changed: string[] = [];
  for (const [url, hash] of Object.entries(hashes)) {
    const known = table[url];
    if (known && known.hash === hash) next[url] = known;
    else {
      next[url] = { date: today, hash };
      changed.push(url);
    }
  }
  const removed = Object.keys(table).filter((url) => !(url in hashes));
  return { table: next, changed, removed };
}

/** the table as lastmod.json holds it: one address a line, in its order, so a change reads as one line in a diff */
export function tableText(table: DateTable): string {
  const lines = Object.entries(table).map(([url, d]) => `  ${JSON.stringify(url)}: { "date": ${JSON.stringify(d.date)}, "hash": ${JSON.stringify(d.hash)} }`);
  return `{\n${lines.join(',\n')}\n}\n`;
}

/** today in UTC, as the table writes a day */
export const utcDay = (now: Date) => now.toISOString().slice(0, 10);
