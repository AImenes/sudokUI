// The rating page's own script (/sudoku-difficulty-rating/, in English,
// Norwegian and Spanish; src/content/learnPages.ts, ratingPage). The owner:
// "when I click rate this puzzle it actually imports it instead of showing
// the rating". So Rate this puzzle rates the pasted puzzle on the page:
// read as the app's Import reads it (src/content/importRead.ts), refused
// with Import's own words (src/content/importWords.ts), checked and rated
// by the app's own engine in its own worker (src/engine/worker.ts,
// explainRating), HoDoKu's figure with the uniqueness techniques on, as
// HoDoKu rates and as the app shows a new puzzle.
//
// The result is three ratings under one another (the owner, 24 December
// 2026: "our rating at the top, then SE then HodoKu underneath. And all of
// them should have export functions and png exports"):
//  - sudokUI's own, a preview: its number, and what the work is made of;
//  - the SE rating: its number;
//  - HoDoKu's: the gauge, with the same scale as the saved picture
//    (src/ui/gaugeImage.ts, dialSvg), the level and the rating in words,
//    and Reveal the crux.
// Each has its picture as a PNG (the Import dialog's for the gauge,
// src/ui/scaleImage.ts for the other two), with one sudokui.app tick for
// all (the same remembered switch, src/ui/imageChoice.ts). Then the three
// as text, and Play this puzzle in sudokUI, the page's old way, now second.
//
// HoDoKu's comes first, since its engine also says whether the puzzle is
// one at all. The other two are worked out after it, each in the app's own
// worker for it, and take their places as they come. An edit, or another
// puzzle, ends them.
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
import { dialSvg, gaugeSvg, gaugeFileName, GAUGE_SCALE } from '../ui/gaugeImage';
import { ownFileName, scalePicture, scaleSvg, seFileName, SCALES } from '../ui/scaleImage';
import { ESTIMATE_FROM, ownRatingText, SHOWN_UP_TO, workShares } from '../ui/ownRatingText';
import { VERSION } from '../sudokuiRating/parameters';
import type { Report } from '../sudokuiRating';
import type { SeRatingAnswer } from '../state/seRatingWorker';
import type { OutOfTime } from '../state/ratingRequests';
import { points } from '../content/points';
import { svgToPng } from '../ui/boardPng';
import { copyText, sendFile, saveFile, secondHalf, SETTLE_MS } from '../ui/send';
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

/** the puzzle the engine is on, and what it will answer */
let asked: { puzzle: string; answer: Promise<Explained | undefined> } | null = null;

/**
 * The puzzle checked and rated by the engine, or undefined where no worker
 * answered. A famous one can take the engine many seconds, and it does one
 * thing at a time. So Rate pressed again for the same puzzle waits for the
 * answer under way, and another puzzle ends it, where both used to stand in
 * line behind it. What is ended is never answered: a later press has taken
 * its place.
 */
function ask(puzzle: string): Promise<Explained | undefined> {
  if (waiting.size) {
    if (asked?.puzzle === puzzle) return asked.answer;
    waiting.clear();
    worker?.terminate();
    worker = null;
  }
  const w = engine();
  if (!w) return Promise.resolve(undefined);
  const id = nextId++;
  const answer = new Promise<Explained | undefined>((resolve) => {
    waiting.set(id, resolve);
    w.postMessage({ id, kind: 'explain', puzzle } satisfies WorkerRequest);
  });
  asked = { puzzle, answer };
  return answer;
}

/** asked once more where the worker died, as the app asks (importRating.ts) */
const askTwice = (puzzle: string) => ask(puzzle).then((a) => (a === undefined ? ask(puzzle) : a));

/** how long the other two may take, in ms, as in the app (src/state/ownRating.ts, seRating.ts): their workers stop themselves well before */
const OTHER_MS = 20_000;
/** what is being worked out for the puzzle shown: ended when another comes, or the box is edited */
const running = new Set<() => void>();
const endAll = () => {
  for (const end of [...running]) end();
};

