// What the player has done, technique by technique, and how the games
// went: the learning path from the player's own play
// (docs/technique-stats.md). Every unaided move is credited with the
// easiest technique that justifies it (src/engine/justify.ts), every
// applied hint with its technique. Nothing leaves the device.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { play } from './play';
import { isNumber, isObject, isText, list, record } from './savedParts';
import { Tech, Level, TECHS, asLevel } from '../engine/ratings';
import { worth } from '../content/frequency';
import { translator } from '../content/i18n';
import { logoKey, logoNumber } from '../content/logoPuzzles';
import { localDateKey } from '../content/dailies';

export interface TechStat {
  unaided: number;
  hinted: number;
  /** ISO date of the last use, either way */
  lastUsed: string;
}

export interface GameTally {
  unaided: Partial<Record<Tech, number>>;
  hinted: Partial<Record<Tech, number>>;
  /** wrong digits placed */
  errors: number;
  /** correct moves no technique in budget could justify */
  beyond: number;
}

/**
 * The version from which the band record keeps timed solves apart
 * (BandStat.timed): the best kept before it is shown as "Best before" this.
 */
export const TIMED_SINCE = '2.0.0';

/** the finished games of a level whose time counts (src/state/timing.ts) */
export interface TimedStat {
  solves: number;
  bestMs: number;
  totalMs: number;
}

/**
 * A level's record. Every finished game is a completion; only those whose
 * time counts (src/state/timing.ts) are timed. Records from before
 * TIMED_SINCE have no per-solve history, so a Steps jump's time among them
 * cannot be told from a clean one: their best and total are left exactly
 * as they were, written by no build since, and the timed figures start
 * empty beside them. Nothing is rewritten, so reading a record any number
 * of times changes nothing.
 */
export interface BandStat {
  /** every finished game, timed or not, since the record began */
  solves: number;
  /** of them, those solved without help */
  unassisted: number;
  /** the best and the total time as kept before TIMED_SINCE, of every
   *  finished game then, solution walkthroughs among them; 0 for a level
   *  first finished since. Frozen */
  bestMs: number;
  totalMs: number;
  /** the timed games since TIMED_SINCE (absent: none yet) */
  timed?: TimedStat;
}

/** the record of a level's timed games, none when there is none */
export const timedOf = (b: BandStat | undefined): TimedStat => b?.timed ?? { solves: 0, bestMs: 0, totalMs: 0 };

// Absent means unsolved, null means solved with help only, and a number
// is the best unassisted time in milliseconds. Draw history is separate.
export type LogoRecords = Partial<Record<string, number | null>>;

function readLogoRecords(records?: LogoRecords): LogoRecords {
  return Object.fromEntries(Object.entries(records ?? {}).filter(([key, ms]) =>
    /^s1-(Easy|Medium|Hard|Unfair|Extreme)-([1-9]|[1-4][0-9]|50)$/.test(key) &&
    (ms === null || (typeof ms === 'number' && Number.isFinite(ms) && ms >= 0))));
}

/** a tally as it was saved, what is damaged in it counted as nothing */
function readTally(saved: unknown, otherwise: GameTally): GameTally {
  if (!isObject(saved)) return otherwise;
  const { unaided, hinted, errors, beyond } = saved;
  return { unaided: record(unaided, isNumber), hinted: record(hinted, isNumber), errors: isNumber(errors) ? errors : 0, beyond: isNumber(beyond) ? beyond : 0 };
}

export interface Stats {
  logoRecords: LogoRecords;
  techs: Partial<Record<Tech, TechStat>>;
  game: GameTally;
  bands: Partial<Record<Level, BandStat>>;
  /** days the daily puzzle was solved, as date keys, in order */
  dailyDays: string[];
  /** the game's own moves still being credited in the worker (gameStore,
   *  credit): its tally is whole once none is. Kept in memory only */
  pending: number;
  newGame: () => void;
  /** the tally of the game now on the board: a kept game's, come back */
  setGame: (game: GameTally) => void;
  /** a move of the player's own sent to the worker to be credited: the ticket its credit comes back with */
  creditAsked: () => number;
  /** a move's credit come back: its technique (null beyond the catalogue),
   *  or undefined when there was no worker to ask. It counts in the
   *  game's tally only while that is still the tally of the game it was
   *  made in; the techniques' record takes it either way. True when it
   *  was: the game the move was made in still has the board (a practice's
   *  "found" lands by the same ticket, gameStore.ts, credit) */
  creditCame: (ticket: number, tech: Tech | null | undefined) => boolean;
  recordUnaided: (tech: Tech | null) => void;
  recordHinted: (tech: Tech) => void;
  recordError: () => void;
  /** a finished game: a completion, and a timed one when `timed` (src/state/timing.ts) */
  recordSolve: (level: Level, ms: number, unassisted: boolean, dailyKey?: string, timed?: boolean, puzzle?: string) => void;
}

