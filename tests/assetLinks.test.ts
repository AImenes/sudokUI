// Digital Asset Links (docs/play-store-plan.md): the file that proves the
// app from Google Play and sudokui.app belong together, so the app opens
// the site without an address bar. It is public/.well-known/assetlinks.json,
// added once the owner has the two SHA-256 fingerprints (the app signing
// key Play makes at the first upload, and his upload key; android/README.md).
// Until then it does not exist, and the checks on its content wait for it.
//
// Google's verifier asks https://sudokui.app/.well-known/assetlinks.json
// and wants a 200, as application/json, with no redirect. The file is a
// static asset: Vite copies public/ into dist/ dot-folders and all,
// wrangler uploads every file of dist/ but .assetsignore, _redirects and
// _headers, and Cloudflare's asset hosting answers it before any Worker
// code, typed by its extension. These checks hold each link of that chain.
import { describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { handleRequest, withSecurityHeaders, Env } from '../worker/index';
import { memoryEvents } from '../worker/telemetry';
import { APP_NAVIGATION } from '../src/content/home';
import { STATIC_ROUTES } from '../src/content/staticRoutes';

const SITE = 'https://sudokui.app';
const PATH = '/.well-known/assetlinks.json';
const FILE = `public${PATH}`;
const PACKAGE = JSON.parse(readFileSync('android/twa-manifest.json', 'utf8')).packageId as string;
const text = (path: string) => readFileSync(path, 'utf8');

/** a SHA-256 certificate fingerprint as Play Console and keytool print it: 32 bytes, upper-case hex, colon-separated */
const FINGERPRINT = /^[0-9A-F]{2}(?::[0-9A-F]{2}){31}$/;

interface Statement {
  relation: string[];
  target: { namespace: string; package_name?: string; sha256_cert_fingerprints?: string[]; site?: string };
}

/** what is wrong with an assetlinks.json for the Play app, or [] when nothing is */
function assetLinksProblems(json: string, packageName: string): string[] {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return ['not JSON'];
  }
  if (!Array.isArray(data) || data.length === 0) return ['not a list of statements'];
  const ours = (data as Statement[]).filter(
    (s) => s?.target?.namespace === 'android_app' && s.target.package_name === packageName && Array.isArray(s.relation) && s.relation.includes('delegate_permission/common.handle_all_urls')
  );
  if (ours.length !== 1) return [`${ours.length} statements for ${packageName} with delegate_permission/common.handle_all_urls, not 1`];
  const prints = ours[0].target.sha256_cert_fingerprints;
  if (!Array.isArray(prints) || prints.length === 0) return ['no sha256_cert_fingerprints'];
  const problems = prints.filter((p) => typeof p !== 'string' || !FINGERPRINT.test(p)).map((p) => `not a SHA-256 fingerprint: ${String(p)}`);
  if (new Set(prints).size !== prints.length) problems.push('a fingerprint twice');
  if (prints.some((p) => /^(?:00:)+00$|^(?:FF:)+FF$/.test(p))) problems.push('a placeholder fingerprint');
  return problems;
}

describe('the checker', () => {
  const a = Array.from({ length: 32 }, (_, i) => (i * 7 + 16).toString(16).toUpperCase().padStart(2, '0')).join(':');
  const b = Array.from({ length: 32 }, (_, i) => (255 - i).toString(16).toUpperCase()).join(':');
  const statement = (prints: unknown[], pkg = 'app.sudokui', relation = ['delegate_permission/common.handle_all_urls']) =>
    JSON.stringify([{ relation, target: { namespace: 'android_app', package_name: pkg, sha256_cert_fingerprints: prints } }]);

  it('takes the file Bubblewrap and Play Console write, with both keys', () => {
    expect(assetLinksProblems(statement([a, b]), 'app.sudokui')).toEqual([]);
    expect(assetLinksProblems(statement([a]), 'app.sudokui')).toEqual([]);
  });

  it('refuses another package, another relation, a malformed or doubled fingerprint, and a placeholder', () => {
    expect(assetLinksProblems('[{', 'app.sudokui')).toEqual(['not JSON']);
    expect(assetLinksProblems('{}', 'app.sudokui')).toEqual(['not a list of statements']);
    expect(assetLinksProblems(statement([a], 'app.sudoku'), 'app.sudokui')).toHaveLength(1);
    expect(assetLinksProblems(statement([a], 'app.sudokui', ['delegate_permission/common.get_login_creds']), 'app.sudokui')).toHaveLength(1);
    expect(assetLinksProblems(statement([]), 'app.sudokui')).toEqual(['no sha256_cert_fingerprints']);
    expect(assetLinksProblems(statement([a.toLowerCase()]), 'app.sudokui')).toHaveLength(1);
    expect(assetLinksProblems(statement([a.replace(/:/g, '')]), 'app.sudokui')).toHaveLength(1);
    expect(assetLinksProblems(statement([a.slice(3)]), 'app.sudokui')).toHaveLength(1);
    expect(assetLinksProblems(statement([a, a]), 'app.sudokui')).toEqual(['a fingerprint twice']);
    expect(assetLinksProblems(statement([Array(32).fill('00').join(':')]), 'app.sudokui')).toEqual(['a placeholder fingerprint']);
  });
});