/** one of the other two ratings, in a worker of its own: undefined where none came. Ended before that, it never answers */
function workOut<Answer>(make: () => Worker, puzzle: string): Promise<Answer | undefined> {
  return new Promise((resolve) => {
    let w: Worker | undefined;
    const end = () => {
      clearTimeout(timer);
      running.delete(end);
      w?.terminate();
    };
    const finish = (answer: Answer | undefined) => {
      if (!running.has(end)) return;
      end();
      resolve(answer);
    };
    const timer = setTimeout(() => finish(undefined), OTHER_MS);
    running.add(end);
    try {
      w = make();
      w.onmessage = ({ data }: MessageEvent<Answer | OutOfTime>) => finish(data === 'out of time' ? undefined : (data as Answer));
      w.onerror = w.onmessageerror = () => finish(undefined);
      w.postMessage(puzzle);
    } catch {
      finish(undefined);
    }
  });
}

const workOutOwn = (puzzle: string) =>
  workOut<Report>(() => new Worker(new URL('../state/ownRatingWorker.ts', import.meta.url), { type: 'module' }), puzzle);
const workOutSe = (puzzle: string) =>
  workOut<SeRatingAnswer>(() => new Worker(new URL('../state/seRatingWorker.ts', import.meta.url), { type: 'module' }), puzzle);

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
/** The first result can scroll a button under a finger already on its
 * way to one of the links below the box. Keep each line separately, so
 * the space beside a wrapped link still takes a fresh press. */
let firstMove: { at: number; x: number; y: number; links: DOMRect[] } | null = null;
function overOldLink(e: MouseEvent): boolean {
  if (!firstMove || !e.detail || e.timeStamp - firstMove.at >= SETTLE_MS) return false;
  if (scrollX !== firstMove.x || scrollY !== firstMove.y || !(e.target instanceof Element) || !e.target.closest('#rate-result')) return false;
  return firstMove.links.some((r) => r.left <= e.clientX && e.clientX <= r.right && r.top <= e.clientY && e.clientY <= r.bottom);
}
/** an answer that came needed more room than was kept for it, and moved what is under it down (laterPart): when, on the clock of the events, where the first thing under it was, and how far the page was scrolled */
let slide: { at: number; under: Element; top: number; y: number } | null = null;
/** a tap just then, aimed at one thing and meeting another that slid in under the finger. One on what stands there now, or where nothing stood, is meant */
function slidUnder(e: MouseEvent): boolean {
  if (!slide?.under.isConnected || !e.detail || e.timeStamp - slide.at >= SETTLE_MS || !(e.target instanceof Element)) return false;
  // scrolled since, by the visitor, who has then seen where things stand, or by the browser to make up for the move
  if (scrollY !== slide.y) return false;
  // a press on a tick's words is one on the tick, and the browser makes both of it
  const control = (at: Element | null | undefined) => (at instanceof HTMLLabelElement ? at.control : at) ?? null;
  const top = slide.under.getBoundingClientRect().top;
  const y = e.clientY + top - slide.top;
  // by where each stands, since what was aimed at may have gone below the window's edge, and in the whole page, since the links under the result move too. A link's lines each by itself: the words beside it are no part of it
  const aimed = [...document.querySelectorAll('a, button, label, input')].find((one) =>
    [...one.getClientRects()].some((at) => at.top >= top && at.top <= y && y <= at.bottom && at.left <= e.clientX && e.clientX <= at.right)
  );
  return !!aimed && control(aimed) !== control(e.target.closest('a, button, label, input'));
}
/** how far, in px, around where Reveal the crux was a press still counts as on it: a second tap lands a little off the first; the picture's link and the tick above it have gone up with the page */
const NEAR = 16;
function atMovedSpot(spot: MovedSpot | null, e: MouseEvent) {
  return e.detail > 0 && !!spot && scrollX === spot.x && scrollY === spot.y &&
    e.clientX >= spot.left - NEAR && e.clientX <= spot.right + NEAR &&
    e.clientY >= spot.top - NEAR && e.clientY <= spot.bottom + NEAR;
}

