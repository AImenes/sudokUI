/**
 * Counting plays (docs/online-goals.md, phase 3): the route the app sends
 * its events to, and the landing count of the share pages, both written
 * to Workers Analytics Engine (WAE), never to D1.
 *
 *   POST /api/t   a JSON list of events, up to BATCH_MAX of them, each
 *                 checked against the closed list below; answered 204
 *                 with no body, or 400 with nothing written
 *
 * One data point per distinct event in a batch: the index is the event's
 * name, the blobs are the band, the source, the app's version and the
 * country the connection came from (request.cf, never the address), and
 * the doubles are the time bucket, how many events the point stands for
 * and the three flags. A `started` or `completed` line from an app of
 * November 2026 or later adds two blobs: what kind of game it was and the
 * app's language (PLAY_KINDS, PLAY_LANGS); an older app's line keeps its
 * four. A door of the advent calendar's line (kind `advent`) adds a
 * seventh, after those, so no older line moves: its door, 1 to 24. A
 * `shared` line, sent when a player shares a link or a picture of the
 * board, adds two blobs: what was shared and whether the share sheet took
 * it, it was copied or the picture was saved (SHARE_KINDS, SHARE_VIAS).
 * A share from a door game (an app of 25 November 2026 on) says which
 * door in the same seventh place: a door's line is kind `door` and always
 * names it, and a puzzle link, a position link or a picture of a door
 * game names it too; an older app's door line is a `challenge` with no
 * door, and is still taken. A `rated` line (December 2026), sent when the
 * Import dialog shows a pasted puzzle's rating, once per puzzle while the
 * page is open, carries only the level shown, the source and the version
 * (and from the rating page, which rates a pasted puzzle on the page
 * itself, the source `page`, which no other line carries: RATED_SOURCES),
 * and adds one blob: the level again, in the fifth place, where the
 * dashboard's main query reads each line's kind (admin.ts, adminQuery),
 * so the rating checks by level come with the plays and the shares. It is
 * no start and no game, and nothing that counts games reads it. A share of
 * the Import dialog's picture of the rating gauge is a `shared` line of
 * kind `gauge`. From 2.2.3 on (28 December 2026, the owner's decision) a
 * play line says two more things, each a word of a closed list, in three
 * places of their own after the eighth, so no older line and no older
 * query moves: a `started` line which rating the player has chosen to see
 * (RATINGS_SHOWN) in the ninth blob and whether the personal rating is on
 * (ON, OFF) in the tenth; a `started` or a `completed` line of a new game
 * (kind `new`) how the puzzle was chosen (CHOSEN_HOW) in the eleventh. A
 * place a line has nothing for is empty, and a line that says neither
 * keeps the blobs it had. A solve never says which rating is shown: its
 * line has a time, and gets no more to tell it apart by. Identical events
 * fold into one point with a count,
 * because WAE takes at most POINTS_MAX writes per invocation: the app
 * never sends more than that many events at once (src/state/telemetry.ts),
 * and a batch from anywhere else is kept to its first POINTS_MAX points.
 *
 * Nothing here identifies a player. No IP is written: the rate limit per
 * address lives in this isolate's memory, as the daily's does. No token,
 * no cookie, no header beyond the country, the user agent, Sec-Fetch-Site
 * and the content type is read: the user agent only to tell a person's
 * browser from a crawler, a headless browser or an audit tool, the other
 * two only to tell the app's own post from one another site's page made,
 * and none of those lines are written.
 *
 * The share route counts a `landing` point of its own (countLanding) when
 * a browser arrives at /p/<puzzle> or /daily/<date> from outside the site:
 * no referrer from the site itself, a navigation (the Sec-Fetch headers,
 * where the browser sends them), not sudokUI's app from Google Play
 * opening it (its start address's marker, from=play, or its own package
 * as the referrer: openedByPlayApp, from December 2026), and not a crawler
 * or a chat app's preview fetcher. That is the research's "share-link
 * landings" number. The home
 * pages, /, /nb/ and /es/, count one the same way (worker/index.ts), with
 * `home` where a share page says `p` or `daily` (LANDING_SLOTS), and so
 * does a door's address, /advent/<year>/<door>, with `advent` (and, from
 * 25 November 2026, the door in the seventh blob, as a door's play line
 * has it, the sixth left empty but for a video's name, below), and the
 * advent calendar's public page, /advent/, /nb/julekalender/ and
 * /es/calendario-de-adviento/, with `calendar` (the owner's asking of 25
 * November 2026, to see which post or picture brought people to it): the
 * app's service worker never answers that page, so a visit from outside
 * the site counts there even when the browser holds the app. Its fifth
 * blob says where the link was opened from, as one word of a closed list
 * (landingWord): the referrer the browser sends is read for that word and
 * never written; with no referrer, or one that names only the Android
 * app that opened the link, one parameter of the address, utm_source, is
 * read and never written: for the tag an AI assistant puts on its links
 * (`ai`), and for our own closed list of tags (LINK_TAGS, from 26
 * November 2026; every word that names a channel from 1 December 2026):
 * `poster` on the QR code of a poster or a flyer, `chat` on a link posted
 * in a chat, `reddit` on sudokUI's own ads on Reddit, `facebook`,
 * `social`, `mail` and the rest on a link the owner posts there, each
 * giving the word of the same name. A link under one of sudokUI's own
 * videos on YouTube says which video in the same parameter
 * (utm_source=youtube-rating, VIDEOS), read for that when YouTube's own
 * address is the referrer too: its word is `youtube`, and the video's
 * short name goes in the sixth blob, which is empty for every other
 * landing (landingVideo, from version 2.2.3). Any other value is ignored.
 * The one other thing the landing count reads from the address is the
 * marker of sudokUI's app from Google Play, from=play, and only to leave
 * that app's own opening out.
 *
 * The dataset is an interface, so the tests and the dev and preview
 * servers run the whole thing over memory (memoryEvents).
 */
import { Level, asLevel } from '../src/engine/ratings';
import { BUCKET_MAX } from '../src/content/dailies';
import { makeRateLimiter } from './daily';
import { PLAY_PACKAGE, hasPlayMarker } from '../src/content/googlePlay';
import { version as WORKER_VERSION } from '../package.json';

