/**
 * The private dashboard, /admin (docs/online-goals.md, phase 3): the
 * metrics of the plan, in its order, as a dozen numbers and a thirty-day
 * sparkline, in plain HTML with no script. It reads the telemetry points
 * (telemetry.ts) through the Analytics Engine SQL API with an account id
 * and an API token held as Worker secrets, ADMIN_ACCOUNT_ID and
 * ADMIN_TOKEN (docs/connect-the-analytics.md).
 *
 * The page answers only when its four secrets are set and the request
 * came through Cloudflare Access for this application: the token Access
 * adds (the Cf-Access-Jwt-Assertion header) is verified here, signature,
 * issuer, audience and expiry, against the team's published keys, with
 * the team domain and the application's AUD tag held as the secrets
 * ACCESS_TEAM_DOMAIN and ACCESS_AUD (access.ts). Otherwise it is a 404
 * like any unknown path, on whatever address the Worker was reached.
 *
 * The arithmetic (metricsOf) and the page (renderAdmin) are pure, so the
 * tests run them over rows of their own; only handleAdmin talks to the
 * API, through a fetch it is given.
 *
 * After the week while its counts are read (1 November to 31 January),
 * else after what they play, a Christmas section (adventSection): the
 * advent calendar in season (docs/advent-calendar.md), each door's games
 * begun and completed (the play lines' door, a second query, run only
 * from 1 November to 31 January and kept to the calendar's own lines;
 * the doors' games and shares from 30 November), its completion rate,
 * its unassisted times and their median from 10 times (the database's
 * histogram, one read on the range of the year's 24 door numbers), and the landings on
 * the doors' addresses and on the calendar's public page, by referrer
 * word, from 1 November, so the posts that announce the calendar before
 * it opens can be read. Before 1 December it says when the calendar
 * opens, and the doors' games show zeros.
 *
 * After "Today so far", "Toward 100 a day" (adminGoal.ts): whether the
 * week is on track, the games begun a day against the owner's goal, and
 * the launch log's reading to copy, from the rows the page already has.
 * Among the long tables, the landings by word over 28 days, from a small
 * query of its own (adminMore.ts). And /admin?check (adminCheck.ts,
 * dashboardChecks) runs every query the page uses against the real SQL
 * API and shows what each answered (docs/online-goals.md, "Toward 100 a
 * day").
 *
 * Laid out since 1 December 2026 for reading on a phone and a Mac
 * (docs/online-goals.md, "Easier to read"): "Today so far" at the very
 * top (adminToday.ts, from the same rows: today's row is the day so far;
 * its games begun by this hour from the hours table's rows), a contents
 * line, the sections in reading order, the key numbers as tiles, every
 * long note folded into a closed <details>, and the long tables each
 * closed until a click (adminHtml.ts); a table whose read failed stays in
 * the open, its warning in view. Only the showing changed: the same queries,
 * the same numbers, the same notes.
 *
 * Since 7 December 2026, two things more. At the very top, the whole page
 * as text, to copy and paste into a conversation (adminText.ts): made from
 * the page's own HTML once it is built, so every section and every closed
 * table is in it. And in Today so far, under today's games, all time
 * (gameDays.ts): every closed day's games kept in the database, past
 * Analytics Engine's three months, one more query (gameDaysQuery) and the
 * table game_days, which each load fills with the closed days it lacks
 * (allTimeFor), as the Worker's daily Cron Trigger does (keepGameDays).
 *
 * Since 9 December 2026, under What they play, the ratings checked in the
 * Import dialog (telemetry.ts, the `rated` line): today so far and the last
 * 7 days, by the level shown (ratingChecksBlock), from the main query's
 * rows, which carry a rating check's level where they carry a line's kind;
 * and beside them, the same day, those checked on the rating page, whose
 * line's source says `page`.
 * A rating check is no game: countRow keeps it apart from every count of
 * games, landings and shares. The Import dialog's picture of the rating
 * gauge is a share of its own kind, `gauge`, in What was shared.
 *
 * Since version 2.2.3, at the end of December 2026, under Where people come
 * from, the visits from YouTube (adminYoutube.ts): which of sudokUI's own
 * videos the link stood under, week against week and four weeks against
 * four, from one small query more, and the links to post under each video.
 * Since 2.2.3 (the owner's decision of 28 December 2026), under What they
 * play, closed until a click: games begun by the rating the player has
 * chosen to see, with the personal rating on or off, and new games by how
 * the puzzle was chosen (adminChosen.ts), from a small query of its own.
 */
import {
  DAYS_SHOWN,
  DATASET,
  type AdventCounted,
  type AdventDoorRow,
  type AdventMetrics,
  type AdventPhase,
  type DayRow,
  type Metrics,
  type ShareWays,
  type Totals
} from './adminModel';
import { accessKeys, cameThroughAccess, type AccessEnv, type AccessKeys } from './access';
import type { D1Like } from './daily';
import { ratingBlock, ratingInsights } from './adminRatings';
import { PLAY_KINDS, PLAY_LANGS, SHARE_KINDS, type LandingFrom, type PlayKind, type PlayLang, type ShareKind } from './telemetry';
import advent from '../src/content/advent.json';
import { ADVENT_BASE, ADVENT_DOORS, adventNo, calendarYears, daysBetween, findDoor, type AdventDoor } from '../src/content/advent';
import { doorDate, calendarEnd, seasonYear } from '../src/content/season';
import type { HistogramRow } from '../src/content/dailies';
import { LEVELS } from '../src/engine/ratings';

export { DAYS_SHOWN, DATASET };
export type { AdventMetrics, DayRow, Metrics, Totals };

import {
  moreFor,
  moreBlocks,
  levelsQuery,
  timesQuery,
  timesOf,
  MEDIAN_FROM,
  TIME_COLUMNS,
  countriesQuery,
  versionsQuery,
  hoursQuery,
  landingDaysQuery,
  landingDaysFor,
  landingDaysBlock,
  moreRowsOf,
  HOUR_DAYS,
  LANDING_DAY_COLUMNS,
  type MoreBlocks,
  type MoreMetrics
} from './adminMore';
import { choicesFor, chosenBlock, chosenQuery, CHOSEN_COLUMNS, type Choices } from './adminChosen';
import { STYLE, about, block, columnsOf, contents, cue, keepDates, refBlock, section, tile, tiles, type Block } from './adminHtml';
import { readTime, soFarOf, todayOf, todaySection, type SoFar } from './adminToday';
import { readingOf, towardOf, towardSection, verdictLine } from './adminGoal';
import { renderCheck, runChecks, runDatabaseChecks, type DatabaseCheck, type QueryCheck } from './adminCheck';
import { allTimeBlock, allTimeOf, daysToKeep, gameDaysQuery, loadGameDays, readGameDays, storeGameDays, writeGameDays, type AllTimeState, type GameDay } from './gameDays';
import { pageText, pageTextBlock } from './adminText';
import { shortcuts, preferences, videoSummary } from './adminHighlights';
import { YOUTUBE_COLUMNS, youtubeBlock, youtubeFor, youtubeQuery, type Youtube } from './adminYoutube';
import { weekOverview, platformActivity, levelFocus, practiceActivity, releaseActivity, sourceComparison } from './adminInsights';
import { version as BUILD } from '../package.json';

export const ADMIN_PATH = '/admin';

/** the SQL API of an account */
export const sqlApi = (account: string) => `https://api.cloudflare.com/client/v4/accounts/${account}/analytics_engine/sql`;

/**
 * Every point of the last days, summed per UTC day, event, source (a
 * landing's page is 'p', 'daily' or 'home' there), kind (what a share was,
 * where a landing came from, what kind of game a start or a solve was)
 * and way (a share's sheet or copy, a start's or a solve's language;
 * the video a landing from YouTube named, which only the block on YouTube
 * reads, from a query of its own; empty for the rest, and for an older
 * app's play lines). `_sample_interval` weighs each row by the sampling WAE
 * applies at volume. The flags ride in the doubles (telemetry.ts,
 * pointOf), so a product with the count picks out the events that carry
 * them.
 */
export const adminQuery = (days = DAYS_SHOWN) =>
  [
    "SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, index1 AS event, blob2 AS source, blob5 AS kind, blob6 AS via,",
    'SUM(_sample_interval * double2) AS n,',
    'SUM(_sample_interval * double2 * double3) AS standalone,',
    'SUM(_sample_interval * double2 * double4) AS offline,',
    'SUM(_sample_interval * double2 * double5) AS optin,',
    'SUM(_sample_interval * double2 * double4 * double5) AS optin_offline,',
    'SUM(_sample_interval * double2 * double5 * double6) AS optin_returning',
    `FROM ${DATASET}`,
    `WHERE timestamp > NOW() - INTERVAL '${days + 1}' DAY`,
    'GROUP BY day, event, source, kind, via ORDER BY day FORMAT JSON'
  ].join(' ');

/** one row of the query's answer */
export interface Row {
  day: string;
  event: string;
  source: string;
  /** blob5: what a share was, where a landing came from, a play line's kind of game */
  kind: string;
  /** blob6: a share's way, a play line's language, the video of a landing from YouTube (adminYoutube.ts) */
  via: string;
  n: number;
  standalone: number;
  offline: number;
  optin: number;
  optin_offline: number;
  optin_returning: number;
}

const NUMBERS = ['n', 'standalone', 'offline', 'optin', 'optin_offline', 'optin_returning'] as const;

/** the rows of the API's JSON answer ({ data: [...] }); anything unreadable is left out */
export function rowsOf(answer: unknown): Row[] {
  const data = (answer as { data?: unknown })?.data;
  if (!Array.isArray(data)) return [];
  const rows: Row[] = [];
  for (const x of data) {
    if (!x || typeof x !== 'object') continue;
    const r = x as Record<string, unknown>;
    if (typeof r.day !== 'string' || typeof r.event !== 'string') continue;
    const text = (v: unknown) => (typeof v === 'string' ? v : '');
    const row: Row = { day: r.day.slice(0, 10), event: r.event, source: text(r.source), kind: text(r.kind), via: text(r.via), n: 0, standalone: 0, offline: 0, optin: 0, optin_offline: 0, optin_returning: 0 };
    for (const k of NUMBERS) {
      const v = Number(r[k]);
      row[k] = Number.isFinite(v) ? v : 0;
    }
    rows.push(row);
  }
  return rows;
}

/** a UTC day as a key, 2026-10-13 */
const dayKey = (d: Date) => d.toISOString().slice(0, 10);
const daysBefore = (now: Date, n: number) => dayKey(new Date(now.getTime() - n * 24 * 60 * 60 * 1000));

