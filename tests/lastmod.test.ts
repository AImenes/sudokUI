/**
 * The sitemap (src/content/learnPages.ts, buildSitemap) and its lastmod
 * (src/content/lastmod.ts): every address carries the day its content
 * last changed, out of the committed table, which must hold today's
 * content of every page (else `npm run lastmod`); the content is the
 * words, links and structured data, not the styles nor the fingerprints
 * Vite gives the scripts; two builds of the same content write the same
 * sitemap on any day; each address names its language versions, every
 * one of which names it back, with English as the x-default, and is the
 * canonical address of the page it lists; and the file is well-formed
 * XML in the sitemap schema's order, within the protocol's limits. The
 * browser test (tests/e2e/sitemap.spec.ts) reads the built one back from
 * the server, page by page.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { buildLearnPages, buildSitemap, SITE, LEARN_LANGS, HOME_URLS } from '../src/content/learnPages';
import type { Page } from '../src/content/learnPages';
import { HOME_LANGS, homePath } from '../src/content/home';
import {
  contentOf,
  contentHash,
  contentHashes,
  homePages,
  lastmodOf,
  updatedTable,
  tableText,
  utcDay,
  DAY,
  HASHED_RATE_SCRIPT
} from '../src/content/lastmod';
import type { DateTable } from '../src/content/lastmod';
import stored from '../src/content/lastmod.json';

const table = stored as DateTable;
/** a file as text (tests/node.d.ts declares readFileSync as it is used: bytes) */
const read = (path: string) => new TextDecoder().decode(readFileSync(path));
const template = read('index.html');
const pages = buildLearnPages({ rateScript: HASHED_RATE_SCRIPT });
const homes = homePages(template);
/** every address in the sitemap, by path, with its page's HTML and language */
const sitePages = [...homes.map((h, i) => ({ ...h, lang: HOME_LANGS[i] })), ...pages.map((p) => ({ url: p.url, html: p.html, lang: p.lang }))];

/** the sitemap as the build writes it, for pages built with the rating page's script under this name */
async function sitemapFor(built: Page[]) {
  const hashes = await contentHashes([...homes, ...built]);
  const { dates, stale } = lastmodOf(table, hashes);
  return { xml: buildSitemap(built, dates), dates, stale, hashes };
}

/** a sitemap's entries: the address, its lastmod, its language versions in order */
function entriesOf(xml: string) {
  const urls = xml.match(/<url>[\s\S]*?<\/url>/g) ?? [];
  return urls.map((u) => {
    const m = /^<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?((?:<xhtml:link [^>]*\/>)*)<\/url>$/.exec(u);
    if (!m) throw new Error(`an entry out of shape: ${u}`);
    const alternates = [...m[3].matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map((a) => [a[1], a[2]] as [string, string]);
    return { loc: m[1], lastmod: m[2] as string | undefined, alternates };
  });
}

/** what a page's own head says: its canonical address and its language versions */
function headOf(html: string) {
  const head = html.slice(0, html.indexOf('</head>'));
  const canonical = [...head.matchAll(/<link rel="canonical" href="([^"]+)" \/>/g)].map((m) => m[1]);
  const alternates = [...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>/g)].map((m) => [m[1], m[2]] as [string, string]);
  return { canonical, alternates, noindex: /<meta name="robots" content="[^"]*noindex/i.test(head) };
}

/**
 * Whether a text is well-formed XML, as far as a sitemap needs: the
 * declaration, one root, every element closed in order, attributes quoted,
 * no bare & or <. The problem, or null.
 */