export const API_PATH = '/api/t';

/** the events a point can stand for; `landing` is the Worker's own */
export const EVENT_NAMES = ['started', 'completed', 'shared', 'rated', 'landing'] as const;
export type EventName = (typeof EVENT_NAMES)[number];

/** the events the route takes: a `landing` is written only by the share route, so none can be posted; `rated` is a rating checked in the Import dialog (December 2026) */
export const APP_EVENTS = ['started', 'completed', 'shared', 'rated'] as const;
export type AppEvent = (typeof APP_EVENTS)[number];

/**
 * where an event came from: the app installed from the browser, a browser
 * tab, or, from December 2026, sudokUI's app from Google Play, which
 * opens the site with a marker the app reads (src/content/googlePlay.ts;
 * src/state/dailyStats.ts, playedFrom)
 */
export const SOURCES = ['pwa', 'tab', 'play'] as const;
/**
 * where a `rated` line may come from: the app's three, or, from 9 December
 * 2026, the rating page (/sudoku-difficulty-rating/ in each language,
 * src/ratePage/ratePage.ts), which rates a pasted puzzle on the page
 * itself: one more word in the same place, so the dashboard tells the
 * page's rating checks from the Import dialog's (admin.ts) and no other
 * line changes. No start, solve or share says `page`
 */
export const RATED_SOURCES = [...SOURCES, 'page'] as const;
export type Source = (typeof RATED_SOURCES)[number];

/**
 * What a `shared` line says was shared: the Share dialog's link to the
 * puzzle (a daily's own address for a daily) or to the position, the win
 * screen's challenge, the daily's line, a picture of the board, with a
 * hint drawn or without, a door of the advent calendar's line, from its
 * win screen or the Share dialog (src/ui/Dialogs.tsx), or the Import
 * dialog's picture of the rating gauge, for a video's thumbnail
 * (December 2026; src/ui/gaugeImage.ts); never the picture itself
 */
export const SHARE_KINDS = ['puzzle', 'position', 'challenge', 'daily', 'image', 'door', 'gauge'] as const;

/** the shares that may say which door they came from, when the game shared was a door; a door's line always does */
export const DOOR_SHARES: readonly ShareKind[] = ['puzzle', 'position', 'image', 'door'];
export type ShareKind = (typeof SHARE_KINDS)[number];

/** how it went: the device's share sheet took it, it was copied, or the picture was saved as a file (src/ui/send.ts) */
export const SHARE_VIAS = ['sheet', 'copy', 'save'] as const;
export type ShareVia = (typeof SHARE_VIAS)[number];

/**
 * What kind of game a `started` or `completed` line is about
 * (src/state/gameStore.ts, kindOf): the daily puzzle; a new puzzle (one
 * by band, an import, a grid typed, pasted or scanned, or a Learn page's
 * example); a practice puzzle; one opened from a link someone shared,
 * a puzzle's share address or a position link; or a door of the advent
 * calendar (src/content/advent.ts), whose line also says which door
 */
export const PLAY_KINDS = ['daily', 'new', 'practice', 'shared', 'advent'] as const;
export type PlayKind = (typeof PLAY_KINDS)[number];

/** the doors of the advent calendar a door's line may name (src/content/advent.ts, ADVENT_DOORS) */
export const DOOR_MAX = 24;

/** what a solve's line says about help, in its eighth blob: some help was used, or none; '' for a line that does not say */
export const HELPED = 'helped';
export const ALONE = 'alone';

/** the language the app was set to when the line was made (src/state/settings.ts, Lang) */
export const PLAY_LANGS = ['en', 'nb', 'es', 'de', 'fr'] as const;
export type PlayLang = (typeof PLAY_LANGS)[number];

/**
 * Which rating the player has chosen to see, on a start's line (2.2.3), in
 * its ninth blob: HoDoKu's, sudokUI's, or none while playing ("Hide
 * difficulty while playing"). The setting alone, at the first move: never
 * a rating's number
 */
export const RATINGS_SHOWN = ['hodoku', 'sudokui', 'hidden'] as const;
export type RatingShown = (typeof RATINGS_SHOWN)[number];

/** whether the personal rating is on, on the same line, in its tenth blob; never the rating or the title */
export const ON = 'on';
export const OFF = 'off';

/**
 * How the puzzle of a new game was chosen, on its start's and its solve's
 * line (2.2.3), in the eleventh blob (src/state/gameStore.ts, GameInfo's
 * `chosen`): one of the five levels in the New puzzle dialog's list (the
 * line's band says which); its Beginner and its Nightmare; one of the S
 * puzzles; a rating aimed at on the dial, whichever scale and whatever
 * number; Challenge me; Surprise me; a puzzle of the player's own, typed,
 * pasted or scanned; or some other way, such as a Learn page's example or
 * the first game the app opens with
 */
export const CHOSEN_HOW = ['level', 'beginner', 'nightmare', 'logo', 'aim', 'challenge', 'surprise', 'own', 'other'] as const;
export type ChosenHow = (typeof CHOSEN_HOW)[number];

/**
 * the most events one request may carry: what the app sends at most
 * (src/state/telemetry.ts, BATCH_MAX), and no more than the points one
 * invocation may write. Identical events fold into one point with their
 * count (fold), so a larger batch would let one request count as hundreds
 * of starts or solves on the dashboard
 */
export const BATCH_MAX = 25;
/** the most points one invocation may write: WAE's limit on writeDataPoint */
export const POINTS_MAX = 25;
/** the most a batch may weigh on the wire: well over 25 events of about a hundred bytes */
export const BODY_MAX = 32 * 1024;
/** a version as package.json writes it, 1.0.0, or a build tag; never long, never free text */
export const VERSION = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,31}$/;
/**
 * requests allowed per address per window that carry a game's line (a
 * start or a solve), or that are not the app's lines at all: a start and
 * a solve per game, with room for a household
 */
