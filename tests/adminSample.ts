/**
 * A made-up but realistic month for the private dashboard (worker/admin.ts):
 * an answer for every query the page asks the Analytics Engine SQL API, and
 * a database with the daily's times and the doors' histogram, all from one
 * seeded set of days, so the tables agree with one another; and, for every
 * day's games kept (worker/gameDays.ts), the days before the month back to
 * SAMPLE_FIRST_DAY, and a real SQLite for the table game_days (sqliteD1.ts). Not a test
 * file itself: tests/adminPage.test.ts reads the page it makes, and a
 * screenshot script can write it to a file to look at.
 *
 * samplePage(now) runs the real handleAdmin, Access check included, with
 * a token signed by the tests' stand-in for Access (tests/accessToken.ts).
 */
import { handleAdmin, adminQuery, adventQuery, adventYearOn, type AdminEnv } from '../worker/admin';
import { levelsQuery, timesQuery, countriesQuery, versionsQuery, hoursQuery, landingDaysQuery } from '../worker/adminMore';
import { YOUTUBE_DAYS, youtubeQuery } from '../worker/adminYoutube';
import { chosenQuery } from '../worker/adminChosen';
import { gameDaysQuery } from '../worker/gameDays';
import { sqliteD1, type SqliteD1 } from './sqliteD1';
import { ratingSql } from '../worker/adminRatings';
import { ALONE, HELPED, YOUTUBE_FROM } from '../worker/telemetry';
import { adventNo } from '../src/content/advent';
import { BUCKET_MAX } from '../src/content/dailies';
import { ACCESS_HEADER } from '../worker/access';
import { ACCESS_SECRETS, certsEndpoint, claimsAt, keysOver, signer } from './accessToken';
import { named, withoutElements, withoutTags } from './htmlText';

/** a small seeded random number generator, so the month is the same every run */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY_MS = 86_400_000;
const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10);
/** the first day the made-up counting found a game on, as the real one began on 13 October 2026: before 22 October, the first day all time counts (gameDays.ts, COUNTED_FROM) */
export const SAMPLE_FIRST_DAY = '2026-10-14';
const apiDay = (day: string) => `${day} 00:00:00`;
/** the first day the made-up month has games from sudokUI's app from Google Play, the source play: after the pages tests/adminPage.test.ts holds the page to (adminBefore), so those read as they did */
export const PLAY_FROM = '2026-12-02';
/** the first day the made-up month has rating checks in Import and pictures of the rating gauge saved: after the pages tests/adminPage.test.ts holds the page to (adminBefore) */
export const RATED_FROM = '2026-12-03';
/** the first day the made-up month has rating checks on the rating page, the source page (the page began rating on 9 December 2026) */
export const PAGE_RATED_FROM = '2026-12-09';
/** the first day the made-up month has games that say which rating is shown and how the puzzle was chosen; the devices follow the update over some days */
export const CHOSEN_FROM = '2026-12-12';

/** one main-query row before it is written as the API writes it */
interface MainRow {
  day: string;
  event: string;
  source: string;
  kind: string;
  via: string;
  n: number;
  standalone: number;
  offline: number;
  optin: number;
  optin_offline: number;
  optin_returning: number;
}

export interface Sample {
  main: MainRow[];
  advent: Record<string, string | number>[];
  levels: Record<string, string | number>[];
  times: Record<string, string | number>[];
  countries: Record<string, string | number>[];
  versions: Record<string, string | number>[];
  hours: Record<string, string | number>[];
  landingDays: Record<string, string | number>[];
  /** the landings from YouTube by the video their link named, from the day YouTube got its own word (YOUTUBE_FROM): after the pages tests/adminPage.test.ts holds the page to (adminBefore) */
  youtube: Record<string, string | number>[];
  /** the month's games again, by the rating shown and by how the puzzle was chosen (worker/adminChosen.ts) */
  choices: Record<string, string | number>[];
  /** every day's games begun and completed by kind, and of them kept offline, as the query for the days to keep reads them: the month above, and the days before it back to SAMPLE_FIRST_DAY or Analytics Engine's three months */
  gameDays: Record<string, string | number>[];
  /** the daily's times sent per UTC day (daily_result), and the doors' histogram (daily_hist) */
  sent: { day: number; n: number; unassisted: number }[];
  hist: { puzzle_no: number; bucket: number; n: number; n_unassisted: number }[];
}

