/**
 * The dashboard's layout of 1 December 2026 (worker/adminHtml.ts,
 * worker/adminToday.ts): "Today so far" at the top, beside yesterday's
 * figures, from the rows the page already has; the sections in their
 * order with a contents line; the long notes folded into closed
 * <details>; and nothing lost. tests/fixtures/adminBefore.json holds every
 * note, tile and table row of the page as it was before (at ac5e4a2),
 * rendered from the same made-up month (tests/adminSample.ts), and the
 * page now must still hold each of them.
 */
import { describe, expect, it } from 'vitest';
import { metricsOf, renderAdmin, type Row } from '../worker/admin';
import { figuresOf, osloOffset, readTime, todayOf, todaySection, topWords } from '../worker/adminToday';
import { samplePage, partsOf, textOf, type PageParts } from './adminSample';
import before from './fixtures/adminBefore.json';

const line = (day: string, event: string, source: string, kind: string, via: string, n: number, over: Partial<Row> = {}): Row => ({
  day: `${day} 00:00:00`,
  event,
  source,
  kind,
  via,
  n,
  standalone: 0,
  offline: 0,
  optin: 0,
  optin_offline: 0,
  optin_returning: 0,
  ...over
});

describe('today so far, at the top of the dashboard', () => {
  const NOW = new Date('2026-12-01T10:00:00Z');
  const ROWS: Row[] = [
    // today so far: games (practice apart), door games among them, landings by page and word, shares
    line('2026-12-01', 'started', 'tab', 'new', 'en', 20),
    line('2026-12-01', 'started', 'pwa', 'advent', 'nb', 5),
    line('2026-12-01', 'started', 'tab', 'practice', 'en', 40),
    line('2026-12-01', 'completed', 'tab', 'new', 'en', 12),
    line('2026-12-01', 'completed', 'pwa', 'advent', 'nb', 3),
    line('2026-12-01', 'completed', 'tab', 'practice', 'en', 30),
    line('2026-12-01', 'landing', 'home', 'none', '', 1200),
    line('2026-12-01', 'landing', 'home', 'search', '', 34),
    line('2026-12-01', 'landing', 'home', 'reddit', '', 9),
    line('2026-12-01', 'landing', 'home', 'ai', '', 2),
    line('2026-12-01', 'landing', 'p', 'chat', '', 4),
    // a door's address counts with the share pages, as on the rest of the page
    line('2026-12-01', 'landing', 'advent', 'search', '', 1),
    line('2026-12-01', 'landing', 'calendar', 'facebook', '', 7),
    line('2026-12-01', 'landing', 'calendar', 'poster', '', 2),
    line('2026-12-01', 'shared', 'tab', 'door', 'sheet', 3),
    // yesterday, the whole UTC day
    line('2026-11-30', 'started', 'tab', 'new', 'en', 50),
    line('2026-11-30', 'started', 'tab', 'advent', 'en', 1),
    line('2026-11-30', 'started', 'tab', 'practice', 'en', 9),
    line('2026-11-30', 'completed', 'tab', 'new', 'en', 30),
    line('2026-11-30', 'landing', 'home', 'none', '', 80),
    line('2026-11-30', 'landing', 'daily', 'none', '', 3),
    line('2026-11-30', 'landing', 'calendar', 'reddit', '', 11),
    line('2026-11-30', 'shared', 'tab', 'challenge', 'copy', 2),
    // the day before: on no tile
    line('2026-11-29', 'started', 'tab', 'new', 'en', 999)
  ];

  it("reads today's and yesterday's figures from the rows the page already has", () => {
    const t = todayOf(metricsOf(ROWS, NOW).days, NOW.toISOString());
    expect(t.today).toEqual({
      day: '2026-12-01',
      begun: 25,
      completed: 15,
      completion: 15 / 25,
      home: 1245,
      homeWords: { none: 1200, search: 34, reddit: 9, ai: 2 },
      share: 5,
      shareWords: { chat: 4, search: 1 },
      calendar: 9,
      calendarWords: { facebook: 7, poster: 2 },
      shares: 3,
      doorsBegun: 5,
      doorsCompleted: 3
    });
    expect(t.yesterday).toMatchObject({ day: '2026-11-30', begun: 51, completed: 30, completion: 30 / 51, home: 80, share: 3, calendar: 11, shares: 2, doorsBegun: 1, doorsCompleted: 0 });
    expect(topWords(t.today.homeWords)).toBe('none 1,200 · search 34 · reddit 9');
    expect(topWords({ '': 2, none: 2 })).toBe('unrecorded 2 · none 2');
    expect(topWords({})).toBe('');
    expect(figuresOf(metricsOf([], NOW).today).completion).toBeNull();
  });

  it("shows each of today's figures as a tile beside yesterday's, and when it was read, in UTC and in Oslo", () => {
    const html = renderAdmin(metricsOf(ROWS, NOW));
    const tile = (label: string, value: string, was: string, words = '') =>
      `<div><dt>${label}</dt><dd>${value}</dd><small class="was">yesterday ${was}</small>${words ? `<small>${words}</small>` : ''}</div>`;
    expect(html).toContain(tile('Games begun', '25', '51'));
    expect(html).toContain(tile('Completed', '15', '30'));
    expect(html).toContain(tile('Completion', '60%', '59%'));
    expect(html).toContain(tile('Door games begun', '5', '1'));
    expect(html).toContain(tile('Door games completed', '3', '0'));
    expect(html).toContain(tile('Landings, home pages', '1,245', '80', 'none 1,200 · search 34 · reddit 9'));
    expect(html).toContain(tile('Landings, share pages', '5', '3', 'chat 4 · search 1'));
    expect(html).toContain(tile("Landings, the calendar's page", '9', '11', 'facebook 7 · poster 2'));
    expect(html).toContain(tile('Shares', '3', '2'));
    expect(html).toContain('Read at <strong>10:00 UTC</strong> (11:00 in Oslo), Tuesday 1 December 2026: 10 h 00 min into the UTC day.');
    // at the very top: after the contents, before everything else
    expect(html.indexOf('<h2>Today so far</h2>')).toBeGreaterThan(html.indexOf('<nav class="toc"'));
    expect(html.indexOf('<h2>Today so far</h2>')).toBeLessThan(html.indexOf('<h2>The week'));
    // the long note on how today is counted, folded
    expect(html).toContain('<details class="about"><summary>How today is counted</summary>');
  });

  it('leaves the door games and the calendar page out of season when they had nothing, and shows them when they had', () => {
    const october = new Date('2026-10-13T09:30:00Z');
    const quiet = todaySection(todayOf(metricsOf([line('2026-10-13', 'started', 'tab', 'new', 'en', 4)], october).days, october.toISOString()));
    expect(quiet).not.toContain('Door games begun');
    expect(quiet).not.toContain("<dt>Landings, the calendar's page</dt>");
    const early = todaySection(todayOf(metricsOf([line('2026-10-12', 'landing', 'calendar', 'chat', '', 1)], october).days, october.toISOString()));
    expect(early).toContain("<dt>Landings, the calendar's page</dt><dd>0</dd><small class=\"was\">yesterday 1</small>");
  });

  it("says Oslo's time in winter and in summer, and Oslo's day when it is another", () => {
    // the rule against the time zone database, every six hours of two years
    const oslo = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', hour: '2-digit', hourCycle: 'h23' });
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += 6 * 3_600_000) {
      const at = new Date(t);
      const hour = Number(oslo.format(at));
      expect((hour - at.getUTCHours() + 24) % 24, at.toISOString()).toBe(osloOffset(at));
    }
    // and on the hours the clocks change, 29 March and 25 October 2026 at 01:00 UTC
    expect([osloOffset(new Date('2026-03-29T00:59:00Z')), osloOffset(new Date('2026-03-29T01:00:00Z'))]).toEqual([1, 2]);
    expect([osloOffset(new Date('2026-10-25T00:59:00Z')), osloOffset(new Date('2026-10-25T01:00:00Z'))]).toEqual([2, 1]);
    expect(readTime('2026-07-01T12:05:00.000Z')).toMatchObject({ utc: '12:05 UTC', oslo: '14:05 in Oslo', day: 'Wednesday 1 July 2026' });
    expect(readTime('2026-12-01T23:30:00.000Z')).toMatchObject({ utc: '23:30 UTC', oslo: '00:30 in Oslo, Wednesday 2 December', day: 'Tuesday 1 December 2026' });
  });
});