export const RATE_LIMIT = { count: 60, windowMs: 10 * 60 * 1000 };
/**
 * requests allowed per address per window that carry only shares and
 * ratings checked in Import (EXTRA_EVENTS), each mostly a request of its
 * own: a budget of their own, so a player who checks sixty puzzles'
 * ratings in ten minutes is refused the rest of those, and never a game's
 * line, theirs or anyone's on the same connection. A request with both
 * spends the games' budget
 */
export const EXTRA_RATE_LIMIT = { count: 60, windowMs: 10 * 60 * 1000 };
/** the lines that are no game's: a share, and a rating checked in Import */
export const EXTRA_EVENTS: readonly AppEvent[] = ['shared', 'rated'];

/** one event, as the app sends it and as it is checked */
export interface TelemetryEvent {
  event: AppEvent;
  /** for a share, the band of the puzzle shared; for a rating checked, the level shown */
  band: Level;
  /** the time in 15-second buckets, capped as the daily's are (dailies.ts); 0 for a start, a share and a rating checked */
  bucket: number;
  /** the app installed from the browser: display-mode: standalone matched; false on a line from the app from Google Play, whose source says play, and on one from the rating page, whose source says page */
  standalone: boolean;
  version: string;
  /** SOURCES; and `page` on a rating checked on the rating page (RATED_SOURCES) */
  source: Source;
  /** kept while offline and sent later; only an opted-in device does that */
  offline: boolean;
  /** the device's "count my plays" setting is on */
  optin: boolean;
  /** the device had played on an earlier day; only an opted-in device knows */
  returning: boolean;
  /** a share's kind and way; on a `shared` line only, and always there */
  what?: ShareKind;
  via?: ShareVia;
  /** a play line's kind of game and the app's language; both or neither (an app from before them sends neither), never on a share */
  kind?: PlayKind;
  lang?: PlayLang;
  /** a door's play line (kind advent) and a door's share line (what door) always, a puzzle, position or picture shared from a door game where the app says: 1 to DOOR_MAX */
  door?: number;
  /** a solve's line with its kind only: whether any help was used in the game; an older app does not say */
  assisted?: boolean;
  /** a start's line with its kind only: the rating chosen to be seen, and whether the personal rating is on; both or neither (an app from before 2.2.3 sends neither) */
  shown?: RatingShown;
  personal?: boolean;
  /** a new game's start or solve only (kind new): how its puzzle was chosen, when the app knows (a game begun in an app from before 2.2.3 does not say) */
  chosen?: ChosenHow;
}

/** what goes to WAE: one index, four blobs (five for a rating checked, six for a share or a play line with its kind and language, seven for a door's play line or share, eight for a solve that says whether help was used, ten for a start that says which rating is shown, eleven for a new game's line that says how its puzzle was chosen, five for a landing, six for one from a named video of ours, seven for a door's landing), six doubles (see the header) */
export interface DataPoint {
  indexes: string[];
  blobs: string[];
  doubles: number[];
}

/** the slice of Cloudflare's Analytics Engine binding this module uses */
export interface AnalyticsEngineLike {
  writeDataPoint(point: DataPoint): void;
}

// ---- the checks ---------------------------------------------------------------

/** every field a rating checked carries (src/state/telemetry.ts, rated) */
const RATED_FIELDS = ['event', 'band', 'bucket', 'standalone', 'version', 'source'];

/** the event a value is, or null when anything about it is off the closed list */
export function checkEvent(x: unknown): TelemetryEvent | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const e = x as Record<string, unknown>;
  if (typeof e.event !== 'string' || !(APP_EVENTS as readonly string[]).includes(e.event)) return null;
  // one of HoDoKu's five levels; an app from before them sends its own eight
  // band names, each inside one level, and its line is written as that level
  const band = asLevel(e.band);
  if (!band) return null;
  if (typeof e.bucket !== 'number' || !Number.isInteger(e.bucket) || e.bucket < 0 || e.bucket > BUCKET_MAX) return null;
  if (typeof e.standalone !== 'boolean') return null;
  if (typeof e.version !== 'string' || !VERSION.test(e.version)) return null;
  if (typeof e.source !== 'string' || !(RATED_SOURCES as readonly string[]).includes(e.source)) return null;
  // the rating page sends a rating checked and nothing else
  if (e.source === 'page' && e.event !== 'rated') return null;
  for (const flag of ['offline', 'optin', 'returning']) {
    if (e[flag] !== undefined && typeof e[flag] !== 'boolean') return null;
  }
  const shared = e.event === 'shared';
  // a rating checked in the Import dialog: the level shown, where the app
  // ran and the version, and nothing else at all: no time, none of the
  // opt-in's flags (it is never kept), no kind, no language, no door
  if (e.event === 'rated') {
    if (e.bucket !== 0) return null;
    for (const key of Object.keys(e)) if (!RATED_FIELDS.includes(key)) return null;
    return { event: 'rated', band, bucket: 0, standalone: e.standalone, version: e.version, source: e.source as Source, offline: false, optin: false, returning: false };
  }
  // a play line from an app of November 2026 on says what kind of game
  // and which language, both from their lists; one from before says
  // neither, and is still taken
  const kinded = !shared && (e.kind !== undefined || e.lang !== undefined);
  if (kinded) {
    if (typeof e.kind !== 'string' || !(PLAY_KINDS as readonly string[]).includes(e.kind)) return null;
    if (typeof e.lang !== 'string' || !(PLAY_LANGS as readonly string[]).includes(e.lang)) return null;
  }
  // a door's line says which door, from 1 to 24, and no other play line
  // does; a share says it for a door's line always, and for a link or a
  // picture of a door game when it is there (an older app never says)
  const doorShare = shared && (e.what === 'door' || (e.door !== undefined && (DOOR_SHARES as readonly unknown[]).includes(e.what)));
  const door = (kinded && e.kind === 'advent') || doorShare;
  if (door && (typeof e.door !== 'number' || !Number.isInteger(e.door) || e.door < 1 || e.door > DOOR_MAX)) return null;
  // a solve's line with its kind may say whether help was used, yes or
  // no; no start, no share and no older line says it
  const helped = kinded && e.event === 'completed' && e.assisted !== undefined;
  if (e.assisted !== undefined && (!helped || typeof e.assisted !== 'boolean')) return null;
  // a start's line with its kind may say which rating the player has
  // chosen to see and whether the personal rating is on, both or neither;
  // a solve's never does, nor a share's, nor an older line
  const seen = kinded && e.event === 'started' && (e.shown !== undefined || e.personal !== undefined);
  if (seen && (typeof e.shown !== 'string' || !(RATINGS_SHOWN as readonly string[]).includes(e.shown) || typeof e.personal !== 'boolean')) return null;
  // a new game's line may say how its puzzle was chosen; no other kind does
  const chosen = kinded && e.kind === 'new' && e.chosen !== undefined;
  if (chosen && (typeof e.chosen !== 'string' || !(CHOSEN_HOW as readonly string[]).includes(e.chosen))) return null;
  if (shared) {
    // a share says what and how, and nothing a play line says besides:
    // no time, and never kept, so none of the opt-in's flags
    if (typeof e.what !== 'string' || !(SHARE_KINDS as readonly string[]).includes(e.what)) return null;
    if (typeof e.via !== 'string' || !(SHARE_VIAS as readonly string[]).includes(e.via)) return null;
    if (e.bucket !== 0 || e.offline === true || e.optin === true || e.returning === true) return null;
  }
  // nothing else rides along: a field this list does not know is refused,
  // so the closed list stays closed
  const fields = ['event', 'band', 'bucket', 'standalone', 'version', 'source', 'offline', 'optin', 'returning', ...(shared ? ['what', 'via'] : kinded ? ['kind', 'lang'] : []), ...(door ? ['door'] : []), ...(helped ? ['assisted'] : []), ...(seen ? ['shown', 'personal'] : []), ...(chosen ? ['chosen'] : [])];
  for (const key of Object.keys(e)) {
    if (!fields.includes(key)) return null;
  }
  return {
    event: e.event as AppEvent,
    band,
    bucket: e.bucket,
    standalone: e.standalone,
    version: e.version,
    source: e.source as Source,
    offline: e.offline === true,
    optin: e.optin === true,
    returning: e.returning === true,
    ...(shared ? { what: e.what as ShareKind, via: e.via as ShareVia } : {}),
    ...(kinded ? { kind: e.kind as PlayKind, lang: e.lang as PlayLang } : {}),
    ...(door ? { door: e.door as number } : {}),
    ...(helped ? { assisted: e.assisted as boolean } : {}),
    ...(seen ? { shown: e.shown as RatingShown, personal: e.personal as boolean } : {}),
    ...(chosen ? { chosen: e.chosen as ChosenHow } : {})
  };
}

