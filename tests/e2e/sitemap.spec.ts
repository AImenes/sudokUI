/**
 * The sitemap as the build serves it (dist/sitemap.xml: src/content/
 * learnPages.ts, buildSitemap, with the days of src/content/lastmod.json):
 * robots.txt points to it; every address in it answers 200 straight away,
 * no redirect, with a page that is its own canonical address, says
 * nothing against indexing, and names in its head the same language
 * versions the sitemap names; and every address carries the day the table
 * holds for it, which it only gets when the page built is the content the
 * table hashed (tests/lastmod.test.ts holds the rest).
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const SITE = 'https://sudokui.app';
const table = JSON.parse(new TextDecoder().decode(readFileSync('src/content/lastmod.json'))) as Record<string, { date: string; hash: string }>;

test('robots.txt points to the sitemap; every address in it is a page that answers 200, canonical, indexable, with the sitemap’s language versions and the table’s day', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toMatch(/^Sitemap: https:\/\/sudokui\.app\/sitemap\.xml$/m);

  const res = await request.get('/sitemap.xml');
  expect(res.status()).toBe(200);
  const xml = await res.text();
  expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">')).toBe(true);
  const entries = [...xml.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>((?:<xhtml:link [^>]*\/>)*)<\/url>/g)].map((m) => ({
    loc: m[1],
    lastmod: m[2],
    alternates: [...m[3].matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((a) => `${a[1]} ${a[2]}`)
  }));
  // every entry has its day: none was left out for a page changed since the table
  expect(entries.length).toBe(xml.match(/<url>/g)!.length);
  expect(entries.map((e) => e.loc.slice(SITE.length))).toEqual(Object.keys(table));

  for (const e of entries) {
    const path = e.loc.slice(SITE.length);
    expect(e.lastmod, e.loc).toBe(table[path].date);
    const page = await request.get(path, { maxRedirects: 0 });
    expect(page.status(), e.loc).toBe(200);
    expect(page.headers()['x-robots-tag'] ?? '', e.loc).not.toMatch(/noindex/i);
    const html = await page.text();
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head, e.loc).not.toMatch(/<meta name="robots" content="[^"]*noindex/i);
    expect([...head.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]), e.loc).toEqual([e.loc]);
    expect([...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => `${m[1]} ${m[2]}`), e.loc).toEqual(e.alternates);
  }
});