/** Show the answer on a short screen. Leave focus on Rate and never
 * pull someone back from the article after a slow calculation. */
function showAnswer(p: Places, target = p.result) {
  const button = p.box.form?.querySelector('button[type=submit]');
  if (!button) return;
  const was = button.getBoundingClientRect();
  const bottom = window.visualViewport?.height ?? innerHeight;
  if (was.bottom <= 0 || was.top >= bottom || target.getBoundingClientRect().bottom <= bottom) return;
  const y = scrollY;
  target.scrollIntoView({ block: 'nearest' });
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
  firstMove = null;
  endAll();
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
  // An edit clears the link, also when falling back to a day after the
  // engine refused a position shared on that day's address.
  shown = 'day';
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
    // a turned phone or a new window width needs other room than was kept (laterPart)
    let wide = innerWidth;
    window.addEventListener('resize', () => {
      if (innerWidth === wide) return;
      wide = innerWidth;
      for (const kept of p.result.querySelectorAll<HTMLElement>('.rated-part')) kept.style.minHeight = '';
    });
    // A second tap must not activate an action that was scrolled into
    // the place of Rate or Reveal. Keyboard presses keep their own focus.
    document.addEventListener(
      'click',
      (e) => {
        const inPlace = e.target instanceof Element && !!e.target.closest('.rated-more, .rated-crux');
        const afterRate = atMovedSpot(rateSpot, e) && secondHalf(ratePress, e);
        const afterReveal = (inPlace || atMovedSpot(cruxSpot, e)) && secondHalf(cruxPress, e);
        if (!afterRate && !afterReveal && !overOldLink(e) && !slidUnder(e)) return;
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
    showAnswer(p, p.error);
    return;
  }
  if (read.kind === 'day') return showDay(p, t, words, submitted);
  shown = JSON.stringify(read.target);
  // "Rating…", only once the engine is slow enough for it to be read
  const slow = setTimeout(() => {
    if (n !== latest) return;
    p.result.setAttribute('aria-busy', 'true');
    p.result.hidden = false;
    // said once: also where the page's own small script said it before this one came
    if (p.result.querySelector('.rated-wait')) return;
    const wait = el('p', 'rated-wait', softHyphens(t('Rating…')));
    wait.setAttribute('role', 'status');
    p.result.replaceChildren(wait);
  }, RATING_SAY);
  const settle = (target: ImportTarget): void => {
    void askTwice(target.puzzle).then((answer) => {
      if (n !== latest) return;
      if (answer && !('score' in answer) && target.fallback) return settle(target.fallback);
      clearTimeout(slow);
      // Measure before clear removes “Rating…” and the links move up.
      const links = [...document.querySelectorAll('.method-links a')].flatMap((link) => [...link.getClientRects()]);
      clear(p);
      if (!answer) {
        p.error.textContent = softHyphens(t('The rating could not be worked out here. Check your connection and try again.'));
        showAnswer(p, p.error);
        shown = '';
        return;
      }
      if ('score' in answer) {
        showRated(p, t, words, target.puzzle, answer);
        firstMove = { at: performance.now(), x: scrollX, y: scrollY, links };
        return;
      }
      shown = '';
      if (read.day) return showDay(p, t, words, submitted);
      p.error.textContent = softHyphens(read.position ? positionRefusalText('unreadable', t) : 'fault' in answer ? faultReason(t, answer.fault) : unratedText(t));
      showAnswer(p, p.error);
    });
  };
  settle(read.target);
}

/** a rating's place: its name, its drawing, its figure and what is said of it, and its picture's link */
interface Part {
  root: HTMLElement;
  id: string;
}

let parts = 0;
function newPart(cls: string, name: string, preview?: string): Part {
  const id = `rated-${++parts}`;
  const root = el('section', `rated-part ${cls}`);
  const head = el('h3', 'rated-name');
  const words = el('span', undefined, name);
  words.id = id;
  head.append(words);
  if (preview) head.append(' ', el('span', 'rated-preview', preview));
  root.setAttribute('aria-labelledby', id);
  root.append(head);
  return { root, id };
}

/** what every picture on the page shares: the tick for the site's name, and whether the puzzle it is of still stands */
interface Pictures {
  t: PageTranslator;
  level: Level;
  tick: HTMLInputElement;
  /** the box still holds the puzzle rated */
  stands: () => boolean;
}

/** what the link to a rating's picture says: the room kept for it needs its words too, as they take several lines in a narrow window */
const pictureWords = (t: PageTranslator): string => (canSharePicture() ? t('Share rating as PNG') : t('Save rating as PNG'));

/**
 * The link that saves a rating's picture, or hands it to a phone's sheet:
 * made at once, so a tap hands it on before anything is awaited (as the
 * Import dialog's), and made anew when the tick turns.
 */
function pictureLink({ t, level, tick, stands }: Pictures, part: Part, name: string, svg: (site: boolean) => string): HTMLElement {
  const sheet = canSharePicture();
  const label = pictureWords(t);
  const save = el('button', 'rated-save');
  save.type = 'button';
  save.id = `${part.id}-save`;
  // three of them on the page: each is told by its rating's name too
  save.setAttribute('aria-describedby', part.id);
  /**
   * the link's words: for the eye, their long word may break at a
   * syllable (Norwegian's "vanskelighetsgrad" is wider than the column of
   * a 320 px phone at 200%: softHyphens.ts), and the link is then named by
   * the plain words
   */
  const say = (words: string) => {
    save.textContent = softHyphens(words);
    const plain = nameIfBroken(words);
    if (plain) save.setAttribute('aria-label', plain);
    else save.removeAttribute('aria-label');
  };
  say(label);
  save.setAttribute('aria-disabled', 'true');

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
    svgToPng(svg(on), GAUGE_SCALE)
      .then((png) => {
        if (k !== making) return;
        made = { site: on, file: new File([png], name, { type: 'image/png' }) };
        save.removeAttribute('aria-disabled');
      })
      // a browser that cannot make the picture: no link, and no tick once none is left, as in the Import dialog
      .catch(() => {
        if (k !== making) return;
        const all = save.closest('.rated');
        save.remove();
        if (all && !all.querySelector('.rated-save[id$="-save"]')) tick.closest('.rated-site')?.remove();
      });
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
    if (!save.isConnected) return;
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
    if (!save.isConnected || held || !made || made.site !== tick.checked || !stands()) return;
    if (!sheet) return after(saveFile(made.file));
    held = true;
    void sendFile(made.file).then((outcome) => {
      held = false;
      after(outcome);
    });
  });
  return save;
}