const emptyDay = (day: string): DayRow => ({
  day,
  starts: 0,
  startsOptin: 0,
  startsReturning: 0,
  completed: 0,
  completedOffline: 0,
  completedOptin: 0,
  completedOptinOffline: 0,
  completedStandalone: 0,
  completedPlay: 0,
  landings: 0,
  landingsDaily: 0,
  landingsHome: 0,
  landingsFrom: {},
  landingsFromHome: {},
  landingsCalendar: 0,
  landingsFromCalendar: {},
  shares: 0,
  sharesSheet: 0,
  sharesSaved: 0,
  sharesBy: {},
  ratingChecks: 0,
  ratingChecksBy: {},
  pageChecks: 0,
  pageChecksBy: {},
  startsBy: {},
  startsByPlatform: {},
  completedBy: {},
  startsByLang: {},
  completedByLang: {}
});

/** every share of one kind, whichever way it went */
const waysOf = (by: ShareWays | undefined) => (by ? by.sheet + by.copy + by.save : 0);
/** the pictures shared, which carry no link: of the board, and of the rating gauge */
const pictures = (by: Record<string, ShareWays>) => waysOf(by.image) + waysOf(by.gauge);

/** adds n to a count kept by name */
const add = (counts: Record<string, number>, key: string, n: number) => {
  counts[key] = (counts[key] ?? 0) + n;
};

/**
 * One row of an answer counted into its day: the one place a start, a
 * solve, a landing, a share and a rating checked are counted, for the page's days (daysOf)
 * and for the days kept in the database (gameDaysOf), so the two never
 * count a game differently
 */
function countRow(d: DayRow, r: Row): void {
  // every start and solve by kind and language; the play counts leave
  // practice out, as they did before it was counted, so a week reads
  // against the weeks before it, and practice has its own column
  if (r.event === 'started') {
    add(d.startsBy, r.kind, r.n);
    add(d.startsByLang, r.via, r.n);
  } else if (r.event === 'completed') {
    add(d.completedBy, r.kind, r.n);
    add(d.completedByLang, r.via, r.n);
  }
  const practice = r.kind === 'practice';
  if (r.event === 'started' && !practice) {
    d.starts += r.n;
    const platform = r.source === 'tab' || r.source === 'pwa' || r.source === 'play' ? r.source : 'unknown';
    add(d.startsByPlatform, platform, r.n);
    d.startsOptin += r.optin;
    d.startsReturning += r.optin_returning;
  } else if (r.event === 'completed' && !practice) {
    d.completed += r.n;
    d.completedOffline += r.offline;
    d.completedOptin += r.optin;
    d.completedOptinOffline += r.optin_offline;
    d.completedStandalone += r.standalone;
    if (r.source === 'play') d.completedPlay += r.n;
  } else if (r.event === 'landing') {
    // a landing on the advent calendar's public page is the Christmas
    // section's (adventOf): the landings here are the home pages' and
    // the share pages', which the per-share ratio reads; the page's are
    // kept apart for the launch log's reading (adminGoal.ts)
    if (r.source === 'calendar') {
      d.landingsCalendar += r.n;
      add(d.landingsFromCalendar, r.kind, r.n);
      return;
    }
    d.landings += r.n;
    if (r.source === 'daily') d.landingsDaily += r.n;
    add(d.landingsFrom, r.kind, r.n);
    if (r.source === 'home') {
      d.landingsHome += r.n;
      add(d.landingsFromHome, r.kind, r.n);
    }
  } else if (r.event === 'shared') {
    d.shares += r.n;
    const by = (d.sharesBy[r.kind] ??= { sheet: 0, copy: 0, save: 0 });
    if (r.via === 'sheet') {
      d.sharesSheet += r.n;
      by.sheet += r.n;
    } else if (r.via === 'save') {
      d.sharesSaved += r.n;
      by.save += r.n;
    } else by.copy += r.n;
  } else if (r.event === 'rated') {
    // a rating checked, by the level shown (its kind, telemetry.ts,
    // pointOf): no game, so in none of the counts above; on the rating
    // page (its source, `page`) or in the Import dialog (any other)
    if (r.source === 'page') {
      d.pageChecks += r.n;
      add(d.pageChecksBy, r.kind, r.n);
    } else {
      d.ratingChecks += r.n;
      add(d.ratingChecksBy, r.kind, r.n);
    }
  }
}

/** the rows summed into the days: today and the DAYS_SHOWN before it, oldest first, empty days included */
export function daysOf(rows: Row[], now: Date): DayRow[] {
  const keys = Array.from({ length: DAYS_SHOWN + 1 }, (_, i) => daysBefore(now, DAYS_SHOWN - i));
  const days = new Map(keys.map((k) => [k, emptyDay(k)]));
  for (const r of rows) {
    // the API writes a day as 2026-10-12 00:00:00
    const d = days.get(r.day.slice(0, 10));
    if (d) countRow(d, r);
  }
  return keys.map((k) => days.get(k)!);
}

/**
 * A day's games as the database keeps them (gameDays.ts), from its row as
 * the page counts it: Starts and Completed exactly as the plan's tiles
 * and the Every day table count them (practice apart; Completed the games
 * sent live), the solves kept offline apart, and practice's own two
 */
export const gameDayOf = (d: DayRow): GameDay => ({
  day: d.day,
  begun: d.starts,
  completed: d.completed - d.completedOffline,
  completedOffline: d.completedOffline,
  practiceBegun: d.startsBy.practice ?? 0,
  practiceCompleted: d.completedBy.practice ?? 0
});

/** every day an answer has rows for, counted as the page counts a day, oldest first */
export function gameDaysOf(rows: Row[]): GameDay[] {
  const days = new Map<string, DayRow>();
  for (const r of rows) {
    const key = r.day.slice(0, 10);
    const d = days.get(key) ?? emptyDay(key);
    days.set(key, d);
    countRow(d, r);
  }
  return [...days.keys()].sort().map((k) => gameDayOf(days.get(k)!));
}

const ratio = (a: number, b: number) => (b > 0 ? a / b : null);

/**
 * The plan's numbers over some days. Completed games split into the ones
 * sent live and the ones an opted-in device kept while offline; the
 * opted-in cohort's offline-to-online ratio, applied to everyone else's
 * live completions, estimates what the rest played offline, and the
 * result is labelled an estimate.
 */
export function totalsOf(days: DayRow[]): Totals {
  const sum = (f: (d: DayRow) => number) => days.reduce((acc, d) => acc + f(d), 0);
  const completed = sum((d) => d.completed);
  const offlineReported = sum((d) => d.completedOffline);
  const online = completed - offlineReported;
  const optinOffline = sum((d) => d.completedOptinOffline);
  const optinOnline = sum((d) => d.completedOptin) - optinOffline;
  const offlineRatio = ratio(optinOffline, optinOnline);
  const offlineEstimate = offlineRatio === null ? null : Math.round((online - optinOnline) * offlineRatio);
  const starts = sum((d) => d.starts);
  const startsOptin = sum((d) => d.startsOptin);
  const startsReturning = sum((d) => d.startsReturning);
  const standalone = sum((d) => d.completedStandalone);
  const play = sum((d) => d.completedPlay);
  const landings = sum((d) => d.landings);
  const landingsHome = sum((d) => d.landingsHome);
  const shares = sum((d) => d.shares);
  const landingsFrom: Record<string, number> = {};
  const landingsFromHome: Record<string, number> = {};
  const startsBy: Record<string, number> = {};
  const completedBy: Record<string, number> = {};
  const startsByLang: Record<string, number> = {};
  const completedByLang: Record<string, number> = {};
  const sharesBy: Record<string, ShareWays> = {};
  const ratingChecksBy: Record<string, number> = {};
  const pageChecksBy: Record<string, number> = {};
  for (const d of days) {
    for (const [level, n] of Object.entries(d.ratingChecksBy)) add(ratingChecksBy, level, n);
    for (const [level, n] of Object.entries(d.pageChecksBy)) add(pageChecksBy, level, n);
    for (const [from, n] of Object.entries(d.landingsFrom)) add(landingsFrom, from, n);
    for (const [from, n] of Object.entries(d.landingsFromHome)) add(landingsFromHome, from, n);
    for (const [kind, n] of Object.entries(d.startsBy)) add(startsBy, kind, n);
    for (const [kind, n] of Object.entries(d.completedBy)) add(completedBy, kind, n);
    for (const [lang, n] of Object.entries(d.startsByLang)) add(startsByLang, lang, n);
    for (const [lang, n] of Object.entries(d.completedByLang)) add(completedByLang, lang, n);
    for (const [what, n] of Object.entries(d.sharesBy)) {
      const by = (sharesBy[what] ??= { sheet: 0, copy: 0, save: 0 });
      by.sheet += n.sheet;
      by.copy += n.copy;
      by.save += n.save;
    }
  }
  return {
    starts,
    completed,
    online,
    offlineReported,
    offlineEstimate,
    total: completed + (offlineEstimate ?? 0),
    completionRate: ratio(completed, starts),
    standalone,
    installedShare: ratio(standalone, completed),
    play,
    playShare: ratio(play, completed),
    optinOnline,
    optinOffline,
    landings,
    landingsDaily: sum((d) => d.landingsDaily),
    landingsHome,
    landingsFrom,
    landingsFromHome,
    shares,
    sharesSheet: sum((d) => d.sharesSheet),
    sharesSaved: sum((d) => d.sharesSaved),
    sharesBy,
    // a picture carries no link to land on: the board's, nor the rating gauge's
    landingsPerShare: ratio(landings - landingsHome, shares - pictures(sharesBy)),
    ratingChecks: sum((d) => d.ratingChecks),
    ratingChecksBy,
    pageChecks: sum((d) => d.pageChecks),
    pageChecksBy,
    startsBy,
    completedBy,
    startsByLang,
    completedByLang,
    startsOptin,
    startsNew: startsOptin - startsReturning,
    startsReturning,
    newShare: ratio(startsOptin - startsReturning, startsOptin)
  };
}

/** everything the page shows, from the rows and the clock */
export function metricsOf(rows: Row[], now: Date): Metrics {
  const days = daysOf(rows, now);
  const today = days[days.length - 1];
  const past = days.slice(0, -1);
  return {
    days,
    today,
    yesterday: totalsOf(past.slice(-1)),
    week: totalsOf(past.slice(-7)),
    month: totalsOf(past),
    generatedAt: now.toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
    readAt: now.toISOString()
  };
}