/** a made-up day's landings from YouTube, by the video named */
const fromYoutube = (day: string): [string, number][] => {
  const d = Number(day.slice(8, 10));
  return [['', 2], ['app', 1 + (d % 2)], ['rating', 3 + (d % 3)], ['short', d % 4 === 0 ? 2 : 0]];
};

/** the whole made-up month up to `now`, today's day so far scaled by the hours gone */
export function sampleData(now: Date, seed = 7): Sample {
  const rnd = mulberry32(seed);
  const around = (mean: number) => Math.max(0, Math.round(mean * (0.75 + rnd() * 0.5)));
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const gone = (now.getTime() - todayMs) / DAY_MS;
  const out: Sample = { main: [], advent: [], levels: [], times: [], countries: [], versions: [], hours: [], landingDays: [], youtube: [], choices: [], gameDays: [], sent: [], hist: [] };
  const main = (day: string, event: string, source: string, kind: string, via: string, n: number, flags: Partial<MainRow> = {}) => {
    if (n > 0) out.main.push({ day, event, source, kind, via, n, standalone: 0, offline: 0, optin: 0, optin_offline: 0, optin_returning: 0, ...flags });
  };
  const year = adventYearOn(now);
  for (let back = 31; back >= 0; back--) {
    const t = todayMs - back * DAY_MS;
    const day = dayKey(t);
    // the month grows from about 35 games begun a day to about 55; today is the day so far
    const scale = back === 0 ? gone : 1;
    const grow = 1 + (31 - back) / 55;
    const doorsOpen = day >= `${year}-11-30` && day <= `${year}-12-31`;
    const plays: [string, number, number][] = [
      // kind, begun, share completed
      ['new', 26 * grow, 0.58],
      ['daily', 7 * grow, 0.82],
      ['shared', 2.5, 0.5],
      ['practice', 11, 0.86],
      ...(doorsOpen ? ([['advent', day === `${year}-11-30` ? 3 : 18 * grow, 0.71]] as [string, number, number][]) : [])
    ];
    for (const [kind, mean, rate] of plays) {
      const begun = around(mean * scale);
      const done = Math.round(begun * rate);
      for (const [lang, part] of [
        ['en', 0.78],
        ['nb', 0.16],
        ['es', 0.06]
      ] as const) {
        const b = Math.round(begun * part);
        const c = Math.round(done * part);
        const pwa = Math.round(b * 0.3);
        // from PLAY_FROM, a quarter of what a tab played comes from sudokUI's app from Google Play instead: the same games, said play
        const bp = day >= PLAY_FROM ? Math.round((b - pwa) * 0.25) : 0;
        main(day, 'started', 'tab', kind, lang, b - pwa - bp, { optin: Math.round((b - pwa - bp) * 0.1), optin_returning: Math.round((b - pwa - bp) * 0.05) });
        main(day, 'started', 'play', kind, lang, bp, { optin: Math.round(bp * 0.1), optin_returning: Math.round(bp * 0.05) });
        main(day, 'started', 'pwa', kind, lang, pwa, { optin: Math.round(pwa * 0.3), optin_returning: Math.round(pwa * 0.2) });
        const cp = Math.round(c * 0.3);
        const cpl = day >= PLAY_FROM ? Math.round((c - cp) * 0.25) : 0;
        main(day, 'completed', 'tab', kind, lang, c - cp - cpl, { optin: Math.round((c - cp - cpl) * 0.1) });
        main(day, 'completed', 'play', kind, lang, cpl, { optin: Math.round(cpl * 0.1) });
        main(day, 'completed', 'pwa', kind, lang, cp, { standalone: cp, offline: Math.round(cp * 0.15), optin: Math.round(cp * 0.4), optin_offline: Math.round(cp * 0.15) });
        for (const event of ['started', 'completed']) {
          const n = event === 'started' ? b : c;
          const level = ['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'];
          const weight = [0.34, 0.3, 0.22, 0.1, 0.04];
          level.forEach((band, i) => {
            const m = Math.round(n * weight[i]);
            if (!m) return;
            if (event === 'started') out.levels.push({ day: apiDay(day), event, band, kind, help: '', n: m });
            else {
              const helped = Math.round(m * (kind === 'practice' ? 0.55 : 0.3 + i * 0.08));
              if (helped) out.levels.push({ day: apiDay(day), event, band, kind, help: HELPED, n: helped });
              if (m - helped) out.levels.push({ day: apiDay(day), event, band, kind, help: ALONE, n: m - helped });
            }
          });
        }
      }
      if (kind === 'advent' && begun) {
        // the doors open so far: on a door's day most play it, and a few catch up on the doors before
        const today = Number(day.slice(8, 10));
        const doors = day.slice(5, 7) === '11' ? [1] : Array.from({ length: today }, (_, i) => i + 1);
        doors.forEach((door, i) => {
          const share = i === doors.length - 1 ? 0.7 : 0.3 / Math.max(1, doors.length - 1);
          const b = Math.round(begun * share);
          const c = Math.round(done * share);
          if (b) out.advent.push({ day: apiDay(day), event: 'started', slot: 'tab', kind: 'advent', door: String(door), n: b });
          if (c) out.advent.push({ day: apiDay(day), event: 'completed', slot: 'tab', kind: 'advent', door: String(door), n: c });
        });
      }
    }
    // landings: the home pages, the share pages, a door's address and the calendar's page, by word
    const landings: [string, string, number][] = [
      ['home', 'none', 58 * grow],
      ['home', 'search', 14 * grow],
      ['home', 'ai', 3],
      ['home', 'reddit', back === 6 ? 46 : 3],
      ['home', 'facebook', 2],
      ['home', 'chat', 1.2],
      ['home', 'enjoysudoku', 0.6],
      ['home', '', back >= 28 ? 4 : 0],
      ['p', 'none', 3],
      ['p', 'chat', 1.4],
      ['p', 'search', 0.8],
      ['daily', 'none', 1.5],
      ['daily', 'search', 0.6],
      ...(day >= `${year}-11-25` && day <= `${year}-12-31`
        ? ([
            ['calendar', 'facebook', 22],
            ['calendar', 'reddit', 9],
            ['calendar', 'none', 6],
            ['calendar', 'poster', day >= `${year}-11-28` ? 3 : 0],
            ['calendar', 'chat', 2]
          ] as [string, string, number][])
        : []),
      ...(day >= `${year}-12-01` && day <= `${year}-12-31`
        ? ([
            ['advent', 'search', 3],
            ['advent', 'facebook', 4],
            ['advent', 'none', 2]
          ] as [string, string, number][])
        : [])
    ];
    for (const [slot, word, mean] of landings) {
      const n = around(mean * scale);
      if (!n) continue;
      // the main query reads a door's address as a share page; the calendar's page is its own
      main(day, 'landing', slot, word, '', n);
      out.landingDays.push({ day: apiDay(day), slot, word, n });
      if (slot === 'calendar') out.advent.push({ day: apiDay(day), event: 'landing', slot, kind: word, door: '', n });
      if (slot === 'advent') out.advent.push({ day: apiDay(day), event: 'landing', slot, kind: word, door: String(Math.max(1, Number(day.slice(8, 10)))), n });
    }
    // from YOUTUBE_FROM, a few landings a day from YouTube, on a home page: fixed numbers, not drawn, as the rating checks' below
    if (day >= YOUTUBE_FROM) {
      let all = 0;
      for (const [video, mean] of fromYoutube(day)) {
        const n = Math.round(mean * scale);
        main(day, 'landing', 'home', 'youtube', video, n);
        all += n;
      }
      if (all) out.landingDays.push({ day: apiDay(day), slot: 'home', word: 'youtube', n: all });
    }
    // shares: what, which way
    const shares: [string, string, number][] = [
      ['challenge', 'sheet', 1.2],
      ['challenge', 'copy', 0.6],
      ['daily', 'copy', 1.1],
      ['daily', 'sheet', 0.5],
      ['puzzle', 'copy', 0.5],
      ['position', 'copy', 0.2],
      ['image', 'save', 0.3],
      ...(doorsOpen ? ([['door', 'sheet', 2], ['door', 'copy', 1]] as [string, string, number][]) : [])
    ];
    for (const [what, via, mean] of shares) {
      const n = around(mean * scale);
      if (!n) continue;
      main(day, 'shared', 'tab', what, via, n);
      if (what === 'door') out.advent.push({ day: apiDay(day), event: 'shared', slot: 'tab', kind: 'door', door: String(Math.max(1, Number(day.slice(8, 10)))), n });
    }
    // from RATED_FROM, the Import dialog's rating checks by level and its picture of the rating gauge saved, a few a day:
    // fixed numbers, not drawn, so every number drawn above and below is the same as before them
    if (day >= RATED_FROM) {
      const d = Number(day.slice(8, 10));
      for (const [level, n] of [['Easy', 2], ['Medium', 3], ['Hard', 5 + (d % 3)], ['Unfair', 2], ['Extreme', 4]] as const) {
        main(day, 'rated', 'tab', level, '', Math.round(n * scale));
        main(day, 'rated', 'pwa', level, '', Math.round((d % 2) * scale));
      }
      main(day, 'shared', 'tab', 'gauge', 'save', Math.round((d % 3 === 0 ? 2 : 1) * scale));
    }
    // from PAGE_RATED_FROM, the rating page's own rating checks, fixed numbers too
    if (day >= PAGE_RATED_FROM) {
      for (const [level, n] of [['Easy', 1], ['Medium', 1], ['Hard', 3], ['Unfair', 1], ['Extreme', 2]] as const) main(day, 'rated', 'page', level, '', Math.round(n * scale));
    }
    // the daily's times sent: about half of the daily's solves
    const dailySolves = out.main.filter((r) => r.day === day && r.event === 'completed' && r.kind === 'daily').reduce((a, r) => a + r.n, 0);
    const sent = Math.round(dailySolves * 0.55);
    if (sent && back < 30) out.sent.push({ day: t / 1000, n: sent, unassisted: Math.round(sent * 0.7) });
    // the hours games begin, the last 14 days: evenings in Europe and America
    if (back < 14) {
      for (let h = 0; h < 24; h++) {
        if (back === 0 && h > now.getUTCHours()) break;
        const evening = Math.exp(-((h - 19) ** 2) / 18) * 6 + Math.exp(-((h - 1) ** 2) / 10) * 2 + 0.6;
        out.hours.push({ hour: `${day} ${String(h).padStart(2, '0')}:00:00`, n: around(evening) });
      }
    }
  }
  // the ratings shown and the puzzles chosen: the levels' rows again, summed
  // over the bands, so the two agree; from CHOSEN_FROM a growing part of the
  // games says it, in fixed parts, not drawn
  const plays = new Map<string, { day: string; event: string; kind: string; help: string; n: number }>();
  for (const { day, event, kind, help, n } of out.levels as { day: string; event: string; kind: string; help: string; n: number }[]) {
    const key = [day, event, kind, help].join('|');
    const p = plays.get(key);
    if (p) p.n += n;
    else plays.set(key, { day, event, kind, help, n });
  }
  const SHOWN = [['hodoku', 'on', 0.05], ['hodoku', 'off', 0.6], ['sudokui', 'on', 0.22], ['sudokui', 'off', 0.05], ['hidden', 'on', 0.03], ['hidden', 'off', 0.05]] as const;
  const CHOSEN = [['level', 0.42], ['beginner', 0.08], ['nightmare', 0.06], ['logo', 0.1], ['aim', 0.07], ['challenge', 0.06], ['surprise', 0.05], ['own', 0.08], ['other', 0.08]] as const;
  for (const p of plays.values()) {
    const since = (Date.parse(`${p.day.slice(0, 10)}T00:00:00Z`) - Date.parse(`${CHOSEN_FROM}T00:00:00Z`)) / DAY_MS;
    const says = since < 0 ? 0 : Math.min(0.9, 0.3 + since * 0.1);
    let left = p.n;
    const row = (part: number, shown: string, personal: string, chosen: string) => {
      const n = Math.min(left, Math.round(p.n * says * part));
      if (n) out.choices.push({ ...p, shown, personal, chosen, n });
      left -= n;
    };
    const ways: readonly (readonly [string, number])[] = p.kind === 'new' ? CHOSEN : [['', 1]];
    for (const [way, a] of ways) {
      if (p.event === 'started') for (const [shown, personal, b] of SHOWN) row(a * b, shown, personal, way);
      else row(a, '', '', way);
    }
    if (left) out.choices.push({ ...p, shown: '', personal: '', chosen: '', n: left });
  }
  // the main query's rows as the API sums them: per day, event, source, kind and way
  const summed = new Map<string, MainRow>();
  for (const r of out.main) {
    const key = [r.day, r.event, r.source, r.kind, r.via].join('|');
    const s = summed.get(key);
    if (!s) summed.set(key, { ...r });
    else for (const f of ['n', 'standalone', 'offline', 'optin', 'optin_offline', 'optin_returning'] as const) s[f] += r[f];
  }
  out.main = [...summed.values()].map((r) => ({ ...r, day: apiDay(r.day) }));
  // every day's games, as the query for the days to keep sums them: the month's from its rows above, so the two agree;
  // the days before it from a generator of their own, so the month's numbers stay as they were, back to the first
  // day counted, or to the oldest Analytics Engine still holds (three months)
  const games = new Map<string, { day: string; event: string; kind: string; n: number; offline: number }>();
  const game = (day: string, event: string, kind: string, n: number, offline = 0) => {
    const key = [day, event, kind].join('|');
    const g = games.get(key) ?? { day: apiDay(day), event, kind, n: 0, offline: 0 };
    g.n += n;
    g.offline += offline;
    games.set(key, g);
  };
  const before = mulberry32(seed + 101);
  const firstDay = Math.max(Date.parse(`${SAMPLE_FIRST_DAY}T00:00:00Z`), todayMs - 90 * DAY_MS);
  for (let t = firstDay; t < todayMs - 31 * DAY_MS; t += DAY_MS) {
    const day = dayKey(t);
    for (const [kind, mean, rate] of [
      ['new', 18, 0.56],
      ['daily', 4, 0.8],
      ['shared', 1.5, 0.5],
      ['practice', day >= '2026-11-01' ? 9 : 0, 0.85]
    ] as [string, number, number][]) {
      const begun = Math.round(mean * (0.75 + before() * 0.5));
      const done = Math.round(begun * rate);
      if (begun) game(day, 'started', kind, begun);
      if (done) game(day, 'completed', kind, done, Math.round(done * 0.04));
    }
  }
  for (const r of out.main) if (r.event === 'started' || r.event === 'completed') game(r.day.slice(0, 10), r.event, r.kind, r.n, r.offline);
  out.gameDays = [...games.values()].sort((a, b) => a.day.localeCompare(b.day));
  // the solve times the estimate reads (no help; new, daily and door
  // games), by UTC day and level, in 15-second steps: a few days of the
  // month, and today's, which the page leaves out; Extreme has too few
  // for a median, so the page shows its count alone
  for (const back of [0, 1, 2, 5, 12]) {
    const day = apiDay(dayKey(todayMs - back * DAY_MS));
    ['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'].forEach((band, i) => {
      const middle = [22, 40, 66, 110, 190][i];
      if (band === 'Extreme') {
        if (back === 1 || back === 5) out.times.push({ day, band, bucket: middle + back, n: 2 });
        return;
      }
      for (let k = -6; k <= 10; k++) {
        const n = around(Math.max(0.2, 9 - Math.abs(k)) * (i === 3 ? 0.3 : 1));
        if (n) out.times.push({ day, band, bucket: middle + k * (3 + i), n });
      }
    });
  }
  // the countries, the versions
  const countries: [string, number, number][] = [
    ['NO', 520, 640],
    ['US', 610, 380],
    ['GB', 240, 190],
    ['DE', 180, 160],
    ['SE', 150, 140],
    ['ES', 95, 110],
    ['CA', 120, 70],
    ['DK', 80, 75],
    ['NL', 70, 52],
    ['FR', 66, 40],
    ['AU', 55, 35],
    ['IN', 90, 12],
    ['PL', 30, 22],
    ['FI', 26, 24],
    ['MX', 22, 18],
    ['BR', 20, 9],
    ['IT', 19, 7],
    ['XX', 8, 2]
  ];
  for (const [country, landings, begun] of countries) {
    out.countries.push({ country, event: 'landing', n: landings }, { country, event: 'started', n: begun }, { country, event: 'completed', n: Math.round(begun * 0.62) }, { country, event: 'shared', n: Math.round(begun * 0.04) });
  }
  out.versions = [
    { version: '1.0.0+ac5e4a2', source: 'pwa', n: 210 },
    { version: '1.0.0+ac5e4a2', source: 'tab', n: 640 },
    { version: '1.0.0+2289b4e', source: 'pwa', n: 96 },
    { version: '1.0.0+2289b4e', source: 'tab', n: 120 },
    { version: '1.0.0+fc76450', source: 'pwa', n: 40 },
    { version: '1.0.0+fc76450', source: 'tab', n: 18 },
    { version: '1.0.0', source: 'tab', n: 6 }
  ];
  // YouTube's landings go back further than the month: the 56 whole days their block reads, and today so far
  for (let back = YOUTUBE_DAYS; back >= 0; back--) {
    const day = dayKey(todayMs - back * DAY_MS);
    if (day < YOUTUBE_FROM) continue;
    for (const [video, mean] of fromYoutube(day)) {
      const n = Math.round(mean * (back === 0 ? gone : 1));
      if (n) out.youtube.push({ day: apiDay(day), video, n });
    }
  }
  // the doors' unassisted times: a few per door open so far
  const doorsSoFar = now.getUTCMonth() === 11 ? now.getUTCDate() : 0;
  for (let door = 1; door <= doorsSoFar; door++) {
    for (const [bucket, n] of [
      [18 + door, 3],
      [24 + door, 5],
      [31 + door, 2]
    ]) {
      out.hist.push({ puzzle_no: adventNo(year, door), bucket, n, n_unassisted: n });
    }
  }
  return out;
}