/**
 * A rating that is worked out after the page has shown the level: its
 * figure says so until it comes, in its own live line, and says it when it
 * failed, with another try. `show` puts what came in its place, and gives
 * its line of text for the copy.
 */
function laterPart<Answer>(
  part: Part,
  t: PageTranslator,
  ask: () => Promise<Answer | undefined>,
  show: (answer: Answer, at: { figure: HTMLElement; rest: HTMLElement }) => string | null,
  told: (line: string | null | undefined) => void,
  room: string,
  said: (score: string) => string
): void {
  const line = el('p', 'rated-figure');
  line.tabIndex = -1;
  const figure = el('span');
  figure.setAttribute('aria-live', 'polite');
  line.append(figure);
  const rest = el('div', 'rated-rest');
  part.root.append(line, rest);
  const start = () => {
    told(undefined);
    figure.textContent = t('Working it out…');
    figure.className = 'waits';
    // the room of what comes, so that nothing under it moves as it does
    const kept = el('div', 'rated-room');
    kept.setAttribute('aria-hidden', 'true');
    kept.innerHTML = room;
    rest.replaceChildren(kept);
    const rule = kept.querySelector('.rated-scale')!;
    rule.classList.add('rated-room');
    rest.before(rule);
    void ask().then((answer) => {
      // what came may need less room (a puzzle beyond the rating, 3000+). It
      // keeps the room all the same: a finger on its way to a button further
      // down must not land on the next one, which may leave the page
      const height = part.root.offsetHeight;
      const under = part.root.nextElementSibling;
      const top = under?.getBoundingClientRect().top ?? 0;
      part.root.style.minHeight = `${height}px`;
      rule.remove();
      came(answer);
      // and where it needs more (an experimental score has a line that says so), a tap under way must not press the next thing either
      if (under && part.root.offsetHeight > height + 1) slide = { at: performance.now(), under, top, y: scrollY };
    });
  };
  const came = (answer: Answer | undefined) => {
    figure.className = '';
    rest.replaceChildren();
    if (answer !== undefined) return told(show(answer, { figure, rest }));
    figure.textContent = '';
    const dash = el('span', undefined, '—');
    dash.setAttribute('aria-hidden', 'true');
    figure.append(dash, el('span', 'sr-only', said(t('no number'))));
    const again = el('button', 'rated-save', t('Try again'));
    again.type = 'button';
    again.addEventListener('click', () => {
      // the button goes with its press: the keyboard's place is then the line it was about
      line.focus({ preventScroll: true });
      start();
    });
    rest.append(el('p', 'rated-note', t('Not worked out this time.')), again);
    told(null);
  };
  start();
}