function xmlProblem(xml: string): string | null {
  const decl = '<?xml version="1.0" encoding="UTF-8"?>';
  if (!xml.startsWith(decl)) return 'no XML declaration';
  const token = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[A-Za-z_][\w:.-]*="[^"<]*")*)\s*(\/?)>|[^<]+/y;
  const bareAmp = /&(?!(?:amp|lt|gt|quot|apos);)/;
  const stack: string[] = [];
  let roots = 0;
  let at = decl.length;
  while (at < xml.length) {
    token.lastIndex = at;
    const m = token.exec(xml);
    if (!m) return `unreadable at ${at}: ${xml.slice(at, at + 40)}`;
    at = token.lastIndex;
    const [text, close, name, attrs, empty] = m;
    if (name === undefined) {
      if (bareAmp.test(text)) return `a bare & in ${text.slice(0, 40)}`;
      if (!stack.length && text.trim()) return 'text outside the root';
      continue;
    }
    if (bareAmp.test(attrs)) return `a bare & in <${name}>`;
    const names = [...attrs.matchAll(/([\w:.-]+)=/g)].map((a) => a[1]);
    if (new Set(names).size !== names.length) return `<${name}> repeats an attribute`;
    if (close) {
      if (stack.pop() !== name) return `</${name}> closes nothing open`;
    } else {
      if (!stack.length) roots++;
      if (!empty) stack.push(name);
    }
  }
  if (stack.length) return `<${stack[stack.length - 1]}> left open`;
  return roots === 1 ? null : `${roots} root elements`;
}

describe('the table of days', () => {
  it('holds today’s content of every page in the sitemap, in the sitemap’s order, as the updater writes it', async () => {
    const hashes = await contentHashes(sitePages);
    const { stale } = lastmodOf(table, hashes);
    // a page changed since the table: run `npm run lastmod` and commit lastmod.json with the change
    expect(stale, 'run `npm run lastmod`: these pages changed since src/content/lastmod.json').toEqual([]);
    expect(Object.keys(table)).toEqual(Object.keys(hashes));
    expect(Object.keys(table)).toEqual([...HOME_URLS, ...pages.map((p) => p.url)]);
    expect(read('src/content/lastmod.json')).toBe(tableText(table));
  });

  it('holds only real days, none after today', () => {
    const today = utcDay(new Date());
    for (const [url, { date, hash }] of Object.entries(table)) {
      expect(date, url).toMatch(DAY);
      expect(utcDay(new Date(`${date}T00:00:00Z`)), `${url}: ${date} is a day of the calendar`).toBe(date);
      expect(date <= today, `${url}: ${date} is not after today`).toBe(true);
      expect(hash, url).toMatch(/^[0-9a-f]{16}$/);
    }
  });

  it('dates a page that is new or has changed on the day it is recorded; the others keep their day; a page gone leaves', () => {
    const before: DateTable = {
      '/': { date: '2026-11-13', hash: 'a'.repeat(16) },
      '/learn/': { date: '2026-12-01', hash: 'b'.repeat(16) },
      '/old/': { date: '2026-10-02', hash: 'c'.repeat(16) }
    };
    const { table: after, changed, removed } = updatedTable(before, { '/': 'a'.repeat(16), '/learn/': 'd'.repeat(16), '/new/': 'e'.repeat(16) }, '2026-12-24');
    expect(after).toEqual({
      '/': { date: '2026-11-13', hash: 'a'.repeat(16) },
      '/learn/': { date: '2026-12-24', hash: 'd'.repeat(16) },
      '/new/': { date: '2026-12-24', hash: 'e'.repeat(16) }
    });
    expect(changed).toEqual(['/learn/', '/new/']);
    expect(removed).toEqual(['/old/']);
    // nothing changed: nothing moves
    expect(updatedTable(after, { '/': 'a'.repeat(16), '/learn/': 'd'.repeat(16), '/new/': 'e'.repeat(16) }, '2027-01-05').table).toEqual(after);
    expect(() => updatedTable(before, {}, '24.12.2026')).toThrow(/not a day/);
  });

  it('gives a page whose content is not the table’s no lastmod at all, rather than a guess', () => {
    const { dates, stale } = lastmodOf({ '/': { date: '2026-11-13', hash: 'a'.repeat(16) } }, { '/': 'f'.repeat(16), '/learn/': 'b'.repeat(16) });
    expect(dates).toEqual({});
    expect(stale).toEqual(['/', '/learn/']);
    const xml = buildSitemap(pages.slice(0, 1), {});
    expect(xml).not.toContain('<lastmod>');
  });
});

