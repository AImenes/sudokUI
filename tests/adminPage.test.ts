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
import { adventOf, adventSection, dailySentBlock, metricsOf, renderAdmin, type AdventRow, type Row } from '../worker/admin';
import { figuresOf, osloOffset, readTime, soFarOf, todayOf, todaySection, topWords } from '../worker/adminToday';
import { towardOf, verdictLine } from '../worker/adminGoal';
import { HOUR_DAYS, landingDaysBlock, moreBlocks, moreOf } from '../worker/adminMore';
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
    // one an opted-in device kept offline and sent later: in Completion, not in Completed
    line('2026-11-30', 'completed', 'pwa', 'new', 'en', 4, { offline: 1 }),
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
      completedOffline: 0,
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
    // Completed is the games sent live, as the week's tile and the every-day table count them; Completion is every completed game over the games begun, as the week's rate is
    expect(t.yesterday).toMatchObject({ day: '2026-11-30', begun: 51, completed: 33, completedOffline: 1, completion: 34 / 51, home: 80, share: 3, calendar: 11, shares: 2, doorsBegun: 1, doorsCompleted: 0 });
    expect(topWords(t.today.homeWords)).toBe('none 1,200 · search 34 · reddit 9');
    expect(topWords({ '': 2, none: 2 })).toBe('unrecorded 2 · none 2');
    expect(topWords({})).toBe('');
    expect(figuresOf(metricsOf([], NOW).today).completion).toBeNull();
  });

  it("shows each of today's figures as a tile with yesterday's under it, and when it was read, in Oslo and in UTC", () => {
    const html = renderAdmin(metricsOf(ROWS, NOW));
    const tile = (label: string, value: string, was: string, ...notes: string[]) =>
      `<div><dt>${label}</dt><dd>${value}</dd><small class="was">yesterday ${was}</small>${notes.map((n) => `<small>${n}</small>`).join('')}</div>`;
    // the door games are small print under the games begun and completed, as they are among them, not tiles of their own
    expect(html).toContain(tile('Games begun', '25', '51', '5 of them door games, yesterday 1'));
    expect(html).toContain(tile('Completed', '15', '33', '3 of them door games, yesterday 0', '+0 kept offline, yesterday +1'));
    expect(html).toContain(tile('Completion', '60%', '67%'));
    expect(html).not.toContain('<dt>Door games begun</dt>');
    expect(html).toContain(tile('Landings, home pages', '1,245', '80', 'none 1,200 · search 34 · reddit 9'));
    expect(html).toContain(tile('Landings, share pages', '5', '3', 'chat 4 · search 1'));
    expect(html).toContain(tile("Landings, the calendar's page", '9', '11', 'facebook 7 · poster 2'));
    expect(html).toContain(tile('Shares', '3', '2'));
    // Oslo first, where the owner lives; the UTC time once, no repeat of it in hours and minutes
    expect(html).toContain('<p class="lead"><strong>11:00 in Oslo</strong> (10:00 UTC), Tuesday 1 December. Yesterday covers the full UTC day.</p>');
    expect(html).not.toContain(' h 00 min');
    // given no verdict and no hours, neither shows
    expect(html).not.toContain('class="verdict');
    expect(html).not.toContain('<dt>Begun by');
    // at the very top: after the contents, before everything else
    expect(html.indexOf('<h2>Today so far</h2>')).toBeGreaterThan(html.indexOf('<nav class="toc"'));
    expect(html.indexOf('<h2>Today so far</h2>')).toBeLessThan(html.indexOf('<h2>The week'));
    // the long note on how today is counted, folded
    expect(html).toContain('<details class="about"><summary>How today is counted</summary>');
  });

  it("puts the week's verdict toward 100 a day under the time, and today's games by this hour beside yesterday's by the same hour", () => {
    const m = metricsOf(ROWS, NOW);
    const hours = (n: number[]) => [...n, ...Array.from({ length: 24 - n.length }, () => 0)];
    const byDayHour = {
      '2026-12-01': hours([1, 0, 2, 3, 4, 5, 6, 7, 8, 9, 50]),
      '2026-11-30': hours([2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 30, 2, 2, 2, 2]),
      '2026-11-20': hours([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 20]),
      // the first day the hours were read for is cut at the hour the query ran: out of the share
      '2026-11-17': hours([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 900])
    };
    const soFar = soFarOf(byDayHour, NOW.toISOString(), HOUR_DAYS)!;
    // whole hours only, 00:00 to 10:00: today's and yesterday's; of the 13 whole days' 96 games, 20 by 10:00; the most at 19:00
    expect(soFar).toEqual({ hour: 10, today: 45, yesterday: 20, median: 0, share: 20 / 96, days: 13, busiest: 19 });
    expect(soFarOf(byDayHour, '2026-12-01T00:40:00.000Z', HOUR_DAYS)).toBeNull();
    expect(soFarOf(null, NOW.toISOString(), HOUR_DAYS)).toBeNull();
    expect(soFarOf({}, NOW.toISOString(), HOUR_DAYS)).toEqual({ hour: 10, today: 0, yesterday: 0, median: null, share: null, days: 13, busiest: null });
    const verdict = verdictLine(towardOf(m.days, '2026-12-01'), true);
    const html = renderAdmin(m, { verdict, soFar });
    expect(html).toContain(
      '<div><dt>Begun by 10:00 UTC</dt><dd>45</dd><small class="was">yesterday by 10:00, 20</small><small>13-day median 0 · practice included</small><small>21% by then · peak 19:00–20:00 UTC</small></div>'
    );
    // the verdict links to its section, and sits between the time and the tiles
    // (the 999 games of 29 November make a week past the goal)
    expect(verdict).toBe('    <p class="verdict no-text"><a href="#goal">Toward 100 a day</a>: <strong>Goal met</strong>, 150.0 a day over the last 7 days; the goal is 100.</p>');
    expect(html.indexOf('<p class="lead">')).toBeLessThan(html.indexOf(verdict));
    expect(html.indexOf(verdict)).toBeLessThan(html.indexOf('<dt>Games begun</dt>'));
  });

  it('leaves the door games and the calendar page out of season when they had nothing, and shows them when they had', () => {
    const october = new Date('2026-10-13T09:30:00Z');
    const quiet = todaySection(todayOf(metricsOf([line('2026-10-13', 'started', 'tab', 'new', 'en', 4)], october).days, october.toISOString()));
    expect(quiet).not.toContain('door games');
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
    expect(readTime('2026-07-01T12:05:00.000Z')).toMatchObject({ utc: '12:05 UTC', oslo: '14:05 in Oslo', day: 'Wednesday 1 July 2026', date: 'Wednesday 1 July', otherDay: false });
    expect(readTime('2026-12-01T23:30:00.000Z')).toMatchObject({ utc: '23:30 UTC', oslo: '00:30 in Oslo, Wednesday 2 December', day: 'Tuesday 1 December 2026', otherDay: true });
    const late = new Date('2026-12-01T23:30:00Z');
    expect(todaySection(todayOf(metricsOf([], late).days, late.toISOString()))).toContain('<p class="lead"><strong>00:30 in Oslo, Wednesday 2 December</strong> (23:30 UTC, Tuesday 1 December).');
  });

  it("says one number for yesterday's completed games, at the top and in the week, and in the every-day table", async () => {
    for (const [at, seed] of [
      ['2026-12-01T07:30:00Z', 11],
      ['2026-12-01T10:00:00Z', 7]
    ] as const) {
      const html = await samplePage(new Date(at), seed);
      const top = html.match(/<dt>Completed<\/dt><dd>[\d,]+<\/dd><small class="was">yesterday ([\d,]+)<\/small>/)![1];
      const week = html.match(/<dt>Completed yesterday<\/dt><dd>([\d,]+)<\/dd>/)![1];
      const [, table, offline] = html.match(/<tr><td>2026-11-30<\/td><td>[\d,]+<\/td><td>([\d,]+)<\/td><td>([\d,]+)<\/td>/)!;
      expect([top, table], at).toEqual([week, week]);
      // a day with games kept offline, so the two counts would differ if the top counted them
      expect(Number(offline), at).toBeGreaterThan(0);
    }
  });
});

