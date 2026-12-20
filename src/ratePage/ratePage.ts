// The rating page's own script (/sudoku-difficulty-rating/, in English,
// Norwegian and Spanish; src/content/learnPages.ts, ratingPage). The owner:
// "when I click rate this puzzle it actually imports it instead of showing
// the rating". So Rate this puzzle rates the pasted puzzle on the page:
// read as the app's Import reads it (src/content/importRead.ts), refused
// with Import's own words (src/content/importWords.ts), checked and rated
// by the app's own engine in its own worker (src/engine/worker.ts,
// explainRating), HoDoKu's figure with the uniqueness techniques on, as
// HoDoKu rates and as the app shows a new puzzle. The result: the gauge,
// with the same scale as the saved picture (src/ui/gaugeImage.ts, dialSvg),
// the level and the rating in words, then small actions: the gauge as a
// PNG (the Import dialog's picture, with its sudokui.app tick, the same
// remembered switch, src/ui/imageChoice.ts), Reveal the crux, and Play
// this puzzle in sudokUI, the page's old way, now second.
//
// "Never spoil the hardest technique unasked": the worker names the
// crux, the single most expensive step of HoDoKu's solving path, the one
// the figure comes from (src/engine/published.ts, hodokuCrux: the technique
// that scores highest, none for a path of singles alone; sudokUI's Steps
// panel marks its own path's, which can differ), but nothing of it is on the
// page until Reveal the crux is pressed, and a new puzzle hides it again.
//
// The page loads none of this until the visitor first presses Rate: its
// own small script imports this module then (learnPages.ts, rateScript),
// and this module starts the engine's worker, the app's own, so the page
// stays as light as it was for a first visit and for search engines, and
// the page stays responsive while a hard puzzle is rated.
//
// The puzzle never leaves the device. A rating shown is counted, as in the
// Import dialog: one `rated` line, the level shown and that it came from
// this page (source `page`, worker/telemetry.ts), once per puzzle while
// the page is open, sent only while online, never kept, and never from a
// device the app's Settings leave out of the counts (this page reads that
// setting where the app keeps it, on this device). A picture saved or
// shared is one `shared` line of kind `gauge`, as the Import dialog's. The
// crux revealed is not counted. The privacy page says exactly this
// (src/content/privacy.ts).
import { readForPage } from '../content/importRead';
import type { ImportTarget, ReadRefusal } from '../content/importRead';
import { findUrl } from '../content/importLinks';
import { dailyPath, parseDailyUrl } from '../content/dailies';
import { adventPath, parseAdventUrl } from '../content/advent';
import { homeLangOfPath, homePath } from '../content/home';
import { refusalText, unreadText, positionRefusalText, faultReason, unratedText } from '../content/importWords';
import type { Explained, WorkerRequest, WorkerResponse } from '../engine/worker';
import { TECHS } from '../engine/ratings';
import type { Level, Tech } from '../engine/ratings';
import { techSlug } from '../content/slugs';
import { softHyphens, nameIfBroken } from '../content/softHyphens';
import { dialSvg, gaugeSvg, gaugeFileName, GAUGE_SCALE, SITE } from '../ui/gaugeImage';
import { svgToPng } from '../ui/boardPng';
import { sendFile, saveFile, secondHalf } from '../ui/send';
import type { Sent, Press } from '../ui/send';
import { readChoice, keepFooter, canSharePicture } from '../ui/imageChoice';
import { deliver } from '../state/beacon';
import type { PlayEvent } from '../state/telemetry';
import { translatorOf } from './words';
import type { PageWords, PageTranslator } from './words';

/** how long the engine may take before the page says it is rating, in ms: as the Import dialog (importRating.ts, RATING_SAY) */
export const RATING_SAY = 200;
/** how long "✓ Saved" stands in the link's place, in ms: as the Import dialog */
const SAVED_FOR = 2000;
/** where the app keeps its settings on this device (src/state/settings.ts): read for the one switch that leaves a device out of the counts */
const SETTINGS_KEY = 'sudokui-settings-v1';
const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0';

// ---- the engine ----------------------------------------------------------------

let worker: Worker | null = null;
let nextId = 1;
const waiting = new Map<number, (answer: Explained | undefined) => void>();

