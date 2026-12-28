// The player's whole history on this device (docs/sudokui-rating-app.md,
// section 5): what was done here, which the stores beside this one keep in
// the form they always have (stats.ts, dailyStats.ts, ratingHistory.ts), and
// what came in with a copy from another device, which stands here, beside it
// and never mixed into it. What the app shows of the past is the two together
// (useProgress). Nothing of it is ever sent.
import { useLayoutEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { ADVENT_BASE, adventOfNo } from '../content/advent';
import { dailyDate, dailyNumber, dateOfKey, localDateKey } from '../content/dailies';
import {
  bandsWith, baseName, bestsOf, beyond, countsOf, countsText, holds, isBase, isName, isNone, joinBests, joinNamed, larger, plus, readCounts, techsWith,
  type Bands, type Bests, type Counts, type Named, type Techs
} from '../progress/counts';
import { LEVELS } from '../engine/ratings';
import { copyText, doorKey, doorNo, isTime, readCopy, sameCopy, type Copy, type CopyFault } from '../progress/copy';
import { VERSION } from '../sudokuiRating/parameters';
import { DAILY_HELP_KEY, DAILY_KEY, helpChanged, helpHere, newest, type Helped, useDailyStats } from './dailyStats';
import { drawsMarked, markDraws } from './logoPuzzles';
import { play } from './play';
import { eraseRating, joinCopy as joinRating, highestOf, leftOut, ratingFrom, RATING_KEY, roomToWorkOut, useRatingHistory, workOut, type RatingHistory } from './ratingHistory';
import { list, record } from './savedParts';
import { keepsSaves, undoHalfWritten, writeTogether, type Texts, type Written } from './savesTogether';
import { showsYourRating, useSettings } from './settings';
import { useStats, type LogoRecords, type Stats } from './stats';

export interface History {
  /**
   * What is done here is counted under a random name for a week, then under
   * a new one (countHere). A copy brought in on another device never makes
   * that one count under this name too; only a phone copied whole can, and
   * then no more than that week is at stake.
   */
  name: string;
  /** the day the name was begun, and what this device had counted by then */
  since: string;
  start: Counts;
  /** the save of the dailies stands beside this one: where it is gone, it was erased (erasedByOlder) */
  counted: boolean;
  /** and the marks are made that tell of an erase also when that save is there again */
  marked: boolean;
  /** what was counted here under earlier names */
  own: Named;
  /** what copies had, under the names they came with */
  others: Named;
  bests: Bests;
  s: LogoRecords;
  days: string[];
  /** the doors of the Advent calendar solved, those opened here too */
  doors: string[];
  /**
   * The dailies and doors, by number, that a copy says were solved and
   * this device had not solved itself. Their times are neither offered
   * nor sent from here (gameStore.ts, recordDaily, and the win screen):
   * bringing in a copy can stop a time, and never start one
   */
  stops: number[];
}

export const HISTORY_KEY = 'sudokui-history-v1';
/** how many days one name is used */
const NAME_DAYS = 7;

const nothing: History = { name: '', since: '', start: {}, counted: false, marked: false, own: {}, others: {}, bests: {}, s: {}, days: [], doors: [], stops: [] };

/** as it is stored: the figures as text, half the length */
type Kept = Omit<History, 'start' | 'own' | 'others'> & { start: string; own: Record<string, string>; others: Record<string, string> };

const named = (all: Named) => Object.fromEntries(Object.entries(all).map(([name, counts]) => [name, countsText(counts)]));

// (what is wrong in a save is left out, and the rest read: savedParts.ts)
const readNamed = (value: unknown): Named =>
  Object.fromEntries(Object.entries(record<string>(value, (text, name) => isName(name) && !!readCounts(text))).map(([name, text]) => [name, readCounts(text)!]));

export const useHistory = create<History>()(
  persist<History, [], [], Kept>(() => nothing, {
    name: HISTORY_KEY,
    version: 1,
    // written only by the page that holds the play (src/state/play.ts)
    storage: createJSONStorage(() => play.storage()),
    partialize: ({ start, own, others, ...rest }) => ({ ...rest, start: countsText(start), own: named(own), others: named(others) }),
    merge: (stored, current) => {
      const kept = (stored ?? {}) as Partial<Kept>;
      const isDay = (day: unknown) => typeof day === 'string' && !!dateOfKey(day);
      return {
        ...current,
        name: typeof kept.name === 'string' && isName(kept.name) ? kept.name : '',
        since: isDay(kept.since) ? kept.since! : '',
        start: readCounts(kept.start) ?? {},
        counted: kept.counted === true,
        marked: kept.marked === true,
        own: readNamed(kept.own),
        others: readNamed(kept.others),
        bests: record(kept.bests, (best) => Array.isArray(best) && best.length === 2 && best.every(isTime)),
        s: record(kept.s, (ms) => ms === null || isTime(ms)),
        days: list(kept.days, isDay),
        doors: list(kept.doors, (door) => typeof door === 'string' && !!doorNo(door)),
        stops: list(kept.stops, Number.isInteger)
      };
    }
  })
);

const randomName = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => (n % 36).toString(36)).join('');