// ---- the page -------------------------------------------------------------------

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n: number | null) => (n === null ? '—' : Math.round(n).toLocaleString('en-GB'));
const pct = (r: number | null) => (r === null ? '—' : `${Math.round(r * 100)}%`);

/** what each kind of share is, where the app offers it */
const SHARE_LABELS: Record<ShareKind, string> & Record<string, string | undefined> = {
  puzzle: 'Puzzle link (Share)',
  position: 'Position link (Share)',
  challenge: 'Challenge (win screen)',
  daily: 'Daily line (win screen)',
  image: 'Picture of the board (Share, or a hint)',
  door: "Advent door's line (win screen, Share)",
  gauge: 'Picture of the rating gauge (Import)'
};

/** what kind of game, as a column of the page */
const KIND_LABELS: Record<PlayKind, string> = {
  daily: 'Daily',
  new: 'New',
  shared: 'From a share link',
  practice: 'Practice',
  advent: 'Advent calendar'
};

/** the app's language, as a column of the page */
const LANG_LABELS: Record<PlayLang, string> = {
  en: 'English',
  nb: 'Norwegian',
  es: 'Spanish',
  de: 'German',
  fr: 'French'
};

/** each word a landing's referrer becomes (telemetry.ts, landingWord) */
const FROM_LABELS: Record<LandingFrom | '', string> & Record<string, string | undefined> = {
  none: 'No referrer: typed, a bookmark, most apps',
  search: "A search engine (and links Google's own redirect passed on)",
  ai: 'An AI assistant (its address as the referrer, or with none its utm_source tag on the link)',
  reddit: 'Reddit',
  enjoysudoku: 'Enjoy Sudoku forum',
  hackernews: 'Hacker News',
  facebook: 'Facebook',
  discord: 'Discord',
  youtube: "YouTube (sudokUI's own videos included)",
  social: 'Another social site or app (X, Instagram, Threads, LinkedIn, Bluesky and the like)',
  chat: 'A chat app or site (WhatsApp, Messenger, Slack, Teams and the like)',
  mail: 'A mail app or webmail (a newsletter or an e-mail)',
  github: 'GitHub',
  sudoku: 'Another sudoku site (menneske.no among them)',
  directory: 'An app directory (AlternativeTo, SaaSHub, Product Hunt, vetted.host, myslop.shop and the like)',
  fediverse: 'Lemmy or Mastodon',
  press: 'A news site (kode24, Teknisk Ukeblad, Aftenposten)',
  poster: "Paper: a poster's or a flyer's QR code (the poster tag on the link)",
  other: 'Another site or app',
  '': 'Not recorded: counted before the word was kept'
};

