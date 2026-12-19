/**
 * The Worker in front of sudokui.app (wrangler.jsonc, "main"). The site is
 * still static: a request that matches a file in dist/ is answered by
 * Cloudflare's asset hosting before this code runs, free and uncounted.
 * This runs only for the paths that are not files, and for the three home
 * pages, and it knows these:
 *
 * - the share address of a puzzle, /p/<81 cells> under any language root
 *   (src/content/share.ts), the address of a published daily,
 *   /daily/<date> (src/content/dailies.ts), and of a door of the advent
 *   calendar, /advent/<year>/<door> (src/content/advent.ts; a door whose
 *   day has not come anywhere on earth previews with the day it opens and
 *   no puzzle): answered with the app's own
 *   shell, whose head describes the puzzle so a chat app or a crawler
 *   unfurls a proper preview; the app then boots from the path as it does
 *   from the home page;
 * - the daily's API, /api/daily/<n>/summary and /api/daily/<n>/send
 *   (and the routes of older builds, /stats and /result)
 *   (worker/daily.ts), over D1 when it is bound and its tables exist, and
 *   answering 503 otherwise, so play is never affected;
 * - the telemetry route, POST /api/t (worker/telemetry.ts): the app's
 *   counts of games started and solved, written to Workers Analytics
 *   Engine; a share address counts a landing there too when a person
 *   arrives from outside the site;
 * - the report route, POST /api/feedback (worker/feedback.ts): a report
 *   from the app's dialog, e-mailed to the person who runs sudokUI through
 *   Email Routing, and stored nowhere;
 * - the private dashboard, /admin (worker/admin.ts), behind Cloudflare
 *   Access, reading those counts back; a 404 until its secrets are set,
 *   and for any request without a valid Access token (worker/access.ts);
 *   it keeps each closed day's games in the database as it goes, and so
 *   does the daily Cron Trigger (handleScheduled, worker/gameDays.ts);
 * - the home pages, /, /nb/, /es/, /de/ and /fr/ (HOME_PATHS), which wrangler.jsonc
 *   sends here first: a person arriving from outside the site counts a
 *   landing, as on a share address, and the page is the assets' own,
 *   unchanged. A browser that already holds the app answers these from
 *   its service worker and never asks, so this counts mostly first
 *   visits;
 * - the advent calendar's public page, /advent/, /nb/julekalender/,
 *   /es/calendario-de-adviento/, /de/adventskalender/ and
 *   /fr/calendrier-de-l-avent/ (CALENDAR_PATHS), a static file the
 *   service worker never answers: a person arriving from outside the site
 *   counts a landing as on a home page, with `calendar`, and the page is
 *   the assets' own, unchanged.
 *
 * Everything else goes back to the assets, which answer with the 404
 * page of the nearest language.
 *
 * Budget (docs/online-goals.md): one invocation per share landing, one
 * asset fetch and a string fill; one invocation and one asset fetch per
 * request for a home page that reaches the Worker; one invocation and one bounded D1 read
 * per statistics request (edge-cached a minute), two writes and one read
 * per submitted result; one invocation and at most 25 data points per
 * telemetry batch; one scheduled run a day (handleScheduled): one query of
 * the analytics, one D1 read and, for the days missing, one batch. No
 * identifier, no cookie, nothing stored that names a player.
 */
import { shareParamsOf, renderSharePage } from '../src/content/share';
import dailies from '../src/content/dailies.json';
import type { Daily } from '../src/content/dailies';
import { EARLY_DAYS } from '../src/content/dailies';
import advent from '../src/content/advent.json';
import type { AdventDoor } from '../src/content/advent';
import { handleDailyApi, d1Store, D1Like } from './daily';
import { handleTelemetry, countLanding, AnalyticsEngineLike } from './telemetry';
import { handleAdmin, keepGameDays, ADMIN_PATH, AdminOptions } from './admin';
import { handleFeedback, SendEmailLike } from './feedback';
import { ADVENT_URLS } from '../src/content/staticRoutes';
import { EmailMessage } from 'cloudflare:email';

/**
 * What wrangler.jsonc binds: the static assets in dist/, the database, the
 * analytics dataset; and the dashboard's four secrets, set by hand
 * (docs/connect-the-analytics.md): the SQL API's account id and token, and
 * the Access team domain and application AUD tag that its visitors'
 * tokens are checked against; and the reports' sender, Email Routing's
 * send_email binding, with the verified address it sends to
 * (docs/connect-the-feedback.md)
 */
export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: D1Like;
  EVENTS?: AnalyticsEngineLike;
  ADMIN_ACCOUNT_ID?: string;
  ADMIN_TOKEN?: string;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  FEEDBACK?: SendEmailLike;
  FEEDBACK_TO?: string;
}

/** what the runtime hands a fetch handler besides the request and the bindings */
export interface Context {
  waitUntil(promise: Promise<unknown>): void;
}

/** what the runtime hands the scheduled handler: when the Cron Trigger was due, and which one */
export interface ScheduledLike {
  scheduledTime: number;
  cron?: string;
}

/** the built app shell with its placeholders intact (vite.config.ts, homePages) */
export const SHARE_TEMPLATE = '/share.tpl';

/** the app's home page in each language, which wrangler.jsonc's run_worker_first sends here (src/content/home.ts) */
export const HOME_PATHS = ['/', '/nb/', '/es/', '/de/', '/fr/'];

