/**
 * Counting plays (docs/online-goals.md, phase 3), the Worker's side: the
 * telemetry route (worker/telemetry.ts) with its closed list, its folding
 * of a batch into points, the rate limit and nothing written from a
 * refused body; the landing count of the share pages; the dashboard's
 * arithmetic and page (worker/admin.ts), with a stand-in for the SQL API
 * and a signed Access token (tests/accessToken.ts);
 * and the privacy page in every language (src/content/privacy.ts).
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { createRequire } from 'node:module';
import {
  handleTelemetry,
  checkEvent,
  checkBatch,
  fold,
  pointOf,
  HELPED,
  ALONE,
  memoryEvents,
  countLanding,
  isLanding,
  isPersonAgent,
  landingFrom,
  landingWord,
  assistantTagged,
  linkTag,
  linkVideo,
  landingVideo,
  videoTag,
  LINK_TAGS,
  VIDEOS,
  LANDING_FROM,
  LANDING_SLOTS,
  PLAY_KINDS,
  PLAY_LANGS,
  RATINGS_SHOWN,
  CHOSEN_HOW,
  SHARE_KINDS,
  SHARE_VIAS,
  BATCH_MAX,
  POINTS_MAX,
  BODY_MAX,
  RATE_LIMIT,
  EXTRA_RATE_LIMIT,
  SOURCES,
  RATED_SOURCES,
  EXTRA_EVENTS,
  APP_EVENTS,
  EVENT_NAMES,
  DOOR_SHARES,
  openedByPlayApp,
  TelemetryEvent
} from '../worker/telemetry';
import { PLAY_PACKAGE, PLAY_START } from '../src/content/googlePlay';
import { levelsQuery, timesQuery, countriesQuery, versionsQuery, hoursQuery, landingDaysQuery } from '../worker/adminMore';
import { youtubeQuery } from '../worker/adminYoutube';
import { chosenQuery } from '../worker/adminChosen';
import { CREATE_GAME_DAYS, gameDaysQuery } from '../worker/gameDays';
import {
  handleAdmin,
  dashboardChecks,
  adventSql,
  adminQuery,
  rowsOf,
  metricsOf,
  renderAdmin,
  sqlApi,
  DATASET,
  Row,
  ADMIN_PATH,
  dailySent,
  dailySentTable,
  adventYearOn,
  adventPhase,
  adventQuery,
  adventRowsOf,
  adventOf,
  adventTimes,
  adventSection,
  adventFor,
  gameDaysOf,
  type AdventRow
} from '../worker/admin';
import { adventNo } from '../src/content/advent';
import { headingHtml } from '../src/content/softHyphens';
import { readAppLink } from '../src/content/share';
import { encodePosition, readPosition, type CellState } from '../src/state/gameStore';
import { handleRequest, Env, SHARE_TEMPLATE, HOME_PATHS, CALENDAR_PATHS } from '../worker/index';
import { ACCESS_HEADER, type AccessKeys } from '../worker/access';
import { ACCESS_SECRETS, certsEndpoint, claimsAt, keysOver, signer, type Signer } from './accessToken';
import template from '../index.html?raw';
import { ALL_TECHS, LEVELS, PRACTICE_TECHS } from '../src/engine/ratings';
import { BUCKET_MAX, statsFromHistogram } from '../src/content/dailies';
import dailies from '../src/content/dailies.json';
import type { Daily } from '../src/content/dailies';
import { PRIVACY, PRIVACY_URL } from '../src/content/privacy';
import NB from '../src/content/locales/ui.nb';
import ES from '../src/content/locales/ui.es';
import nbLearn from '../src/content/locales/nb';
import esLearn from '../src/content/locales/es';
import { buildLearnPages, buildSitemap, SITE as PAGES_SITE } from '../src/content/learnPages';
import { STATIC_ROUTES, ADVENT_URLS } from '../src/content/staticRoutes';
import { HOME_LANGS } from '../src/content/home';
import { NOTES_KEPT } from '../src/state/ratingHistory';
import { version } from '../package.json';
import { readFileSync } from 'node:fs';

const SITE = 'https://sudokui.app';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const DAILY = (dailies as Daily[])[10];

const good = (over: Record<string, unknown> = {}) => ({
  event: 'completed',
  band: 'Hard',
  bucket: 36,
  standalone: false,
  version: '1.0.0',
  source: 'tab',
  ...over
});
/** a share line, as the app sends one (src/state/telemetry.ts, shared) */
const shared = (over: Record<string, unknown> = {}) => ({
  event: 'shared',
  band: 'Hard',
  bucket: 0,
  standalone: false,
  version: '1.0.0',
  source: 'tab',
  what: 'challenge',
  via: 'copy',
  ...over
});
/** a rating checked in the Import dialog, as the app sends one (src/state/telemetry.ts, rated) */
const rated = (over: Record<string, unknown> = {}) => ({
  event: 'rated',
  band: 'Hard',
  bucket: 0,
  standalone: false,
  version: '1.0.0',
  source: 'tab',
  ...over
});
/** a person's browser: the route writes only what one sends (isPersonAgent) */
const ROUTE_BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${SITE}/api/t`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': ROUTE_BROWSER, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });

/** the dashboard's five further queries, in the order it asks them (worker/adminMore.ts) */
/** the five further tables' queries (worker/adminMore.ts), then the landings by word's, the visits from YouTube (worker/adminYoutube.ts) and the ratings shown and puzzles chosen (worker/adminChosen.ts) */
const MORE_QUERIES = () => [levelsQuery(), timesQuery(), countriesQuery(), versionsQuery(), hoursQuery(), landingDaysQuery(), youtubeQuery(), chosenQuery()];

describe('a solve says whether help was used', () => {
  const solve = (over: Record<string, unknown> = {}) => good({ kind: 'practice', lang: 'en', ...over });

  it('is taken as yes or no on a solve with its kind, and on nothing else', () => {
    expect(checkEvent(solve({ assisted: true }))).toMatchObject({ event: 'completed', kind: 'practice', assisted: true });
    expect(checkEvent(solve({ assisted: false }))).toMatchObject({ assisted: false });
    // a solve that does not say is still taken, and says nothing
    expect(checkEvent(solve())).not.toHaveProperty('assisted');
    // anything but yes or no, a start, a share, and a line with no kind are refused
    for (const assisted of ['yes', 1, null, 'hint']) expect(checkEvent(solve({ assisted })), String(assisted)).toBeNull();
    expect(checkEvent(solve({ event: 'started', bucket: 0, assisted: false }))).toBeNull();
    expect(checkEvent(shared({ assisted: false }))).toBeNull();
    expect(checkEvent(good({ assisted: true }))).toBeNull();
  });

  it('goes to the eighth blob, the door\u2019s place left empty for a game that is no door', () => {
    const point = (over: Record<string, unknown>) => pointOf(checkEvent(solve(over))!, 'NO');
    expect(point({ assisted: true }).blobs).toEqual(['Hard', 'tab', '1.0.0', 'NO', 'practice', 'en', '', HELPED]);
    expect(point({ assisted: false }).blobs).toEqual(['Hard', 'tab', '1.0.0', 'NO', 'practice', 'en', '', ALONE]);
    expect(point({ kind: 'advent', door: 5, assisted: false }).blobs).toEqual(['Hard', 'tab', '1.0.0', 'NO', 'advent', 'en', '5', ALONE]);
    // a solve that does not say keeps its six blobs, and a door's its seven
    expect(point({}).blobs).toHaveLength(6);
    expect(point({ kind: 'advent', door: 5 }).blobs).toHaveLength(7);
    // a helped solve and an unhelped one are two points, two of a kind one
    const events = [solve({ assisted: true }), solve({ assisted: false }), solve({ assisted: false })].map((e) => checkEvent(e)!);
    expect(fold(events, 'NO').map((p) => [p.blobs[7], p.doubles[1]])).toEqual([[HELPED, 1], [ALONE, 2]]);
  });
});

describe('the telemetry route', () => {
  it('answers nothing for other addresses', async () => {
    const events = memoryEvents();
    for (const path of ['/api/t/', '/api/t/x', '/api/daily/5/stats', '/t', '/api/telemetry'])
      expect(await handleTelemetry(new Request(SITE + path, { method: 'POST', body: '[]' }), events), path).toBeNull();
    expect(events.points).toHaveLength(0);
  });

  it('takes a batch and writes one point per distinct event, with a count', async () => {
    const events = memoryEvents();
    const res = (await handleTelemetry(post([good(), good(), good({ event: 'started', bucket: 0 })]), events, { country: 'NO' }))!;
    expect(res.status).toBe(204);
    expect(await res.text()).toBe('');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(events.points).toEqual([
      { indexes: ['completed'], blobs: ['Hard', 'tab', '1.0.0', 'NO'], doubles: [36, 2, 0, 0, 0, 0] },
      { indexes: ['started'], blobs: ['Hard', 'tab', '1.0.0', 'NO'], doubles: [0, 1, 0, 0, 0, 0] }
    ]);
  });

  it('keeps the flags apart, as doubles, and the country from the runtime, never the address', async () => {
    const events = memoryEvents();
    const res = (await handleTelemetry(
      post([good({ standalone: true, source: 'pwa', optin: true, offline: true, returning: true }), good({ optin: true }), good()], { 'cf-connecting-ip': '203.0.113.9' }),
      events
    ))!;
    expect(res.status).toBe(204);
    expect(events.points).toEqual([
      { indexes: ['completed'], blobs: ['Hard', 'pwa', '1.0.0', ''], doubles: [36, 1, 1, 1, 1, 1] },
      { indexes: ['completed'], blobs: ['Hard', 'tab', '1.0.0', ''], doubles: [36, 1, 0, 0, 1, 0] },
      { indexes: ['completed'], blobs: ['Hard', 'tab', '1.0.0', ''], doubles: [36, 1, 0, 0, 0, 0] }
    ]);
    expect(JSON.stringify(events.points)).not.toContain('203.0.113.9');
  });

  it('takes a line from sudokUI’s app from Google Play, its source play, and no source off the list', async () => {
    expect(SOURCES).toEqual(['pwa', 'tab', 'play']);
    const events = memoryEvents();
    const lines = [good({ source: 'play' }), shared({ source: 'play' }), good({ event: 'started', bucket: 0, source: 'play', kind: 'new', lang: 'nb' })];
    const res = (await handleTelemetry(post(lines), events, { country: 'NO' }))!;
    expect(res.status).toBe(204);
    // the source in its slot, as the installed app's and a tab's are; the standalone flag as sent
    expect(events.points.map((p) => [p.indexes[0], p.blobs[1], p.doubles[2]])).toEqual([
      ['completed', 'play', 0],
      ['shared', 'play', 0],
      ['started', 'play', 0]
    ]);
    // the list stays closed: nothing near it is taken
    for (const source of ['Play', 'PLAY', 'play ', 'googleplay', 'twa', 'android', PLAY_PACKAGE, '', 1, null, true]) {
      expect(checkEvent(good({ source })), String(source)).toBeNull();
      expect(checkEvent(shared({ source })), String(source)).toBeNull();
    }
    expect((await handleTelemetry(post([good({ source: 'play' }), good({ source: 'twa' })]), events))!.status).toBe(400);
    expect(events.points).toHaveLength(3);
  });

  it("takes the eight band names an app from before HoDoKu's five sends, and writes each as its level", async () => {
    const events = memoryEvents();
    const old = ['Beginner', 'Easy', 'Medium', 'Tricky', 'Hard', 'Unfair', 'Extreme', 'Nightmare'];
    const res = (await handleTelemetry(post(old.map((band) => good({ band }))), events, { country: 'NO' }))!;
    expect(res.status).toBe(204);
    // identical once read as levels, so the eight fold into five points
    expect(events.points.map((p) => [p.blobs[0], p.doubles[1]])).toEqual([
      ['Easy', 2],
      ['Medium', 1],
      ['Hard', 2],
      ['Unfair', 1],
      ['Extreme', 2]
    ]);
    expect(checkEvent(good({ band: 'Tricky' }))?.band).toBe('Hard');
    expect(checkEvent(good({ band: 'tricky' }))).toBeNull();
    expect(checkEvent(good({ band: 'constructor' }))).toBeNull();
  });

  it('refuses whatever is off the closed list, and writes nothing from a refused body', async () => {
    const events = memoryEvents();
    const refused = async (body: unknown, status = 400) => {
      const res = (await handleTelemetry(post(body), events))!;
      expect(res.status, JSON.stringify(body).slice(0, 80)).toBe(status);
      expect(res.headers.get('content-type')).toContain('json');
    };
    await refused('not json');
    await refused({});
    await refused([]);
    await refused([good({ event: 'solved' })]);
    await refused([good({ event: 'Completed' })]);
    await refused([good({ band: 'Hardest' })]);
    await refused([good({ band: 'hard' })]);
    await refused([good({ bucket: -1 })]);
    await refused([good({ bucket: BUCKET_MAX + 1 })]);
    await refused([good({ bucket: 1.5 })]);
    await refused([good({ bucket: '36' })]);
    await refused([good({ standalone: 'yes' })]);
    await refused([good({ version: '' })]);
    await refused([good({ version: 'x'.repeat(33) })]);
    await refused([good({ version: 'ver sion' })]);
    await refused([good({ source: 'bot' })]);
    await refused([good({ optin: 'yes' })]);
    await refused([good({ offline: 1 })]);
    // nothing rides along: an unknown field is refused, so the list stays closed
    await refused([good({ ip: '203.0.113.9' })]);
    await refused([good({ id: 'abc' })]);
    // a landing is the share route's own: none can be posted
    await refused([good({ event: 'landing', bucket: 0 })]);
    // a share says what and how, from the lists, with no time and none of the opt-in's flags
    await refused([shared({ what: undefined })]);
    await refused([shared({ via: undefined })]);
    await refused([shared({ what: 'link' })]);
    await refused([shared({ what: 'https://sudokui.app/p/x' })]);
    await refused([shared({ via: 'whatsapp' })]);
    await refused([shared({ bucket: 3 })]);
    await refused([shared({ optin: true })]);
    await refused([shared({ offline: true })]);
    await refused([shared({ returning: true })]);
    await refused([shared({ to: 'friend' })]);
    // and a play line carries neither
    await refused([good({ what: 'puzzle' })]);
    await refused([good({ event: 'started', bucket: 0, via: 'copy' })]);
    // one bad event refuses the whole batch
    await refused([good(), good(), good({ band: 'x' })]);
    await refused(Array.from({ length: BATCH_MAX + 1 }, () => good()));
    // a body too big to be a batch is not even read
    await refused([good({ version: 'v' }), { padding: 'x'.repeat(BODY_MAX) }], 413);
    const get = (await handleTelemetry(new Request(`${SITE}/api/t`), events))!;
    expect(get.status).toBe(405);
    expect(events.points).toHaveLength(0);
  });

  it('checks one event and one batch as the route does', () => {
    expect(checkEvent(good())).toEqual({ ...good(), offline: false, optin: false, returning: false });
    for (const band of LEVELS) expect(checkEvent(good({ band }))?.band).toBe(band);
    expect(checkEvent(good({ event: 'landing', bucket: 0 }))).toBeNull();
    for (const what of SHARE_KINDS)
      for (const via of SHARE_VIAS) {
        // a door's line always says its door
        const door = what === 'door' ? { door: 5 } : {};
        expect(checkEvent(shared({ what, via, ...door }))).toEqual({ ...shared({ what, via, ...door }), offline: false, optin: false, returning: false });
      }
    // false flags are what a share line has anyway
    expect(checkEvent(shared({ optin: false, offline: false, returning: false }))).not.toBeNull();
    expect(checkEvent(null)).toBeNull();
    expect(checkEvent([good()])).toBeNull();
    expect(checkBatch([good()])).toHaveLength(1);
    expect(checkBatch(good())).toBeNull();
  });

  it('takes and writes nothing from a post another site made, or one that is not JSON', async () => {
    const events = memoryEvents();
    for (const headers of <Record<string, string>[]>[{ 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }, { 'content-type': 'text/plain;charset=UTF-8' }, { 'content-type': '' }]) {
      expect((await handleTelemetry(post([good()], headers), events))!.status, JSON.stringify(headers)).toBe(204);
    }
    expect(events.points).toHaveLength(0);
    // the app's own: same-origin, or a browser that does not say
    expect((await handleTelemetry(post([good()], { 'sec-fetch-site': 'same-origin' }), events))!.status).toBe(204);
    expect((await handleTelemetry(post([good()]), events))!.status).toBe(204);
    expect(events.points).toHaveLength(2);
    // no more events in one request than the app sends
    expect((await handleTelemetry(post(Array.from({ length: BATCH_MAX + 1 }, () => good())), events))!.status).toBe(400);
    expect(BATCH_MAX).toBe(POINTS_MAX);
  });

  it('folds identical events first, and writes at most the points one invocation may', async () => {
    const events = memoryEvents();
    const same = Array.from({ length: BATCH_MAX }, () => good());
    expect((await handleTelemetry(post(same), events))!.status).toBe(204);
    expect(events.points).toEqual([{ indexes: ['completed'], blobs: ['Hard', 'tab', '1.0.0', ''], doubles: [36, BATCH_MAX, 0, 0, 0, 0] }]);
    // distinct buckets do not fold: the first POINTS_MAX points go, the rest are let go
    const spread = Array.from({ length: BATCH_MAX }, (_, i) => good({ bucket: i }));
    const again = memoryEvents();
    expect((await handleTelemetry(post(spread), again))!.status).toBe(204);
    expect(again.points).toHaveLength(POINTS_MAX);
    expect(again.points.map((p) => p.doubles[0])).toEqual(Array.from({ length: POINTS_MAX }, (_, i) => i));
    expect(fold(spread.map((e) => checkEvent(e)!), 'SE')).toHaveLength(BATCH_MAX);
  });

  it('writes a share as a point with what was shared and how, folded by both', async () => {
    const events = memoryEvents();
    const batch = [shared(), shared(), shared({ via: 'sheet' }), shared({ what: 'daily', band: 'Easy' }), good()];
    expect((await handleTelemetry(post(batch), events, { country: 'NO' }))!.status).toBe(204);
    expect(events.points).toEqual([
      { indexes: ['shared'], blobs: ['Hard', 'tab', '1.0.0', 'NO', 'challenge', 'copy'], doubles: [0, 2, 0, 0, 0, 0] },
      { indexes: ['shared'], blobs: ['Hard', 'tab', '1.0.0', 'NO', 'challenge', 'sheet'], doubles: [0, 1, 0, 0, 0, 0] },
      { indexes: ['shared'], blobs: ['Easy', 'tab', '1.0.0', 'NO', 'daily', 'copy'], doubles: [0, 1, 0, 0, 0, 0] },
      // a play line keeps its four blobs
      { indexes: ['completed'], blobs: ['Hard', 'tab', '1.0.0', 'NO'], doubles: [36, 1, 0, 0, 0, 0] }
    ]);
  });

  it('takes a door’s share with its door, a link or a picture of a door game with its door, and writes the door in the seventh place', async () => {
    expect(SHARE_KINDS).toEqual(['puzzle', 'position', 'challenge', 'daily', 'image', 'door', 'gauge']);
    const events = memoryEvents();
    const batch = [
      shared({ what: 'door', via: 'sheet', band: 'Easy', door: 5 }),
      shared({ what: 'door', via: 'sheet', band: 'Easy', door: 5 }),
      shared({ what: 'door', via: 'copy', band: 'Easy', door: 6 }),
      shared({ what: 'puzzle', via: 'copy', band: 'Easy', door: 5 }),
      shared({ what: 'position', via: 'copy', band: 'Easy', door: 24 }),
      shared({ what: 'image', via: 'save', band: 'Easy', door: 1 }),
      // an older app's door line: a challenge with no door, still taken
      shared({ what: 'challenge', band: 'Easy' }),
      shared({ what: 'puzzle', band: 'Easy' })
    ];
    expect((await handleTelemetry(post(batch), events, { country: 'NO' }))!.status).toBe(204);
    expect(events.points).toEqual([
      { indexes: ['shared'], blobs: ['Easy', 'tab', '1.0.0', 'NO', 'door', 'sheet', '5'], doubles: [0, 2, 0, 0, 0, 0] },
      { indexes: ['shared'], blobs: ['Easy', 'tab', '1.0.0', 'NO', 'door', 'copy', '6'], doubles: [0, 1, 0, 0, 0, 0] },
      { indexes: ['shared'], blobs: ['Easy', 'tab', '1.0.0', 'NO', 'puzzle', 'copy', '5'], doubles: [0, 1, 0, 0, 0, 0] },
      { indexes: ['shared'], blobs: ['Easy', 'tab', '1.0.0', 'NO', 'position', 'copy', '24'], doubles: [0, 1, 0, 0, 0, 0] },
      { indexes: ['shared'], blobs: ['Easy', 'tab', '1.0.0', 'NO', 'image', 'save', '1'], doubles: [0, 1, 0, 0, 0, 0] },
      { indexes: ['shared'], blobs: ['Easy', 'tab', '1.0.0', 'NO', 'challenge', 'copy'], doubles: [0, 1, 0, 0, 0, 0] },
      { indexes: ['shared'], blobs: ['Easy', 'tab', '1.0.0', 'NO', 'puzzle', 'copy'], doubles: [0, 1, 0, 0, 0, 0] }
    ]);
    // refused: a door's line without its door or with one off the calendar, a door on a challenge or a daily's line, a door on a play line that is no door's
    const refusedEvents = memoryEvents();
    for (const body of [
      shared({ what: 'door' }),
      shared({ what: 'door', door: 0 }),
      shared({ what: 'door', door: 25 }),
      shared({ what: 'door', door: 2.5 }),
      shared({ what: 'door', door: '5' }),
      shared({ what: 'image', door: 25 }),
      shared({ what: 'challenge', door: 5 }),
      shared({ what: 'daily', door: 5 }),
      good({ kind: 'new', lang: 'en', door: 5 }),
      good({ door: 5 })
    ]) {
      expect(checkEvent(body), JSON.stringify(body)).toBeNull();
      expect((await handleTelemetry(post([body]), refusedEvents))!.status, JSON.stringify(body)).toBe(400);
    }
    expect(refusedEvents.points).toHaveLength(0);
  });

  it('takes a picture of the rating gauge as a share of its own kind, saved, with no door, and still refuses a kind off the list', async () => {
    expect(SHARE_KINDS).toContain('gauge');
    // a gauge says no door: it is no game's, and the Import dialog's puzzle is not on the board
    expect(DOOR_SHARES).not.toContain('gauge');
    expect(checkEvent(shared({ what: 'gauge', via: 'save', band: 'Extreme' }))).toEqual({ ...shared({ what: 'gauge', via: 'save', band: 'Extreme' }), offline: false, optin: false, returning: false });
    const events = memoryEvents();
    expect((await handleTelemetry(post([shared({ what: 'gauge', via: 'save' }), shared({ what: 'gauge', via: 'save' })]), events, { country: 'NO' }))!.status).toBe(204);
    expect(events.points).toEqual([{ indexes: ['shared'], blobs: ['Hard', 'tab', '1.0.0', 'NO', 'gauge', 'save'], doubles: [0, 2, 0, 0, 0, 0] }]);
    const none = memoryEvents();
    for (const body of [
      shared({ what: 'speedometer', via: 'save' }),
      shared({ what: 'Gauge', via: 'save' }),
      shared({ what: 'gauge', via: 'save', door: 5 }),
      shared({ what: 'gauge', via: 'save', score: 773 }),
      shared({ what: 'gauge', via: 'save', puzzle: EASY }),
      shared({ what: 'gauge', via: 'download' })
    ]) {
      expect(checkEvent(body), JSON.stringify(body)).toBeNull();
      expect((await handleTelemetry(post([body]), none))!.status, JSON.stringify(body)).toBe(400);
    }
    expect(none.points).toHaveLength(0);
  });

  it('takes a rating checked in Import with the level shown, where the app ran and the version, and nothing else', async () => {
    expect(APP_EVENTS).toContain('rated');
    expect(EVENT_NAMES).toContain('rated');
    for (const band of LEVELS)
      for (const source of SOURCES) {
        const line = rated({ band, source, standalone: source === 'pwa' });
        expect(checkEvent(line), JSON.stringify(line)).toEqual({ ...line, offline: false, optin: false, returning: false });
      }
    // nothing else rides along: not the puzzle, not the score, not the site it came from, none of the other lines' fields
    const none = memoryEvents();
    for (const extra of [
      { puzzle: EASY },
      { score: 773 },
      { site: 'fpuzzles' },
      { kind: 'new', lang: 'en' },
      { lang: 'en' },
      { what: 'gauge', via: 'save' },
      { door: 5 },
      { assisted: false },
      { offline: false },
      { optin: false },
      { returning: false },
      { optin: true },
      { bucket: 4 },
      { band: 'x' },
      { band: 773 },
      { source: 'app' },
      { version: 'a version with spaces' },
      { standalone: 'yes' }
    ]) {
      expect(checkEvent(rated(extra)), JSON.stringify(extra)).toBeNull();
      expect((await handleTelemetry(post([rated(extra)]), none))!.status, JSON.stringify(extra)).toBe(400);
    }
    expect(none.points).toHaveLength(0);
    // an event the route does not know is refused as before
    expect(checkEvent(rated({ event: 'rating' }))).toBeNull();
    expect(checkEvent(rated({ event: 'checked' }))).toBeNull();
  });

  it('takes a rating checked on the rating page by one more word for its source, page, on that line alone, and writes it in the source’s place', async () => {
    // the rating page's line (src/ratePage/ratePage.ts, countRated): the same fields as Import's, its source page
    const line = rated({ source: 'page' });
    expect(RATED_SOURCES).toEqual([...SOURCES, 'page']);
    expect(checkEvent(line)).toEqual({ ...line, offline: false, optin: false, returning: false });
    // no start, solve or share says page, and the page's line takes nothing Import's does not
    const none = memoryEvents();
    for (const bad of [
      good({ source: 'page' }),
      good({ event: 'started', bucket: 0, source: 'page' }),
      good({ event: 'started', bucket: 0, source: 'page', kind: 'new', lang: 'en' }),
      shared({ source: 'page' }),
      shared({ what: 'gauge', via: 'save', source: 'page' }),
      rated({ source: 'page', puzzle: EASY }),
      rated({ source: 'page', crux: 'X_WING' }),
      rated({ source: 'page', score: 1348 }),
      rated({ source: 'page', bucket: 1 }),
      rated({ source: 'Page' }),
      rated({ source: 'learn' })
    ]) {
      expect(checkEvent(bad), JSON.stringify(bad)).toBeNull();
      expect((await handleTelemetry(post([bad]), none))!.status, JSON.stringify(bad)).toBe(400);
    }
    expect(none.points).toHaveLength(0);
    // written as Import's are, the source in its own place, where the dashboard tells the two apart
    const events = memoryEvents();
    expect((await handleTelemetry(post([line, line, rated()]), events, { country: 'NO' }))!.status).toBe(204);
    expect(events.points).toEqual([
      { indexes: ['rated'], blobs: ['Hard', 'page', '1.0.0', 'NO', 'Hard'], doubles: [0, 2, 0, 0, 0, 0] },
      { indexes: ['rated'], blobs: ['Hard', 'tab', '1.0.0', 'NO', 'Hard'], doubles: [0, 1, 0, 0, 0, 0] }
    ]);
    // and spends the budget of shares and ratings checked, never the games'
    expect(EXTRA_EVENTS).toContain('rated');
  });

  it('writes a rating checked as a point of its own, the level again in the fifth blob, where the dashboard reads a line\u2019s kind', async () => {
    const events = memoryEvents();
    const batch = [rated(), rated(), rated({ band: 'Easy', source: 'play' }), rated({ band: 'Extreme', source: 'pwa', standalone: true }), good()];
    expect((await handleTelemetry(post(batch), events, { country: 'NO' }))!.status).toBe(204);
    expect(events.points).toEqual([
      { indexes: ['rated'], blobs: ['Hard', 'tab', '1.0.0', 'NO', 'Hard'], doubles: [0, 2, 0, 0, 0, 0] },
      { indexes: ['rated'], blobs: ['Easy', 'play', '1.0.0', 'NO', 'Easy'], doubles: [0, 1, 0, 0, 0, 0] },
      { indexes: ['rated'], blobs: ['Extreme', 'pwa', '1.0.0', 'NO', 'Extreme'], doubles: [0, 1, 1, 0, 0, 0] },
      { indexes: ['completed'], blobs: ['Hard', 'tab', '1.0.0', 'NO'], doubles: [36, 1, 0, 0, 0, 0] }
    ]);
  });

  it('takes a start or a solve with its kind of game and language, from the lists, and writes both', async () => {
    const events = memoryEvents();
    const batch = [
      good({ kind: 'daily', lang: 'nb' }),
      good({ kind: 'daily', lang: 'nb' }),
      good({ event: 'started', bucket: 0, kind: 'practice', lang: 'es' }),
      good({ kind: 'shared', lang: 'en' }),
      // an app from before them sends neither, and is still taken
      good()
    ];
    expect((await handleTelemetry(post(batch), events, { country: 'NO' }))!.status).toBe(204);
    expect(events.points).toEqual([
      { indexes: ['completed'], blobs: ['Hard', 'tab', '1.0.0', 'NO', 'daily', 'nb'], doubles: [36, 2, 0, 0, 0, 0] },
      { indexes: ['started'], blobs: ['Hard', 'tab', '1.0.0', 'NO', 'practice', 'es'], doubles: [0, 1, 0, 0, 0, 0] },
      { indexes: ['completed'], blobs: ['Hard', 'tab', '1.0.0', 'NO', 'shared', 'en'], doubles: [36, 1, 0, 0, 0, 0] },
      { indexes: ['completed'], blobs: ['Hard', 'tab', '1.0.0', 'NO'], doubles: [36, 1, 0, 0, 0, 0] }
    ]);
    for (const kind of PLAY_KINDS)
      for (const lang of PLAY_LANGS) {
        // a door of the advent calendar says which door, as its line must (tests/adventApi.test.ts)
        const door = kind === 'advent' ? { door: 7 } : {};
        expect(checkEvent(good({ kind, lang, ...door }))).toMatchObject({ kind, lang });
        expect(checkEvent(good({ event: 'started', bucket: 0, kind, lang, optin: true, offline: true, returning: true, ...door }))).toMatchObject({ kind, lang });
      }
    expect(checkEvent(good())).not.toHaveProperty('kind');
  });

  it('refuses a kind or a language off the lists, one without the other, and either on a share', async () => {
    const events = memoryEvents();
    for (const body of [
      good({ kind: 'weekly', lang: 'en' }),
      good({ kind: 'Daily', lang: 'en' }),
      good({ kind: 'daily', lang: 'it' }),
      good({ kind: 'daily', lang: 'en-GB' }),
      good({ kind: 'daily', lang: 'NB' }),
      good({ kind: 1, lang: 'en' }),
      good({ kind: 'daily', lang: null }),
      good({ kind: 'daily' }),
      good({ lang: 'nb' }),
      good({ kind: '', lang: '' }),
      good({ kind: 'daily', lang: 'nb', what: 'puzzle' }),
      good({ kind: 'daily', lang: 'nb', country: 'NO' }),
      shared({ kind: 'daily', lang: 'en' }),
      shared({ kind: 'daily' }),
      shared({ lang: 'en' })
    ]) {
      expect(checkEvent(body), JSON.stringify(body)).toBeNull();
      expect((await handleTelemetry(post([body]), events))!.status, JSON.stringify(body)).toBe(400);
    }
    expect(events.points).toHaveLength(0);
  });

  it('answers 503 without a dataset, or with one that fails, and 429 past the rate limit', async () => {
    const none = (await handleTelemetry(post([good()]), null))!;
    expect(none.status).toBe(503);
    expect(none.headers.get('retry-after')).toBe('600');
    const broken = {
      writeDataPoint: () => {
        throw new Error('over the limit');
      }
    };
    expect((await handleTelemetry(post([good()]), broken))!.status).toBe(503);
    // one address, many batches: the counts live in this isolate's memory only
    const events = memoryEvents();
    const ip = { 'cf-connecting-ip': '203.0.113.7' };
    let last = 0;
    for (let i = 0; i < RATE_LIMIT.count + 1; i++) last = (await handleTelemetry(post([good()], ip), events))!.status;
    expect(last).toBe(429);
    expect(events.points).toHaveLength(RATE_LIMIT.count);
    expect((await handleTelemetry(post([good()], { 'cf-connecting-ip': '203.0.113.8' }), events))!.status).toBe(204);
  });

  it("gives shares and ratings checked a budget of their own: a burst of them never shuts out a game's line from the same connection", async () => {
    const events = memoryEvents();
    const ip = { 'cf-connecting-ip': '198.51.100.7' };
    const t0 = new Date('2026-12-09T12:00:00Z').getTime();
    const at = (s: number) => ({ country: 'NO', now: () => new Date(t0 + s * 1000) });
    // a creator checks puzzles' ratings and saves gauges, one request each, through their whole budget
    const statuses: number[] = [];
    for (let i = 0; i < EXTRA_RATE_LIMIT.count; i++) statuses.push((await handleTelemetry(post([i % 3 ? rated() : shared({ what: 'gauge', via: 'save' })], ip), events, at(i * 9)))!.status);
    expect(new Set(statuses)).toEqual(new Set([204]));
    // one more is refused, and written nowhere
    expect((await handleTelemetry(post([rated()], ip), events, at(550)))!.status).toBe(429);
    expect((await handleTelemetry(post([shared()], ip), events, at(551)))!.status).toBe(429);
    expect(events.points.filter((p) => p.indexes[0] !== 'completed')).toHaveLength(EXTRA_RATE_LIMIT.count);
    // someone on the same connection solves a game, and it is counted
    expect((await handleTelemetry(post([good()], ip), events, at(570)))!.status).toBe(204);
    expect(events.points.filter((p) => p.indexes[0] === 'completed')).toHaveLength(1);
    // a request with a game's line among them spends the games' budget, which is still there
    expect((await handleTelemetry(post([rated(), good({ event: 'started', bucket: 0 })], ip), events, at(575)))!.status).toBe(204);
    expect(events.points.filter((p) => p.indexes[0] === 'started')).toHaveLength(1);
    // the other way round: the games' budget spent, a share and a rating checked still go
    const other = { 'cf-connecting-ip': '198.51.100.8' };
    for (let i = 0; i < RATE_LIMIT.count; i++) await handleTelemetry(post([good()], other), events, at(i));
    expect((await handleTelemetry(post([good()], other), events, at(70)))!.status).toBe(429);
    // a body that is not the app's lines spends the games' budget, as every request once did
    expect((await handleTelemetry(post('not json', other), events, at(71)))!.status).toBe(429);
    expect((await handleTelemetry(post([rated()], other), events, at(72)))!.status).toBe(204);
    expect((await handleTelemetry(post([shared()], other), events, at(73)))!.status).toBe(204);
    // and a window later, each budget is whole again
    expect((await handleTelemetry(post([rated()], ip), events, at(601 + 9 * EXTRA_RATE_LIMIT.count)))!.status).toBe(204);
  });
});

/** the static assets as the Worker sees them: share.tpl and a 404 for everything else */
function assets(extra: Partial<Env> = {}): Env {
  return {
    ASSETS: {
      fetch: async (request: Request) => {
        const u = new URL(request.url);
        if (u.pathname === SHARE_TEMPLATE) return new Response(template, { status: 200 });
        return new Response('not found', { status: 404, headers: { 'x-answered-by': 'assets' } });
      }
    },
    ...extra
  };
}

const BROWSER = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1';
const landing = (path: string, headers: Record<string, string> = {}, method = 'GET') =>
  new Request(SITE + path, { method, headers: { 'user-agent': BROWSER, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', ...headers } });

describe('the landing count', () => {
  it('knows a person arriving from outside the site from everything else', () => {
    expect(isLanding(landing(`/p/${EASY}`))).toBe(true);
    expect(isLanding(landing(`/p/${EASY}`, { referer: 'https://chat.example/room/1' }))).toBe(true);
    // a page fetched ahead of a click is no one arriving yet (the review of the reach batch)
    expect(isLanding(landing(`/p/${EASY}`, { 'sec-purpose': 'prefetch' }))).toBe(false);
    expect(isLanding(landing('/', { 'sec-purpose': 'prefetch;prerender' }))).toBe(false);
    expect(isLanding(landing('/', { purpose: 'prefetch' }))).toBe(false);
    // Safari before 16.4 sends no Sec-Fetch headers; it is a browser all the same
    expect(isLanding(new Request(`${SITE}/p/${EASY}`, { headers: { 'user-agent': BROWSER } }))).toBe(true);
    expect(isLanding(landing(`/p/${EASY}`, { referer: `${SITE}/` }))).toBe(false);
    expect(isLanding(landing(`/p/${EASY}`, { referer: `${SITE}/nb/p/${EASY}` }))).toBe(false);
    expect(isLanding(landing(`/p/${EASY}`, {}, 'HEAD'))).toBe(false);
    expect(isLanding(landing(`/p/${EASY}`, { 'sec-fetch-mode': 'cors' }))).toBe(false);
    expect(isLanding(landing(`/p/${EASY}`, { 'sec-fetch-dest': 'iframe' }))).toBe(false);
    for (const agent of [
      'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
      'WhatsApp/2.23.20.0',
      'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
      'TelegramBot (like TwitterBot)',
      'http.rb/5.1.1 (Mastodon/4.2.0; +https://mastodon.social/)',
      'curl/8.4.0',
      ''
    ])
      expect(isLanding(landing(`/p/${EASY}`, { 'user-agent': agent })), agent).toBe(false);
  });

  it('counts no landing when sudokUI’s app from Google Play opens the site, by its marker or by its own name as the referrer; any other Android app keeps its word', async () => {
    const android = 'Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
    const app = `android-app://${PLAY_PACKAGE}`;
    const opened = (path: string, headers: Record<string, string> = {}) => landing(path, { 'user-agent': android, ...headers });
    // the start address, the app's own name as the referrer, or both; on any page, and with other parameters
    for (const request of [
      opened(PLAY_START),
      opened(PLAY_START, { referer: `${app}/` }),
      opened('/', { referer: app }),
      opened('/', { referer: `${app}/` }),
      opened('/nb/', { referer: 'android-app://APP.SUDOKUI/' }),
      opened(`/p/${EASY}?b=easy&from=play`),
      opened('/?utm_source=reddit&from=play')
    ]) {
      expect(openedByPlayApp(request), request.url).toBe(true);
      expect(isLanding(request), request.url).toBe(false);
    }
    // so a home page, a share page and the calendar's page write nothing for it
    const events = memoryEvents();
    const homes = { ASSETS: { fetch: async (request: Request) => new Response(`home ${new URL(request.url).pathname}`, { status: 200 }) }, EVENTS: events };
    await handleRequest(opened(PLAY_START, { referer: `${app}/` }), homes);
    await handleRequest(opened('/', { referer: `${app}/` }), homes);
    await handleRequest(opened('/es/?from=play'), homes);
    await handleRequest(opened(`/p/${EASY}?from=play`), assets({ EVENTS: events }));
    await handleRequest(opened('/advent/?from=play'), assets({ EVENTS: events }));
    expect(events.points).toHaveLength(0);
    // not the marker, nor the app: another value, another parameter, the marker after the #, a site or another package that looks like it
    for (const request of [
      opened('/?from=playstore'),
      opened('/?from=Play'),
      opened('/?source=play'),
      opened('/#from=play'),
      opened('/', { referer: 'https://app.sudokui/' }),
      opened('/', { referer: 'android-app://app.sudokui.beta/' }),
      opened('/', { referer: 'android-app://com.example.app.sudokui/' })
    ]) {
      expect(openedByPlayApp(request), request.url).toBe(false);
      expect(isLanding(request), request.url).toBe(true);
    }
    // any other Android app keeps its word, and its landing is counted
    expect(landingWord(opened('/', { referer: 'android-app://com.whatsapp/' }))).toBe('chat');
    expect(landingWord(opened('/', { referer: 'android-app://com.example.unknown/' }))).toBe('other');
    await handleRequest(opened('/', { referer: 'android-app://com.whatsapp/' }), homes);
    await handleRequest(opened('/?from=playground', { referer: 'android-app://com.google.android.gm/' }), homes);
    expect(events.points.map((p) => [p.blobs[1], p.blobs[4]])).toEqual([
      ['home', 'chat'],
      ['home', 'mail']
    ]);
  });

  it('writes a landing point from the share route, with the band and which address it was', async () => {
    const events = memoryEvents();
    const env = assets({ EVENTS: events });
    const res = await handleRequest(landing(`/nb/p/${EASY}?b=hard&s=1420`), env);
    expect(res.status).toBe(200);
    expect(events.points).toEqual([{ indexes: ['landing'], blobs: ['Hard', 'p', version, '', 'none'], doubles: [0, 1, 0, 0, 0, 0] }]);
    // a daily's address, with the band from the published list
    await handleRequest(landing(`/daily/${DAILY.date}`), env);
    expect(events.points[1]).toEqual({ indexes: ['landing'], blobs: [DAILY.level, 'daily', version, '', 'none'], doubles: [0, 1, 0, 0, 0, 0] });
    // a link without a band says so
    await handleRequest(landing(`/es/p/${EASY}`), env);
    expect(events.points[2].blobs).toEqual(['', 'p', version, '', 'none']);
    // where it came from is one word, never the address
    const thread = 'http://forum.enjoysudoku.com/viewtopic.php?f=2&t=12345&secret=abc';
    await handleRequest(landing(`/p/${EASY}`, { referer: thread }), env);
    expect(events.points[3].blobs).toEqual(['', 'p', version, '', 'enjoysudoku']);
    expect(JSON.stringify(events.points)).not.toContain('viewtopic');
    expect(JSON.stringify(events.points)).not.toContain('forum.enjoysudoku.com');
    expect(events.points).toHaveLength(4);
  });

  it('turns a referrer into one word of a closed list, and nothing else', () => {
    const cases: [string | null, string][] = [
      [null, 'none'],
      ['', 'none'],
      ['not a url', 'none'],
      ['https://www.google.com/', 'search'],
      ['https://www.google.no/', 'search'],
      ['https://www.google.co.uk/search?q=sudoku', 'search'],
      ['https://google.com.br/', 'search'],
      ['https://www.bing.com/', 'search'],
      ['https://duckduckgo.com/', 'search'],
      ['https://search.yahoo.com/', 'search'],
      ['https://search.brave.com/', 'search'],
      ['android-app://com.google.android.googlequicksearchbox/', 'search'],
      ['https://mail.google.com/', 'mail'],
      ['https://outlook.live.com/', 'mail'],
      ['https://mail.yahoo.com/', 'mail'],
      ['android-app://com.google.android.gm/', 'mail'],
      ['https://gemini.google.com/', 'ai'],
      ['https://chatgpt.com/', 'ai'],
      ['https://www.perplexity.ai/', 'ai'],
      ['https://www.reddit.com/', 'reddit'],
      ['https://old.reddit.com/r/sudoku/', 'reddit'],
      ['https://out.reddit.com/', 'reddit'],
      ['android-app://com.reddit.frontpage/', 'reddit'],
      ['http://forum.enjoysudoku.com/', 'enjoysudoku'],
      ['https://news.ycombinator.com/', 'hackernews'],
      ['https://l.facebook.com/', 'facebook'],
      ['https://m.facebook.com/', 'facebook'],
      ['android-app://com.facebook.katana/', 'facebook'],
      ['https://discord.com/', 'discord'],
      ['https://t.co/', 'social'],
      ['https://x.com/', 'social'],
      ['https://www.linkedin.com/', 'social'],
      ['https://bsky.app/', 'social'],
      ['https://web.whatsapp.com/', 'chat'],
      ['https://web.telegram.org/', 'chat'],
      ['android-app://org.telegram.messenger/', 'chat'],
      ['android-app://com.Slack/', 'chat'],
      ['https://github.com/AImenes/sudokUI', 'github'],
      ['https://www.sudokuwiki.org/', 'sudoku'],
      ['https://sudoku.coach/', 'sudoku'],
      ['https://sudokupad.app/', 'sudoku'],
      ['https://example.com/', 'other'],
      ['https://notgoogle.com/', 'other'],
      ['https://google.evil.example/', 'other'],
      ['https://reddit.com.evil.example/', 'other'],
      ['https://evilreddit.com/', 'other'],
      ['android-app://com.example.unknown/', 'other'],
      ['ftp://github.com/', 'other'],
      ['https://WWW.GOOGLE.COM./', 'search'],
      // a search engine is its search host, not its whole domain
      ['https://chat.google.com/', 'chat'],
      ['https://sites.google.com/view/club', 'other'],
      ['https://groups.google.com/g/rec.puzzles', 'other'],
      ['https://docs.google.com/', 'other'],
      ['https://news.yahoo.com/', 'other'],
      ['https://no.search.yahoo.com/', 'search'],
      ['https://mail.naver.com/', 'mail'],
      ['https://search.naver.com/', 'search'],
      ['https://cafe.naver.com/', 'other'],
      ['https://email.seznam.cz/', 'mail'],
      ['https://www.seznam.cz/', 'search'],
      ['https://tieba.baidu.com/', 'other'],
      ['https://www.baidu.com/', 'search'],
      ['https://yandex.ru/', 'search'],
      ['https://music.yandex.ru/', 'other'],
      // Microsoft 365's own hosts, the mail and the chat; its home is another site
      ['https://outlook.office.com/', 'mail'],
      ['https://outlook.cloud.microsoft/', 'mail'],
      ['https://teams.cloud.microsoft/', 'chat'],
      ['https://m365.cloud.microsoft/', 'other'],
      // the apps of the services named, and the phone's messages apps
      ['android-app://com.google.android.youtube/', 'youtube'],
      ['android-app://com.whatsapp.w4b/', 'chat'],
      ['android-app://com.google.android.apps.dynamite/', 'chat'],
      ['android-app://com.google.android.apps.messaging/', 'chat'],
      ['android-app://com.samsung.android.messaging/', 'chat'],
      ['android-app://com.microsoft.teams/', 'chat'],
      ['android-app://ch.protonmail.android/', 'mail'],
      // a site that sends its whole address: only the host is read
      ['https://www.reddit.com/r/sudoku/comments/abc/title/?utm_source=share', 'reddit'],
      // the directories of apps, Lemmy and Mastodon, the press, and the Norwegian sudoku site
      ['https://alternativeto.net/software/hodoku/', 'directory'],
      ['https://www.saashub.com/', 'directory'],
      ['https://www.producthunt.com/', 'directory'],
      ['https://pwa.directory/', 'directory'],
      ['https://pwastore.io/', 'directory'],
      ['https://store.app/', 'directory'],
      // the two directories that approached the owner (1 December 2026), a subdomain included
      ['https://vetted.host/', 'directory'],
      ['https://www.vetted.host/apps/sudokui', 'directory'],
      ['https://myslop.shop/', 'directory'],
      ['https://www.myslop.shop/p/sudokui?ref=x', 'directory'],
      ['https://notvetted.host/', 'other'],
      ['https://myslop.shop.evil.example/', 'other'],
      ['https://vetted.hosting/', 'other'],
      // the social sites a post goes to: Instagram, Threads, X, LinkedIn, Bluesky
      ['https://l.instagram.com/', 'social'],
      ['https://www.threads.net/', 'social'],
      ['https://www.threads.com/', 'social'],
      ['https://t.co/abc', 'social'],
      ['https://www.linkedin.com/feed/', 'social'],
      ['https://bsky.app/profile/x', 'social'],
      // YouTube, a word of its own since version 2.2.3: every host of its own, its short links, its app on Android
      ['https://www.youtube.com/', 'youtube'],
      ['https://youtube.com/watch?v=qcFPhwcDyj0', 'youtube'],
      ['https://m.youtube.com/', 'youtube'],
      ['https://studio.youtube.com/', 'youtube'],
      ['https://youtu.be/gwS4R4n3wL8', 'youtube'],
      ['https://www.youtu.be/', 'youtube'],
      ['android-app://com.google.android.youtube', 'youtube'],
      ['https://notyoutube.com/', 'other'],
      ['https://youtube.com.evil.example/', 'other'],
      ['https://youtu.be.evil.example/', 'other'],
      ['https://youtube.example/', 'other'],
      ['android-app://com.google.android.youtube.evil/', 'other'],
      ['https://lemmy.world/c/sudoku', 'fediverse'],
      ['https://lemmy.ml/', 'fediverse'],
      ['https://mastodon.social/', 'fediverse'],
      ['https://fosstodon.org/', 'fediverse'],
      ['https://snabelen.no/', 'fediverse'],
      ['android-app://org.joinmastodon.android/', 'fediverse'],
      ['android-app://com.jerboa/', 'fediverse'],
      ['https://www.kode24.no/', 'press'],
      ['https://www.tu.no/artikler/x', 'press'],
      ['https://www.aftenposten.no/', 'press'],
      ['https://www.menneske.no/sudoku/', 'sudoku'],
      ['https://notkode24.no/', 'other'],
      ['https://lemmy.world.evil.example/', 'other'],
      ['https://menu.no/', 'other']
    ];
    for (const [referer, word] of cases) expect(landingFrom(referer), String(referer)).toBe(word);
    // every word is on the list
    for (const [referer] of cases) expect(LANDING_FROM as readonly string[]).toContain(landingFrom(referer));
  });

  it('counts no preview fetch, no click from inside the site, and nothing without a dataset', async () => {
    const events = memoryEvents();
    const env = assets({ EVENTS: events });
    for (const request of [
      landing(`/p/${EASY}`, { referer: `${SITE}/` }),
      landing(`/p/${EASY}`, { 'user-agent': 'facebookexternalhit/1.1' }),
      landing(`/p/${EASY}`, {}, 'HEAD'),
      // not a share address at all
      landing('/learn/')
    ]) {
      await handleRequest(request, env);
    }
    expect(events.points).toHaveLength(0);
    // without the binding the page still renders
    const res = await handleRequest(landing(`/p/${EASY}`), assets());
    expect(res.status).toBe(200);
    expect(countLanding(undefined, landing(`/p/${EASY}`), 'p', 'Hard')).toBe(false);
    // a dataset that throws never costs the page
    const broken = {
      writeDataPoint: () => {
        throw new Error('no');
      }
    };
    expect(countLanding(broken, landing(`/p/${EASY}`), 'p', 'Hard')).toBe(false);
    expect((await handleRequest(landing(`/p/${EASY}`), assets({ EVENTS: broken }))).status).toBe(200);
  });

  /** the assets with the three home pages: each answers with its own file */
  function withHomes(extra: Partial<Env> = {}): Env {
    return {
      ASSETS: {
        fetch: async (request: Request) => {
          const u = new URL(request.url);
          if ((HOME_PATHS as string[]).includes(u.pathname)) return new Response(`home ${u.pathname}`, { status: 200, headers: { 'x-answered-by': 'assets' } });
          return new Response('not found', { status: 404, headers: { 'x-answered-by': 'assets' } });
        }
      },
      ...extra
    };
  }

  it('counts a person arriving at a home page from outside the site, and answers with the page itself', async () => {
    const events = memoryEvents();
    const env = withHomes({ EVENTS: events });
    for (const path of ['/', '/nb/', '/es/']) {
      const res = await handleRequest(landing(path, { referer: 'https://alternativeto.net/software/sudokui/' }), env);
      expect(res.status, path).toBe(200);
      expect(res.headers.get('x-answered-by')).toBe('assets');
      expect(await res.text()).toBe(`home ${path}`);
    }
    expect(events.points).toEqual(
      ['/', '/nb/', '/es/'].map(() => ({ indexes: ['landing'], blobs: ['', 'home', version, '', 'directory'], doubles: [0, 1, 0, 0, 0, 0] }))
    );
    // a query, a campaign's say, is still the home page; with a referrer the word is the referrer's, never the query's
    await handleRequest(landing('/?utm_source=kode24', { referer: 'https://www.kode24.no/artikkel/1' }), env);
    expect(events.points[3].blobs).toEqual(['', 'home', version, '', 'press']);
    await handleRequest(landing('/nb/'), env);
    expect(events.points[4].blobs).toEqual(['', 'home', version, '', 'none']);
    expect(JSON.stringify(events.points)).not.toContain('kode24');
    expect(LANDING_SLOTS).toEqual(['p', 'daily', 'home', 'advent', 'calendar']);
  });

  it('counts a landing with no referrer as ai when an AI assistant tagged its link, reading that one tag and keeping nothing of it', async () => {
    // the tag names an assistant by the hosts of `ai`, a subdomain included, in any case
    for (const tag of ['chatgpt.com', 'ChatGPT.com', 'chat.openai.com', 'perplexity.ai', 'www.perplexity.ai', 'claude.ai', 'gemini.google.com', 'copilot.microsoft.com', 'chatgpt.com.'])
      expect(assistantTagged(`${SITE}/?utm_source=${encodeURIComponent(tag)}`), tag).toBe(true);
    // anything else is no assistant: another source, a lookalike, a host that only contains one, another parameter
    for (const address of [
      `${SITE}/`,
      `${SITE}/?utm_source=`,
      `${SITE}/?utm_source=newsletter`,
      `${SITE}/?utm_source=google.com`,
      `${SITE}/?utm_source=notchatgpt.com`,
      `${SITE}/?utm_source=chatgpt.com.evil.example`,
      `${SITE}/?utm_source=https%3A%2F%2Fchatgpt.com%2F`,
      `${SITE}/?ref=chatgpt.com`,
      `${SITE}/?utm_medium=chatgpt.com`,
      `${SITE}/#utm_source=chatgpt.com`,
      'not an address'
    ])
      expect(assistantTagged(address), address).toBe(false);
    // the word: with no referrer, the tag; with one, the referrer, whatever the tag says
    expect(landingWord(landing('/?utm_source=chatgpt.com'))).toBe('ai');
    expect(landingWord(landing('/?utm_source=newsletter'))).toBe('none');
    expect(landingWord(landing('/?utm_source=chatgpt.com', { referer: 'https://www.reddit.com/' }))).toBe('reddit');
    expect(landingWord(landing('/?utm_source=chatgpt.com', { referer: 'https://unknown.example/' }))).toBe('other');
    expect(landingWord(landing('/', { referer: 'https://chatgpt.com/' }))).toBe('ai');
    // on the home pages and the share addresses alike, and nothing of the address is written
    const events = memoryEvents();
    const env = withHomes({ EVENTS: events });
    await handleRequest(landing('/?utm_source=chatgpt.com'), env);
    await handleRequest(landing('/es/?utm_source=perplexity.ai&utm_medium=referral&utm_campaign=sudoku-tips&q=private'), env);
    expect(events.points).toEqual(
      ['/', '/es/'].map(() => ({ indexes: ['landing'], blobs: ['', 'home', version, '', 'ai'], doubles: [0, 1, 0, 0, 0, 0] }))
    );
    const shares = memoryEvents();
    await handleRequest(landing(`/nb/p/${EASY}?b=hard&utm_source=chatgpt.com`), assets({ EVENTS: shares }));
    await handleRequest(landing(`/daily/${DAILY.date}?utm_source=claude.ai`), assets({ EVENTS: shares }));
    expect(shares.points.map((p) => [p.blobs[1], p.blobs[4]])).toEqual([
      ['p', 'ai'],
      ['daily', 'ai']
    ]);
    const written = JSON.stringify([...events.points, ...shares.points]);
    for (const part of ['utm', 'chatgpt', 'perplexity', 'claude', 'referral', 'sudoku-tips', 'private']) expect(written).not.toContain(part);
    // from inside the site no landing is counted, tag or not
    await handleRequest(landing('/?utm_source=chatgpt.com', { referer: `${SITE}/learn/` }), env);
    expect(events.points).toHaveLength(2);
  });

  it('counts a landing with no referrer, or only an Android app’s name, by our own tag, read from utm_source alone; a web referrer still decides, and anything else is ignored', () => {
    // the closed list: every word that names a channel, in the list's order; not none, search, ai or other
    expect(LINK_TAGS).toEqual(['reddit', 'enjoysudoku', 'hackernews', 'facebook', 'discord', 'youtube', 'social', 'chat', 'mail', 'github', 'sudoku', 'directory', 'fediverse', 'press', 'poster']);
    expect(LANDING_FROM.filter((w) => !(LINK_TAGS as readonly string[]).includes(w))).toEqual(['none', 'search', 'ai', 'other']);
    for (const tag of LINK_TAGS) {
      // each tag is a word of the closed list, and gives that word
      expect(LANDING_FROM as readonly string[]).toContain(tag);
      expect(linkTag(`${SITE}/?utm_source=${tag}`), tag).toBe(tag);
      // with no referrer, on the home page, the calendar's page in each language, a door's address and a share address
      for (const path of ['/', '/nb/', '/es/', '/advent/', '/nb/julekalender/', '/es/calendario-de-adviento/', '/advent/2026/8', '/nb/advent/2026/8', `/p/${EASY}`])
        expect(landingWord(landing(`${path}${path.includes('?') ? '&' : '?'}utm_source=${tag}`)), `${tag} ${path}`).toBe(tag);
      expect(landingWord(landing(`/?utm_source=${tag}`, { referer: '' })), tag).toBe(tag);
      // with the other parameters a link tool adds, still the tag
      expect(landingWord(landing(`/?utm_source=${tag}&utm_medium=post&utm_campaign=december`)), tag).toBe(tag);
      // with a referrer that names only the Android app that opened the link, known or not: the tag
      for (const app of ['com.google.android.gm', 'com.google.android.googlequicksearchbox', 'com.whatsapp', 'com.reddit.frontpage', 'com.example.qrscanner'])
        expect(landingWord(landing(`/?utm_source=${tag}`, { referer: `android-app://${app}/` })), `${tag} ${app}`).toBe(tag);
      // with a site's address as the referrer: the site's word, whatever the tag says
      for (const [referer, word] of [
        ['https://www.google.no/', 'search'],
        ['https://unknown.example/', 'other'],
        ['https://chatgpt.com/', 'ai'],
        ['https://l.facebook.com/', 'facebook'],
        ['https://mail.google.com/', 'mail'],
        ['https://www.reddit.com/r/x/', 'reddit'],
        ['https://vetted.host/', 'directory']
      ])
        expect(landingWord(landing(`/?utm_source=${tag}`, { referer })), `${tag} ${referer}`).toBe(word);
      // a referrer the server cannot read decides as none, tag or not
      expect(landingWord(landing(`/?utm_source=${tag}`, { referer: 'not an address' })), tag).toBe('none');
      // in odd case or with spaces around it, still the tag
      for (const odd of [tag.toUpperCase(), tag[0].toUpperCase() + tag.slice(1), ` ${tag}`, `${tag} `, `%20%20${tag.toUpperCase()}%20`, `+${tag}+`, `%09${tag}%0A`])
        expect(linkTag(`${SITE}/?utm_source=${odd}`), `${tag} [${odd}]`).toBe(tag);
      expect(landingWord(landing(`/?utm_source=%20${tag.toUpperCase()}%20`)), tag).toBe(tag);
      // a near miss: ignored, and the word stays none
      for (const miss of [`${tag}s`, `${tag}.`, `${tag}.com`, `x${tag}`, `${tag}-ads`, `${tag.slice(0, 2)}%20${tag.slice(2)}`, `${tag}%2Fx`]) {
        expect(linkTag(`${SITE}/?utm_source=${miss}`), `${tag} [${miss}]`).toBeNull();
        expect(landingWord(landing(`/?utm_source=${miss}`)), `${tag} [${miss}]`).toBe('none');
      }
      // neither another parameter nor the fragment carries it, and no tag is an assistant
      for (const address of [`${SITE}/?via=${tag}`, `${SITE}/?utm_medium=${tag}`, `${SITE}/?utm_campaign=${tag}`, `${SITE}/#utm_source=${tag}`]) expect(linkTag(address), address).toBeNull();
      expect(landingWord(landing(`/#utm_source=${tag}`)), tag).toBe('none');
      expect(assistantTagged(`${SITE}/?utm_source=${tag}`), tag).toBe(false);
    }
    // the poster's QR code, which an Android phone may open naming the app that scanned it: Google Lens
    // opens a scan in the Google app's Custom Tab, which alone reads as search; Lens's own app and a
    // phone maker's camera are apps the list does not know, which alone read as other
    for (const app of ['com.google.android.googlequicksearchbox', 'com.google.ar.lens', 'com.sec.android.app.camera', 'com.example.qrscanner']) {
      expect(landingWord(landing('/nb/julekalender/?utm_source=poster', { referer: `android-app://${app}/` })), app).toBe('poster');
      expect(landingWord(landing('/advent/?utm_source=poster', { referer: `android-app://${app}` })), app).toBe('poster');
    }
    expect(landingWord(landing('/advent/', { referer: 'android-app://com.google.android.googlequicksearchbox/' }))).toBe('search');
    expect(landingWord(landing('/advent/', { referer: 'android-app://com.sec.android.app.camera/' }))).toBe('other');
    // our ads on Reddit: the Reddit app often sends no referrer, or only its own name on Android
    expect(landingWord(landing('/?utm_source=Reddit&utm_campaign=x&rdt_cid=123'))).toBe('reddit');
    expect(landingWord(landing('/?utm_source=reddit', { referer: 'android-app://com.reddit.frontpage/' }))).toBe('reddit');
    // a newsletter's link opened in the Gmail app on Android reads mail with or without the tag; with
    // another channel's tag, the tag
    expect(landingWord(landing('/?utm_source=mail', { referer: 'android-app://com.google.android.gm/' }))).toBe('mail');
    expect(landingWord(landing('/', { referer: 'android-app://com.google.android.gm/' }))).toBe('mail');
    expect(landingWord(landing('/?utm_source=chat', { referer: 'android-app://com.google.android.gm/' }))).toBe('chat');
    // an assistant's tag is still ai, with no referrer or an app's name
    expect(landingWord(landing('/?utm_source=chatgpt.com'))).toBe('ai');
    expect(landingWord(landing('/?utm_source=chatgpt.com', { referer: 'android-app://com.openai.chatgpt/' }))).toBe('ai');
    expect(landingWord(landing('/?utm_source=chatgpt.com', { referer: 'not an address' }))).toBe('none');
    // anything that is not a tag is ignored, and the word stays none, or the app's: the words that
    // are not tags, the names of sites and apps, the usual values of a link tool, a person's name
    for (const value of [
      '',
      'none',
      'other',
      'search',
      'ai',
      'google',
      'email',
      'e-mail',
      'newsletter',
      'fb',
      'facebook.com',
      'reddit.com',
      'twitter',
      'x',
      'instagram',
      'threads',
      'linkedin',
      'youtu.be',
      'youtube-anything',
      'youtubers',
      'bluesky',
      'mastodon',
      'lemmy',
      'hn',
      'producthunt',
      'alternativeto',
      'vetted.host',
      'myslop.shop',
      'kode24',
      'flyer',
      'qr',
      'Anders'
    ]) {
      expect(linkTag(`${SITE}/advent/?utm_source=${value}`), value).toBeNull();
      expect(landingWord(landing(`/advent/?utm_source=${value}`)), value).toBe('none');
      expect(landingWord(landing(`/advent/?utm_source=${value}`, { referer: 'android-app://com.google.android.gm/' })), value).toBe('mail');
    }
    expect(linkTag(`${SITE}/advent/`)).toBeNull();
    expect(linkTag('not an address')).toBeNull();
    // the first utm_source is the one read, as the assistants' tag is
    expect(linkTag(`${SITE}/advent/?utm_source=poster&utm_source=chat`)).toBe('poster');
    expect(linkTag(`${SITE}/advent/?utm_source=newsletter&utm_source=mail`)).toBeNull();
  });

  it('tells our own videos on YouTube apart by further values of the same utm_source, a closed list, and keeps the video only for a landing from YouTube', () => {
    expect(VIDEOS).toEqual(['app', 'rating', 'short', 'lesson']);
    expect(VIDEOS.map(videoTag)).toEqual(['youtube-app', 'youtube-rating', 'youtube-short', 'youtube-lesson']);
    /** the word and the video a landing at the address is counted with */
    const of = (path: string, headers: Record<string, string> = {}) => {
      const request = landing(path, headers);
      const word = landingWord(request);
      return [word, landingVideo(request, word)];
    };
    for (const video of VIDEOS) {
      const tag = videoTag(video);
      // no tag of the list of words: it gives YouTube's
      expect(LINK_TAGS as readonly string[]).not.toContain(tag);
      expect(linkTag(`${SITE}/?utm_source=${tag}`), tag).toBe('youtube');
      expect(linkVideo(`${SITE}/?utm_source=${tag}`), tag).toBe(video);
      // with no referrer, on every page that counts a landing, and with a referrer that names only an app, YouTube's or another
      for (const path of ['/', '/nb/', '/es/', '/de/', '/fr/', '/advent/', '/advent/2026/8', `/p/${EASY}`, `/daily/${DAILY.date}`]) expect(of(`${path}?utm_source=${tag}`), `${tag} ${path}`).toEqual(['youtube', video]);
      for (const app of ['com.google.android.youtube', 'com.whatsapp', 'com.example.browser']) expect(of(`/?utm_source=${tag}`, { referer: `android-app://${app}/` }), `${tag} ${app}`).toEqual(['youtube', video]);
      // from YouTube's own address the address decides the word, and the tag says which video
      for (const referer of ['https://www.youtube.com/', 'https://m.youtube.com/', 'https://youtu.be/']) expect(of(`/?utm_source=${tag}`, { referer }), `${tag} ${referer}`).toEqual(['youtube', video]);
      // from another site it is that site's word, and no video; and so from a referrer the server cannot read
      for (const [referer, word] of [
        ['https://www.reddit.com/', 'reddit'],
        ['https://www.google.com/', 'search'],
        ['https://unknown.example/', 'other'],
        ['not an address', 'none']
      ])
        expect(of(`/?utm_source=${tag}`, { referer }), `${tag} ${referer}`).toEqual([word, null]);
      // in odd case or with spaces around it, still the video
      for (const odd of [tag.toUpperCase(), `YouTube-${video}`, ` ${tag}`, `%20%20${tag}%20`, `+${tag}+`, `%09${tag}%0A`]) expect(of(`/?utm_source=${odd}`), `[${odd}]`).toEqual(['youtube', video]);
      // a near miss is ignored; from YouTube's own address the word stays, with no video
      for (const miss of [`${tag}s`, `${tag}.`, `x${tag}`, `youtube${video}`, `youtube_${video}`, `youtube--${video}`, `youtube-%20${video}`, `${tag}-nb`, `${tag}%2F1`, video]) {
        expect(of(`/?utm_source=${miss}`), `[${miss}]`).toEqual(['none', null]);
        expect(of(`/?utm_source=${miss}`, { referer: 'https://www.youtube.com/' }), `[${miss}]`).toEqual(['youtube', null]);
      }
      // no other parameter names a video, nor does the fragment
      for (const query of [`?utm_campaign=${tag}`, `?utm_campaign=${video}&utm_source=youtube`, `?utm_content=${video}`, `#utm_source=${tag}`]) expect(of(`/${query}`)[1], query).toBeNull();
    }
    // YouTube with no video named: the plain tag, its address, its app
    expect(of('/?utm_source=youtube')).toEqual(['youtube', null]);
    expect(of('/', { referer: 'https://www.youtube.com/' })).toEqual(['youtube', null]);
    expect(of('/', { referer: 'android-app://com.google.android.youtube/' })).toEqual(['youtube', null]);
    // another channel's tag names none, from YouTube's address either
    expect(of('/?utm_source=reddit', { referer: 'https://www.youtube.com/' })).toEqual(['youtube', null]);
    // unknown names, and the names every object has
    for (const value of ['youtube-anything', 'youtube-', 'youtube-constructor', 'youtube-gwS4R4n3wL8', 'youtube-Anders']) {
      expect(of(`/?utm_source=${value}`), value).toEqual(['none', null]);
      expect(linkVideo(`${SITE}/?utm_source=${value}`), value).toBeNull();
    }
    expect(linkVideo('not an address')).toBeNull();
    expect(linkVideo(`${SITE}/`)).toBeNull();
  });

  it('writes the video in the sixth blob, before a door’s seventh, leaves every other landing’s blobs as they were, and writes nothing of the address', async () => {
    const events = memoryEvents();
    const env = withHomes({ EVENTS: events });
    await handleRequest(landing('/?utm_source=YouTube-Rating&utm_campaign=december-film&v=gwS4R4n3wL8'), env);
    await handleRequest(landing('/nb/?utm_source=youtube-app', { referer: 'https://www.youtube.com/watch?v=qcFPhwcDyj0' }), env);
    // YouTube with no video, and a video's link opened from another site or with an unknown name: five blobs, as before
    await handleRequest(landing('/', { referer: 'https://www.youtube.com/' }), env);
    await handleRequest(landing('/?utm_source=youtube-lesson', { referer: 'https://www.reddit.com/' }), env);
    await handleRequest(landing('/?utm_source=youtube-anything'), env);
    expect(events.points).toEqual(
      [
        ['', 'home', version, '', 'youtube', 'rating'],
        ['', 'home', version, '', 'youtube', 'app'],
        ['', 'home', version, '', 'youtube'],
        ['', 'home', version, '', 'reddit'],
        ['', 'home', version, '', 'none']
      ].map((blobs) => ({ indexes: ['landing'], blobs, doubles: [0, 1, 0, 0, 0, 0] }))
    );
    // on a door the video comes before the door, which keeps its place with a video and without
    const doors = memoryEvents();
    const slot = (query: string, headers: Record<string, string> = {}, door: number | undefined = 8) => countLanding(doors, landing(`/advent/2026/8${query}`, headers), 'advent', 'Hard', door);
    expect(slot('?utm_source=youtube-short')).toBe(true);
    slot('', { referer: 'https://www.youtube.com/' });
    slot('?utm_source=youtube-short', { referer: 'https://www.facebook.com/' });
    slot('?utm_source=youtube-short', {}, 25);
    expect(doors.points.map((p) => p.blobs)).toEqual([
      ['Hard', 'advent', version, '', 'youtube', 'short', '8'],
      ['Hard', 'advent', version, '', 'youtube', '', '8'],
      ['Hard', 'advent', version, '', 'facebook', '', '8'],
      ['Hard', 'advent', version, '', 'youtube', 'short']
    ]);
    const shares = memoryEvents();
    await handleRequest(landing(`/p/${EASY}?b=easy&utm_source=youtube-lesson`), assets({ EVENTS: shares }));
    expect(shares.points[0].blobs).toEqual(['Easy', 'p', version, '', 'youtube', 'lesson']);
    const written = JSON.stringify([...events.points, ...doors.points, ...shares.points]);
    for (const part of ['utm', 'youtube-', 'YouTube-', 'Rating', 'december', 'film', 'gwS4', 'qcFP', 'anything', 'watch']) expect(written).not.toContain(part);
  });

  it('reads a position link’s tag only before its #s= (docs/link-tags.md), where the position still loads; after it, the tag is in the fragment, which the browser never sends', () => {
    const cells: CellState[] = [...EASY].map((c) => (c === '.' ? { given: false, value: 0, corner: 0, center: 0b101, excluded: 0, colors: [] } : { given: true, value: Number(c), corner: 0, center: 0, excluded: 0, colors: [] }));
    const position = encodePosition(cells, false);
    /** whether the app opens the link's position, entries and marks */
    const loads = (address: string) => {
      const link = readAppLink(new URL(address));
      return !!link?.position && !('refused' in readPosition(link.position));
    };
    /** the word the server gives the landing: the browser sends the address without its fragment */
    const word = (address: string) => landingWord(landing(address.slice(SITE.length).split('#')[0]));
    expect(loads(`${SITE}/p/${EASY}#s=${position}`)).toBe(true);
    for (const tag of LINK_TAGS) {
      // the tag before the #, the doc's way: the tag's word, and the position as shared
      for (const address of [`${SITE}/p/${EASY}?utm_source=${tag}#s=${position}`, `${SITE}/p/${EASY}?b=easy&utm_source=${tag}#s=${position}`]) {
        expect(loads(address), address).toBe(true);
        expect(linkTag(address), address).toBe(tag);
        expect(word(address), address).toBe(tag);
      }
      // stuck on the end: the tag goes into the position, which cannot be read, and the server never sees it
      const end = `${SITE}/p/${EASY}#s=${position}?utm_source=${tag}`;
      expect(loads(end), end).toBe(false);
      expect(linkTag(end), end).toBeNull();
      expect(word(end), end).toBe('none');
      // after an & in the fragment: the position loads, but the tag is still not sent
      const fragment = `${SITE}/p/${EASY}?b=easy#s=${position}&utm_source=${tag}`;
      expect(loads(fragment), fragment).toBe(true);
      expect(linkTag(fragment), fragment).toBeNull();
      expect(word(fragment), fragment).toBe('none');
    }
  });

  it('writes only the tag’s word for a tagged landing, and nothing of the address', async () => {
    const events = memoryEvents();
    const env = withHomes({ EVENTS: events });
    await handleRequest(landing('/?utm_source=Mail&utm_medium=email&utm_campaign=december-newsletter&q=private'), env);
    await handleRequest(landing('/es/?utm_source=social', { referer: 'android-app://com.instagram.android/' }), env);
    await handleRequest(landing('/nb/?utm_source=directory', { referer: 'https://www.vetted.host/apps/sudokui' }), env);
    await handleRequest(landing('/?utm_source=facebook', { referer: 'https://www.google.com/' }), env);
    expect(events.points.map((p) => p.blobs)).toEqual([
      ['', 'home', version, '', 'mail'],
      ['', 'home', version, '', 'social'],
      ['', 'home', version, '', 'directory'],
      ['', 'home', version, '', 'search']
    ]);
    const shares = memoryEvents();
    await handleRequest(landing(`/p/${EASY}?utm_source=discord`), assets({ EVENTS: shares }));
    await handleRequest(landing(`/daily/${DAILY.date}?utm_source=HackerNews`), assets({ EVENTS: shares }));
    expect(shares.points.map((p) => [p.blobs[1], p.blobs[4]])).toEqual([
      ['p', 'discord'],
      ['daily', 'hackernews']
    ]);
    const written = JSON.stringify([...events.points, ...shares.points]);
    for (const part of ['utm', 'Mail', 'email', 'december', 'newsletter', 'private', 'instagram', 'vetted', 'sudokui', 'google', 'HackerNews']) expect(written).not.toContain(part);
  });

  it('counts no home landing from the site itself, from a robot or a preview, for a fetch that is no visit, or on another page', async () => {
    const events = memoryEvents();
    const env = withHomes({ EVENTS: events });
    for (const request of [
      // a click from inside the site: a Learn page, the privacy page, a share page, the other language
      landing('/', { referer: `${SITE}/learn/x-wing/` }),
      landing('/nb/', { referer: `${SITE}/` }),
      landing('/es/', { referer: `${SITE}/es/privacy/` }),
      // robots, preview fetchers and audit tools
      landing('/', { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }),
      landing('/', { 'user-agent': 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)' }),
      landing('/nb/', { 'user-agent': 'facebookexternalhit/1.1' }),
      landing('/es/', { 'user-agent': 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)' }),
      landing('/', { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/141.0.0.0 Safari/537.36' }),
      landing('/', { 'user-agent': 'curl/8.4.0' }),
      landing('/', { 'user-agent': '' }),
      // not a visit: a HEAD, a script's fetch, a frame, the service worker storing the page
      landing('/', {}, 'HEAD'),
      landing('/', { 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' }),
      landing('/', { 'sec-fetch-dest': 'iframe' }),
      landing('/', { 'sec-fetch-mode': 'same-origin', 'sec-fetch-dest': 'empty', referer: `${SITE}/sw.js` }),
      // other pages: no home, and not one the Worker counts
      landing('/nb'),
      landing('/index.html'),
      landing('/learn/'),
      landing('/privacy/'),
      landing('/it/')
    ]) {
      await handleRequest(request, env);
    }
    expect(events.points).toHaveLength(0);
    // without the binding, or with one that fails, the page is still the page
    expect(await (await handleRequest(landing('/'), withHomes())).text()).toBe('home /');
    const broken = {
      writeDataPoint: () => {
        throw new Error('no');
      }
    };
    expect(await (await handleRequest(landing('/es/'), withHomes({ EVENTS: broken }))).text()).toBe('home /es/');
  });

  it('is sent the five home pages first by wrangler.jsonc, and only those besides its own paths', () => {
    // the comments are // lines; the strings hold no //
    const config = JSON.parse(
      new TextDecoder()
        .decode(readFileSync('wrangler.jsonc'))
        .split('\n')
        .filter((line) => !line.trim().startsWith('//'))
        .join('\n')
    ) as { assets: { run_worker_first: string[] } };
    const first = config.assets.run_worker_first;
    for (const path of HOME_PATHS) expect(first, path).toContain(path);
    expect(HOME_PATHS).toEqual(['/', '/nb/', '/es/', '/de/', '/fr/']);
    // no pattern that would send every page through the Worker
    expect(first).not.toContain('/*');
    // the home pages and the advent calendar's public page in the other
    // languages, exactly; the English one, /advent/, is under /advent/*
    expect(first.filter((p) => !p.includes('*') && p.endsWith('/'))).toEqual([
      ...HOME_PATHS,
      '/nb/julekalender/',
      '/es/calendario-de-adviento/',
      '/de/adventskalender/',
      '/fr/calendrier-de-l-avent/'
    ]);
    const matches = (pattern: string, path: string) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(path);
    expect(CALENDAR_PATHS).toEqual(['/advent/', '/nb/julekalender/', '/es/calendario-de-adviento/', '/de/adventskalender/', '/fr/calendrier-de-l-avent/']);
    for (const path of CALENDAR_PATHS) expect(first.some((p) => matches(p, path)), path).toBe(true);
  });

  it('answers the telemetry route from the Worker as a whole, before the assets', async () => {
    const events = memoryEvents();
    const res = await handleRequest(post([good()]), assets({ EVENTS: events }));
    expect(res.status).toBe(204);
    expect(events.points).toHaveLength(1);
    expect((await handleRequest(post([good()]), assets())).status).toBe(503);
  });
});

describe('the dashboard', () => {
  const NOW = () => new Date('2026-10-13T12:00:00Z');
  const row = (day: string, event: string, source: string, over: Partial<Row> = {}): Row => ({
    day: `${day} 00:00:00`,
    event,
    source,
    kind: '',
    via: '',
    n: 0,
    standalone: 0,
    offline: 0,
    optin: 0,
    optin_offline: 0,
    optin_returning: 0,
    ...over
  });
  const ROWS: Row[] = [
    row('2026-10-12', 'started', 'tab', { n: 10, optin: 4, optin_returning: 1 }),
    row('2026-10-12', 'completed', 'tab', { n: 6, standalone: 3, offline: 1, optin: 2, optin_offline: 1 }),
    row('2026-10-12', 'landing', 'p', { n: 3, kind: 'enjoysudoku' }),
    row('2026-10-12', 'landing', 'daily', { n: 2, kind: 'none' }),
    row('2026-10-11', 'shared', 'tab', { n: 2, kind: 'challenge', via: 'sheet' }),
    row('2026-10-11', 'shared', 'tab', { n: 1, kind: 'challenge', via: 'copy' }),
    row('2026-10-12', 'shared', 'pwa', { n: 1, kind: 'position', via: 'copy' }),
    row('2026-10-01', 'completed', 'pwa', { n: 4, standalone: 4 }),
    // a landing counted before where it came from was kept
    row('2026-10-01', 'landing', 'p', { n: 1 }),
    // out of the window
    row('2026-09-01', 'completed', 'tab', { n: 100 }),
    // today so far
    row('2026-10-13', 'completed', 'tab', { n: 1 })
  ];
  const secrets = { ADMIN_ACCOUNT_ID: 'acc0unt1d', ADMIN_TOKEN: 's3cret-token', ...ACCESS_SECRETS };
  // a token Access signed for the dashboard (tests/accessToken.ts), and the team's keys behind a stand-in endpoint
  let team: Signer;
  let access: Record<string, string>;
  let accessKeys: AccessKeys;
  beforeAll(async () => {
    team = await signer('9338abe1baf2fe492f646a736f25afbf7b025e35c627be4f60c414d4c73069b8');
    access = { [ACCESS_HEADER]: await team.sign(claimsAt(NOW())) };
    accessKeys = keysOver(certsEndpoint(() => [team]));
  });
  /** the SQL API as a stand-in: what it was asked, and the answer it gives */
  function api(answer: () => Response) {
    const calls: { url: string; init?: RequestInit }[] = [];
    const f = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return answer();
    }) as typeof fetch;
    return { calls, fetch: f };
  }
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

  it('asks for the last days, per UTC day, event, source, kind and way, weighted by the sample interval', () => {
    const sql = adminQuery();
    expect(sql).toContain(`FROM ${DATASET}`);
    expect(sql).toContain("toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day");
    expect(sql).toContain('blob2 AS source, blob5 AS kind, blob6 AS via');
    expect(sql).toContain('SUM(_sample_interval * double2) AS n');
    expect(sql).toContain("WHERE timestamp > NOW() - INTERVAL '31' DAY");
    expect(sql).toContain('GROUP BY day, event, source, kind, via ORDER BY day FORMAT JSON');
    expect(DATASET).toBe('sudokui_events');
  });

  it('reads the rows the API gives, and nothing it does not', () => {
    expect(rowsOf({ data: [{ day: '2026-10-12 00:00:00', event: 'started', n: '7' }] })).toEqual([row('2026-10-12', 'started', '', { n: 7 })].map((r) => ({ ...r, day: '2026-10-12' })));
    expect(rowsOf({ data: [{ day: '2026-10-12', event: 'shared', source: 'tab', kind: 'daily', via: 'sheet', n: 2 }] })[0]).toMatchObject({ kind: 'daily', via: 'sheet', n: 2 });
    expect(rowsOf({ data: [{ day: '2026-10-12', event: 'landing', kind: 5, via: null, n: 1 }] })[0]).toMatchObject({ kind: '', via: '' });
    expect(rowsOf({ data: [null, 4, { event: 'x' }, { day: 1 }] })).toEqual([]);
    expect(rowsOf('garbage')).toEqual([]);
    expect(rowsOf({ data: [{ day: '2026-10-12', event: 'completed', n: 'many' }] })[0].n).toBe(0);
  });

  it('computes the plan’s numbers: the week, the day before, the month and today', () => {
    const m = metricsOf(ROWS, NOW());
    expect(m.days).toHaveLength(31);
    expect(m.days[0].day).toBe('2026-09-13');
    expect(m.today.day).toBe('2026-10-13');
    expect(m.today.completed).toBe(1);
    const w = m.week;
    expect(w.starts).toBe(10);
    expect(w.completed).toBe(6);
    expect(w.online).toBe(5);
    expect(w.offlineReported).toBe(1);
    expect(w.optinOnline).toBe(1);
    expect(w.optinOffline).toBe(1);
    // the cohort played one offline per one online: everyone else's four online solves stand for four more
    expect(w.offlineEstimate).toBe(4);
    expect(w.total).toBe(10);
    expect(w.completionRate).toBeCloseTo(0.6);
    expect(w.installedShare).toBeCloseTo(0.5);
    expect(w.landings).toBe(5);
    expect(w.landingsDaily).toBe(2);
    expect(w.startsOptin).toBe(4);
    expect(w.startsNew).toBe(3);
    expect(w.startsReturning).toBe(1);
    expect(w.newShare).toBeCloseTo(0.75);
    expect(m.yesterday.landings).toBe(5);
    expect(m.month.completed).toBe(10);
    expect(m.month.installedShare).toBeCloseTo(0.7);
    // the shares, by kind and way, and where the landings came from
    expect(w.shares).toBe(4);
    expect(w.sharesSheet).toBe(2);
    expect(w.sharesBy).toEqual({ challenge: { sheet: 2, copy: 1, save: 0 }, position: { sheet: 0, copy: 1, save: 0 } });
    expect(w.sharesSaved).toBe(0);
    expect(w.landingsPerShare).toBeCloseTo(1.25);
    expect(w.landingsFrom).toEqual({ enjoysudoku: 3, none: 2 });
    expect(m.yesterday.shares).toBe(1);
    expect(m.month.landingsFrom).toEqual({ enjoysudoku: 3, none: 2, '': 1 });
    expect(m.days.find((d) => d.day === '2026-10-11')!.shares).toBe(3);
    // no opted-in device yet: no estimate, and no division by nothing
    const empty = metricsOf([], NOW());
    expect(empty.week.offlineEstimate).toBeNull();
    expect(empty.week.completionRate).toBeNull();
    expect(empty.week.newShare).toBeNull();
    expect(empty.week.landingsPerShare).toBeNull();
    expect(empty.week.sharesBy).toEqual({});
    expect(empty.week.total).toBe(0);
    expect(empty.generatedAt).toBe('2026-10-13 12:00 UTC');
  });

  it('counts a picture of the board as a share, saved as a file or not, and leaves it out of the landings per share', () => {
    const m = metricsOf(
      [
        ...ROWS,
        row('2026-10-12', 'shared', 'tab', { n: 3, kind: 'image', via: 'save' }),
        row('2026-10-12', 'shared', 'tab', { n: 1, kind: 'image', via: 'sheet' }),
        row('2026-10-12', 'shared', 'tab', { n: 2, kind: 'image', via: 'copy' })
      ],
      NOW()
    );
    const w = m.week;
    expect(w.shares).toBe(10);
    expect(w.sharesSheet).toBe(3);
    expect(w.sharesSaved).toBe(3);
    expect(w.sharesBy.image).toEqual({ sheet: 1, copy: 2, save: 3 });
    // a picture carries no link: the five landings are over the four links shared, as before
    expect(w.landingsPerShare).toBeCloseTo(1.25);
    const html = renderAdmin(m);
    expect(html).toContain('<dt>Shares, last 7 days</dt><dd>10</dd><small>3 through the share sheet, 4 copied, 3 saved as a picture</small>');
    expect(html).toContain('<thead><tr><th>Shared</th><th>Share sheet</th><th>Copied</th><th>Saved</th><th>All</th></tr></thead>');
    expect(html).toContain('<tr><td>Picture of the board (Share, or a hint)</td><td>1</td><td>2</td><td>3</td><td>6</td></tr>');
    expect(html).toContain('<small>5 share-page landings over 4 shares of a link, 7 days</small>');
  });

  it('counts a picture of the rating gauge as a share of its own kind, with no link to land on', () => {
    const m = metricsOf([...ROWS, row('2026-10-12', 'shared', 'tab', { n: 2, kind: 'gauge', via: 'save' }), row('2026-10-12', 'shared', 'tab', { n: 1, kind: 'image', via: 'save' })], NOW());
    const w = m.week;
    expect(w.shares).toBe(7);
    expect(w.sharesSaved).toBe(3);
    expect(w.sharesBy.gauge).toEqual({ sheet: 0, copy: 0, save: 2 });
    // neither picture carries a link: the five landings are over the four links shared, as before
    expect(w.landingsPerShare).toBeCloseTo(1.25);
    const html = renderAdmin(m);
    expect(html).toContain('<tr><td>Picture of the rating gauge (Import)</td><td>0</td><td>0</td><td>2</td><td>2</td></tr>');
    // after the board's picture and the doors' line, in the list's order
    expect(html.indexOf('Picture of the rating gauge (Import)')).toBeGreaterThan(html.indexOf("Advent door's line (win screen, Share)"));
    expect(html).toContain('<small>5 share-page landings over 4 shares of a link, 7 days</small>');
    // a share of no game: the games' numbers are as they were
    expect(w.starts).toBe(10);
    expect(w.completed).toBe(6);
  });

  it('counts the ratings checked in Import and on the rating page apart from every game, and from each other: today so far and the last 7 days, by the level shown', () => {
    const checks = [
      row('2026-10-13', 'rated', 'tab', { n: 4, kind: 'Hard' }),
      row('2026-10-13', 'rated', 'play', { n: 1, kind: 'Extreme' }),
      row('2026-10-12', 'rated', 'tab', { n: 3, kind: 'Hard' }),
      row('2026-10-11', 'rated', 'pwa', { n: 2, kind: 'Easy' }),
      // the rating page's own, told apart by their source
      row('2026-10-13', 'rated', 'page', { n: 6, kind: 'Hard' }),
      row('2026-10-12', 'rated', 'page', { n: 2, kind: 'Unfair' }),
      // eight days back: out of the week
      row('2026-10-05', 'rated', 'tab', { n: 9, kind: 'Medium' }),
      row('2026-10-05', 'rated', 'page', { n: 7, kind: 'Medium' })
    ];
    const before = metricsOf(ROWS, NOW());
    const m = metricsOf([...ROWS, ...checks], NOW());
    expect(m.today.ratingChecks).toBe(5);
    expect(m.today.ratingChecksBy).toEqual({ Hard: 4, Extreme: 1 });
    expect(m.week.ratingChecks).toBe(5);
    expect(m.week.ratingChecksBy).toEqual({ Hard: 3, Easy: 2 });
    expect(m.month.ratingChecks).toBe(14);
    expect(m.today.pageChecks).toBe(6);
    expect(m.today.pageChecksBy).toEqual({ Hard: 6 });
    expect(m.week.pageChecks).toBe(2);
    expect(m.week.pageChecksBy).toEqual({ Unfair: 2 });
    expect(m.month.pageChecks).toBe(9);
    // no start, no solve, no landing, no share, and no day kept differs for them
    const checksOf = new Set(['ratingChecks', 'ratingChecksBy', 'pageChecks', 'pageChecksBy']);
    for (const k of ['days', 'today', 'week', 'yesterday', 'month'] as const) {
      const strip = (x: unknown) => JSON.parse(JSON.stringify(x, (key, v) => (checksOf.has(key) ? undefined : v)));
      expect(strip(m[k]), k).toEqual(strip(before[k]));
    }
    // nor the days kept in the database (gameDays.ts): its query asks for starts and solves only, and a day's games read the same beside them
    expect(gameDaysQuery()).toContain("(index1 = 'started' OR index1 = 'completed')");
    expect(gameDaysOf([...ROWS, ...checks.filter((r) => ROWS.some((g) => g.day === r.day))])).toEqual(gameDaysOf(ROWS));
    const html = renderAdmin(m);
    expect(html).toContain('<h3>Rating checks</h3>');
    expect(html).toContain(
      '<thead><tr><th>Level shown</th><th>Import, today so far</th><th>Import, last 7 days</th><th>Rating page, today so far</th><th>Rating page, last 7 days</th></tr></thead>'
    );
    expect(html).toContain('<tr><td>Easy</td><td>0</td><td>2</td><td>0</td><td>0</td></tr>');
    expect(html).toContain('<tr><td>Medium</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>');
    expect(html).toContain('<tr><td>Hard</td><td>4</td><td>3</td><td>6</td><td>0</td></tr>');
    expect(html).toContain('<tr><td>Unfair</td><td>0</td><td>0</td><td>0</td><td>2</td></tr>');
    expect(html).toContain('<tr><td>Extreme</td><td>1</td><td>0</td><td>0</td><td>0</td></tr>');
    expect(html).toContain('<tr><td>All</td><td>5</td><td>5</td><td>6</td><td>2</td></tr>');
    // in What they play, after the games by kind and language; with how it is counted folded under it
    expect(html.indexOf('<h3>Rating checks</h3>')).toBeGreaterThan(html.indexOf('<h3>Games by kind and language, last 7 days</h3>'));
    expect(html.indexOf('<h3>Rating checks</h3>')).toBeGreaterThan(html.indexOf('<h2>What they play</h2>'));
    expect(html).toContain('<details class="about"><summary>How rating checks are counted</summary>');
    expect(html).toContain('A rating check is no start and no game');
    expect(html).toContain("the page's line says it came from the page (its source, page), which is how the two columns are told apart");
    expect(html).toContain("The rating page's Reveal the crux counts nothing.");
    // the plan's numbers and the every-day table are as they were without them
    expect(html).toContain('<dt>Completed, last 7 days</dt><dd>5</dd>');
    expect(html).toContain('<td>2026-10-12</td><td>10</td><td>5</td><td>1</td><td>3</td><td>0</td><td>1</td><td>5</td><td>0</td><td>3</td><td>1</td>');
    // a week with none shows zeros, never a gap
    expect(renderAdmin(metricsOf([], NOW()))).toContain('<tr><td>All</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>');
  });

  it('renders the numbers and a sparkline, in plain HTML, its one script the copy button of the whole page as text', () => {
    const html = renderAdmin(metricsOf(ROWS, NOW()));
    expect(html.match(/<script/g)).toHaveLength(1);
    expect(html).toContain("document.getElementById('copy-page')");
    expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(html).toContain('<svg viewBox="0 0 600 100"');
    expect(html).toContain('peak 6 on 2026-10-12');
    expect(html).toContain('<dt>Completed, last 7 days</dt><dd>5</dd>');
    expect(html).toContain('<dt>Offline, estimated</dt><dd>4</dd>');
    expect(html).toContain('<dt>Completed, total estimate</dt><dd>10</dd>');
    expect(html).toContain('<dt>Completion rate</dt><dd>60%</dd>');
    expect(html).toContain('<dt>Solved in installed app</dt><dd>50%</dd>');
    expect(html).toContain('not a count of installs');
    expect(html).toContain('<th>In installed app</th>');
    expect(html).not.toContain('<th>Installed</th>');
    expect(html).toContain('<dt>Landings yesterday</dt><dd>5</dd>');
    expect(html).toContain('<dt>First-day starts</dt><dd>75%</dd>');
    expect(html).toContain('<dt>Later-day starts</dt><dd>25%</dd>');
    expect(html).toContain('<dt>Shares, last 7 days</dt><dd>4</dd><small>2 through the share sheet, 2 copied</small>');
    expect(html).toContain('<dt>Landings per share</dt><dd>1.25</dd>');
    // the plan's fifteen numbers, and today's six beside yesterday's: no door games or calendar page in October
    expect(html.match(/<dt>/g)).toHaveLength(15 + 6);
    // today's row in the every-day table and in the games begun per day
    expect(html.match(/<tr class="today">/g)).toHaveLength(2);
    expect(html).toContain('<th>Shares</th><th>Landings</th>');
    expect(html).toContain('<td>2026-10-12</td><td>10</td><td>5</td><td>1</td><td>3</td><td>0</td><td>1</td><td>5</td><td>0</td><td>3</td><td>1</td>');
    // what was shared, every kind in the list's order, and where landings came from, the most first
    expect(html).toContain('<tr><td>Puzzle link (Share)</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>');
    expect(html).toContain('<tr><td>Challenge (win screen)</td><td>2</td><td>1</td><td>0</td><td>3</td></tr>');
    expect(html).toContain('<tr><td>Picture of the board (Share, or a hint)</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>');
    expect(html.indexOf('Puzzle link (Share)')).toBeLessThan(html.indexOf('Daily line (win screen)'));
    expect(html).toContain('<tr><td>Enjoy Sudoku forum</td><td>0</td><td>3</td><td>3</td><td>60%</td></tr>');
    expect(html).toContain('<tr><td>No referrer: typed, a bookmark, most apps</td><td>0</td><td>2</td><td>2</td><td>40%</td></tr>');
    const sources = html.split('<section id="sources">')[1].split('</section>')[0];
    expect(sources).toMatch(/<td>Enjoy Sudoku forum<\/td>[\s\S]+<td>No referrer: typed, a bookmark, most apps<\/td>/);
    // a week without landings says so
    expect(renderAdmin(metricsOf([], NOW()))).toContain('<tr><td>No landings</td><td>0</td><td>0</td><td>0</td><td>—</td></tr>');
  });

  it('shows home landings apart, and the games by kind and language, with practice out of the play counts', () => {
    const rows: Row[] = [
      // a week from the November builds on: kinds and languages, and the home pages
      row('2026-10-12', 'started', 'tab', { n: 3, kind: 'daily', via: 'nb', optin: 1 }),
      row('2026-10-12', 'started', 'pwa', { n: 2, kind: 'new', via: 'en' }),
      row('2026-10-12', 'started', 'tab', { n: 1, kind: 'shared', via: 'es' }),
      row('2026-10-12', 'completed', 'pwa', { n: 2, kind: 'daily', via: 'nb', standalone: 2 }),
      row('2026-10-11', 'started', 'tab', { n: 5, kind: 'practice', via: 'en', optin: 2, optin_returning: 1 }),
      row('2026-10-11', 'completed', 'pwa', { n: 4, kind: 'practice', via: 'en', standalone: 4, offline: 1, optin: 1, optin_offline: 1 }),
      // an older build's line says neither
      row('2026-10-11', 'started', 'tab', { n: 4 }),
      row('2026-10-12', 'landing', 'home', { n: 4, kind: 'search' }),
      row('2026-10-12', 'landing', 'home', { n: 1, kind: 'directory' }),
      row('2026-10-12', 'landing', 'p', { n: 2, kind: 'directory' }),
      row('2026-10-11', 'landing', 'daily', { n: 1, kind: 'fediverse' }),
      // the advent calendar's public page: the Christmas section's, not counted here
      row('2026-10-12', 'landing', 'calendar', { n: 9, kind: 'facebook' }),
      row('2026-10-12', 'shared', 'tab', { n: 2, kind: 'puzzle', via: 'copy' })
    ];
    const m = metricsOf(rows, NOW());
    const w = m.week;
    // the play counts read as before practice was counted
    expect(w.starts).toBe(10);
    expect(w.completed).toBe(2);
    expect(w.offlineReported).toBe(0);
    expect(w.standalone).toBe(2);
    expect(w.startsOptin).toBe(1);
    expect(w.startsReturning).toBe(0);
    expect(w.completionRate).toBeCloseTo(0.2);
    // and every start and solve by kind and language, practice included
    expect(w.startsBy).toEqual({ daily: 3, new: 2, shared: 1, practice: 5, '': 4 });
    expect(w.completedBy).toEqual({ daily: 2, practice: 4 });
    expect(w.startsByLang).toEqual({ nb: 3, en: 7, es: 1, '': 4 });
    expect(w.completedByLang).toEqual({ nb: 2, en: 4 });
    // home landings, apart and by word; landings per share counts the share pages only
    expect(w.landings).toBe(8);
    expect(w.landingsHome).toBe(5);
    expect(w.landingsDaily).toBe(1);
    expect(w.landingsFrom).toEqual({ search: 4, directory: 3, fediverse: 1 });
    expect(w.landingsFromHome).toEqual({ search: 4, directory: 1 });
    expect(w.landingsPerShare).toBeCloseTo(1.5);
    expect(m.yesterday.landingsHome).toBe(5);
    const html = renderAdmin(m);
    expect(html).toContain("<dt>Landings yesterday</dt><dd>7</dd><small>5 on a home page, 0 on a daily's address</small>");
    expect(html).toContain('<dt>Landings per share</dt><dd>1.50</dd><small>3 share-page landings over 2 shares of a link, 7 days</small>');
    expect(html).toContain('<dt>Starts, last 7 days</dt><dd>10</dd>');
    // the games by kind and language: columns in the lists' order, then the older builds' lines
    expect(html).toContain(
      '<thead><tr><th>Games</th><th>Daily</th><th>New</th><th>Practice</th><th>From a share link</th><th>Advent calendar</th><th>English</th><th>Norwegian</th><th>Spanish</th><th>German</th><th>French</th><th>Not recorded</th></tr></thead>'
    );
    expect(html).toContain('<tr><td>Begun</td><td>3</td><td>2</td><td>5</td><td>1</td><td>0</td><td>7</td><td>3</td><td>1</td><td>0</td><td>0</td><td>4</td></tr>');
    expect(html).toContain('<tr><td>Completed</td><td>2</td><td>0</td><td>4</td><td>0</td><td>0</td><td>4</td><td>2</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>');
    // and per day
    expect(html).toContain('<thead><tr><th>Day</th><th>Daily</th><th>New</th>');
    expect(html).toContain('<tr><td>2026-10-11</td><td>0</td><td>0</td><td>5</td><td>0</td><td>0</td><td>5</td><td>0</td><td>0</td><td>0</td><td>0</td><td>4</td></tr>');
    expect(html).toContain('<tr><td>2026-10-12</td><td>3</td><td>2</td><td>0</td><td>1</td><td>0</td><td>2</td><td>3</td><td>1</td><td>0</td><td>0</td><td>0</td></tr>');
    // where landings came from: on a home page, on a share page, both
    expect(html).toContain("<tr><td>A search engine (and links Google's own redirect passed on)</td><td>4</td><td>0</td><td>4</td><td>50%</td></tr>");
    expect(html).toContain('<tr><td>An app directory (AlternativeTo, SaaSHub, Product Hunt, vetted.host, myslop.shop and the like)</td><td>1</td><td>2</td><td>3</td><td>38%</td></tr>');
    expect(html).toContain('<tr><td>Lemmy or Mastodon</td><td>0</td><td>1</td><td>1</td><td>13%</td></tr>');
    // the every-day table's home column
    expect(html).toContain('<th>Landings</th><th>On a home page</th>');
    expect(html).toContain('<td>2026-10-12</td><td>6</td><td>2</td><td>0</td><td>2</td><td>0</td><td>2</td><td>7</td><td>5</td><td>1</td><td>0</td>');
  });

  it('counts the solves in sudokUI’s app from Google Play in a column of their own, beside the installed app’s', () => {
    const rows = [
      ...ROWS,
      row('2026-10-12', 'started', 'play', { n: 3, kind: 'new', via: 'en' }),
      row('2026-10-12', 'completed', 'play', { n: 2, kind: 'new', via: 'en' }),
      // practice stays out of the plan's numbers, in the Play app as anywhere
      row('2026-10-12', 'completed', 'play', { n: 5, kind: 'practice', via: 'en' })
    ];
    const m = metricsOf(rows, NOW());
    const day = m.days.find((d) => d.day === '2026-10-12')!;
    expect([day.completed, day.completedStandalone, day.completedPlay]).toEqual([8, 3, 2]);
    expect([m.week.completed, m.week.standalone, m.week.play]).toEqual([8, 3, 2]);
    expect(m.week.playShare).toBeCloseTo(0.25);
    expect(m.week.installedShare).toBeCloseTo(3 / 8);
    expect([m.month.completed, m.month.play]).toEqual([12, 2]);
    const html = renderAdmin(m);
    expect(html).toContain('<dt>Solved in installed app</dt><dd>38%</dd><small>3 of 8, played from a home-screen or desktop icon added through the browser; not a count of installs</small>');
    expect(html).toContain("<dt>Solved in the Play app</dt><dd>25%</dd><small>2 of 8, played in sudokUI's app from Google Play; not a count of installs</small>");
    expect(html).toContain('solved in the installed app 58% and in the Play app 17%.</p>');
    // the every-day table: its own column after the installed app's
    expect(html).toContain('<th>In installed app</th><th>In Play app</th><th>Shares</th>');
    expect(html).toContain('<td>2026-10-12</td><td>13</td><td>7</td><td>1</td><td>3</td><td>2</td><td>1</td><td>5</td><td>0</td><td>3</td><td>1</td>');
    // and the notes say what it is, that a link opened in it says play too and a reload it makes itself keeps it, and that its opening is no landing, nor a link it opens
    expect(html).toContain("In Play app is the completed games played in sudokUI's app from Google Play");
    expect(html).toContain('any sudokui.app link tapped in another app that the phone opens in it, with a marker, from=play');
    expect(html).toContain("puts back when it reloads itself, as for an update's Reload");
    expect(html).toContain("sudokUI's app from Google Play opening the site is none");
    expect(html).toContain('and so is a share or daily link tapped in another app on a phone with the Play app');
    expect(html).toContain('In installed app, In Play app, New and Returning');
    // with no Play app line, a zero, as before the app
    expect(renderAdmin(metricsOf(ROWS, NOW()))).toContain("<dt>Solved in the Play app</dt><dd>0%</dd><small>0 of 6, played in sudokUI's app from Google Play; not a count of installs</small>");
  });

  it('is an unknown path without its four secrets, or without a valid Access token, wherever it is reached', async () => {
    const sql = api(() => json({ meta: [], data: ROWS, rows: ROWS.length }));
    const admin = { fetch: sql.fetch, now: NOW, accessKeys };
    /** the answer must be the one an unknown path gets, to the byte */
    const asUnknown = async (res: Response) => {
      const unknown = await handleRequest(new Request(`${SITE}/no-such-page`), assets(secrets));
      expect(res.status).toBe(404);
      expect(res.status).toBe(unknown.status);
      expect([...res.headers]).toEqual([...unknown.headers]);
      expect(await res.text()).toBe(await unknown.text());
    };
    const get = (headers: Record<string, string> = {}, base = SITE, method = 'GET') => new Request(`${base}${ADMIN_PATH}`, { method, headers });
    // a valid token, but a secret missing
    for (const missing of ['ADMIN_ACCOUNT_ID', 'ADMIN_TOKEN', 'ACCESS_TEAM_DOMAIN', 'ACCESS_AUD'] as const) {
      const env = assets({ ...secrets, [missing]: undefined });
      await asUnknown(await handleRequest(get(access), env, undefined, admin));
    }
    await asUnknown(await handleRequest(get(access), assets(), undefined, admin));
    // every secret set, and a token that is missing, made up, or not Access's for this application now
    const stranger = await signer(team.kid);
    const t = NOW().getTime() / 1000;
    const tokens = [
      '',
      'eyJ.header.payload',
      await stranger.sign(claimsAt(NOW())),
      await team.sign(claimsAt(NOW(), { aud: ['another-app'] })),
      await team.sign(claimsAt(NOW(), { iss: 'https://another-team.cloudflareaccess.com' })),
      await team.sign(claimsAt(NOW(), { exp: t - 1 }))
    ];
    await asUnknown(await handleRequest(get(), assets(secrets), undefined, admin));
    for (const token of tokens) {
      await asUnknown(await handleRequest(get({ [ACCESS_HEADER]: token }), assets(secrets), undefined, admin));
      // the same on an address Access does not stand in front of, and for a method the page refuses
      await asUnknown(await handleRequest(get({ [ACCESS_HEADER]: token }, 'https://sudokui.someone.workers.dev'), assets(secrets), undefined, admin));
      await asUnknown(await handleRequest(get({ [ACCESS_HEADER]: token }, SITE, 'POST'), assets(secrets), undefined, admin));
    }
    // the analytics were never asked
    expect(sql.calls).toHaveLength(0);
    expect(await handleAdmin(new Request(`${SITE}/admin/x`, { headers: access }), secrets, admin)).toBeNull();
    // and the valid token, with every secret, opens it
    const res = await handleRequest(get(access), assets(secrets), undefined, admin);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-answered-by')).toBeNull();
    // the main query, the five further ones, the landings by word (worker/adminMore.ts), the visits from YouTube and the ratings shown and puzzles chosen
    expect(sql.calls).toHaveLength(9);
  });

  it('reads the dataset through the SQL API with the token, which never reaches the page', async () => {
    const { calls, fetch } = api(() => json({ meta: [], data: ROWS, rows: ROWS.length }));
    const res = (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}/`, { headers: access }), secrets, { fetch, now: NOW, accessKeys }))!;
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(res.headers.get('x-robots-tag')).toBe('noindex');
    expect(calls.map((c) => c.init?.body)).toEqual([adminQuery(), ...MORE_QUERIES()]);
    for (const c of calls) expect((c.init?.headers as Record<string, string>).authorization).toBe(`Bearer ${secrets.ADMIN_TOKEN}`);
    expect(calls[0].url).toBe(sqlApi(secrets.ADMIN_ACCOUNT_ID));
    expect(calls[0].init?.method).toBe('POST');
    expect((calls[0].init?.headers as Record<string, string>).authorization).toBe(`Bearer ${secrets.ADMIN_TOKEN}`);
    expect(calls[0].init?.body).toBe(adminQuery());
    const html = await res.text();
    expect(html).toContain('<dt>Completed, total estimate</dt><dd>10</dd>');
    expect(html).not.toContain(secrets.ADMIN_TOKEN);
    expect(html).not.toContain(secrets.ADMIN_ACCOUNT_ID);
    // nor anything of the Access token: the owner's address, the token itself
    expect(html).not.toContain('owner@example.com');
    expect(html).not.toContain(access[ACCESS_HEADER].split('.')[2]);
    const head = (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}`, { method: 'HEAD', headers: access }), secrets, { fetch, now: NOW, accessKeys }))!;
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');
    const wrong = (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}`, { method: 'POST', headers: access }), secrets, { fetch, now: NOW, accessKeys }))!;
    expect(wrong.status).toBe(405);
  });

  it('opens with "Toward 100 a day" and the reading to copy, from the rows already fetched, and keeps 28 days of landings by word', async () => {
    const { calls, fetch } = api(() => json({ meta: [], data: ROWS, rows: ROWS.length }));
    const html = await (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}`, { headers: access }), secrets, { fetch, now: NOW, accessKeys }))!.text();
    // nothing more asked for the top: the main query, the five further tables, the landings by word, the visits from YouTube and the ratings shown and puzzles chosen
    expect(calls.map((c) => c.init?.body)).toEqual([adminQuery(), ...MORE_QUERIES()]);
    expect(html.indexOf('<h2>Toward 100 a day</h2>')).toBeGreaterThan(html.indexOf('<h1>'));
    expect(html.indexOf('<h2>Toward 100 a day</h2>')).toBeLessThan(html.indexOf('<dt>Completed, last 7 days</dt>'));
    // the week to 12 October: 10 begun on the 12th, none on the six days before
    expect(html).toContain('<dt>Games begun a day, last 7 days</dt><dd>1.4</dd>');
    // the reading: 6 completed on the 12th, over 7 days
    expect(html).toContain('id="copy-reading" data-row="| 2026-10-13 |  | 0.9 |');
    expect(html).toContain('href="/admin?check"');
    // the landings by word stand after the week's, among the long tables, closed, before every day's games by kind
    const words = html.indexOf('<h3>Landings per day by word, last 28 days</h3>');
    expect(words).toBeGreaterThan(html.indexOf('<h3>Where landings came from, last 7 days</h3>'));
    expect(words).toBeGreaterThan(html.indexOf('<h3>Every day, last 30 days</h3>'));
    expect(html).toContain('<details class="ref"><summary><h3>Landings per day by word, last 28 days</h3>');
    expect(html).not.toContain(secrets.ADMIN_TOKEN);
  });

  it('runs every query against the API at /admin?check, behind Access, and shows what each answered without a secret', async () => {
    const answers = new Map<string, () => Response>([
      [adminQuery(), () => json({ meta: [{ name: 'day', type: 'DateTime' }], data: [{ day: '2026-10-12 00:00:00', event: 'started', n: 3 }] })],
      [levelsQuery(), () => new Response(`unknown column blob8 (account ${secrets.ADMIN_ACCOUNT_ID})`, { status: 422 })],
      [hoursQuery(), () => json({ errors: [{ message: `token ${secrets.ADMIN_TOKEN} lacks the permission` }] }, 403)]
    ]);
    const { calls, fetch } = api(() => json({ data: [] }));
    const routed = (async (url: string | URL | Request, init?: RequestInit) => {
      await fetch(url, init);
      return (answers.get(String(init?.body)) ?? (() => json({ meta: [], data: [] })))();
    }) as typeof fetch;
    const req = (h: Record<string, string>, method = 'GET') => new Request(`${SITE}${ADMIN_PATH}?check`, { headers: h, method });
    // no Access token: the unknown path, and nothing asked
    expect(await handleAdmin(req({}), secrets, { fetch: routed, now: NOW, accessKeys })).toBeNull();
    expect(calls).toHaveLength(0);
    const res = (await handleAdmin(req(access), secrets, { fetch: routed, now: NOW, accessKeys }))!;
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    // eleven queries: the calendar's over the last 30 days, its window not yet open in October; the last, every day's games to keep
    expect(calls.map((c) => c.init?.body)).toEqual(dashboardChecks(NOW()).map((c) => c.sql));
    expect(calls).toHaveLength(11);
    expect(calls[8].init?.body).toBe(youtubeQuery());
    expect(calls[9].init?.body).toBe(chosenQuery());
    expect(calls[10].init?.body).toBe(gameDaysQuery());
    expect(calls[1].init?.body).toBe(adventSql(30));
    for (const c of calls) expect(c.url).toBe(sqlApi(secrets.ADMIN_ACCOUNT_ID));
    const html = await res.text();
    expect(html).toContain('<h1>sudokUI admin: query check</h1>');
    expect(html).toContain('<p>9 of 11 accepted.</p>');
    expect(html).toContain('<tr><td>The main query: plays, shares, landings</td><td>Accepted</td><td>200</td><td>1</td><td>1</td>');
    expect(html).toContain('<tr><td>Help used and levels</td><td>Refused</td><td>422</td>');
    expect(html).toContain('<tr><td>Visits from YouTube</td><td>Accepted</td><td>200</td><td>0</td><td>0</td>');
    expect(html).toContain('unknown column blob8 (account [secret])');
    expect(html).toContain('token [secret] lacks the permission');
    expect(html).toContain('No database is bound');
    expect(html).not.toContain(secrets.ADMIN_TOKEN);
    expect(html).not.toContain(secrets.ADMIN_ACCOUNT_ID);
    expect(html).not.toContain(access[ACCESS_HEADER].split('.')[2]);
    // in December the calendar's query is the page's own, over its window
    expect(dashboardChecks(new Date('2026-12-06T12:00:00Z'))[1].sql).toBe(adventQuery(new Date('2026-12-06T12:00:00Z'), 2026));
    // a HEAD asks nothing
    const before = calls.length;
    const head = (await handleAdmin(req(access, 'HEAD'), secrets, { fetch: routed, now: NOW, accessKeys }))!;
    expect([head.status, await head.text(), calls.length]).toEqual([200, '', before]);
  });

  it("checks the database's reads too, when one is bound", async () => {
    const db = {
      prepare: (sql: string) => {
        const st = {
          bind: () => st,
          all: async () => {
            if (sql.includes('daily_hist')) throw new Error('no such table: daily_hist');
            return { results: [{ day: 1, n: 3, unassisted: 2 }] };
          }
        };
        return st;
      },
      batch: async () => []
    };
    const { fetch } = api(() => json({ data: [] }));
    const html = await (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}/?check`, { headers: access }), { ...secrets, DB: db as never }, { fetch, now: NOW, accessKeys }))!.text();
    expect(html).toContain('<tr><td>Daily times sent, the last 30 days</td><td>Read</td><td>1</td><td></td></tr>');
    expect(html).toContain("<tr><td>The doors' times, 2026</td><td>Failed</td><td>—</td><td>The read failed.</td></tr>");
    expect(html).toContain('<tr><td>Rating comparison, closed Daily and Advent puzzles</td><td>Failed</td><td>—</td><td>The read failed.</td></tr>');
  });

  it("the daily times' table ends with the page's oldest day, its times beside its solves, not with the rest of the day before that the query's window still holds", async () => {
    const daysAgo = (n: number) => new Date(Date.parse(NOW().toISOString().slice(0, 10)) - n * 86400000).toISOString().slice(0, 10);
    const oldest = metricsOf([], NOW()).days[0].day;
    expect(oldest).toBe(daysAgo(30));
    // 31 times 24 hours back from noon: half of the day before the page's oldest is in the answer
    const rows = [row(daysAgo(31), 'completed', 'tab', { kind: 'daily', n: 5 }), row(oldest, 'completed', 'tab', { kind: 'daily', n: 10 })];
    const at = (day: string) => Date.parse(day) / 1000;
    const stored = [{ day: at(daysAgo(31)), n: 8, unassisted: 4 }, { day: at(oldest), n: 8, unassisted: 4 }];
    const db = {
      prepare: (sql: string) => {
        let from = 0;
        const st = {
          bind: (...args: unknown[]) => ((from = Number(args[0])), st),
          all: async () => ({ results: sql.includes('SUM(unassisted) AS unassisted FROM daily_result') ? stored.filter((s) => s.day >= from) : [] })
        };
        return st;
      },
      batch: async () => []
    };
    const fetch = (async (_url: unknown, init?: RequestInit) => json({ data: init?.body === adminQuery() ? rows : [] })) as typeof globalThis.fetch;
    const html = await (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}`, { headers: access }), { ...secrets, DB: db as never }, { fetch, now: NOW, accessKeys }))!.text();
    const from = html.indexOf('<th>Daily solves</th>');
    expect(from).toBeGreaterThan(-1);
    const body = html.slice(html.indexOf('<tbody>', from) + 7, html.indexOf('</tbody>', from)).trim();
    expect(body).toBe(`<tr><td>${oldest}</td><td>10</td><td>8</td><td>4</td><td>80%</td></tr>`);
  });

  it('ends with the Christmas section: in October, the calendar to come, at zero, with no query of its own', async () => {
    const { calls, fetch } = api(() => json({ meta: [], data: ROWS, rows: ROWS.length }));
    const html = await (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}`, { headers: access }), secrets, { fetch, now: NOW, accessKeys }))!.text();
    expect(calls.map((c) => c.init?.body)).toEqual([adminQuery(), ...MORE_QUERIES()]);
    expect(html).toContain('<h2>Christmas: the advent calendar 2026</h2>');
    // out of its season the calendar comes after what they play, before the long tables
    expect(html.indexOf('<h3>Help used in solved games</h3>')).toBeLessThan(html.indexOf('<h2>Christmas'));
    expect(html.indexOf('<h2>Christmas')).toBeLessThan(html.indexOf('<h2>All the tables</h2>'));
    expect(html.indexOf('<h3>When games begin')).toBeGreaterThan(html.indexOf('<h2>All the tables</h2>'));
    expect(html).toContain('The 2026 calendar opens on 1 December');
    expect(html).toContain('<tr><td>24</td><td>24 Dec</td><td>Hard 1018</td><td>0</td><td>0</td><td>—</td><td>—</td><td>—</td><td>0</td><td>0</td></tr>');
    expect(html.indexOf('<h2>Christmas')).toBeGreaterThan(html.indexOf('<h2>The week'));
    expect(html.indexOf('<h2>Christmas')).toBeLessThan(html.indexOf('</body>'));
    expect(html).toContain('<a href="#christmas">Christmas</a><a href="#tables">Tables</a>');
  });

  it('reads the doors’ counts in December with a second query, and keeps the page when that one fails', async () => {
    const DEC = () => new Date('2026-12-06T12:00:00Z');
    const token = { [ACCESS_HEADER]: await team.sign(claimsAt(DEC())) };
    const doorRows = [
      { day: '2026-12-05 00:00:00', event: 'started', kind: 'advent', door: '5', n: 4 },
      { day: '2026-12-05 00:00:00', event: 'completed', kind: 'advent', door: '5', n: 1 },
      { day: '2026-12-05 00:00:00', event: 'landing', slot: 'advent', kind: 'search', door: '5', n: 2 },
      { day: '2026-12-05 00:00:00', event: 'shared', slot: 'tab', kind: 'door', door: '5', n: 2 },
      { day: '2026-12-05 00:00:00', event: 'shared', slot: 'pwa', kind: 'image', door: '5', n: 1 },
      { day: '2026-12-05 00:00:00', event: 'landing', slot: 'calendar', kind: 'facebook', door: '', n: 6 }
    ];
    const answers = [json({ data: ROWS }), json({ data: doorRows })];
    const { calls, fetch } = api(() => answers.shift()!);
    const res = (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}`, { headers: token }), secrets, { fetch, now: DEC, accessKeys }))!;
    expect(res.status).toBe(200);
    expect(calls).toHaveLength(10);
    expect(calls.slice(2).map((c) => c.init?.body)).toEqual(MORE_QUERIES());
    expect(calls[0].init?.body).toBe(adminQuery());
    expect(calls[1].url).toBe(sqlApi(secrets.ADMIN_ACCOUNT_ID));
    expect(calls[1].init?.body).toBe(adventQuery(DEC(), 2026));
    expect((calls[1].init?.headers as Record<string, string>).authorization).toBe(`Bearer ${secrets.ADMIN_TOKEN}`);
    const html = await res.text();
    expect(html).toContain('<tr><td>5</td><td>5 Dec</td><td>Easy 238</td><td>4</td><td>1</td><td>25%</td><td>—</td><td>—</td><td>2</td><td>3</td></tr>');
    expect(html).toContain("<dt>Landings on a door's address</dt><dd>2</dd>");
    expect(html).toContain("<dt>Landings on the calendar's page</dt><dd>6</dd>");
    expect(html).toContain("<dt>Shares of a door game</dt><dd>3</dd><small>2 of them a door's line; from the app of 25 November 2026 on</small>");
    expect(html).toContain("<tr><td>A search engine (and links Google's own redirect passed on)</td><td>0</td><td>2</td><td>2</td><td>25%</td></tr>");
    expect(html).toContain('<tr><td>Facebook</td><td>6</td><td>0</td><td>6</td><td>75%</td></tr>');
    expect(html).not.toContain(secrets.ADMIN_TOKEN);
    // a calendar query that fails says so, and the rest of the page stands
    const failing = [json({ data: ROWS }), json({ errors: [{ message: 'busy' }] }, 500)];
    const second = api(() => failing.shift()!);
    const kept = (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}`, { headers: token }), secrets, { fetch: second.fetch, now: DEC, accessKeys }))!;
    expect(kept.status).toBe(200);
    const page = await kept.text();
    expect(page).toContain('The analytics API could not be read for the calendar');
    expect(page).toContain('<dt>Completed, total estimate</dt>');
    expect(page).toContain('<tr><td>5</td><td>5 Dec</td><td>Easy 238</td><td>0</td><td>0</td><td>—</td><td>—</td><td>—</td><td>0</td><td>0</td></tr>');
  });

  it('says what the API said when it fails, without the secrets', async () => {
    const refused = api(() => json({ errors: [{ message: 'Authentication error' }] }, 403));
    const res = (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}`, { headers: access }), secrets, { fetch: refused.fetch, now: NOW, accessKeys }))!;
    expect(res.status).toBe(502);
    const html = await res.text();
    expect(html).toContain('answered 403');
    expect(html).toContain('Authentication error');
    expect(html).not.toContain(secrets.ADMIN_TOKEN);
    const down = api(() => {
      throw new Error('fetch failed');
    });
    const gone = (await handleAdmin(new Request(`${SITE}${ADMIN_PATH}`, { headers: access }), secrets, { fetch: down.fetch, now: NOW, accessKeys }))!;
    expect(gone.status).toBe(502);
    expect(await gone.text()).toContain('fetch failed');
    const html404 = api(() => new Response('<html>', { status: 200 }));
    expect((await handleAdmin(new Request(`${SITE}${ADMIN_PATH}`, { headers: access }), secrets, { fetch: html404.fetch, now: NOW, accessKeys }))!.status).toBe(502);
  });
});

