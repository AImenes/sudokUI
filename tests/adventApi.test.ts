/**
 * The advent calendar in the Worker (worker/daily.ts, worker/index.ts,
 * worker/telemetry.ts): a door's time on the daily's own tables, under the
 * door's number, taken on its day (with the daily's day of grace ahead)
 * and up to LATE_DAYS behind, never after 31 December (each with the day
 * of grace behind for a player west of UTC), and refused when
 * the door's day has not come, when it is too late, when the grid is not
 * its solution or when the solve had help; a door's address answered with
 * the app and a preview that names the door and its rating and shows
 * the picture behind it (public/og/advent/), or, for a door not yet
 * open, the day it opens, the calendar's own card and no puzzle; a landing on it
 * counted as `advent`; and a door's play line, with its door, checked
 * against the closed lists.
 */
import { describe, it, expect } from 'vitest';
import advent from '../src/content/advent.json';
import dailies from '../src/content/dailies.json';
import { AdventDoor, adventNo, doorDate } from '../src/content/advent';
import { Daily, dailyNumber } from '../src/content/dailies';
import { handleDailyApi, memoryStore, checkResult, EARLY_DAYS, LATE_DAYS, BEHIND_DAYS } from '../worker/daily';
import { doorCounts } from '../src/content/season';
import { handleRequest, Env } from '../worker/index';
import { shareParamsOf, shareCopy } from '../src/content/share';
import { checkEvent, checkBatch, pointOf, fold, memoryEvents, PLAY_KINDS, LANDING_SLOTS } from '../worker/telemetry';
import template from '../index.html?raw';
import { parseGrid, gridToString } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';

