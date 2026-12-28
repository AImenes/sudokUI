// Share links that preview (docs/online-goals.md, phase 1): the address of
// a puzzle, /p/<81 cells> in English, /nb/p/ and /es/p/ in Norwegian and
// Spanish, and the page a crawler or a chat app finds there. The page is
// the app's own shell with a puzzle-specific head: a title, a description,
// Open Graph and Twitter tags, an image for the band, and noindex. The
// Worker (worker/index.ts) renders it on request from the template the
// build writes (share.tpl, vite.config.ts); the dev server does the same
// from index.html.
//
// Everything the page says about the puzzle comes from the address: the
// band, the score and the techniques are query hints the client puts there
// when it builds the link (?b=hard&s=1420&t=x-wing,skyscraper), and a
// challenger's time rides along as ?vs=<seconds>. The techniques go in
// only when the sender asks (the Share dialog's tick-box): naming them
// tells the recipient what to look for, so a link is spoiler-free unless
// made otherwise, while a link that carries them previews with the names
// as it always did. They are spoofable,
// which is harmless on a page nothing indexes, and they spare the Worker
// from rating the puzzle, which the free plan's 10 ms of CPU could not
// afford. Nothing here touches the network or the DOM: the Worker, the
// build and the app all import it, so it stays light (the catalogue, the
// name tables and home.ts).
import { TECHS, LEVELS, Tech, Level, asLevel } from '../engine/ratings';
import type { Lang } from '../state/settings';
import { techSlug, techFromParam } from './slugs';
import { SITE, homePath, ogCard, fillTemplate } from './home';
import { parseDailyUrl, dailyPath, findDaily, dailyNumber, dayName, localDateKey, dayToCome } from './dailies';
import type { Daily } from './dailies';
import { parseAdventUrl, adventPath, findDoor, doorDate, doorDay } from './advent';
import type { AdventDoor } from './advent';
import { puzzleFromStart } from '../state/positionCode';
import { ADVENT_PAGE, adventCardPath, fillAdvent } from './adventPage';
import * as namesNb from './locales/names.nb';
import * as namesEs from './locales/names.es';
import * as namesDe from './locales/names.de';
import * as namesFr from './locales/names.fr';

/** what a share address carries */
export interface ShareParams {
  lang: Lang;
  /** 81 cells, digits and dots */
  puzzle: string;
  level?: Level;
  score?: number;
  /** the techniques worth naming, hardest first, at most SHARE_TECHS; in a link only when the sender asked for them */
  techs?: Tech[];
  /** a challenger's time, in whole seconds */
  vs?: number;
  /**
   * The daily this puzzle is (dailies.ts): the address is then
   * /daily/<date>, and the page says so. A daily whose day has not come
   * (`open` false) has no puzzle, band or score on its page: it says when
   * it opens, as a door not yet open does
   */
  daily?: { no: number; date: string; open?: boolean };
  /**
   * The door of the advent calendar this is (advent.ts): the address is
   * then /advent/<year>/<door>. A door whose day has not come (`open`
   * false) has no puzzle, band or score on its page: it says when it opens
   */
  advent?: { year: number; door: number; date: string; open: boolean; /** the calendar has closed for good, wherever the reader is */ closed?: true };
}

/** how many techniques a link names */
export const SHARE_TECHS = 3;

/** the path of a share address, in any language, with or without a trailing slash */
export const SHARE_PATH = /^\/(?:(nb|es|de|fr)\/)?p\/([0-9.]{81})\/?$/;

/** a level by its slug in a link; the slugs of the bands from before HoDoKu's five levels read as their level (?b=tricky is Hard) */
const LEVEL_BY_SLUG = new Map<string, Level>(
  [...LEVELS, 'Beginner', 'Tricky', 'Nightmare'].map((name) => [name.toLowerCase(), asLevel(name)!])
);

/** a time as the app writes it, 9:12 */
export const clockOf = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * The share address a page or a link points at, or null: the path must be
 * a puzzle, and a query hint that does not parse is dropped, never
 * guessed. An address like "/p/<puzzle>?b=hard&s=1420&t=x-wing&vs=552".
 */
export function parseShareUrl(url: { pathname: string; search: string }): ShareParams | null {
  const m = SHARE_PATH.exec(url.pathname);
  if (!m) return null;
  const params: ShareParams = { lang: (m[1] as Lang) ?? 'en', puzzle: m[2] };
  const q = new URLSearchParams(url.search);
  const level = LEVEL_BY_SLUG.get((q.get('b') ?? '').toLowerCase());
  if (level) params.level = level;
  const score = Number(q.get('s'));
  if (q.has('s') && Number.isInteger(score) && score > 0 && score < 100000) params.score = score;
  const techs = (q.get('t') ?? '')
    .split(',')
    .map((s) => techFromParam(s.trim()))
    .filter((t): t is Tech => !!t)
    .filter((t, i, a) => a.indexOf(t) === i)
    .slice(0, SHARE_TECHS);
  if (techs.length) params.techs = techs;
  const vs = Number(q.get('vs'));
  if (q.has('vs') && Number.isInteger(vs) && vs > 0 && vs < 24 * 3600) params.vs = vs;
  return params;
}

