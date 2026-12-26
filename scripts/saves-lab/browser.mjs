// A person at a browser: one real Chromium profile, opened first with one
// build and then with another, and the page's own buttons pressed.
//
// No server. Every request of the page is answered here, at one origin: the
// app's files from the dist folder of the build that is on, /api/ by a stub,
// and nothing else gets out.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { SOURCE, TODAY } from './grids.mjs';

const { chromium } = createRequire(`${SOURCE}/package.json`)('playwright');
/** the Chromium to use, where it is not Playwright's own (as in playwright.config.ts) */
const CHROMIUM = process.env.PW_CHROMIUM || undefined;
export const ORIGIN = 'http://127.0.0.1:4764';
/** an empty page of the same origin: the storage can be read and set there while no app is open */
const EMPTY = '/lab-empty-page';
export const FILLER = 'lab-filler';
const PROFILES = path.join(os.tmpdir(), 'sudokui-saves-lab');
/** the profiles of this run: several runs can go on at once */
const MINE = path.join(PROFILES, String(process.pid));
let stopping = false;
/** removes a folder. Chromium may still write in it for a moment after it is closed */
async function removed(dir) {
  for (let i = 0; i < 50 && fs.existsSync(dir); i++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      await new Promise((go) => setTimeout(go, 100));
    }
  }
}

/** a build: its folder, and the script its page loads, by which it is known */
export function buildAt(folder) {
  const dir = path.resolve(folder);
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const script = /<script type="module"[^>]* src="([^"]+)"/.exec(html)?.[1];
  if (!script || !fs.existsSync(path.join(dir, script))) throw new Error(`${dir} is no finished build: its index.html names no script that is there`);
  return { dir, script };
}

/** what the page says when a copy is in, and when it is out again */
const SAYS_IN = /\b(it|copy|everything) is in\b/i;
const SAYS_OUT = /\bis out again\b/i;

export class Profile {
  /**
   * `auto`: daily times are sent by themselves. `seed`: saves written before the app first starts.
   * `untouched`: not even the settings are written. `blocked`: cookies and site data are blocked for every site.
   */
  constructor(builds, name, { auto = false, seed = {}, untouched = false, blocked = false } = {}) {
    Object.assign(this, { builds, blocked });
    if (stopping) throw new Error('LAB: the run is stopped');
    fs.mkdirSync(MINE, { recursive: true });
    this.dir = fs.mkdtempSync(path.join(MINE, `${name}-`));
    if (blocked) {
      fs.mkdirSync(path.join(this.dir, 'Default'));
      fs.writeFileSync(path.join(this.dir, 'Default/Preferences'), JSON.stringify({ profile: { default_content_setting_values: { cookies: 2 } } }));
    }
    this.seed = untouched ? {} : {
      'sudokui-welcomed': '1',
      'sudokui-settings-v1': { version: 3, state: { theme: 'dark', themePicked: true, lang: 'en', ratingShown: 'sudokui', autoSendDaily: auto, countPlays: false } },
      ...seed
    };
    /** the time on this device: it stands still, and goes on two minutes with each solve */
    this.now = new Date(`${TODAY}T12:00:00Z`);
    /** every POST to /api/daily/<no>/send, and the build that sent it */
    this.sent = [];
    this.pageErrors = [];
  }