/** completed games per day as a line, live and kept offline, the last DAYS_SHOWN full days, with the peak named, drawn and in its label */
export function sparkline(days: DayRow[]): string {
  const w = 600;
  const h = 100;
  const pad = 4;
  // the top 22 units hold the peak's label, clear of the line
  const top = 26;
  const values = days.map((d) => d.completed);
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? (w - 2 * pad) / (values.length - 1) : 0;
  const points = values.map((v, i) => `${(pad + i * step).toFixed(1)},${(h - pad - ((h - top - pad) * v) / max).toFixed(1)}`).join(' ');
  const peak = days[values.indexOf(max)];
  const span = days.length ? `, ${days[0].day} to ${days.at(-1)!.day}` : '';
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="completed games per day, live and kept offline, ${days.length} days${esc(span)}; peak ${num(max)}${peak ? ` on ${esc(peak.day)}` : ''}">
  <line class="grid" x1="${pad}" x2="${w - pad}" y1="${h - pad}" y2="${h - pad}" stroke="#2a2e3f" />
  <polyline class="line" fill="none" stroke="#8ab6f7" stroke-width="2.5" points="${points}" />
  <text class="label" x="${w - pad}" y="15" text-anchor="end" fill="#9aa0b3" font-size="15">peak ${num(max)}${peak ? ` on ${esc(peak.day)}` : ''}</text>
</svg>`;
}

/** a row's cells by kind of game, then by language, then the lines an older app sent, which say neither */
const playCells = (by: Record<string, number>, byLang: Record<string, number>) =>
  [...PLAY_KINDS.map((k) => by[k] ?? 0), ...PLAY_LANGS.map((l) => byLang[l] ?? 0), by[''] ?? 0].map((n) => `<td>${num(n)}</td>`).join('');
const PLAY_HEADS = [...PLAY_KINDS.map((k) => KIND_LABELS[k]), ...PLAY_LANGS.map((l) => LANG_LABELS[l]), 'Not recorded'].map((h) => `<th>${esc(h)}</th>`).join('');

/**
 * The sections made elsewhere that the page puts in their places: "Toward
 * 100 a day" after today (adminGoal.ts), and its verdict in today's lead;
 * today's games begun by this hour (adminToday.ts, from the hours table's rows);
 * the Christmas section after the week while the calendar's season is on
 * (its counts read from 1 November to 31 January), else after what they
 * play; the further tables (adminMore.ts) where their subject is; and the
 * daily's times sent
 */
export interface AdminExtras {
  goal?: string;
  /** the week's verdict toward 100 a day, as a line for the top of the page (adminGoal.ts, verdictLine) */
  verdict?: string;
  soFar?: SoFar | null;
  christmas?: { html: string; inSeason: boolean };
  more?: MoreBlocks;
  breakdowns?: Pick<MoreMetrics, 'levels' | 'newLevels' | 'practice' | 'times' | 'versions'>;
  landingDays?: Block;
  /** the visits from YouTube, by video (adminYoutube.ts) */
  youtube?: Youtube | null;
  dailySent?: Block | null;
  comparison?: Block;
  /** games by the rating shown and by how the puzzle was chosen (adminChosen.ts) */
  chosen?: Choices | null;
  /** the all-time numbers, from the days kept in the database, under Today so far (gameDays.ts, allTimeBlock), as HTML */
  allTime?: string;
}

/** a table with its head and its rows, in its own sideways box, with a cue above it when it is wider than a phone */
const tableOf = (head: string, rows: string, kind = '') => `${cue(columnsOf(head))}    <div class="wide"><table${kind ? ` class="${kind}"` : ''}>
      <thead><tr>${head}</tr></thead>
      <tbody>
${rows}
      </tbody>
    </table></div>`;

/**
 * The general notes on the plan's numbers, once one paragraph at the foot
 * of the page: the ones on what a start, a solve and a share are stay with
 * the week; the ones on where a landing came from go with the landings
 */
const WEEK_NOTES =
  `Starts are games begun, counted at the first move. Before 21 October 2026 every game opened was counted, the app's own first game included, and builds a device has not yet updated still do so for a few days after; their lines carry the bare version 1.0.0, the newer builds' a version, a + and a commit (1.0.0+…, 1.0.1+…). In installed app is the completed games played from the app installed on a home screen or desktop, through the browser's Add to Home Screen or Install; it is not a count of installs. In Play app is the completed games played in sudokUI's app from Google Play (from December 2026), which opens the site, and any sudokui.app link tapped in another app that the phone opens in it, with a marker, from=play, that the page keeps in memory only and puts back when it reloads itself, as for an update's Reload; after a reload the browser makes itself (as when Chrome brings the page back after Android closed the app in the background) its games count as the installed app or a tab until the app is opened again. Play Console has the installs. Offline is the count opted-in devices kept and sent later; New and Returning count opted-in starts only. Devices switched to "Leave this device out of the counts" send no starts or solves; a share or daily link opened in a browser or chat app where the switch is not on, even on the same phone, can still be a landing, since the server cannot see the switch. A share is a link to a puzzle, a position, a challenge, the daily's line or an advent door's line, or a picture of the board, that the share sheet took, that was copied or, a picture, saved, sent live from a device not left out; copying the puzzle as text is not one. A picture of the rating gauge saved from the Import dialog (from December 2026) is a share of its own kind, and, like the board's picture, carries no link to land on. Landings per share is not the reach of one link: a landing may come from a link shared days before, or found somewhere other than the app. The sixth metric of the plan, search clicks, is in Search Console.`;
const LANDING_NOTES = [
  `A home landing is a visit to /, /nb/, /es/, /de/ or /fr/ from outside the site that the browser did not answer from the app it already holds: mostly a first visit. sudokUI's app from Google Play opening the site is none, as a click inside the site is none, and so is a share or daily link tapped in another app on a phone with the Play app, which the phone opens in it: its address carries from=play, and the browser may name the app, android-app://app.sudokui, as the referrer; either is enough. Such a link's word (chat, mail) is lost; the app's browser mostly holds sudokUI already, which counts none either. Landings per share counts the share pages' landings only; a landing on a door's address counts with the share pages. The landings on the advent calendar's public page are in the Christmas section, not here.`,
  `Where a landing came from is the one word the referrer gave; most apps send none (on Android some name themselves), so No referrer is mostly links opened from apps. With no referrer, or one that names only the Android app that opened the link (Google Lens or a phone's camera, scanning a poster), a link an AI assistant tagged (utm_source=chatgpt.com and the like) counts as An AI assistant, and a link with one of our own tags counts by it: utm_source=poster, on the QR code of a poster or a flyer, as Paper, and utm_source set to another channel's word (reddit, enjoysudoku, hackernews, facebook, discord, youtube, social, chat, mail, github, sudoku, directory, fediverse, press) on that word's row, where the place's own address would put it; a tag that names one of sudokUI's own videos (youtube-rating and the like) counts as YouTube; any other value is ignored. docs/link-tags.md has the link to post for each. A site's address as the referrer always decides.`
];
const KIND_NOTES =
  `Kind and language are what a start or a solve says about itself, from the builds of November 2026 on: Daily is the daily puzzle, From a share link a puzzle or position opened from a link someone shared, Practice a practice puzzle, and New any other (a new one by band, an import, a grid typed, pasted or scanned, a Learn page's example); the language is the one the app was set to. Lines from older builds say neither and are Not recorded. Practice puzzles are counted from November 2026, at the player's own first move since they open part-way through, and are left out of Starts, Completed, Offline, In installed app, In Play app, New and Returning and the numbers above, so those read as they did before.`;

const RATING_NOTES =
  "A rating check is a pasted puzzle's level and HoDoKu rating shown before the puzzle is played: in the Import dialog, once the player presses Reveal rating (from the builds of December 2026; the first of them showed it under the box as soon as a puzzle was pasted, and counted it then), or on the rating page, /sudoku-difficulty-rating/ in each language, once the visitor presses Rate this puzzle (from 9 December 2026; before, that button opened the puzzle in the app, which counted nothing). One line once the figure shows, not while it says Rating…, with the level shown, where it ran and the version; the page's line says it came from the page (its source, page), which is how the two columns are told apart; never the puzzle, its score, its crux or the site it came from. In Import, a puzzle pasted without Reveal counts nothing; after Reveal, each puzzle pasted until the dialog closes shows its rating and counts. Each puzzle counts once while the page is open, in Import and on the rating page alike, so an edit of the box that leaves the same puzzle, the same puzzle pasted again or the dialog opened again counts nothing more (an edit that makes another puzzle counts that one), and a reload counts it afresh; a puzzle Load refuses shows no rating and counts nothing, nor does a player who hides the difficulty while playing, who sees none in Import. The public page can show three ratings for one check. The count records the HoDoKu level once. It cannot tell which number the visitor used. The rating page's Reveal the crux counts nothing. Sent live from a device not left out of the counts (the page reads the app's own switch on the same device); offline nothing is sent and nothing kept. A rating check is no start and no game: it is in none of the games' numbers (Starts, Completed, the 100 a day, the days kept), and no landing.";

/** ratings checked: in the Import dialog and on the rating page, each today so far and the last 7 days, by the level shown, then anything else the data holds */
export function ratingChecksBlock(today: DayRow, week: Totals): Block {
  const seen = [today.ratingChecksBy, week.ratingChecksBy, today.pageChecksBy, week.pageChecksBy].flatMap((by) => Object.keys(by));
  const levels = [...LEVELS, ...[...new Set(seen)].filter((k) => !(LEVELS as string[]).includes(k)).sort()];
  const row = (label: string, cells: number[]) => `      <tr><td>${esc(label)}</td>${cells.map((n) => `<td>${num(n)}</td>`).join('')}</tr>`;
  const rows = [
    ...levels.map((l) => row(l || 'Not recorded', [today.ratingChecksBy[l] ?? 0, week.ratingChecksBy[l] ?? 0, today.pageChecksBy[l] ?? 0, week.pageChecksBy[l] ?? 0])),
    row('All', [today.ratingChecks, week.ratingChecks, today.pageChecks, week.pageChecks])
  ].join('\n');
  return {
    title: 'Rating checks',
    body: tableOf('<th>Level shown</th><th>Import, today so far</th><th>Import, last 7 days</th><th>Rating page, today so far</th><th>Rating page, last 7 days</th>', rows, 'labels'),
    note: "A pasted puzzle's rating shown, once per puzzle while the page is open: in Import after Reveal rating, on the rating page after Rate this puzzle. No game, in none of the games' numbers.",
    about: RATING_NOTES,
    aboutTitle: 'How rating checks are counted'
  };
}

/**
 * The page, in the order it is read: today so far; toward 100 a day; the
 * week's numbers, the month's line and what was shared; the Christmas
 * calendar in its season; where people come from; what they play; and
 * the long tables last, each closed until a click. A contents line at the
 * top links to each section.
 */
export function renderAdmin(m: Metrics, extras: AdminExtras = {}): string {
  const w = m.week;
  const d = m.yesterday;
  const games = [
    tile('Completed, last 7 days', num(w.online), 'sent live, online'),
    tile('Completed yesterday', num(d.online), 'sent live, online'),
    tile('Offline, reported', num(w.offlineReported), 'kept by opted-in devices, 7 days'),
    tile('Offline, estimated', num(w.offlineEstimate), w.offlineEstimate === null ? 'needs an opted-in device with online solves' : `others at the cohort's ratio, ${num(w.optinOffline)} to ${num(w.optinOnline)}`),
    tile('Completed, total estimate', num(w.total), 'live + reported + estimated, 7 days'),
    tile('Starts, last 7 days', num(w.starts), 'games begun, counted at the first move; practice apart'),
    tile('Completion rate', pct(w.completionRate), `${num(w.completed)} completed of ${num(w.starts)} begun, 7 days`),
    tile('Solved in installed app', pct(w.installedShare), `${num(w.standalone)} of ${num(w.completed)}, played from a home-screen or desktop icon added through the browser; not a count of installs`),
    tile('Solved in the Play app', pct(w.playShare), `${num(w.play)} of ${num(w.completed)}, played in sudokUI's app from Google Play; not a count of installs`)
  ];
  const reach = [
    tile('Landings yesterday', num(d.landings), `${num(d.landingsHome)} on a home page, ${num(d.landingsDaily)} on a daily's address`),
    tile('Landings, last 7 days', num(w.landings), 'home pages and share pages opened from outside the site, by people'),
    tile(
      'Shares, last 7 days',
      num(w.shares),
      `${num(w.sharesSheet)} through the share sheet, ${num(w.shares - w.sharesSheet - w.sharesSaved)} copied${w.sharesSaved ? `, ${num(w.sharesSaved)} saved as a picture` : ''}`
    ),
    tile(
      'Landings per share',
      w.landingsPerShare === null ? '—' : w.landingsPerShare.toFixed(2),
      `${num(w.landings - w.landingsHome)} share-page landings over ${num(w.shares - pictures(w.sharesBy))} shares of a link, 7 days`
    )
  ];
  const players = [
    tile('First-day starts', pct(w.newShare), `${num(w.startsNew)} of ${num(w.startsOptin)} opted-in starts, 7 days`),
    tile('Later-day starts', pct(w.newShare === null ? null : 1 - w.newShare), `${num(w.startsReturning)} of ${num(w.startsOptin)} opted-in starts on a later day than the device's first`)
  ];
  // the long day tables run newest first, today at the top
  const newest = [...m.days].reverse();
  const rows = newest
    .map(
      (day, i) =>
        `      <tr${i === 0 ? ' class="today"' : ''}><td>${esc(day.day)}</td><td>${num(day.starts)}</td><td>${num(day.completed - day.completedOffline)}</td><td>${num(day.completedOffline)}</td><td>${num(day.completedStandalone)}</td><td>${num(day.completedPlay)}</td><td>${num(day.shares)}</td><td>${num(day.landings)}</td><td>${num(day.landingsHome)}</td><td>${num(day.startsOptin - day.startsReturning)}</td><td>${num(day.startsReturning)}</td></tr>`
    )
    .join('\n');
  // the games begun each day, by kind and by language, practice included
  const playRows = newest
    .map((day, i) => `      <tr${i === 0 ? ' class="today"' : ''}><td>${esc(day.day)}</td>${playCells(day.startsBy, day.startsByLang)}</tr>`)
    .join('\n');
  // what was shared, in the list's order, then anything else the data holds
  const kinds = [...SHARE_KINDS, ...Object.keys(w.sharesBy).filter((k) => !(SHARE_KINDS as readonly string[]).includes(k))];
  const shareRows = kinds
    .map((k) => {
      const by = w.sharesBy[k] ?? { sheet: 0, copy: 0, save: 0 };
      return `      <tr><td>${esc(SHARE_LABELS[k] ?? k)}</td><td>${num(by.sheet)}</td><td>${num(by.copy)}</td><td>${num(by.save)}</td><td>${num(waysOf(by))}</td></tr>`;
    })
    .join('\n');
  // where landings came from, the most first, on a home page and on a
  // share page; a word with none is left out
  const fromRows = Object.entries(w.landingsFrom)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([from, n]) => {
      const home = w.landingsFromHome[from] ?? 0;
      return `      <tr><td>${esc(FROM_LABELS[from] ?? from)}</td><td>${num(home)}</td><td>${num(n - home)}</td><td>${num(n)}</td><td>${pct(w.landings > 0 ? n / w.landings : null)}</td></tr>`;
    })
    .join('\n');
  const month = m.month;
  const more = extras.more;

  const today = section('today', todaySection(todayOf(m.days, m.readAt), { soFar: extras.soFar, verdict: extras.verdict, allTime: extras.allTime }));
  const goal = extras.goal ? section('goal', extras.goal) : '';
  const week = section(
    'week',
    [
      '    <h2>The week in detail</h2>',
      '    <h3>Games</h3>',
      tiles(games),
      platformActivity(m.days),
      '    <h3>Landings and shares</h3>',
      tiles(reach),
      '    <h3>Starts from opted-in devices</h3>',
      '    <p class="meta">A device can start many games. These shares describe starts on its first day and on later days.</p>',
      tiles(players),
      block({
        title: `Completed per day, last ${DAYS_SHOWN} days`,
        body: `    ${sparkline(m.days.slice(0, -1))}
    <p class="meta">${DAYS_SHOWN} days: ${num(month.starts)} starts, ${num(month.completed)} completed (${num(month.offlineReported)} reported offline, ${num(month.offlineEstimate)} estimated), ${num(month.shares)} shares, ${num(month.landings)} landings, completion ${pct(month.completionRate)}, solved in the installed app ${pct(month.installedShare)} and in the Play app ${pct(month.playShare)}.</p>`
      }),
      block({
        title: 'What was shared, last 7 days',
        body: tableOf('<th>Shared</th><th>Share sheet</th><th>Copied</th><th>Saved</th><th>All</th>', shareRows, 'labels')
      }),
      about(WEEK_NOTES, 'How these numbers are counted')
    ].join('\n')
  );
  const christmas = extras.christmas ? section('christmas', extras.christmas.html) : '';
  const christmasFirst = !!extras.christmas?.inSeason;
  const lastDay = m.days[m.days.length - 2].day;
  const youtube = extras.youtube === undefined ? undefined : youtubeBlock(extras.youtube);
  const sources = section(
    'sources',
    [
      '    <h2>Where people come from</h2>',
      sourceComparison(m.days),
      refBlock({
        title: 'Where landings came from, last 7 days',
        body: tableOf(
          '<th>From</th><th>Home page</th><th>Share pages</th><th>Landings</th><th>Of all</th>',
          fromRows || '      <tr><td>No landings</td><td>0</td><td>0</td><td>0</td><td>—</td></tr>',
          'labels'
        ),
        note: "Home pages and share pages opened from outside the site, by the word the referrer gave; the calendar's page is in the Christmas section.",
        about: LANDING_NOTES,
        aboutTitle: 'How landings are counted'
      }, 'Home and share pages by source, including the share of total landings.'),
      youtube ? `<div id="youtube">${block({
        ...youtube,
        body: (extras.youtube ? videoSummary(extras.youtube, lastDay) : '') + youtube.body
      })}</div>` : '',
      more ? block(more.countries) : ''
    ]
      .filter(Boolean)
      .join('\n')
  );
  const play = section(
    'play',
    [
      '    <h2>What they play</h2>',
      extras.chosen ? preferences(extras.chosen, m.today.day, !!extras.comparison) : '',
      extras.chosen === undefined ? '' : extras.chosen === null
        ? `<div id="preferences"><div id="picks">${block(chosenBlock(null, new Date(m.readAt)))}</div></div>`
        : refBlock(chosenBlock(extras.chosen, new Date(m.readAt)), 'Full counts for both weeks and 28 days, including finishes with and without help.'),
      extras.breakdowns ? levelFocus(extras.breakdowns) : '',
      practiceActivity(m.days),
      more ? refBlock(more.practice, 'First moves, full grids solved and help used by board difficulty.') : '',
      block({
        title: 'Games by kind and language, last 7 days',
        body: tableOf(`<th>Games</th>${PLAY_HEADS}`, `      <tr><td>Begun</td>${playCells(w.startsBy, w.startsByLang)}</tr>\n      <tr><td>Completed</td>${playCells(w.completedBy, w.completedByLang)}</tr>`),
        note: 'Practice is included here and excluded from the overview. Each start and finish counts separately.',
        about: KIND_NOTES,
        aboutTitle: 'What a kind and a language are'
      }),
      block(ratingChecksBlock(m.today, w)),
      extras.comparison ? `<div id="rating-evidence">${block(extras.comparison)}</div>` : '' ,
      ...(more ? [block(more.help), block(more.levels), block(more.times)] : [])
    ]
      .filter(Boolean)
      .join('\n')
  );
  const reference = section(
    'tables',
    [
      '    <h2>All the tables</h2>',
      extras.breakdowns ? releaseActivity(extras.breakdowns.versions, BUILD) : '',
      '    <p class="meta">The long tables, for looking things up: each is closed until you click it.</p>',
      refBlock(
        { title: `Every day, last ${DAYS_SHOWN} days`, body: tableOf('<th>Day</th><th>Starts</th><th>Completed</th><th>Offline</th><th>In installed app</th><th>In Play app</th><th>Shares</th><th>Landings</th><th>On a home page</th><th>New</th><th>Returning</th>', rows) },
        "A row a day, newest first. Today's row is the day so far. Starts, completed (sent live), offline, in the installed app, in the Play app, shares, landings, new and returning players."
      ),
      refBlock(
        { title: 'Games begun per day, by kind and language', body: tableOf(`<th>Day</th>${PLAY_HEADS}`, playRows) },
        "A row a day, newest first. Today's row is the day so far. Each kind of game, practice included, and each language."
      ),
      extras.landingDays ? refBlock(extras.landingDays, 'A row a day, today first: a column per word, then where they landed; the week and the 28 days summed.') : '',
      // each box's line says what is inside, once: the block itself has no line of its own to say it again when open
      extras.dailySent ? refBlock(extras.dailySent, "Each day's daily solves beside the times sent for it, and the share sent, newest first.") : '',
      more ? refBlock(more.versions, 'Starts and solves by the build that sent them: how fast an update reaches the devices that play.') : '',
      more ? refBlock(more.hours, 'Games begun by hour of the day and by weekday, both in UTC: Oslo is one hour ahead in winter and two in summer.') : ''
    ]
      .filter(Boolean)
      .join('\n')
  );
  const order: [string, string, string][] = [
    ['overview', 'Overview', weekOverview(m.days, shortcuts(extras.chosen, extras.youtube, lastDay))],
    ['today', 'Today', today],
    ['goal', 'Goal', goal],
    ['week', 'Week', week],
    ...(christmasFirst ? ([['christmas', 'Christmas', christmas]] as [string, string, string][]) : []),
    ['sources', 'Reach', sources],
    ['play', 'Play', play],
    ...(christmasFirst ? [] : ([['christmas', 'Christmas', christmas]] as [string, string, string][])),
    ['tables', 'Tables', reference]
  ];
  const shown = order.filter(([, , html]) => html);
  const body = `  <header>
    <h1><svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
      <path d="M60 16H36C9 16 9 58 36 58H39L55 42H36C29 42 29 32 36 32H60Z"/>
      <path transform="rotate(180 50 50)" d="M60 16H36C9 16 9 58 36 58H39L55 42H36C29 42 29 32 36 32H60Z"/>
      <rect x="68" y="16" width="16" height="16" rx="4"/><rect x="16" y="68" width="16" height="16" rx="4"/>
    </svg>sudokUI <span>Insights</span></h1>
    <details class="tools">
      <summary class="no-text">Report tools</summary>
${PAGE_TEXT}
      <p class="meta">Workers Analytics Engine, ${esc(DATASET)}, UTC days. <span class="no-text">Generated ${esc(m.generatedAt)}. </span>Nothing here names a player.<span class="no-text"> <a href="/admin?check">Check every query against the real data</a>.</span></p>
    </details>
  </header>
${contents(shown.map(([id, label]) => [id, label]))}
  <main>
${shown.map(([, , html]) => html).join('\n')}
  </main>`;
  // the whole page as text, read from the page itself once it is built, every section and every closed table (adminText.ts)
  const text = pageText(body, { generatedAt: m.generatedAt, oslo: readTime(m.readAt).oslo, build: BUILD });
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>sudokUI admin</title>
    <style>${STYLE}</style>
  </head>
  <body>
${body.replace(PAGE_TEXT, () => pageTextBlock(text))}
  </body>
</html>
`;
}

/** where the whole page as text goes, at the top: a comment, which the text itself does not read */
const PAGE_TEXT = '    <!-- the whole page as text -->\n';

const page = (html: string, status = 200) =>
  new Response(html, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' }
  });

export interface AdminEnv extends AccessEnv {
  ADMIN_ACCOUNT_ID?: string;
  ADMIN_TOKEN?: string;
  /** the daily's times (worker/daily.ts), for how many daily solves sent theirs */
  DB?: D1Like;
}

/** a day's daily times as they reached the database: its UTC midnight in seconds, the times, the unassisted ones */
export interface SentDay {
  day: number;
  n: number;
  unassisted: number;
}

/**
 * The daily times sent per UTC day, today and the DAYS_SHOWN before it, the
 * days the solves beside them are read for (metricsOf); undefined
 * with no database, null when it fails. The dailies' only: the doors of the
 * advent calendar keep their times on the same table under numbers from
 * ADVENT_BASE up (worker/daily.ts), and the Christmas section counts those
 * (adventTimes), so a door's time never reads as a daily's here
 */
export async function dailySent(db: D1Like | undefined, now: Date): Promise<SentDay[] | null | undefined> {
  if (!db) return undefined;
  const since = Math.floor(now.getTime() / 86400000) * 86400 - DAYS_SHOWN * 86400;
  try {
    const out = await db
      .prepare(
        'SELECT created_at AS day, COUNT(*) AS n, SUM(unassisted) AS unassisted FROM daily_result WHERE created_at >= ?1 AND puzzle_no < ?2 GROUP BY created_at ORDER BY created_at'
      )
      .bind(since, ADVENT_BASE)
      .all<SentDay>();
    return out.results ?? [];
  } catch {
    return null;
  }
}

/**
 * Daily solves against daily times sent, day by day: did the player who
 * solved the daily send the time (the win screen's button, or the switch
 * that sends it by itself)? The solves are the play lines of kind daily,
 * which an older app, an offline solve or a device left out of the counts
 * never sends, so the share is a guide, not a census
 */
export function dailySentBlock(rows: Row[], sent: SentDay[] | null | undefined): Block | null {
  if (sent === undefined) return null;
  const title = 'Daily times sent';
  if (!sent) return { title, body: '    <p class="note">The database could not be read.</p>', failed: true };
  const solves = new Map<string, number>();
  for (const r of rows) if (r.event === 'completed' && r.kind === 'daily') solves.set(r.day, (solves.get(r.day) ?? 0) + r.n);
  const times = new Map(sent.map((s) => [new Date(s.day * 1000).toISOString().slice(0, 10), s]));
  const days = [...new Set([...solves.keys(), ...times.keys()])].sort().reverse();
  const cell = (v: string | number) => `<td>${typeof v === 'number' ? num(v) : esc(v)}</td>`;
  const body = days
    .map((day) => {
      const n = solves.get(day) ?? 0;
      const t = times.get(day);
      const share = n ? `${Math.round(((t?.n ?? 0) / n) * 100)}%` : '';
      return `      <tr>${cell(day)}${cell(n)}${cell(Number(t?.n ?? 0))}${cell(Number(t?.unassisted ?? 0))}${cell(share)}</tr>`;
    })
    .join('\n');
  return {
    title,
    body: `${cue(5, true)}    <div class="wide"><table><thead><tr><th>Day (UTC)</th><th>Daily solves</th><th>Times sent</th><th>Of them unassisted</th><th>Sent</th></tr></thead><tbody>
${body || '      <tr><td colspan="5">None yet</td></tr>'}
    </tbody></table></div>`,
    about:
      'Daily solves the play lines counted, against the times that reached the database (by the button, or by the switch that sends them). A guide, not a census: an older app, an offline solve or a device left out of the counts sends no play line.',
    aboutTitle: 'How daily times are counted'
  };
}

/** the daily's times sent as a block in the open: its heading, its table and its note; '' with no database */
export function dailySentTable(rows: Row[], sent: SentDay[] | null | undefined): string {
  const b = dailySentBlock(rows, sent);
  return b ? block(b) : '';
}

// ---- Christmas: the advent calendar (docs/advent-calendar.md) ---------------------

/** a UTC day as a key, 2026-12-05 */
const utcDay = (now: Date) => now.toISOString().slice(0, 10);

/**
 * The calendar the section shows on a day: the one in season (its
 * November and December, and the January after, while its door games are
 * still being finished); outside that, the next published one (October
 * shows the coming December's), else the last one published
 */
export function adventYearOn(now: Date, years: number[] = calendarYears(advent as AdventDoor[])): number {
  const y = now.getUTCFullYear();
  // the season's own (src/content/season.ts), and the January after it
  const season = seasonYear(utcDay(now)) ?? (now.getUTCMonth() === 0 ? y - 1 : null);
  if (season !== null && years.includes(season)) return season;
  return years.find((year) => year >= (season ?? y)) ?? years.at(-1) ?? season ?? y;
}

/** where the calendar stands on the dashboard's UTC day */
export function adventPhase(year: number, now: Date): AdventPhase {
  const today = utcDay(now);
  return today < doorDate(year, 1) ? 'before' : today <= calendarEnd(year) ? 'open' : 'over';
}

/**
 * The UTC days the doors' counts are read for: from 30 November, when a
 * player a day ahead of UTC opens door 1 (the Worker's EARLY_DAYS), to 31
 * January, a month for the door games under way on 1 January
 */
export const adventCountFrom = (year: number) => `${year}-11-30`;
export const adventCountTo = (year: number) => `${year + 1}-01-31`;
/**
 * The first UTC day the landings are read for, on the calendar's page and
 * on a door's address: 1 November, when the season starts
 * (src/content/season.ts), so a post that announces the calendar before
 * 1 December shows by its word. The page's landings are counted since
 * 25 November 2026.
 */
export const adventLandingsFrom = (year: number) => `${year}-11-01`;

/**
 * The doors' play lines, the shares of a door game, and the landings on
 * the doors' addresses and on the calendar's public page, summed per UTC
 * day, event, slot (blob2: a landing's page, `advent` for a door's
 * address, `calendar` for the public page; a play line's or a share's
 * source, which is not read), kind (a play line's kind, a share's what, a
 * landing's referrer word: blob5) and door (the seventh blob of a door's
 * play line, share or landing, telemetry.ts pointOf and countLanding),
 * from the window's first day (1 November, adventLandingsFrom) to now;
 * null outside the window, when nothing is read. Bounded: at most 92
 * days, and the rows of the calendar's lines only: a day's are at most
 * two events, three sources and the share kinds by 24 doors, and two slots
 * of the landing words by 24 doors. Before 30 November only the landings
 * are kept (adventOf).
 */
export function adventQuery(now: Date, year: number): string | null {
  const today = utcDay(now);
  if (today < adventLandingsFrom(year) || today > adventCountTo(year)) return null;
  // whole days back past the window's first midnight; the days before it are left out by adventOf
  return adventSql(daysBetween(adventLandingsFrom(year), today) + 1);
}

/** the calendar query over the last `days` days: adventQuery's, and the query check's (/admin?check) before the window opens */
export function adventSql(days: number): string {
  return [
    "SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, index1 AS event, blob2 AS slot, blob5 AS kind, blob7 AS door,",
    'SUM(_sample_interval * double2) AS n',
    `FROM ${DATASET}`,
    `WHERE timestamp > NOW() - INTERVAL '${days}' DAY`,
    "AND ((index1 = 'landing' AND (blob2 = 'advent' OR blob2 = 'calendar')) OR ((index1 = 'started' OR index1 = 'completed') AND blob5 = 'advent') OR (index1 = 'shared' AND blob7 != ''))",
    'GROUP BY day, event, slot, kind, door ORDER BY day FORMAT JSON'
  ].join(' ');
}

/** one row of the calendar query's answer */
export interface AdventRow {
  day: string;
  event: string;
  /** a landing's page: `advent` for a door's address, `calendar` for the public page; a play line's source (pwa, tab, play), which is not read */
  slot?: string;
  /** a play line's kind (advent), a landing's referrer word */
  kind: string;
  /** a door's play line, share or landing: its door, '1' to '24'; '' for the calendar page's landing, and for a door's landing or share from before they said */
  door: string;
  n: number;
}

/** the rows of the calendar query's JSON answer; anything unreadable is left out */
export function adventRowsOf(answer: unknown): AdventRow[] {
  const data = (answer as { data?: unknown })?.data;
  if (!Array.isArray(data)) return [];
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  return data.flatMap((x): AdventRow[] => {
    if (!x || typeof x !== 'object') return [];
    const r = x as Record<string, unknown>;
    if (typeof r.day !== 'string' || typeof r.event !== 'string') return [];
    const n = Number(r.n);
    return [{ day: r.day.slice(0, 10), event: r.event, slot: text(r.slot), kind: text(r.kind), door: text(r.door), n: Number.isFinite(n) ? n : 0 }];
  });
}

/** a door's times as the database holds them: how many unassisted, and their median in seconds, null below MEDIAN_FROM (adminMore.ts) */
export interface DoorTimes {
  count: number;
  median: number | null;
}

/**
 * Each door's unassisted times that reached the database, and their
 * median, from the server histogram (daily_hist, keyed by
 * the door's number, adventNo): one read on the primary key's range of
 * the year's 24 numbers, at most 481 rows a door. The median by the raw
 * histogram rule, the one the whole page keeps (adminMore.ts,
 * medianSeconds), and only from MEDIAN_FROM times: below, the count
 * alone, so a door few have solved shows no one player's time.
 * Undefined with no database, null when it fails.
 */
export async function adventTimes(db: D1Like | undefined, year: number): Promise<Map<number, DoorTimes> | null | undefined> {
  if (!db) return undefined;
  try {
    const out = await db
      .prepare('SELECT puzzle_no, bucket, n, n_unassisted FROM daily_hist WHERE puzzle_no BETWEEN ?1 AND ?2')
      .bind(adventNo(year, 1), adventNo(year, ADVENT_DOORS))
      .all<HistogramRow & { puzzle_no: number }>();
    // each door's unassisted times per 15-second step
    const byDoor = new Map<number, Map<number, number>>();
    for (const r of out.results ?? []) {
      const door = Number(r.puzzle_no) - adventNo(year, 0);
      if (door < 1 || door > ADVENT_DOORS) continue;
      const steps = byDoor.get(door) ?? new Map<number, number>();
      const bucket = Number(r.bucket);
      const n = Number(r.n_unassisted);
      if (Number.isFinite(bucket) && n > 0) steps.set(bucket, (steps.get(bucket) ?? 0) + n);
      byDoor.set(door, steps);
    }
    const times = new Map<number, DoorTimes>();
    for (const [door, steps] of byDoor) {
      const t = timesOf(steps);
      times.set(door, { count: t.n, median: t.median });
    }
    return times;
  } catch {
    return null;
  }
}

/** the section's numbers, from the calendar query's rows (null when it was not read) and the database's times */
export function adventOf(
  year: number,
  now: Date,
  rows: AdventRow[] | null,
  counted: AdventCounted,
  times: Map<number, DoorTimes> | null | undefined,
  published: AdventDoor[] = advent as AdventDoor[]
): AdventMetrics {
  const from = adventCountFrom(year);
  const pageFrom = adventLandingsFrom(year);
  const to = adventCountTo(year);
  const started = new Map<number, number>();
  const completed = new Map<number, number>();
  const landed = new Map<number, number>();
  const shared = new Map<number, number>();
  const lines = new Map<number, number>();
  /** a row's door, or 0 when it names none on the calendar */
  const doorOf = (r: AdventRow) => {
    const n = Number(r.door);
    return r.door !== '' && Number.isInteger(n) && n >= 1 && n <= ADVENT_DOORS ? n : 0;
  };
  const landingsFrom: Record<string, number> = {};
  const calendarFrom: Record<string, number> = {};
  let landings = 0;
  let calendarLandings = 0;
  for (const r of rows ?? []) {
    // the landings from 1 November, the doors' games and shares from 30 November
    if (r.day < (r.event === 'landing' ? pageFrom : from) || r.day > to) continue;
    if (r.event === 'landing' && r.slot === 'calendar') {
      calendarLandings += r.n;
      add(calendarFrom, r.kind, r.n);
      continue;
    }
    if (r.event === 'landing') {
      landings += r.n;
      add(landingsFrom, r.kind, r.n);
      const door = doorOf(r);
      if (door) landed.set(door, (landed.get(door) ?? 0) + r.n);
      continue;
    }
    if (r.event === 'shared') {
      const door = doorOf(r);
      if (!door) continue;
      shared.set(door, (shared.get(door) ?? 0) + r.n);
      if (r.kind === 'door') lines.set(door, (lines.get(door) ?? 0) + r.n);
      continue;
    }
    const door = doorOf(r);
    if (r.kind !== 'advent' || !door) continue;
    if (r.event === 'started') started.set(door, (started.get(door) ?? 0) + r.n);
    else if (r.event === 'completed') completed.set(door, (completed.get(door) ?? 0) + r.n);
  }
  const doors: AdventDoorRow[] = Array.from({ length: ADVENT_DOORS }, (_, i) => {
    const door = i + 1;
    const found = findDoor(published, year, door);
    const s = started.get(door) ?? 0;
    const c = completed.get(door) ?? 0;
    const t = times ? (times.get(door) ?? { count: 0, median: null }) : null;
    return {
      door,
      date: doorDate(year, door),
      level: found?.level ?? '',
      score: found?.score ?? 0,
      started: s,
      completed: c,
      completionRate: ratio(c, s),
      times: t ? t.count : null,
      // a median below MEDIAN_FROM times is held back however it came
      median: t && t.count >= MEDIAN_FROM ? t.median : null,
      landings: landed.get(door) ?? 0,
      shares: shared.get(door) ?? 0,
      sharesLine: lines.get(door) ?? 0
    };
  });
  const sum = (f: (d: AdventDoorRow) => number) => doors.reduce((acc, d) => acc + f(d), 0);
  return {
    year,
    phase: adventPhase(year, now),
    day: utcDay(now),
    counted,
    ...(times === undefined ? {} : { database: times !== null }),
    doors,
    started: sum((d) => d.started),
    completed: sum((d) => d.completed),
    completionRate: ratio(sum((d) => d.completed), sum((d) => d.started)),
    times: times ? sum((d) => d.times ?? 0) : null,
    shares: sum((d) => d.shares),
    sharesLine: sum((d) => d.sharesLine),
    landings,
    landingsFrom,
    calendarLandings,
    calendarFrom
  };
}

/** a sum over the doors */
const sumOf = (doors: AdventDoorRow[], f: (d: AdventDoorRow) => number) => doors.reduce((acc, d) => acc + f(d), 0);

/** a time in seconds as the win screen writes it: 4:12, 1:02:03 */
const clock = (seconds: number | null) => {
  if (seconds === null) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(Math.floor(seconds % 60)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};

/** a door's day, 5 Dec */
const shortDay = (date: string) => `${Number(date.slice(8, 10))} Dec`;

/** the Christmas section: where the calendar stands, its numbers, every door, and where the door landings came from */
export function adventSection(m: AdventMetrics): string {
  const stand =
    m.phase === 'before'
      ? `The ${m.year} calendar opens on 1 December, by each player's own date: until then the doors' games show zeros, and the landings below are the posts that announce it.`
      : m.phase === 'open'
        ? `The ${m.year} calendar is open: door n opens on n December by each player's own date, and every open door stays open until 31 December.`
        : `The ${m.year} calendar closed on 31 December. A door game under way then can still be finished, and its completed line counts here until 31 January; no time is taken after 31 December.`;
  const counts =
    m.counted === 'read'
      ? `The landings are counted from ${adventLandingsFrom(m.year)}, the doors' games and shares from ${adventCountFrom(m.year)}, when a player a day ahead of UTC opens door 1, to ${adventCountTo(m.year)}, UTC days, so far.`
      : m.counted === 'soon'
        ? `The landings are read from ${adventLandingsFrom(m.year)} (UTC), the doors' games and shares from ${adventCountFrom(m.year)}, when a player a day ahead of UTC opens door 1.`
        : m.counted === 'past'
          ? `The counts were read from ${adventLandingsFrom(m.year)} to ${adventCountTo(m.year)} and are not read now: Analytics Engine keeps them three months. The times stay in the database.`
          : 'The analytics API could not be read for the calendar: the counts show as zeros.';
  const database = m.database === undefined ? ' No database is bound: no times.' : m.database ? '' : ' The database could not be read: no times.';
  const number = (label: string, value: string, note = '') =>
    `      <div><dt>${esc(label)}</dt><dd>${value}</dd>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
  const numbers = [
    number('Door games begun', num(m.started), 'every door, counted at the first move'),
    number('Door games completed', num(m.completed)),
    number('Completion rate', pct(m.completionRate), `${num(m.completed)} completed of ${num(m.started)} begun`),
    number('Unassisted times sent', num(m.times), 'that reached the database, every door'),
    number("Landings on a door's address", num(m.landings), 'opened from outside the site, by people'),
    number('Shares of a door game', num(m.shares), `${num(m.sharesLine)} of them a door's line; from the app of 25 November 2026 on`),
    number("Landings on the calendar's page", num(m.calendarLandings), '/advent/, /nb/julekalender/, /es/calendario-de-adviento/, /de/adventskalender/, /fr/calendrier-de-l-avent/, from outside the site')
  ].join('\n');
  const doorRow = (d: AdventDoorRow) =>
    `      <tr><td>${d.door}</td><td>${esc(shortDay(d.date))}</td><td>${d.level ? `${esc(d.level)} ${d.score}` : '—'}</td><td>${num(d.started)}</td><td>${num(d.completed)}</td><td>${pct(d.completionRate)}</td><td>${num(d.times)}</td><td>${clock(d.median)}</td><td>${num(d.landings)}</td><td>${num(d.shares)}</td></tr>`;
  // the doors open so far stay in view, with the All row; the doors still
  // to come, all zeros, fold away under a line that says which they are.
  // A door is open once its day has come (UTC), or once it has a number:
  // a player a day ahead of UTC opens it the day before
  const opened = (d: AdventDoorRow) =>
    m.phase === 'over' || (m.day !== undefined && d.date <= m.day) || d.started + d.completed + (d.times ?? 0) + d.landings + d.shares > 0;
  const open = m.doors.filter(opened);
  const toCome = m.doors.filter((d) => !opened(d));
  const doorHead = '<th>Door</th><th>Day</th><th>Rating</th><th>Begun</th><th>Completed</th><th>Completion</th><th>Times sent</th><th>Median time</th><th>Landings</th><th>Shares</th>';
  const doorTable = (rows: string) => `${cue(columnsOf(doorHead))}    <div class="wide"><table>
      <thead><tr>${doorHead}</tr></thead>
      <tbody>
${rows}
      </tbody>
    </table></div>`;
  const doorsNamed = (doors: AdventDoorRow[]) => {
    const first = doors[0].door;
    const last = doors.at(-1)!.door;
    return doors.length === 1 ? `Door ${first}` : last - first + 1 === doors.length ? `Doors ${first}–${last}` : `${doors.length} doors`;
  };
  const allRow = `      <tr><td>All</td><td></td><td></td><td>${num(m.started)}</td><td>${num(m.completed)}</td><td>${pct(m.completionRate)}</td><td>${num(m.times)}</td><td></td><td>${num(sumOf(m.doors, (d) => d.landings))}</td><td>${num(m.shares)}</td></tr>`;
  // where the calendar's landings came from, the most first: on its page
  // and on a door's address, side by side
  const all = m.landings + m.calendarLandings;
  const words = new Set([...Object.keys(m.landingsFrom), ...Object.keys(m.calendarFrom)]);
  const fromRows = [...words]
    .map((from): [string, number, number] => [from, m.calendarFrom[from] ?? 0, m.landingsFrom[from] ?? 0])
    .filter(([, page, doors]) => page + doors > 0)
    .sort((a, b) => b[1] + b[2] - (a[1] + a[2]) || a[0].localeCompare(b[0]))
    .map(
      ([from, page, doors]) =>
        `      <tr><td>${esc(FROM_LABELS[from] ?? from)}</td><td>${num(page)}</td><td>${num(doors)}</td><td>${num(page + doors)}</td><td>${pct(all > 0 ? (page + doors) / all : null)}</td></tr>`
    )
    .join('\n');
  // where the calendar stands stays in view, and so does a count or a read
  // that failed; how the counts are read folds away with the long note,
  // all but the days they are read over, in short
  const inView = m.counted === 'failed' || m.counted === 'past';
  const period = m.counted === 'read' ? `Counted from ${adventLandingsFrom(m.year)} (landings) and ${adventCountFrom(m.year)} (door games and shares), UTC days, so far.` : '';
  return [
    `    <h2>Christmas: the advent calendar ${m.year}</h2>`,
    `    <p class="meta">${keepDates(`${esc(stand)}${inView ? ` ${esc(counts)}` : ''}${esc(database)}`)}</p>`,
    ...(period ? [`    <p class="meta">${keepDates(esc(period))}</p>`] : []),
    `    <dl class="tiles">\n${numbers}\n    </dl>`,
    block({
      title: 'Every door',
      body: [
        doorTable([...open.map(doorRow), allRow].join('\n')),
        toCome.length
          ? `    <details class="rest"><summary>${doorsNamed(toCome)}, not open yet: ${toCome.length === 1 ? 'its day and rating' : 'their days and ratings'}</summary>\n${doorTable(toCome.map(doorRow).join('\n'))}\n    </details>`
          : ''
      ]
        .filter(Boolean)
        .join('\n')
    }),
    block({
      title: "Where the calendar's landings came from",
      body: `${cue(5)}    <div class="wide"><table class="labels">
      <thead><tr><th>From</th><th>Calendar page</th><th>A door's address</th><th>All</th><th>Of all</th></tr></thead>
      <tbody>
${fromRows || '      <tr><td>No landings</td><td>0</td><td>0</td><td>0</td><td>—</td></tr>'}
      </tbody>
    </table></div>`
    }),
    about([...(inView ? [] : [esc(counts)]), `Begun and Completed are the door games' play lines (kind Advent calendar), each with its door, over the calendar's days; a door begun on one day and solved on another counts on each. Times sent are the unassisted times the win screen sent for each door, on its day and up to a week late, until 31 December. The raw median uses the midpoint of the middle 15-second bucket. It appears from 10 times. Below that, Times sent shows the count and the median column shows a dash. Players see a rounded typical time instead. A landing on a door's address is a person opening /advent/${m.year}/&lt;door&gt; (or under /nb/, /es/, /de/, /fr/) from outside the site; the door row's Landings are those that say their door (from 25 November 2026), so the number above, every door's landing, may hold more. Shares are a door game's shares that say their door, from the app of 25 November 2026 on: its line from the win screen or the Share dialog, and a puzzle link, a position link or a picture of it; an older app's door line counts as a challenge, with no door, and is in no row. A landing on the calendar's page is a person opening /advent/, /nb/julekalender/, /es/calendario-de-adviento/, /de/adventskalender/ or /fr/calendrier-de-l-avent/ from outside the site, counted as the home pages are (since 25 November 2026), and read from 1 November, before the doors open; the app never answers that page, so a returning player's visit from a post counts too, which a home page's does not. These landings are counted here only, not among the landings at the top of the page; the launch log's reading at the top names them apart, as the calendar page's. The QR code of the calendar's posters and flyers (promo/print/) opens the calendar's page with the poster tag, so their landings show here as Paper. Nothing counts the Christmas look: no line says which theme a player uses.`], 'How the calendar is counted')
  ].join('\n');
}