/** a note's sentences: a note may now be split between a line in view and a folded one, but every sentence must be there */
const sentences = (text: string) => text.split(/(?<=[.!?;:])\s+(?=[A-Z"(/])/).filter((s) => s.trim());

describe('the page keeps everything it had', () => {
  const pages = (before as unknown as { pages: Record<string, PageParts> }).pages;

  for (const [at, old] of Object.entries(pages)) {
    it(`still holds every note, tile and table row the page had, ${at}`, async () => {
      const html = await samplePage(new Date(at));
      const now = partsOf(html);
      const text = textOf(html);
      expect(old.explanations.length).toBeGreaterThan(30);
      for (const note of old.explanations) for (const s of sentences(note)) expect(text, note.slice(0, 80)).toContain(s);
      // every note is still one paragraph but three, split between a line in view and a folded note, or between two sections:
      // the goal's (its chart's legend in view), the foot of the page's (the landings' words went to the landings), the calendar's (where it stands in view)
      const split = old.explanations.filter((n) => !now.explanations.includes(n)).map((n) => n.split(/[:.]/)[0]);
      expect(split).toEqual(['Games begun', "Today's row is the day so far", `The 2026 calendar ${at < '2026-12' ? 'opens on 1 December, by each player\'s own date' : 'is open'}`]);
      const tiles = new Set(now.tiles.map(([label, value]) => `${label}: ${value}`));
      for (const [label, value] of old.tiles) expect(tiles, label).toContain(`${label}: ${value}`);
      const rows = new Set(now.rows);
      for (const row of old.rows) expect(rows, row).toContain(row);
    });
  }

  it('folds every long note into a closed <details> with a one-line summary, and keeps only short lines in view', async () => {
    const html = await samplePage(new Date('2026-12-01T10:00:00Z'));
    // every details is closed: the page opens short, and reads in full without script (a <details> opens by itself)
    expect(html).not.toMatch(/<details[^>]* open/);
    const abouts = [...html.matchAll(/<details class="about"><summary>([^<]+)<\/summary>/g)].map((m) => m[1]);
    expect(abouts.length).toBeGreaterThanOrEqual(10);
    for (const summary of abouts) expect(summary.length).toBeLessThan(40);
    const inView = html.replace(/<details[\s\S]*?<\/details>/g, '');
    for (const m of inView.matchAll(/<p class="(?:meta|lead|note)"[^>]*>([\s\S]*?)<\/p>/g)) expect(textOf(m[1]).length, textOf(m[1]).slice(0, 60)).toBeLessThanOrEqual(200);
    // the long tables are each in a closed <details> that says what is inside
    for (const title of ['Every day, last 30 days', 'Games begun per day, by kind and language', 'Landings per day by word, last 28 days', 'Daily times sent', 'App versions, last 7 days', 'When games begin, last 14 days']) {
      expect(html).toMatch(new RegExp(`<details class="ref"><summary><h3>${title}</h3><span class="hint">[^<]+</span></summary>`));
    }
  });

  it('runs in order with a contents line: today, toward 100, the week, Christmas in its season, where people come from, what they play, the tables', async () => {
    const order = ['today', 'goal', 'week', 'christmas', 'sources', 'play', 'tables'];
    for (const at of ['2026-11-20T15:00:00Z', '2026-12-01T10:00:00Z']) {
      const html = await samplePage(new Date(at));
      const sections = [...html.matchAll(/<section id="([a-z]+)">/g)].map((m) => m[1]);
      expect(sections).toEqual(order);
      const links = [...html.matchAll(/<nav class="toc"[^>]*>([\s\S]*?)<\/nav>/g)][0][1];
      expect([...links.matchAll(/href="#([a-z]+)"/g)].map((m) => m[1])).toEqual(order);
    }
    // out of season the calendar goes after what they play
    const march = await samplePage(new Date('2027-03-01T12:00:00Z'));
    expect([...march.matchAll(/<section id="([a-z]+)">/g)].map((m) => m[1])).toEqual(['today', 'goal', 'week', 'sources', 'play', 'christmas', 'tables']);
  });

  it('asks nothing of another host, and keeps the copy button its only script', async () => {
    const html = await samplePage(new Date('2026-12-01T10:00:00Z'));
    expect(html.match(/<script/g)).toHaveLength(1);
    expect(html).toContain("document.getElementById('copy-reading')");
    expect(html).not.toMatch(/\son[a-z]+="/);
    expect(html).not.toMatch(/(src|href)="(https?:)?\/\//);
    expect(html).not.toMatch(/@import|url\(/);
    expect(html).not.toContain('<link');
    expect(html).not.toContain('<img');
    // a system font, and light and dark
    expect(html).toContain('font:16px/1.55 system-ui');
    expect(html).toContain('@media (prefers-color-scheme:dark)');
    // numbers with thousands separators
    expect(html).toMatch(/<td>\d{1,3},\d{3}<\/td>/);
  });
});