const DOORS = advent as AdventDoor[];
const DOOR = DOORS[4];
const NO = adventNo(2026, 5);
const SOLUTION = gridToString(solve(parseGrid(DOOR.puzzle)!)!);
const SITE = 'https://sudokui.app';
/** the server's clock on a day, at noon UTC */
const at = (day: string) => () => new Date(`${day}T12:00:00Z`);
/** a day so many days from the door's */
const from = (days: number) => new Date(Date.parse(`${DOOR.date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

const good = (over: Record<string, unknown> = {}) => ({
  token: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  grid: SOLUTION,
  seconds: 300,
  hints: 0,
  unassisted: true,
  ...over
});
const post = (no: number, body: unknown) =>
  new Request(`${SITE}/api/daily/${no}/send`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const get = (no: number) => new Request(`${SITE}/api/daily/${no}/summary`);

describe('a door’s time', () => {
  it('is taken on the daily’s tables under the door’s own number, on its day', async () => {
    const store = memoryStore();
    const res = (await handleDailyApi(post(NO, good()), store, { now: at(DOOR.date) }))!;
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ ok: true, accepted: true, stats: { no: NO, count: 1, median: null } });
    expect(store.results).toEqual([expect.objectContaining({ no: NO, seconds: 300, unassisted: true })]);
    const stats = (await handleDailyApi(get(NO), store, { now: at(DOOR.date) }))!;
    expect((await stats.json()).count).toBe(1);
    // the same day's daily keeps its own numbers
    const day = dailyNumber(DOOR.date)!;
    if ((dailies as Daily[]).some((d) => d.date === DOOR.date)) expect((await (await handleDailyApi(get(day), store, { now: at(DOOR.date) }))!.json()).count).toBe(0);
  });

  it('is taken a day early (a clock ahead of UTC) and up to LATE_DAYS late, with a day of grace behind (a clock behind UTC), and refused outside that', async () => {
    expect([EARLY_DAYS, LATE_DAYS, BEHIND_DAYS]).toEqual([1, 7, 1]);
    for (const [days, status, error] of [
      [-2, 400, 'that day has not come'],
      [-1, 200, null],
      [0, 200, null],
      [LATE_DAYS, 200, null],
      [LATE_DAYS + BEHIND_DAYS, 200, null],
      [LATE_DAYS + BEHIND_DAYS + 1, 400, 'that day is too long ago']
    ] as const) {
      const store = memoryStore();
      const res = (await handleDailyApi(post(NO, good({ token: `token-for-day-${days}-xxxxxxxx` })), store, { now: at(from(days)) }))!;
      expect(res.status, `${days} days`).toBe(status);
      if (error) expect((await res.json()).error, `${days} days`).toBe(error);
    }
  });

  it('refuses a future door: door 24 on 1 December', async () => {
    const res = (await handleDailyApi(post(adventNo(2026, 24), good({ grid: gridToString(solve(parseGrid(DOORS[23].puzzle)!)!) })), memoryStore(), { now: at('2026-12-01') }))!;
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('that day has not come');
  });

  it('is never taken after 31 December of its calendar where the player is: by UTC, never after 1 January', async () => {
    // door 24 a week late is 31 December, the last day; 1 January in UTC
    // is still 31 December west of it; on 2 January it is closed both ways
    const last = DOORS[23];
    const grid = gridToString(solve(parseGrid(last.puzzle)!)!);
    expect((await checkResult(good({ grid }), adventNo(2026, 24), last, at('2026-12-31')())).ok).toBe(true);
    expect((await checkResult(good({ grid }), adventNo(2026, 24), last, at('2027-01-01')())).ok).toBe(true);
    expect(await checkResult(good({ grid }), adventNo(2026, 24), last, at('2027-01-02')())).toEqual({ ok: false, reason: 'that day is too long ago' });
    // and by the calendar's own end, whatever the day of the door
    const late = { ...last, date: '2026-12-30' };
    expect((await checkResult(good({ grid }), adventNo(2026, 24), late, at('2027-01-01')())).ok).toBe(true);
    expect(await checkResult(good({ grid }), adventNo(2026, 24), late, at('2027-01-02')())).toEqual({ ok: false, reason: 'the advent calendar is closed' });
  });

  it('is taken whenever the app offers to send it: in the evening of its last day, west of UTC', async () => {
    // 18:00 in UTC-8 is already the next day in UTC
    for (const [door, local] of [
      [5, '2026-12-12'],
      [17, '2026-12-24'],
      [24, '2026-12-31']
    ] as const) {
      const d = DOORS[door - 1];
      expect(doorCounts(2026, door, local), `door ${door} on ${local}`).toBe(true);
      const grid = gridToString(solve(parseGrid(d.puzzle)!)!);
      const res = (await handleDailyApi(post(adventNo(2026, door), good({ grid, token: `token-for-door-${door}-xxxxxxxx` })), memoryStore(), {
        now: () => new Date(`${local}T18:00:00-08:00`)
      }))!;
      expect(res.status, `door ${door} on ${local} at 18:00 in UTC-8`).toBe(200);
      // the next day there, the app offers it no more
      const next = new Date(Date.parse(`${local}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
      expect(doorCounts(2026, door, next), `door ${door} on ${next}`).toBe(false);
    }
  });

  it('refuses a grid that is not the door’s solution, and a solve with help', async () => {
    const now = at(DOOR.date)();
    expect(await checkResult(good({ grid: SOLUTION.split('').reverse().join('') }), NO, DOOR, now)).toMatchObject({ ok: false });
    // another door's solution is not this door's
    const other = gridToString(solve(parseGrid(DOORS[5].puzzle)!)!);
    expect((await checkResult(good({ grid: other }), NO, DOOR, now)).ok).toBe(false);
    expect(await checkResult(good({ unassisted: false }), NO, DOOR, now)).toEqual({ ok: false, reason: 'only unassisted solves are counted' });
    expect(await checkResult(good({ hints: 2 }), NO, DOOR, now)).toEqual({ ok: false, reason: 'an unassisted solve used no hints' });
    expect(await checkResult(good({ seconds: 1 }), NO, DOOR, now)).toEqual({ ok: false, reason: 'too fast to be a solve' });
    expect((await checkResult(good(), NO, DOOR, now)).ok).toBe(true);
  });

  it('knows no door the calendar does not publish', async () => {
    for (const no of [adventNo(2026, 25), adventNo(2026, 0), adventNo(2030, 5)]) {
      const res = (await handleDailyApi(get(no), memoryStore(), { now: at(DOOR.date) }))!;
      expect(res.status, String(no)).toBe(404);
    }
  });
});