const emptyGame = (): GameTally => ({ unaided: {}, hinted: {}, errors: 0, beyond: 0 });

const today = () => new Date().toISOString().slice(0, 10);

/** an unaided move into the record and, if `game`, into the game's tally */
function unaided(s: Stats, tech: Tech | null, game: boolean): Partial<Stats> {
  if (!tech) return game ? { game: { ...s.game, beyond: s.game.beyond + 1 } } : {};
  const t = s.techs[tech] ?? { unaided: 0, hinted: 0, lastUsed: '' };
  return {
    techs: { ...s.techs, [tech]: { ...t, unaided: t.unaided + 1, lastUsed: today() } },
    ...(game ? { game: { ...s.game, unaided: { ...s.game.unaided, [tech]: (s.game.unaided[tech] ?? 0) + 1 } } } : {})
  };
}

/** which game's tally is counting: a new one with every tally set, so a
 *  credit that comes back after its game left the board (a new game, a
 *  kept one back in its place) never lands in another game's tally */
let tallyNo = 0;

export const useStats = create<Stats>()(
  persist(
    (set) => ({
      techs: {},
      logoRecords: {},
      game: emptyGame(),
      bands: {},
      dailyDays: [],
      pending: 0,

      newGame: () => {
        tallyNo++;
        set({ game: emptyGame(), pending: 0 });
      },

      setGame: (game) => {
        tallyNo++;
        set({ game, pending: 0 });
      },

      creditAsked: () => {
        set((s) => ({ pending: s.pending + 1 }));
        return tallyNo;
      },

      creditCame: (ticket, tech) => {
        const mine = ticket === tallyNo;
        set((s) => {
          const counted = tech === undefined ? {} : unaided(s, tech, mine);
          return mine ? { ...counted, pending: Math.max(0, s.pending - 1) } : counted;
        });
        return mine;
      },

      recordUnaided: (tech) => set((s) => unaided(s, tech, true)),

      recordHinted: (tech) =>
        set((s) => {
          const t = s.techs[tech] ?? { unaided: 0, hinted: 0, lastUsed: '' };
          return {
            techs: { ...s.techs, [tech]: { ...t, hinted: t.hinted + 1, lastUsed: today() } },
            game: { ...s.game, hinted: { ...s.game.hinted, [tech]: (s.game.hinted[tech] ?? 0) + 1 } }
          };
        }),

      recordError: () => set((s) => ({ game: { ...s.game, errors: s.game.errors + 1 } })),

      recordSolve: (level, ms, unassisted, dailyKey, timed = true, puzzle) =>
        set((s) => {
          const b = s.bands[level] ?? { solves: 0, unassisted: 0, bestMs: 0, totalMs: 0 };
          const t = timedOf(b);
          const bands = {
            ...s.bands,
            [level]: {
              // the figures from before TIMED_SINCE stay as they were
              ...b,
              solves: b.solves + 1,
              unassisted: b.unassisted + (unassisted ? 1 : 0),
              ...(timed ? { timed: { solves: t.solves + 1, bestMs: t.bestMs ? Math.min(t.bestMs, ms) : ms, totalMs: t.totalMs + ms } } : {})
            }
          };
          const dailyDays = dailyKey && !s.dailyDays.includes(dailyKey) ? [...s.dailyDays, dailyKey] : s.dailyDays;
          const number = timed && puzzle && !dailyKey ? logoNumber(level, puzzle) : undefined;
          if (!number) return { bands, dailyDays };
          const key = logoKey(level, number);
          const best = s.logoRecords[key];
          const record = unassisted ? Math.min(best ?? ms, ms) : best ?? null;
          return { bands, dailyDays, logoRecords: { ...s.logoRecords, [key]: record } };
        })
    }),
    {
      name: 'sudokui-stats-v1',
      // written only by the page that holds the play (src/state/play.ts)
      storage: createJSONStorage(() => play.storageInPlay()),
      // the credits on their way are this page's own, in its memory
      partialize: (s) => ({ techs: s.techs, game: s.game, bands: s.bands, dailyDays: s.dailyDays, logoRecords: s.logoRecords }),
      // records kept under the band names from before HoDoKu's five levels
      // are read as their level's (foldBands); the five names are also old
      // bands', so a record written now still reads in an older build
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Stats>;
        return {
          ...current,
          techs: record(p.techs, isObject, current.techs),
          game: readTally(p.game, current.game),
          dailyDays: list(p.dailyDays, isText, current.dailyDays),
          logoRecords: readLogoRecords(p.logoRecords),
          bands: foldBands(record(p.bands, isObject))
        };
      }
    }
  )
);

