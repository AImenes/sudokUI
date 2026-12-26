// What a player has done, as figures that several devices can put together
// (docs/sudokui-rating-app.md, section 5). Every figure is a plain sum under
// a name of its own ("Easy.solved", "X_WING.own"), and the figures counted
// on one device in one stretch stand under one random name. Of two versions
// of one name the larger figures win, and names are added up, so a copy
// brought in twice, or in another order, comes to the same.
import { LEVELS, TECHS, type Level, type Tech } from '../engine/ratings';
import { timedOf, type BandStat, type TechStat } from '../state/stats';

export type Counts = Record<string, number>;
/** counts by the name they were counted under */
export type Named = Record<string, Counts>;

export type Bands = Partial<Record<Level, BandStat>>;
export type Techs = Partial<Record<Tech, TechStat>>;
/** a level's best times: the timed one, and the one kept before 2.0.0 (stats.ts, TIMED_SINCE); 0 for none */
export type Bests = Partial<Record<Level, [number, number]>>;

/** solved: finished games; alone: of them, without help; timed and ms: the timed ones and their time; before: the time kept before 2.0.0 */
const LEVEL_FIGURES = ['solved', 'alone', 'timed', 'ms', 'before'] as const;

/** every figure there is */
export const FIGURES: ReadonlySet<string> = new Set([
  ...LEVELS.flatMap((level) => LEVEL_FIGURES.map((figure) => `${level}.${figure}`)),
  ...Object.keys(TECHS).flatMap((tech) => [`${tech}.own`, `${tech}.hint`])
]);

/** two lots of figures put together, figure by figure; a figure that comes to nothing is left out */
function each(a: Counts, b: Counts, of: (a: number, b: number) => number): Counts {
  const out: Counts = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const n = of(a[key] ?? 0, b[key] ?? 0);
    if (n) out[key] = n;
  }
  return out;
}

/** (a list, not one argument for each: a file can have more names than a call takes) */
export const plus = (all: Counts[]): Counts => all.reduce((a, b) => each(a, b, (m, n) => m + n), {});
/** the larger of each figure; a level's timed games and their time go together, so that they still make an average */
export function larger(a: Counts, b: Counts): Counts {
  const out = each(a, b, Math.max);
  for (const level of LEVELS) {
    const more = (a[`${level}.timed`] ?? 0) - (b[`${level}.timed`] ?? 0);
    if (more) out[`${level}.ms`] = (more > 0 ? a : b)[`${level}.ms`] ?? 0;
  }
  return out;
}
/** what `a` has more than `b`; no time without a timed game */
export function beyond(a: Counts, b: Counts): Counts {
  const out = each(a, b, (m, n) => Math.max(0, m - n));
  for (const level of LEVELS) if (!out[`${level}.timed`]) delete out[`${level}.ms`];
  return out;
}
/** `a` has all that `b` has, figure by figure */
export const holds = (a: Counts, b: Counts): boolean => Object.entries(b).every(([key, n]) => (a[key] ?? 0) >= n);
export const isNone = (a: Counts): boolean => !Object.values(a).some(Boolean);

/** two lots of names: every name once, with the larger figures */
export function joinNamed(a: Named, b: Named): Named {
  const out = { ...a };
  for (const [name, counts] of Object.entries(b)) out[name] = out[name] ? larger(out[name], counts) : counts;
  return out;
}

/** the figures of a record as the game keeps it (src/state/stats.ts) */
export function countsOf({ bands, techs }: { bands: Bands; techs: Techs }): Counts {
  const out: Counts = {};
  for (const level of LEVELS) {
    const band = bands[level];
    if (!band) continue;
    const timed = timedOf(band);
    const figures = { solved: band.solves, alone: band.unassisted, timed: timed.solves, ms: timed.totalMs, before: band.totalMs };
    for (const figure of LEVEL_FIGURES) if (figures[figure] > 0) out[`${level}.${figure}`] = Math.round(figures[figure]);
  }
  for (const [tech, stat] of Object.entries(techs)) {
    if (stat?.unaided) out[`${tech}.own`] = stat.unaided;
    if (stat?.hinted) out[`${tech}.hint`] = stat.hinted;
  }
  return out;
}

/** the faster of two bests, where 0 is none */
const faster = (a: number, b: number) => (a && b ? Math.min(a, b) : a || b);