/** the events of a body, or null when it is not a list of one to BATCH_MAX valid events */
export function checkBatch(body: unknown): TelemetryEvent[] | null {
  if (!Array.isArray(body) || body.length === 0 || body.length > BATCH_MAX) return null;
  const events: TelemetryEvent[] = [];
  for (const x of body) {
    const e = checkEvent(x);
    if (!e) return null;
    events.push(e);
  }
  return events;
}

// ---- the points -----------------------------------------------------------------

const flag = (b: boolean) => (b ? 1 : 0);

/** the data point an event becomes, standing for `count` identical events */
export function pointOf(e: TelemetryEvent, country: string, count = 1): DataPoint {
  const blobs = [e.band, e.source, e.version, country];
  // a share's kind and way; a play line's kind of game and language, in
  // the same two slots; an older app's play line keeps its four blobs
  if (e.event === 'shared') blobs.push(e.what ?? '', e.via ?? '');
  // a rating checked: the level shown again, where the main query reads a line's kind
  else if (e.event === 'rated') blobs.push(e.band);
  else if (e.kind) blobs.push(e.kind, e.lang ?? '');
  // a door's number after them, so every older line keeps its places
  if (e.door) blobs.push(String(e.door));
  // whether help was used, always in the eighth place (the door's stays
  // empty for a game that is no door), so a query can group on it
  if (e.assisted !== undefined) {
    if (!e.door) blobs.push('');
    blobs.push(e.assisted ? HELPED : ALONE);
  }
  // which rating is shown and whether the personal one is on, always the
  // ninth and the tenth; how the puzzle was chosen, always the eleventh:
  // the places before them that this line has nothing for stay empty
  const at = (place: number, ...words: string[]) => {
    while (blobs.length < place - 1) blobs.push('');
    blobs.push(...words);
  };
  if (e.shown) at(9, e.shown, e.personal ? ON : OFF);
  if (e.chosen) at(11, e.chosen);
  return {
    indexes: [e.event],
    blobs,
    doubles: [e.bucket, count, flag(e.standalone), flag(e.offline), flag(e.optin), flag(e.returning)]
  };
}

/** identical events as one point each, counts summed, in the order they first appeared */
export function fold(events: TelemetryEvent[], country: string): DataPoint[] {
  const points = new Map<string, DataPoint>();
  for (const e of events) {
    const key = [e.event, e.band, e.bucket, e.standalone, e.version, e.source, e.offline, e.optin, e.returning, e.what ?? '', e.via ?? '', e.kind ?? '', e.lang ?? '', e.door ?? '', e.assisted ?? '', e.shown ?? '', e.personal ?? '', e.chosen ?? ''].join('|');
    const p = points.get(key);
    if (p) p.doubles[1]++;
    else points.set(key, pointOf(e, country));
  }
  return [...points.values()];
}

/** writes a batch as at most POINTS_MAX points; how many went */
export function writeBatch(dataset: AnalyticsEngineLike, events: TelemetryEvent[], country: string): number {
  const points = fold(events, country).slice(0, POINTS_MAX);
  for (const p of points) dataset.writeDataPoint(p);
  return points.length;
}

/** a dataset in memory: the tests, and the dev and preview servers */
export function memoryEvents(): AnalyticsEngineLike & { points: DataPoint[] } {
  const points: DataPoint[] = [];
  return { points, writeDataPoint: (p) => void points.push(p) };
}

// ---- the landing count ------------------------------------------------------------