describe('what counts as a page’s content', () => {
  it('gives each translated home page the same hash with CRLF and LF checkouts', async () => {
    const lf = template.replace(/\r\n/g, '\n');
    const windows = lf.replace(/\n/g, '\r\n');
    expect(await contentHashes(homePages(windows))).toEqual(await contentHashes(homePages(lf)));
  });

  const page = '<!doctype html><html><head><title>X-Wing</title><style>a{color:red}</style><script type="application/ld+json">{"name":"X-Wing"}</script></head><body><p>Two rows.</p><a href="/learn/">Learn</a><script>import("/assets/ratePage-AbC_9-xY.js")</script></body></html>';
  it('is the words, the links and the structured data', async () => {
    const h = await contentHash(page);
    expect(await contentHash(page.replace('Two rows.', 'Two columns.'))).not.toBe(h);
    expect(await contentHash(page.replace('href="/learn/"', 'href="/learn/glossary/"'))).not.toBe(h);
    expect(await contentHash(page.replace('"name":"X-Wing"', '"name":"Swordfish"'))).not.toBe(h);
    expect(await contentHash(page.replace('<title>X-Wing', '<title>X-Wing explained'))).not.toBe(h);
  });
  it('is not the styles, nor the fingerprint Vite gives a script', async () => {
    const h = await contentHash(page);
    expect(await contentHash(page.replace('a{color:red}', 'a{color:blue;margin:0}'))).toBe(h);
    expect(await contentHash(page.replace('ratePage-AbC_9-xY.js', 'ratePage-Zz9_-x1Q.js'))).toBe(h);
    // the name the table's hashes give the rating page's script
    expect(contentOf(page)).toContain(`import("${HASHED_RATE_SCRIPT}")`);
  });
});

describe('the sitemap', () => {
  it('gives every address its lastmod, between the address and its language versions, as the schema orders them', async () => {
    const { xml, dates } = await sitemapFor(pages);
    const entries = entriesOf(xml);
    expect(entries.map((e) => e.loc)).toEqual([...HOME_URLS, ...pages.map((p) => p.url)].map((u) => SITE + u));
    for (const e of entries) {
      const path = e.loc.slice(SITE.length);
      expect(e.lastmod, e.loc).toBe(table[path].date);
      expect(dates[path], e.loc).toBe(table[path].date);
    }
    expect(xml).not.toMatch(/<priority>|<changefreq>/);
  });

  it('is the same from two builds of the same content, whatever Vite names the scripts and whatever the day', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-12-09T12:00:00Z'));
      const first = await sitemapFor(buildLearnPages({ rateScript: '/assets/ratePage-AbC_9-xY.js' }));
      vi.setSystemTime(new Date('2031-05-05T23:59:59Z'));
      const second = await sitemapFor(buildLearnPages({ rateScript: '/assets/ratePage-Zz9_-x1Q.js' }));
      expect(second.xml).toBe(first.xml);
      expect(first.stale).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('names each address’s language versions, every one of which names it back, English the x-default', async () => {
    const entries = entriesOf((await sitemapFor(pages)).xml);
    const byLoc = new Map(entries.map((e) => [e.loc, e]));
    const langOf = new Map(sitePages.map((p) => [SITE + p.url, p.lang]));
    for (const e of entries) {
      const alt = Object.fromEntries(e.alternates);
      expect(e.alternates.map(([l]) => l), e.loc).toEqual([...LEARN_LANGS, 'x-default']);
      // the address is its own language's version, and English stands for everyone else
      expect(alt[langOf.get(e.loc)!], e.loc).toBe(e.loc);
      expect(alt['x-default'], e.loc).toBe(alt.en);
      for (const [lang, href] of e.alternates) {
        if (lang === 'x-default') continue;
        const other = byLoc.get(href);
        expect(other, `${e.loc} names ${href}, which the sitemap lists`).toBeDefined();
        expect(other!.alternates, `${href} names ${e.loc} back, and the same versions`).toEqual(e.alternates);
      }
    }
  });

  it('lists only pages that are their own canonical address, indexable, with the same language versions in their head', async () => {
    const entries = entriesOf((await sitemapFor(pages)).xml);
    const html = new Map(sitePages.map((p) => [SITE + p.url, p.html]));
    for (const e of entries) {
      const page = html.get(e.loc);
      expect(page, `${e.loc} is a page the build writes`).toBeDefined();
      const head = headOf(page!);
      expect(head.canonical, e.loc).toEqual([e.loc]);
      expect(head.noindex, e.loc).toBe(false);
      expect(head.alternates, e.loc).toEqual(e.alternates);
    }
    // the home pages are the app, in their three languages
    expect(HOME_URLS).toEqual(HOME_LANGS.map(homePath));
  });

  it('is well-formed XML in the sitemap and XHTML namespaces, within the protocol’s limits', async () => {
    const { xml } = await sitemapFor(pages);
    expect(xmlProblem(xml)).toBeNull();
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">');
    // the only prefix in use is the one declared
    expect(new Set([...xml.matchAll(/<\/?([a-z]+):/g)].map((m) => m[1]))).toEqual(new Set(['xhtml']));
    // 50,000 addresses and 50 MB (52,428,800 bytes) uncompressed, at most
    expect(xml.match(/<url>/g)!.length).toBeLessThanOrEqual(50_000);
    expect(new TextEncoder().encode(xml).length).toBeLessThan(52_428_800);
    // the checker of the test itself
    expect(xmlProblem('<?xml version="1.0" encoding="UTF-8"?>\n<a><b></a></b>')).not.toBeNull();
    expect(xmlProblem('<?xml version="1.0" encoding="UTF-8"?>\n<a>Q&A</a>')).not.toBeNull();
    expect(xmlProblem('<?xml version="1.0" encoding="UTF-8"?>\n<a/><b/>')).not.toBeNull();
  });

  it('is pointed to by robots.txt, which keeps no page in it from crawlers', () => {
    const robots = read('public/robots.txt');
    expect(robots).toMatch(/^Sitemap: https:\/\/sudokui\.app\/sitemap\.xml$/m);
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).not.toMatch(/^Disallow:\s*\S/m);
  });
});