/**
 * The section for a request: the calendar in season, its counts read
 * through the SQL API while its window is open (a second query, which
 * failing leaves the rest of the page as it is), and its times from the
 * database
 */
export async function adventFor(env: AdminEnv, now: Date, doFetch: typeof fetch): Promise<AdventMetrics> {
  const year = adventYearOn(now);
  const sql = adventQuery(now, year);
  let rows: AdventRow[] | null = null;
  let counted: AdventCounted = utcDay(now) < adventLandingsFrom(year) ? 'soon' : 'past';
  if (sql) {
    try {
      const res = await doFetch(sqlApi(env.ADMIN_ACCOUNT_ID!), {
        method: 'POST',
        headers: { authorization: `Bearer ${env.ADMIN_TOKEN}`, 'content-type': 'text/plain; charset=utf-8' },
        body: sql
      });
      if (!res.ok) throw new Error(String(res.status));
      rows = adventRowsOf(JSON.parse(await res.text()));
      counted = 'read';
    } catch {
      counted = 'failed';
    }
  }
  return adventOf(year, now, rows, counted, await adventTimes(env.DB, year));
}

/** the Access keys, fetched once per isolate and kept an hour (access.ts) */
const ISOLATE_KEYS = accessKeys();

export interface AdminOptions {
  /** how the API is reached, for tests */
  fetch?: typeof fetch;
  now?: () => Date;
  /** the Access keys, for tests; the isolate's cache otherwise */
  accessKeys?: AccessKeys;
}

