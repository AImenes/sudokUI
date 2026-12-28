// The daily's global statistics on this device (docs/online-goals.md,
// phase 2): what the server tells about a day (how many solved it
// unassisted, and from ten of them a coarse median; never the times
// themselves), fetched when the win screen opens; and the
// player's own result, sent only when the player asks, with a random
// token kept here so a second send is a no-op. A result that cannot be
// sent (offline, the server down or over its cap) waits and goes on the
// next open. Nothing here identifies the player: the token is a value for
// one day's result and nothing else, and the server stores no more than
// the result (worker/daily.ts). With the player's one tap of consent (the
// Settings switch, offered on the win screen once a time has gone in),
// each later unassisted daily solve sends the same result by itself
// (gameStore.ts, recordWin). The day's own solve is kept here too, on the
// device only, so its share line can be built again after the win screen
// has closed. And so is the help used on a day before it was solved: a
// daily keeps its help on this device (noteHelp), whatever starts it
// again, and nothing of it is ever sent. A door of the advent calendar
// (src/content/advent.ts) is kept the same way under its own number
// (adventNo), its time sent only when the player taps Send, and its solve
// kept so the calendar can mark the doors solved on this device.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { play } from './play';
import { isNumber, isObject, isText, record } from './savedParts';
import type { PublicStats } from '../content/dailies';
import type { Level } from '../engine/ratings';
import { useSettings } from './settings';
import { ADVENT_BASE, adventOfNo } from '../content/advent';
import { doorCounts, doorDate } from '../content/season';
import { localDateKey, dailyDate, dayToCome, asPublicStats } from '../content/dailies';
import { withoutPlayMarker, withPlayMarker } from '../content/googlePlay';

/** one player's result for a daily, as the server takes it */
export interface DailyResult {
  no: number;
  /** the finished grid, 81 digits */
  grid: string;
  seconds: number;
  hints: number;
  unassisted: boolean;
  /** queued by the switch, not by a tap: kept on the device only, never sent, and dropped once the switch is off */
  auto?: boolean;
}

export type SubmitOutcome = 'accepted' | 'repeat' | 'offline' | 'refused' | 'unavailable';

/** a daily this device solved, as the win screen showed it: what its share line is built from, then and later */
export interface PlayedDaily {
  /** the day, 2026-10-08 */
  date: string;
  level: Level;
  score: number;
  /** the solve time, whole seconds */
  seconds: number;
  /** something from the Assist box was used */
  assisted: boolean;
  /** the solution was handed over during play (src/state/timing.ts): a
   *  finish whose time is shared with nobody. Absent: timed */
  untimed?: boolean;
}

/** how many days of solves the device keeps for their share line, and of the help used on them */
const PLAYED_KEPT = 31;
/** and how many doors of the advent calendar: two calendars' */
const DOORS_KEPT = 48;

/**
 * The PLAYED_KEPT dailies with the highest numbers, whatever order they
 * were played in: never more than that many days; and the DOORS_KEPT doors
 * with the highest (a door's number is above every daily's, so the doors
 * are kept apart and never push a day out). A day still open for times is
 * among them always, as only the days after it are higher.
 */
export function newest<T>(record: Record<string, T>): Record<string, T> {
  const all = Object.entries(record).sort((a, b) => Number(b[0]) - Number(a[0]));
  const doors = all.filter(([k]) => Number(k) > ADVENT_BASE).slice(0, DOORS_KEPT);
  const days = all.filter(([k]) => Number(k) <= ADVENT_BASE).slice(0, PLAYED_KEPT);
  return Object.fromEntries([...doors, ...days]);
}

/** a daily keeps its help, and the player has been told so (`told`) or not yet (`used`) */
export type Helped = 'used' | 'told';

const isHelped = (one: unknown, no: string): boolean => /^\d+$/.test(no) && (one === 'used' || one === 'told');

// An older tab rewrites the daily save without `helped`. Taking the play
// back can reload this page, losing even its in-memory copy. Keep just
// the same bounded notes separately, cleared with the rest of play history.
export const DAILY_HELP_KEY = 'sudokui-daily-help-v1';
export const DAILY_KEY = 'sudokui-daily-v1';
const HISTORY_KEY = 'sudokui-history-v1';