/**
 * What fetches pages or posts events without being a person: crawlers, the
 * preview fetchers of chat apps, headless browsers and audit tools. The
 * fetchers of X, LinkedIn, Pinterest and Discord all say "bot" (Twitterbot,
 * LinkedInBot, Pinterestbot, Discordbot), Skype's says "Preview",
 * Bluesky's is Cardyb, and
 * those of WhatsApp, Telegram and Slack do not say Mozilla/ at all. The
 * apps' own browsers say none of this (Telegram's on Android adds
 * "Telegram-Android"), and the people in them are counted. "bot" inside
 * CUBOT or FOSSiBOT, phone brands that in-app browsers name, is not a bot.
 * Google's inspection and read-aloud fetchers, and the fetches AI
 * assistants make for a user, say none of these words, so they are named.
 */
const NOT_A_PERSON =
  /(?<!cu|fossi)bot|crawl|spider|slurp|facebookexternalhit|facebookcatalog|iframely|embedly|mastodon|pleroma|misskey|cardyb|preview|headless|lighthouse|pagespeed|inspectiontool|googleother|google-read-aloud|(?:chatgpt|claude|perplexity)-user|curl|wget|python|go-http|okhttp|java\//i;

/** a user agent that is a person's browser: it says Mozilla/ and names nothing on the list above */
export const isPersonAgent = (agent: string) => agent.startsWith('Mozilla/') && !NOT_A_PERSON.test(agent);

/** the country a request came from, as Cloudflare reports it; '' when the runtime does not say (the dev server, a test) */
export function countryOf(request: Request): string {
  const cf = (request as Request & { cf?: { country?: unknown } }).cf;
  return typeof cf?.country === 'string' ? cf.country : '';
}

/**
 * True when a request is sudokUI's app from Google Play opening the site
 * itself (docs/play-store-plan.md): its start address's marker, from=play
 * (src/content/googlePlay.ts), or the app's own package as the referrer,
 * android-app://app.sudokui, which Chrome is reported to send for the app
 * that opened the page (to be confirmed on the first test build): either
 * is enough. Opening an installed app is no one arriving from a link, so it
 * is no landing, as a click inside the site is none. Any other Android
 * app keeps its word (landingFrom).
 */
export function openedByPlayApp(request: Request): boolean {
  try {
    if (hasPlayMarker(new URL(request.url).search)) return true;
  } catch {
    // an address that cannot be read carries no marker
  }
  const referer = request.headers.get('referer');
  if (!referer) return false;
  try {
    const url = new URL(referer);
    return url.protocol === 'android-app:' && url.hostname.toLowerCase().replace(/\.$/, '') === PLAY_PACKAGE;
  } catch {
    return false;
  }
}

/**
 * True when a request for a share page is a person arriving from outside
 * the site: a browser's own navigation (GET, Sec-Fetch-Mode navigate
 * where the browser says), no referrer from this origin, not sudokUI's
 * app from Google Play opening it (openedByPlayApp), and a user agent
 * that is a browser and not a known crawler or preview fetcher
 */
export function isLanding(request: Request): boolean {
  if (request.method !== 'GET') return false;
  const headers = request.headers;
  const mode = headers.get('sec-fetch-mode');
  if (mode && mode !== 'navigate') return false;
  const dest = headers.get('sec-fetch-dest');
  if (dest && dest !== 'document') return false;
  // a page fetched ahead of a click (a search result's prefetch or
  // prerender) is no one arriving yet: the page it might become counts when
  // it is opened, if the browser asks again
  if (/prefetch|prerender/i.test(`${headers.get('sec-purpose') ?? ''} ${headers.get('purpose') ?? ''}`)) return false;
  if (!isPersonAgent(headers.get('user-agent') ?? '')) return false;
  const referer = headers.get('referer');
  if (referer) {
    try {
      if (new URL(referer).origin === new URL(request.url).origin) return false;
    } catch {
      // an unreadable referrer is no referrer
    }
  }
  // the app from Google Play opening its own start page is the site
  // opening itself, as above
  if (openedByPlayApp(request)) return false;
  return true;
}

/**
 * Where a landing came from, as one word of a closed list, the one the
 * privacy page names: `none` when the browser sends no referrer (a link
 * typed, a bookmark, or an app that sends none, as most do), `other` for
 * any site or app the list does not know. A referrer is usually another
 * site's address; on Android it can be the app the link was opened from
 * (FROM_APPS), so `chat` and `mail` cover apps as well as sites. `poster`
 * is no referrer's: only our own tag on a poster's QR code gives it
 * (LINK_TAGS, linkTag); every other word that names a channel can come
 * from a tag of the same name too, and a tag outranks an app's name
 * (landingWord). The word is all that is written, never the address
 * (and, for `youtube`, which of our own videos: landingVideo).
 */
export const LANDING_FROM = [
  'none',
  'search',
  'ai',
  'reddit',
  'enjoysudoku',
  'hackernews',
  'facebook',
  'discord',
  'youtube',
  'social',
  'chat',
  'mail',
  'github',
  'sudoku',
  'directory',
  'fediverse',
  'press',
  'poster',
  'other'
] as const;
export type LandingFrom = (typeof LANDING_FROM)[number];

/**
 * The UTC day YouTube got a word of its own, `youtube`, with version 2.2.3:
 * the day that version went live on sudokui.app. Until then its landings
 * were counted as `social`, so the dashboard compares no two periods that
 * reach back to this day or past it (worker/adminInsights.ts, youtubeSince)
 */
export const YOUTUBE_FROM = '2026-12-28';