// the build's own step, scripts/build-learn.ts, run twice as the command
// line runs it, each time into a folder of its own that stands in for
// dist/ (with the rating page's script under a name of Vite's), on two
// different days
describe('scripts/build-learn.ts', () => {
  const folders: string[] = [];
  const argv = process.argv;
  /** the script, named at run time: it is Node's own (node:url), outside what the app's tsconfig checks */
  const SCRIPT = '../scripts/build-learn';
  async function build(fingerprint: string, now: string): Promise<string> {
    const folder = mkdtempSync(join(tmpdir(), 'sudokui-learn-'));
    folders.push(folder);
    mkdirSync(join(folder, 'assets'), { recursive: true });
    writeFileSync(join(folder, 'assets', `ratePage-${fingerprint}.js`), 'export {};\n');
    vi.setSystemTime(new Date(now));
    process.argv = ['node', 'scripts/build-learn.ts', folder];
    vi.resetModules();
    await import(/* @vite-ignore */ SCRIPT);
    return folder;
  }
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    process.argv = argv;
    for (const f of folders.splice(0)) rmSync(f, { recursive: true, force: true });
  });

  it('writes the same sitemap in two builds of the same content, on any day, every address dated and written', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const a = await build('AbC_9-xY', '2026-12-09T12:00:00Z');
    const b = await build('Zz9_-x1Q', '2027-03-01T06:30:00Z');
    const first = new TextDecoder().decode(readFileSync(join(a, 'sitemap.xml')));
    const second = new TextDecoder().decode(readFileSync(join(b, 'sitemap.xml')));
    expect(second).toBe(first);
    expect(first).toBe((await sitemapFor(pages)).xml);
    // every address dated, nothing stale, and every page but the app's own three written by the step
    expect(warn).not.toHaveBeenCalled();
    const n = HOME_URLS.length + pages.length;
    expect(String(log.mock.calls.at(-1)?.[0])).toContain(`${n} of ${n} addresses with their lastmod`);
    for (const e of entriesOf(first)) {
      const path = e.loc.slice(SITE.length);
      if (HOME_URLS.includes(path)) continue;
      expect(existsSync(join(a, path.slice(1), 'index.html')), e.loc).toBe(true);
    }
  });
});