function savedHelp(): Record<string, Helped> {
  try {
    const raw = localStorage.getItem(DAILY_HELP_KEY);
    if (!raw) return {};
    // A history erase in an old build removed the daily save alone.
    if (!localStorage.getItem(DAILY_KEY)) {
      if (play.mayWrite()) localStorage.removeItem(DAILY_HELP_KEY);
      return {};
    }
    const notes = JSON.parse(raw);
    return record<Helped>(notes, isHelped);
  } catch {
    return {};
  }
}

/**
 * A second page may still play independently in a browser without Web Locks.
 * A first solve this page made without help stands, as it does in noteHelp:
 * help another page used after it takes nothing from it.
 */
export const helpedOnDevice = (no: number): boolean => {
  const first = useDailyStats.getState().played[no];
  return (!first || first.assisted) && !!savedHelp()[no];
};

/**
 * A copy the player brought in says that this day was solved before, on
 * another device (history.ts, stops): no time of it goes in from here. Asked
 * of the save itself, which any page of this browser may have written; a copy
 * is only ever in once it is there.
 */
function stoppedOnDevice(no: number): boolean {
  try {
    const stops = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? 'null')?.state?.stops;
    return Array.isArray(stops) && stops.includes(no);
  } catch {
    return false;
  }
}

/** the help on dailies as this device has it, also what a second page wrote */
export const helpHere = (): Record<string, Helped> => newest({ ...useDailyStats.getState().helped, ...savedHelp() });

interface DailyStatsState {
  /** the random value that stands for this device in a day's results, by number */
  tokens: Record<string, string>;
  /** the seconds this device has submitted, by number: the win screen and the share line say the day's count from then on */
  submitted: Record<string, number>;
  /** results that could not be sent, or whose answer has not come yet, by number, sent on the next open */
  pending: Record<string, DailyResult>;
  /** the latest statistics seen, by number; a fetch never replaces a fuller answer with an emptier one */
  stats: Record<string, PublicStats>;
  /** the dailies solved on this device, by number: the first solve of each, which always stands (gameStore.ts, recordDaily); never sent */
  played: Record<string, PlayedDaily>;
  /** the dailies helped before they were solved on this device, by number (noteHelp); never sent */
  helped: Record<string, Helped>;
  /** the numbers whose result is on its way right now; not kept */
  inFlight: Record<string, boolean>;
  /** keeps a daily's solve for its share line */
  recordPlayed(no: number, played: PlayedDaily): void;
  /**
   * Help was used on a daily that is not solved yet (gameStore.ts,
   * keepHelp): it keeps that help from now on, on this device, whatever
   * starts it again (keepsHelp). `told`: the player has been told, by the
   * win screen or the Restart dialog. One whose first solve was made
   * without help is past this: that solve stands, and help on a replay
   * takes nothing from it.
   */
  noteHelp(no: number, told?: boolean): void;
  /** whether the player is still to be told that this daily keeps its help, and marks it told: true once at most */
  tellHelp(no: number): boolean;
  /** the day's statistics, fresh from the server; null when they cannot be had right now */
  fetchStats(no: number): Promise<PublicStats | null>;
  /** sends the player's result; what came of it */
  submit(result: DailyResult): Promise<SubmitOutcome>;
  /** sends the results that were waiting, if any */
  flushPending(): Promise<void>;
}

