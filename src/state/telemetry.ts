// Counting plays (docs/online-goals.md, phase 3): what the app sends to
// POST /api/t (worker/telemetry.ts) so the owner can tell whether anyone
// plays, without identifying anyone.
//
// By default, while online: a `started` line at a game's first move, or
// when a shared position or a pasted grid opens with entries on it (a
// game opened and never touched is not counted; gameStore.ts) and a
// `completed` line when it is solved, each with the band, the time in
// 15-second buckets, whether it ran as the app installed from the browser
// (display-mode: standalone matched), the app's version, where it ran
// (the installed app, sudokUI's app from Google Play, or a tab:
// dailyStats.ts, playedFrom), what kind of game
// it was (the daily, a new puzzle, practice, or one opened from a shared
// link, or a door of the advent calendar; gameStore.ts, kindOf) and the
// app's language, and for a door of the calendar its number, 1 to 24.
// A solve's line also says whether any help was used in the game: yes or
// no, never which help or how much (gameStore.ts, assisted).
// A start's line also says which rating the player has chosen to see,
// HoDoKu's, sudokUI's or none ("Hide difficulty while playing"), and
// whether the personal rating is on, as Settings stands at that moment:
// the choice alone, never a rating, a title or a number, and never on a
// solve's line. A new puzzle's start and solve say how it was chosen, one
// word of a closed list (CHOSEN_HOW; gameStore.ts, GameInfo's `chosen`),
// or nothing when the page does not know: the word is in its memory only,
// never in the saved game, as nothing is stored on a device for these
// counts, so a reload takes it. (Both the owner's decision of 28 December
// 2026, from 2.2.3 on.) Offline nothing is sent and nothing is kept.
//
// With the Settings switch "Help count plays, including offline ones" on
// (countPlays in settings.ts), the same lines are kept here while offline,
// marked `offline`, and sent on the next open, when the app is hidden and
// when the connection returns; and the day the switch went on is kept so
// a line can say whether this device had played on an earlier day
// (`returning`). Both go the moment the switch goes off. That is the whole
// of what the opt-in stores: a queue and a date, no identifier, and the
// privacy page (src/content/privacy.ts) says so.
//
// The other switch, "Leave this device out of the counts" (dontCount),
// sends no line at all from this device, live or kept; it also takes the
// opt-in's queue and date with it. It is how the owner keeps their own and
// their testers' plays out of the numbers, and anyone may use it. (A
// landing is counted by the Worker from the page request itself, before
// any of this runs, when the request reaches it, so it cannot reach that.)
//
// A link shared from the app (src/ui/Dialogs.tsx: the Share dialog's two
// links, the win screen's challenge and daily line), a picture of the
// board (the Share dialog's image, also opened from a hint), or a picture
// of the rating gauge (the Import dialog's, for a video's thumbnail),
// sends a `shared` line once the share sheet took it, it was copied or the
// picture was saved: what was shared, which way, and the puzzle's band, with the
// version and where the app ran; from a door of the advent calendar, which
// door (a door's line is a kind of its own). Never the link, the text, the
// picture or where it went. It goes live or not at all,
// and nothing is kept on the device for it: offline it is dropped, with
// or without the opt-in, so it carries none of the opt-in's flags; a
// device left out sends none. (The Worker writes it like the play lines,
// with the country, and keeps the count three months.)
//
// The Import dialog's rating of a pasted puzzle (src/ui/importRating.ts),
// once it shows a figure, which it does only after the player presses
// Reveal rating, sends a `rated` line: that a rating was checked,
// the level shown, with the version and where the app ran, and nothing
// else: not the puzzle, not the score, not where it came from. Each puzzle
// counts once while the page is open (importRating.ts, countRatingCheck,
// which keeps the puzzles counted in memory only); a puzzle Load refuses
// shows no rating and counts nothing. Like a share line it goes live or
// not at all, is never kept, carries none of the opt-in's flags, and none
// goes from a device left out. It is no start and no game: nothing that
// counts games reads it (worker/admin.ts counts it apart).
//
// Transport: navigator.sendBeacon, which survives a closing tab, with
// fetch keepalive as the other path. Live events wait a second for
// company and go in one batch; a batch never exceeds BATCH_MAX, the most
// points the Worker writes in one invocation.
import { create } from 'zustand';
import type { Level } from '../engine/ratings';
import { showsYourRating, useSettings, type Lang } from './settings';
import { bucketOf, localDateKey } from '../content/dailies';
import { playedFrom, type PlayedFrom } from './dailyStats';
import { play } from './play';

