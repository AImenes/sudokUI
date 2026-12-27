// Puzzle pools: puzzles found during background generation, filed per
// difficulty level and per technique so new games / practice start instantly.
import { Level, LevelPick, LEVELS, PICKS, Tech, practiceCeiling, subPick } from '../engine/ratings';
import type { Grid } from '../engine/board';
import type { Move, Budget } from '../engine/justify';
import type { Step } from '../engine/steps';
import type { PoolEntry, Previewed, RateRequest, WorkerRequest, WorkerResponse } from '../engine/worker';
import { play } from './play';
import { useSettings } from './settings';
import { Aim, gapOf } from '../engine/aim';

// v13: the AIC filed with the Nice Loops (docs/rating-chains.md), which
// moved ratings and clean techniques; v12 held HoDoKu's five levels and the
// picks inside them, rated before. A pool is only a cache, so it is
// dropped, not read
// v14: a level's pool for a player without uniqueness holds only puzzles of
// that level both ways (18 December 2026); the v13 ones were filed by the
// level without it
// v15: rated by HoDoKu's rating (src/engine/published.ts, 19 December
// 2026), one pool per level for every player; the v14 ones were rated by
// sudokUI's engine
const STORAGE_KEY = 'sudokui-pools-v15';
const OLD_KEYS = ['sudokui-pools-v14', 'sudokui-pools-v13', 'sudokui-pools-v12', 'sudokui-pools-v11'];
const POOL_CAP = 8;

type Pools = Record<string, PoolEntry[]>;

function load(): Pools {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

// (a page that does not play writes nothing, this cache among it: what
// its workers find meanwhile is not kept, src/state/play.ts)
function save(pools: Pools) {
  if (!play.acts()) return;
  try {
    for (const key of OLD_KEYS) localStorage.removeItem(key);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pools));
  } catch {
    /* storage full — pools are only a cache */
  }
}

export const levelKey = (pick: LevelPick) => `level:${pick}`;
export const techKey = (tech: Tech) => `tech:${tech}`;

/** May this puzzle be served as practice for the technique: within its ceiling? */
export const practisable = (entry: PoolEntry, tech: Tech) =>
  LEVELS.indexOf(entry.level) <= LEVELS.indexOf(practiceCeiling(tech));

/** File puzzles under their level, the narrower pick they answer, and their clean techniques, in one write. */
export function filePoolEntries(entries: PoolEntry[]) {
  const pools = load();
  for (const entry of entries) {
    // a puzzle that fails its level's filters is still good practice material;
    // one above a technique's ceiling is not practice for that technique
    const sub = subPick(entry.level, entry.score);
    const keys = [
      ...(entry.fit === false ? [] : [levelKey(entry.level), ...(sub ? [levelKey(sub)] : [])]),
      ...entry.techs.filter((t) => practisable(entry, t)).map(techKey)
    ];
    for (const key of keys) {
      const pool = pools[key] ?? [];
      if (pool.some((p) => p.puzzle === entry.puzzle)) continue;
      if (pool.length >= POOL_CAP) continue;
      pool.push(entry);
      pools[key] = pool;
    }
  }
  save(pools);
}

/**
 * Take the next puzzle from a pool. It leaves every pool it sits in: a
 * puzzle is filed under its band and each of its techniques, and a player
 * who has solved it as a Hard game should not meet it again as practice.
 */
export function takePoolEntry(key: string, accept: (entry: PoolEntry) => boolean = () => true): PoolEntry | null {
  const pools = load();
  const pool = pools[key];
  if (!pool || pool.length === 0) return null;
  const entry = pool.find(accept);
  if (!entry) return null;
  for (const k of Object.keys(pools)) pools[k] = pools[k].filter((p) => p.puzzle !== entry.puzzle);
  save(pools);
  return entry;
}

/**
 * The pooled puzzle nearest an aim (src/engine/aim.ts), with how far from
 * it: what a search for a rating looks at before anything is generated.
 * Only the pools a level's games are served from are looked in, so
 * whatever is found is fit for its level. The puzzle stays where it is: dropPooled takes it out
 * once it is played.
 */
export function nearestPooled(aim: Aim): { entry: PoolEntry; gap: number } | null {
  const prefix = 'level:';
  let best: { entry: PoolEntry; gap: number } | null = null;
  for (const [key, pool] of Object.entries(load())) {
    if (!key.startsWith(prefix)) continue;
    for (const entry of pool) {
      const gap = gapOf(aim, entry);
      if (gap !== null && (!best || gap < best.gap)) best = { entry, gap };
    }
  }
  return best;
}