/** a token for a day: random, kept, never derived from anything about the player */
function makeToken(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  const bytes = new Uint8Array(16);
  c?.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** the routes (worker/daily.ts): the day's summary, and a time sent */
const api = (no: number, route: 'summary' | 'send') => `/api/daily/${no}/${route}`;

/**
 * A server that never answers must not hold the win screen: after ten
 * seconds the request is given up, as one that failed. A time that did
 * arrive is safe to send again, by its token
 */
const ANSWER_MS = 10_000;
async function fetchSoon(url: string, init: RequestInit): Promise<Response> {
  const given = new AbortController();
  const timer = setTimeout(() => given.abort(), ANSWER_MS);
  try {
    const res = await fetch(url, { ...init, signal: given.signal });
    // the answer itself may stop halfway too: it is read whole under the same clock
    const body = await res.text();
    return new Response(res.status === 204 || res.status === 304 ? null : body, { status: res.status, headers: res.headers });
  } finally {
    clearTimeout(timer);
  }
}

/** where a page plays: sudokUI's app from Google Play, the app installed from the browser, or a browser tab */
export type PlayedFrom = 'play' | 'pwa' | 'tab';

/**
 * This page was opened by sudokUI's app from Google Play: its address
 * carried the app's marker (src/content/googlePlay.ts) as the page
 * started (takePlayMarker). Kept here, in memory, while the page is open,
 * and never stored: a page opened another way starts without it, and
 * plays as the installed app or a tab. A reload the app makes itself puts
 * it back in the address first (putPlayMarkerBack); one the player or the
 * browser makes starts without it.
 */
let fromPlay = false;

/**
 * Reads the marker of the app from Google Play as the page starts
 * (src/main.tsx, before anything else reads the address), and takes it out
 * of the address at once, so a link copied, bookmarked or shared from the
 * page never carries it. The path, every other parameter, the hash and
 * the entry's history state stay as they were (src/ui/links.ts and the
 * start-up read them), and nothing else changes: the address is replaced,
 * so no history entry is added, and neither a hash change nor a popstate
 * is heard.
 */
export function takePlayMarker(): void {
  if (typeof window === 'undefined') return;
  const search = withoutPlayMarker(window.location.search);
  if (search === null) return;
  fromPlay = true;
  try {
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${search}${window.location.hash}`);
  } catch {
    /* an origin that allows no address of its own: the marker stays in it, and is still read only once */
  }
}

/**
 * Before a reload the app makes itself (the update bar's Reload, the page
 * that reloads into another page's saves, the error screen's two
 * buttons), a page the app from Google Play opened puts the marker back
 * at the end of its address, so the page that comes up says play as this
 * one did, and takes it out again as it starts (takePlayMarker). The
 * path, every other parameter, the hash and the entry's state stay as
 * they are; a page opened another way leaves its address alone. Nothing
 * is stored: the address is the reload's own.
 */
export function putPlayMarkerBack(): void {
  if (!fromPlay || typeof window === 'undefined') return;
  const search = withPlayMarker(window.location.search);
  if (search === window.location.search) return;
  try {
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${search}${window.location.hash}`);
  } catch {
    /* an origin that allows no address of its own: the page reloads without it */
  }
}

/** where this page plays, which every play line and share line says (src/state/telemetry.ts); the app from Google Play first, whatever its window matches */
export const playedFrom = (): PlayedFrom =>
  fromPlay ? 'play' : typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches ? 'pwa' : 'tab';

/**
 * A daily that keeps its help: used on it before it was solved here
 * (noteHelp), or its first solve was made with help, which is all an
 * earlier version kept of it. Such a daily starts with its help whatever
 * starts it (gameStore.ts, keepHelp), and nothing of it is sent.
 */
export const keepsHelp = (s: Pick<DailyStatsState, 'helped' | 'played'>, no: number): boolean => !!s.helped[no] || !!s.played[no]?.assisted;

/** the server's count only grows: an answer from a cache a minute old never wins over a newer one */
const fuller = (prev: PublicStats | undefined, next: PublicStats) => (prev && prev.count > next.count ? prev : next);

const without = <T>(record: Record<string, T>, key: string): Record<string, T> => {
  const { [key]: _gone, ...rest } = record;
  return rest;
};

/**
 * What the store keeps on the device. The day's numbers are kept under
 * `summaries`, not under `stats` as builds before version 2 kept theirs:
 * such a build, still open in another tab, reads this save when it takes
 * the play (src/state/play.ts) and would take a summary for statistics
 * with a histogram, and its win screen would place a time by a histogram
 * that is not there. Finding no `stats`, it keeps the ones it had.
 */
type Kept = Pick<DailyStatsState, 'tokens' | 'submitted' | 'pending' | 'played' | 'helped'> & { summaries?: DailyStatsState['stats'] };

/**
 * What the device kept, brought up to version 2. Version 1 came when the
 * statistics came to count unassisted solves only, version 2 when the
 * times came to stay on the server: the statistics kept before either
 * (a count with assisted times in it; a histogram and an exact median,
 * which no answer carries any more) go, and the next fetch brings the day
 * back; read while this page has numbers in memory (an older build in
 * another tab wrote the save), it leaves those. The tokens, the times sent
 * and what waits to be sent all stay.
 */
export function migrateKept(persisted: unknown, version: number): Kept {
  const { stats: _old, summaries, ...s } = persisted as Kept & { stats?: unknown };
  return version < 2 || !summaries ? s : { ...s, summaries };
}