const drawing = (svg: string) => {
  const box = el('div', 'rated-scale');
  box.innerHTML = svg;
  return box;
};

/** sudokUI's own rating: the number, the shares of the work, and its picture */
function ownPart(t: PageTranslator, pictures: Pictures, puzzle: string, told: (line: string | null | undefined) => void): HTMLElement {
  const part = newPart('rated-own', 'sudokUI', t('Preview||the rating is still being tested'));
  // what the work is made of. The room kept for it has the same words, since one that takes two lines needs the room of two
  const kinds = [t('Placing digits'), t('Locked candidates and pairs'), t('Harder steps')].map((name) => softHyphens(name));
  laterPart<Report>(
    part,
    t,
    () => workOutOwn(puzzle),
    (report, { figure, rest }) => {
      const { answer } = report;
      const text = ownRatingText({ state: 'answered', report }, t);
      const say = (short: string, words: string) => {
        const eye = el('strong', undefined, short);
        eye.setAttribute('aria-hidden', 'true');
        figure.replaceChildren(eye, el('span', 'sr-only', t('sudokUI {score}', { score: words })));
      };
      say(text.short, text.words);
      if (answer.status !== 'rated') {
        rest.append(
          el('p', 'rated-note', answer.status === 'solved' ? t('Every cell is filled, so there is nothing to rate.') : t('Beyond this rating: the puzzle has one solution, but this version cannot tell how a person would get there.'))
        );
        return null;
      }
      rest.before(drawing(scaleSvg(SCALES.sudokui, answer.rating)));
      // the few up there have hardly any human times behind them: the figure itself is told when asked for (as the app's card, OwnRating.tsx)
      const over = answer.rating >= SHOWN_UP_TO;
      const shares = () => {
        const list = el('dl', 'rated-work');
        list.setAttribute('aria-label', t('Estimated work'));
        const { digits, simple, hard } = workShares(report.parts!);
        for (const [i, share] of [digits, simple, hard].entries()) {
          const row = el('div');
          const track = el('span', 'rated-track');
          track.setAttribute('aria-hidden', 'true');
          const bar = el('i');
          bar.style.inlineSize = `${share}%`;
          track.append(bar);
          const value = el('dd');
          value.append(track, el('span', undefined, t('{p}%', { p: share })));
          row.append(el('dt', undefined, kinds[i]), value);
          list.append(row);
        }
        return list;
      };
      if (answer.estimate) rest.append(el('p', 'rated-note', answer.rating < ESTIMATE_FROM ? t('Experimental score. The rating’s own short list of methods was not enough for this puzzle.') : t('Experimental score. Few puzzles this hard have human timing data.')));
      const links = el('div', 'rated-links');
      rest.append(links);
      if (over) {
        const more = el('button', 'rated-save', t('Show the experimental score'));
        more.type = 'button';
        more.addEventListener('click', () => {
          const about = t('about {n}', { n: points(answer.rating) });
          say(`~${points(answer.rating)}`, about);
          figure.parentElement!.focus({ preventScroll: true });
          links.before(shares());
          more.remove();
        });
        links.append(more);
      } else links.before(shares());
      const line = t('sudokUI {score}', { score: text.short });
      links.append(pictureLink(pictures, part, ownFileName(answer.rating), (site) => scalePicture(SCALES.sudokui, answer.rating, line, site)));
      return `${line} (v${VERSION})`;
    },
    told,
    `<div class="rated-scale">${scaleSvg(SCALES.sudokui, 0)}</div><dl class="rated-work">${kinds.map((name) => `<div><dt>${name}</dt><dd>0</dd></div>`).join('')}</dl><div class="rated-links"><p class="rated-save">${softHyphens(pictureWords(t))}</p></div>`,
    (score) => t('sudokUI {score}', { score })
  );
  return part.root;
}