/**
 * What the history is once this device's own figures stand under a name: a
 * first name the first time, with what was counted before it as a base; and
 * a new name when the last has had its week, or stands empty on another day
 * (so that two copies of one phone, both played on, hardly ever count under
 * one name), or `anew`.
 */
function withName(h: History, total: Counts, today: string, anew = false): History {
  const fresh = { name: randomName(), since: today, start: total };
  // (a save whose name was damaged has names already)
  if (!h.name) return { ...h, ...fresh, own: isNone(total) || !isNone(plus(Object.values(h.own))) ? h.own : { [baseName(total, bestsOf(useStats.getState().bands))]: total } };
  const since = beyond(total, h.start);
  const days = Math.abs(Date.parse(today) - Date.parse(h.since)) / 86_400_000;
  // less than there was: a tab with an older record wrote it over this one. What the names say still stands, and a new one begins
  const fell = !holds(total, h.start);
  if (!anew && !fell && (days === 0 || (days < NAME_DAYS && !isNone(since)))) return h;
  return { ...h, ...fresh, own: isNone(since) ? h.own : { ...h.own, [h.name]: since } };
}

const joinDays = (a: readonly string[], b: readonly string[]): string[] => [...new Set([...a, ...b])];

const doorsOf = (played: Record<string, unknown>): string[] =>
  Object.keys(played).flatMap((no) => {
    const door = Number(no) > ADVENT_BASE && adventOfNo(Number(no));
    return door ? [doorKey(door)] : [];
  });

const solvedOf = (counts: Counts): number => LEVELS.reduce((sum, level) => sum + (counts[`${level}.solved`] ?? 0), 0);

/**
 * Erase play history, pressed in a build from before this store (an old tab,
 * or a release that was taken back), removes the saves that build knows and
 * leaves the rest: this one, the rating's, the help on dailies. Two things
 * tell of it. From the first start of this build on, the save of the dailies
 * stands beside this one, dailies or not, so where it is gone somebody
 * erased it. And that save carries a mark, and so do the lists of the S
 * puzzles dealt (logoPuzzles.ts), which such an erase takes away too; an
 * older build never makes one. So where the save is there again, because a
 * daily was played there after the erase, no mark is left anywhere. As long
 * as one is, nothing was erased, and what is missing is made again.
 *
 * Without Web Locks an older page left open writes its own memory over these
 * saves, one after another, and could so take every mark away with nobody
 * erasing anything. There only the save that is gone tells of an erase. To
 * miss one leaves the player a button to press again; to see one that never
 * was takes years of play from them. (The counts don't tell: a damaged save,
 * or an older tab's record written over this one, brings them down just as
 * much, and then the names are what is left.)
 */
function erasedByOlder(h: History): boolean {
  try {
    if (drawsMarked()) return false;
    if (localStorage.getItem(DAILY_KEY) === null) return h.counted;
    return h.marked && play.role !== 'solo' && dailyMarked() === false;
  } catch {
    return false;
  }
}
/**
 * The site's data was cleared under the page that plays, and it plays on
 * with what it has in its memory (play.ts, nameAgain). That is no erase of
 * an older build's, which leaves this store's own save where it stands: the
 * puzzles for the rating stay beside the record, which stays too.
 */
function cleared({ counted }: History): boolean {
  try {
    return counted && play.role === 'player' && localStorage.getItem(HISTORY_KEY) === null;
  } catch {
    return false;
  }
}
/** the mark in the save of the dailies: an entry among the codes of the days sent, under a name that is no day's */
const MARK = 'history';
const markedTokens = () => ({ ...useDailyStats.getState().tokens, [MARK]: '1' });
/** undefined where the save cannot say: it is damaged. (Throws where the storage is closed) */
function dailyMarked(): boolean | undefined {
  const save = localStorage.getItem(DAILY_KEY);
  try {
    const { tokens } = JSON.parse(save!).state;
    return tokens && typeof tokens === 'object' ? MARK in tokens : undefined;
  } catch {
    return undefined;
  }
}

