import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { version } from './package.json';
import { execSync } from 'node:child_process';

/**
 * The build's own name, 1.0.0+abc1234: package.json's version and the
 * commit it was built from, so the app's Info dialog, a bug report and
 * every counted line say which deploy they came from. Cloudflare's Workers
 * Builds sets WORKERS_CI_COMMIT_SHA, GitHub Actions GITHUB_SHA; a local
 * build asks git, and a build with no git at all is the version alone.
 */
function buildCommit(): string {
  const fromCi = process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA;
  if (fromCi) return fromCi;
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
}
const revision = buildCommit();
const FULL_COMMIT = /^[0-9a-f]{7,40}$/.test(revision) ? revision : '';
const COMMIT = FULL_COMMIT.slice(0, 7);
const BUILD_VERSION = COMMIT ? `${version}+${COMMIT}` : version;
/** a build with no commit to name it by: its time instead, so nothing it precaches is taken for an older copy */
const BUILD_STAMP = String(Date.now());
import type { Plugin } from 'vite';
import { STATIC_ROUTES, OFFLINE_PAGES } from './src/content/staticRoutes';
import { WEB_MANIFEST, SCREENSHOTS_GLOB } from './src/content/manifest';
import { renderHome, homeLangOfPath, HOME_LANGS, APP_NAVIGATION } from './src/content/home';
import { shareParamsOf, renderSharePage } from './src/content/share';
import { handleDailyApi, memoryStore } from './worker/daily';
import { handleTelemetry, memoryEvents } from './worker/telemetry';
import { handleFeedback, FEEDBACK_PATH } from './worker/feedback';
import dailies from './src/content/dailies.json';
import type { Daily } from './src/content/dailies';
import advent from './src/content/advent.json';
import type { AdventDoor } from './src/content/advent';
import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * Serves the static pages (/learn/, the landing pages) on the dev server
 * too. In production they are files written by scripts/build-learn.ts;
 * here they are built on request from the live content modules, so a
 * change to the copy shows on reload.
 */
function staticPagesDev(): Plugin {
  return {
    name: 'sudokui-static-pages-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split(/[?#]/)[0];
        if (!STATIC_ROUTES.test(url)) return next();
        try {
          const mod = await server.ssrLoadModule('/src/content/learnPages.ts');
          const want = url.endsWith('/') ? url : url + '/';
          const page = mod.buildLearnPages().find((p: { url: string }) => p.url === want);
          if (page) {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(page.html);
            return;
          }
          const asset = mod.buildLearnAssets().find((a: { path: string }) => '/' + a.path === url);
          if (asset) {
            res.setHeader('Content-Type', 'image/svg+xml');
            res.end(asset.content);
            return;
          }
        } catch (err) {
          server.config.logger.error(String(err));
        }
        next();
      });
    }
  };
}

/**
 * The home page in every language: / in English, /nb/, /es/, /de/ and /fr/
 * in Norwegian, Spanish, German and French (src/content/home.ts), and the share pages,
 * /p/<puzzle> under each of them (src/content/share.ts). index.html is
 * their template.
 *
 * - The dev server answers /nb/, /es/, /de/, /fr/ and the share addresses with
 *   index.html too, and fills it for the address it was asked for.
 * - The build fills dist/index.html in English once Vite and the other
 *   plugins are done with it, and writes nb/, es/, de/ and fr/index.html
 *   from the same page, with the same scripts and styles, so the service
 *   worker precaches every one and each language's home works offline. It also
 *   keeps that built page with its placeholders intact as share.tpl, which
 *   the Worker (worker/index.ts) fills for each share address on request.
 */
/**
 * The Worker's API on the dev and preview servers: the daily's
 * (worker/daily.ts) over a store in memory, so the win screen's statistics
 * work locally and in the browser smoke test without a database, and the
 * telemetry route (worker/telemetry.ts) over a dataset in memory, so the
 * app's beacons are answered and nothing is logged; and the report route
 * (worker/feedback.ts) over an outbox in memory, so a report is checked as
 * the Worker checks it and nothing is e-mailed. All of it is forgotten
 * when the server stops.
 */