/**
 * Answers /admin, or returns null: for any other address, when a secret
 * is not set, or when the request carries no valid Access token for the
 * application; the caller then answers as for an unknown path (a 404).
 * An API that fails answers 502 with what it said, never the secrets.
 */
export async function handleAdmin(request: Request, env: AdminEnv, options: AdminOptions = {}): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== ADMIN_PATH && url.pathname !== ADMIN_PATH + '/') return null;
  if (!env.ADMIN_ACCOUNT_ID || !env.ADMIN_TOKEN) return null;
  const now = options.now ? options.now() : new Date();
  if (!(await cameThroughAccess(request, env, options.accessKeys ?? ISOLATE_KEYS, now))) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
  const doFetch = options.fetch ?? fetch;
  if (url.searchParams.has('check')) return handleCheck(request, env, now, doFetch);
  let answer: unknown;
  try {
    const res = await doFetch(sqlApi(env.ADMIN_ACCOUNT_ID), {
      method: 'POST',
      headers: { authorization: `Bearer ${env.ADMIN_TOKEN}`, 'content-type': 'text/plain; charset=utf-8' },
      body: adminQuery()
    });
    const text = await res.text();
    if (!res.ok) return page(`<!doctype html><title>sudokUI admin</title><p>The analytics API answered ${res.status}.</p><pre>${esc(text.slice(0, 1000))}</pre>`, 502);
    answer = JSON.parse(text);
  } catch (err) {
    return page(`<!doctype html><title>sudokUI admin</title><p>The analytics API could not be read: ${esc(String(err).slice(0, 300))}</p>`, 502);
  }
  const rows = rowsOf(answer);
  const advent = await adventFor(env, now, doFetch);
  // help used, levels, practice, countries, versions and hours (adminMore.ts): five small queries of their own
  const moreMetrics = await moreFor(env, now, doFetch, sqlApi(env.ADMIN_ACCOUNT_ID));
  const more = moreBlocks(moreMetrics);
  // landings per day by word, 28 days (adminMore.ts), those from YouTube by video, 56 days (adminYoutube.ts), and the ratings shown and how puzzles were chosen, 28 days (adminChosen.ts): three more
  const [byWord, byVideo, choices] = await Promise.all([
    landingDaysFor(env, now, doFetch, sqlApi(env.ADMIN_ACCOUNT_ID)),
    youtubeFor(env, now, doFetch, sqlApi(env.ADMIN_ACCOUNT_ID)),
    choicesFor(env, now, doFetch, sqlApi(env.ADMIN_ACCOUNT_ID))
  ]);
  const [sent, comparison] = await Promise.all([dailySent(env.DB, now), ratingInsights(env.DB, now)]);
  const metrics = metricsOf(rows, now);
  // the games of every day kept in the database, the closed days still missing kept now, and all time (gameDays.ts): one query more, and the database
  const allTime = allTimeBlock(await allTimeFor(env, now, doFetch, gameDayOf(metrics.today)));
  // today so far (adminToday.ts, in renderAdmin; its games begun by this hour from the hours table's rows), toward 100 a day, its verdict and the launch log's reading (adminGoal.ts): from the rows above, nothing more asked
  const today = utcDay(now);
  const toward = towardOf(metrics.days, today);
  const goal = towardSection(toward, readingOf(metrics.days, today, sent));
  // the calendar's section follows the week while its counts are read, 1 November to 31 January (adventQuery)
  const christmas = { html: adventSection(advent), inSeason: advent.counted === 'read' || advent.counted === 'failed' };
  const html = renderAdmin(metrics, {
    goal,
    verdict: verdictLine(toward, true),
    soFar: soFarOf(moreMetrics.byDayHour, metrics.readAt, HOUR_DAYS),
    christmas,
    more,
    breakdowns: moreMetrics,
    landingDays: landingDaysBlock(byWord),
    youtube: byVideo,
    // the page's own days: the query's window also holds the rest of the day before them, whose times are not read
    dailySent: dailySentBlock(rows.filter((r) => r.day >= metrics.days[0].day), sent),
    comparison: comparison === undefined ? undefined : ratingBlock(comparison),
    chosen: choices,
    allTime
  });
  return request.method === 'HEAD' ? page('', 200) : page(html);
}