/** the API's answer to each query of the page, by its SQL */
export function sampleAnswers(now: Date, s = sampleData(now)): Map<string, unknown> {
  const year = adventYearOn(now);
  const answers = new Map<string, unknown>([
    [adminQuery(), { meta: [], data: s.main }],
    [levelsQuery(), { data: s.levels }],
    [timesQuery(), { data: s.times }],
    [countriesQuery(), { data: s.countries }],
    [versionsQuery(), { data: s.versions }],
    [hoursQuery(), { data: s.hours }],
    [landingDaysQuery(), { data: s.landingDays }],
    [youtubeQuery(), { data: s.youtube }],
    [chosenQuery(), { data: s.choices }],
    [gameDaysQuery(), { data: s.gameDays }]
  ]);
  const advent = adventQuery(now, year);
  if (advent) answers.set(advent, { data: s.advent });
  return answers;
}

/** a database that answers the page's reads: the daily's times sent, and the doors' histogram; and every day's games kept, in a real SQLite (tests/sqliteD1.ts), empty unless given, as on the first load after the table came */
export function sampleDatabase(s: Sample, kept: SqliteD1 = sqliteD1()) {
  // Run the real window query, including its submission threshold, on synthetic histograms.
  const times = sqliteD1(['migrations/0001_daily.sql']);
  for (const r of s.hist) {
    times.prepare('INSERT INTO daily_hist VALUES (?, ?, ?, ?) ON CONFLICT(puzzle_no, bucket) DO UPDATE SET n = n + excluded.n, n_unassisted = n_unassisted + excluded.n_unassisted')
      .bind(r.puzzle_no, r.bucket, r.n, r.n_unassisted).run();
  }
  return {
    prepare: (sql: string) => {
      if (sql === ratingSql) return times.prepare(sql);
      if (sql.includes('game_days')) return kept.prepare(sql);
      const st = {
        bind: () => st,
        all: async () => ({ results: sql.includes('daily_hist') ? s.hist : s.sent })
      };
      return st;
    },
    batch: kept.batch
  };
}