/** the save of the dailies and the marks stand in the browser, or they do now; without room for them an older build's erase may go unseen */
function markSaves(): Pick<History, 'counted' | 'marked'> {
  try {
    if (!dailyMarked()) useDailyStats.setState({ tokens: markedTokens() });
    markDraws(play.storage());
  } catch {
    /* as far as there is room */
  }
  try {
    return { counted: localStorage.getItem(DAILY_KEY) !== null, marked: !!dailyMarked() && drawsMarked() };
  } catch {
    return { counted: false, marked: false };
  }
}

/**
 * What an older build's erase has left behind goes. Not what was played
 * there since: the record and the save of the dailies are that build's own.
 * This store goes last, as it is what tells of the erase: what could not be
 * erased now is erased the next time.
 */
function eraseTheRest(): boolean {
  try {
    play.storage().removeItem(DAILY_HELP_KEY);
    useDailyStats.setState({ helped: {} });
  } catch {
    return false;
  }
  return eraseRating();
}

/** a full or closed storage must never stop the game. A name that could not be written is not used: both here and in the browser it is as it was */
function keep(next: History): boolean {
  const was = useHistory.getState();
  try {
    useHistory.setState(next);
    return true;
  } catch {
    try {
      useHistory.setState(was);
    } catch {
      /* as it was, in this page too */
    }
    return false;
  }
}

/**
 * This device's own figures under a name that is right for today: asked as
 * a page takes the play, once it has read what other pages wrote (main.tsx),
 * and around each solve (gameStore.ts, recordWin). Never while the saves are
 * being read, when one may be older than another.
 */
export function countHere(): void {
  if (!play.mayWrite()) return;
  const total = countsOf(useStats.getState());
  let h = useHistory.getState();
  const again = cleared(h);
  if (!again && erasedByOlder(h)) {
    // (written before the marks are made again: a page that died in between would leave the rest, and nothing to tell of it)
    if (!eraseTheRest() || !keep(nothing)) return;
    h = nothing;
  }
  let next = withName(h, total, localDateKey());
  const { counted, marked } = markSaves();
  if ((counted && !next.counted) || (marked && !next.marked)) next = { ...next, counted: counted || next.counted, marked: marked || next.marked };
  // (the daily store keeps the newest 48 doors alone)
  const doors = doorsOf(useDailyStats.getState().played);
  if (!doors.every((door) => h.doors.includes(door))) next = { ...next, doors: joinDays(h.doors, doors) };
  if (again || next !== useHistory.getState()) keep(next);
}

/** all the figures by name, the larger of two versions: this device's own, what it counts now among them, and those from copies */
function allNames({ name, start, own, others }: Pick<History, 'name' | 'start' | 'own' | 'others'>, total: Counts): Named {
  const now = beyond(total, start);
  return joinNamed(isNone(now) ? own : { ...own, [name]: now }, others);
}

/** S results from two places: a best time over one with help, a faster over a slower */
function joinS(a: LogoRecords, b: LogoRecords): LogoRecords {
  const out = { ...a };
  for (const [key, ms] of Object.entries(b)) {
    const mine = out[key];
    if (ms !== undefined) out[key] = mine === undefined || mine === null ? ms ?? mine ?? null : ms === null ? mine : Math.min(mine, ms);
  }
  return out;
}

/** everything the player has done, wherever it was done: what the app shows of the past */
export interface Progress {
  bands: Bands;
  techs: Techs;
  logoRecords: LogoRecords;
  dailyDays: string[];
  doors: string[];
}

type Own = Pick<Stats, 'bands' | 'techs' | 'logoRecords' | 'dailyDays'>;

export function progressOf(own: Own, played: Record<string, unknown>, h: History): Progress {
  const total = countsOf(own);
  // (the names come to more than this device's own record where a copy came in, or where an older tab wrote its record over a newer one)
  const all = larger(total, plus(Object.values(allNames(h, total))));
  return {
    bands: bandsWith(own.bands, all, h.bests),
    techs: techsWith(own.techs, all),
    logoRecords: joinS(own.logoRecords, h.s),
    dailyDays: joinDays(own.dailyDays, h.days),
    doors: joinDays(doorsOf(played), h.doors)
  };
}