/** a note's sentences: a note may now be split between a line in view and a folded one, but every sentence must be there */
const sentences = (text: string) => text.split(/(?<=[.!?;:])\s+(?=[A-Z"(/])/).filter((s) => s.trim());

/**
 * What sudokUI's app from Google Play changed on purpose (8 December
 * 2026): a column of its own beside the installed app's, in the Every day
 * table and the versions', which the page's rows are read without; and
 * the words that name it beside the installed app, each an old note or
 * sentence as the page says it now
 */
// (and the games in German and French, from version 1.1.0)
const PLAY_COLUMNS = ['In Play app', 'Play app', 'German', 'French'];
const asNow = (text: string) =>
  text
    // the country table leaves practice out, and says so (version 2.2.5)
    .replace(/(with the most games begun and landings, of \d+ in all\.)/, '$1 Practice is left out.')
    // YouTube's own word and its videos' tags, and the word gone from the social sites' row (version 2.2.3)
    .replace('discord, social, chat, mail,', 'discord, youtube, social, chat, mail,')
    .replace(
      "where the place's own address would put it; any other value is ignored.",
      "where the place's own address would put it; a tag that names one of sudokUI's own videos (youtube-rating and the like) counts as YouTube; any other value is ignored."
    )
    .replace('counted before the word was kept.', 'counted before the word was kept. Before YouTube had a word of its own its landings were in social; Visits from YouTube, above, says from which day.')
    // the home pages and the calendar's page in German and French too (version 1.1.0)
    .replace('a visit to /, /nb/ or /es/ from outside', 'a visit to /, /nb/, /es/, /de/ or /fr/ from outside')
    .replace('(or under /nb/, /es/)', '(or under /nb/, /es/, /de/, /fr/)')
    .replace('opening /advent/, /nb/julekalender/ or /es/calendario-de-adviento/ from outside', 'opening /advent/, /nb/julekalender/, /es/calendario-de-adviento/, /de/adventskalender/ or /fr/calendrier-de-l-avent/ from outside')
    .replace('/advent/, /nb/julekalender/, /es/calendario-de-adviento/, from outside the site', '/advent/, /nb/julekalender/, /es/calendario-de-adviento/, /de/adventskalender/, /fr/calendrier-de-l-avent/, from outside the site')
    .replace('a home page (/, /nb/, /es/), a share page', 'a home page (/, /nb/, /es/, /de/, /fr/), a share page')
    .replace(/(solved in the installed app \d+%)\.$/, '$1 and in the Play app 0%.')
    .replace('In installed app, New and Returning', 'In installed app, In Play app, New and Returning')
    .replace('played from a home-screen or desktop icon;', 'played from a home-screen or desktop icon added through the browser;')
    .replace(
      'mostly a first visit. ',
      "mostly a first visit. sudokUI's app from Google Play opening the site is none, as a click inside the site is none, and so is a share or daily link tapped in another app on a phone with the Play app, which the phone opens in it: its address carries from=play, and the browser may name the app, android-app://app.sudokui, as the referrer; either is enough. Such a link's word (chat, mail) is lost; the app's browser mostly holds sudokUI already, which counts none either. "
    );

/**
 * What the solve times changed on purpose (19 December 2026): the
 * levels' table keeps the solves counted and no time, and the times are
 * an estimate in a table of their own (adminMore.ts), each median by the
 * win screen's rule and only from 10 times. The levels' note and long
 * note, and the calendar's sentence on its median, as the page says them
 * now; and a levels' row without its two times
 */
const timesNow = (text: string) =>
  text
    .replace(
      'Every kind of game together, whole UTC days before today; the median times take in today’s solves too.',
      'Every kind of game together, whole UTC days before today. Solved is every solve; the times are an estimate of their own, below.'
    )
    .replace(
      'Every kind of game together. With help is of the solves that say. A time is the middle solve’s, in 15-second steps, today’s solves included; the clock stops while the app is hidden or paused.',
      'Every kind of game together. Solved counts every solve, whatever its kind and whatever help was used: the total of completions. With help is of the solves that say. The solve times are not read from these rows: they are an estimate, in the table below, from part of them.'
    )
    .replace(
      'A time is the middle solve’s, in 15-second steps, today’s solves included; the clock stops while the app is hidden or paused.',
      'The clock stops while the app is hidden or paused; a time of two hours or more shows as 2:00:00+.'
    )
    .replace(
      '; the median is the one the win screen shows.',
      ". The raw median uses the midpoint of the middle 15-second bucket. It appears from 10 times. Below that, Times sent shows the count and the median column shows a dash. Players see a rounded typical time instead."
    );
const LEVEL_TIMES = /^((?:Level|Easy|Medium|Hard|Unfair|Extreme)(?: \| [^|]+){4}) \| (?:Median time|\d+:\d\d(?::\d\d\+)?|—) \| (?:Median time, no help|\d+:\d\d(?::\d\d\+)?|—)$/;
const rowNow = (row: string) => row.replace(LEVEL_TIMES, '$1')
  .replace('Solves that say | With help | Share', 'Help status known | With help | Help share');

describe('the page keeps everything it had', () => {
  const pages = (before as unknown as { pages: Record<string, PageParts> }).pages;

  for (const [at, old] of Object.entries(pages)) {
    it(`still holds every note, tile and table row the page had, ${at}`, async () => {
      const html = await samplePage(new Date(at));
      const now = partsOf(html, PLAY_COLUMNS);
      const text = textOf(html);
      expect(old.explanations.length).toBeGreaterThan(30);
      for (const note of old.explanations) for (const s of sentences(note)) expect(text, note.slice(0, 80)).toContain(timesNow(asNow(s)));
      // every note is still one paragraph but these, split between a line in view and a folded note, or between two sections,
      // or moved: the goal's (its chart's legend in view), the foot of the page's (the landings' words went to the landings),
      // practice's (the days it covers before it), the versions' and the hours' (now the line of their closed box, said once),
      // the calendar's (where it stands in view)
      const split = old.explanations.filter((n) => !now.explanations.includes(timesNow(asNow(n)))).map((n) => n.split(/[:.]/)[0]);
      expect(split).toEqual([
        'Games begun',
        "Today's row is the day so far",
        'A practice puzzle is one chosen to practise a technique; which technique is not sent, only the puzzle’s level',
        'Starts and solves by the build that sent them',
        'Games begun by hour of the day and by weekday, both in UTC',
        `The 2026 calendar ${at < '2026-12' ? 'opens on 1 December, by each player\'s own date' : 'is open'}`
      ]);
      const tiles = new Set(now.tiles.map(([label, value]) => `${label}: ${value}`));
      // These have always counted opted-in starts, never identified players.
      const renamed: Record<string, string> = { 'New players': 'First-day starts', 'Returning players': 'Later-day starts' };
      for (const [label, value] of old.tiles) expect(tiles, label).toContain(`${renamed[label] ?? label}: ${value}`);
      const rows = new Set(now.rows);
      // one row went on purpose (version 2.2.5): the daily times' table ended with part of the day before the page's oldest, whose times are not read, so it always said 0 sent
      const partDay = new Date(Date.parse(at.slice(0, 10)) - 31 * 86400000).toISOString().slice(0, 10);
      const gone = old.rows.filter((r) => r.startsWith(`${partDay} | `));
      expect(gone).toEqual([`${partDay} | 4 | 0 | 0 | 0%`]);
      for (const row of old.rows) if (row !== gone[0]) expect(rows, row).toContain(rowNow(row));
      expect(rows).not.toContain(gone[0]);
      // the levels' rows lost their two times, and only those
      const changed = old.rows.filter((r) => LEVEL_TIMES.test(r));
      expect(changed.length).toBe(6);
      expect(changed[0]).toBe('Level | Begun | Solved | Completion | With help | Median time | Median time, no help');
    });
  }

  it('keeps a table whose read failed in the open, its warning in view, and says which doors are still to come', () => {
    const now = new Date('2026-12-01T10:00:00Z');
    const html = renderAdmin(metricsOf([], now), {
      more: moreBlocks(moreOf(now, null, null, null, null, null)),
      landingDays: landingDaysBlock(null),
      dailySent: dailySentBlock([], null)
    });
    const inView = html.replace(/<details[\s\S]*?<\/details>/g, '');
    for (const title of ['Landings per day by word, last 28 days', 'Daily times sent', 'App versions, last 7 days', 'When games begin, last 14 days']) {
      expect(html).not.toContain(`<summary><h3>${title}</h3>`);
      expect(inView).toContain(`<h3>${title}</h3>`);
    }
    // three of the four tables above (the fourth is the database's), and help, levels, the solve times, practice and countries
    expect(inView.match(/could not be read for this table/g)).toHaveLength(8);
    expect(inView).toContain('The database could not be read.');
  });

  it('shows the doors open so far, with the All row, and folds the doors still to come', () => {
    const at = (iso: string) => new Date(iso);
    const doorsInView = (html: string) => [...html.replace(/<details[\s\S]*?<\/details>/g, '').matchAll(/<tr><td>(\d+)<\/td><td>\d+ Dec<\/td>/g)].map((m) => Number(m[1]));
    const rows: AdventRow[] = [
      { day: '2026-12-06', event: 'started', slot: 'tab', kind: 'advent', door: '6', n: 4 },
      // a player a day ahead of UTC opens door 7 on 6 December: in view once it has a number
      { day: '2026-12-06', event: 'started', slot: 'tab', kind: 'advent', door: '7', n: 1 }
    ];
    const open = adventSection(adventOf(2026, at('2026-12-06T12:00:00Z'), rows, 'read', undefined));
    expect(doorsInView(open)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(open).toContain('<details class="rest"><summary>Doors 8–24, not open yet: their days and ratings</summary>');
    expect(open.replace(/<details[\s\S]*?<\/details>/g, '')).toContain('<tr><td>All</td>');
    // every door is still on the page, once
    expect(open.match(/<tr><td>\d+<\/td><td>\d+ Dec<\/td>/g)).toHaveLength(24);
    const before = adventSection(adventOf(2026, at('2026-11-12T12:00:00Z'), null, 'soon', undefined));
    expect(doorsInView(before)).toEqual([]);
    expect(before).toContain('<summary>Doors 1–24, not open yet: their days and ratings</summary>');
    const last = adventSection(adventOf(2026, at('2026-12-24T12:00:00Z'), [], 'read', undefined));
    expect(doorsInView(last)).toHaveLength(24);
    expect(last).not.toContain('class="rest"');
    expect(doorsInView(adventSection(adventOf(2026, at('2027-03-01T12:00:00Z'), null, 'past', undefined)))).toHaveLength(24);
  });

  it('cues a table wider than the screen, keeps dates whole, and puts the newest day first', async () => {
    const html = await samplePage(new Date('2026-12-01T10:00:00Z'));
    // a cue above each table, by how wide it is: the stylesheet shows it where the table is wider than the screen
    const cueBefore = (head: string) => html.match(new RegExp(`<p class="swipe (c\\d+[^"]*)"[^>]*>More columns to the right &rarr;</p>\\s*<div class="wide"><table[^>]*>\\s*<thead><tr><th>${head}</th>`))?.[1];
    expect(cueBefore('Day</th><th>Starts')).toBe('c8');
    expect(cueBefore('Door')).toBe('c8');
    expect(cueBefore('Kind of game')).toBe('c6');
    expect(cueBefore('Shared')).toBe('c5');
    expect(cueBefore('Version')).toBe('c6 box');
    expect(cueBefore('00')).toBe('c13');
    for (const rule of ['.swipe{display:none', '.swipe.c13{display:block}', '@media (max-width:700px){.swipe.c6{display:block}}', '@media (max-width:940px){.swipe.c8{display:block}}']) expect(html).toContain(rule);
    // an ISO date in small print or a note never breaks at its hyphens
    expect(html).toContain('7-day average to <span class="nw">2026-11-30</span>; the goal is 100 by <span class="nw">2027-01-31</span>');
    expect(html).toContain('.nw{white-space:nowrap}');
    // every day and the games begun per day: today first, then yesterday
    const days = [...html.matchAll(/<tr( class="today")?><td>(2026-1[12]-\d\d)<\/td><td>[\d,]+<\/td><td>[\d,]+<\/td><td>[\d,]+<\/td><td>[\d,]+<\/td><td>[\d,]+<\/td><td>[\d,]+<\/td><td>[\d,]+<\/td><td>[\d,]+<\/td><td>[\d,]+<\/td><td>[\d,]+<\/td><\/tr>/g)].map((m) => `${m[2]}${m[1] ? ' today' : ''}`);
    expect(days.slice(0, 2)).toEqual(['2026-12-01 today', '2026-11-30']);
  });

  it("shows the Play app's games beside the installed app's: the tile, the month's line and the Every day column", async () => {
    // the made-up month has them from 2 December (adminSample.ts, PLAY_FROM), a quarter of what a tab played
    const html = await samplePage(new Date('2026-12-07T10:00:00Z'));
    expect(html).toMatch(/<dt>Solved in the Play app<\/dt>\s*<dd>14%<\/dd>\s*<small>49 of 348, played in sudokUI's app from Google Play; not a count of installs<\/small>/);
    expect(html).toMatch(/solved in the installed app \d+% and in the Play app [1-9]\d?%\.<\/p>/);
    expect(html).toContain('<th>In installed app</th><th>In Play app</th><th>Shares</th>');
    const row = (day: string) => html.match(new RegExp(`<tr(?: class="today")?><td>${day}</td>((?:<td>[\\d,]+</td>){10})</tr>`))![1].match(/[\d,]+/g)!.map((n) => Number(n.replace(/,/g, '')));
    // Day | Starts, Completed, Offline, In installed app, In Play app, ...: some on the 6th, none on the 1st
    expect(row('2026-12-06')[4]).toBeGreaterThan(0);
    expect(row('2026-12-01')[4]).toBe(0);
    // the installed app's count is the standalone one, apart from the Play app's
    expect(row('2026-12-06')[3]).toBeGreaterThan(0);
  });

  it('folds every long note into a closed <details> with a one-line summary, and keeps only short lines in view', async () => {
    const html = await samplePage(new Date('2026-12-01T10:00:00Z'));
    // every details is closed: the page opens short, and reads in full without script (a <details> opens by itself)
    expect(html).not.toMatch(/<details[^>]* open/);
    const abouts = [...html.matchAll(/<details class="about"><summary>([^<]+)<\/summary>/g)].map((m) => m[1]);
    expect(abouts.length).toBeGreaterThanOrEqual(10);
    for (const summary of abouts) expect(summary.length).toBeLessThan(40);
    // each says what it is about: no two alike
    expect(new Set(abouts).size).toBe(abouts.length);
    const inView = html.replace(/<details[\s\S]*?<\/details>/g, '');
    for (const m of inView.matchAll(/<p class="(?:meta|lead|note)"[^>]*>([\s\S]*?)<\/p>/g)) expect(textOf(m[1]).length, textOf(m[1]).slice(0, 60)).toBeLessThanOrEqual(200);
    // the long tables are each in a closed <details> that says what is inside
    for (const title of ['Every day, last 30 days', 'Games begun per day, by kind and language', 'Landings per day by word, last 28 days', 'Daily times sent', 'App versions, last 7 days', 'When games begin, last 14 days']) {
      expect(html).toMatch(new RegExp(`<details class="ref"><summary><h3>${title}</h3><span class="hint">[^<]+</span></summary>`));
    }
  });

  it('runs in order with a contents line: today, toward 100, the week, Christmas in its season, where people come from, what they play, the tables', async () => {
    const order = ['overview', 'today', 'goal', 'week', 'christmas', 'sources', 'play', 'tables'];
    for (const at of ['2026-11-20T15:00:00Z', '2026-12-01T10:00:00Z']) {
      const html = await samplePage(new Date(at));
      const sections = [...html.matchAll(/<section id="([a-z]+)">/g)].map((m) => m[1]);
      expect(sections).toEqual(order);
      const links = [...html.matchAll(/<nav class="toc"[^>]*>([\s\S]*?)<\/nav>/g)][0][1];
      expect([...links.matchAll(/href="#([a-z]+)"/g)].map((m) => m[1])).toEqual(order);
    }
    // out of season the calendar goes after what they play
    const march = await samplePage(new Date('2027-03-01T12:00:00Z'));
    expect([...march.matchAll(/<section id="([a-z]+)">/g)].map((m) => m[1])).toEqual(['overview', 'today', 'goal', 'week', 'sources', 'play', 'christmas', 'tables']);
  });

  it('asks nothing of another host, and keeps the two copy buttons its only scripts', async () => {
    const html = await samplePage(new Date('2026-12-01T10:00:00Z'));
    expect(html.match(/<script/g)).toHaveLength(2);
    expect(html).toContain("document.getElementById('copy-reading')");
    expect(html).toContain("document.getElementById('copy-page')");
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