/**
 * The records per band, as HoDoKu's five levels. Before them the site had
 * eight bands, each inside one level (Beginner and Easy in Easy, Tricky
 * and Hard in Hard, Extreme and Nightmare in Extreme), so two records fold
 * into the one their solves would have made: the solves, the unassisted
 * solves and the time add up, and the best is the faster. A record under a
 * name that is no band at all is dropped. Folding folded records changes
 * nothing.
 */
export function foldBands(bands: Record<string, BandStat | undefined>): Partial<Record<Level, BandStat>> {
  const out: Partial<Record<Level, BandStat>> = {};
  for (const [name, b] of Object.entries(bands)) {
    const level = asLevel(name);
    if (!level || !b) continue;
    const a = out[level];
    out[level] = a
      ? {
          solves: a.solves + b.solves,
          unassisted: a.unassisted + b.unassisted,
          bestMs: minMs(a.bestMs, b.bestMs),
          totalMs: a.totalMs + b.totalMs,
          ...(a.timed || b.timed ? { timed: foldTimed(timedOf(a), timedOf(b)) } : {})
        }
      : b;
  }
  return out;
}

// (functions, not constants: the store above reads its save, and folds it,
// before a constant down here has its value. As constants these two threw,
// the store took that for an unreadable save, and the next write put an
// empty record over the player's)
/** the faster of two bests, where 0 is none */
function minMs(a: number, b: number): number {
  return a && b ? Math.min(a, b) : a || b;
}

function foldTimed(a: TimedStat, b: TimedStat): TimedStat {
  return { solves: a.solves + b.solves, bestMs: minMs(a.bestMs, b.bestMs), totalMs: a.totalMs + b.totalMs };
}

/**
 * Days in a row ending today or yesterday on which the daily was solved.
 * A day is the player's local date (src/content/dailies.ts, localDateKey),
 * as the daily itself is since the published dailies; the keys recorded
 * before that were UTC dates, which differ from local ones only around
 * midnight, so a streak carries over with at most one day's seam.
 */
export function dailyStreak(days: string[], now = new Date()): number {
  const set = new Set(days);
  let streak = 0;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // today may still be unsolved; a streak then counts from yesterday
  if (!set.has(localDateKey(d))) d.setDate(d.getDate() - 1);
  while (set.has(localDateKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

/**
 * What to learn next: the techniques most worth learning (how often they
 * are needed, weighted by cost) that the player has used least on their
 * own. A technique used unaided many times moves down the list.
 */
export function learnNextScore(tech: Tech, techs: Partial<Record<Tech, TechStat>>): number {
  const used = techs[tech]?.unaided ?? 0;
  return worth(tech) / (1 + used);
}

/** The game in a sentence: what the player did, and what the hints did. */
export function gameSummary(game: GameTally): string {
  const t = translator();
  const byIndex = (a: Tech, b: Tech) => TECHS[a].index - TECHS[b].index;
  // one technique and how often: "31 × Naked Single", one form for every
  // count, since a technique name has no reliable plural ("Locked
  // Candidates (Pointing)", "Simple Colors", "Sue de Coq")
  const uses = (tech: Tech, n: number) => t('{n} × {name}||how often a technique was used', { n, name: t.tech(tech) });
  const own = (Object.keys(game.unaided) as Tech[]).sort(byIndex).map((tech) => uses(tech, game.unaided[tech]!));
  const hinted = (Object.keys(game.hinted) as Tech[]).sort(byIndex).map((tech) => uses(tech, game.hinted[tech]!));
  // each a whole sentence
  const sentences: string[] = [];
  const ownMoves = Object.values(game.unaided).reduce((a, b) => a + (b ?? 0), 0) + game.beyond;
  if (ownMoves) {
    const vars = { n: ownMoves, m: game.beyond, list: own.join(', ') };
    if (own.length && game.beyond) {
      // the list and the moves beyond it: two moves at least
      sentences.push(
        t(
          game.beyond === 1
            ? '{n} moves of your own: {list}, and {m} move beyond the catalogue.'
            : '{n} moves of your own: {list}, and {m} moves beyond the catalogue.',
          vars
        )
      );
    } else if (own.length) {
      sentences.push(t(ownMoves === 1 ? '{n} move of your own: {list}.' : '{n} moves of your own: {list}.', vars));
    } else {
      // every move beyond the catalogue: one count, said once, so it never
      // reads as two sets of moves
      sentences.push(
        t(
          ownMoves === 1 ? '{n} move of your own, beyond the catalogue.' : '{n} moves of your own, all beyond the catalogue.',
          vars
        )
      );
    }
  }
  if (hinted.length) sentences.push(t('From hints: {list}.', { list: hinted.join(', ') }));
  if (game.errors) sentences.push(t(game.errors === 1 ? '{n} wrong digit.' : '{n} wrong digits.', { n: game.errors }));
  return sentences.join(' ');
}
