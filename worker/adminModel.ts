/**
 * The shape of what the dashboard (admin.ts) shows: a day's counts, the
 * totals over some days, and the page's metrics. Kept apart so a test or
 * a script can build them without the page.
 */

/** the dataset the app's events go to (wrangler.jsonc, analytics_engine_datasets) */
export const DATASET = 'sudokui_events';

/** how many full days the page shows, besides today */
export const DAYS_SHOWN = 30;

/** one UTC day's counts */
/** how the shares of one kind went: the share sheet, a copy, or a picture saved as a file (telemetry.ts, SHARE_VIAS) */
export interface ShareWays {
  sheet: number;
  copy: number;
  save: number;
}

export interface DayRow {
  /** 2026-10-13 */
  day: string;
  /** games begun, practice aside, as before practice was counted; and so for the other play counts below */
  starts: number;
  /** starts from opted-in devices, and of those the ones on a later day than the device's first */
  startsOptin: number;
  startsReturning: number;
  /** every completion, live and kept-while-offline alike */
  completed: number;
  /** of them, kept while offline by an opted-in device and sent later */
  completedOffline: number;
  completedOptin: number;
  completedOptinOffline: number;
  /** of them, played in the app installed from the browser (display-mode: standalone) */
  completedStandalone: number;
  /** of them, played in sudokUI's app from Google Play (the source play, from December 2026) */
  completedPlay: number;
  /** landings on every page counted: the share pages and the home pages */
  landings: number;
  landingsDaily: number;
  /** of them, on a home page (/, /nb/, /es/, /de/, /fr/) */
  landingsHome: number;
  /** landings by where they came from (telemetry.ts, LANDING_FROM); '' for those counted before it was kept */
  landingsFrom: Record<string, number>;
  /** the same for the home pages' landings only */
  landingsFromHome: Record<string, number>;
  /**
   * the landings on the advent calendar's public page (the slot calendar),
   * which are in none of the counts above (the Christmas section's), and
   * by word: for the launch log's reading, which names them apart
   */
  landingsCalendar: number;
  landingsFromCalendar: Record<string, number>;
  /** every start and every solve, practice included, by kind of game (telemetry.ts, PLAY_KINDS) and by the app's language (PLAY_LANGS); '' for an older app's lines, which say neither */
  startsBy: Record<string, number>;
  /** First moves outside practice by reported launch context. No installs or unique players. */
  startsByPlatform: Record<string, number>;
  completedBy: Record<string, number>;
  startsByLang: Record<string, number>;
  completedByLang: Record<string, number>;
  /** links and pictures shared, and of them the ones the share sheet took and the pictures saved (the rest were copied) */
  shares: number;
  sharesSheet: number;
  sharesSaved: number;
  /** shares by what was shared (telemetry.ts, SHARE_KINDS), each split by the way it went */
  sharesBy: Record<string, ShareWays>;
  /** a pasted puzzle's rating shown in the Import dialog (telemetry.ts, the `rated` line): no game, in none of the counts above; and by the level shown */
  ratingChecks: number;
  ratingChecksBy: Record<string, number>;
  /** a pasted puzzle's rating shown on the rating page (the `rated` line whose source is `page`, from 9 December 2026), apart from Import's; and by the level shown */
  pageChecks: number;
  pageChecksBy: Record<string, number>;
}