describe('the privacy page', () => {
  const pages = buildLearnPages();
  const byLang = Object.fromEntries(HOME_LANGS.map((l) => [l, pages.find((p) => p.url === `${l === 'en' ? '' : `/${l}`}${PRIVACY_URL}`)!]));
  /** words that would mean the English stayed (German writes Server and offline too) */
  const ENGLISH = /\b(the|and|with|when|your|nothing|sends|server|device|offline|never|only)\b/i;
  const ENGLISH_IN: Record<'nb' | 'es' | 'de' | 'fr', RegExp> = {
    nb: ENGLISH,
    es: ENGLISH,
    de: /\b(the|and|with|when|your|nothing|sends|device|never|only)\b/i,
    fr: ENGLISH
  };
  /**
   * the languages whose exact sentences the tests below quote, written out
   * by hand; German and French are held to the same claims by what the
   * code reads (the tags and their order, below) and the page's structure
   */
  const HAND_CHECKED = ['en', 'nb', 'es'] as const;

  it('exists in every language, built alike, and says what is sent', () => {
    for (const lang of HOME_LANGS) {
      const page = byLang[lang];
      expect(page, lang).toBeDefined();
      expect(page.lang).toBe(lang);
      expect(page.alternateOf).toBe(PRIVACY_URL);
      const c = PRIVACY[lang];
      // (each heading's long words with the soft hyphens a narrow phone may break them at)
      expect(page.html).toContain(`<h1>${headingHtml(c.h1)}</h1>`);
      for (const s of c.sections) expect(page.html).toContain(`<h2>${headingHtml(s.heading)}</h2>`);
      expect(page.html).toContain('<a href="https://github.com/AImenes/sudokUI" rel="noopener">github.com/AImenes/sudokUI</a>');
      expect(page.html).not.toContain('{source}');
      expect(c.sections.map((s) => s.paragraphs.length)).toEqual(PRIVACY.en.sections.map((s) => s.paragraphs.length));
      expect(c.title.length).toBeLessThanOrEqual(48);
      // the page names the two lines, the bucket, the country and what is never there
      expect(page.html).toContain('15');
      expect(page.html).toContain('IP');
      expect(page.html).toContain('Cloudflare');
    }
    expect(PRIVACY.en.sections[0].paragraphs.join(' ')).toContain('15-second');
    expect(PRIVACY.en.sections[0].paragraphs.join(' ')).toContain('Nothing is stored on your device for these counts by default.');
    expect(PRIVACY.en.sections[1].paragraphs[0]).toContain('Help count plays, including offline ones');
  });

  it('names every landing word, the home pages, and the kind of game and language on a play line, in every language', () => {
    /** how each language's page says each word a landing can be (LANDING_FROM) */
    const WORDS: Record<'en' | 'nb' | 'es', Record<(typeof LANDING_FROM)[number], string>> = {
      en: {
        none: 'none (',
        search: 'a search engine',
        ai: 'an AI assistant',
        reddit: 'Reddit',
        enjoysudoku: 'the Enjoy Sudoku forum',
        hackernews: 'Hacker News',
        facebook: 'Facebook',
        discord: 'Discord',
        youtube: 'YouTube',
        social: 'another social site or app',
        chat: 'a chat app or site',
        mail: 'a mail app or webmail',
        github: 'GitHub',
        sudoku: 'another sudoku site',
        directory: 'an app directory',
        fediverse: 'Lemmy or Mastodon',
        press: 'a news site',
        poster: 'a poster or flyer',
        other: 'or another site or app'
      },
      nb: {
        none: 'ingen (',
        search: 'en søkemotor',
        ai: 'en KI-assistent',
        reddit: 'Reddit',
        enjoysudoku: 'Enjoy Sudoku-forumet',
        hackernews: 'Hacker News',
        facebook: 'Facebook',
        discord: 'Discord',
        youtube: 'YouTube',
        social: 'et annet sosialt nettsted',
        chat: 'en chatapp',
        mail: 'en e-postapp',
        github: 'GitHub',
        sudoku: 'et annet sudokunettsted',
        directory: 'en appkatalog',
        fediverse: 'Lemmy eller Mastodon',
        press: 'et nyhetsnettsted',
        poster: 'en plakat eller løpeseddel',
        other: 'eller et annet nettsted eller en annen app'
      },
      es: {
        none: 'ninguna (',
        search: 'un buscador',
        ai: 'un asistente de IA',
        reddit: 'Reddit',
        enjoysudoku: 'el foro Enjoy Sudoku',
        hackernews: 'Hacker News',
        facebook: 'Facebook',
        discord: 'Discord',
        youtube: 'YouTube',
        social: 'otra red social',
        chat: 'una app o web de chat',
        mail: 'una app de correo',
        github: 'GitHub',
        sudoku: 'otro sitio de sudoku',
        directory: 'un directorio de apps',
        fediverse: 'Lemmy o Mastodon',
        press: 'un sitio de noticias',
        poster: 'un cartel o folleto',
        other: 'u otro sitio u otra app'
      }
    };
    /** the two fields of a play line, and the home pages among the landings */
    const FIELDS = {
      en: ['a new puzzle, a practice puzzle, or one opened from a link someone shared', 'the language the app is set to', 'a daily puzzle’s link, the home page or the advent calendar’s page, each in any of its five languages', 'the home page or the advent calendar’s page, opened from outside'],
      nb: ['en ny oppgave, en øvingsoppgave eller en som ble åpnet fra en lenke noen delte', 'språket appen er satt til', 'en lenke til dagens sudoku, forsiden eller julekalenderens side, hver av dem på et hvilket som helst av de fem språkene', 'en lenke til dagens sudoku, forsiden eller julekalenderens side som åpnes'],
      es: ['un sudoku nuevo, un sudoku de práctica o uno abierto desde un enlace que alguien compartió', 'el idioma en que está la app', 'el enlace de un sudoku del día, la página de inicio o la página del calendario de adviento, cada uno en cualquiera de sus cinco idiomas', 'el del sudoku del día, la página de inicio o la página del calendario de adviento, abiertos']
    };
    for (const lang of HAND_CHECKED) {
      const text = PRIVACY[lang].sections.flatMap((s) => s.paragraphs).join(' ');
      for (const word of LANDING_FROM) expect(text, `${lang} ${word}`).toContain(WORDS[lang][word]);
      for (const field of FIELDS[lang]) expect(text, lang).toContain(field);
    }
    // the one tag read from a link with no referrer, what it is read for, and that nothing else is read or kept
    const TAG = {
      en: ['When the browser reports nothing, or names only the Android app that opened the link, the server reads one tag in the link itself, utm_source', 'utm_source=chatgpt.com', 'ChatGPT, Perplexity, Claude, Gemini or Copilot, the word is “an AI assistant”', 'Nothing else in the link is read for this word, and nothing of the tag is kept but the word it gives and, for a video, its short name.', 'sudokUI puts the same tag on links of its own, from a closed list in which each value gives the word in brackets: utm_source=reddit (Reddit), ', ' or poster (a poster or flyer: the tag on the QR code of its posters and flyers).', 'Such a tag says what kind of place the link was shared in, never who shared it; any other value is ignored'],
      nb: ['Når nettleseren ikke oppgir noe, eller bare oppgir navnet på Android-appen som åpnet lenken, leser tjeneren én merkelapp i selve lenken, utm_source', 'utm_source=chatgpt.com', 'ChatGPT, Perplexity, Claude, Gemini eller Copilot, blir ordet «en KI-assistent»', 'Ingenting annet i lenken leses for dette ordet, og av merkelappen beholdes bare ordet den gir og, for en video, kortnavnet.', 'sudokUI setter den samme merkelappen på egne lenker, fra en lukket liste der hver verdi gir ordet i parentes: utm_source=reddit (Reddit), ', ' eller poster (en plakat eller løpeseddel: merkelappen på QR-koden på plakatene og løpesedlene).', 'aldri hvem som delte den; alle andre verdier ignoreres'],
      es: ['Si el navegador no indica nada, o solo indica la app de Android que abrió el enlace, el servidor lee una sola etiqueta del propio enlace, utm_source', 'utm_source=chatgpt.com', 'ChatGPT, Perplexity, Claude, Gemini o Copilot, la palabra es «un asistente de IA»', 'No se lee nada más del enlace para esta palabra, y de la etiqueta solo se guarda la palabra que da y, si es de un vídeo, su nombre corto.', 'sudokUI pone la misma etiqueta en enlaces propios, de una lista cerrada en la que cada valor da la palabra entre paréntesis: utm_source=reddit (Reddit), ', ' o poster (un cartel o folleto: la etiqueta del código QR de sus carteles y folletos).', 'nunca quién lo compartió; cualquier otro valor se ignora']
    };
    for (const lang of HAND_CHECKED) {
      const text = PRIVACY[lang].sections.flatMap((s) => s.paragraphs).join(' ');
      for (const words of TAG[lang]) expect(text, lang).toContain(words);
      // the closed list of our own tags (LINK_TAGS), each value with the word it gives, as the page says the word
      for (const tag of LINK_TAGS) expect(text, `${lang} ${tag}`).toContain(`${tag} (${WORDS[lang][tag]}`);
      // in the order of the page's own list of words, which puts Lemmy and Mastodon after Discord
      const order: (typeof LINK_TAGS)[number][] = ['reddit', 'enjoysudoku', 'hackernews', 'facebook', 'discord', 'fediverse', 'youtube', 'social', 'chat', 'mail', 'github', 'sudoku', 'directory', 'press', 'poster'];
      expect([...order].sort()).toEqual([...LINK_TAGS].sort());
      const at = order.map((tag) => text.indexOf(`${tag} (${WORDS[lang][tag]}`));
      expect(at, lang).toEqual([...at].sort((a, b) => a - b));
      // and no tag the code does not take, nor the old list of three
      for (const word of ['none', 'other', 'search', 'ai']) {
        expect(text, `${lang} ${word}`).not.toContain(`utm_source=${word}`);
        expect(text, `${lang} ${word}`).not.toContain(`, ${word} (`);
      }
      for (const old of ['closed list of three', 'bare tre slike', 'lista cerrada de tres', 'utm_source=poster', 'utm_source=chat ']) expect(text, `${lang} ${old}`).not.toContain(old);
    }
    // a practice puzzle is counted now, at the player's own first move
    const play = PRIVACY.en.sections[0].paragraphs.join(' ');
    expect(play).toContain('A practice puzzle may open part-way through');
    expect(play).not.toContain('practice puzzle sends nothing');
  });

  it('counts unassisted submissions on the English Daily page', () => {
    const daily = pages.find((p) => p.url === '/daily-sudoku/')!.html;
    expect(daily).toContain('the number of unassisted results submitted');
    expect(daily).not.toContain('the number of times submitted');
  });

  it('keeps privacy topics readable and separates personal records, timing estimates, opt-outs and shared data', () => {
    const terms = {
      en: ['restarts, partly completed imports and results from older versions', 'Leave this device out of the counts', 'Visits from other sites and apps'],
      nb: ['omstarter, importerte oppgaver som var delvis løst, og resultater fra eldre versjoner', 'Hold denne enheten utenfor tellingen', 'Besøk fra andre nettsteder og apper'],
      es: ['reinicios, importaciones a medio resolver y resultados de versiones anteriores', 'Dejar este dispositivo fuera del recuento', 'Visitas desde otros sitios y aplicaciones'],
      de: ['Neustarts, teilweise gelöste Importe und Ergebnisse älterer Versionen', 'Dieses Gerät nicht mitzählen', 'Besuche von anderen Websites und Apps'],
      fr: ['parties recommencées, des grilles importées en cours de résolution et des résultats de versions antérieures', 'Exclure cet appareil des comptages', 'Visites depuis d’autres sites et applications']
    };
    for (const lang of HOME_LANGS) {
      const [estimate, optOut, visits] = terms[lang];
      const { sections } = PRIVACY[lang];
      for (const section of sections) {
        for (const p of section.paragraphs) expect(p.trim().split(/\s+/u).length, lang + ' ' + section.heading).toBeLessThanOrEqual(90);
      }
      expect(sections[0].paragraphs.join(' '), lang).toContain(estimate);
      expect(sections[2].paragraphs[0], lang).toContain(optOut);
      const traffic = sections.find((s) => s.heading === visits)!;
      expect(traffic.paragraphs.join(' '), lang).toContain('utm_source');
      expect(traffic.paragraphs.join(' '), lang).not.toContain('#s=');
    }
  });

  it('says in every language which rating a start says is shown, every way a new puzzle is chosen, and that no rating or title goes', () => {
    /** the page's word for each of CHOSEN_HOW, and for the personal rating */
    const WAYS: Record<(typeof HOME_LANGS)[number], [Record<(typeof CHOSEN_HOW)[number], string>, string, string]> = {
      en: [{ level: 'a level,', beginner: 'Beginner', nightmare: 'Nightmare', logo: 'an S puzzle', aim: 'a rating you aimed for', challenge: 'Challenge me', surprise: 'Surprise me', own: 'typed, pasted or scanned', other: 'or some other way' }, 'never your rating or your title', 'whether your personal rating is on'],
      nb: [{ level: 'et nivå,', beginner: 'Nybegynner', nightmare: 'Mareritt', logo: 'en S-oppgave', aim: 'en vanskelighetsgrad du siktet mot', challenge: 'Utfordre meg', surprise: 'Overrask meg', own: 'skrevet inn, limt inn eller skannet', other: 'eller en annen måte' }, 'aldri ratingen eller tittelen din', 'om personlig rating er slått på'],
      es: [{ level: 'un nivel,', beginner: 'Principiante', nightmare: 'Pesadilla', logo: 'un sudoku con forma de S', aim: 'una dificultad a la que apuntaste', challenge: 'Ponme a prueba', surprise: 'Sorpréndeme', own: 'escrito, pegado o escaneado', other: 'u otra forma' }, 'nunca tu puntuación ni tu título', 'si tienes activada la puntuación personal'],
      de: [{ level: 'eine Stufe,', beginner: 'Anfänger', nightmare: 'Albtraum', logo: 'ein S-Rätsel', aim: 'eine angepeilte Bewertung', challenge: 'Fordere mich heraus', surprise: 'Überrasch mich', own: 'eingetippt, eingefügt oder gescannt', other: 'oder ein anderer Weg' }, 'nie deine Wertung oder dein Titel', 'ob deine persönliche Wertung eingeschaltet ist'],
      fr: [{ level: 'un niveau,', beginner: 'Débutant', nightmare: 'Cauchemar', logo: 'une grille en S', aim: 'une difficulté visée', challenge: 'Lancez-moi un défi', surprise: 'Surprenez-moi', own: 'saisie, collée ou scannée', other: 'ou une autre façon' }, 'jamais votre cote ni votre titre', 'si votre cote personnelle est activée']
    };
    /** and that a reload takes the word, as nothing is stored for it */
    const AFTER = { en: /closed or reloaded/, nb: /lukket eller lastet på nytt/, es: /cerrado o recargado/, de: /geschlossen oder neu geladen/, fr: /fermée ou rechargée/ };
    expect(RATINGS_SHOWN).toHaveLength(3);
    for (const lang of HOME_LANGS) {
      const [ways, never, on] = WAYS[lang];
      const [, , , shown, chosen] = PRIVACY[lang].sections[0].paragraphs;
      for (const word of [/\(HoDoKu, sudokUI /, never, on]) expect(shown, lang).toMatch(word);
      for (const way of CHOSEN_HOW) expect(chosen, `${lang} ${way}`).toContain(ways[way]);
      expect(chosen, lang).toMatch(AFTER[lang]);
    }
    // the names are the ones the New puzzle dialog has in each language
    for (const [lang, ui] of [['nb', NB], ['es', ES]] as const) for (const name of ['Challenge me', 'Surprise me']) expect(PRIVACY[lang].sections[0].paragraphs[4]).toContain(`«${(ui as Record<string, string>)[name]}»`);
  });

  it('says how many unfinished puzzles’ help the app keeps, as each language writes the number', () => {
    const says = { en: 'at most 2,000 of them', nb: 'høyst 2\u00a0000 av dem', es: 'como mucho en 2000', de: 'bei höchstens 2.000 davon', fr: '2\u202f000 au plus' };
    for (const lang of HOME_LANGS) {
      const all = PRIVACY[lang].sections.flatMap((s) => s.paragraphs).join(' ');
      expect(all, lang).toContain(says[lang]);
      expect(Number(says[lang].match(/\d[\d.,\s]*\d/u)![0].replace(/\D/g, '')), lang).toBe(NOTES_KEPT);
    }
  });

  it('explains default online counting, opting out and the extra data in position links in all five languages', () => {
    const words = {
      en: ['without a player ID', 'Settings', 'My position', 'excluded candidates', 'Auto candidates', 'feedback'],
      nb: ['uten spiller-ID', 'Innstillinger', 'Stillingen min', 'utelukkede kandidater', 'Autokandidater', 'tilbakemelding'],
      es: ['sin un identificador de jugador', 'Ajustes', 'Mi posición', 'candidatos descartados', 'Autocandidatos', 'comentario'],
      de: ['ohne Spieler-ID', 'Einstellungen', 'Meine Position', 'ausgeschlossene Kandidaten', 'Auto-Kandidaten', 'Feedback'],
      fr: ['sans identifiant de joueur', 'Paramètres', 'Ma position', 'candidats éliminés', 'Candidats auto', 'commentaire']
    };
    for (const lang of HOME_LANGS) {
      const [noId, settings, ...position] = words[lang];
      const c = PRIVACY[lang];
      const links = c.sections.find((s) => s.paragraphs.some((p) => p.includes('#s=')));
      expect(links, lang).toBeDefined();
      for (const word of position) expect(links!.paragraphs.join(' '), lang).toContain(word);
      expect(byLang[lang].html, lang).toContain('#s=');
      for (const word of [noId, settings]) {
        expect(c.lead, lang).toContain(word);
        for (const route of ['/sudoku-solver/', '/why/']) {
          const url = lang === 'en' ? route : `/${lang}${route}`;
          expect(pages.find((p) => p.url === url)?.html, url).toContain(word);
        }
      }
    }
  });

  it('names a picture of the board among what is shared, saving it among the ways, and says the picture itself is never sent, in every language', () => {
    // the closed lists the line is checked against carry the picture and the saved file (worker/telemetry.ts)
    expect(SHARE_KINDS).toContain('image');
    expect(SHARE_VIAS).toContain('save');
    const WORDS = {
      en: ['share a position', 'a link or a picture you share (below)', 'A hint drawn on the board is never reported', 'was copied or was saved', 'excludes the link, text, picture, destination and recipient', 'The picture is made on your device and is never sent to sudokui.app', 'is remembered on your device for the next picture'],
      nb: ['deler en stilling', 'en lenke eller et bilde du deler (se under)', 'Meldingen sier ikke om bildet viser et hint', 'ble kopiert eller ble lagret', 'verken lenken, teksten, bildet, delingsstedet eller mottakeren', 'Bildet lages på enheten din og sendes aldri til sudokui.app', 'huskes på enheten din til neste bilde'],
      es: ['compartir una posición', 'un enlace o una imagen que compartes (más abajo)', 'Nunca indica si la imagen muestra una pista', 'se copió o se guardó', 'Omite el enlace, el texto, la imagen, el destino y el destinatario', 'La imagen se crea en tu dispositivo y nunca se envía a sudokui.app', 'se recuerda en tu dispositivo para la próxima imagen']
    };
    // the section that says so names pictures in its heading
    const HEADINGS = {
      en: 'Sharing links, text and pictures',
      nb: 'Deling av lenker, tekst og bilder',
      es: 'Compartir enlaces, texto e imágenes'
    };
    for (const lang of HAND_CHECKED) {
      const c = PRIVACY[lang];
      const text = [c.description, ...c.sections.flatMap((s) => s.paragraphs)].join(' ');
      for (const words of WORDS[lang]) expect(text, lang).toContain(words);
      expect(c.sections.map((s) => s.heading), lang).toContain(HEADINGS[lang]);
    }
  });

  it('says that the puzzle string and the position as text send nothing, copied or passed to the share menu (the Share dialog offers both), in every language', () => {
    // the app counts a link and a picture that went, by kind (SHARE_KINDS): text is no kind of share
    expect(SHARE_KINDS).toEqual(['puzzle', 'position', 'challenge', 'daily', 'image', 'door', 'gauge']);
    const TEXT = {
      en: 'Copying the puzzle string, or the position as text (the pencil-mark grid), or passing either to your device’s share menu, sends nothing.',
      nb: 'Å kopiere tegnstrengen, eller stillingen som tekst (rutenettet med kandidater), eller å gi en av dem til delingsmenyen på enheten din, sender ingenting.',
      es: 'Copiar el sudoku en texto, o la posición en texto (la cuadrícula de candidatos), o pasar cualquiera de los dos al menú de compartir de tu dispositivo, no envía nada.'
    };
    for (const lang of HAND_CHECKED) {
      const text = PRIVACY[lang].sections.flatMap((s) => s.paragraphs).join(' ');
      expect(text, lang).toContain(TEXT[lang]);
    }
  });

  it('names the picture of a rating among what is shared, made on the device and never sent, with one choice for the sudokui.app line of both pictures, in every language', () => {
    expect(SHARE_KINDS).toContain('gauge');
    const GAUGE = {
      en: ['(the board, or a rating, from Import or the rating page)', 'The picture is made on your device and is never sent to sudokui.app, and so is a rating’s, which shows the rating on its scale, with the level where there is one, and nothing of the puzzle', 'whether a picture carries the line naming sudokui.app (one choice for both pictures, whether made in the Share dialog, in Import or on the rating page), is remembered on your device for the next picture'],
      nb: ['(brettet eller en vanskelighetsgrad, fra Importer eller nettsiden «Vanskelighetsgrad i sudoku»)', 'Bildet lages på enheten din og sendes aldri til sudokui.app, og det samme gjelder bildet av en vanskelighetsgrad, som viser tallet på skalaen sin, med nivået der det finnes, og ingenting av oppgaven', 'om et bilde har linjen som nevner sudokui.app (ett valg for begge bildene, enten det gjøres i delingsvinduet, i Importer eller på nettsiden «Vanskelighetsgrad i sudoku»), huskes på enheten din til neste bilde'],
      es: ['(el tablero o una dificultad, desde Importar o la página de dificultad)', 'La imagen se crea en tu dispositivo y nunca se envía a sudokui.app, y lo mismo vale para la de una dificultad, que muestra el número en su escala, con el nivel si lo tiene, y nada del sudoku', 'si una imagen lleva la línea que nombra sudokui.app (una sola elección para las dos imágenes, se haga en el cuadro de compartir, en Importar o en la página de dificultad), se recuerda en tu dispositivo para la próxima imagen']
    };
    for (const lang of HAND_CHECKED) {
      const share = PRIVACY[lang].sections.find((s) => s.paragraphs.some((p) => p.includes(GAUGE[lang][0])));
      expect(share, lang).toBeDefined();
      for (const words of GAUGE[lang]) expect(share!.paragraphs.join(' '), `${lang} ${words}`).toContain(words);
    }
  });

  it('says that a rating shows only once Reveal rating is pressed, what one shown sends, once per puzzle while the page is open, and what it never does, in a section of its own, in every language', () => {
    expect(APP_EVENTS).toContain('rated');
    const RATED = {
      en: [
        'Checking a puzzle’s rating in Import',
        'the app works out its level and its rating on your device (HoDoKu’s, and sudokUI’s too when you have chosen it), and shows them before you load it only when you press “Reveal rating”; from then until the dialog closes, it shows the rating of each puzzle you paste',
        'When it shows one, the app sends one line while online: that a rating was checked, the level shown, whether the app runs installed, as the app from Google Play, or in a browser tab, and the app’s version',
        'Not the puzzle, not its score, not where it came from',
        'A puzzle pasted without pressing “Reveal rating” sends nothing',
        'The line goes once per puzzle while the page is open: changing the box without changing the puzzle, pasting the same puzzle again or opening Import again sends nothing more',
        'which puzzles were counted is kept in memory only, so nothing is stored on your device',
        'A puzzle the app cannot load shows no rating and sends nothing, and with the difficulty hidden while playing, Import offers no rating and sends nothing',
        'the server adds the country and keeps the count for three months',
        'It counts no game',
        'Offline, or with this device left out of the counts, nothing is sent and nothing is kept'
      ],
      nb: [
        'Sjekke en oppgaves vanskelighetsgrad i Importer',
        'regner appen ut nivået og vanskelighetsgraden på enheten din (HoDoKus, og også sudokUIs når du har valgt den), og viser dem før du laster den inn bare når du trykker «Vis vanskelighetsgrad»; fra da av og til vinduet lukkes, viser den vanskelighetsgraden for hver oppgave du limer inn',
        'Når den viser en, sender appen én linje mens du er på nett: at en vanskelighetsgrad ble sjekket, nivået som ble vist, om appen kjører installert, som appen fra Google Play eller i en nettleserfane, og appens versjon',
        'Ikke oppgaven, ikke HoDoKu-vanskelighetsgraden, ikke hvor den kom fra',
        'En oppgave som limes inn uten at du trykker «Vis vanskelighetsgrad», sender ingenting',
        'Linjen sendes én gang per oppgave mens siden er åpen: å endre feltet uten å endre oppgaven, lime inn den samme oppgaven igjen eller åpne Importer på nytt sender ikke mer',
        'hvilke oppgaver som er telt, huskes bare i minnet, så ingenting lagres på enheten din',
        'En oppgave appen ikke kan laste inn, viser ingen vanskelighetsgrad og sender ingenting, og mens vanskelighetsgraden er skjult under spillet, tilbyr Importer ingen og sender ingenting',
        'legger tjeneren til landet og beholder tallet i tre måneder',
        'Den teller ikke som et spill',
        'Uten nett, eller når denne enheten holdes utenfor tellingen, sendes ingenting og ingenting beholdes'
      ],
      es: [
        'Consultar la dificultad de un sudoku en Importar',
        'la app calcula su nivel y su dificultad en tu dispositivo (la de HoDoKu, y también la de sudokUI si la has elegido), y solo los muestra antes de cargarlo cuando pulsas «Ver dificultad»; desde entonces y hasta que se cierra el cuadro, muestra la dificultad de cada sudoku que pegues',
        'Cuando muestra una, la app envía una línea mientras estás en línea: que se consultó una dificultad, el nivel mostrado, si la app funciona instalada, como la app de Google Play o en una pestaña del navegador, y la versión de la app',
        'Ni el sudoku, ni su dificultad HoDoKu, ni de dónde vino',
        'Un sudoku pegado sin pulsar «Ver dificultad» no envía nada',
        'La línea se envía una vez por sudoku mientras la página está abierta: cambiar el texto sin cambiar el sudoku, volver a pegar el mismo sudoku o abrir Importar de nuevo no envía nada más',
        'qué sudokus se han contado se recuerda solo en memoria, así que no se guarda nada en tu dispositivo',
        'Un sudoku que la app no puede cargar no muestra dificultad y no envía nada, y con la dificultad oculta durante la partida, Importar no ofrece ninguna y no envía nada',
        'el servidor añade el país y conserva el recuento durante tres meses',
        'No cuenta como una partida',
        'Sin conexión, o con este dispositivo fuera del recuento, no se envía ni se guarda nada'
      ]
    };
    /** the switch that leaves a device out names the rating check's line too */
    const LEFT_OUT = {
      en: 'nor the line for a rating you check in Import or on the rating page, or for a link or a picture you share (below)',
      nb: 'heller ikke linjen for en vanskelighetsgrad du sjekker i Importer eller på nettsiden «Vanskelighetsgrad i sudoku», eller for en lenke eller et bilde du deler (se under)',
      es: 'ni la de una dificultad que consultas en Importar o en la página de dificultad, ni la de un enlace o una imagen que compartes (más abajo)'
    };
    for (const lang of HAND_CHECKED) {
      const c = PRIVACY[lang];
      const section = c.sections.find((s) => s.heading === RATED[lang][0]);
      expect(section, lang).toBeDefined();
      expect(section!.paragraphs.length, lang).toBeGreaterThan(1);
      for (const words of RATED[lang].slice(1)) expect(section!.paragraphs.join(' '), `${lang} ${words}`).toContain(words);
      expect(c.sections.flatMap((s) => s.paragraphs).join(' '), lang).toContain(LEFT_OUT[lang]);
    }
    // the button it names is the dialog's own, in each language
    const BUTTON = { en: '“Reveal rating”', nb: '«Vis vanskelighetsgrad»', es: '«Ver dificultad»' };
    const label = { en: 'Reveal rating', nb: NB['Reveal rating'], es: ES['Reveal rating'] };
    for (const lang of HAND_CHECKED) {
      const said = BUTTON[lang];
      expect(said.slice(1, -1), lang).toBe(label[lang]);
      expect(PRIVACY[lang].sections.find((s) => s.heading === RATED[lang][0])!.paragraphs.join(' '), lang).toContain(said);
    }
  });

  it('says what the rating page sends for a rating it shows, that it rates on the device and fetches the engine only on Rate, what it reads of the app, and what it never does, in a section of its own, in every language', () => {
    expect(RATED_SOURCES).toContain('page');
    const PAGE = {
      en: [
        'Checking a puzzle’s rating on the rating page',
        'The rating page, /sudoku-difficulty-rating/ (/nb/sudoku-difficulty-rating/, /es/sudoku-difficulty-rating/, /de/sudoku-difficulty-rating/, /fr/sudoku-difficulty-rating/), rates a puzzle you paste when you press “Rate this puzzle”, with the app’s own engine, on your device: the page fetches the engine only then, and the puzzle is never sent anywhere',
        'When it shows a rating, the page sends one line while online, the same line as Import’s but saying it came from the rating page: that a rating was checked, the level shown, that it was the rating page, and the app’s version',
        'Not the puzzle, not its score, not its crux, not where it came from',
        'The line goes once per puzzle while the page is open; which puzzles were counted is kept in memory only, and a reload starts afresh',
        '“Reveal the crux” sends nothing',
        'Saving or sharing one of the page’s three pictures of a rating sends the share line above',
        'the line does not say which of the three it was',
        'Copying the ratings as text sends nothing',
        'The page reads two things the app keeps in this browser for sudokui.app: “Leave this device out of the counts”, so that with it on the page sends nothing, and the choice of the line naming sudokui.app on the picture',
        'It counts no game',
        'Offline nothing is sent and nothing is kept'
      ],
      nb: [
        'Sjekke en oppgaves vanskelighetsgrad på nettsiden «Vanskelighetsgrad i sudoku»',
        'regner ut vanskelighetsgraden til en oppgave du limer inn når du trykker «Vurder denne oppgaven», med appens egen motor, på enheten din: siden henter motoren først da, og oppgaven sendes aldri noe sted',
        'at en vanskelighetsgrad ble sjekket, nivået som ble vist, at det var denne siden, og appens versjon',
        'Ikke oppgaven, ikke HoDoKu-vanskelighetsgraden, ikke nøkkeltrinnet, ikke hvor den kom fra',
        '«Vis nøkkeltrinnet» sender ingenting',
        'linjen sier ikke hvilket av de tre det var',
        'Å kopiere vanskelighetsgradene som tekst sender ingenting',
        '«Hold denne enheten utenfor tellingen», så siden ikke sender noe når den er på',
        'Uten nett sendes ingenting og ingenting beholdes'
      ],
      es: [
        'Consultar la dificultad de un sudoku en la página de dificultad',
        'calcula la dificultad de un sudoku que pegas cuando pulsas «Calcular la dificultad», con el propio motor de la app, en tu dispositivo: la página descarga el motor solo entonces, y el sudoku nunca se envía a ningún sitio',
        'que se consultó una dificultad, el nivel mostrado, que fue esta página, y la versión de la app',
        'Ni el sudoku, ni su dificultad HoDoKu, ni su paso clave, ni de dónde vino',
        '«Ver el paso clave» no envía nada',
        'la línea no dice cuál de las tres era',
        'Copiar las dificultades como texto no envía nada',
        '«Dejar este dispositivo fuera del recuento», para no enviar nada si está encendido',
        'Sin conexión, no se envía ni se guarda nada'
      ]
    };
    for (const lang of HAND_CHECKED) {
      const section = PRIVACY[lang].sections.find((s) => s.heading === PAGE[lang][0]);
      expect(section, lang).toBeDefined();
      expect(section!.paragraphs.length, lang).toBeGreaterThan(1);
      for (const words of PAGE[lang].slice(1)) expect(section!.paragraphs.join(' '), `${lang} ${words}`).toContain(words);
    }
    // the buttons and the switch it names are the page's and the app's own, in each language
    const BUTTONS = {
      en: { rate: 'Rate this puzzle', crux: 'Reveal the crux' },
      nb: { rate: nbLearn.strings['Rate this puzzle'], crux: NB['Reveal the crux'] },
      es: { rate: esLearn.strings['Rate this puzzle'], crux: ES['Reveal the crux'] }
    };
    for (const lang of HAND_CHECKED) {
      const text = PRIVACY[lang].sections.find((s) => s.heading === PAGE[lang][0])!.paragraphs.join(' ');
      const [open, close] = lang === 'en' ? ['“', '”'] : ['«', '»'];
      expect(text, lang).toContain(`${open}${BUTTONS[lang].rate}${close}`);
      expect(text, lang).toContain(`${open}${BUTTONS[lang].crux}${close}`);
    }
  });

  it('says that the advent calendar’s page counts a landing as the home page does, even where the browser holds the app, in every language', () => {
    const CALENDAR = {
      en: ['and so does the calendar’s own page, /advent/ (/nb/julekalender/, /es/calendario-de-adviento/, /de/adventskalender/, /fr/calendrier-de-l-avent/), opened from outside sudokui.app, as the home page does (below)', 'the app never opens the calendar’s page itself, so a visit to it from outside sudokui.app counts even then'],
      nb: ['og det gjør også kalenderens egen side, /nb/julekalender/ (/advent/, /es/calendario-de-adviento/, /de/adventskalender/, /fr/calendrier-de-l-avent/), åpnet fra utsiden av sudokui.app, slik forsiden gjør (se under)', 'kalenderens side åpner appen aldri selv, så et besøk der fra utsiden av sudokui.app telles også da'],
      es: ['y también la cuenta la propia página del calendario, /es/calendario-de-adviento/ (/advent/, /nb/julekalender/, /de/adventskalender/, /fr/calendrier-de-l-avent/), abierta desde fuera de sudokui.app, como la página de inicio (más abajo)', 'la app nunca abre por sí misma la página del calendario, así que una visita a ella desde fuera de sudokui.app cuenta también entonces']
    };
    for (const lang of HAND_CHECKED) {
      const text = PRIVACY[lang].sections.flatMap((s) => s.paragraphs).join(' ');
      for (const words of CALENDAR[lang]) expect(text, lang).toContain(words);
    }
    // the pages it names are the ones the Worker counts
    expect(CALENDAR_PATHS).toEqual([ADVENT_URLS.en, ADVENT_URLS.nb, ADVENT_URLS.es, ADVENT_URLS.de, ADVENT_URLS.fr]);
  });

  it('says that a door’s share and a door’s landing say which door, and that a door’s line is a kind of its own, in every language', () => {
    expect(SHARE_KINDS).toContain('door');
    const DOOR = {
      en: ['a daily result or an Advent result) or picture (the board', 'the Advent door number (1 to 24) if applicable', 'with which door it is and the door’s level once it is open', 'counts as a door’s line, with which door; a puzzle link, a position link or a picture shared from a door says which door too', 'for a door of the advent calendar which door'],
      nb: ['resultat fra dagens sudoku eller en kalenderluke) eller bilde (brettet', 'eventuelt lukenummer (1 til 24)', 'med hvilken luke det er og lukens nivå når den er åpen', 'teller som linjen til en luke, med hvilken luke; en oppgavelenke, en stillingslenke eller et bilde som deles fra en luke, sier også hvilken luke', 'for en luke i julekalenderen hvilken luke'],
      es: ['resultado del sudoku diario o del calendario de adviento) o de imagen (el tablero', 'el número de la casilla de adviento (del 1 al 24) si procede', 'con qué casilla es y el nivel de la casilla una vez abierta', 'cuenta como la línea de una casilla, con cuál; un enlace al sudoku, un enlace a la posición o una imagen compartidos desde una casilla también dicen cuál', 'para una casilla del calendario de adviento cuál']
    };
    for (const lang of HAND_CHECKED) {
      const text = PRIVACY[lang].sections.flatMap((s) => s.paragraphs).join(' ');
      for (const words of DOOR[lang]) expect(text, `${lang} ${words}`).toContain(words);
    }
    // the old words, that a door's line counts as a challenge, are gone
    expect(PRIVACY.en.sections.flatMap((s) => s.paragraphs).join(' ')).not.toContain('counts as a challenge after a solve');
  });

  it('says what Scan does with the camera and a picture, in every language', () => {
    /** the heading, the two ways in (the camera by the tile New and Import both have), where it is read, that it is neither sent nor kept, and when the camera turns off */
    const SCAN = {
      en: ['Scan: the camera and a picture you choose', '“Photo or file”', 'only when you tap “Camera”, under New or in Import', '“Snap”', 'The picture is read on your device by the app’s own code and is never sent', 'it is not kept', 'in memory while you check', 'The camera turns off once the digits read are on the board, when you press Cancel and when the dialog closes', 'Scanning sends no line of its own'],
      nb: ['Skann: kameraet og et bilde du velger', '«Bilde eller fil»', 'bare når du trykker «Kamera», under Ny eller i Importer', '«Ta bilde»', 'Bildet leses på enheten din av appens egen kode og sendes aldri', 'det beholdes ikke', 'i minnet mens du sjekker', 'Kameraet slås av så snart sifrene som ble lest, står på brettet, når du trykker Avbryt og når vinduet lukkes', 'Skanning sender ingen egen linje'],
      es: ['Escanear: la cámara y una imagen que eliges', '«Foto o archivo»', 'solo cuando tocas «Cámara», en Nuevo o en Importar', '«Hacer foto»', 'La imagen se lee en tu dispositivo con el propio código de la app y nunca se envía', 'tampoco se guarda', 'en memoria mientras revisas', 'La cámara se apaga en cuanto las cifras leídas están en el tablero, al pulsar Cancelar y al cerrarse el cuadro', 'Escanear no envía ninguna línea propia']
    };
    for (const lang of HAND_CHECKED) {
      const section = PRIVACY[lang].sections.find((s) => s.heading === SCAN[lang][0]);
      expect(section, lang).toBeDefined();
      expect(section!.paragraphs.length, lang).toBeGreaterThan(1);
      for (const words of SCAN[lang]) expect(section!.heading + ' ' + section!.paragraphs.join(' '), `${lang} ${words}`).toContain(words);
    }
    // the buttons it names are the dialog's own, in each language
    expect(NB['Photo or file']).toBe('Bilde eller fil');
    expect(NB.Camera).toBe('Kamera');
    expect([NB.New, NB.Import]).toEqual(['Ny', 'Importer']);
    expect(NB.Snap).toBe('Ta bilde');
    expect(ES['Photo or file']).toBe('Foto o archivo');
    expect(ES.Camera).toBe('Cámara');
    expect([ES.New, ES.Import]).toEqual(['Nuevo', 'Importar']);
    expect(ES.Snap).toBe('Hacer foto');
  });

  it('says what Paste does with the clipboard, in every language', () => {
    /** the heading, that the clipboard is asked for only on the tap, where the text goes, that it is never sent, and that reading it sends nothing */
    const PASTE = {
      en: ['Paste: the clipboard', 'Paste, under New and in Import, asks the browser for the text on your clipboard only when you tap it', 'your browser may ask you first', 'The text goes into Import’s box, on your device', 'it is never sent, to sudokui.app or anywhere else', 'If the browser hands nothing over, nothing is read', 'Reading the clipboard sends nothing'],
      nb: ['Lim inn: utklippstavlen', 'Lim inn, under Ny og i Importer, ber nettleseren om teksten på utklippstavlen din bare når du trykker på den', 'nettleseren kan spørre deg først', 'Teksten havner i feltet i Importer, på enheten din', 'den sendes aldri, verken til sudokui.app eller noe annet sted', 'Gir nettleseren ingenting fra seg, leses ingenting', 'Å lese utklippstavlen sender ingenting'],
      es: ['Pegar: el portapapeles', 'Pegar, en Nuevo y en Importar, pide al navegador el texto de tu portapapeles solo cuando lo tocas', 'el navegador puede preguntarte antes', 'El texto va al cuadro de Importar, en tu dispositivo', 'nunca se envía, ni a sudokui.app ni a ningún otro sitio', 'Si el navegador no entrega nada, no se lee nada', 'Leer el portapapeles no envía nada']
    };
    for (const lang of HAND_CHECKED) {
      const section = PRIVACY[lang].sections.find((s) => s.heading === PASTE[lang][0]);
      expect(section, lang).toBeDefined();
      expect(section!.paragraphs.length, lang).toBeGreaterThan(1);
      for (const words of PASTE[lang]) expect(section!.heading + ' ' + section!.paragraphs.join(' '), `${lang} ${words}`).toContain(words);
    }
    // the button it names is the tile's own, in each language
    expect([NB.Paste, ES.Paste]).toEqual(['Lim inn', 'Pegar']);
  });

  it('says that only each day’s totals are kept past the three months, in the database, everyone’s together, in every language', () => {
    const KEPT = {
      en: ['keeps the counts for three months in Cloudflare’s Workers Analytics Engine. Only each day’s totals are kept longer, with no end date, in sudokui.app’s database: how many games were begun and how many solved that day, everyone’s together, practice puzzles and solves sent late counted apart, and nothing else.'],
      nb: ['beholder tallene i tre måneder i Cloudflares Workers Analytics Engine. Bare hver dags summer beholdes lenger, uten sluttdato, i databasen til sudokui.app: hvor mange spill som ble påbegynt og hvor mange som ble løst den dagen, alles spill sammen, med øvingsoppgaver og løste spill sendt sent talt for seg, og ingenting annet.'],
      es: ['conserva los recuentos durante tres meses en Workers Analytics Engine de Cloudflare. Solo los totales de cada día se conservan más tiempo, sin fecha de fin, en la base de datos de sudokui.app: cuántas partidas se empezaron y cuántas se resolvieron ese día, las de todos juntas, con los sudokus de práctica y las partidas resueltas enviadas tarde contados aparte, y nada más.']
    };
    for (const lang of HAND_CHECKED) {
      const first = PRIVACY[lang].sections[0].paragraphs.join(' ');
      for (const words of KEPT[lang]) expect(first, lang).toContain(words);
    }
    // what the sentence names is what the table holds: the day, games begun and completed, practice's and the late solves apart
    expect(CREATE_GAME_DAYS).toContain('(day TEXT NOT NULL PRIMARY KEY, begun INTEGER NOT NULL DEFAULT 0, completed INTEGER NOT NULL DEFAULT 0, completed_offline INTEGER NOT NULL DEFAULT 0, practice_begun INTEGER NOT NULL DEFAULT 0, practice_completed INTEGER NOT NULL DEFAULT 0)');
  });

  it('names sudokUI’s app from Google Play: on the play and share lines, among the openings that count no landing, and in a section of its own after them, in every language', () => {
    const PLAY = {
      en: {
        field: 'whether the app runs installed, as the app from Google Play, or in a browser tab',
        old: 'whether the app runs installed or in a browser tab',
        landing: 'or when sudokUI’s app from Google Play opens it (below);',
        heading: 'The app from Google Play',
        words: [
          'is this website, opened by your phone’s browser in a window of its own',
          'it asks for no Android permissions',
          'with one marker in the address, from=play, the same on every phone',
          'and puts the same marker on a sudokui.app link you tap in another app when your phone opens that link in the app',
          'The marker is kept in memory while the page is open and taken out of the address at once; when the page reloads itself, to take a new version for instance, it puts the marker back in the address for that reload',
          'Nothing is stored for it on your device, except that a line kept while you are offline, with “Help count plays, including offline ones” on, says the app from Google Play',
          'Opening the app, or a link in it, is not counted as a landing: the server knows the opening by the same marker, or by the app’s name, android-app://app.sudokui',
          'and writes down neither',
          'the same in the app and in the browser',
          'under Google’s own privacy policy'
        ]
      },
      nb: {
        field: 'om appen kjører installert, som appen fra Google Play eller i en nettleserfane',
        old: 'om appen kjører installert eller i en nettleserfane',
        landing: 'eller når sudokUI-appen fra Google Play åpner den (se under);',
        heading: 'Appen fra Google Play',
        words: [
          'er dette nettstedet, åpnet av nettleseren på telefonen din i et eget vindu',
          'den ber ikke om noen Android-tillatelser',
          'med én markør i adressen, from=play, den samme på alle telefoner',
          'og setter den samme markøren på en sudokui.app-lenke du trykker på i en annen app, når telefonen din åpner lenken i appen',
          'Markøren holdes i minnet mens siden er åpen, og tas ut av adressen med en gang; når siden laster seg inn på nytt av seg selv, for eksempel for å ta i bruk en ny versjon, setter den markøren tilbake i adressen for den omlastingen',
          'Ingenting lagres for den på enheten din, bortsett fra at en linje som tas vare på mens du er uten nett, med «Hjelp til å telle spill, også uten nett» på, sier appen fra Google Play',
          'Å åpne appen, eller en lenke i den, telles ikke som en landing: tjeneren kjenner igjen åpningen på den samme markøren, eller på navnet til appen, android-app://app.sudokui',
          'og skriver ned ingen av delene',
          'de samme i appen og i nettleseren',
          'etter Googles egne personvernregler'
        ]
      },
      es: {
        field: 'si la app funciona instalada, como la app de Google Play o en una pestaña del navegador',
        old: 'si la app funciona instalada o en una pestaña del navegador',
        landing: 'ni cuando la abre la app de sudokUI de Google Play (más abajo);',
        heading: 'La app de Google Play',
        words: [
          'es este sitio web, abierto por el navegador de tu móvil en una ventana propia',
          'no pide ningún permiso de Android',
          'con una marca en la dirección, from=play, la misma en todos los móviles',
          'y pone la misma marca en un enlace de sudokui.app que toques en otra app, cuando tu móvil abre ese enlace en la app',
          'La marca se mantiene en memoria mientras la página está abierta y se quita de la dirección al instante; cuando la página se recarga por sí misma, por ejemplo para usar una versión nueva, vuelve a poner la marca en la dirección para esa recarga',
          'No se guarda nada por ella en tu dispositivo, salvo que una línea guardada mientras estás sin conexión, con «Ayudar a contar partidas, también sin conexión» activado, dice la app de Google Play',
          'Abrir la app, o un enlace en ella, no cuenta como una llegada: el servidor reconoce esa apertura por la misma marca, o por el nombre de la app, android-app://app.sudokui',
          'y no anota ninguno de los dos',
          'los mismos en la app y en el navegador',
          'según la política de privacidad de Google'
        ]
      }
    };
    for (const lang of HAND_CHECKED) {
      const c = PRIVACY[lang];
      const p = PLAY[lang];
      const text = c.sections.flatMap((s) => s.paragraphs).join(' ');
      // the play line, the share line and the rating check's line, each once, and the old words nowhere
      expect(c.sections[0].paragraphs.join(' '), lang).toContain(p.field);
      expect(text.split(p.field), lang).toHaveLength(4);
      expect(text, lang).not.toContain(p.old);
      // among the openings that count no landing, pointing at the section, which comes next
      const landings = c.sections.findIndex((s) => s.paragraphs.some((x) => x.includes(p.landing)));
      expect(landings, lang).toBeGreaterThan(0);
      const section = c.sections[landings + 1];
      expect(section.heading, lang).toBe(p.heading);
      for (const words of p.words) expect(section.paragraphs.join(' '), `${lang} ${words}`).toContain(words);
    }
    // what it names is what the code reads
    expect(PLAY_PACKAGE).toBe('app.sudokui');
    expect(PLAY_START).toBe('/?from=play');
    expect(SOURCES).toContain('play');
  });

  it('names every tag of its own with its word, in the list’s order, in German and French too', () => {
    const order: (typeof LINK_TAGS)[number][] = ['reddit', 'enjoysudoku', 'hackernews', 'facebook', 'discord', 'fediverse', 'youtube', 'social', 'chat', 'mail', 'github', 'sudoku', 'directory', 'press', 'poster'];
    for (const lang of ['de', 'fr'] as const) {
      const text = PRIVACY[lang].sections.flatMap((s) => s.paragraphs).join(' ');
      expect(text, lang).toContain('utm_source=chatgpt.com');
      const at = order.map((tag) => text.search(new RegExp(`\\b${tag} \\(`)));
      expect(at.every((i) => i >= 0), `${lang}: ${order.filter((_, i) => at[i] < 0)}`).toBe(true);
      expect(at, lang).toEqual([...at].sort((a, b) => a - b));
      for (const word of ['none', 'other', 'search', 'ai']) expect(text, `${lang} ${word}`).not.toContain(`utm_source=${word}`);
    }
  });

  it('names every video tag and the short name kept for it, says when it is read and that it never says who came, in every language', () => {
    const says = {
      en: { landing: 'for a link from one of sudokUI’s own videos which video', or: 'or', kept: 'the video’s short name', when: 'When the browser reports YouTube’s own address, the server still reads this tag, only to see which video it was.', who: 'The tag never says who came.' },
      nb: { landing: 'for en lenke fra en av sudokUIs egne videoer hvilken video', or: 'eller', kept: 'kortnavnet på videoen', when: 'Oppgir nettleseren adressen til YouTube, leser tjeneren likevel merkelappen, men bare for å se hvilken video det var.', who: 'Merkelappen sier aldri hvem som kom.' },
      es: { landing: 'para un enlace de un vídeo propio de sudokUI qué vídeo', or: 'o', kept: 'el nombre corto del vídeo', when: 'Si el navegador indica la dirección de YouTube, el servidor lee la etiqueta de todos modos, solo para saber qué vídeo era.', who: 'La etiqueta nunca dice quién llegó.' },
      de: { landing: 'bei einem Link von einem der eigenen sudokUI-Videos welches Video', or: 'oder', kept: 'der Kurzname des Videos', when: 'Meldet der Browser die Adresse von YouTube, liest der Server diesen Parameter trotzdem, aber nur, um zu sehen, welches Video es war.', who: 'Der Parameter sagt nie, wer gekommen ist.' },
      fr: { landing: 'pour un lien accompagnant une vidéo de sudokUI le nom court de la vidéo', or: 'ou', kept: 'le nom court de la vidéo', when: 'Quand le navigateur indique l’adresse de YouTube, le serveur lit quand même cette étiquette, mais seulement pour savoir de quelle vidéo il s’agit.', who: 'L’étiquette ne dit jamais qui est venu.' }
    };
    /** a list as a sentence has it: a, b, c or d */
    const listed = (names: string[], or: string) => `${names.slice(0, -1).join(', ')} ${or} ${names[names.length - 1]}`;
    for (const lang of HOME_LANGS) {
      const { paragraphs } = PRIVACY[lang].sections.find((s) => s.paragraphs.some((p) => p.includes('utm_source=reddit')))!;
      const c = says[lang];
      expect(paragraphs[0], lang).toContain(c.landing);
      // the closed list as the code has it, in its order, and nothing more
      const video = paragraphs.find((p) => p.includes('utm_source=youtube-'))!;
      expect(video, lang).toContain(`utm_source=${listed(VIDEOS.map(videoTag), c.or)}.`);
      expect(video, lang).toContain(`(${listed([...VIDEOS], c.or)})`);
      expect(video.match(/youtube-[a-z]+/g), lang).toEqual(VIDEOS.map(videoTag));
      for (const words of [c.kept, c.when, c.who]) expect(video, lang).toContain(words);
      // before the sentence that any other value is ignored
      expect(paragraphs.indexOf(video), lang).toBe(5);
    }
  });

  it('leaves no English in the Norwegian, Spanish, German and French copy', () => {
    for (const lang of ['nb', 'es', 'de', 'fr'] as const) {
      const c = PRIVACY[lang];
      const texts = [c.name, c.title, c.description, c.h1, c.lead, c.updated, ...c.sections.flatMap((s) => [s.heading, ...s.paragraphs])];
      for (const text of texts) expect(ENGLISH_IN[lang].exec(text)?.[0], `${lang}: ${text.slice(0, 60)}`).toBeUndefined();
      for (const [i, text] of texts.entries()) {
        const en = [PRIVACY.en.name, PRIVACY.en.title, PRIVACY.en.description, PRIVACY.en.h1, PRIVACY.en.lead, PRIVACY.en.updated, ...PRIVACY.en.sections.flatMap((s) => [s.heading, ...s.paragraphs])][i];
        expect(text, `${lang} ${i}`).not.toBe(en);
      }
    }
  });

  it('is a static page the service worker leaves alone, in the sitemap, and in every footer', () => {
    for (const url of [PRIVACY_URL, '/nb/privacy/', '/es/privacy', '/de/privacy/', '/fr/privacy', '/privacy']) expect(STATIC_ROUTES.test(url), url).toBe(true);
    const sitemap = buildSitemap(pages);
    for (const lang of HOME_LANGS) expect(sitemap).toContain(`<loc>${PAGES_SITE}${byLang[lang].url}</loc>`);
    // every static page's footer names it, in the page's language
    for (const page of pages) {
      const prefix = page.lang === 'en' ? '' : `/${page.lang}`;
      expect(page.html, page.url).toContain(`<a href="${prefix}${PRIVACY_URL}">${PRIVACY[page.lang].name}</a>`);
    }
  });
});

describe('who is counted', () => {
  it('takes the lines of a crawler, a headless browser or an audit tool, and writes none of them', async () => {
    for (const agent of [
      '',
      'curl/8.4.0',
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/141.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse'
    ]) {
      const events = memoryEvents();
      const res = (await handleTelemetry(post([good(), good({ event: 'started', bucket: 0 })], { 'user-agent': agent }), events))!;
      expect(res.status, agent).toBe(204);
      expect(events.points, agent).toEqual([]);
    }
    // a person's browser is written
    const events = memoryEvents();
    expect((await handleTelemetry(post([good()]), events))!.status).toBe(204);
    expect(events.points).toHaveLength(1);
    // and a refused body is still refused, whoever sends it
    expect((await handleTelemetry(post([{ event: 'nope' }], { 'user-agent': 'curl/8.4.0' }), memoryEvents()))!.status).toBe(400);
  });

  it('counts the people in the X, LinkedIn and Pinterest apps, and not those apps’ preview fetchers', () => {
    for (const agent of [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [LinkedInApp]/9.31.1234',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Twitter for iPhone/10.80',
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36 [Pinterest/Android]'
    ]) {
      expect(isPersonAgent(agent), agent).toBe(true);
      expect(isLanding(landing(`/p/${EASY}`, { 'user-agent': agent })), agent).toBe(true);
    }
    for (const agent of [
      'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)',
      'Twitterbot/1.0',
      'Mozilla/5.0 (compatible; Pinterestbot/1.0; +http://www.pinterest.com/bot.html)'
    ]) {
      expect(isPersonAgent(agent), agent).toBe(false);
      expect(isLanding(landing(`/p/${EASY}`, { 'user-agent': agent })), agent).toBe(false);
    }
  });

  it('counts a game played in Telegram’s browser, or in Instagram’s on a CUBOT phone, and not Skype’s preview fetcher', async () => {
    for (const agent of [
      'Mozilla/5.0 (Linux; Android 14; SM-A155F Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36 Telegram-Android/11.11.0 (Samsung SM-A155F; Android 14; SDK 34; AVERAGE)',
      'Mozilla/5.0 (Linux; Android 12; KINGKONG 9 Build/SP1A.210812.016; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36 Instagram 400.0.0.0.0 Android (31/12; 480dpi; 1080x2400; CUBOT; KINGKONG 9; KINGKONG_9; mt6789; en_GB; 800000000)'
    ]) {
      expect(isPersonAgent(agent), agent).toBe(true);
      expect(isLanding(landing(`/p/${EASY}`, { 'user-agent': agent })), agent).toBe(true);
      const events = memoryEvents();
      expect((await handleTelemetry(post([good()], { 'user-agent': agent }), events))!.status, agent).toBe(204);
      expect(events.points, agent).toHaveLength(1);
    }
    expect(isPersonAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) SkypeUriPreview Preview/0.5 skype-url-preview@microsoft.com')).toBe(false);
    // another rugged-phone brand in Instagram's agent
    expect(
      isPersonAgent(
        'Mozilla/5.0 (Linux; Android 13; F102 Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36 Instagram 400.0.0.0.0 Android (33/13; 400dpi; 1080x2408; FOSSiBOT; F102; F102; mt6789; en_GB; 800000000)'
      )
    ).toBe(true);
  });

  it('leaves out Google’s inspection and read-aloud fetchers, the fetches AI assistants make for a user, and Bluesky’s link cards', () => {
    for (const agent of [
      'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36 (compatible; Google-InspectionTool/1.0;)',
      'Mozilla/5.0 (compatible; GoogleOther)',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 (compatible; Google-Read-Aloud; +https://support.google.com/webmasters/answer/1061943)',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)',
      // Bluesky's link cards
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Bluesky Cardyb/1.1; +mailto:support@bsky.app) Chrome/124.0.6367.207 Safari/537.36'
    ]) {
      expect(isPersonAgent(agent), agent).toBe(false);
    }
  });
});

describe("the admin page's daily times sent", () => {
  const row = (day: string, event: string, kind: string, n: number) =>
    ({ day, event, source: '', kind, via: '', n, standalone: 0, offline: 0, optin: 0, optin_offline: 0, optin_returning: 0 });
  it('sets the daily solves the play lines counted against the times that reached the database, day by day', () => {
    const rows = [row('2026-10-12', 'completed', 'daily', 4), row('2026-10-12', 'completed', 'new', 9), row('2026-10-12', 'started', 'daily', 6)];
    const html = dailySentTable(rows, [{ day: Date.UTC(2026, 9, 12) / 1000, n: 2, unassisted: 1 }]);
    expect(html).toContain('<tr><td>2026-10-12</td><td>4</td><td>2</td><td>1</td><td>50%</td></tr>');
    // no database bound: no table at all; a database that fails: said so
    expect(dailySentTable(rows, undefined)).toBe('');
    expect(dailySentTable(rows, null)).toContain('could not be read');
  });
  it('asks the database for the last week, by the UTC day a time arrived', async () => {
    const calls: { sql: string; args: unknown[] }[] = [];
    const db = {
      prepare: (sql: string) => {
        const st = { bind: (...args: unknown[]) => (calls.push({ sql, args }), st), all: async () => ({ results: [{ day: 1, n: 3, unassisted: 2 }] }) };
        return st;
      },
      batch: async () => []
    };
    expect(await dailySent(db as never, new Date('2026-10-13T12:00:00Z'))).toEqual([{ day: 1, n: 3, unassisted: 2 }]);
    expect(calls[0].sql).toContain('FROM daily_result');
    expect(calls[0].args[0]).toBeLessThan(Date.UTC(2026, 9, 13) / 1000);
    expect(await dailySent(undefined, new Date())).toBeUndefined();
  });
  it('counts the dailies’ times only: a door’s time, on the same table, is the Christmas section’s', async () => {
    // the real schema in SQLite, with D1's calls over it
    const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
    const sqlite = new DatabaseSync(':memory:');
    for (const file of ['migrations/0001_daily.sql', 'migrations/0002_daily_steps.sql']) sqlite.exec(new TextDecoder().decode(readFileSync(file)));
    const statement = (sql: string, args: unknown[] = []) => ({
      bind: (...a: unknown[]) => statement(sql, a),
      all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
      run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } })
    });
    const db = { prepare: (sql: string) => statement(sql), batch: async (list: { run: () => Promise<unknown> }[]) => Promise.all(list.map((st) => st.run())) };
    const day = Date.UTC(2026, 11, 5) / 1000;
    const insert = sqlite.prepare('INSERT INTO daily_result (puzzle_no, token, seconds, unassisted, hints, created_at) VALUES (?, ?, 300, 1, 0, ?)');
    // two daily times and five doors' on 5 December
    for (const [no, token] of [[60, 'a'], [60, 'b']] as const) insert.run(no, token, day);
    for (const door of [1, 2, 3, 4, 5]) insert.run(adventNo(2026, door), `door-${door}`, day);
    const sent = await dailySent(db as never, new Date('2026-12-05T12:00:00Z'));
    expect(sent).toEqual([{ day, n: 2, unassisted: 2 }]);
    const html = dailySentTable([row('2026-12-05', 'completed', 'daily', 2)], sent);
    expect(html).toContain('<tr><td>2026-12-05</td><td>2</td><td>2</td><td>2</td><td>100%</td></tr>');
    // the page's oldest day has its times too: until 2.2.5 they were read a day short of its solves, and its row always said 0 sent
    const days = metricsOf([], new Date('2027-01-04T12:00:00Z')).days;
    expect(days[0].day).toBe('2026-12-05');
    expect(await dailySent(db as never, new Date('2027-01-04T12:00:00Z'))).toEqual(sent);
    expect(await dailySent(db as never, new Date('2027-01-05T12:00:00Z'))).toEqual([]);
  });
});