/**
 * A save read back: the day's numbers from `summaries`; a save without them
 * leaves the ones in memory. The help is the save's and the note's. The help
 * this page has in memory stays where neither says anything: a build from
 * before it was kept, still open in another tab, writes the save without it,
 * and a daily helped once stays helped.
 */
export function mergeKept(persisted: unknown, current: DailyStatsState): DailyStatsState {
  const { tokens, submitted, pending, played, summaries, helped } = (persisted ?? {}) as Partial<Kept>;
  // (noted as read, so that a change another page makes in it is seen: helpChanged)
  play.storage().getItem(DAILY_HELP_KEY);
  const note = savedHelp();
  // what stands in the browser is the help there is: another page may have taken out a copy that this one had read.
  // This page's own memory of it counts only where neither the save (an older build's) nor the note says anything
  const own = isObject(helped) || Object.keys(note).length ? {} : current.helped;
  return {
    ...current,
    tokens: record(tokens, isText, current.tokens),
    submitted: record(submitted, isNumber, current.submitted),
    pending: record(pending, isObject, current.pending),
    played: record(played, isObject, current.played),
    stats: record(summaries, isObject, current.stats),
    helped: newest({ ...own, ...record<Helped>(helped, isHelped), ...note })
  };
}

/** the note of the help on dailies differs from what this page last read or wrote of it: another page has changed it */
export function helpChanged(): boolean {
  try {
    return localStorage.getItem(DAILY_HELP_KEY) !== (play.last(DAILY_HELP_KEY) ?? null);
  } catch {
    return false;
  }
}

type Change = Partial<DailyStatsState> | ((s: DailyStatsState) => Partial<DailyStatsState>);
/** every change a move or a win makes here: it stands on this page also where the browser has no room for it, and false says so */
function keep(change: Change): boolean {
  try {
    useDailyStats.setState(change);
    return true;
  } catch {
    return false;
  }
}