// ---- every day's games, kept (gameDays.ts) ------------------------------------------------

/** the closed days' games Analytics Engine holds, counted as the page counts a day; throws when the API fails, with its status */
export async function askGameDays(env: AdminEnv, doFetch: typeof fetch): Promise<GameDay[]> {
  const res = await doFetch(sqlApi(env.ADMIN_ACCOUNT_ID!), {
    method: 'POST',
    headers: { authorization: `Bearer ${env.ADMIN_TOKEN}`, 'content-type': 'text/plain; charset=utf-8' },
    body: gameDaysQuery()
  });
  if (!res.ok) throw new Error(`the SQL API answered ${res.status}`);
  return gameDaysOf(rowsOf(JSON.parse(await res.text())));
}

/** the same; null when the API fails */
export async function gameDaysFor(env: AdminEnv, doFetch: typeof fetch): Promise<GameDay[] | null> {
  try {
    return await askGameDays(env, doFetch);
  } catch {
    return null;
  }
}

/**
 * On a load of the page: the days kept read, the closed days Analytics
 * Engine holds that are missing or short written, and the all-time numbers
 * with today so far (the page's own today, so the two agree); or why not:
 * no database, or a read that failed
 */
export async function allTimeFor(env: AdminEnv, now: Date, doFetch: typeof fetch, today: GameDay): Promise<AllTimeState> {
  if (!env.DB) return { ok: false, reason: 'No database is bound: no day is kept.' };
  const [kept, wae] = await Promise.all([readGameDays(env.DB), gameDaysFor(env, doFetch)]);
  if (!kept) return { ok: false, reason: 'The database could not be read.' };
  if (!wae) return { ok: false, reason: 'The analytics API could not be read for it.', kept };
  const days = daysToKeep(wae, kept, now);
  const wrote = await writeGameDays(env.DB, days);
  if (wrote) for (const d of days) kept.set(d.day, d);
  return { ok: true, all: allTimeOf(kept, wae, today, now, !wrote) };
}