describe("the admin page's Christmas section", () => {
  const at = (iso: string) => new Date(iso);
  const arow = (day: string, event: string, kind: string, door: string, n: number, slot = ''): AdventRow => ({ day, event, slot, kind, door, n });
  const ROWS: AdventRow[] = [
    arow('2026-12-05', 'started', 'advent', '5', 8),
    arow('2026-12-06', 'started', 'advent', '5', 2),
    arow('2026-12-05', 'completed', 'advent', '5', 4),
    arow('2026-12-01', 'started', 'advent', '1', 3),
    arow('2026-12-02', 'completed', 'advent', '1', 3),
    arow('2026-12-05', 'landing', 'search', '5', 6, 'advent'),
    arow('2026-12-06', 'landing', 'chat', '1', 2, 'advent'),
    // a door's landing from before they named their door: in the number, in no row
    arow('2026-12-06', 'landing', 'search', '', 1, 'advent'),
    // a door game's shares: its line, and a link and a picture of it
    arow('2026-12-05', 'shared', 'door', '5', 3, 'tab'),
    arow('2026-12-06', 'shared', 'door', '5', 1, 'pwa'),
    arow('2026-12-05', 'shared', 'puzzle', '5', 2, 'tab'),
    arow('2026-12-02', 'shared', 'image', '1', 1, 'tab'),
    // a share with no door, or one off the calendar: in no row
    arow('2026-12-05', 'shared', 'challenge', '', 50, 'tab'),
    arow('2026-12-05', 'shared', 'door', '30', 50, 'tab'),
    // the calendar's public page, apart from the doors'
    arow('2026-12-04', 'landing', 'facebook', '', 5, 'calendar'),
    arow('2026-12-06', 'landing', 'search', '', 2, 'calendar'),
    // a landing before 1 November, the window's first day: left out
    arow('2026-10-31', 'landing', 'facebook', '', 100, 'calendar'),
    // a day before the window, a door off the calendar, a line without a door, a line of another kind: left out
    arow('2026-11-29', 'started', 'advent', '5', 100),
    arow('2026-12-05', 'started', 'advent', '25', 100),
    arow('2026-12-05', 'completed', 'advent', '', 100),
    arow('2026-12-05', 'started', 'daily', '5', 100)
  ];
  const TIMES = new Map([
    [5, { count: 13, median: 278 }],
    // a median below 10 times is held back by the table, whatever it was given
    [1, { count: 2, median: 98 }]
  ]);

  it('shows the calendar in season, else the next one published, else the last', () => {
    const years = [2026];
    expect(adventYearOn(at('2026-10-13T12:00:00Z'), years)).toBe(2026);
    expect(adventYearOn(at('2026-11-12T12:00:00Z'), years)).toBe(2026);
    expect(adventYearOn(at('2026-12-31T23:00:00Z'), years)).toBe(2026);
    expect(adventYearOn(at('2027-01-20T12:00:00Z'), years)).toBe(2026);
    expect(adventYearOn(at('2027-06-01T12:00:00Z'), years)).toBe(2026);
    // next year's doors not published yet: the last calendar stays
    expect(adventYearOn(at('2027-11-02T12:00:00Z'), years)).toBe(2026);
    expect(adventYearOn(at('2027-10-02T12:00:00Z'), [2026, 2027])).toBe(2027);
    expect(adventYearOn(at('2028-01-05T12:00:00Z'), [2026, 2027])).toBe(2027);
    // the published file
    expect(adventYearOn(at('2026-11-12T12:00:00Z'))).toBe(2026);
  });

  it('knows where the calendar stands by the UTC day', () => {
    expect(adventPhase(2026, at('2026-11-30T23:59:00Z'))).toBe('before');
    expect(adventPhase(2026, at('2026-12-01T00:00:00Z'))).toBe('open');
    expect(adventPhase(2026, at('2026-12-31T23:59:00Z'))).toBe('open');
    expect(adventPhase(2026, at('2027-01-01T00:00:00Z'))).toBe('over');
  });

  it('asks for the doors’ lines and their landings only, from 1 November to 31 January, and nothing outside', () => {
    expect(adventQuery(at('2026-10-31T23:59:00Z'), 2026)).toBeNull();
    expect(adventQuery(at('2027-02-01T00:00:00Z'), 2026)).toBeNull();
    // from 1 November, for the landings of the posts that announce the calendar
    expect(adventQuery(at('2026-11-01T00:00:00Z'), 2026)).toContain("NOW() - INTERVAL '1' DAY");
    expect(adventQuery(at('2026-11-27T12:00:00Z'), 2026)).toContain("NOW() - INTERVAL '27' DAY");
    const sql = adventQuery(at('2026-12-10T12:00:00Z'), 2026)!;
    expect(sql).toContain(`FROM ${DATASET}`);
    expect(sql).toContain("toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, index1 AS event, blob2 AS slot, blob5 AS kind, blob7 AS door");
    expect(sql).toContain('SUM(_sample_interval * double2) AS n');
    // whole days back past 1 November's midnight
    expect(sql).toContain("WHERE timestamp > NOW() - INTERVAL '40' DAY");
    // the landings on a door's address and on the calendar's public page
    expect(sql).toContain("AND ((index1 = 'landing' AND (blob2 = 'advent' OR blob2 = 'calendar')) OR ((index1 = 'started' OR index1 = 'completed') AND blob5 = 'advent') OR (index1 = 'shared' AND blob7 != ''))");
    expect(sql).toContain('GROUP BY day, event, slot, kind, door ORDER BY day FORMAT JSON');
    // at most the window's 92 days, on its last
    expect(adventQuery(at('2027-01-31T23:00:00Z'), 2026)).toContain("NOW() - INTERVAL '92' DAY");
  });

  it('reads the rows the API gives, and nothing it does not', () => {
    expect(adventRowsOf({ data: [{ day: '2026-12-05 00:00:00', event: 'started', slot: 'tab', kind: 'advent', door: '5', n: '3' }] })).toEqual([arow('2026-12-05', 'started', 'advent', '5', 3, 'tab')]);
    expect(adventRowsOf({ data: [{ day: '2026-12-05 00:00:00', event: 'landing', slot: 'calendar', kind: 'reddit', door: '', n: 2 }] })).toEqual([arow('2026-12-05', 'landing', 'reddit', '', 2, 'calendar')]);
    expect(adventRowsOf({ data: [null, { event: 'x' }, { day: 3 }, { day: '2026-12-05', event: 'landing', kind: 7, door: null, n: 'many' }] })).toEqual([
      arow('2026-12-05', 'landing', '', '', 0)
    ]);
    expect(adventRowsOf('garbage')).toEqual([]);
  });

  it('counts each door’s games begun and completed, its rate, its times and their median, and the landings by word', () => {
    const m = adventOf(2026, at('2026-12-06T12:00:00Z'), ROWS, 'read', TIMES);
    expect(m).toMatchObject({ year: 2026, phase: 'open', counted: 'read', database: true });
    expect(m.doors).toHaveLength(24);
    expect(m.doors[4]).toEqual({ door: 5, date: '2026-12-05', level: 'Easy', score: 238, started: 10, completed: 4, completionRate: 0.4, times: 13, median: 278, landings: 6, shares: 6, sharesLine: 4 });
    expect(m.doors[0]).toMatchObject({ door: 1, started: 3, completed: 3, completionRate: 1, times: 2, median: null, landings: 2, shares: 1, sharesLine: 0 });
    expect(m.shares).toBe(7);
    expect(m.sharesLine).toBe(4);
    expect(m.doors[1]).toMatchObject({ door: 2, level: 'Easy', score: 144, started: 0, completed: 0, completionRate: null, times: 0, median: null });
    expect(m.doors[23]).toMatchObject({ door: 24, date: '2026-12-24', level: 'Hard', score: 1018 });
    expect(m.started).toBe(13);
    expect(m.completed).toBe(7);
    expect(m.completionRate).toBeCloseTo(7 / 13);
    expect(m.times).toBe(15);
    expect(m.landings).toBe(9);
    expect(m.landingsFrom).toEqual({ search: 7, chat: 2 });
    // the calendar's page, its own count, its days in the window only
    expect(m.calendarLandings).toBe(7);
    expect(m.calendarFrom).toEqual({ facebook: 5, search: 2 });
    // without a database, no times at all; with one that failed, it says so
    const none = adventOf(2026, at('2026-12-06T12:00:00Z'), ROWS, 'read', undefined);
    expect(none.database).toBeUndefined();
    expect(none.times).toBeNull();
    expect(none.doors[4]).toMatchObject({ times: null, median: null, started: 10 });
    expect(adventOf(2026, at('2026-12-06T12:00:00Z'), ROWS, 'read', null).database).toBe(false);
    // a calendar the file does not publish still has its 24 days
    expect(adventOf(2031, at('2031-12-06T12:00:00Z'), [], 'read', undefined).doors[0]).toMatchObject({ date: '2031-12-01', level: '', score: 0 });
  });

  it('counts the landings of the posts that announce the calendar from 1 November, and the doors’ games and shares from 30 November only', () => {
    const rows = [
      arow('2026-11-27', 'landing', 'reddit', '', 9, 'calendar'),
      arow('2026-12-03', 'landing', 'facebook', '', 4, 'calendar'),
      // a door's address in a post before the doors open
      arow('2026-11-28', 'landing', 'reddit', '3', 2, 'advent'),
      // a door's game or share before 30 November: no player has it open yet
      arow('2026-11-28', 'started', 'advent', '1', 50),
      arow('2026-11-28', 'shared', 'door', '1', 50, 'tab')
    ];
    const m = adventOf(2026, at('2026-12-04T10:00:00Z'), rows, 'read', null);
    expect(m.calendarLandings).toBe(13);
    expect(m.calendarFrom).toEqual({ reddit: 9, facebook: 4 });
    expect(m.landings).toBe(2);
    expect(m.landingsFrom).toEqual({ reddit: 2 });
    expect(m.doors[2].landings).toBe(2);
    expect([m.started, m.shares]).toEqual([0, 0]);
    // and before 1 December, while the doors are still locked
    const soon = adventOf(2026, at('2026-11-28T10:00:00Z'), rows.slice(0, 1), 'read', undefined);
    expect(soon).toMatchObject({ phase: 'before', calendarLandings: 9, calendarFrom: { reddit: 9 } });
    const html = adventSection(soon);
    expect(html).toContain("<dt>Landings on the calendar's page</dt><dd>9</dd>");
    expect(html).toContain('<tr><td>Reddit</td><td>9</td><td>0</td><td>9</td><td>100%</td></tr>');
    expect(html).toContain('the landings below are the posts that announce it');
  });

  it('reads the times from the histogram the win screen reads, on the range of the year’s 24 door numbers', async () => {
    const calls: { sql: string; args: unknown[] }[] = [];
    const hist = [
      { puzzle_no: adventNo(2026, 5), bucket: 10, n: 7, n_unassisted: 6 },
      { puzzle_no: adventNo(2026, 5), bucket: 20, n: 4, n_unassisted: 4 },
      // assisted times only: not in the count, not in the median
      { puzzle_no: adventNo(2026, 5), bucket: 2, n: 4, n_unassisted: 0 },
      { puzzle_no: adventNo(2026, 1), bucket: 4, n: 1, n_unassisted: 1 },
      { puzzle_no: adventNo(2026, 2), bucket: 7, n: 9, n_unassisted: 9 },
      // a row the range would never give: left out
      { puzzle_no: 330, bucket: 4, n: 1, n_unassisted: 1 }
    ];
    const db = {
      prepare: (sql: string) => {
        const st = { bind: (...args: unknown[]) => (calls.push({ sql, args }), st), all: async () => ({ results: hist }) };
        return st;
      },
      batch: async () => []
    };
    const times = (await adventTimes(db as never, 2026))!;
    expect(calls).toHaveLength(1);
    expect(calls[0].sql).toBe('SELECT puzzle_no, bucket, n, n_unassisted FROM daily_hist WHERE puzzle_no BETWEEN ?1 AND ?2');
    expect(calls[0].args).toEqual([adventNo(2026, 1), adventNo(2026, 24)]);
    // ten unassisted times: the median, by the win screen's rule (5.5 from the quickest: step 10, at its midpoint, 158 s)
    const five = statsFromHistogram(adventNo(2026, 5), hist.slice(0, 3));
    expect(five).toMatchObject({ count: 10, median: 158 });
    expect(times.get(5)).toEqual({ count: 10, median: 158 });
    // one time, and nine: the count alone, never that player's time
    expect(times.get(1)).toEqual({ count: 1, median: null });
    expect(times.get(2)).toEqual({ count: 9, median: null });
    expect([...times.keys()].sort()).toEqual([1, 2, 5]);
    expect(await adventTimes(undefined, 2026)).toBeUndefined();
    const broken = {
      prepare: () => {
        throw new Error('no such table');
      },
      batch: async () => []
    };
    expect(await adventTimes(broken as never, 2026)).toBeNull();
  });

  it('says before 1 December that the calendar opens then, and shows every door at zero', () => {
    const html = adventSection(adventOf(2026, at('2026-11-12T12:00:00Z'), null, 'soon', undefined));
    expect(html).toContain('<h2>Christmas: the advent calendar 2026</h2>');
    expect(html).toContain("The 2026 calendar opens on 1 December, by each player's own date: until then the doors' games show zeros");
    expect(html).toContain('The landings are read from 2026-11-01 (UTC), the doors\' games and shares from 2026-11-30');
    expect(html).toContain('No database is bound: no times.');
    expect(html).toContain('<tr><td>1</td><td>1 Dec</td><td>Easy 104</td><td>0</td><td>0</td><td>—</td><td>—</td><td>—</td><td>0</td><td>0</td></tr>');
    expect(html.match(/<tr><td>\d+<\/td><td>\d+ Dec<\/td><td>\w+ \d+<\/td><td>0<\/td><td>0<\/td><td>—<\/td><td>—<\/td><td>—<\/td><td>0<\/td><td>0<\/td><\/tr>/g)).toHaveLength(24);
    expect(html).toContain('<tr><td>No landings</td><td>0</td><td>0</td><td>0</td><td>—</td></tr>');
    expect(html).toContain("<dt>Landings on the calendar's page</dt><dd>0</dd>");
    expect(html).toContain('Nothing counts the Christmas look');
    expect(html).not.toContain('<script');
  });

  it('shows each door’s numbers once open, and says when the counts are past or could not be read', () => {
    const html = adventSection(adventOf(2026, at('2026-12-06T12:00:00Z'), ROWS, 'read', TIMES));
    expect(html).toContain('The 2026 calendar is open');
    expect(html).toContain("The landings are counted from 2026-11-01, the doors' games and shares from 2026-11-30, when a player a day ahead of UTC opens door 1, to 2027-01-31, UTC days, so far.");
    // each door's landings and shares beside its games and times
    expect(html).toContain('<th>Median time</th><th>Landings</th><th>Shares</th>');
    expect(html).toContain('<tr><td>5</td><td>5 Dec</td><td>Easy 238</td><td>10</td><td>4</td><td>40%</td><td>13</td><td>4:38</td><td>6</td><td>6</td></tr>');
    expect(html).toContain('<tr><td>1</td><td>1 Dec</td><td>Easy 104</td><td>3</td><td>3</td><td>100%</td><td>2</td><td>—</td><td>2</td><td>1</td></tr>');
    expect(html).toContain('<tr><td>All</td><td></td><td></td><td>13</td><td>7</td><td>54%</td><td>15</td><td></td><td>8</td><td>7</td></tr>');
    expect(html).toContain("<dt>Shares of a door game</dt><dd>7</dd>");
    expect(html).toContain("an older app's door line counts as a challenge, with no door, and is in no row");
    expect(html).toContain('<dt>Door games begun</dt><dd>13</dd>');
    expect(html).toContain('<dt>Unassisted times sent</dt><dd>15</dd>');
    // where they came from, the calendar's page and the doors' side by side, of the 16 in all
    expect(html).toContain("<h3>Where the calendar's landings came from</h3>");
    expect(html).toContain("<dt>Landings on the calendar's page</dt><dd>7</dd>");
    expect(html).toContain('<tr><td>A chat app or site (WhatsApp, Messenger, Slack, Teams and the like)</td><td>0</td><td>2</td><td>2</td><td>13%</td></tr>');
    expect(html).toContain('<tr><td>Facebook</td><td>5</td><td>0</td><td>5</td><td>31%</td></tr>');
    expect(html).toContain("<tr><td>A search engine (and links Google's own redirect passed on)</td><td>2</td><td>7</td><td>9</td><td>56%</td></tr>");
    expect(html.indexOf('A search engine')).toBeLessThan(html.indexOf('Facebook'));
    expect(html.indexOf('Facebook')).toBeLessThan(html.indexOf('A chat app'));
    expect(html).toContain('counted as the home pages are (since 25 November 2026)');
    expect(adventSection(adventOf(2026, at('2026-12-06T12:00:00Z'), null, 'failed', null))).toContain('could not be read for the calendar');
    expect(adventSection(adventOf(2026, at('2026-12-06T12:00:00Z'), null, 'failed', null))).toContain('The database could not be read: no times.');
    const past = adventSection(adventOf(2026, at('2027-03-01T12:00:00Z'), null, 'past', new Map()));
    expect(past).toContain('The 2026 calendar closed on 31 December');
    expect(past).toContain('are not read now');
    expect(past).toContain('<tr><td>5</td><td>5 Dec</td><td>Easy 238</td><td>0</td><td>0</td><td>—</td><td>0</td><td>—</td><td>0</td><td>0</td></tr>');
  });

  it('shows the posters’ landings as a row of their own, Paper, on the calendar’s page and on the main table', () => {
    const html = adventSection(
      adventOf(
        2026,
        at('2026-12-06T12:00:00Z'),
        [arow('2026-12-05', 'landing', 'poster', '', 3, 'calendar'), arow('2026-12-05', 'landing', 'chat', '', 1, 'calendar'), arow('2026-12-06', 'landing', 'poster', '2', 1, 'advent')],
        'read',
        undefined
      )
    );
    expect(html).toContain("<tr><td>Paper: a poster's or a flyer's QR code (the poster tag on the link)</td><td>3</td><td>1</td><td>4</td><td>80%</td></tr>");
    expect(html).toContain('<tr><td>A chat app or site (WhatsApp, Messenger, Slack, Teams and the like)</td><td>1</td><td>0</td><td>1</td><td>20%</td></tr>');
    expect(html).toContain('opens the calendar\'s page with the poster tag, so their landings show here as Paper');
    // a home page's landing with the tag, on the 7-day table, by the same label
    const main = renderAdmin(
      metricsOf(
        [
          { day: '2026-10-12 00:00:00', event: 'landing', source: 'home', kind: 'poster', via: '', n: 2, standalone: 0, offline: 0, optin: 0, optin_offline: 0, optin_returning: 0 },
          { day: '2026-10-12 00:00:00', event: 'landing', source: 'calendar', kind: 'poster', via: '', n: 9, standalone: 0, offline: 0, optin: 0, optin_offline: 0, optin_returning: 0 }
        ],
        new Date('2026-10-13T09:30:00Z')
      )
    );
    expect(main).toContain("<tr><td>Paper: a poster's or a flyer's QR code (the poster tag on the link)</td><td>2</td><td>0</td><td>2</td><td>100%</td></tr>");
    expect(main).toContain('utm_source=poster, on the QR code of a poster or a flyer, as Paper');
  });

  it('names every one of our own tags in the note on where landings came from, and the places a tag is for on their rows', () => {
    const main = renderAdmin(
      metricsOf(
        (['social', 'mail', 'directory', 'chat', 'youtube'] as const).map((kind) => ({ day: '2026-10-12 00:00:00', event: 'landing', source: 'home', kind, via: '', n: 1, standalone: 0, offline: 0, optin: 0, optin_offline: 0, optin_returning: 0 })),
        new Date('2026-10-13T09:30:00Z')
      )
    );
    const note = /a link with one of our own tags counts by it: ([^<]*)/.exec(main)?.[1] ?? '';
    expect(note).toContain('utm_source=poster, on the QR code of a poster or a flyer, as Paper');
    const rest = /another channel's word \(([^)]*)\) on that word's row/.exec(note)?.[1];
    expect(rest?.split(', ')).toEqual(LINK_TAGS.filter((t) => t !== 'poster'));
    expect(note).toContain("a tag that names one of sudokUI's own videos (youtube-rating and the like) counts as YouTube; any other value is ignored");
    expect(note).toContain('docs/link-tags.md');
    expect(main).toContain('<tr><td>Another social site or app (X, Instagram, Threads, LinkedIn, Bluesky and the like)</td><td>1</td><td>0</td><td>1</td><td>20%</td></tr>');
    expect(main).toContain("<tr><td>YouTube (sudokUI's own videos included)</td><td>1</td><td>0</td><td>1</td><td>20%</td></tr>");
    expect(main).toContain('<tr><td>A mail app or webmail (a newsletter or an e-mail)</td><td>1</td><td>0</td><td>1</td><td>20%</td></tr>');
    expect(main).toContain('<tr><td>An app directory (AlternativeTo, SaaSHub, Product Hunt, vetted.host, myslop.shop and the like)</td><td>1</td><td>0</td><td>1</td><td>20%</td></tr>');
    expect(main).toContain('<tr><td>A chat app or site (WhatsApp, Messenger, Slack, Teams and the like)</td><td>1</td><td>0</td><td>1</td><td>20%</td></tr>');
  });

  it('knows outside the window that nothing is to be read, and asks the database anyway', async () => {
    const asked: string[] = [];
    const db = {
      prepare: (sql: string) => {
        const st = { bind: () => st, all: async () => (asked.push(sql), { results: [] }) };
        return st;
      },
      batch: async () => []
    };
    const never = (async () => {
      throw new Error('the analytics were asked');
    }) as typeof fetch;
    const env = { ADMIN_ACCOUNT_ID: 'a', ADMIN_TOKEN: 't', DB: db as never };
    expect(await adventFor(env, at('2026-10-12T12:00:00Z'), never)).toMatchObject({ year: 2026, phase: 'before', counted: 'soon', times: 0 });
    expect(await adventFor(env, at('2027-04-12T12:00:00Z'), never)).toMatchObject({ year: 2026, phase: 'over', counted: 'past' });
    expect(asked).toHaveLength(2);
  });

  it('counts a person arriving at the calendar’s public page from outside the site as a home page’s landing, with a slot of its own, and hands the page to the assets as it is', async () => {
    const events = memoryEvents();
    const pages = ['/advent/', '/nb/julekalender/', '/es/calendario-de-adviento/'];
    for (const path of pages) {
      const res = await handleRequest(landing(path, { referer: 'https://www.facebook.com/' }), assets({ EVENTS: events }));
      expect(res.headers.get('x-answered-by'), path).toBe('assets');
    }
    expect(events.points).toEqual(pages.map(() => ({ indexes: ['landing'], blobs: ['', 'calendar', version, '', 'facebook'], doubles: [0, 1, 0, 0, 0, 0] })));
    // a query is still the page, with the AI tag read as on a home page and nothing of it kept
    await handleRequest(landing('/nb/julekalender/?utm_source=chatgpt.com&utm_campaign=jul'), assets({ EVENTS: events }));
    expect(events.points[3].blobs).toEqual(['', 'calendar', version, '', 'ai']);
    expect(JSON.stringify(events.points)).not.toContain('jul');
    // not counted: from inside the site, a robot, a preview fetcher, a prefetch, a HEAD, a fetch that is no navigation
    for (const request of [
      landing('/advent/', { referer: `${SITE}/` }),
      landing('/es/calendario-de-adviento/', { referer: `${SITE}/es/` }),
      landing('/advent/', { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }),
      landing('/nb/julekalender/', { 'user-agent': 'facebookexternalhit/1.1' }),
      landing('/advent/', { 'sec-purpose': 'prefetch' }),
      landing('/advent/', { 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' }),
      landing('/advent/', {}, 'HEAD')
    ])
      await handleRequest(request, assets({ EVENTS: events }));
    expect(events.points).toHaveLength(4);
    // the address without its slash is the assets' to send on to the page, where it counts; nothing here
    for (const path of ['/advent', '/nb/julekalender', '/es/calendario-de-adviento']) {
      const res = await handleRequest(landing(path), assets({ EVENTS: events }));
      expect(res.headers.get('x-answered-by'), path).toBe('assets');
    }
    expect(events.points).toHaveLength(4);
    // a door's address counts its own, in the advent slot
    await handleRequest(landing('/advent/2026/1'), assets({ EVENTS: events }), undefined, undefined, () => Date.parse('2026-12-06T12:00:00Z'));
    expect(events.points.map((p) => p.blobs[1])).toEqual(['calendar', 'calendar', 'calendar', 'calendar', 'advent']);
    // the calendar's page names no door; a door's address names its own, in the seventh place, as its play line does
    expect(events.points[0].blobs).toHaveLength(5);
    expect(events.points[4].blobs).toEqual([events.points[4].blobs[0], 'advent', version, '', 'none', '', '1']);
    // countLanding names a door only on a door's address, and only one on the calendar
    const direct = memoryEvents();
    countLanding(direct, landing('/advent/2026/5'), 'advent', undefined, 25);
    countLanding(direct, landing('/'), 'home', undefined, 5);
    expect(direct.points.map((p) => p.blobs.length)).toEqual([5, 5]);
  });

  it('writes a landing on the calendar’s page from a poster’s QR code with the word poster, on every page that counts one, and keeps nothing of the address', async () => {
    const events = memoryEvents();
    // a phone's camera opens the QR code's address with no referrer: the tag decides
    const res = await handleRequest(landing('/nb/julekalender/?utm_source=poster'), assets({ EVENTS: events }));
    expect(res.headers.get('x-answered-by')).toBe('assets');
    expect(events.points).toEqual([{ indexes: ['landing'], blobs: ['', 'calendar', version, '', 'poster'], doubles: [0, 1, 0, 0, 0, 0] }]);
    await handleRequest(landing('/advent/?utm_source=Poster&utm_campaign=jul-2026&utm_medium=print'), assets({ EVENTS: events }));
    await handleRequest(landing('/es/calendario-de-adviento/?utm_source=chat'), assets({ EVENTS: events }));
    // the same link reposted where a referrer comes with it counts as that place
    await handleRequest(landing('/advent/?utm_source=poster', { referer: 'https://m.facebook.com/' }), assets({ EVENTS: events }));
    expect(events.points.map((p) => [p.blobs[1], p.blobs[4]])).toEqual([
      ['calendar', 'poster'],
      ['calendar', 'poster'],
      ['calendar', 'chat'],
      ['calendar', 'facebook']
    ]);
    // a home page, a share address, a daily's and a door's count it the same way
    const pages = memoryEvents();
    const homes = {
      ASSETS: { fetch: async (request: Request) => new Response(`home ${new URL(request.url).pathname}`, { status: 200, headers: { 'x-answered-by': 'assets' } }) },
      EVENTS: pages
    };
    await handleRequest(landing('/nb/?utm_source=poster'), homes);
    await handleRequest(landing(`/p/${EASY}?utm_source=chat`), assets({ EVENTS: pages }));
    await handleRequest(landing(`/daily/${DAILY.date}?utm_source=poster`), assets({ EVENTS: pages }));
    await handleRequest(landing('/nb/advent/2026/1?utm_source=poster'), assets({ EVENTS: pages }), undefined, undefined, () => Date.parse('2026-12-06T12:00:00Z'));
    expect(pages.points.map((p) => [p.blobs[1], p.blobs[4]])).toEqual([
      ['home', 'poster'],
      ['p', 'chat'],
      ['daily', 'poster'],
      ['advent', 'poster']
    ]);
    expect(pages.points[3].blobs.at(-1)).toBe('1');
    // nothing of the address is written: not the parameter, not its other values
    const written = JSON.stringify([...events.points, ...pages.points]);
    for (const part of ['utm', 'Poster', 'jul-2026', 'print', 'julekalender']) expect(written).not.toContain(part);
    // from inside the site, a robot or a preview: no landing, tag or not
    for (const request of [
      landing('/advent/?utm_source=poster', { referer: `${SITE}/` }),
      landing('/advent/?utm_source=poster', { 'user-agent': 'facebookexternalhit/1.1' }),
      landing('/advent/?utm_source=poster', {}, 'HEAD')
    ])
      await handleRequest(request, assets({ EVENTS: events }));
    expect(events.points).toHaveLength(4);
  });

  it('writes a poster’s landing as poster when an Android phone scans the code with Google Lens or its own camera, which name the scanning app', async () => {
    const android = 'Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
    const scan = (path: string, app: string) => landing(path, { 'user-agent': android, referer: `android-app://${app}/` });
    const apps = ['com.google.android.googlequicksearchbox', 'com.google.ar.lens', 'com.sec.android.app.camera'];
    const events = memoryEvents();
    for (const path of ['/advent/?utm_source=poster', '/nb/julekalender/?utm_source=poster', '/es/calendario-de-adviento/?utm_source=poster'])
      for (const app of apps) await handleRequest(scan(path, app), assets({ EVENTS: events }));
    expect(events.points).toHaveLength(9);
    for (const p of events.points) expect(p.blobs).toEqual(['', 'calendar', version, '', 'poster']);
    // a home page, a share address, a daily's and a door's the same way
    const pages = memoryEvents();
    const homes = {
      ASSETS: { fetch: async (request: Request) => new Response(`home ${new URL(request.url).pathname}`, { status: 200, headers: { 'x-answered-by': 'assets' } }) },
      EVENTS: pages
    };
    await handleRequest(scan('/nb/?utm_source=poster', apps[0]), homes);
    await handleRequest(scan(`/p/${EASY}?utm_source=poster`, apps[1]), assets({ EVENTS: pages }));
    await handleRequest(scan(`/daily/${DAILY.date}?utm_source=poster`, apps[2]), assets({ EVENTS: pages }));
    await handleRequest(scan('/nb/advent/2026/1?utm_source=poster', apps[0]), assets({ EVENTS: pages }), undefined, undefined, () => Date.parse('2026-12-06T12:00:00Z'));
    expect(pages.points.map((p) => [p.blobs[1], p.blobs[4]])).toEqual([
      ['home', 'poster'],
      ['p', 'poster'],
      ['daily', 'poster'],
      ['advent', 'poster']
    ]);
    // the same link reposted on a site still counts as that site, from an Android phone too
    const web = memoryEvents();
    await handleRequest(landing('/nb/julekalender/?utm_source=poster', { 'user-agent': android, referer: 'https://m.facebook.com/' }), assets({ EVENTS: web }));
    await handleRequest(landing('/nb/julekalender/?utm_source=poster', { 'user-agent': android, referer: 'https://www.facebook.com/' }), assets({ EVENTS: web }));
    expect(web.points.map((p) => p.blobs[4])).toEqual(['facebook', 'facebook']);
    // nothing of the address or the app is written
    const written = JSON.stringify([...events.points, ...pages.points, ...web.points]);
    for (const part of ['utm', 'android', 'lens', 'googlequicksearchbox', 'camera', 'julekalender']) expect(written).not.toContain(part);
  });
});

describe('the owner’s papers that list what the app sends', () => {
  const read = (file: string) => new TextDecoder().decode(readFileSync(file));

  it('the Play listing describes the counts for starts, finishes, shares and Import ratings in each language', () => {
    const listing = read('promo/play/listing.md');
    const disclosures = {
      en: 'reports when you start or finish a game, share something or view the rating of a pasted puzzle in Import',
      nb: 'melder appen som standard fra når du starter eller fullfører et spill, deler noe eller ser vanskelighetsgraden til en oppgave du har limt inn i Importer',
      es: 'la app avisa cuando empiezas o terminas una partida, compartes algo o consultas la dificultad de un sudoku que has pegado en Importar',
      de: 'meldet die App online, wenn du eine Partie beginnst oder beendest, etwas teilst oder unter „Importieren“ die Bewertung eines eingefügten Sudokus ansiehst',
      fr: 'l’application signale les débuts et fins de partie, les partages et l’affichage de la difficulté d’une grille collée dans « Importer »'
    };
    const descriptions = [...listing.matchAll(/\*\*Full description\*\* \([\d,]+ of 4,000\)\n\n```text\n([\s\S]*?)\n```/g)].map((m) => m[1]);
    expect(descriptions).toHaveLength(HOME_LANGS.length);
    for (const lang of HOME_LANGS) {
      const privacy = PAGES_SITE + (lang === 'en' ? '' : `/${lang}`) + PRIVACY_URL;
      const text = descriptions.find((d) => d.includes(privacy));
      expect(text, lang).toContain(disclosures[lang]);
      expect(text, lang).toContain(String(PRACTICE_TECHS.length));
      expect(text, lang).toContain(String(ALL_TECHS.length));
    }
  });

  it('counts the Play fields and keeps every language within the character limits', () => {
    const listing = read('promo/play/listing.md');
    const fields = [...listing.matchAll(/\*\*([^*]+)\*\* \(([\d,]+) of ([\d,]+)\)\n\n```text\n([\s\S]*?)\n```/g)];
    const limits = { 'App name': 30, 'Short description': 80, 'Full description': 4000 };
    for (const [label, limit] of Object.entries(limits)) {
      const blocks = fields.filter((m) => m[1] === label);
      expect(blocks, label).toHaveLength(HOME_LANGS.length);
      for (const [, , count, maximum, text] of blocks) {
        expect(Number(maximum.replace(',', ''))).toBe(limit);
        expect([...text].length).toBe(Number(count.replace(',', '')));
        expect([...text].length).toBeLessThanOrEqual(limit);
      }
    }
    const notes = [...listing.matchAll(/<([a-z]{2}-[A-Z]{2})>\n([^\n]+)\n<\/\1>/g)];
    expect(notes.map((m) => m[1])).toEqual(['en-US', 'no-NO', 'es-ES', 'de-DE', 'fr-FR']);
    for (const [, locale, text] of notes) {
      expect([...text].length, locale).toBeLessThanOrEqual(500);
      expect(listing).toContain(`${locale} ${[...text].length}`);
    }
  });

  it('the analytics runbook names every event and every kind of share the Worker takes', () => {
    const runbook = read('docs/connect-the-analytics.md');
    const columns = runbook.slice(runbook.indexOf('What each column holds'));
    for (const event of [...APP_EVENTS, 'landing']) expect(columns, event).toContain(`\`${event}\``);
    for (const kind of SHARE_KINDS) expect(columns, kind).toContain(`\`${kind}\``);
    expect(columns).toContain('for a rating\nchecked the level shown again');
  });
});