export const useDailyStats = create<DailyStatsState>()(
  persist(
    (_set, get) => ({
      tokens: {},
      submitted: {},
      pending: {},
      stats: {},
      played: {},
      helped: {},
      inFlight: {},

      recordPlayed: (no, played) => void keep((s) => ({ played: newest({ ...s.played, [no]: played }) })),

      // (asked at every change of a helped game, so it writes only what is
      // new: nothing for a day already noted, nor for one so old that the
      // days kept have no room for it)
      noteHelp: (no, told = false) => {
        const { helped, played } = get();
        const was = helped[no];
        if (was === 'told' || (was && !told)) return;
        if (!was && played[no] && !played[no].assisted) return;
        const saved = savedHelp();
        const kept = newest<Helped>({ ...helped, ...saved, [no]: told || saved[no] === 'told' ? 'told' : 'used' });
        if (!kept[no]) return;
        keep({ helped: kept });
        try {
          play.storage().setItem(DAILY_HELP_KEY, JSON.stringify(kept));
        } catch {
          // Storage full or blocked: the normal save and memory still apply.
        }
      },

      tellHelp: (no) => {
        if (!keepsHelp(get(), no) || get().helped[no] === 'told') return false;
        get().noteHelp(no, true);
        return true;
      },

      fetchStats: async (no) => {
        try {
          const res = await fetchSoon(api(no, 'summary'), { headers: { accept: 'application/json' } });
          if (!res.ok) return null;
          const stats = asPublicStats(await res.json(), no);
          if (!stats) return null;
          keep((s) => ({ stats: { ...s.stats, [no]: fuller(s.stats[no], stats) } }));
          return get().stats[no];
        } catch {
          return null;
        }
      },

      submit: async (result) => {
        const key = String(result.no);
        // a daily that keeps its help sends nothing, whatever asks, and
        // neither does one that came solved with a copy: the button and
        // the switch never do (gameStore.ts, recordDaily), and a time that
        // waited (an older build let a restart clear the help, or knew
        // nothing of the copy) goes from the queue unsent
        if (keepsHelp(get(), result.no) || helpedOnDevice(result.no) || stoppedOnDevice(result.no)) {
          if (get().pending[key]) keep((s) => ({ pending: without(s.pending, key) }));
          return 'refused';
        }
        // A browser with no room to note that it goes would have it go in
        // again, under another token, when the day is solved once more, and
        // could not keep it to send later. So nothing goes, and nothing
        // waits but what waited already
        const waited = get().pending[key];
        const notSent = (): SubmitOutcome => {
          keep((s) => ({ pending: waited ? { ...s.pending, [key]: waited } : without(s.pending, key), inFlight: without(s.inFlight, key) }));
          return waited ? 'unavailable' : 'refused';
        };
        const token = get().tokens[key] ?? makeToken();
        if (!keep((s) => ({ tokens: { ...s.tokens, [key]: token } }))) return notSent();
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          return keep((s) => ({ pending: { ...s.pending, [key]: result } })) ? 'offline' : notSent();
        }
        // on its way: the win screen says so, whether a tap or the switch
        // sent it. It waits as sent later until a definite answer, so if
        // this page cannot write what came of it (another tab took the play
        // meanwhile, src/state/play.ts, or the page closed), the page that
        // plays next sends it again with the same token, and the record
        // that it went comes back without asking the player
        if (!keep((s) => ({ inFlight: { ...s.inFlight, [key]: true }, pending: { ...s.pending, [key]: result } }))) return notSent();
        try {
          let res: Response;
          try {
            res = await fetchSoon(api(result.no, 'send'), {
              method: 'POST',
              headers: { 'content-type': 'application/json', accept: 'application/json' },
              // the fields by name: a result an older build kept also carries
              // where the app ran, which is no longer sent
              body: JSON.stringify({ no: result.no, grid: result.grid, seconds: result.seconds, hints: result.hints, unassisted: result.unassisted, token })
            });
          } catch {
            keep((s) => ({ pending: { ...s.pending, [key]: result } }));
            return 'unavailable';
          }
          if (res.status === 400) {
            // the server will never take it: nothing to retry
            keep((s) => ({ pending: without(s.pending, key) }));
            return 'refused';
          }
          if (!res.ok) {
            keep((s) => ({ pending: { ...s.pending, [key]: result } }));
            return 'unavailable';
          }
          let body: { accepted?: unknown; stats?: unknown };
          try {
            body = (await res.json()) as { accepted?: unknown; stats?: unknown };
          } catch {
            body = {};
          }
          const stats = asPublicStats(body?.stats, result.no);
          if (typeof body?.accepted !== 'boolean' || !stats) {
            keep((s) => ({ pending: { ...s.pending, [key]: result } }));
            return 'unavailable';
          }
          const accepted = body.accepted;
          keep((s) => ({
            // the time the server holds is the first one it took
            submitted: { ...s.submitted, [key]: accepted ? result.seconds : (s.submitted[key] ?? result.seconds) },
            stats: { ...s.stats, [key]: fuller(s.stats[key], stats) },
            pending: without(s.pending, key)
          }));
          return accepted ? 'accepted' : 'repeat';
        } finally {
          keep((s) => ({ inFlight: without(s.inFlight, key) }));
        }
      },

      // a time the switch queued while offline goes only while the switch is
      // still on; turned off, it is dropped (the privacy page: off again, a
      // time goes only when you tap the button)
      // A door's time that waited past the days its time counts (from 1
      // January, nothing of the calendar is sent) is dropped unsent. One
      // whose day is still to come (a copy of tomorrow's daily the page
      // held, a clock gone back) waits for its day, kept
      flushPending: async () => {
        const today = localDateKey();
        for (const result of Object.values(get().pending)) {
          // Each send awaits a reply. By then another page may hold the
          // play, the player may have erased the queue, or they may have
          // switched off automatic sending. A tap is still their own ask.
          if (!play.acts()) return;
          if (get().pending[String(result.no)] !== result) continue;
          // (one on its way from this page already is not sent twice)
          if (get().inFlight[String(result.no)]) continue;
          const door = adventOfNo(result.no);
          if (dayToCome(door ? doorDate(door.year, door.door) : dailyDate(result.no), today)) continue;
          const late = !!door && !doorCounts(door.year, door.door, today);
          if ((result.auto && !useSettings.getState().autoSendDaily) || late) keep((s) => ({ pending: without(s.pending, String(result.no)) }));
          else await get().submit(result);
        }
      }
    }),
    {
      name: DAILY_KEY,
      version: 2,
      // written only by the page that holds the play (src/state/play.ts)
      storage: createJSONStorage(() => play.storage()),
      migrate: migrateKept,
      merge: mergeKept,
      partialize: (s): Kept => ({ tokens: s.tokens, submitted: s.submitted, pending: s.pending, summaries: s.stats, played: s.played, helped: s.helped })
    }
  )
);