/**
 * What an address of the app's own opens, read the one way wherever it
 * arrives (src/ui/links.ts): at start-up, in the same tab (a hash
 * change) and pasted into Import. A whole position (#s=: entries, marks
 * and colours), over the puzzle a share address names; a daily's day
 * (/daily/<date>, or #daily for today's); a puzzle, from a share address
 * (/p/<puzzle>: someone's link) or a bare #p= (mostly the Learn pages'
 * own); each with a challenger's time (?vs=) where one rides along. A
 * position shared before anything was put on the board is the puzzle from
 * its start, and is read as the address without it: the day's, the door's
 * or the puzzle's. Null when the address names none of these.
 */
export interface AppLink {
  position?: string;
  daily?: { date: string; vs?: number };
  /** a door of the advent calendar, by its address /advent/<year>/<door> (advent.ts) */
  advent?: { year: number; door: number; vs?: number };
  puzzle?: { cells: string; share: boolean; vs?: number };
}

/**
 * Whether a pasted address is the app's own (Import reads it with
 * readAppLink): sudokui.app, or `here`, the host this copy of the app is
 * served from (a local or preview build). Another site's /p/, /daily/ or
 * #s= is not.
 */
export function isAppAddress(url: URL, here: string): boolean {
  const site = new URL(SITE).hostname;
  return url.hostname === site || url.hostname.endsWith(`.${site}`) || url.host === here;
}