/** the advent calendar's public page in each language (src/content/adventPage.ts), which run_worker_first sends here too */
export const CALENDAR_PATHS: string[] = Object.values(ADVENT_URLS);

/**
 * A share page names the current build's hashed scripts, which a deploy
 * replaces, so a browser must ask again each time, as it does for the
 * app's own index.html; chat apps keep their previews on their own terms
 */
const CACHE_CONTROL = 'public, max-age=0, must-revalidate';

/** the edge cache, where the runtime has one (a custom domain); none on workers.dev or under test */
function edgeCache(): Cache | null {
  const c = (globalThis as { caches?: { default?: Cache } }).caches;
  return c && c.default ? c.default : null;
}

/** `admin` stands in for the dashboard's API and Access keys under test, `now` for the clock */
export async function handleRequest(request: Request, env: Env, ctx?: Context, admin?: AdminOptions, now?: () => number): Promise<Response> {
  const api = await handleDailyApi(request, env.DB ? d1Store(env.DB) : null, {
    cache: edgeCache(),
    waitUntil: ctx ? (p) => ctx.waitUntil(p) : undefined
  });
  if (api) return api;
  const telemetry = await handleTelemetry(request, env.EVENTS ?? null);
  if (telemetry) return telemetry;
  const feedback = await handleFeedback(request, {
    sender: env.FEEDBACK ?? null,
    to: env.FEEDBACK_TO,
    makeMessage: (from, to, raw) => new EmailMessage(from, to, raw)
  });
  if (feedback) return feedback;

  const url = new URL(request.url);
  if (url.pathname === ADMIN_PATH || url.pathname === ADMIN_PATH + '/') {
    // without its secrets, or without a valid Access token, the dashboard is an unknown path
    return (await handleAdmin(request, env, admin)) ?? env.ASSETS.fetch(request);
  }
  if (HOME_PATHS.includes(url.pathname)) {
    // a person arriving from outside the site is a landing, counted once;
    // the page itself is the file, as if the Worker were not here
    countLanding(env.EVENTS, request, 'home');
    return env.ASSETS.fetch(request);
  }
  if (CALENDAR_PATHS.includes(url.pathname)) {
    // the same for the calendar's page: counted once, answered with the file
    countLanding(env.EVENTS, request, 'calendar');
    return env.ASSETS.fetch(request);
  }
  // the latest local date anywhere: a player a day ahead of UTC (EARLY_DAYS) sees a door open that UTC has not reached
  const latest = new Date((now ? now() : Date.now()) + EARLY_DAYS * 86_400_000).toISOString().slice(0, 10);
  const share = request.method === 'GET' || request.method === 'HEAD' ? shareParamsOf(url, dailies as Daily[], advent as AdventDoor[], latest) : null;
  if (!share) return env.ASSETS.fetch(request);

  const template = await env.ASSETS.fetch(new Request(new URL(SHARE_TEMPLATE, url).toString(), { method: 'GET' }));
  // without the template there is no page to render; the assets' answer
  // (a 404) is still honest, and the app's hash links keep working
  if (!template.ok) return env.ASSETS.fetch(request);

  // a person arriving from outside the site is a landing, counted once; a door's with its door
  countLanding(env.EVENTS, request, share.daily ? 'daily' : share.advent ? 'advent' : 'p', share.level, share.advent?.door);
  const html = renderSharePage(await template.text(), share);
  return new Response(request.method === 'HEAD' ? null : html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': CACHE_CONTROL,
      // the <meta> says so too; this covers clients that read headers only
      'x-robots-tag': 'noindex'
    }
  });
}

/**
 * The headers every answer carries, the Worker's own and the files it
 * passes on alike; public/_headers names the same for the files the
 * asset hosting serves without the Worker. No other site may frame a
 * page, no browser guesses a type, and the page may use the camera (the
 * scanner, src/ui/Dialogs.tsx) and nothing else of the device. The policy
 * names no script or style source: the pages' own inline scripts stay as
 * they are
 */
export const SECURITY_HEADERS: Record<string, string> = {
  'content-security-policy': "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()'
};

/** an answer with SECURITY_HEADERS set; a header it already has is kept */
export function withSecurityHeaders(response: Response): Response {
  // the assets' answers have headers that cannot be changed: a copy can
  const out = new Response(response.body, response);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) if (!out.headers.has(name)) out.headers.set(name, value);
  return out;
}

/**
 * The daily Cron Trigger (wrangler.jsonc, triggers, at 01:17 UTC): the
 * closed days' games kept in the database (worker/gameDays.ts), the days
 * Analytics Engine still holds that the table lacks, as every load of
 * /admin does too. Without the database or the dashboard's secrets it does
 * nothing; a read or a write that fails fails the run, with the
 * database's or the API's own error in its message, which Cloudflare lists
 * among the Worker's cron events
 */
export async function handleScheduled(event: ScheduledLike, env: Env, doFetch: typeof fetch = fetch): Promise<void> {
  await keepGameDays(env, new Date(event.scheduledTime), doFetch);
}

export default {
  fetch: async (request: Request, env: Env, ctx: Context) => withSecurityHeaders(await handleRequest(request, env, ctx)),
  scheduled: async (event: ScheduledLike, env: Env) => handleScheduled(event, env)
};