/** the app's engine in a worker of its own, started the first time it is asked; one that dies is replaced on the next ask */
function engine(): Worker | null {
  if (worker) return worker;
  let w: Worker;
  try {
    w = new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
  w.onmessage = (e: MessageEvent<WorkerResponse>) => {
    const msg = e.data;
    if (msg.type !== 'explained') return;
    const done = waiting.get(msg.id);
    waiting.delete(msg.id);
    done?.(msg.answer);
  };
  // its script could not be had (offline before it was fetched), or it
  // failed: every question waiting on it is answered with nothing
  const died = () => {
    if (worker !== w) return;
    worker = null;
    w.terminate();
    const all = [...waiting.values()];
    waiting.clear();
    for (const done of all) done(undefined);
  };
  w.onerror = died;
  w.onmessageerror = died;
  worker = w;
  return w;
}

/** the puzzle checked and rated by the engine, or undefined where no worker answered */
function ask(puzzle: string): Promise<Explained | undefined> {
  const w = engine();
  if (!w) return Promise.resolve(undefined);
  const id = nextId++;
  return new Promise((resolve) => {
    waiting.set(id, resolve);
    w.postMessage({ id, kind: 'explain', puzzle } satisfies WorkerRequest);
  });
}

/** asked once more where the worker died, as the app asks (importRating.ts) */
const askTwice = (puzzle: string) => ask(puzzle).then((a) => (a === undefined ? ask(puzzle) : a));

// ---- the counts ----------------------------------------------------------------

/** the app's Settings leave this device out of the counts (src/state/settings.ts, dontCount) */
export function leftOut(): boolean {
  try {
    const kept = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null') as { state?: { dontCount?: unknown } } | null;
    return kept?.state?.dontCount === true;
  } catch {
    return false;
  }
}

const online = () => typeof navigator === 'undefined' || navigator.onLine !== false;
/** the page shown in the app installed from the browser */
const standalone = () => typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches;

/** a line sent now while online and counted, else dropped: never kept on the device */
function send(line: PlayEvent): boolean {
  if (leftOut() || !online()) return false;
  void deliver([line]);
  return true;
}

/** the puzzles whose rating this page has counted: in memory only, so a reload counts afresh */
const counted = new Set<string>();

/** a rating shown for a puzzle, counted once while the page is open: the level, and that it was this page; whether a line went */
export function countRated(puzzle: string, level: Level): boolean {
  if (counted.has(puzzle)) return false;
  if (!send({ event: 'rated', band: level, bucket: 0, standalone: false, version: APP_VERSION, source: 'page' })) return false;
  counted.add(puzzle);
  return true;
}

/** the picture went: one share of kind gauge, by the way it went and the level only (as the Import dialog's, Dialogs.tsx countShare) */
function countShare(outcome: Sent, level: Level): void {
  const via = outcome === 'shared' ? 'sheet' : outcome === 'copied' ? 'copy' : outcome === 'saved' ? 'save' : null;
  if (!via) return;
  const pwa = standalone();
  send({ event: 'shared', band: level, bucket: 0, standalone: pwa, version: APP_VERSION, source: pwa ? 'pwa' : 'tab', what: 'gauge', via });
}

// ---- the page ------------------------------------------------------------------

/** the page's places for the result (learnPages.ts, puzzleForm) */
interface Places {
  box: HTMLTextAreaElement;
  error: HTMLElement;
  result: HTMLElement;
  said: HTMLElement;
}

const placesOf = (form: HTMLFormElement): Places => ({
  box: form.querySelector('textarea')!,
  error: document.getElementById('rate-error')!,
  result: document.getElementById('rate-result')!,
  said: document.getElementById('rate-said')!
});

/** the number of the latest Rate pressed: an answer for any earlier one is dropped */
let latest = 0;
/** the press on Reveal the crux, as the browser took it: a click in its place is judged against it (secondHalf) */
const cruxPress: Press = { at: -Infinity, count: 0 };
/**
 * Where Reveal the crux was on the screen as it was pressed, when the page
 * then scrolled to show the crux, and the scroll that left: until the
 * visitor scrolls the page again, what lies there is what the page itself
 * slid under the pointer or the finger. Null where the page did not move.
 */
type MovedSpot = { left: number; top: number; right: number; bottom: number; x: number; y: number };
let cruxSpot: MovedSpot | null = null;
let rateSpot: MovedSpot | null = null;
const ratePress: Press = { at: -Infinity, count: 0 };
/** how far, in px, around where Reveal the crux was a press still counts as on it: a second tap lands a little off the first; the picture's link and the tick above it have gone up with the page */
const NEAR = 16;
function atMovedSpot(spot: MovedSpot | null, e: MouseEvent) {
  return e.detail > 0 && !!spot && scrollX === spot.x && scrollY === spot.y &&
    e.clientX >= spot.left - NEAR && e.clientX <= spot.right + NEAR &&
    e.clientY >= spot.top - NEAR && e.clientY <= spot.bottom + NEAR;
}

/** Show the answer on a short screen. Leave focus on Rate and never
 * pull someone back from the article after a slow calculation. */
function showAnswer(p: Places) {
  const button = p.box.form?.querySelector('button[type=submit]');
  if (!button) return;
  const was = button.getBoundingClientRect();
  const bottom = window.visualViewport?.height ?? innerHeight;
  if (was.bottom <= 0 || was.top >= bottom || p.result.getBoundingClientRect().bottom <= bottom) return;
  const y = scrollY;
  p.result.scrollIntoView({ block: 'nearest' });
  if (scrollY !== y) {
    rateSpot = { left: was.left, top: was.top, right: was.right, bottom: was.bottom, x: scrollX, y: scrollY };
  }
}
/** the puzzle whose result shows, or is being worked out; '' for none */
let shown = '';
let watching = false;

/** the puzzle a text would open, written out ('' for none), to tell whether the box still holds the one rated */
const keyOf = (text: string) => {
  const read = readForPage(text, location.host);
  return read.kind === 'puzzle' ? JSON.stringify(read.target) : '';
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

/** the result's place emptied: nothing rated shows, and nothing is said */
function clear(p: Places): void {
  p.result.replaceChildren();
  p.result.hidden = true;
  p.result.removeAttribute('aria-busy');
  p.said.textContent = '';
}

/** why Load refuses the text before any puzzle is checked, in Import's words */
function refusedWords(why: ReadRefusal, t: PageTranslator): string {
  if ('unread' in why) return unreadText(why.unread, t);
  if ('link' in why) return refusalText(why.link, t);
  return positionRefusalText(why.position, t);
}

/** Encode each component once, leaving only the separators we add and the bare #daily flag. */
function dayParams(params: URLSearchParams): string {
  return Array.from(params, ([key, value]) =>
    key === 'daily' && !value ? 'daily' : `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
  ).join('&');
}

/**
 * Build a local app route from a recognised day or door. The old #daily
 * shortcut belongs on the home page, even if pasted after an unrelated path.
 * Keep the challenge and position separate from the navigation target.
 */
export function onThisSite(url: { pathname: string; search: string; hash: string }, origin: string): string {
  try {
    const here = new URL('/', origin);
    const daily = parseDailyUrl(url);
    const door = parseAdventUrl(url);
    const fragment = new URLSearchParams(url.hash.slice(1));
    if (daily) here.pathname = dailyPath(daily.lang, daily.date);
    else if (door) here.pathname = adventPath(door.lang, door.year, door.door);
    else if (fragment.has('daily')) here.pathname = homePath(homeLangOfPath(url.pathname) ?? 'en');
    else return '';
    here.search = dayParams(new URLSearchParams(url.search));
    here.hash = dayParams(fragment);
    return here.pathname + here.search + here.hash;
  } catch {
    return '';
  }
}

/** a day's address: no rating here, and the way to it in the app, on this site */
function showDay(p: Places, t: PageTranslator, words: PageWords, submitted: string): void {
  const url = findUrl(submitted.trim());
  const play = el('a', 'rated-play', t('Play this puzzle in sudokUI'));
  play.href = (url && onThisSite(url, location.origin)) || words.app;
  const why = t('This link is to a day’s puzzle rather than a puzzle itself. Open it in sudokUI to see its rating.');
  // for the eye, its long word may break at a syllable on a narrow phone (softHyphens.ts); said whole
  const note = el('p', 'rated-day', softHyphens(why));
  const more = el('p', 'rated-more');
  more.append(play);
  p.result.replaceChildren(note, more);
  p.result.hidden = false;
  // said once, as a rating is
  p.said.textContent = why;
  showAnswer(p);
}

/**
 * Rates the puzzle in the box, on the page. Pressed again, the result
 * gives way to the new one, and an answer for an earlier press never
 * shows; an edit that leaves the box with another puzzle (or none)
 * empties the result, and a rating still being worked out for the old one
 * is dropped, uncounted.
 */
export function rate(form: HTMLFormElement, words: PageWords, submittedAt: number): void {
  // The double-tap window starts at the original press. Loading the
  // engine and waiting for the rating must never restart that window.
  rateSpot = null;
  ratePress.at = submittedAt;
  ratePress.count = 0;
  const t = translatorOf(words);
  const p = placesOf(form);
  if (!watching) {
    watching = true;
    p.box.addEventListener('input', () => {
      if (shown && keyOf(p.box.value) !== shown) {
        latest++;
        shown = '';
        clear(p);
      }
    });
    // A second tap must not activate an action that was scrolled into
    // the place of Rate or Reveal. Keyboard presses keep their own focus.
    document.addEventListener(
      'click',
      (e) => {
        const inPlace = e.target instanceof Element && !!e.target.closest('.rated-more, .rated-crux');
        const afterRate = atMovedSpot(rateSpot, e) && secondHalf(ratePress, e);
        const afterReveal = (inPlace || atMovedSpot(cruxSpot, e)) && secondHalf(cruxPress, e);
        if (!afterRate && !afterReveal) return;
        e.preventDefault();
        e.stopPropagation();
      },
      true
    );
  }
  const n = ++latest;
  p.error.textContent = '';
  shown = '';
  const submitted = p.box.value;
  const read = readForPage(submitted, location.host);
  // "Rating…" said already while this script came (learnPages.ts, ratingForm) stays as it is
  if (read.kind !== 'puzzle' || !p.result.querySelector('.rated-wait')) clear(p);
  if (read.kind === 'refused') {
    // its long words may break at a syllable on a narrow phone, as the page's other reasons do (softHyphens.ts)
    p.error.textContent = softHyphens(refusedWords(read.why, t));
    return;
  }
  if (read.kind === 'day') {
    // an edit empties it, as it does a rating (no puzzle reads as 'day')
    shown = 'day';
    showDay(p, t, words, submitted);
    return;
  }
  shown = JSON.stringify(read.target);
  // "Rating…", only once the engine is slow enough for it to be read
  const slow = setTimeout(() => {
    if (n !== latest) return;
    const wait = el('p', 'rated-wait', softHyphens(t('Rating…')));
    wait.setAttribute('role', 'status');
    p.result.replaceChildren(wait);
    p.result.setAttribute('aria-busy', 'true');
    p.result.hidden = false;
  }, RATING_SAY);
  const settle = (target: ImportTarget): void => {
    void askTwice(target.puzzle).then((answer) => {
      if (n !== latest) return;
      if (answer && !('score' in answer) && target.fallback) return settle(target.fallback);
      clearTimeout(slow);
      clear(p);
      if (!answer) {
        p.error.textContent = softHyphens(t('The rating could not be worked out here. Check your connection and try again.'));
        shown = '';
        return;
      }
      if ('score' in answer) {
        showRated(p, t, words, target.puzzle, answer);
        return;
      }
      shown = '';
      if (read.day) return showDay(p, t, words, submitted);
      p.error.textContent = softHyphens(read.position ? positionRefusalText('unreadable', t) : 'fault' in answer ? faultReason(t, answer.fault) : unratedText(t));
    });
  };
  settle(read.target);
}

/** the rating shown: the gauge, the words, the picture's link and tick, Reveal the crux and Play this puzzle */
function showRated(p: Places, t: PageTranslator, words: PageWords, puzzle: string, r: { score: number; level: Level; crux: Tech | null }): void {
  const { level, score } = r;
  const line = t('{level} · HoDoKu {score}', { level: t.level(level), score });

  const gauge = el('div', 'rated-gauge');
  gauge.innerHTML = dialSvg(level, score);
  const figure = el('p', 'rated-line');
  const name = t.level(level);
  // Leave the complete translated line in reading order, even at high zoom.
  if (line.startsWith(name) && line.endsWith(String(score))) {
    const parts = line.slice(name.length, -String(score).length).split('·');
    figure.append(el('span', 'rated-level', name));
    if (parts.length === 2) figure.append(el('span', 'rated-dot', parts[0] + '·'));
    figure.append(parts[parts.length - 1], el('strong', 'rated-score', String(score)));
  } else figure.textContent = line;

  // the picture: made at once, so a tap hands it on before anything is awaited (as the Import dialog's)
  const sheet = canSharePicture();
  const label = sheet ? t('Share rating as PNG') : t('Save rating as PNG');
  const save = el('button', 'rated-save');
  save.type = 'button';
  /**
   * the link's words: for the eye, their long word may break at a
   * syllable (Norwegian's "vanskelighetsgrad" is wider than the column of
   * a 320 px phone at 200%: softHyphens.ts), and the link is then named by
   * the plain words
   */
  const say = (words: string) => {
    save.textContent = softHyphens(words);
    const name = nameIfBroken(words);
    if (name) save.setAttribute('aria-label', name);
    else save.removeAttribute('aria-label');
  };
  say(label);
  save.setAttribute('aria-disabled', 'true');
  const tick = el('input');
  tick.type = 'checkbox';
  tick.checked = readChoice().footer;
  tick.setAttribute('aria-label', t('Put sudokui.app on the picture'));
  const site = el('label', 'rated-site');
  site.append(tick, el('span', undefined, SITE));
  const actions = el('p', 'rated-actions');
  actions.append(save, ' ', site);

  let made: { site: boolean; file: File } | null = null;
  let making = 0;
  // while the sheet is open, or "✓ Saved" stands in the link's place, a
  // press does nothing: a double click saves one picture, counted once
  let held = false;
  const make = () => {
    const on = tick.checked;
    const k = ++making;
    made = null;
    save.setAttribute('aria-disabled', 'true');
    svgToPng(gaugeSvg({ level, score, line, site: on }), GAUGE_SCALE)
      .then((png) => {
        if (k !== making) return;
        made = { site: on, file: new File([png], gaugeFileName(level, score), { type: 'image/png' }) };
        save.removeAttribute('aria-disabled');
      })
      // a browser that cannot make the picture: no link and no tick, as in the Import dialog
      .catch(() => k === making && actions.remove());
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** the link says what it does again, for the picture made anew */
  const ready = () => {
    clearTimeout(timer);
    held = false;
    say(label);
    save.style.minWidth = save.style.minHeight = '';
  };
  make();
  tick.addEventListener('change', () => {
    keepFooter(tick.checked);
    if (save.textContent !== softHyphens(label)) ready();
    make();
  });
  const after = (outcome: Sent) => {
    countShare(outcome, level);
    if (outcome !== 'saved') return;
    held = true;
    // "✓ Saved" in the room the words had, so nothing beside it moves
    const room = save.getBoundingClientRect();
    save.style.minWidth = `${room.width}px`;
    save.style.minHeight = `${room.height}px`;
    say(`✓ ${t('Saved')}`);
    clearTimeout(timer);
    timer = setTimeout(ready, SAVED_FOR);
  };
  save.addEventListener('click', () => {
    if (!save.isConnected || held || !made || made.site !== tick.checked || !shown || keyOf(p.box.value) !== shown) return;
    if (!sheet) return after(saveFile(made.file));
    held = true;
    void sendFile(made.file).then((outcome) => {
      held = false;
      after(outcome);
    });
  });

  const more = el('p', 'rated-more');
  const crux = el('p', 'rated-crux');
  crux.hidden = true;
  crux.tabIndex = -1;
  if (r.crux) {
    const tech = r.crux;
    const reveal = el('button', 'cta ghost rated-reveal', t('Reveal the crux'));
    reveal.type = 'button';
    reveal.addEventListener('click', (e) => {
      cruxPress.at = e.timeStamp;
      cruxPress.count = e.detail;
      const was = reveal.getBoundingClientRect();
      const from = { x: scrollX, y: scrollY };
      const info = TECHS[tech];
      const link = el('a', undefined, words.techs[tech] ?? info.name);
      link.href = `${words.learn}${techSlug(tech)}/`;
      const [before, after = ''] = t('The crux: {tech} ({level}, {score}), the single most expensive step of HoDoKu’s solving path.', {
        level: t.level(info.level),
        score: info.score
      }).split('{tech}');
      crux.replaceChildren(before, link, after);
      crux.hidden = false;
      reveal.remove();
      crux.focus({ preventScroll: true });
      crux.scrollIntoView({ block: 'nearest' });
      cruxSpot =
        scrollX !== from.x || scrollY !== from.y ? { left: was.left, top: was.top, right: was.right, bottom: was.bottom, x: scrollX, y: scrollY } : null;
    });
    more.append(reveal, ' ');
  }
  const play = el('a', 'rated-play', t('Play this puzzle'));
  play.href = `${words.app}#p=${puzzle}`;
  more.prepend(play);

  p.result.replaceChildren(gauge, figure, more, crux, actions);
  p.result.hidden = false;
  // said once, from the page's quiet region
  p.said.textContent = line;
  showAnswer(p);
  countRated(puzzle, level);
}