describe('a door’s address in the Worker', () => {
  function assets() {
    const calls: string[] = [];
    const events = memoryEvents();
    const env: Env = {
      ASSETS: {
        fetch: async (request: Request) => {
          const u = new URL(request.url);
          calls.push(u.pathname);
          if (u.pathname === '/share.tpl') return new Response(template, { status: 200 });
          return new Response('not found', { status: 404, headers: { 'x-answered-by': 'assets' } });
        }
      },
      EVENTS: events
    };
    return { env, calls, events };
  }
  /** a person's browser arriving from outside the site */
  const visit = (path: string) =>
    new Request(SITE + path, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' } });
  const meta = (html: string, property: string) => new RegExp(`<meta\\s+property="${property}"\\s+content="([^"]*)"`).exec(html)?.[1];

  it('answers an open door with the app and a preview naming the door and its rating, counting a landing as advent', async () => {
    const { env, events } = assets();
    const res = await handleRequest(visit('/advent/2026/5'), env, undefined, undefined, () => Date.parse('2026-12-06T12:00:00Z'));
    expect(res.status).toBe(200);
    expect(res.headers.get('x-robots-tag')).toBe('noindex');
    const html = await res.text();
    expect(meta(html, 'og:title')).toBe('Door 5 · sudokUI advent calendar');
    expect(meta(html, 'og:description')).toContain(`HoDoKu rating of ${DOOR.score}`);
    expect(meta(html, 'og:description')).toContain('5 December');
    expect(meta(html, 'og:url')).toBe(`${SITE}/advent/2026/5`);
    // the picture behind the door, not the band's card
    expect(meta(html, 'og:image')).toBe(`${SITE}/og/advent/door-05.png`);
    expect(meta(html, 'og:image:alt')).toBe('The picture behind door 5 of the sudokUI advent calendar');
    expect(events.points).toEqual([expect.objectContaining({ indexes: ['landing'], blobs: [DOOR.level, 'advent', expect.any(String), '', 'none', '', '5'] })]);
    expect(LANDING_SLOTS).toContain('advent');
  });

  it('previews a door not yet open with the day it opens and no puzzle, band or rating, in each language', async () => {
    const { env, events } = assets();
    const now = () => Date.parse('2026-11-20T12:00:00Z');
    const en = await (await handleRequest(visit('/advent/2026/5'), env, undefined, undefined, now)).text();
    expect(meta(en, 'og:title')).toBe('Door 5 · sudokUI advent calendar');
    expect(meta(en, 'og:description')).toBe('Door 5 of the sudokUI advent calendar opens on 5 December. A sudoku a day from 1 to 24 December, harder as the month goes on.');
    // the calendar's own card, not the site's and not the door's picture
    expect(meta(en, 'og:image')).toBe(`${SITE}/og-advent-2026.png`);
    expect(meta(en, 'og:image:alt')).toBe('The sudokUI advent calendar 2026: 24 doors, one puzzle a day.');
    expect(en).not.toContain('/og/advent/');
    expect(en).not.toContain(String(DOOR.score));
    expect(en).not.toContain(DOOR.puzzle);
    const nb = await (await handleRequest(visit('/nb/advent/2026/5'), env, undefined, undefined, now)).text();
    expect(nb).toContain('<html lang="nb">');
    expect(meta(nb, 'og:description')).toContain('Luke 5 i julekalenderen i sudokUI åpner 5. desember');
    const es = await (await handleRequest(visit('/es/advent/2026/5'), env, undefined, undefined, now)).text();
    expect(meta(es, 'og:description')).toContain('La casilla 5 del calendario de adviento se abre el 5 de diciembre');
    // a landing, with no band to name, and its door in the seventh place
    expect(events.points[0].blobs.slice(0, 2)).toEqual(['', 'advent']);
    expect(events.points[0].blobs.slice(5)).toEqual(['', '5']);
    expect(events.points.map((p) => p.blobs[6])).toEqual(['5', '5', '5']);
    // one day of grace: on 4 December UTC, someone is already on the 5th
    const early = await (await handleRequest(visit('/advent/2026/5'), env, undefined, undefined, () => Date.parse('2026-12-04T12:00:00Z'))).text();
    expect(meta(early, 'og:description')).toContain(`HoDoKu rating of ${DOOR.score}`);
  });

  /** every tag of a page by its property or name, in the order they stand */
  const tags = (html: string, key: string) => [...html.matchAll(new RegExp(`<meta\\s+(?:property|name)="${key}"\\s+content="([^"]*)"`, 'g'))].map((m) => m[1]);
  const PICTURE_ALT = {
    '': 'The picture behind door 12 of the sudokUI advent calendar',
    '/nb': 'Bildet bak luke 12 i julekalenderen i sudokUI',
    '/es': 'La imagen tras la casilla 12 del calendario de adviento de sudokUI'
  } as const;
  const CARD = {
    '': ['/og-advent-2026.png', 'The sudokUI advent calendar 2026: 24 doors, one puzzle a day.'],
    '/nb': ['/og-advent-2026.nb.png', 'Julekalenderen 2026 i sudokUI: 24 luker, én oppgave om dagen.'],
    '/es': ['/og-advent-2026.es.png', 'El calendario de adviento 2026 de sudokUI: 24 casillas, un sudoku al día.']
  } as const;

  it('shows an open door’s own picture, the same in each language, with its alt in the link’s language, 1200 x 630, as a large card', async () => {
    const { env } = assets();
    const now = () => Date.parse('2026-12-12T12:00:00Z');
    for (const lang of ['', '/nb', '/es'] as const) {
      const html = await (await handleRequest(visit(`${lang}/advent/2026/12`), env, undefined, undefined, now)).text();
      // one picture, absolute, for Open Graph and for Twitter alike
      expect(tags(html, 'og:image'), lang).toEqual([`${SITE}/og/advent/door-12.png`]);
      expect(tags(html, 'twitter:image'), lang).toEqual([`${SITE}/og/advent/door-12.png`]);
      expect(tags(html, 'og:image:alt'), lang).toEqual([PICTURE_ALT[lang]]);
      expect(tags(html, 'og:image:width'), lang).toEqual(['1200']);
      expect(tags(html, 'og:image:height'), lang).toEqual(['630']);
      expect(tags(html, 'twitter:card'), lang).toEqual(['summary_large_image']);
      // the band's card and the site's are nowhere on the page
      expect(html, lang).not.toMatch(/\/og\/(?!advent\/)[a-z]+(\.[a-z]+)?\.png/);
      expect(html, lang).not.toContain('og-card');
      expect(html, lang).not.toContain('og-advent-');
    }
  });

  it('shows the calendar’s own card, in the link’s language, for a door not yet open: not the door’s picture, not the site’s card', async () => {
    const { env } = assets();
    const now = () => Date.parse('2026-12-01T12:00:00Z');
    const door = DOORS[11];
    for (const lang of ['', '/nb', '/es'] as const) {
      const html = await (await handleRequest(visit(`${lang}/advent/2026/12?vs=300`), env, undefined, undefined, now)).text();
      const [card, alt] = CARD[lang];
      expect(tags(html, 'og:image'), lang).toEqual([SITE + card]);
      expect(tags(html, 'twitter:image'), lang).toEqual([SITE + card]);
      expect(tags(html, 'og:image:alt'), lang).toEqual([alt]);
      expect(tags(html, 'og:image:width'), lang).toEqual(['1200']);
      expect(tags(html, 'og:image:height'), lang).toEqual(['630']);
      expect(tags(html, 'twitter:card'), lang).toEqual(['summary_large_image']);
      // nothing of the door: no picture, no puzzle, no band, no rating, no challenge
      expect(html, lang).not.toContain('/og/');
      expect(html, lang).not.toContain('og-card');
      expect(html, lang).not.toContain(door.puzzle);
      expect(html, lang).not.toContain(String(door.score));
      expect(html, lang).not.toContain('5:00');
    }
  });

  it('keeps a challenger’s time in the words of a door’s challenge link, and shows the door’s picture too', async () => {
    const { env } = assets();
    const now = () => Date.parse('2026-12-12T12:00:00Z');
    const plain = await (await handleRequest(visit('/advent/2026/12'), env, undefined, undefined, now)).text();
    const en = await (await handleRequest(visit('/advent/2026/12?vs=754'), env, undefined, undefined, now)).text();
    expect(meta(en, 'og:title')).toBe('Door 12: solved in 12:34. Can you beat it?');
    expect(meta(en, 'og:description')).toContain('12:34');
    expect(meta(en, 'og:url')).toBe(`${SITE}/advent/2026/12?vs=754`);
    expect(tags(en, 'og:image')).toEqual(tags(plain, 'og:image'));
    expect(tags(en, 'og:image')).toEqual([`${SITE}/og/advent/door-12.png`]);
    expect(tags(en, 'og:image:alt')).toEqual([PICTURE_ALT['']]);
    const nb = await (await handleRequest(visit('/nb/advent/2026/12?vs=754'), env, undefined, undefined, now)).text();
    expect(meta(nb, 'og:title')).toContain('12:34');
    expect(tags(nb, 'og:image')).toEqual([`${SITE}/og/advent/door-12.png`]);
    const es = await (await handleRequest(visit('/es/advent/2026/12?vs=754'), env, undefined, undefined, now)).text();
    expect(meta(es, 'og:title')).toContain('12:34');
    expect(tags(es, 'og:image')).toEqual([`${SITE}/og/advent/door-12.png`]);
  });

  it('keeps the door number separate from the French ordinal in open and locked previews', () => {
    const url = new URL(`${SITE}/fr/advent/2026/1`);
    for (const date of ['2026-11-30', '2026-12-01']) {
      const copy = shareCopy(shareParamsOf(url, dailies as Daily[], DOORS, date)!);
      expect(copy.title).toMatch(/porte 1\b/i);
      expect(copy.description).toContain('1er décembre');
    }
  });

  it('gives every door of the calendar its own picture, and the calendar’s card until its day', () => {
    for (const lang of ['', '/nb', '/es'] as const) {
      const pictures = new Set<string>();
      for (const door of DOORS.map((d) => d.door)) {
        const open = shareCopy(shareParamsOf(new URL(`${SITE}${lang}/advent/2026/${door}`), dailies as Daily[], DOORS, '2026-12-25')!);
        expect(open.ogImage, `${lang} door ${door}`).toBe(`${SITE}/og/advent/door-${String(door).padStart(2, '0')}.png`);
        expect(open.ogImageAlt, `${lang} door ${door}`).toBe(PICTURE_ALT[lang].replace('12', String(door)));
        pictures.add(open.ogImage);
        const locked = shareCopy(shareParamsOf(new URL(`${SITE}${lang}/advent/2026/${door}`), dailies as Daily[], DOORS, '2026-11-20')!);
        expect([locked.ogImage, locked.ogImageAlt], `${lang} door ${door}`).toEqual([SITE + CARD[lang][0], CARD[lang][1]]);
      }
      expect(pictures.size).toBe(DOORS.length);
    }
  });

  it('previews a daily not yet open as a door is: the day it opens, the site’s card, and nothing of the puzzle', async () => {
    const { env } = assets();
    // on 1 December the daily of 20 December is still to come everywhere on earth
    const daily = (dailies as Daily[]).find((d) => d.date === '2026-12-20')!;
    const no = dailyNumber(daily.date)!;
    const now = () => Date.parse('2026-12-01T12:00:00Z');
    const en = await (await handleRequest(visit('/daily/2026-12-20?vs=300'), env, undefined, undefined, now)).text();
    expect(meta(en, 'og:title')).toBe(`sudokUI Daily #${no} opens on 20 December`);
    expect(meta(en, 'og:description')).toBe('The sudokUI daily for 20 December opens on its day, at midnight by your own clock. One board for everyone, the same day.');
    expect(meta(en, 'og:image')).toBe(`${SITE}/og-card.png`);
    expect(en).toContain(`<title>Daily #${no} opens on 20 December | sudokUI</title>`);
    expect(en).not.toContain(String(daily.score));
    expect(en).not.toContain(daily.puzzle);
    expect(en).not.toContain('can you solve it');
    const nb = await (await handleRequest(visit('/nb/daily/2026-12-20'), env, undefined, undefined, now)).text();
    expect(meta(nb, 'og:description')).toContain('Dagens sudoku i sudokUI for 20. desember åpner på dagen sin');
    const es = await (await handleRequest(visit('/es/daily/2026-12-20'), env, undefined, undefined, now)).text();
    expect(meta(es, 'og:description')).toContain('El sudoku del día de sudokUI para el 20 de diciembre se abre ese día');
    // its day, a day early in UTC for someone already on it: the daily, with its band and rating
    const day = await (await handleRequest(visit('/daily/2026-12-20'), env, undefined, undefined, () => Date.parse('2026-12-19T12:00:00Z'))).text();
    expect(meta(day, 'og:description')).toContain(`HoDoKu rating of ${daily.score}`);
  });

  it('keeps a door’s preview short enough for a search result and a chat: titles at most 75 characters, descriptions 160 without a challenge', () => {
    for (const lang of ['', '/nb', '/es']) {
      for (const door of DOORS.map((d) => d.door)) {
        for (const [latest, vs] of [['2026-12-25', ''], ['2026-12-25', '?vs=754'], ['2026-11-20', '']] as const) {
          const p = shareParamsOf(new URL(`${SITE}${lang}/advent/2026/${door}${vs}`), dailies as Daily[], DOORS, latest)!;
          const c = shareCopy(p);
          const where = `${lang || '/en'} door ${door} ${latest}${vs}`;
          expect(c.title.length, `${where}: ${c.title}`).toBeLessThanOrEqual(75);
          expect(c.description.length, `${where}: ${c.description}`).toBeLessThanOrEqual(vs ? 300 : 160);
          expect(c.description, where).not.toContain('{');
        }
      }
      // and a daily not yet open
      const p = shareParamsOf(new URL(`${SITE}${lang}/daily/2026-12-20`), dailies as Daily[], DOORS, '2026-12-01')!;
      expect(p).toEqual({ lang: lang ? lang.slice(1) : 'en', puzzle: '', daily: { no: dailyNumber('2026-12-20'), date: '2026-12-20', open: false } });
      const c = shareCopy(p);
      expect(c.title.length, c.title).toBeLessThanOrEqual(75);
      expect(c.description.length, c.description).toBeLessThanOrEqual(160);
    }
  });

  it('says a calendar has closed from the day the year has turned everywhere, in every language, with nothing of the door’s puzzle', async () => {
    const door = DOORS.find((d) => d.door === 5)!;
    const at = (path: string, latest: string) => shareParamsOf(new URL(`${SITE}${path}`), dailies as Daily[], DOORS, latest)!;
    // the last day, and both days it may still be 31 December somewhere (`latest` is a day ahead of UTC): as it was
    for (const latest of ['2026-12-31', '2027-01-01', '2027-01-02']) expect(at('/advent/2026/5?vs=300', latest), latest).toMatchObject({ puzzle: door.puzzle, vs: 300, advent: { open: true } });
    for (const lang of ['', '/nb', '/es', '/de', '/fr']) {
      for (const no of [1, 5, 24]) {
        const p = at(`${lang}/advent/2026/${no}?vs=300`, '2027-01-03');
        expect(p).toEqual({ lang: lang ? lang.slice(1) : 'en', puzzle: '', advent: { year: 2026, door: no, date: `2026-12-${String(no).padStart(2, '0')}`, open: false, closed: true } });
        const c = shareCopy(p);
        const where = `${lang || '/en'} door ${no}: ${c.title} ${c.description}`;
        expect(c.title.length, where).toBeLessThanOrEqual(75);
        expect(c.description.length, where).toBeLessThanOrEqual(200);
        expect(`${c.title} ${c.description} ${c.ogTitle}`, where).not.toMatch(/HoDoKu|5:00|\{/);
        expect(c.title, where).toContain('2026');
        expect(c.ogImage, where).not.toContain('/advent/door-');
      }
    }
    const { env } = assets();
    // through the Worker, by its clock: open while anyone still has New Year’s Eve (Honolulu at 22:00, and all of 1 January in UTC), closed from the 2nd
    const page = async (now: string) => (await handleRequest(visit('/advent/2026/5?vs=300'), env, undefined, undefined, () => Date.parse(now))).text();
    for (const now of ['2026-12-31T20:00:00Z', '2027-01-01T00:00:00Z', '2027-01-01T08:00:00Z', '2027-01-01T23:59:59Z']) {
      expect(meta(await page(now), 'og:title'), now).toBe('Door 5: solved in 5:00. Can you beat it?');
    }
    const closed = await page('2027-01-02T00:00:00Z');
    expect(meta(closed, 'og:description')).toContain('The 2026 advent calendar on sudokUI has closed, and door 5 with it');
    expect(closed).not.toContain(door.puzzle);
  });

  it('hands a door no calendar publishes to the assets', async () => {
    for (const path of ['/advent/2026/25', '/advent/2031/5', '/advent/2026/']) {
      const { env, calls } = assets();
      const res = await handleRequest(visit(path), env);
      expect(res.status, path).toBe(404);
      expect(calls, path).toEqual([path]);
    }
  });
});

describe('a door’s play line', () => {
    /** a line as it arrives, through JSON: a field set to undefined is not there at all */
  const line = (over: Record<string, unknown> = {}) =>
    JSON.parse(JSON.stringify({ event: 'started', band: 'Easy', bucket: 0, standalone: false, version: '1.0.0+abc1234', source: 'tab', kind: 'advent', lang: 'nb', door: 5, ...over }));

  it('carries its door, 1 to 24, and only a door’s line does', () => {
    expect(PLAY_KINDS).toContain('advent');
    expect(checkEvent(line())).toMatchObject({ kind: 'advent', door: 5 });
    expect(checkEvent(line({ door: 1 }))?.door).toBe(1);
    expect(checkEvent(line({ door: 24, event: 'completed', bucket: 20 }))?.door).toBe(24);
    for (const door of [0, 25, 2.5, '5', null, undefined]) expect(checkEvent(line({ door })), String(door)).toBeNull();
    expect(checkEvent({ ...line(), door: undefined })).toBeNull();
    // no other kind carries a door, and a share never does
    expect(checkEvent(line({ kind: 'daily' }))).toBeNull();
    expect(checkEvent(line({ kind: 'daily', door: undefined }))).toMatchObject({ kind: 'daily' });
    expect(checkEvent({ event: 'shared', band: 'Easy', bucket: 0, standalone: false, version: '1', source: 'tab', what: 'challenge', via: 'copy', door: 5 })).toBeNull();
    expect(checkBatch([line(), line({ door: 30 })])).toBeNull();
  });

  it('writes the door as a seventh blob, after the six an older line keeps in their places', () => {
    const door = pointOf(checkEvent(line())!, 'NO');
    expect(door.blobs).toEqual(['Easy', 'tab', '1.0.0+abc1234', 'NO', 'advent', 'nb', '5']);
    const daily = pointOf(checkEvent(line({ kind: 'daily', door: undefined }))!, 'NO');
    expect(daily.blobs).toEqual(['Easy', 'tab', '1.0.0+abc1234', 'NO', 'daily', 'nb']);
    // two doors are two points; the same door twice is one with a count of two
    const points = fold([checkEvent(line())!, checkEvent(line())!, checkEvent(line({ door: 6 }))!], 'NO');
    expect(points.map((p) => [p.blobs[6], p.doubles[1]])).toEqual([
      ['5', 2],
      ['6', 1]
    ]);
  });
});

describe('the doors’ dates on the server', () => {
  it('are the published doors’ own', () => {
    for (const d of DOORS) expect(d.date).toBe(doorDate(Number(d.date.slice(0, 4)), d.door));
  });
});