/**
 * Our own tags, for the links the owner posts (docs/link-tags.md has a
 * link for each): every word of LANDING_FROM that names a channel, each
 * the word the landing then gets (landingWord). A tag is read only where
 * the browser reports no referrer, or only the name of the app that
 * opened the link: `poster` on the QR code of a poster or a flyer, which an iPhone's
 * camera opens with no referrer and an Android phone with none or with
 * the scanning app's name (the Google app for Google Lens:
 * android-app://com.google.android.googlequicksearchbox, which alone reads
 * as `search`); `chat` on a link posted in a chat, which a phone's chat
 * app or a desktop one (Messenger on an iPhone, WhatsApp, Teams, Slack)
 * mostly opens with none; `reddit` on sudokUI's own ads on Reddit, which
 * the Reddit app often opens with none; `mail` on a newsletter or an
 * e-mail, which most mail apps open with none; and the same for a post
 * on Facebook, Instagram, Discord or the rest, opened in an app that
 * sends none. Where the channel's site sends its address, the address decides, and it
 * mostly gives the same word, so a tag there costs nothing. `poster` is a
 * word only a tag gives; each of the others adds to the referrer's word
 * of the same name. `poster` and `chat` from 26 November 2026, `reddit`
 * and the rest from 1 December 2026, `youtube` from version 2.2.3
 * (YOUTUBE_FROM), with a tag for each of our own videos (VIDEOS).
 *
 * Not tags: `none` and `other`, which name no channel; `search`, where no
 * one posts a link; and `ai`, which has its own rule (an assistant's
 * address in utm_source, assistantTagged). A tag names a kind of place,
 * never a person or a group. It rides in utm_source, the parameter the
 * assistants' tag already uses, so the Worker still reads that one
 * parameter of an address for the word and nothing else (the marker of
 * the app from Google Play is read only to count no landing at all:
 * openedByPlayApp). The privacy page names this
 * list, each value with the word it gives (src/content/privacy.ts), and
 * the dashboard's note names it too (worker/admin.ts): a tag added here
 * goes there in the same commit.
 */
export const LINK_TAGS = [
  'reddit',
  'enjoysudoku',
  'hackernews',
  'facebook',
  'discord',
  'youtube',
  'social',
  'chat',
  'mail',
  'github',
  'sudoku',
  'directory',
  'fediverse',
  'press',
  'poster'
] as const satisfies readonly LandingFrom[];
export type LinkTag = (typeof LINK_TAGS)[number];

/**
 * sudokUI's own videos on YouTube, by the short name a landing keeps, and
 * the values of utm_source that name them (videoTag): a closed list, as
 * the tags above are, and further values of the same one parameter, so
 * nothing more of an address is read. Each gives the word `youtube`.
 *
 *   app     youtube-app     the film that presents the app (youtube.com/watch?v=qcFPhwcDyj0)
 *   rating  youtube-rating  the film about the ratings (youtu.be/gwS4R4n3wL8)
 *   short   youtube-short   the Short about the ratings
 *   lesson  youtube-lesson  the tutorials
 *
 * A name says which of our videos the link stood under, never who came.
 * A video added here goes on the privacy page, in docs/link-tags.md and
 * under its label on the dashboard (worker/adminYoutube.ts) in the same
 * commit
 */
export const VIDEOS = ['app', 'rating', 'short', 'lesson'] as const;
export type Video = (typeof VIDEOS)[number];

/** the utm_source of a link under one of our own videos: youtube-rating */
export const videoTag = (video: Video) => `youtube-${video}` as const;