/** the plan's numbers over some days */
export interface Totals {
  starts: number;
  /** every completion sent, live and reported-offline */
  completed: number;
  /** of them, sent live */
  online: number;
  /** of them, kept while offline by opted-in devices */
  offlineReported: number;
  /** what everyone else played offline, at the opted-in cohort's ratio; null without a cohort */
  offlineEstimate: number | null;
  /** completed plus the estimate */
  total: number;
  completionRate: number | null;
  /** completions played from the app installed from the browser (display-mode: standalone): a home-screen or desktop icon, not a store */
  standalone: number;
  installedShare: number | null;
  /** completions played in sudokUI's app from Google Play, and their share; apart from the installed app's above */
  play: number;
  playShare: number | null;
  optinOnline: number;
  optinOffline: number;
  landings: number;
  landingsDaily: number;
  landingsHome: number;
  landingsFrom: Record<string, number>;
  landingsFromHome: Record<string, number>;
  shares: number;
  sharesSheet: number;
  sharesSaved: number;
  sharesBy: Record<string, ShareWays>;
  /** the share pages' landings (the home pages' aside) over the links shared, pictures aside: how far a shared link travels; null without one */
  landingsPerShare: number | null;
  /** ratings checked in the Import dialog, and by the level shown */
  ratingChecks: number;
  ratingChecksBy: Record<string, number>;
  /** ratings checked on the rating page, and by the level shown */
  pageChecks: number;
  pageChecksBy: Record<string, number>;
  /** starts and solves by kind of game and by language, practice included */
  startsBy: Record<string, number>;
  completedBy: Record<string, number>;
  startsByLang: Record<string, number>;
  completedByLang: Record<string, number>;
  startsOptin: number;
  startsNew: number;
  startsReturning: number;
  newShare: number | null;
}

export interface Metrics {
  /** today and the DAYS_SHOWN days before it, oldest first */
  days: DayRow[];
  today: DayRow;
  yesterday: Totals;
  week: Totals;
  month: Totals;
  /** 2026-10-13 09:30 UTC */
  generatedAt: string;
  /** the same moment as an ISO time, 2026-10-13T09:30:00.000Z: "Today so far" says it in UTC and in Oslo (adminToday.ts) */
  readAt: string;
}

// ---- Christmas: the advent calendar (docs/advent-calendar.md) ----------------

/** where the calendar stands on the dashboard's UTC day: before its 1 December, from 1 to 31 December, or after */
export type AdventPhase = 'before' | 'open' | 'over';

/**
 * Whether the doors' counts were read from the dataset: they are read for
 * the UTC days from 30 November (a player a day ahead of UTC opens door 1
 * then) to 31 January (a door under way on 1 January can still be
 * finished), not before ('soon') nor after ('past'), and 'failed' when
 * the SQL API did not answer
 */
export type AdventCounted = 'read' | 'soon' | 'past' | 'failed';

/** one door's numbers */
export interface AdventDoorRow {
  door: number;
  /** its day, 2026-12-05 */
  date: string;
  /** its band and HoDoKu rating, as advent.json publishes them; '' and 0 for a door not published */
  level: string;
  score: number;
  /** door games begun and solved, from the play lines' door (telemetry.ts, blob7) */
  started: number;
  completed: number;
  completionRate: number | null;
  /** unassisted times that reached the database and their median in seconds (daily_hist, by the raw histogram rule), the median only from MEDIAN_FROM times (adminMore.ts); null without a database or when it failed */
  times: number | null;
  median: number | null;
  /** landings on the door's address that say their door (telemetry.ts, countLanding: from 25 November 2026) */
  landings: number;
  /** shares of the door game that say their door (from the app of 25 November 2026 on), and of them the door's line */
  shares: number;
  sharesLine: number;
}

/** the Christmas section: one calendar's doors, their landings, and where the calendar stands */
export interface AdventMetrics {
  year: number;
  phase: AdventPhase;
  /** the UTC day it was read, 2026-12-01: the doors whose day has come stay in view (adventSection) */
  day?: string;
  counted: AdventCounted;
  /** whether the database was there and answered: undefined without one, false when it failed */
  database?: boolean;
  doors: AdventDoorRow[];
  started: number;
  completed: number;
  completionRate: number | null;
  /** every door's unassisted times together; null without a database or when it failed */
  times: number | null;
  /** every door's shares that say their door, and of them the doors' lines */
  shares: number;
  sharesLine: number;
  /** landings on a door's address (the slot advent), and by the word their referrer gave (telemetry.ts, landingWord) */
  landings: number;
  landingsFrom: Record<string, number>;
  /** landings on the calendar's public page (the slot calendar), and by the word their referrer gave */
  calendarLandings: number;
  calendarFrom: Record<string, number>;
}