/** A snapshot for the sudokUI aim. A board may be in two level pools, and
 * only leaves them (dropPooled) once the player accepts it. */
export function pooledGames(): PoolEntry[] {
  const pools = load();
  const games = new Map<string, PoolEntry>();
  for (const pick of PICKS) {
    const pool = pools?.[levelKey(pick)];
    if (!Array.isArray(pool)) continue;
    for (const entry of pool.slice(0, POOL_CAP)) {
      if (!entry || entry.fit === false || !LEVELS.includes(entry.level) || !Number.isFinite(entry.score)) continue;
      if (typeof entry.puzzle === 'string' && /^[.0-9]{81}$/.test(entry.puzzle)) games.set(entry.puzzle, entry);
    }
  }
  return [...games.values()];
}

/** A puzzle leaves every pool it sits in: it is being played, and should not be met again. */
export function dropPooled(puzzle: string) {
  const pools = load();
  let found = false;
  for (const k of Object.keys(pools)) {
    const kept = pools[k].filter((p) => p.puzzle !== puzzle);
    if (kept.length !== pools[k].length) found = true;
    pools[k] = kept;
  }
  if (found) save(pools);
}

export function poolSize(key: string): number {
  return load()[key]?.length ?? 0;
}

// ---- worker plumbing ----

// Start each worker only on first use. A pool top-up can take seconds
// inside one rating. Neither a waiting player nor a practice find should
// queue behind it. A pasted puzzle has its own queue for the same reason.
type Slot = 'urgent' | 'background' | 'rate' | 'practice';
const workers: { [slot in Slot]?: Worker } = {};
let nextId = 1;

/** what to tell each request still waiting on a worker when that worker dies */
const failers = new Map<Worker, Set<() => void>>();

function getWorker(slot: Slot): Worker {
  if (!workers[slot]) {
    const w = new Worker(new URL('../engine/worker.ts', import.meta.url), {
      type: 'module'
    });
    failers.set(w, new Set());
    // a worker that dies (its script gone after a deploy, an exception
    // inside it) settles every request waiting on it and is replaced by a
    // fresh one on the next request, so nothing waits forever
    const died = () => {
      if (workers[slot] !== w) return;
      delete workers[slot];
      const waiting = failers.get(w) ?? new Set();
      failers.delete(w);
      try {
        w.terminate();
      } catch {
        /* already gone */
      }
      for (const fail of waiting) fail();
    };
    w.addEventListener('error', died);
    w.addEventListener('messageerror', died);
    workers[slot] = w;
  }
  return workers[slot]!;
}

/** register what to do if the worker dies while this request waits */
function onDeath(w: Worker, fail: () => void): () => void {
  failers.get(w)?.add(fail);
  return () => failers.get(w)?.delete(fail);
}

export interface GenerationHandle {
  cancel: () => void;
}

/**
 * Ask a worker for a puzzle matching a level or technique. Candidates
 * generated along the way are pooled; the match itself is not, it is for
 * the caller. Resolves with the match, or null if the attempt budget ran
 * out or the request was cancelled.
 *
 * Seeds, if given, are served first, through a random isomorphism. Mark
 * the request urgent when a player is waiting: it then has a worker to
 * itself and rates only as far as the target needs (docs/generator.md).
 * A background top-up rates in full, so it stocks every pool it can.
 *
 * A request may also aim for a rating (kind `aim`, src/engine/aim.ts):
 * every candidate is rated in full and pooled, the worker reports each
 * puzzle nearer the aim than any before it (onClosest; it is pooled too,
 * so whoever plays it takes it out with dropPooled), and the search runs
 * until it hits or is cancelled.
 */