  /**
   * Opens the browser with a build ('new' or 'old'), at an address of the app, or with null at an empty page.
   * `offline` from the start; `answer`: what the server stub says to a time sent; `script`: runs before each page's own
   */
  async open(which, location = '/', { offline = false, answer = 'busy', script } = {}) {
    await this.close();
    if (this.gone || stopping) throw new Error('LAB: the run is stopped');
    Object.assign(this, { which, answer, offline });
    this.starting = chromium.launchPersistentContext(this.dir, {
      headless: true, handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false, executablePath: CHROMIUM, serviceWorkers: 'block', acceptDownloads: true, locale: 'en-US', timezoneId: 'UTC',
      viewport: { width: 1280, height: 960 }, reducedMotion: 'reduce',
      // (nothing leaves this machine, the browser's own calls home among it)
      args: ['--disable-background-networking', '--no-default-browser-check', '--disable-component-update', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
      env: Object.fromEntries(Object.entries(process.env).filter(([name]) => !/proxy/i.test(name)))
    });
    this.context = await this.starting;
    this.context.setDefaultTimeout(20000);
    await this.context.route('**/*', (route) => this.#answer(route));
    await this.context.clock.setFixedTime(this.now);
    if (!this.blocked)
      await this.context.addInitScript(([seed, empty]) => {
        if (window.location.pathname === empty || localStorage.getItem('sudokui-welcomed')) return;
        for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
      }, [this.seed, EMPTY]);
    if (script) await this.context.addInitScript(script);
    if (offline) await this.context.setOffline(true);
    this.page = this.#watched(this.context.pages()[0]);
    if (location === null) await this.page.goto(ORIGIN + EMPTY);
    else await this.go(location);
    return this;
  }

  #watched(page) {
    page.on('pageerror', (e) => this.pageErrors.push(`${this.which}: ${e.message}`));
    return page;
  }

  async #answer(route) {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname.startsWith('/api/')) {
      const send = /^\/api\/daily\/(\d+)\/send$/.exec(url.pathname);
      if (send && request.method() === 'POST') this.sent.push({ build: this.which, no: Number(send[1]), seconds: request.postDataJSON()?.seconds });
      if (this.offline) return route.abort('internetdisconnected');
      if (send && this.answer === 'success') {
        // as worker/daily.ts answers, and src/content/dailies.ts, asPublicStats, reads it
        const no = Number(send[1]);
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, accepted: true, stats: { no, count: 3, median: null } }) });
      }
      return route.fulfill({ status: 503, body: '' });
    }
    if (url.pathname === EMPTY) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>lab</title>' });
    const { dir } = this.builds[this.which];
    const file = path.join(dir, path.normalize(url.pathname));
    const found = file.startsWith(dir) && fs.existsSync(file) && fs.statSync(file).isFile();
    return route.fulfill({ path: found ? file : path.join(dir, 'index.html'), headers: { 'cache-control': 'no-store' } });
  }

  /** the requests a build made to send a time */
  sentBy = (which) => this.sent.filter((s) => s.build === which);

  /** to an address of the app, and until its board is there. (A new hash alone does not load the page anew, as with a link pasted into the address bar) */
  async go(location) {
    await this.page.goto(ORIGIN + location, { waitUntil: 'domcontentloaded' });
    await this.ready(location);
  }

  async ready(location = '/') {
    const { page } = this;
    await page.locator('.topbar .game-meta .level-badge').first().or(this.cover).first().waitFor();
    // the build is known by the script the page has loaded
    const script = await page.evaluate(() => document.querySelector('script[type="module"][src]')?.getAttribute('src'));
    if (script !== this.builds[this.which].script) throw new Error(`LAB: the page runs ${script}, and the ${this.which} build is ${this.builds[this.which].script}`);
    if (this.blocked || (await this.cover.isVisible())) return void (await page.waitForTimeout(500));
    const puzzle = /^\/#p=(.{81})/.exec(location)?.[1];
    const day = /^\/daily\/(.+)/.exec(location)?.[1];
    if (puzzle || day)
      await page.waitForFunction(([puzzle, day]) => {
        const info = JSON.parse(localStorage.getItem('sudokui-game-v1') || '{}').state?.info;
        return puzzle ? info?.puzzle === puzzle : info?.dailyKey === day;
      }, [puzzle, day]);
    // what a page does by itself as it starts (its own record, a time that waited) is done after this
    await page.waitForTimeout(250);
  }

  /** the cover over a page that does not hold the play, with its button */
  get cover() {
    return this.page.getByRole('button', { name: 'Play here' });
  }

  async reload() {
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await this.ready();
  }

  /** the connection goes or comes back, with the browser's own events */
  async setOffline(offline) {
    this.offline = offline;
    await this.context.setOffline(offline);
    await this.page.waitForTimeout(400);
  }

  /** closes the browser, as a person does: what it wrote is on the disk then */
  async close() {
    const { context } = this;
    this.context = null;
    if (context) this.closing = context.close();
    await this.closing;
  }
  async remove() {
    this.gone = true;
    // (a browser that is just starting would write the folder again)
    await this.starting?.catch(() => {});
    await this.close().catch(() => {});
    await removed(this.dir);
  }

  // ---- the storage itself

  /** every key and its text, but for the lab's filler */
  storage = () => this.page.evaluate((filler) => Object.fromEntries(Object.entries({ ...localStorage }).filter(([key]) => key !== filler)), FILLER);
  save = async (name) => JSON.parse((await this.storage())[`sudokui-${name}-v1`] || 'null')?.state ?? null;

  /** all that is stored replaced by this, with no app open to write over it. `location`: where the app is opened then */
  async restore(saves, location = '/') {
    await this.page.goto(ORIGIN + EMPTY);
    await this.page.evaluate((saves) => {
      localStorage.clear();
      for (const [key, value] of Object.entries(saves)) localStorage.setItem(key, value);
    }, saves);
    await this.go(location);
  }

  // ---- the page's own buttons

  get you() {
    return this.page.locator('.you-dialog');
  }

  /** every dialog closed */
  async dismiss() {
    for (let i = 0; i < 6; i++) {
      if (await this.you.isVisible()) await this.you.locator('.close-btn').first().click();
      else if (await this.page.locator('[role=dialog]:visible').count()) await this.page.keyboard.press('Escape');
      else return;
      await this.page.waitForTimeout(80);
    }
  }

  /** You, its first page: what the app shows of the past, in one line */
  async home() {
    await this.dismiss();
    await this.page.locator('.topbar .gear').click();
    await this.page.locator('.pref-index .pref-you').click();
    await this.you.locator('[data-page=home]').waitFor();
    return (await this.you.locator('.you-panel').innerText()).replace(/\u00ad/g, '').replace(/\s*\n\s*/g, ' / ');
  }
  /** You, Back up and restore */
  async copyPage() {
    if (!(await this.you.isVisible())) await this.home();
    if (!(await this.you.locator('[data-page=copy]').isVisible())) {
      if (await this.you.locator('[data-page=home]').isVisible()) await this.you.locator('.you-foot').click();
      else await this.you.locator('.pref-back').first().click();
      await this.you.locator('[data-page=copy]').waitFor();
    }
  }
  /** Save a copy: the file it makes */
  async saveCopy() {
    await this.copyPage();
    const [download] = await Promise.all([this.page.waitForEvent('download'), this.you.locator('button').filter({ hasText: 'Save a copy' }).click()]);
    return JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  }
  /** a copy saved, and You closed again */
  async exported() {
    await this.dismiss();
    const copy = await this.saveCopy();
    await this.dismiss();
    return copy;
  }

  /** the sentences You shows now */
  sentences = async () => (await this.you.locator('p, strong, td, th, li').allInnerTexts()).map((s) => s.replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean);

  /** every line of text on the page */
  lines = async () => (await this.page.locator('body').innerText()).split('\n').map((s) => s.replace(/\u00ad/g, '').trim()).filter(Boolean);

  /** Bring in a copy, as far as the question: all the page says of it. `asked`: there is a button to bring it in */
  async choose(copy) {
    await this.copyPage();
    const file = this.you.locator('input[type=file]');
    // (a build may take the way in off the page where nothing can be kept)
    if (!(await file.count()) || (await file.isDisabled())) return { sentences: await this.sentences(), asked: false };
    await file.setInputFiles({ name: 'sudokui-history.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(copy, null, 1)) });
    await this.page.waitForFunction(() => {
      const you = document.querySelector('.you-dialog');
      return you?.querySelector('[data-page=found]') || [...(you?.querySelectorAll('[role=status], [role=alert]') ?? [])].some((one) => one.textContent);
    });
    return { sentences: await this.sentences(), asked: await this.accept.isVisible() };
  }
  get accept() {
    return this.you.locator('.you-ask button:not(.quiet)').first();
  }
  /** Bring it in, pressed: what the page says then, and whether it says that the copy is in */
  async press() {
    await this.accept.click();
    // (the question goes, or an answer stands beside it)
    await this.page.waitForFunction(() => !document.querySelector('.you-dialog .you-ask') || document.querySelector('.you-dialog [role=status], .you-dialog [role=alert]')?.textContent);
    return this.#told();
  }
  async #told() {
    const said = (await this.you.locator('[role=status], [role=alert]').allInnerTexts()).join(' ').replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim();
    return { said, claimsIn: SAYS_IN.test(said) || (await this.takeOutButton.isVisible()), sentences: await this.sentences() };
  }
  /** all of it: chosen, brought in, You closed */
  async bringIn(copy) {
    const { asked, sentences } = await this.choose(copy);
    if (!asked) return this.dismiss().then(() => ({ asked, claimsIn: false, said: sentences.join(' ') }));
    const told = await this.press();
    await this.dismiss();
    return { asked, ...told, sentences: [...sentences, ...told.sentences] };
  }

  get takeOutButton() {
    return this.you.getByRole('button', { name: 'Take it out again' });
  }
  /** Take it out again, while You is still open */
  async pressTakeOut() {
    const { said: before } = await this.#told();
    await this.takeOutButton.click();
    // (a build that cannot do it may say nothing)
    let said = before;
    for (let i = 0; i < 6 && said === before; i++) {
      await this.page.waitForTimeout(100);
      ({ said } = await this.#told());
    }
    return { said: said === before ? '' : said, claimsOut: SAYS_OUT.test(said) };
  }

  /** Settings, Data and Privacy, Erase play history, and the question answered */
  async erase() {
    await this.dismiss();
    await this.page.locator('.topbar .gear').click();
    await this.page.locator('.pref-index [data-section=data]').click();
    await this.page.locator('.erase-open').click();
    await Promise.all([this.page.waitForEvent('domcontentloaded'), this.page.locator('.erase-accept').click()]);
    await this.ready();
  }

  /** the puzzle on the board solved cell by cell, by a click and a digit. `cells`: only so many of them */
  async play({ cells = 81, puzzle, solution } = {}) {
    await this.dismiss();
    const { page } = this;
    const game = puzzle ? null : await this.save('game');
    if (game?.paused) {
      await page.keyboard.press('KeyP');
      await page.waitForTimeout(80);
    }
    this.now = new Date(+this.now + 120000);
    await this.context.clock.setFixedTime(this.now);
    const now = game ? game.cells.map((c) => c.value) : [...puzzle].map((d) => Number(d) || 0);
    const right = game?.info.solution ?? solution;
    const open = now.flatMap((value, i) => (value ? [] : [i]));
    const board = await page.locator('svg.board').boundingBox();
    const size = board.width / 9;
    for (const i of open.slice(0, cells)) {
      await page.mouse.click(board.x + ((i % 9) + 0.5) * size, board.y + (Math.floor(i / 9) + 0.5) * size);
      await page.keyboard.press(`Digit${right[i]}`);
    }
    if (cells < open.length) return;
    await page.locator('.victory[role=dialog]').waitFor();
    // (the engine's work on the puzzle comes in a moment later)
    await page.waitForTimeout(350);
    await this.dismiss();
  }
  /** a puzzle opened by its link and solved */
  async solvePuzzle(puzzle) {
    await this.go(`/#p=${puzzle}`);
    await this.play();
  }
  async solveDaily(date = TODAY) {
    await this.go(`/daily/${date}`);
    await this.play();
  }

  /** Hint, and H once more to see the whole step. `apply`: H a third time puts it on the board, and the answer is the cell and the digit */
  async hint({ apply = false } = {}) {
    await this.dismiss();
    const { page } = this;
    await page.locator('.assist-zone').getByRole('button', { name: 'Hint', exact: true }).click();
    const question = page.getByRole('button', { name: 'Use Hint', exact: true });
    const panel = page.locator('.side > .hint-panel');
    await question.or(panel).first().waitFor();
    if (await question.isVisible()) await question.click();
    await panel.waitFor();
    await page.locator('svg.board').focus();
    await page.keyboard.press('KeyH');
    await page.waitForTimeout(150);
    if (!apply) return null;
    const before = (await this.save('game')).cells;
    await page.keyboard.press('KeyH');
    await page.waitForTimeout(150);
    const after = (await this.save('game')).cells;
    const cell = after.findIndex((c, i) => c.value !== before[i].value);
    return cell < 0 ? null : { cell, digit: after[cell].value };
  }

  /** a second tab of the same browser. The tab that is played in is always `page` */
  async newTab(location) {
    this.page = this.#watched(await this.context.newPage());
    await this.go(location);
    return this.page;
  }
  /** back to another tab: it shows the cover, and Play here is pressed */
  async turnTo(page) {
    this.page = page;
    await page.bringToFront();
    await this.cover.waitFor({ timeout: 6000 }).catch(() => {});
    if (await this.cover.isVisible()) await this.cover.click();
    await page.waitForTimeout(700);
    await this.ready();
  }
}

/** from now on no browser is opened any more */
export function stopHere() {
  stopping = true;
}
/** removes the folder of this run's profiles, and the one around it if no other run is in it */
export async function sweepProfiles() {
  await removed(MINE);
  try {
    fs.rmdirSync(PROFILES);
  } catch {
    /* another run has its own in it */
  }
}