export function useProgress(): Progress {
  const bands = useStats((s) => s.bands);
  const techs = useStats((s) => s.techs);
  const logoRecords = useStats((s) => s.logoRecords);
  const dailyDays = useStats((s) => s.dailyDays);
  const played = useDailyStats((s) => s.played);
  const history = useHistory();
  return useMemo(() => progressOf({ bands, techs, logoRecords, dailyDays }, played, history), [bands, techs, logoRecords, dailyDays, played, history]);
}

/** finished games over all levels, and those of them without help */
export const solvesOf = (bands: Bands): { solved: number; alone: number } =>
  Object.values(bands).reduce((sum, band) => ({ solved: sum.solved + (band?.solves ?? 0), alone: sum.alone + (band?.unassisted ?? 0) }), { solved: 0, alone: 0 });

/** a copy says this daily or door was solved elsewhere: its time is neither offered nor sent from here */
export const isStopped = (no: number): boolean => useHistory.getState().stops.includes(no);
export const useStopped = (no: number | undefined): boolean => useHistory((h) => no !== undefined && h.stops.includes(no));

// ---- a copy the player keeps, and one brought in (src/progress/copy.ts)

/** all that a copy is made of and is put to, but for the record of this device, which none touches */
interface Whole {
  history: History;
  rating: Pick<RatingHistory, 'lines' | 'notes' | 'title' | 'fresh'>;
  helped: Record<string, Helped>;
}

function whole(): Whole {
  const { lines, notes, title, fresh } = useRatingHistory.getState();
  return { history: useHistory.getState(), rating: { lines, notes, title, fresh }, helped: helpHere() };
}

/** the same, under a name that is right for today */
const asOfToday = (now: Whole): Whole => ({ ...now, history: withName(now.history, countsOf(useStats.getState()), localDateKey()) });

/** a store's save as the store itself would write it, with something changed */
function saveOf<S, K>({ getState, persist }: { getState: () => S; persist: { getOptions: () => { version?: number; partialize?: (state: S) => K } } }, change: Partial<S>): string {
  const { version, partialize } = persist.getOptions();
  return JSON.stringify({ state: partialize!({ ...getState(), ...change }), version });
}

/**
 * All of it, or none (savesTogether.ts): first in the browser, and only then
 * in this page. The marks that tell of an erase in an older build stand
 * before it, so that it is seen from the moment a copy is in. `was`: a copy
 * comes in, over this, and only where it can be taken out again.
 */
function write(next: Whole, was?: Whole): Written {
  const { marked } = markSaves();
  const historyOf = ({ history }: Whole): History => ({ ...history, counted: true, marked: marked || history.marked });
  const textsOf = (all: Whole): Texts => ({
    [HISTORY_KEY]: saveOf(useHistory, historyOf(all)),
    [RATING_KEY]: saveOf(useRatingHistory, all.rating),
    [DAILY_KEY]: saveOf(useDailyStats, { helped: all.helped }),
    [DAILY_HELP_KEY]: JSON.stringify(all.helped)
  });
  // (what comes in without its parts has them written to it before long: workOut)
  const written = writeTogether(textsOf(next), was && { texts: textsOf(was), grows: roomToWorkOut(next.rating.lines) });
  if (written !== 'in') return written;
  const [history, { helped }] = [historyOf(next), next];
  for (const show of [() => useHistory.setState(history), () => useRatingHistory.setState(next.rating), () => useDailyStats.setState({ helped })]) {
    try {
      show();
    } catch {
      /* (the store has it, and writes the very text that is there already) */
    }
  }
  return 'in';
}

/**
 * A copy that was only half in, or half out, when the page that wrote it
 * died: all is as it was before. Asked as a page takes the play, before it
 * reads again what has changed in the saves (main.tsx), as it may have read
 * the half itself when it loaded. True when something was put back.
 *
 * The help on dailies has a note of its own beside the dailies' save
 * (dailyStats.ts), which is none of the saves looked at then. So it is asked
 * for here: this page or another may have put it back, or taken a copy out.
 */
export function mend(): boolean {
  const mended = undoHalfWritten();
  if (helpChanged()) void useDailyStats.persist.rehydrate();
  return mended;
}