export const bestsOf = (bands: Bands): Bests =>
  Object.fromEntries(LEVELS.flatMap((level) => {
    const best: [number, number] = [Math.round(timedOf(bands[level]).bestMs), Math.round(bands[level]?.bestMs ?? 0)];
    return best.some(Boolean) ? [[level, best]] : [];
  }));

export function joinBests(a: Bests, b: Bests): Bests {
  const out = { ...a };
  for (const level of LEVELS) {
    const [mine, theirs] = [a[level], b[level]];
    if (theirs) out[level] = mine ? [faster(mine[0], theirs[0]), faster(mine[1], theirs[1])] : theirs;
  }
  return out;
}

/** the levels' records brought up to these figures, and to bests from elsewhere */
export function bandsWith(bands: Bands, all: Counts, bests: Bests): Bands {
  const out = { ...bands };
  for (const level of LEVELS) {
    const [solves, unassisted, timedSolves, ms, before] = LEVEL_FIGURES.map((figure) => all[`${level}.${figure}`] ?? 0);
    const [best, bestBefore] = bests[level] ?? [0, 0];
    if (!solves && !best && !bestBefore) continue;
    const mine = bands[level];
    const bestMs = faster(timedOf(mine).bestMs, best);
    out[level] = {
      solves,
      unassisted,
      bestMs: faster(mine?.bestMs ?? 0, bestBefore),
      totalMs: before,
      ...(timedSolves || bestMs ? { timed: { solves: timedSolves, bestMs, totalMs: ms } } : {})
    };
  }
  return out;
}

/** the techniques' records brought up to these figures */
export function techsWith(techs: Techs, all: Counts): Techs {
  const out = { ...techs };
  for (const tech of Object.keys(TECHS) as Tech[]) {
    const [unaided, hinted] = [all[`${tech}.own`] ?? 0, all[`${tech}.hint`] ?? 0];
    if (unaided || hinted) out[tech] = { unaided, hinted, lastUsed: techs[tech]?.lastUsed ?? '' };
  }
  return out;
}

// ---- as they are kept, and as they travel

/** "Easy.solved=3 X_WING.own=2", always in the same order */
export const countsText = (counts: Counts): string =>
  Object.entries(counts).filter(([, n]) => n).sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, n]) => `${key}=${n}`).join(' ');

/** the counts a text says, or null where it says none. A figure this version does not know is passed over */
export function readCounts(text: unknown): Counts | null {
  if (typeof text !== 'string') return null;
  const out: Counts = {};
  for (const word of text.split(' ').filter(Boolean)) {
    const [, key, n] = /^([A-Za-z0-9_]+\.[a-z]+)=(\d{1,16})$/.exec(word) ?? [];
    // (a figure too large to be kept as it stands would be written as another, and then not read)
    if (!key || !Number.isSafeInteger(Number(n))) return null;
    if (FIGURES.has(key) && Number(n)) out[key] = Number(n);
  }
  return out;
}

/** a name for counts: twelve letters and digits, made at random (src/state/history.ts); or thirteen, a base's */
export const isName = (name: string): boolean => /^[a-z0-9]{12,13}$/.test(name);
/** the name is of what a device had before counts had names */
export const isBase = (name: string): boolean => name.length === 13;

/**
 * The name of what a device had before counts had names: worked out from the
 * figures themselves, so that two copies of one phone give it the same name
 * and it is not counted twice. The times kept before 2.0.0 have stood still
 * since, so where there are any they alone are asked, and two copies that
 * were played on apart are still known. Where there are none, two such
 * copies cannot be told from two devices, and the question before a copy
 * comes in says so.
 */
export function baseName(counts: Counts, bests: Bests): string {
  const before = LEVELS.flatMap((level) => (counts[`${level}.before`] ? [`${level}=${counts[`${level}.before`]}/${bests[level]?.[1] ?? 0}`] : []));
  const text = before.join(' ') || countsText(counts);
  let [a, b] = [5381, 52711];
  for (let i = 0; i < text.length; i++) {
    a = (Math.imul(a, 1000003) + text.charCodeAt(i)) >>> 0;
    b = (Math.imul(b, 16777619) ^ text.charCodeAt(i)) >>> 0;
  }
  return (a.toString(36).padStart(7, '0') + b.toString(36).padStart(7, '0')).slice(-13);
}