/** the SE rating: the number alone, never the step behind it */
function sePart(t: PageTranslator, pictures: Pictures, puzzle: string, told: (line: string | null | undefined) => void): HTMLElement {
  const part = newPart('rated-se', 'SE');
  laterPart<SeRatingAnswer>(
    part,
    t,
    () => workOutSe(puzzle),
    (found, { figure, rest }) => {
      const score = found ? (found.atLeast ? t('at least {n}', { n: t.num1(found.rating) }) : t.num1(found.rating)) : t('no number');
      const eye = el('strong', undefined, found ? softHyphens(score) : '—');
      eye.setAttribute('aria-hidden', 'true');
      figure.replaceChildren(eye, el('span', 'sr-only', t('SE {score}', { score })));
      rest.append(el('p', 'rated-note', t('Rates the hardest step alone, from {low} to about {high}.', { low: t.num1(1), high: '12' })));
      if (!found) return null;
      rest.before(drawing(scaleSvg(SCALES.se, found.rating)));
      const line = t('SE {score}', { score });
      rest.append(pictureLink(pictures, part, seFileName(found), (site) => scalePicture(SCALES.se, found.rating, line, site)));
      return line;
    },
    told,
    `<div class="rated-scale">${scaleSvg(SCALES.se, 1)}</div><p class="rated-note">${t('Rates the hardest step alone, from {low} to about {high}.', { low: t.num1(1), high: '12' })}</p><div class="rated-links"><p class="rated-save">${softHyphens(pictureWords(t))}</p></div>`,
    (score) => t('SE {score}', { score })
  );
  return part.root;
}