export { TELEMETRY_API, deliver } from './beacon';
import { deliver } from './beacon';
/** the most events one request carries: what the Worker turns into points at most */
export const BATCH_MAX = 25;
/** where the opt-in's queue and date live, only while the switch is on */
export const STORAGE_KEY = 'sudokui-telemetry-v1';
/** how long a live event waits for company before it goes, in ms */
export const BATCH_DELAY = 1000;

/** what a share was: the Share dialog's puzzle or position link or picture of the board, the win screen's challenge or daily line, a door of the advent calendar's line, from its win screen or the Share dialog, or the Import dialog's picture of the rating gauge (worker/telemetry.ts, SHARE_KINDS) */
export type ShareKind = 'puzzle' | 'position' | 'challenge' | 'daily' | 'image' | 'door' | 'gauge';
/** the share sheet took it, it was copied, or the picture was saved as a file (SHARE_VIAS) */
export type ShareVia = 'sheet' | 'copy' | 'save';
/** what kind of game a start or a solve is about (worker/telemetry.ts, PLAY_KINDS; gameStore.ts, kindOf) */
export type PlayKind = 'daily' | 'new' | 'practice' | 'shared' | 'advent';

/** the rating the player has chosen to see, on a start's line (RATINGS_SHOWN) */
export type RatingShown = 'hodoku' | 'sudokui' | 'hidden';
/**
 * How a new game's puzzle was chosen (the same list as worker/telemetry.ts,
 * CHOSEN_HOW): one of the five levels in the New puzzle dialog; Beginner;
 * Nightmare; an S puzzle; a rating aimed at on the dial, never which;
 * Challenge me; Surprise me; the player's own, typed, pasted or scanned; or
 * any other way
 */
export const CHOSEN_HOW = ['level', 'beginner', 'nightmare', 'logo', 'aim', 'challenge', 'surprise', 'own', 'other'] as const;
export type ChosenHow = (typeof CHOSEN_HOW)[number];

/** one line, as the Worker checks it (worker/telemetry.ts, checkEvent) */
export interface PlayEvent {
  event: 'started' | 'completed' | 'shared' | 'rated';
  /** for a share, the band of the puzzle shared; for a rating checked, the level shown */
  band: Level;
  /** the time in 15-second buckets, capped like the daily's; 0 for a start and a share */
  bucket: number;
  /** the app installed from the browser: display-mode: standalone matched, outside the app from Google Play, whose lines say play and false here whatever its window matches */
  standalone: boolean;
  version: string;
  /** the app from Google Play, the app installed from the browser, or a tab (worker/telemetry.ts, SOURCES); `page` on a rating checked on the rating page, not in the app (src/ratePage/ratePage.ts, RATED_SOURCES) */
  source: PlayedFrom | 'page';
  /** kept while offline and sent later: opt-in only */
  offline?: boolean;
  /** the switch is on */
  optin?: boolean;
  /** this device had played on an earlier day: opt-in only */
  returning?: boolean;
  /** a share's kind and way: on a share only */
  what?: ShareKind;
  via?: ShareVia;
  /** a start's or a solve's kind of game and the app's language, both on every one the app makes now (PLAY_KINDS, PLAY_LANGS); a line kept by an older version has neither */
  kind?: PlayKind;
  lang?: Lang;
  /** a door of the advent calendar's start or solve, or a share of a door game (its line always; a link or a picture of it too): its door, 1 to 24; on no other line (worker/telemetry.ts, checkEvent) */
  door?: number;
  /** a solve's line only: whether any help was used in the game, yes or no; a line kept by an older version does not say */
  assisted?: boolean;
  /** a start's line only, both on every one the app makes now: the rating chosen to be seen, and whether the personal rating is on; a line kept by an older version has neither */
  shown?: RatingShown;
  personal?: boolean;
  /** a new game's start or solve only: how its puzzle was chosen, when the game says */
  chosen?: ChosenHow;
}