function workerApi(): (req: IncomingMessage, res: ServerResponse, next: () => void) => void {
  const store = memoryStore();
  const events = memoryEvents();
  const outbox: unknown[] = [];
  const feedback = { sender: { send: async (m: unknown) => void outbox.push(m) }, to: 'owner@example.invalid', makeMessage: (from: string, to: string, raw: string) => ({ from, to, raw }) };
  return (req, res, next) => {
    const url = req.url ?? '';
    const path = url.split(/[?#]/)[0];
    if (!url.startsWith('/api/daily/') && path !== '/api/t' && path !== FEEDBACK_PATH) return next();
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', async () => {
      const body = chunks.length ? Buffer.concat(chunks) : null;
      const request = new Request(`http://localhost${url}`, {
        method: req.method,
        headers: Object.entries(req.headers).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v] as [string, string]] : [])),
        body: body && req.method !== 'GET' && req.method !== 'HEAD' ? body : undefined
      });
      const response =
        (await handleDailyApi(request, store)) ??
        (await handleTelemetry(request, events)) ??
        (await handleFeedback(request, feedback)) ??
        new Response('not found', { status: 404 });
      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(Buffer.from(await response.arrayBuffer()));
    });
  };
}

function homePages(): Plugin[] {
  const pathOf = (url: string) => url.split(/[?#]/)[0];
  const shareOf = (url: string) => {
    const [pathname, search = ''] = url.split('#')[0].split(/\?(.*)/s);
    // a door's page as the Worker renders it, by the latest local date anywhere (worker/index.ts)
    const latest = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    return shareParamsOf({ pathname, search: search ? `?${search}` : '' }, dailies as Daily[], advent as AdventDoor[], latest);
  };
  return [
    {
      name: 'sudokui-home-dev',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use(workerApi());
        server.middlewares.use((req, _res, next) => {
          const url = req.url ?? '';
          if (homeLangOfPath(pathOf(url)) || shareOf(url)) req.url = '/index.html';
          next();
        });
      },
      // `vite preview` serves dist/ as files only, so it answers the share
      // addresses here, from share.tpl, as the Worker does in production,
      // and the daily's API over a store in memory: the browser smoke test
      // (tests/e2e) lands on a share address and submits a daily
      configurePreviewServer(server) {
        server.middlewares.use(workerApi());
        server.middlewares.use((req, res, next) => {
          const share = shareOf(req.url ?? '');
          if (!share) return next();
          let tpl: string;
          try {
            tpl = readFileSync(resolve(server.config.root, server.config.build.outDir, 'share.tpl'), 'utf8');
          } catch {
            return next();
          }
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(renderSharePage(tpl, share));
        });
      },
      transformIndexHtml: {
        order: 'pre',
        handler: (html, ctx) => {
          if (!html.includes('<!--home:')) return html;
          const url = ctx.originalUrl ?? ctx.path;
          const share = shareOf(url);
          return share ? renderSharePage(html, share) : renderHome(html, homeLangOfPath(pathOf(url)) ?? 'en');
        }
      }
    },
    {
      name: 'sudokui-home-build',
      apply: 'build',
      // after vite:build-html, which emits index.html with its scripts,
      // styles and every plugin's transformIndexHtml applied
      enforce: 'post',
      configResolved(config) {
        // nb/index.html sits one folder down: its script and style
        // addresses only work there if they are absolute
        if (config.base !== '/') throw new Error('the home pages need base "/" (vite.config.ts, homePages)');
      },
      generateBundle(_, bundle) {
        const page = bundle['index.html'];
        if (page?.type !== 'asset') return this.error('index.html is not in the bundle');
        const built = typeof page.source === 'string' ? page.source : new TextDecoder().decode(page.source);
        this.emitFile({ type: 'asset', fileName: 'share.tpl', source: built });
        page.source = renderHome(built, 'en');
        for (const lang of HOME_LANGS) {
          if (lang !== 'en') this.emitFile({ type: 'asset', fileName: `${lang}/index.html`, source: renderHome(built, lang) });
        }
      }
    }
  ];
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(BUILD_VERSION),
    __APP_COMMIT__: JSON.stringify(FULL_COMMIT)
  },
  // the browsers Vite 5 built for, by default. Vite 7 moved its default to
  // the newer "baseline widely available" set (Safari 16, Chrome 107),
  // which would have shut out the older iPhones and iPads a sudoku app
  // still meets; this keeps them in
  build: {
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
    rolldownOptions: {
      // the app, and the rating page's script (src/ratePage/ratePage.ts):
      // the page imports it the first time a visitor presses Rate, by the
      // name the build gives it (scripts/build-learn.ts, RATE_SCRIPT), and
      // calls what it exports, so an entry keeps its exports. The two share
      // the engine's worker and whatever else both use, as chunks of their own
      input: { index: resolve(__dirname, 'index.html'), ratePage: resolve(__dirname, 'src/ratePage/ratePage.ts') },
      preserveEntrySignatures: 'exports-only'
    }
  },
  plugins: [
    react(),
    staticPagesDev(),
    homePages(),
    VitePWA({
      // a new build waits until the player accepts it (src/main.tsx): an
      // open tab keeps the files it started with, so a deploy never breaks
      // a game in progress
      registerType: 'prompt',
      injectRegister: null,
      // Nutella (src/ui/Poodle.tsx and the pause card) is there offline too
      includeAssets: ['icon.svg', 'poodle.png'],
      workbox: {
        // The app lives at "/", "/nb/" and "/es/" and at the share
        // addresses, /p/<puzzle>, under them (src/content/home.ts,
        // APP_NAVIGATION; src/content/share.ts), so only those may fall
        // back to the app shell. The static pages are real documents: left
        // to the default, an installed app would answer their URLs with the
        // game instead of the article.
        navigateFallbackAllowlist: [APP_NAVIGATION],
        navigateFallbackDenylist: [STATIC_ROUTES],
        // and they stay out of the precache: they are generated after this
        // step anyway, but a player should never download 80 articles. So
        // do the 404 pages, in every language. And the pictures a chat app
        // shows for a shared link (public/og/: the bands' cards and the 24
        // pictures of the advent calendar's doors, about 2 MB of them) are
        // for the chat app, which fetches them from the site: the app never
        // shows one, so no player downloads them. The build still copies
        // them to dist/og/, where the links point.
        // The install sheet's pictures (public/screenshots/) are the
        // browser's, shown before the app is installed: never precached.
        // The rating page's own script is the page's, fetched by a visitor
        // who presses Rate there: no player of the app needs it, so no
        // install downloads it (what it shares with the app, the engine's
        // worker above all, is the app's and is precached as before).
        // The two local faces stay available on the first offline visit to Settings.
        globPatterns: ['**/*.{js,wasm,css,html,woff2}'],
        globIgnores: ['learn/**', '**/404.html', 'og/**', 'assets/ratePage-*.js', SCREENSHOTS_GLOB],
        // all but the privacy page, which Settings opens in place: it
        // reads offline too (src/content/staticRoutes.ts, OFFLINE_PAGES).
        // scripts/build-learn.ts writes it after this step, so it is named
        // here, with the commit for its revision: each new build fetches it
        // afresh, and an old copy never outlives the code it describes
        additionalManifestEntries: OFFLINE_PAGES.map((url) => ({ url: url.slice(1), revision: COMMIT || BUILD_STAMP }))
      },
      // src/content/manifest.ts: id, scope, shortcuts and the install sheet's pictures
      manifest: WEB_MANIFEST as any
    })
  ],
  test: {
    environment: 'node',
    // the browser smoke test is Playwright's (npm run test:e2e), a side
    // session's worktree under .claude/worktrees/ carries a copy of the
    // whole tree, tests included: those are its to run, not ours; and
    // .vite/ is git-ignored scratch (a local Playwright config and its
    // specs, scripts/hint-gallery.ts's page)
    exclude: ['**/node_modules/**', 'tests/e2e/**', '.claude/**', '.vite/**'],
    // the solver sweeps (truth, the walks, colouring, soundness) are
    // synchronous and run for 5 to 20 seconds. Vitest 2 only timed out a
    // test that awaited; since Vitest 4 a synchronous test over the limit
    // fails too, so the limit is the one the suite's long tests name
    testTimeout: 300_000,
    // the Workers runtime's own module, which only wrangler's bundle has
    alias: { 'cloudflare:email': resolve(__dirname, 'tests/stubs/cloudflare-email.ts') }
  }
} as any);