/** the file's text */
function textOf({ history, rating, helped }: Whole): string {
  const own = useStats.getState();
  const { played } = useDailyStats.getState();
  const progress = progressOf(own, played, history);
  return copyText(
    {
      engine: VERSION,
      title: highestOf(rating),
      lines: rating.lines,
      notes: rating.notes,
      counts: allNames(history, countsOf(own)),
      bests: joinBests(bestsOf(own.bands), history.bests),
      s: progress.logoRecords,
      days: [...progress.dailyDays].sort(),
      doors: progress.doors,
      // (solved with help first, it keeps that help as one not solved yet does)
      helpedDays: [...new Set([...Object.keys(helped), ...Object.keys(played).filter((no) => played[no].assisted)].map(Number))]
    },
    localDateKey()
  );
}

/** the file, or null where the browser has no room even for the names in it: they would be others the next time */
export function historyCopy(): string | null {
  countHere();
  return useHistory.getState().name ? textOf(whole()) : null;
}

/** solved on this device itself. (`played` keeps the newest alone, the other lists all) */
function solvedHere(no: number, { doors, stops }: History): boolean {
  if (useDailyStats.getState().played[no]) return true;
  const door = adventOfNo(no);
  return door ? doors.includes(doorKey(door)) && !stops.includes(no) : useStats.getState().dailyDays.includes(dailyDate(no));
}

/** what there would be with a copy put to it */
function joined({ history, rating, helped }: Whole, copy: Copy): Whole {
  const total = countsOf(useStats.getState());
  let h = history;
  // a phone copied whole counts under the name this one counts under, and has more: that name ends here
  if (copy.counts[h.name] && !holds(beyond(total, h.start), copy.counts[h.name])) h = withName(h, total, localDateKey(), true);
  const others = { ...h.others };
  for (const [name, counts] of Object.entries(copy.counts)) {
    const mine = h.own[name];
    // (nothing new under a name this device counted under itself)
    if (name === h.name || (mine && holds(mine, counts))) continue;
    others[name] = others[name] ? larger(others[name], counts) : counts;
  }
  const elsewhere = (no: number | null): no is number => no !== null && !solvedHere(no, h);
  const stops = [...copy.days.map(dailyNumber), ...copy.doors.map(doorNo)].filter(elsewhere);
  // a daily helped elsewhere and not solved here is a helped one here too
  const help = copy.helpedDays.filter(elsewhere).filter((no) => !helped[no]);
  return {
    history: {
      ...h,
      others,
      bests: joinBests(h.bests, copy.bests),
      s: joinS(h.s, copy.s),
      days: joinDays(h.days, copy.days).sort(),
      doors: joinDays(h.doors, copy.doors),
      stops: [...new Set([...h.stops, ...stops])]
    },
    // A copy can cross the tenth solve or earn a title. Neither happened
    // on the win screen still open behind You. Undo restores the original.
    rating: { ...joinRating(rating, copy), fresh: rating.fresh && { ...rating.fresh, imported: true } },
    helped: newest({ ...Object.fromEntries(help.map((no) => [no, 'used'])), ...helped })
  };
}

/** one kind of result, as the question before a copy comes in tells it */
export interface Gain {
  here: number;
  added: number;
}

export interface FoundCopy {
  copy: Copy;
  solved: Gain & { inCopy: number };
  daily: Gain;
  doors: Gain;
  s: Gain;
  /** the puzzles that count for the player's own rating, */
  rated: Gain;
  /** and the number as it is and would be; null: none, or not worked out yet. Undefined where no rating is shown */
  number?: { here: number | null; then: number | null; waiting: boolean };
  /** unfinished puzzles, in it or here, whose help the app will not remember beside the rest */
  leftOut: number;
  /** this browser keeps nothing for this site, so nothing can come in */
  closed: boolean;
  /** something in it is not here: a result, a technique, a better time, help with a puzzle not finished yet, a title */
  news: boolean;
  /** both have results, and none of the copy's has been here before: it may be somebody else's */
  strange: boolean;
  /** both have results from before counts had names, which nothing tells apart if the one device was copied from the other */
  unsure: boolean;
}

/** what a file would bring in here, or why it is not taken */
export function openCopy(text: string): FoundCopy | CopyFault {
  const copy = readCopy(text, localDateKey());
  return typeof copy === 'string' ? copy : previewOf(copy);
}