export interface SampleOptions {
  seed?: number;
  /** Illustrative times for the offline rating comparison only. */
  comparison?: boolean;
  /** Give the offline preview a mix of current and earlier releases. */
  release?: string;
  /** the days the database keeps: an empty table by default, as on the first load after it came */
  kept?: SqliteD1;
  /** no database bound at all */
  noDatabase?: boolean;
  /** the queries the API refuses, answering 500 */
  refuse?: (sql: string) => boolean;
}

/** a load of the dashboard at `now`, from the made-up month, through the real handleAdmin: its status, its page, and the queries it asked */
export async function sampleRun(now: Date, options: SampleOptions = {}): Promise<{ status: number; html: string; asked: string[] }> {
  const s = sampleData(now, options.seed ?? 7);
  if (options.comparison) {
    for (let i = 1; i <= 60; i++) {
      const n = 6 + (i * 11) % 21;
      // one day so hard that its median is past two hours
      s.hist.push({ puzzle_no: i, n, n_unassisted: n, bucket: i === 47 ? BUCKET_MAX : 25 + (i * 53) % 94 });
    }
  }
  if (options.release) {
    for (const row of s.versions) {
      if (row.version === '1.0.0+ac5e4a2') row.version = options.release + '+ac5e4a2';
    }
  }
  const answers = sampleAnswers(now, s);
  const asked: string[] = [];
  const doFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    const sql = String(init?.body);
    asked.push(sql);
    if (options.refuse?.(sql)) return new Response('refused', { status: 500 });
    return new Response(JSON.stringify(answers.get(sql) ?? { data: [] }));
  }) as typeof fetch;
  const team = await signer('sample-key');
  const env: AdminEnv = {
    ADMIN_ACCOUNT_ID: 'sample-account',
    ADMIN_TOKEN: 'sample-token',
    ...ACCESS_SECRETS,
    ...(options.noDatabase ? {} : { DB: sampleDatabase(s, options.kept ?? sqliteD1()) as never })
  };
  const request = new Request('https://sudokui.app/admin', { headers: { [ACCESS_HEADER]: await team.sign(claimsAt(now)) } });
  const res = await handleAdmin(request, env, { fetch: doFetch, now: () => now, accessKeys: keysOver(certsEndpoint(() => [team])) });
  if (!res) throw new Error('the sample page was refused');
  return { status: res.status, html: await res.text(), asked };
}