/** a failure of the daily run, with what failed under it: its message in the run's own, and the error itself as the cause */
const failed = (what: string) => (cause: unknown) => {
  throw new Error(`game_days: ${what}: ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
};

/**
 * The daily Cron Trigger's work (wrangler.jsonc, triggers; index.ts,
 * scheduled): the closed days Analytics Engine holds whole that the
 * database lacks, or holds less for, written, as a page load does. Nothing
 * without the database or the API's secrets; throws when a read or the
 * write fails, with the database's or the API's own error in its message
 * and as its cause, so the run shows as failed among the Worker's cron
 * events and says why. Returns the days written.
 */
export async function keepGameDays(env: AdminEnv, now: Date, doFetch: typeof fetch = fetch): Promise<string[] | null> {
  const db = env.DB;
  if (!db || !env.ADMIN_ACCOUNT_ID || !env.ADMIN_TOKEN) return null;
  const [kept, wae] = await Promise.all([loadGameDays(db).catch(failed('the database could not be read')), askGameDays(env, doFetch).catch(failed('the analytics API could not be read'))]);
  const days = daysToKeep(wae, kept, now);
  await storeGameDays(db, days).catch(failed('the database could not be written'));
  return days.map((d) => d.day);
}

/**
 * Every query the dashboard asks, in the page's order, as the check runs
 * them (adminCheck.ts): the main one, the calendar's (over its window in
 * season, and before 1 November over the last DAYS_SHOWN days, so it
 * meets data before it is needed), the five further tables', the
 * landings by word, the visits from YouTube, and the ratings shown and
 * puzzles chosen
 */
export function dashboardChecks(now: Date): QueryCheck[] {
  const year = adventYearOn(now);
  const inSeason = adventQuery(now, year);
  const more = (name: string, sql: string, columns: string[]): QueryCheck => ({ name, sql, kept: (a) => moreRowsOf(a, columns).length });
  return [
    { name: 'The main query: plays, shares, landings', sql: adminQuery(), kept: (a) => rowsOf(a).length },
    {
      name: 'Christmas: the advent calendar',
      sql: inSeason ?? adventSql(DAYS_SHOWN),
      kept: (a) => adventRowsOf(a).length,
      note: inSeason
        ? `Over the calendar's window, from ${adventLandingsFrom(year)}, as the page runs it.`
        : `The page runs it from ${adventLandingsFrom(year)}; here it runs over the last ${DAYS_SHOWN} days, so it meets real data first: the calendar's page's landings and the doors' shares from 25 November 2026, and any door played early.`
    },
    more('Help used and levels', levelsQuery(), ['day', 'event', 'band', 'kind', 'help']),
    more('Solve times by level, an estimate', timesQuery(), TIME_COLUMNS),
    more('Countries', countriesQuery(), ['country', 'event']),
    more('App versions', versionsQuery(), ['version', 'source']),
    more('When games begin', hoursQuery(), ['hour']),
    more('Landings per day by word', landingDaysQuery(), LANDING_DAY_COLUMNS),
    more('Visits from YouTube', youtubeQuery(), YOUTUBE_COLUMNS),
    more('Ratings shown and puzzles chosen', chosenQuery(), CHOSEN_COLUMNS),
    {
      name: "Every day's games, to keep in the database",
      sql: gameDaysQuery(),
      kept: (a) => rowsOf(a).length,
      note: 'Over all Analytics Engine holds; the page keeps each closed day of it that the database lacks.'
    }
  ];
}

/** /admin?check: every query run against the real dataset, and the database's three reads, with what each answered */
async function handleCheck(request: Request, env: AdminEnv, now: Date, doFetch: typeof fetch): Promise<Response> {
  if (request.method === 'HEAD') return page('', 200);
  const secrets = [env.ADMIN_TOKEN, env.ADMIN_ACCOUNT_ID, env.ACCESS_AUD];
  const results = await runChecks(dashboardChecks(now), doFetch, sqlApi(env.ADMIN_ACCOUNT_ID!), env.ADMIN_TOKEN!, secrets);
  const db = env.DB;
  const year = adventYearOn(now);
  const database: DatabaseCheck[] | null = db
    ? [
        {
          name: 'Daily times sent, the last 30 days',
          run: async () => {
            const sent = await dailySent(db, now);
            return sent ? { ok: true, rows: sent.length } : { ok: false, error: 'The read failed.' };
          }
        },
        {
          name: `The doors' times, ${year}`,
          run: async () => {
            const times = await adventTimes(db, year);
            return times ? { ok: true, rows: times.size } : { ok: false, error: 'The read failed.' };
          }
        },
        {
          name: 'Rating comparison, closed Daily and Advent puzzles',
          run: async () => {
            const data = await ratingInsights(db, now);
            return data ? { ok: true, rows: data.reduce((n, s) => n + s.eligible, 0) } : { ok: false, error: 'The read failed.' };
          }
        },
        {
          name: "Every day's games, kept",
          run: async () => {
            const kept = await readGameDays(db);
            return kept ? { ok: true, rows: kept.size } : { ok: false, error: 'The read failed.' };
          }
        }
      ]
    : null;
  const dbResults = database ? await runDatabaseChecks(database) : null;
  return page(renderCheck(results, dbResults, now.toISOString().slice(0, 16).replace('T', ' ') + ' UTC', STYLE));
}