/** the ratings shown: sudokUI's, the SE rating and HoDoKu's with its gauge, each with its picture, then the three as text, and Play this puzzle */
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

  // one tick for the three pictures
  const tick = el('input');
  tick.type = 'checkbox';
  tick.checked = readChoice().footer;
  tick.addEventListener('change', () => keepFooter(tick.checked));
  const site = el('label', 'rated-site');
  site.append(tick, el('span', undefined, softHyphens(t('Put sudokui.app on the picture'))));
  const pictures: Pictures = { t, level, tick, stands: () => !!shown && keyOf(p.box.value) === shown };

  const part = newPart('rated-hodoku', 'HoDoKu');
  const actions = el('p', 'rated-actions');
  actions.append(pictureLink(pictures, part, gaugeFileName(level, score), (on) => gaugeSvg({ level, score, line, site: on })));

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
    actions.append(' ', reveal);
  }
  const play = el('a', 'rated-play', t('Play this puzzle'));
  play.href = `${words.app}#p=${puzzle}`;
  part.root.append(gauge, figure, actions, crux);

  // the three as text, once all have come: for a forum, a message or a list
  const copy = el('button', 'rated-save');
  copy.type = 'button';
  const sayCopy = (words: string) => {
    copy.textContent = softHyphens(words);
    const plain = nameIfBroken(words);
    if (plain) copy.setAttribute('aria-label', plain);
    else copy.removeAttribute('aria-label');
  };
  const copyLabel = t('Copy the ratings as text');
  let revision = 0;
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  let manual: HTMLLabelElement | undefined;
  const resetCopy = () => {
    clearTimeout(copiedTimer);
    manual?.remove();
    sayCopy(copyLabel);
    copy.style.minWidth = copy.style.minHeight = '';
  };
  sayCopy(copyLabel);
  copy.setAttribute('aria-disabled', 'true');
  const lines: (string | null | undefined)[] = [undefined, undefined];
  const told = (i: number) => (said: string | null | undefined) => {
    // A retry changes what Copy will give. Neither the old confirmation
    // nor a late answer from the clipboard belongs to the new ratings.
    if (said === undefined && copy.isConnected) {
      revision++;
      resetCopy();
    }
    lines[i] = said;
    if (lines.every((one) => one !== undefined)) copy.removeAttribute('aria-disabled');
    else copy.setAttribute('aria-disabled', 'true');
  };
  copy.addEventListener('click', async () => {
    if (copy.hasAttribute('aria-disabled') || !pictures.stands()) return;
    const turn = ++revision;
    const text = `${[...lines, `HoDoKu ${score}, ${t.level(level)}`].filter(Boolean).join(' · ')}\n${puzzle}\n${location.origin}${words.app}#p=${puzzle}`;
    const outcome = await copyText(text);
    if (turn !== revision || !copy.isConnected || !pictures.stands()) return;
    clearTimeout(copiedTimer);
    manual?.remove();
    const room = copy.getBoundingClientRect();
    copy.style.minWidth = `${room.width}px`;
    copy.style.minHeight = `${room.height}px`;
    if (outcome === 'copied') {
      sayCopy(`✓ ${t('Copied')}`);
      copiedTimer = setTimeout(resetCopy, SAVED_FOR);
      return;
    }
    // Where the clipboard is unavailable or refused, offer the same text
    // ready for the browser's Copy command. Keep the puzzle box untouched.
    sayCopy(t('Try again'));
    manual = el('label', 'rate', softHyphens(copyLabel));
    const field = el('textarea');
    field.readOnly = true;
    field.rows = 4;
    field.value = text;
    field.setAttribute('aria-label', copyLabel);
    manual.append(field);
    more.after(manual);
    field.focus();
    field.select();
  });
  const more = el('p', 'rated-more');
  // (a grid with every cell filled is no puzzle to play, and the app would refuse it)
  if (!/^[1-9]{81}$/.test(puzzle)) more.append(play, ' ');
  more.append(copy, ' ', site);

  p.result.replaceChildren(
    ownPart(t, pictures, puzzle, told(0)),
    sePart(t, pictures, puzzle, told(1)),
    part.root,
    el('p', 'rated-note', t('Each number is on a scale of its own, so do not compare one with another.')),
    more
  );
  p.result.hidden = false;
  // said once, from the page's quiet region
  p.said.textContent = line;
  showAnswer(p);
  countRated(puzzle, level);
}