/** what the opt-in keeps on the device */
interface Kept {
  queue: PlayEvent[];
  /** the local day the counting began */
  firstSeen: string | null;
}

interface TelemetryState extends Kept {
  /** live events waiting for the next send, a second at most */
  pending: PlayEvent[];
  /** a game of a kind began or was solved (a door of the advent calendar with its door; a solve with whether help was used; a new game with how its puzzle was chosen): sent now while online, kept with the opt-in while offline, dropped otherwise */
  track(event: 'started' | 'completed', band: Level, seconds: number, kind: PlayKind, door?: number, assisted?: boolean, chosen?: ChosenHow): void;
  /** a link or a picture went to someone, through the share sheet, a copy or a saved file (from a door game, with its door): sent now while online, else dropped; never kept on the device */
  shared(what: ShareKind, via: ShareVia, band: Level, door?: number): void;
  /** a pasted puzzle's rating was shown in the Import dialog, at this level: sent now while online, else dropped; never kept on the device. Whether it went */
  rated(band: Level): boolean;
  /** sends what waits: the live batch at once, then the kept queue while online and opted in */
  flush(): Promise<void>;
  /** drops the queue and the date, here and from the device */
  forget(): void;
}

const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0';

const nothing = (): Kept => ({ queue: [], firstSeen: null });

/** what the device kept, if anything readable */
function kept(): Kept {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return nothing();
    const v = JSON.parse(raw) as Partial<Kept>;
    return { queue: Array.isArray(v.queue) ? v.queue : [], firstSeen: typeof v.firstSeen === 'string' ? v.firstSeen : null };
  } catch {
    return nothing();
  }
}

/**
 * The queue and the date as the device keeps them now, which the page that
 * played before this one may have added to since this page read them (one
 * page plays at a time: src/state/play.ts); this page's own when the
 * storage cannot be read or holds none
 */
function keptNow(mine: Kept): Kept {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return mine;
    const v = JSON.parse(raw) as Partial<Kept>;
    const days = [v.firstSeen, mine.firstSeen].filter((d): d is string => typeof d === 'string').sort();
    // (the counting began on the earlier of the two days known)
    return { queue: Array.isArray(v.queue) ? v.queue : mine.queue, firstSeen: days[0] ?? null };
  } catch {
    return mine;
  }
}

function keep(state: Kept): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // no storage: the queue lives for this session only
  }
}

function drop(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // nothing to remove
  }
}

const optedIn = () => useSettings.getState().countPlays && !useSettings.getState().dontCount;
const leftOut = () => useSettings.getState().dontCount;
const online = () => typeof navigator === 'undefined' || navigator.onLine !== false;

let timer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;

/** what a start says of the ratings: which one the player has chosen to see, and whether the personal one is on; the settings alone, no rating */
function ratingsSeen(): Pick<PlayEvent, 'shown' | 'personal'> {
  const s = useSettings.getState();
  return { shown: s.hideRating ? 'hidden' : s.ratingShown, personal: showsYourRating(s) };
}

/** puts a line in the live batch, which goes within BATCH_DELAY */
function sendLive(e: PlayEvent): void {
  useTelemetry.setState((s) => ({ pending: [...s.pending, e] }));
  if (!timer) {
    timer = setTimeout(() => {
      timer = null;
      void useTelemetry.getState().flush();
    }, BATCH_DELAY);
  }
}

