import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { FIRST_PUZZLE } from '../src/content/firstPuzzle';
import dev from '../worker/dev';
import template from '../index.html?raw';

it('keeps the dev Worker separate from scheduled production jobs and live data', () => {
  const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  expect(config.env.dev).toMatchObject({
    name: 'sudokui-dev', main: 'worker/dev.ts', workers_dev: false, preview_urls: false,
    assets: { binding: 'ASSETS', run_worker_first: true },
    d1_databases: [], analytics_engine_datasets: [], send_email: [], triggers: { crons: [] }
  });
  expect(config.name).not.toBe(config.env.dev.name);
  expect(config.main).not.toBe(config.env.dev.main);
  expect(dev).not.toHaveProperty('scheduled');
});

// A dashboard binding added by mistake must never reach the app.
const assetsOnly = new Proxy({
  ASSETS: {
    async fetch(request: Request) {
      const path = new URL(request.url).pathname;
      return path === '/admin' ? new Response('missing', { status: 404 }) : new Response(path === '/share.tpl' ? template : 'file');
    }
  }
}, {
  get(target, key) {
    if (key !== 'ASSETS') throw new Error('Unexpected binding ' + String(key));
    return target.ASSETS;
  }
});
const get = (path: string, init?: RequestInit) =>
  dev.fetch(new Request('https://dev.sudokui.app' + path, init), assetsOnly, { waitUntil() {} });

it('serves assets and puzzle links with a dev marker and no indexing', async () => {
  for (const path of ['/', '/de/', '/assets/test.css', '/p/' + FIRST_PUZZLE.puzzle]) {
    const response = await get(path);
    expect(response.status).toBe(200);
    expect(response.headers.get('x-robots-tag')).toContain('noindex');
    expect(response.headers.get('x-sudokui-environment')).toBe('dev');
    if (path.startsWith('/p/')) expect(await response.text()).toContain('<html');
  }
});

it('does not expose admin, daily results or a working telemetry sink on dev', async () => {
  expect((await get('/admin')).status).toBe(404);
  expect((await get('/api/daily/1/summary')).status).toBe(503);
  const result = await get('/api/t', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
    body: JSON.stringify([{ event: 'completed', band: 'Hard', bucket: 36, standalone: false, version: '1.0.0', source: 'tab' }])
  });
  expect(result.status).toBe(503);
});
