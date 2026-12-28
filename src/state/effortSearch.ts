// New game's sudokUI aim and personal challenge. HoDoKu still sets each
// board's level and score. Neither number is converted into the other.
import type { PoolEntry, WorkerRequest, WorkerResponse } from '../engine/worker';
import { gameOf } from '../personalRating/history';
import { numberAfter } from '../personalRating/number';
import type { Report } from '../sudokuiRating';
import { SHOWN_UP_TO } from '../sudokuiRating/parameters';
import { pooledGames } from './pools';
import { metForms, useRatingHistory } from './ratingHistory';

export interface EffortMatch {
  entry: PoolEntry;
  rating: number;
  estimate: boolean;
}

interface Candidate extends EffortMatch {
  form: string;
}

interface Aim {
  target: number;
  /** Set only for a personal challenge. The displayed number rounds down. */
  above?: number;
  /** Ends the search and its workers at once: Stop, the menu closing, another aim. */
  signal: AbortSignal;
  /** The player pressed Stop: the closest board so far is still wanted. */
  stopped?: () => boolean;
}

const CLOSE = 20;
/** Even after many requests, never jump more than this far past the challenge target. */
const EXTRA = 150;
const POOL_MS = 250;
/** Challenge me starts a game by itself, so its press is answered soon. */
const CHALLENGE_MS = 1500;
/**
 * The dial has Stop beside it and may take its time. Of the generator's
 * boards about one in 30 answers 1500, one in 85 answers 2500 and one in
 * 400 or more is above 3000. The busy machine this was measured on made and
 * rated 40 of them in a second.
 */
const DIAL_MS = 20_000;
const TOP_MS = 60_000;

/** Credit without help is the puzzle's rating, up to the top of the scale. */
const credit = ({ rating }: Candidate) => Math.min(rating, SHOWN_UP_TO);
const gap = (target: number, candidate: Candidate | null): number => candidate ? Math.abs(target - credit(candidate)) : Infinity;

interface Goal {
  target: number;
  floor?: number;
  seen: Set<string>;
}

// A puzzle opened and immediately passed over has no history line or
// help account. Don't bounce between two such boards. Remember only the
// last few for this visit, and never count an unaccepted offer as a play.
const skipped = new Set<string>();
let offered: string | undefined;

/** A board near enough to end the search. Only one of 3000 or more answers the dial's last tick. */
const hits = ({ target, floor }: Goal, candidate: Candidate | null): boolean =>
  gap(target, candidate) <= (floor === undefined && target === SHOWN_UP_TO ? 0 : CLOSE);

function goal({ target, above }: Aim): Goal | null {
  const seen = metForms();
  const { lines, notes } = useRatingHistory.getState();
  if (offered && seen.has(offered) && !notes[offered] && !lines.some(({ puzzle }) => puzzle === offered)) {
    skipped.add(offered);
    if (skipped.size > 6) skipped.delete(skipped.values().next().value!);
  }
  for (const form of skipped) seen.add(form);
  let floor = above;
  if (above !== undefined) {
    if (lines.some((line) => line.parts === undefined)) return null;
    // During the first twenty games this can be one of several better
    // solves needed for a new fifth best. After that it pulls the number up.
    const games = lines.map(gameOf).filter((game) => !!game);
    floor = Math.max(above, numberAfter(games) ?? 0);
    if (floor >= SHOWN_UP_TO || floor >= target + EXTRA) return null;
  }
  return { target, floor, seen };
}

function nearest({ target, floor, seen }: Goal, choices: Candidate[]): Candidate | null {
  let best: Candidate | null = null;
  for (const candidate of choices) {
    if (seen.has(candidate.form)) continue;
    const points = credit(candidate);
    if (floor !== undefined) {
      if (points <= floor || points > target + EXTRA) continue;
    } else if (points === SHOWN_UP_TO && target < SHOWN_UP_TO) continue;
    const distance = gap(target, candidate);
    if (!best || distance < gap(target, best) || (distance === gap(target, best) && candidate.rating < best.rating)) best = candidate;
  }
  return best;
}

// Only the puzzles still in the pools, only for this visit. A worker failure
// never marks a puzzle as unrated.
const known = new Map<string, Candidate | null>();