/** the AI assistants, by their hosts: as a referrer, and as the utm_source tag on a link they give (assistantTagged) */
const AI_HOSTS = ['chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'claude.ai', 'gemini.google.com', 'copilot.microsoft.com'];

/** a host, or one of its subdomains, among these */
const hostIn = (host: string, hosts: string[]) => hosts.some((h) => host === h || host.endsWith(`.${h}`));

/**
 * The sites each word stands for, matched on the host and its subdomains
 * (old.reddit.com is reddit, l.facebook.com facebook). The first match
 * wins, so a webmail and an assistant go before the search engine of the
 * same company. A search engine is named by its search host, not its
 * whole domain, which also serves mail, news and forums; the search pages
 * on a whole domain's own root are SEARCH_ROOTS below.
 */
const FROM_HOSTS: [LandingFrom, string[]][] = [
  [
    'mail',
    [
      'mail.google.com',
      'outlook.live.com',
      'outlook.office.com',
      'outlook.office365.com',
      'outlook.cloud.microsoft',
      'mail.yahoo.com',
      'mail.proton.me',
      'mail.aol.com',
      'mail.yandex.ru',
      'mail.yandex.com',
      'mail.naver.com',
      'email.seznam.cz'
    ]
  ],
  ['ai', AI_HOSTS],
  ['reddit', ['reddit.com', 'redd.it']],
  ['enjoysudoku', ['enjoysudoku.com']],
  ['hackernews', ['news.ycombinator.com', 'hn.algolia.com']],
  ['facebook', ['facebook.com', 'fb.com', 'fb.me']],
  ['discord', ['discord.com', 'discordapp.com', 'discord.gg']],
  ['youtube', ['youtube.com', 'youtu.be']],
  [
    'social',
    ['t.co', 'x.com', 'twitter.com', 'linkedin.com', 'lnkd.in', 'bsky.app', 'instagram.com', 'threads.net', 'threads.com', 'pinterest.com', 'tumblr.com', 'tiktok.com', 'vk.com']
  ],
  // Lemmy's two best-known instances and some common Mastodon servers,
  // Norway's own among them; any other server reads as other
  [
    'fediverse',
    [
      'lemmy.world',
      'lemmy.ml',
      'mastodon.social',
      'mastodon.online',
      'mastodon.world',
      'mstdn.social',
      'mas.to',
      'fosstodon.org',
      'hachyderm.io',
      'infosec.exchange',
      'snabelen.no'
    ]
  ],
  [
    'chat',
    ['whatsapp.com', 'telegram.org', 't.me', 'messenger.com', 'slack.com', 'teams.microsoft.com', 'teams.live.com', 'teams.cloud.microsoft', 'signal.org', 'snapchat.com', 'chat.google.com']
  ],
  ['github', ['github.com']],
  [
    'sudoku',
    [
      'sudokuwiki.org',
      'sudoku.coach',
      'sudokupad.app',
      'f-puzzles.com',
      'sudokuexchange.com',
      'hodoku.sourceforge.net',
      'logic-masters.de',
      'sudoku-solutions.com',
      'crackingthecryptic.com',
      'menneske.no'
    ]
  ],
  // directories that list apps (docs/reach-plan-2026-11.md), and the two
  // that approached the owner, vetted.host and myslop.shop (1 December 2026)
  ['directory', ['alternativeto.net', 'saashub.com', 'producthunt.com', 'pwa.directory', 'pwastore.io', 'store.app', 'vetted.host', 'myslop.shop']],
  // the Norwegian news sites a pitch would go to (the same plan)
  ['press', ['kode24.no', 'tu.no', 'aftenposten.no']],
  ['search', ['bing.com', 'duckduckgo.com', 'ecosia.org', 'startpage.com', 'search.brave.com', 'qwant.com', 'search.yahoo.com', 'm.baidu.com', 'kagi.com', 'ya.ru', 'search.naver.com', 'search.seznam.cz']]
];

/**
 * Search engines whose search is the domain's own root: Google on its
 * country domains (google.com, www.google.no, google.co.uk), Yandex, Baidu
 * and Seznam. The root only, so Google's Docs, Sites, Groups or Classroom
 * are another site, and its chat and mail are named above. A link that
 * Gmail or Docs passes through Google's redirect arrives from www.google
 * and reads as search: the browser says no more than that.
 */
const SEARCH_ROOTS = /^(?:www\.)?(?:google\.(?:com?\.)?[a-z]{2,3}|yandex\.(?:ru|com|com\.tr|by|kz|uz)|baidu\.com|seznam\.cz)$/;

/**
 * Android's apps name themselves as android-app://<package>: the apps of
 * the services named above, and the phone's own messages apps, which a
 * share menu hands a link to as often as a chat app. sudokUI's own app
 * from Google Play, android-app://app.sudokui, has no word: its opening
 * is no landing at all (openedByPlayApp)
 */
const FROM_APPS: [LandingFrom, string[]][] = [
  ['search', ['com.google.android.googlequicksearchbox']],
  ['mail', ['com.google.android.gm', 'com.microsoft.office.outlook', 'ch.protonmail.android', 'com.yahoo.mobile.client.android.mail']],
  ['reddit', ['com.reddit.frontpage']],
  ['facebook', ['com.facebook.katana', 'com.facebook.lite']],
  ['discord', ['com.discord']],
  ['youtube', ['com.google.android.youtube']],
  [
    'social',
    [
      'com.twitter.android',
      'com.linkedin.android',
      'com.instagram.android',
      'com.instagram.barcelona',
      'xyz.blueskyweb.app',
      'com.zhiliaoapp.musically',
      'com.pinterest',
      'com.tumblr'
    ]
  ],
  // Mastodon's own app and Tusky; Jerboa, Lemmy's
  ['fediverse', ['org.joinmastodon.android', 'com.keylesspalace.tusky', 'com.jerboa']],
  [
    'chat',
    [
      'com.whatsapp',
      'com.whatsapp.w4b',
      'org.telegram.messenger',
      'com.facebook.orca',
      'com.slack',
      'org.thoughtcrime.securesms',
      'com.microsoft.teams',
      'com.google.android.apps.dynamite',
      'com.snapchat.android',
      'com.google.android.apps.messaging',
      'com.samsung.android.messaging'
    ]
  ]
];

/**
 * The word for a referrer, as landings are counted (LANDING_FROM). A
 * referrer is usually a site's origin, but a site can send its whole
 * address, query and all: only the host, or an app's package, is read.
 */
export function landingFrom(referer: string | null): LandingFrom {
  if (!referer) return 'none';
  let url: URL;
  try {
    url = new URL(referer);
  } catch {
    // an unreadable referrer is no referrer, as isLanding reads it
    return 'none';
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (url.protocol === 'android-app:') return FROM_APPS.find(([, apps]) => apps.includes(host))?.[0] ?? 'other';
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'other';
  for (const [word, hosts] of FROM_HOSTS) {
    if (hostIn(host, hosts)) return word;
  }
  return SEARCH_ROOTS.test(host) ? 'search' : 'other';
}

/** the one parameter read from a landing's address: its utm_source, trimmed and in lower case; '' when there is none or the address cannot be read */
function sourceTag(address: string): string {
  try {
    return (new URL(address).searchParams.get('utm_source') ?? '').trim().toLowerCase();
  } catch {
    return '';
  }
}

/**
 * True when the address a landing asked for carries the tag an AI
 * assistant puts on the links it gives, utm_source naming one of the
 * assistants of `ai` by its host (ChatGPT's is utm_source=chatgpt.com).
 * That one parameter is the only thing read from the address for the
 * word, and nothing of it is kept.
 */
export function assistantTagged(address: string): boolean {
  const tag = sourceTag(address);
  return !!tag && hostIn(tag.replace(/\.$/, ''), AI_HOSTS);
}

/**
 * Which of our own tags (LINK_TAGS) the address a landing asked for
 * carries in utm_source, in any case and with any spaces around it; a
 * video's tag (VIDEOS) is `youtube`; null for none, and for any other
 * value, which is ignored. That one parameter is the only thing read from
 * the address for the word, and nothing of it is kept but the word and a
 * video's short name (landingVideo).
 */
export function linkTag(address: string): LinkTag | null {
  const tag = sourceTag(address);
  if ((LINK_TAGS as readonly string[]).includes(tag)) return tag as LinkTag;
  return linkVideo(address) ? 'youtube' : null;
}

/** which of our own videos (VIDEOS) the same parameter names, in any case and with any spaces around it; null for none, and for any other value, youtube-anything too */
export function linkVideo(address: string): Video | null {
  const tag = sourceTag(address);
  return VIDEOS.find((video) => videoTag(video) === tag) ?? null;
}

/**
 * True when a referrer names only the Android app that opened the link
 * (android-app://<package>), not a page: the app a link was tapped or
 * scanned in, such as the Google app that hosts Google Lens or a phone
 * maker's camera, which opens a link in a Custom Tab that names it
 */
function appReferrer(referer: string): boolean {
  try {
    return new URL(referer).protocol === 'android-app:';
  } catch {
    return false;
  }
}

/**
 * The word for a landing: its referrer's (landingFrom). Assistants often
 * send none, so a landing with no referrer whose link an assistant tagged
 * (assistantTagged) is `ai`; one with no referrer whose link carries one
 * of our own tags (linkTag: `poster` on a QR code, `chat` on a link
 * posted in a chat, `reddit` on our ads on Reddit, `facebook` on a post
 * on Facebook, and so on) is that tag's word; any other keeps the
 * referrer's word. The same goes when the referrer names only an Android app: that
 * is the app that opened the link, not the place it was shared, and an
 * Android phone that scans a poster's code with Google Lens or its own
 * camera can name the scanning app. A web referrer (a site's address)
 * always decides, and so does one the server cannot read (`none`), tag
 * or not; which of our own videos a link from YouTube stood under is read
 * apart (landingVideo).
 */
export function landingWord(request: Request): LandingFrom {
  const referer = request.headers.get('referer');
  const word = landingFrom(referer);
  if (referer && !appReferrer(referer)) return word;
  return assistantTagged(request.url) ? 'ai' : (linkTag(request.url) ?? word);
}

/**
 * Which of our own videos on YouTube a landing's link stood under, or null.
 * Only for a landing whose word is `youtube`, whichever gave the word: with
 * YouTube's address as the referrer the address decides the word, and the
 * link's tag may still say which video. The same link opened from another
 * site (reddit.com) is that site's word and no video
 */
export const landingVideo = (request: Request, word: LandingFrom): Video | null => (word === 'youtube' ? linkVideo(request.url) : null);

/**
 * Which page a landing was on, in the point's source slot: a puzzle's
 * share address, a daily's, one of the app's three home pages, a door of
 * the advent calendar's address (/advent/<year>/<door>), or the advent
 * calendar's public page in one of its three languages (worker/index.ts,
 * CALENDAR_PATHS)
 */
export const LANDING_SLOTS = ['p', 'daily', 'home', 'advent', 'calendar'] as const;
export type LandingSlot = (typeof LANDING_SLOTS)[number];

/**
 * Counts a landing on a share page or a home page when the request is one
 * (isLanding): a `landing` point with the band the page knows (a home
 * page knows none), which page it was (LANDING_SLOTS) in the source slot,
 * the Worker's version, the country and where it came from (landingWord);
 * then, in the sixth blob, which of our own videos (landingVideo), and for
 * a door's address which door, in the seventh. A landing with neither
 * keeps its five blobs, and a door's with no video its empty sixth.
 * True when a point was written.
 */
export function countLanding(dataset: AnalyticsEngineLike | null | undefined, request: Request, slot: LandingSlot, level?: Level, door?: number): boolean {
  if (!dataset || !isLanding(request)) return false;
  try {
    const word = landingWord(request);
    const video = landingVideo(request, word);
    const blobs = [level ?? '', slot, WORKER_VERSION, countryOf(request), word];
    if (video) blobs.push(video);
    // a door's address says which door, in the seventh place, as a door's play line does
    if (slot === 'advent' && door && Number.isInteger(door) && door >= 1 && door <= DOOR_MAX) blobs.push(...(video ? [] : ['']), String(door));
    dataset.writeDataPoint({
      indexes: ['landing'],
      blobs,
      doubles: [0, 1, 0, 0, 0, 0]
    });
    return true;
  } catch {
    // a count is never worth an error on the page
    return false;
  }
}

// ---- the route --------------------------------------------------------------------

const rateLimited = makeRateLimiter(RATE_LIMIT);
const extrasLimited = makeRateLimiter(EXTRA_RATE_LIMIT);

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }
  });