describe('public/.well-known/assetlinks.json', () => {
  it.runIf(existsSync(FILE))('names the Play app, the relation a TWA needs and its keys’ SHA-256 fingerprints', () => {
    expect(PACKAGE).toBe('app.sudokui');
    expect(assetLinksProblems(text(FILE), PACKAGE)).toEqual([]);
  });

  it('is copied into dist/.well-known/ by the build, as Vite copies public/, dot-folders included', async () => {
    // a build of its own, with no plugin, in a folder of its own: what the
    // site's build does with public/ (vite.config.ts names no publicDir)
    expect(text('vite.config.ts')).not.toMatch(/publicDir/);
    const root = mkdtempSync(join(tmpdir(), 'assetlinks-'));
    try {
      const statement = existsSync(FILE) ? text(FILE) : '[{"relation":["delegate_permission/common.handle_all_urls"]}]\n';
      mkdirSync(join(root, 'public/.well-known'), { recursive: true });
      writeFileSync(join(root, 'public/.well-known/assetlinks.json'), statement);
      writeFileSync(join(root, 'index.html'), '<!doctype html><title>t</title>');
      await build({ root, configFile: false, logLevel: 'silent', build: { outDir: join(root, 'dist'), emptyOutDir: true } });
      expect(readFileSync(join(root, 'dist/.well-known/assetlinks.json'), 'utf8')).toBe(statement);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('is uploaded with the other files: nothing tells wrangler to leave it out', () => {
    // wrangler skips only .assetsignore, _redirects, _headers and what an .assetsignore names
    expect(existsSync('public/.assetsignore')).toBe(false);
    expect(existsSync('public/_redirects')).toBe(false);
  });

  it('is a file the asset hosting answers before the Worker, with no redirect and its own type', () => {
    const config = JSON.parse(text('wrangler.jsonc').replace(/^\s*\/\/.*$/gm, ''));
    const matches = (pattern: string, path: string) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(path);
    expect(config.assets.run_worker_first.filter((p: string) => matches(p, PATH))).toEqual([]);
    expect(config.assets.directory).toBe('./dist');
    // html_handling redirects only .html files and folders; a .json file is served at its own path
    expect(config.assets.html_handling).toBe('auto-trailing-slash');
    // public/_headers adds the security headers to every file, and nothing that would change its type
    const rules = text('public/_headers')
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('#'));
    let applies = false;
    const headers: string[] = [];
    for (const line of rules) {
      if (!/^\s/.test(line)) applies = matches(line.trim(), PATH);
      else if (applies) headers.push(line.trim().split(':')[0].toLowerCase());
    }
    expect(headers.length).toBeGreaterThan(0);
    expect(headers.filter((h) => ['content-type', 'location', 'refresh'].includes(h))).toEqual([]);
    // an installed app's service worker never answers it with the game, and it is no static page
    expect(APP_NAVIGATION.test(PATH)).toBe(false);
    expect(STATIC_ROUTES.test(PATH)).toBe(false);
  });

  it('passes through the Worker unchanged and uncounted, should a request for it ever reach the Worker', async () => {
    const events = memoryEvents();
    const asked: string[] = [];
    const env: Env = {
      ASSETS: {
        fetch: async (request: Request) => {
          asked.push(new URL(request.url).pathname);
          return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });
        }
      },
      EVENTS: events
    };
    const asks: Record<string, string>[] = [{}, { 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', referer: 'android-app://app.sudokui/' }];
    for (const headers of asks) {
      const res = withSecurityHeaders(await handleRequest(new Request(SITE + PATH, { headers }), env));
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toBe('application/json');
      expect(res.headers.get('location')).toBeNull();
      expect(await res.text()).toBe('[]');
    }
    expect(asked).toEqual([PATH, PATH]);
    expect(events.points).toEqual([]);
  });
});