export function requestPuzzle(
  req:
    | { kind: 'level'; level: LevelPick; seeds?: string[] }
    | { kind: 'tech'; tech: Tech; seeds?: string[] }
    | { kind: 'aim'; level: Level | null; rating: number },
  opts: { urgent?: boolean; onProgress?: (attempts: number) => void; onClosest?: (entry: PoolEntry) => void } = {}
): { promise: Promise<PoolEntry | null>; handle: GenerationHandle } {
  const w = getWorker(opts.urgent ? 'urgent' : 'background');
  const id = nextId++;
  const onProgress = opts.onProgress;
  const onClosest = opts.onClosest;
  let settled = false;
  let cancelFn: () => void = () => {};
  const promise = new Promise<PoolEntry | null>((resolve) => {
    let forget = () => {};
    const settle = (entry: PoolEntry | null) => {
      settled = true;
      w.removeEventListener('message', listener);
      forget();
      resolve(entry);
    };
    const listener = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      if (msg.id !== id) return;
      if (msg.type === 'candidates') {
        filePoolEntries(msg.entries);
      } else if (msg.type === 'progress') {
        onProgress?.(msg.attempts);
      } else if (msg.type === 'closest') {
        onClosest?.(msg.entry);
      } else if (msg.type === 'done') {
        settle(msg.entry);
      } else if (msg.type === 'failed') {
        settle(null);
      }
    };
    w.addEventListener('message', listener);
    forget = onDeath(w, () => settle(null));
    const profile = useSettings.getState().developerMode ? { profile: true } : {};
    w.postMessage((req.kind === 'aim' ? { id, ...profile, ...req } : { id, urgent: !!opts.urgent, ...profile, ...req }) satisfies WorkerRequest);
    cancelFn = () => {
      if (settled) return;
      try {
        w.postMessage({ id, kind: 'cancel' } satisfies WorkerRequest);
      } catch {
        /* the worker is gone; nothing to cancel */
      }
      settle(null);
    };
  });
  return { promise, handle: { cancel: () => cancelFn() } };
}

/**
 * What justifies a move the player just made, from the position before it
 * (src/engine/justify.ts), worked out off the main thread so a placement
 * never waits for the solver. Resolves to the verdict (tech null when
 * nothing in budget justifies the move), or to null where there are no
 * workers to ask.
 */
export function justifyMove(
  g: Grid,
  move: Move,
  practice?: { budget: Budget; fromStart?: Tech },
  /** the player does not use uniqueness (settings.useUniqueness): no credit from it */
  noUniqueness = false
): Promise<{ tech: Tech | null; direct: boolean; steps: number; did?: Pick<Step, 'placements' | 'eliminations'>[] } | null> {
  let w: Worker;
  try {
    w = getWorker(practice ? 'practice' : 'background');
  } catch {
    return Promise.resolve(null);
  }
  const id = nextId++;
  let values = '';
  const cands: number[] = [];
  for (let i = 0; i < 81; i++) {
    values += g.values[i] ? String(g.values[i]) : '.';
    cands.push(g.values[i] ? 0 : g.cands[i]);
  }
  return new Promise((resolve) => {
    let forget = () => {};
    const listener = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      if (msg.id !== id || msg.type !== 'justified') return;
      w.removeEventListener('message', listener);
      forget();
      resolve({ tech: msg.tech, direct: msg.direct, steps: msg.steps, did: msg.did });
    };
    w.addEventListener('message', listener);
    forget = onDeath(w, () => {
      w.removeEventListener('message', listener);
      resolve(null);
    });
    w.postMessage({ id, kind: 'justify', values, cands, move, noUniqueness, ...practice } satisfies WorkerRequest);
  });
}

/**
 * The rating Load puzzle would show for a puzzle (worker.ts,
 * previewRating), worked out off the main thread: checking and rating a
 * puzzle can take seconds, and the page must not wait. Asked through the
 * page's cache (rateOff.ts) by Import's preview and by every load, a
 * player waiting on each: so by a worker of its own (`rate`), not the
 * background or practice ones, where a rating could queue behind the
 * credit checks of the moves just played, nor the
 * urgent one, where New game and an aim would queue behind a preview
 * nobody waits for any more (a rating begun cannot be stopped). Null where Load would refuse the
 * puzzle; undefined where no worker answered (there is none, or it died;
 * the next request has a fresh one), so the caller may ask again.
 */
export function previewOff(puzzle: string): Promise<Previewed | null | undefined> {
  return askWorker({ kind: 'preview', puzzle }, 'previewed').then((msg) => msg && msg.preview);
}

/** a rating asked of a worker: its answer, or undefined where none came */
function askWorker<T extends 'previewed'>(
  req: Omit<Extract<RateRequest, { kind: 'preview' }>, 'id'>,
  type: T
): Promise<Extract<WorkerResponse, { type: T }> | undefined> {
  let w: Worker;
  try {
    w = getWorker('rate');
  } catch {
    return Promise.resolve(undefined);
  }
  const id = nextId++;
  return new Promise((resolve) => {
    let forget = () => {};
    const listener = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      if (msg.id !== id || msg.type !== type) return;
      w.removeEventListener('message', listener);
      forget();
      resolve(msg as Extract<WorkerResponse, { type: T }>);
    };
    w.addEventListener('message', listener);
    forget = onDeath(w, () => {
      w.removeEventListener('message', listener);
      resolve(undefined);
    });
    w.postMessage({ id, ...req } satisfies WorkerRequest);
  });
}