export interface TelemetryOptions {
  /** the clock, for tests */
  now?: () => Date;
  /** the country the request came from; read from the request (countryOf) when not given */
  country?: string;
}

/**
 * Answers a telemetry request, or returns null when the address is not
 * /api/t. Without a dataset (no binding) the route answers 503 and the
 * app drops or keeps its events as it would for any failure. Nothing is
 * written from a body that is refused.
 */
export async function handleTelemetry(request: Request, dataset: AnalyticsEngineLike | null, options: TelemetryOptions = {}): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== API_PATH) return null;
  if (request.method !== 'POST') return json({ error: 'method' }, 405, { allow: 'POST' });
  const now = options.now ? options.now() : new Date();
  // every request spends one of an address's two budgets, and past it is
  // answered 429 before anything else: a request with only shares and
  // ratings checked spends its own (EXTRA_RATE_LIMIT), any other the
  // games' (RATE_LIMIT), so the one never shuts out the other
  const address = request.headers.get('cf-connecting-ip');
  const tooMany = () => json({ error: 'too many' }, 429, { 'retry-after': '600' });
  const games = (answer: Response) => (rateLimited(address, now.getTime()) ? tooMany() : answer);
  // a post another site's page made a visitor's browser send is answered
  // as one taken, and nothing is written: the app's own is same-origin and
  // JSON (a browser that does not send Sec-Fetch-Site is let through). A
  // page elsewhere cannot send JSON without asking first, which it is
  // refused, so it is left with text/plain, refused here
  const site = request.headers.get('sec-fetch-site');
  const type = request.headers.get('content-type') ?? '';
  if ((site !== null && site !== 'same-origin') || !/^application\/json\b/i.test(type)) return games(new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } }));
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > BODY_MAX) return games(json({ error: 'too large' }, 413));
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > BODY_MAX) return games(json({ error: 'too large' }, 413));
    body = JSON.parse(text);
  } catch {
    return games(json({ error: 'a JSON list of events is expected' }, 400));
  }
  const events = checkBatch(body);
  if (!events) return games(json({ error: 'a JSON list of events is expected' }, 400));
  const extrasOnly = events.every((e) => EXTRA_EVENTS.includes(e.event));
  if ((extrasOnly ? extrasLimited : rateLimited)(address, now.getTime())) return tooMany();
  // a crawler that runs the app's script, a headless browser or an audit
  // tool plays no game: its lines are taken and not written, so it learns
  // nothing from the answer
  if (!isPersonAgent(request.headers.get('user-agent') ?? '')) return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  if (!dataset) return json({ error: 'unavailable' }, 503, { 'retry-after': '600' });
  try {
    writeBatch(dataset, events, options.country ?? countryOf(request));
  } catch {
    return json({ error: 'unavailable' }, 503, { 'retry-after': '600' });
  }
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}