export function readAppLink(url: { pathname: string; search: string; hash: string }, today = localDateKey()): AppLink | null {
  const params = new URLSearchParams(url.hash.replace(/^#/, ''));
  const link: AppLink = {};
  const position = params.get('s');
  if (position) link.position = position;
  const daily: { date: string; vs?: number } | null = parseDailyUrl(url) ?? (params.has('daily') ? { date: today } : null);
  if (daily) link.daily = daily.vs ? { date: daily.date, vs: daily.vs } : { date: daily.date };
  const door = parseAdventUrl(url);
  if (door) link.advent = door.vs ? { year: door.year, door: door.door, vs: door.vs } : { year: door.year, door: door.door };
  const share = parseShareUrl(url);
  // a puzzle string may write its empty cells as zeros; the app writes dots
  const cells = (share?.puzzle ?? params.get('p') ?? '').replace(/[^0-9.]/g, '').replace(/0/g, '.');
  if (cells.length === 81) link.puzzle = share?.vs ? { cells, share: true, vs: share.vs } : { cells, share: !!share };
  const fresh = position && puzzleFromStart(position);
  if (fresh && (link.daily || link.advent || !link.puzzle || link.puzzle.cells === fresh)) {
    delete link.position;
    if (!link.daily && !link.advent && !link.puzzle) link.puzzle = { cells: fresh, share: true };
  }
  return link.position || link.daily || link.advent || link.puzzle ? link : null;
}

/**
 * The share address of whatever an address points at, or null: a puzzle
 * (/p/<puzzle> with its hints), a published daily (/daily/<date>, whose
 * band and score come from the published list, not the address, and which
 * names no technique), or a published door of the advent calendar
 * (/advent/<year>/<door>, from its list the same way; a door whose day
 * has not come by `latest`, the latest local date anywhere, shows no
 * puzzle, and neither does one of a calendar that has closed: season.ts,
 * doorState). What the Worker and the dev and preview servers render from.
 */
export function shareParamsOf(
  url: { pathname: string; search: string },
  dailies: Daily[],
  doors: AdventDoor[] = [],
  latest = localDateKey()
): ShareParams | null {
  const share = parseShareUrl(url);
  if (share) return share;
  const a = parseAdventUrl(url);
  if (a) {
    const door = findDoor(doors, a.year, a.door);
    if (!door) return null;
    const date = doorDate(a.year, a.door);
    // a door whose day has not come by `latest` is locked, by the rule that locks a daily (dailies.ts, dayToCome)
    const advent = { year: a.year, door: a.door, date, open: !dayToCome(date, latest) };
    if (!advent.open) return { lang: a.lang, puzzle: '', advent };
    // a door closes for a player with their own New Year. `latest` is a day ahead of UTC (worker/index.ts), so once it is
    // past 2 January, UTC is past the 1st and the year has turned everywhere, Hawaii among the last
    if (latest > `${a.year + 1}-01-02`) return { lang: a.lang, puzzle: '', advent: { ...advent, open: false, closed: true } };
    return { lang: a.lang, puzzle: door.puzzle, level: door.level, score: door.score, vs: a.vs, advent };
  }
  const d = parseDailyUrl(url);
  if (!d) return null;
  const daily = findDaily(dailies, d.date);
  const no = dailyNumber(d.date);
  if (!daily || !no) return null;
  // a daily whose day has not come by `latest` is locked, as a door is: its
  // preview says when it opens, and shows nothing of the puzzle
  if (dayToCome(d.date, latest)) return { lang: d.lang, puzzle: '', daily: { no, date: d.date, open: false } };
  // never the techniques: the daily's preview is the first thing a crowd
  // sees, and naming them tells everyone what to look for (spoiler-free
  // links, 14 October 2026). The published list keeps them for an archive
  return { lang: d.lang, puzzle: daily.puzzle, level: daily.level, score: daily.score, vs: d.vs, daily: { no, date: d.date } };
}

/** the path and query of a share address, relative to the site */
export function sharePath(p: ShareParams): string {
  // a daily's address is its day, a door's its year and door; the puzzle and its hints are published
  if (p.daily) return dailyPath(p.lang, p.daily.date, p.vs);
  if (p.advent) return adventPath(p.lang, p.advent.year, p.advent.door, p.vs);
  const q = new URLSearchParams();
  if (p.level) q.set('b', p.level.toLowerCase());
  if (p.score) q.set('s', String(p.score));
  if (p.techs?.length) q.set('t', p.techs.slice(0, SHARE_TECHS).map(techSlug).join(','));
  if (p.vs) q.set('vs', String(p.vs));
  // the commas between techniques stay readable: a link is read in a chat
  const query = q.toString().replace(/%2C/g, ',');
  // with no query the address ends in a slash: most puzzles end in a dot,
  // which Reddit, chat apps and Markdown leave out of a bare link, and the
  // link would then miss its last cell (the slash is the same address)
  return `${homePath(p.lang)}p/${p.puzzle}${query ? `?${query}` : '/'}`;
}

/** the full share address, on the site unless an origin (the dev server's) is given */
export const shareUrl = (p: ShareParams, origin = SITE) => origin + sharePath(p);

/**
 * The techniques a link names, given those the puzzle's solve path plays
 * (HoDoKu's own path, the one its rating comes from: hodokuTechs,
 * src/engine/published.ts): the hardest three, singles (the Easy class)
 * left out (every puzzle needs them), and brute force
 * left out too: a puzzle the catalogue cannot finish needs no technique
 * by that name
 */
export function techsWorthNaming(techs: Iterable<Tech>): Tech[] {
  return [...new Set(techs)]
    .filter((t) => TECHS[t] && TECHS[t].level !== 'Easy' && t !== 'BRUTE_FORCE')
    .sort((a, b) => TECHS[b].index - TECHS[a].index)
    .slice(0, SHARE_TECHS);
}

// ---- the page ---------------------------------------------------------------

/** the social card for a band (public/og/, made by scripts/og-share-cards.ts) */
export const ogShareCard = (level: Level, lang: Lang) =>
  `${SITE}/og/${level.toLowerCase()}${lang === 'en' ? '' : `.${lang}`}.png`;

/**
 * The picture behind a door of the advent calendar (public/og/advent/,
 * made by scripts/og-advent-doors.ts): one for each day from 1 to 24
 * December, the same every year and in every language, as it carries no
 * words but the door's number
 */
export const ogDoorPicture = (door: number) => `${SITE}/og/advent/door-${String(door).padStart(2, '0')}.png`;

export interface ShareCopy {
  /** the tab: {level} and {score} known */
  title: string;
  /** the tab: {level} known, no score */
  titleNoScore: string;
  /** the tab: nothing known about the puzzle */
  titleUnknown: string;
  /** the preview's headline, {level} known */
  ogTitle: string;
  ogTitleUnknown: string;
  /** the preview's headline when a challenger's {time} is set */
  ogTitleVs: string;
  /** the description, with {level}, {score} and {techs} (which may be empty) */
  description: string;
  descriptionNoScore: string;
  descriptionUnknown: string;
  /** a daily's tab, headline and description: {no} and {date} as well; never a technique */
  titleDaily: string;
  ogTitleDaily: string;
  /** a daily's headline when a challenger's {time} is set: still the daily's number */
  ogTitleDailyVs: string;
  descriptionDaily: string;
  /** a daily whose day has not come: its tab, headline and description, which say when it opens and show no puzzle */
  titleDailyLocked: string;
  ogTitleDailyLocked: string;
  descriptionDailyLocked: string;
  /** a door of the advent calendar's tab, headline and description: {door} and {date} (5 December) as well, its rating under HoDoKu's name; never a technique */
  titleAdvent: string;
  ogTitleAdvent: string;
  /** its headline when a challenger's {time} is set: still the door */
  ogTitleAdventVs: string;
  descriptionAdvent: string;
  /** a door whose day has not come: its tab and description, which say when it opens and show no puzzle */
  titleAdventLocked: string;
  descriptionAdventLocked: string;
  /** a door of a calendar that has closed: nothing of its puzzle, and a way to today's daily */
  titleAdventClosed: string;
  descriptionAdventClosed: string;
  /** what an open door's picture is, for someone who cannot see it: {door} */
  ogImageAltAdvent: string;
  /** Optional sentence naming techniques on one solution path, before the final full stop. */
  onPath: string;
  /** a sentence put before the description when a challenger's {time} is set */
  vs: string;
  /** between the last two names of a list */
  and: string;
  ogImageAlt: string;
  ogImageAltUnknown: string;
  loading: string;
  noscript: string;
}

export const SHARE: Record<Lang, ShareCopy> = {
  en: {
    title: '{level} sudoku, HoDoKu rating {score} | sudokUI',
    titleNoScore: '{level} sudoku | sudokUI',
    titleUnknown: 'A sudoku to solve | sudokUI',
    ogTitle: 'Can you solve this {level} sudoku?',
    ogTitleUnknown: 'Can you solve this sudoku?',
    ogTitleVs: 'Solved in {time}. Can you beat it?',
    description: '{a} {level} sudoku with a HoDoKu rating of {score}{techs}. Play it free on sudokUI, with hints that explain every step.',
    descriptionNoScore: '{a} {level} sudoku{techs}. Play it free on sudokUI, with hints that explain every step.',
    descriptionUnknown: 'A sudoku shared from sudokUI{techs}. Play it free, with hints that explain every step.',
    titleDaily: 'Daily #{no}: {level} sudoku, HoDoKu rating {score} | sudokUI',
    ogTitleDaily: 'sudokUI Daily #{no}, {date}: can you solve it?',
    ogTitleDailyVs: 'Daily #{no}: solved in {time}. Can you beat it?',
    descriptionDaily:
      'The daily for {date}: {a} {level} sudoku with a HoDoKu rating of {score}. One board for everyone, the same day. Play it free on sudokUI.',
    titleDailyLocked: 'Daily #{no} opens on {date} | sudokUI',
    ogTitleDailyLocked: 'sudokUI Daily #{no} opens on {date}',
    descriptionDailyLocked: 'The sudokUI daily for {date} opens on its day, at midnight by your own clock. One board for everyone, the same day.',
    titleAdvent: 'Door {door} · {level} (HoDoKu {score}) · sudokUI advent calendar',
    ogTitleAdvent: 'Door {door} · sudokUI advent calendar',
    ogTitleAdventVs: 'Door {door}: solved in {time}. Can you beat it?',
    descriptionAdvent:
      'Door {door} of the sudokUI advent calendar, {date}: {a} {level} sudoku with a HoDoKu rating of {score}. One board for everyone. Play it free.',
    titleAdventLocked: 'Door {door} of the advent calendar opens on {date} | sudokUI',
    descriptionAdventLocked:
      'Door {door} of the sudokUI advent calendar opens on {date}. A sudoku a day from 1 to 24 December, harder as the month goes on.',
    titleAdventClosed: 'Door {door} is closed: the {year} advent calendar is over | sudokUI',
    descriptionAdventClosed:
      'The {year} advent calendar on sudokUI has closed, and door {door} with it. There is a new daily sudoku every day, the same board for everyone. Play it free.',
    onPath: '. One solution uses {list}',
    vs: 'Solved in {time} on sudokUI: can you beat it?',
    and: 'and',
    ogImageAltAdvent: 'The picture behind door {door} of the sudokUI advent calendar',
    ogImageAlt: '{a} {level} sudoku on sudokUI',
    ogImageAltUnknown: 'A sudoku on sudokUI',
    loading: 'Loading the puzzle…',
    noscript: 'sudokUI needs JavaScript to run. The app is free and open source:'
  },
  nb: {
    title: 'Sudoku på nivået {level}, HoDoKu-vanskelighetsgrad {score} | sudokUI',
    titleNoScore: 'Sudoku på nivået {level} | sudokUI',
    titleUnknown: 'En sudoku å løse | sudokUI',
    ogTitle: 'Klarer du denne sudokuen på nivået {level}?',
    ogTitleUnknown: 'Klarer du denne sudokuen?',
    ogTitleVs: 'Løst på {time}. Klarer du å slå det?',
    description: '{a} sudoku på nivået {level} med HoDoKu-vanskelighetsgrad {score}{techs}. Spill den gratis i sudokUI, med hint som forklarer hvert steg.',
    descriptionNoScore: '{a} sudoku på nivået {level}{techs}. Spill den gratis i sudokUI, med hint som forklarer hvert steg.',
    descriptionUnknown: 'En sudoku delt fra sudokUI{techs}. Spill den gratis, med hint som forklarer hvert steg.',
    titleDaily: 'Dagens sudoku #{no}: nivået {level}, HoDoKu-vanskelighetsgrad {score} | sudokUI',
    ogTitleDaily: 'Dagens sudoku #{no}, {date}: klarer du den?',
    ogTitleDailyVs: 'Dagens sudoku #{no}: løst på {time}. Klarer du å slå det?',
    descriptionDaily:
      'Dagens sudoku for {date}: {a} sudoku på nivået {level} med HoDoKu-vanskelighetsgrad {score}. Det samme brettet for alle, samme dag. Spill den gratis i sudokUI.',
    titleDailyLocked: 'Dagens sudoku #{no} åpner {date} | sudokUI',
    ogTitleDailyLocked: 'Dagens sudoku #{no} i sudokUI åpner {date}',
    descriptionDailyLocked: 'Dagens sudoku i sudokUI for {date} åpner på dagen sin, ved midnatt etter din egen klokke. Det samme brettet for alle, samme dag.',
    titleAdvent: 'Luke {door} · {level} (HoDoKu {score}) · julekalenderen i sudokUI',
    ogTitleAdvent: 'Luke {door} · julekalenderen i sudokUI',
    ogTitleAdventVs: 'Luke {door}: løst på {time}. Klarer du å slå det?',
    descriptionAdvent:
      'Luke {door} i julekalenderen i sudokUI, {date}: {a} sudoku på nivået {level} med HoDoKu-vanskelighetsgrad {score}. Det samme brettet for alle. Spill den gratis.',
    titleAdventLocked: 'Luke {door} i julekalenderen åpner {date} | sudokUI',
    descriptionAdventLocked:
      'Luke {door} i julekalenderen i sudokUI åpner {date}. En sudoku hver dag fra 1. til 24. desember, vanskeligere utover måneden.',
    titleAdventClosed: 'Luke {door} er stengt: julekalenderen {year} er ferdig | sudokUI',
    descriptionAdventClosed:
      'Julekalenderen for {year} i sudokUI er stengt, og luke {door} med den. Hver dag kommer det en ny sudoku, det samme brettet for alle. Spill den gratis.',
    onPath: '. Én løsning bruker {list}',
    vs: 'Løst på {time} i sudokUI: klarer du å slå det?',
    and: 'og',
    ogImageAltAdvent: 'Bildet bak luke {door} i julekalenderen i sudokUI',
    ogImageAlt: '{a} sudoku på nivået {level} i sudokUI',
    ogImageAltUnknown: 'En sudoku i sudokUI',
    loading: 'Laster inn oppgaven…',
    noscript: 'sudokUI trenger JavaScript for å kjøre. Appen er gratis og har åpen kildekode:'
  },
  es: {
    title: 'Sudoku de nivel {level}, dificultad HoDoKu {score} | sudokUI',
    titleNoScore: 'Sudoku de nivel {level} | sudokUI',
    titleUnknown: 'Un sudoku para resolver | sudokUI',
    ogTitle: '¿Puedes resolver este sudoku de nivel {level}?',
    ogTitleUnknown: '¿Puedes resolver este sudoku?',
    ogTitleVs: 'Resuelto en {time}. ¿Puedes superarlo?',
    description: '{a} sudoku de nivel {level} con dificultad HoDoKu {score}{techs}. Juégalo gratis en sudokUI, con pistas que explican cada paso.',
    descriptionNoScore: '{a} sudoku de nivel {level}{techs}. Juégalo gratis en sudokUI, con pistas que explican cada paso.',
    descriptionUnknown: 'Un sudoku compartido desde sudokUI{techs}. Juégalo gratis, con pistas que explican cada paso.',
    titleDaily: 'Sudoku del día n.º {no}: nivel {level}, dificultad HoDoKu {score} | sudokUI',
    ogTitleDaily: 'Sudoku del día n.º {no}, {date}: ¿puedes resolverlo?',
    ogTitleDailyVs: 'Sudoku del día n.º {no}: resuelto en {time}. ¿Puedes superarlo?',
    descriptionDaily:
      'El sudoku del día {date}: {a} sudoku de nivel {level} con dificultad HoDoKu {score}. El mismo tablero para todos, el mismo día. Juégalo gratis en sudokUI.',
    titleDailyLocked: 'El sudoku del día n.º {no} se abre el {date} | sudokUI',
    ogTitleDailyLocked: 'El sudoku del día n.º {no} de sudokUI se abre el {date}',
    descriptionDailyLocked: 'El sudoku del día de sudokUI para el {date} se abre ese día, a medianoche según tu reloj. El mismo tablero para todos, el mismo día.',
    titleAdvent: 'Casilla {door} · {level} (HoDoKu {score}) · calendario de adviento de sudokUI',
    ogTitleAdvent: 'Casilla {door} · calendario de adviento de sudokUI',
    ogTitleAdventVs: 'Casilla {door}: resuelta en {time}. ¿Puedes superarlo?',
    descriptionAdvent:
      'Casilla {door}, {date}: {a} sudoku de nivel {level} con dificultad HoDoKu {score}. El mismo tablero para todos. Juégalo gratis en sudokUI.',
    titleAdventLocked: 'Calendario de adviento, casilla {door}: se abre el {date} | sudokUI',
    descriptionAdventLocked:
      'La casilla {door} del calendario de adviento se abre el {date}. Un sudoku al día del 1 al 24 de diciembre, más difícil a lo largo del mes.',
    titleAdventClosed: 'Calendario de adviento {year}, casilla {door}: ya está cerrado | sudokUI',
    descriptionAdventClosed:
      'El calendario de adviento de {year} de sudokUI se ha cerrado, y con él la casilla {door}. Cada día hay un nuevo sudoku del día, el mismo tablero para todos. Juégalo gratis.',
    onPath: '. Una solución usa {list}',
    vs: 'Resuelto en {time} en sudokUI: ¿puedes superarlo?',
    and: 'y',
    ogImageAltAdvent: 'La imagen tras la casilla {door} del calendario de adviento de sudokUI',
    ogImageAlt: '{a} sudoku de nivel {level} en sudokUI',
    ogImageAltUnknown: 'Un sudoku en sudokUI',
    loading: 'Cargando el sudoku…',
    noscript: 'sudokUI necesita JavaScript para funcionar. La app es gratuita y de código abierto:'
  },
  de: {
    title: 'Sudoku der Stufe {level}, HoDoKu-Bewertung {score} | sudokUI',
    titleNoScore: 'Sudoku der Stufe {level} | sudokUI',
    titleUnknown: 'Ein Sudoku zum Lösen | sudokUI',
    ogTitle: 'Kannst du dieses Sudoku der Stufe {level} lösen?',
    ogTitleUnknown: 'Kannst du dieses Sudoku lösen?',
    ogTitleVs: 'Lösungszeit: {time}. Schaffst du es schneller?',
    description: '{a} Sudoku der Stufe {level} mit HoDoKu-Bewertung {score}{techs}. Spiele es kostenlos auf sudokUI, mit Hinweisen, die jeden Schritt erklären.',
    descriptionNoScore: '{a} Sudoku der Stufe {level}{techs}. Spiele es kostenlos auf sudokUI, mit Hinweisen, die jeden Schritt erklären.',
    descriptionUnknown: 'Ein mit sudokUI geteiltes Sudoku{techs}. Spiele es kostenlos, mit Hinweisen, die jeden Schritt erklären.',
    titleDaily: 'Sudoku des Tages Nr. {no}: Stufe {level}, HoDoKu-Bewertung {score} | sudokUI',
    ogTitleDaily: 'Sudoku des Tages Nr. {no} von sudokUI, {date}: Kannst du es lösen?',
    ogTitleDailyVs: 'Sudoku des Tages Nr. {no}: Lösungszeit {time}. Schaffst du es schneller?',
    descriptionDaily:
      'Das Sudoku des Tages vom {date}. {a} Sudoku der Stufe {level} mit HoDoKu-Bewertung {score}. Dasselbe Spielfeld für alle, am selben Tag. Spiele es kostenlos auf sudokUI.',
    titleDailyLocked: 'Sudoku des Tages Nr. {no} erscheint am {date} | sudokUI',
    ogTitleDailyLocked: 'Sudoku des Tages Nr. {no} von sudokUI erscheint am {date}',
    descriptionDailyLocked: 'Das Sudoku des Tages von sudokUI für den {date} erscheint an seinem Tag, um Mitternacht nach deiner Uhr. Dasselbe Spielfeld für alle, am selben Tag.',
    titleAdvent: 'Türchen {door} · {level} (HoDoKu {score}) · sudokUI-Adventskalender',
    ogTitleAdvent: 'Türchen {door} · sudokUI-Adventskalender',
    ogTitleAdventVs: 'Türchen {door}: Lösungszeit {time}. Schaffst du es schneller?',
    descriptionAdvent:
      'Türchen {door} des sudokUI-Adventskalenders, {date}. {a} Sudoku der Stufe {level} mit HoDoKu-Bewertung {score}. Dasselbe Spielfeld für alle. Spiele es kostenlos.',
    titleAdventLocked: 'Adventskalender: Türchen {door} öffnet sich am {date} | sudokUI',
    descriptionAdventLocked:
      'Türchen {door} des sudokUI-Adventskalenders öffnet sich am {date}. Ein Sudoku pro Tag vom 1. bis 24. Dezember, im Lauf des Monats schwieriger.',
    titleAdventClosed: 'Türchen {door} ist geschlossen: Adventskalender {year} | sudokUI',
    descriptionAdventClosed:
      'Der Adventskalender {year} von sudokUI ist geschlossen und mit ihm Türchen {door}. Jeden Tag gibt es ein neues Sudoku des Tages, dasselbe Spielfeld für alle. Spiele es kostenlos.',
    onPath: '. Ein Weg nutzt {list}',
    vs: 'Lösungszeit auf sudokUI: {time}. Schaffst du es schneller?',
    and: 'und',
    ogImageAltAdvent: 'Das Bild hinter Türchen {door} des sudokUI-Adventskalenders',
    ogImageAlt: '{a} Sudoku der Stufe {level} auf sudokUI',
    ogImageAltUnknown: 'Ein Sudoku auf sudokUI',
    loading: 'Das Sudoku wird geladen…',
    noscript: 'sudokUI braucht JavaScript, um zu funktionieren. Die App ist kostenlos und quelloffen:'
  },
  fr: {
    title: 'Sudoku de niveau {level}, difficulté HoDoKu {score} | sudokUI',
    titleNoScore: 'Sudoku de niveau {level} | sudokUI',
    titleUnknown: 'Une grille à résoudre | sudokUI',
    ogTitle: 'Saurez-vous résoudre cette grille de niveau {level} ?',
    ogTitleUnknown: 'Saurez-vous résoudre cette grille ?',
    ogTitleVs: 'Résolue en {time}. Ferez-vous mieux ?',
    description: '{a} grille de niveau {level}, difficulté HoDoKu {score}{techs}. Jouez gratuitement sur sudokUI avec des indices pas à pas.',
    descriptionNoScore: '{a} grille de niveau {level}{techs}. Jouez gratuitement sur sudokUI avec des indices pas à pas.',
    descriptionUnknown: 'Une grille partagée depuis sudokUI{techs}. Jouez gratuitement, avec des indices expliquant chaque étape.',
    titleDaily: 'Grille du jour n° {no} : niveau {level}, difficulté HoDoKu {score} | sudokUI',
    ogTitleDaily: 'Grille du jour sudokUI n° {no}, {date} : saurez-vous la résoudre ?',
    ogTitleDailyVs: 'Grille du jour n° {no} : résolue en {time}. Ferez-vous mieux ?',
    descriptionDaily:
      'La grille du jour pour le {date}. {a} grille de niveau {level}, difficulté HoDoKu {score}. La même grille pour tous, le même jour. Jouez gratuitement sur sudokUI.',
    titleDailyLocked: 'La grille du jour n° {no} sera disponible le {date} | sudokUI',
    ogTitleDailyLocked: 'La grille du jour sudokUI n° {no} sera disponible le {date}',
    descriptionDailyLocked: 'La grille du jour de sudokUI pour le {date} sera disponible le jour venu, à minuit selon votre propre horloge. La même grille pour tous, le même jour.',
    titleAdvent: 'Porte {door} · {level} (HoDoKu {score}) · calendrier de l’Avent sudokUI',
    ogTitleAdvent: 'Porte {door} · calendrier de l’Avent de sudokUI',
    ogTitleAdventVs: 'Porte {door} : résolue en {time}. Ferez-vous mieux ?',
    descriptionAdvent:
      'Porte {door} du calendrier de l’Avent de sudokUI, {date}. {a} grille de niveau {level}, difficulté HoDoKu {score}. La même grille pour tous. Jouez gratuitement.',
    titleAdventLocked: 'La porte {door} du calendrier de l’Avent s’ouvre le {date} | sudokUI',
    descriptionAdventLocked:
      'La porte {door} du calendrier de l’Avent de sudokUI s’ouvre le {date}. Une grille par jour du 1er au 24 décembre, plus difficile au fil du mois.',
    titleAdventClosed: 'La porte {door} est fermée : calendrier de l’Avent {year} | sudokUI',
    descriptionAdventClosed:
      'Le calendrier de l’Avent {year} de sudokUI est fermé, et la porte {door} avec lui. Chaque jour apporte une nouvelle grille du jour, la même pour tous. Jouez gratuitement.',
    onPath: '. Le solveur utilise {list}',
    vs: 'Résolue en {time} sur sudokUI : ferez-vous mieux ?',
    and: 'et',
    ogImageAltAdvent: 'L’image derrière la porte {door} du calendrier de l’Avent de sudokUI',
    ogImageAlt: '{a} grille de niveau {level} sur sudokUI',
    ogImageAltUnknown: 'Une grille sur sudokUI',
    loading: 'Chargement de la grille…',
    noscript: 'sudokUI a besoin de JavaScript pour fonctionner. L’app est gratuite et libre :'
  }
};

const SOURCE = 'https://github.com/AImenes/sudokUI';
const OG_LOCALE: Record<Lang, string> = { en: 'en_GB', nb: 'nb_NO', es: 'es_ES', de: 'de_DE', fr: 'fr_FR' };
/** how each language writes a date (i18n.ts, LANGS) */
const DATE_LOCALE: Record<Lang, string> = { en: 'en-GB', nb: 'nb-NO', es: 'es-ES', de: 'de-DE', fr: 'fr-FR' };

/** the article that opens "{a} {level} sudoku": English needs "An" before Easy, Unfair and Extreme */
const ARTICLE: Record<Lang, (levelName: string) => string> = {
  en: (name) => (/^[aeiou]/i.test(name) ? 'An' : 'A'),
  nb: () => 'En',
  es: () => 'Un',
  de: () => 'Ein',
  fr: () => 'Une'
};

/** each language's own names (names.<lang>.ts); English is the key */
const NAMES: Partial<Record<Lang, typeof namesNb>> = { nb: namesNb, es: namesEs, de: namesDe, fr: namesFr };

/** a band's name in a language */
export function levelName(level: Level, lang: Lang): string {
  return NAMES[lang]?.levels[level] ?? level;
}

/** a technique's name in a language: its own where the language has one, else English */
export function techName(tech: Tech, lang: Lang): string {
  return NAMES[lang]?.techNames[tech] ?? TECHS[tech].name;
}

const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

/** "X-Wing, Skyscraper and Sue de Coq" */
export function joinNames(names: string[], and: string): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/…/g, '&hellip;');

/** the words of the page for a door of the advent calendar: its door and day, and its band and rating once it is open; never a technique */
function adventCopy(p: ShareParams, advent: NonNullable<ShareParams['advent']>) {
  const c = SHARE[p.lang];
  const level = p.level ? levelName(p.level, p.lang) : '';
  const vars = { a: ARTICLE[p.lang](level), level, score: p.score ?? '', door: advent.door, date: doorDay(advent.date, DATE_LOCALE[p.lang]) };
  const open = advent.open && !!p.level;
  const year = advent.year;
  const description = open ? fill(c.descriptionAdvent, vars) : fill(advent.closed ? c.descriptionAdventClosed : c.descriptionAdventLocked, { ...vars, year });
  const headline = fill(c.ogTitleAdvent, vars);
  const time = p.vs && open ? clockOf(p.vs) : '';
  return {
    title: open ? fill(c.titleAdvent, vars) : fill(advent.closed ? c.titleAdventClosed : c.titleAdventLocked, { ...vars, year }),
    description: time ? `${fill(c.vs, { time })} ${description}` : description,
    ogTitle: time ? fill(c.ogTitleAdventVs, { ...vars, time }) : headline,
    // an open door shows the picture behind it, as a paper calendar does (the
    // owner's decision of 15 November 2026), with or without a challenger's
    // time; a door not yet open shows the calendar's own card in the link's
    // language, and nothing of its puzzle or its band
    ogImage: open ? ogDoorPicture(advent.door) : SITE + adventCardPath(p.lang, advent.year),
    ogImageAlt: open ? fill(c.ogImageAltAdvent, vars) : fillAdvent(ADVENT_PAGE[p.lang].imageAlt, { year: advent.year }),
    h1: headline,
    loading: c.loading,
    noscript: c.noscript
  };
}

/** the words of the page for a daily whose day has not come: its number and the day it opens, the site's card; no puzzle, band or rating, and no challenge */
function lockedDailyCopy(p: ShareParams, daily: NonNullable<ShareParams['daily']>) {
  const c = SHARE[p.lang];
  const vars = { no: daily.no, date: doorDay(daily.date, DATE_LOCALE[p.lang]) };
  const headline = fill(c.ogTitleDailyLocked, vars);
  return {
    title: fill(c.titleDailyLocked, vars),
    description: fill(c.descriptionDailyLocked, vars),
    ogTitle: headline,
    ogImage: ogCard(p.lang),
    ogImageAlt: c.ogImageAltUnknown,
    h1: headline,
    loading: c.loading,
    noscript: c.noscript
  };
}

/** the words of the page for a share address */
export function shareCopy(p: ShareParams) {
  if (p.advent) return adventCopy(p, p.advent);
  if (p.daily?.open === false) return lockedDailyCopy(p, p.daily);
  const c = SHARE[p.lang];
  const level = p.level ? levelName(p.level, p.lang) : '';
  const daily = !!p.daily && !!p.level;
  // a daily names no technique, whatever the address was built with
  const techs = p.techs?.length && !daily ? fill(c.onPath, { list: joinNames(p.techs.map((t) => techName(t, p.lang)), c.and) }) : '';
  const vars = { a: ARTICLE[p.lang](level), level, score: p.score ?? '', techs, no: p.daily?.no ?? '', date: p.daily ? dayName(p.daily.date, DATE_LOCALE[p.lang], '') : '' };
  const title = daily ? fill(c.titleDaily, vars) : p.level ? fill(p.score ? c.title : c.titleNoScore, vars) : c.titleUnknown;
  const description = daily
    ? fill(c.descriptionDaily, vars)
    : p.level
      ? fill(p.score ? c.description : c.descriptionNoScore, vars)
      : fill(c.descriptionUnknown, vars);
  const headline = daily ? fill(c.ogTitleDaily, vars) : p.level ? fill(c.ogTitle, vars) : c.ogTitleUnknown;
  const time = p.vs ? clockOf(p.vs) : '';
  return {
    title,
    description: p.vs ? `${fill(c.vs, { time })} ${description}` : description,
    // a challenge on a daily keeps the daily's number in the headline
    ogTitle: p.vs ? fill(daily ? c.ogTitleDailyVs : c.ogTitleVs, { ...vars, time }) : headline,
    ogImage: p.level ? ogShareCard(p.level, p.lang) : ogCard(p.lang),
    ogImageAlt: p.level ? fill(c.ogImageAlt, vars) : c.ogImageAltUnknown,
    // the preview's headline doubles as the page's, before the app mounts
    h1: headline,
    loading: c.loading,
    noscript: c.noscript
  };
}

/**
 * The share page: the app's template (share.tpl, or index.html on the dev
 * server) with every <!--home:…--> placeholder filled for this puzzle.
 * Kept out of search, with no canonical, no language alternates and no
 * structured data: a share page is a door into the app, not a document.
 * og:url is the address itself, challenge and all: a scraper that follows
 * og:url (Facebook's does) must land on the same page.
 */
export function renderSharePage(template: string, p: ShareParams): string {
  const c = shareCopy(p);
  return fillTemplate(template, {
    lang: p.lang,
    title: esc(c.title),
    description: esc(c.description),
    links: '<meta name="robots" content="noindex" />',
    'og-title': esc(c.ogTitle),
    'og-description': esc(c.description),
    url: esc(SITE + sharePath(p)),
    'og-locale': `<meta property="og:locale" content="${OG_LOCALE[p.lang]}" />`,
    'og-image': c.ogImage,
    'og-image-alt': esc(c.ogImageAlt),
    'json-ld': '{}',
    boot: [
      `<h1>${esc(c.h1)}</h1>`,
      `<p>${esc(c.description)}</p>`,
      `<p>${esc(c.loading)}</p>`,
      '<noscript>',
      `  <p>${esc(c.noscript)} <a href="${SOURCE}">${SOURCE.replace('https://', '')}</a></p>`,
      '</noscript>'
    ].join('\n')
  });
}