function previewOf(copy: Copy): FoundCopy {
  const own = useStats.getState();
  const { played } = useDailyStats.getState();
  const here = asOfToday(whole());
  const after = joined(here, copy);
  const [now, then] = [here, after].map(({ history }) => progressOf(own, played, history));
  const gain = (of: (p: Progress) => number): Gain => ({ here: of(now), added: of(then) - of(now) });
  const { lines } = here.rating;
  const [was, will] = [here, after].map(({ rating }) => ratingFrom(rating.lines, rating.title));
  const names = allNames(here.history, countsOf(own));
  const theirs = Object.keys(copy.counts);
  const ids = new Set(lines.map(({ id }) => id));
  const known = theirs.some((name) => names[name]) || copy.lines.some(({ id }) => ids.has(id));
  const some = (counts: Named, list: readonly unknown[]) => Object.keys(counts).length + list.length > 0;
  return {
    copy,
    solved: { ...gain(({ bands }) => solvesOf(bands).solved), inCopy: solvesOf(bandsWith({}, plus(Object.values(copy.counts)), {})).solved },
    daily: gain(({ dailyDays }) => dailyDays.length),
    doors: gain(({ doors }) => doors.length),
    s: gain(({ logoRecords }) => Object.keys(logoRecords).length),
    rated: { here: lines.length, added: after.rating.lines.length - lines.length },
    ...(showsYourRating(useSettings.getState()) ? { number: { here: was.number, then: will.number, waiting: will.waiting > 0 } } : {}),
    leftOut: leftOut(copy, here.rating, after.rating),
    closed: !keepsSaves(),
    // (a copy made here now, and one made with this file in, would not be the same)
    news: !sameCopy(textOf(here), textOf(after)),
    strange: !known && some(names, lines) && some(copy.counts, copy.lines),
    unsure: Object.keys(names).some(isBase) && theirs.some((name) => isBase(name) && !names[name])
  };
}

/** While a file waits for confirmation, returning from another tab can
 * bring in new saves. Refresh the preview after rehydration, reusing the
 * already validated file. A routine clock save leaves this alone. */
export function useCopyPreview(original: FoundCopy, asking: boolean): FoundCopy {
  const [revision, refresh] = useState(0);
  useLayoutEffect(() => {
    if (!asking) return;
    // Zustand omits the persistence API when the browser blocks site
    // storage. Leave the copy readable and let Found explain the refusal.
    const stops = [useHistory, useRatingHistory, useStats, useDailyStats, useSettings].map(store =>
      store.persist?.onFinishHydration(() => refresh(n => n + 1)));
    return () => stops.forEach(stop => stop?.());
  }, [asking]);
  return useMemo(() => asking && revision ? previewOf(original.copy) : original, [original, asking, revision]);
}

/** what stood here before the last copy came in, and what there was once it was in: it can be taken out again until You closes */
const useLastIn = create<{ last: { before: Whole; after: unknown[] } | null }>(() => ({ last: null }));
/** changed by a solve, by Start over, and by another page of the app: after any of them a copy taken out would take that with it */
const marks = () => {
  // A second tab can import just help on an unfinished puzzle. An
  // engine answer can fill in a line and a daily summary can refresh
  // in the meantime, so compare IDs and the small daily help map.
  const { lines, notes } = useRatingHistory.getState();
  return [useStats.getState().bands, useHistory.getState().others, lines.map(({ id }) => id).join(), notes, JSON.stringify(useDailyStats.getState().helped)];
};
const stillOut = (): Whole | null => {
  const { last } = useLastIn.getState();
  const now = marks();
  return last && last.after.every((one, i) => one === now[i]) ? last.before : null;
};
/** the last copy brought in can still be taken out again */
export function useCanTakeOut(): boolean {
  useStats((s) => s.bands);
  useHistory((s) => s.others);
  useRatingHistory((s) => s.lines);
  useRatingHistory((s) => s.notes);
  useDailyStats((s) => s.helped);
  useLastIn();
  return stillOut() !== null;
}

/**
 * Takes a copy in: beside what is here, never in its place. The same copy
 * twice changes nothing, and the order copies come in does not matter, but
 * for a title that only some of them together reach: it is kept. It touches
 * no board and no setting, sends nothing and asks for nothing. Anything but
 * 'in' says why the browser would not keep it; nothing has changed then.
 */
export function bringIn(copy: Copy): Written {
  const was = whole();
  const written = write(joined(asOfToday(was), copy), was);
  if (written !== 'in') return written;
  useLastIn.setState({ last: { before: was, after: marks() } });
  workOut();
  return 'in';
}

/** the last copy brought in, out again: all as it was, here and in the browser. False when it stays: there is none, something else has changed since, or the browser would not write it */
export function takeOut(): boolean {
  const before = stillOut();
  if (!before || write(before) !== 'in') return false;
  keepCopy();
  workOut();
  return true;
}
/** the copy stays */
export const keepCopy = (): void => useLastIn.setState({ last: null });