/**
 * Ask the existing rating worker about ready games, one at a time. If the
 * nearby reserve has run out, ask the generator for fresh boards too.
 * Both workers belong to this request, so a close or a timeout stops even
 * a long solve without disturbing an import, hint or background generation.
 */
function supplement(aim: Goal, choices: Candidate[], signal: AbortSignal): Promise<void> {
  const { target } = aim;
  const games = pooledGames();
  const live = new Set(games.map((entry) => entry.puzzle));
  for (const key of known.keys()) if (!live.has(key)) known.delete(key);
  const queue = games.filter(({ puzzle }) => {
    const cached = known.get(puzzle);
    if (cached) choices.unshift(cached);
    return cached === undefined;
  });
  const closest = () => nearest(aim, choices);
  const first = closest();
  const close = hits(aim, first);
  if (signal.aborted || (!queue.length && close)) return Promise.resolve();

  return new Promise((resolve) => {
    let rater: Worker | undefined;
    let generator: Worker | undefined;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      signal.removeEventListener('abort', finish);
      clearTimeout(timer);
      rater?.terminate();
      generator?.terminate();
      resolve();
    };
    const limit = aim.floor !== undefined ? CHALLENGE_MS : target === SHOWN_UP_TO ? TOP_MS : DIAL_MS;
    const timer = setTimeout(finish, close ? POOL_MS : limit);
    signal.addEventListener('abort', finish);

    const next = () => {
      if (done) return;
      try {
        const entry = queue.shift();
        if (entry) {
          rater ??= new Worker(new URL('./ownRatingWorker.ts', import.meta.url), { type: 'module' });
          rater.onerror = rater.onmessageerror = finish;
          rater.onmessage = ({ data: { answer, fixedForm } }: MessageEvent<Report>) => {
            if (done) return;
            const rated = answer.status === 'rated' && fixedForm
              ? { entry, rating: answer.rating, estimate: answer.estimate, form: fixedForm }
              : null;
            if (live.has(entry.puzzle)) known.set(entry.puzzle, rated);
            if (rated) choices.unshift(rated);
            next();
          };
          rater.postMessage(entry.puzzle);
          return;
        }
        if (close || hits(aim, closest())) return finish();
        // A single attempt rated in full. Both the hit and the misses go
        // through the same check here, whatever the requested level.
        if (!generator) {
          generator = new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' });
          generator.onerror = generator.onmessageerror = finish;
          generator.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
            if (done) return;
            if (data.type === 'candidates') queue.push(...data.entries.filter((entry) => entry.fit !== false));
            if (data.type === 'done') queue.push(data.entry);
            if (data.type === 'done' || data.type === 'failed') next();
          };
        }
        generator.postMessage({ kind: 'level', id: 1, level: first?.entry.level ?? 'Easy', maxAttempts: 1 } satisfies WorkerRequest);
      } catch {
        finish();
      }
    };
    next();
  });
}

/**
 * The reserve is a separate, precached chunk made by scripts/build-effort-seeds.ts.
 * Leave the answer in its pools until the player accepts it, even when the
 * game in hand has to be put aside first. The dial's answer can lie outside
 * its range: the closest there was when the time ran out, or at Stop.
 */
export async function findEffort(aim: Aim): Promise<EffortMatch | null> {
  const { target, above, signal, stopped } = aim;
  const over = () => signal.aborted && !stopped?.();
  if (over() || !Number.isFinite(target) || target < 500 || target > SHOWN_UP_TO) return null;
  if (above !== undefined && (!Number.isFinite(above) || above >= SHOWN_UP_TO)) return null;
  const reserve = await import('../content/effortSeeds.json').then((m) => m.default as Candidate[], () => []);
  if (over()) return null;
  const start = goal(aim);
  if (!start) return null;
  const choices = [...reserve];
  await supplement(start, choices, signal);
  // Check again after the wait. A game may have changed in the meantime.
  const current = !over() && goal(aim);
  const found = current && nearest(current, choices);
  if (!found) return null;
  offered = found.form;
  return { entry: found.entry, rating: found.rating, estimate: found.estimate };
}