/** the dashboard as the owner gets it at `now`, from the made-up month, through the real handleAdmin; `kept`, the days the database keeps, empty by default */
export async function samplePage(now: Date, seed = 7, kept: SqliteD1 = sqliteD1()): Promise<string> {
  return (await sampleRun(now, { seed, kept })).html;
}

// ---- reading a page back: what it says, for comparing two versions of it -------------

/** a fragment's text: tags out, the page's entities read, white space as single spaces */
export function textOf(html: string): string {
  // a date kept whole (adminHtml.ts, keepDates) is part of its sentence, not a word apart
  const dates = html.replace(/<span class="nw">([^<]*)<\/span>/g, '$1');
  return withoutTags(withoutElements(dates, named('script', 'style'), ' '), ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&rsquo;/g, '’')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface PageParts {
  /** every note and explanation: the paragraphs of class meta, note and reading, and each tile's small print */
  explanations: string[];
  /** every tile, its label and its number */
  tiles: [string, string][];
  /** every table row, header rows included, as its cells' text joined by " | " */
  rows: string[];
}

/**
 * The notes, the tiles and the table rows of a page; without the columns
 * named in `drop`, in every table whose header row has them, so a page
 * that gained a column can be read against one from before it
 */
export function partsOf(html: string, drop: string[] = []): PageParts {
  const all = (re: RegExp) => [...html.matchAll(re)].map((m) => m);
  const explanations = [
    ...all(/<p class="(?:meta|note|reading)"[^>]*>([\s\S]*?)<\/p>/g).map((m) => textOf(m[1])),
    ...all(/<small>([\s\S]*?)<\/small>/g).map((m) => textOf(m[1]))
  ].filter(Boolean);
  const tiles = all(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g).map((m): [string, string] => [textOf(m[1]), textOf(m[2])]);
  const cellsOf = (row: string) => [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => textOf(c[1]));
  const rows = all(/<table[^>]*>([\s\S]*?)<\/table>/g).flatMap((t) => {
    const table = all(/<tr[^>]*>([\s\S]*?)<\/tr>/g).filter((m) => m.index! > t.index! && m.index! < t.index! + t[0].length);
    const head = table.length ? cellsOf(table[0][1]) : [];
    const gone = head.map((h, i) => (drop.includes(h) ? i : -1)).filter((i) => i >= 0);
    return table.map((m) => cellsOf(m[1]).filter((_, i) => !gone.includes(i)).join(' | '));
  });
  return { explanations, tiles, rows };
}
