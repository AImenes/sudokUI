// How often the full solver used a technique: the share of generated puzzles whose
// solve path uses the technique at least once (docs/frequency.md).
// scripts/refresh-frequency.ts measures it afresh on every core and
// replaces the figures (last on 1 December 2026, after the AIC was filed
// with the Nice Loops); scripts/measure-frequency.ts and hunt-examples.ts
// add their own counts to the stored ones.
//
// The numbers describe the puzzles sudokUI generates, not sudoku at large:
// a collection of hand-picked hard puzzles would look very different.
import data from './frequency.json';
import { fill, type LearnString } from './learnStrings';
import { Tech, TECHS } from '../engine/ratings';

export interface Frequency {
  /** generated puzzles rated */
  sample: number;
  /** puzzles whose path used the technique; only techniques in the solve order */
  counts: Partial<Record<Tech, number>>;
}

export const FREQUENCY = data as Frequency;

// Keep exact counts at the extremes. Rounding 99.9% to 100% would
// claim every puzzle was observed, and zero is not a future rate bound.
export type FrequencyParts =
  | { kind: 'count'; count: number; sample: number }
  | { kind: 'every' }
  | { kind: 'share'; percent: number }
  | { kind: 'oneIn'; n: number };

/** null means there is no measurement, distinct from a measured zero. */
export function frequencyParts(tech: Tech, f: Frequency = FREQUENCY): FrequencyParts | null {
  const { sample } = f;
  const count = f.counts[tech];
  if (count === undefined || sample === 0) return null;
  if (count === sample) return { kind: 'every' };
  const share = count / sample;
  const percent = Math.round(share * 100);
  if (count <= 1 || percent === 100) return { kind: 'count', count, sample };
  if (share >= 0.1) return { kind: 'share', percent };
  return { kind: 'oneIn', n: roundedNumber(1 / share) };
}

/** two significant digits, as a number */
function roundedNumber(n: number): number {
  const step = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1));
  return Math.round(n / step) * step;
}

// The app and Learn use separate translation dictionaries. Use the same
// phrases and number formatter in the guide, hints and practice list.
type Translate = (key: LearnString, vars?: Record<string, string | number>) => string;
const englishNumber = (n: number) => n.toLocaleString('en');

function label(p: FrequencyParts | null, t: Translate, num: (n: number) => string): string {
  if (!p) return t('Not measured');
  if (p.kind === 'count') return t('{count} of {sample} puzzles', { count: num(p.count), sample: num(p.sample) });
  if (p.kind === 'every') return t('all puzzles in this sample');
  if (p.kind === 'share') return t('{p}% of puzzles', { p: p.percent });
  return t('1 in {n} puzzles', { n: num(p.n) });
}

/** Compact label for a table or list with a shared explanation of the sample. */
export function frequencyLabel(tech: Tech, f: Frequency = FREQUENCY, t: Translate = fill, num = englishNumber): string {
  return label(frequencyParts(tech, f), t, num);
}

/** A standalone observation, with the exact count behind any rounded figures. */
export function frequencySummary(tech: Tech, t: Translate, num: (n: number) => string, f: Frequency = FREQUENCY): string {
  const p = frequencyParts(tech, f);
  if (!p) return t('Not measured');
  const sample = num(f.sample);
  if (p.kind === 'every') {
    return t('With its full technique order, sudokUI used this technique in all {sample} puzzles in the sample.', { sample });
  }
  const count = num(f.counts[tech]!);
  if (p.kind === 'count') {
    return t('With its full technique order, sudokUI used this technique in {count} of {sample} generated puzzles.', { count, sample });
  }
  return t('With its full technique order, sudokUI used this technique in {count} of {sample} generated puzzles (about {freq}).', {
    count, sample, freq: label(p, t, num)
  });
}

/** Share of sampled puzzles where the technique was used, or -1 if unmeasured. */
export function share(tech: Tech, f: Frequency = FREQUENCY): number {
  const n = f.counts[tech];
  return n === undefined || f.sample === 0 ? -1 : n / f.sample;
}

/** Share of puzzles times the sudokUI value, counting each technique at most once per puzzle. */
export function worth(tech: Tech, f: Frequency = FREQUENCY): number {
  return share(tech, f) * TECHS[tech].score;
}

/** the techniques most worth learning first, ties in solver order */
export function byWorth(techs: readonly Tech[], f: Frequency = FREQUENCY): Tech[] {
  return [...techs].sort((a, b) => worth(b, f) - worth(a, f) || TECHS[a].index - TECHS[b].index);
}