export const useTelemetry = create<TelemetryState>()((set, get) => ({
  // the queue and the date exist only while the switch is on
  ...(optedIn() ? kept() : nothing()),
  pending: [],

  track: (event, band, seconds, kind, door, assisted, chosen) => {
    // a device left out of the counts sends nothing and keeps nothing; a
    // view sends nothing of its own (the page that plays counts the game)
    if (leftOut() || !play.acts()) return;
    const source = playedFrom();
    const e: PlayEvent = { event, band, bucket: bucketOf(seconds), standalone: source === 'pwa', version: APP_VERSION, source, kind, lang: useSettings.getState().lang };
    // the door, on a door's line only, and nothing else about it
    if (kind === 'advent' && door) e.door = door;
    // whether help was used, on a solve's line only: yes or no
    if (event === 'completed' && assisted !== undefined) e.assisted = assisted;
    // which rating is chosen, on a start's line only: a solve's has a time
    if (event === 'started') Object.assign(e, ratingsSeen());
    // how the puzzle was chosen, on a new game's line only, when it is known.
    // One the list does not have is left out, as the Worker refuses it, and
    // the whole request with it
    if (kind === 'new' && chosen && CHOSEN_HOW.includes(chosen)) e.chosen = chosen;
    const optin = optedIn();
    if (optin) {
      set(keptNow(get()));
      const today = localDateKey();
      const first = get().firstSeen ?? today;
      if (!get().firstSeen) {
        set({ firstSeen: first });
        keep({ queue: get().queue, firstSeen: first });
      }
      e.optin = true;
      e.returning = first < today;
    }
    if (online()) {
      sendLive(e);
      return;
    }
    // offline without the switch: dropped, nothing kept
    if (!optin) return;
    e.offline = true;
    const queue = [...get().queue, e];
    set({ queue });
    keep({ queue, firstSeen: get().firstSeen });
  },

  shared: (what, via, band, door) => {
    // live or not at all, and never from a device left out, nor from a view
    if (leftOut() || !online() || !play.acts()) return;
    // a door's line always says its door; a link or a picture of a door
    // game says it when given; the win screen's challenge and the daily's
    // line never do (worker/telemetry.ts, DOOR_SHARES)
    const withDoor = door !== undefined && (what === 'door' || what === 'puzzle' || what === 'position' || what === 'image');
    if (what === 'door' && !withDoor) return;
    const source = playedFrom();
    sendLive({ event: 'shared', band, bucket: 0, standalone: source === 'pwa', version: APP_VERSION, source, what, via, ...(withDoor ? { door } : {}) });
  },

  rated: (band) => {
    // live or not at all, and never from a device left out, nor from a view;
    // the level and where the app ran, nothing of the puzzle
    if (leftOut() || !online() || !play.acts()) return false;
    const source = playedFrom();
    sendLive({ event: 'rated', band, bucket: 0, standalone: source === 'pwa', version: APP_VERSION, source });
    return true;
  },

  flush: async () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    const live = get().pending;
    if (live.length) {
      // a live line is never kept: sent once, whatever comes of it
      set({ pending: [] });
      for (let i = 0; i < live.length; i += BATCH_MAX) void deliver(live.slice(i, i + BATCH_MAX));
    }
    if (flushing || !optedIn() || !online() || !play.acts()) return;
    // what the device keeps now: another page may have added to it since
    // this one read it
    set(keptNow(get()));
    if (!get().queue.length) return;
    flushing = true;
    try {
      while (get().queue.length) {
        const chunk = get().queue.slice(0, BATCH_MAX);
        if (!(await deliver(chunk))) break;
        // the switch went off while the batch travelled: what it kept is
        // gone already, and must not be written back
        if (!optedIn() || !get().queue.length) break;
        const queue = keptNow(get()).queue.slice(chunk.length);
        set({ queue });
        keep({ queue, firstSeen: get().firstSeen });
      }
    } finally {
      flushing = false;
    }
  },

  forget: () => {
    set({ queue: [], firstSeen: null });
    drop();
  }
}));

// the switch going off takes the queue and the date with it, whichever
// way it was turned; so does leaving the device out, which also drops
// whatever live line was still waiting to go. The switch going on picks up
// what the device kept: nothing when it is turned on here, but when it was
// turned on in another window (settings.ts follows that one), the queue
// and the date that window kept, which this window must add to, not write
// over
useSettings.subscribe((s, prev) => {
  if (!(prev.countPlays && !prev.dontCount) && s.countPlays && !s.dontCount) useTelemetry.setState(kept());
  if (prev.countPlays && !s.countPlays) useTelemetry.getState().forget();
  if (!prev.dontCount && s.dontCount) {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    useTelemetry.setState({ pending: [] });
    useTelemetry.getState().forget();
  }
});
