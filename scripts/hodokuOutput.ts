// Reading what HoDoKu writes, for comparing sudokUI with it
// (docs/hodoku-comparison-2026-12.md): the app's text export and the batch
// solver's file (/bs with /vp), HoDoKu's step names and prices, and
// HoDoKu's steps played into sudokUI's grid. Used by
// scripts/compare-hodoku.ts, scripts/hodoku-misses.ts and the tests that
// hold sudokUI's finders to HoDoKu's steps.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { setValue, bit, cellName, Grid } from '../src/engine/board';
import { TECHS, Tech, SOLVE_ORDER } from '../src/engine/ratings';
import type { Step } from '../src/engine/steps';

/**
 * HoDoKu's step names as it prints them in English (intl/SolutionType.properties):
 * the sudokUI technique each is, and HoDoKu's own price (Options.java
 * DEFAULT_SOLVER_STEPS, with SolutionType.getStepConfig's filing of the loop,
 * forcing, Kraken, dual and colouring variants). A name in parentheses has no
 * sudokUI technique of its own.
 */
export const HODOKU: Record<string, [string, number]> = {
  'Full House': ['FULL_HOUSE', 4],
  'Naked Single': ['NAKED_SINGLE', 4],
  'Hidden Single': ['HIDDEN_SINGLE', 14],
  'Locked Pair': ['LOCKED_PAIR', 40],
  'Locked Triple': ['LOCKED_TRIPLE', 60],
  'Locked Candidates': ['LOCKED_CANDIDATES_1', 50],
  'Locked Candidates Type 1 (Pointing)': ['LOCKED_CANDIDATES_1', 50],
  'Locked Candidates Type 2 (Claiming)': ['LOCKED_CANDIDATES_2', 50],
  'Naked Pair': ['NAKED_PAIR', 60],
  'Naked Triple': ['NAKED_TRIPLE', 80],
  'Hidden Pair': ['HIDDEN_PAIR', 70],
  'Hidden Triple': ['HIDDEN_TRIPLE', 100],
  'Naked Quadruple': ['NAKED_QUADRUPLE', 120],
  'Hidden Quadruple': ['HIDDEN_QUADRUPLE', 150],
  'X-Wing': ['X_WING', 140],
  Swordfish: ['SWORDFISH', 150],
  Jellyfish: ['JELLYFISH', 160],
  Squirmbag: ['SQUIRMBAG', 470],
  Whale: ['WHALE', 470],
  Leviathan: ['LEVIATHAN', 470],
  'Remote Pair': ['REMOTE_PAIR', 110],
  'Bivalue Universal Grave + 1': ['BUG_PLUS_1', 100],
  Skyscraper: ['SKYSCRAPER', 130],
  '2-String Kite': ['TWO_STRING_KITE', 150],
  'Dual 2-String Kite': ['TWO_STRING_KITE', 150],
  'Turbot Fish': ['TURBOT_FISH', 120],
  'Empty Rectangle': ['EMPTY_RECTANGLE', 120],
  'Dual Empty Rectangle': ['EMPTY_RECTANGLE', 120],
  'W-Wing': ['W_WING', 150],
  'XY-Wing': ['XY_WING', 160],
  'XYZ-Wing': ['XYZ_WING', 180],
  'Uniqueness Test 1': ['UNIQUENESS_1', 100],
  'Uniqueness Test 2': ['UNIQUENESS_2', 100],
  'Uniqueness Test 3': ['UNIQUENESS_3', 100],
  'Uniqueness Test 4': ['UNIQUENESS_4', 100],
  'Uniqueness Test 5': ['UNIQUENESS_5', 100],
  'Uniqueness Test 6': ['UNIQUENESS_6', 100],
  'Hidden Rectangle': ['HIDDEN_RECTANGLE', 100],
  'Avoidable Rectangle Type 1': ['AVOIDABLE_RECTANGLE_1', 100],
  'Avoidable Rectangle Type 2': ['AVOIDABLE_RECTANGLE_2', 100],
  'Finned X-Wing': ['FINNED_X_WING', 130],
  'Sashimi X-Wing': ['SASHIMI_X_WING', 150],
  'Finned Swordfish': ['FINNED_SWORDFISH', 200],
  'Sashimi Swordfish': ['SASHIMI_SWORDFISH', 240],
  'Finned Jellyfish': ['FINNED_JELLYFISH', 250],
  'Sashimi Jellyfish': ['SASHIMI_JELLYFISH', 260],
  'Finned Squirmbag': ['(Finned Squirmbag)', 470],
  'Sashimi Squirmbag': ['(Sashimi Squirmbag)', 470],
  'Finned Whale': ['(Finned Whale)', 470],
  'Sashimi Whale': ['(Sashimi Whale)', 470],
  'Finned Leviathan': ['(Finned Leviathan)', 470],
  'Sashimi Leviathan': ['(Sashimi Leviathan)', 470],
  'Sue de Coq': ['SUE_DE_COQ', 250],
  'Simple Colors': ['SIMPLE_COLORS', 150],
  'Simple Colors Trap': ['SIMPLE_COLORS', 150],
  'Simple Colors Wrap': ['SIMPLE_COLORS', 150],
  'Multi Colors': ['MULTI_COLORS', 200],
  'Multi Colors 1': ['MULTI_COLORS', 200],
  'Multi Colors 2': ['MULTI_COLORS', 200],
  'X-Chain': ['X_CHAIN', 260],
  'XY-Chain': ['XY_CHAIN', 260],
  'Nice Loop/AIC': ['NICE_LOOP', 280],
  'Continuous Nice Loop': ['NICE_LOOP', 280],
  'Discontinuous Nice Loop': ['NICE_LOOP', 280],
  AIC: ['AIC', 280],
  'Grouped Nice Loop/AIC': ['GROUPED_NICE_LOOP', 300],
  'Grouped Continuous Nice Loop': ['GROUPED_NICE_LOOP', 300],
  'Grouped Discontinuous Nice Loop': ['GROUPED_NICE_LOOP', 300],
  'Grouped AIC': ['AIC_GROUPED', 300],
  'Almost Locked Set XZ-Rule': ['ALS_XZ', 300],
  'Almost Locked Set XY-Wing': ['ALS_XY_WING', 320],
  'Almost Locked Set Chain': ['ALS_XY_CHAIN', 340],
  'Almost Locked Set XY-Chain': ['ALS_XY_CHAIN', 340],
  'Death Blossom': ['DEATH_BLOSSOM', 360],
  'Franken X-Wing': ['FRANKEN_X_WING', 300],
  'Franken Swordfish': ['FRANKEN_SWORDFISH', 350],
  'Franken Jellyfish': ['(Franken Jellyfish)', 370],
  'Franken Squirmbag': ['(Franken Squirmbag)', 470],
  'Franken Whale': ['(Franken Whale)', 470],
  'Franken Leviathan': ['(Franken Leviathan)', 470],
  'Finned Franken X-Wing': ['(Finned Franken X-Wing)', 390],
  'Finned Franken Swordfish': ['(Finned Franken Swordfish)', 410],
  'Finned Franken Jellyfish': ['(Finned Franken Jellyfish)', 430],
  'Finned Franken Squirmbag': ['(Finned Franken Squirmbag)', 470],
  'Finned Franken Whale': ['(Finned Franken Whale)', 470],
  'Finned Franken Leviathan': ['(Finned Franken Leviathan)', 470],
  'Mutant X-Wing': ['(Mutant X-Wing)', 450],
  'Mutant Swordfish': ['(Mutant Swordfish)', 450],
  'Mutant Jellyfish': ['(Mutant Jellyfish)', 450],
  'Mutant Squirmbag': ['(Mutant Squirmbag)', 470],
  'Mutant Whale': ['(Mutant Whale)', 470],
  'Mutant Leviathan': ['(Mutant Leviathan)', 470],
  'Finned Mutant X-Wing': ['(Finned Mutant X-Wing)', 470],
  'Finned Mutant Swordfish': ['(Finned Mutant Swordfish)', 470],
  'Finned Mutant Jellyfish': ['(Finned Mutant Jellyfish)', 470],
  'Finned Mutant Squirmbag': ['(Finned Mutant Squirmbag)', 470],
  'Finned Mutant Whale': ['(Finned Mutant Whale)', 470],
  'Finned Mutant Leviathan': ['(Finned Mutant Leviathan)', 470],
  'Kraken Fish': ['(Kraken Fish)', 500],
  'Kraken Fish Type 1': ['(Kraken Fish)', 500],
  'Kraken Fish Type 2': ['(Kraken Fish)', 500],
  'Template Set': ['(Template Set)', 10000],
  'Template Delete': ['(Template Delete)', 10000],
  'Forcing Chain': ['(Forcing Chain)', 500],
  'Forcing Chain Contradiction': ['(Forcing Chain)', 500],
  'Forcing Chain Verity': ['(Forcing Chain)', 500],
  'Forcing Net': ['FORCING_NET', 700],
  'Forcing Net Contradiction': ['FORCING_NET', 700],
  'Forcing Net Verity': ['FORCING_NET', 700],
  'Brute Force': ['BRUTE_FORCE', 10000],
  'Give Up': ['(Give Up)', 20000]
};
/** longest first, so "Finned Franken X-Wing" is not read as "Finned X-Wing" and so on */
export const NAMES = Object.keys(HODOKU).sort((a, b) => b.length - a.length);
/** HoDoKu's level names in English and German */
export const LEVEL_NAMES: Record<string, string> = {
  Easy: 'Easy',
  Medium: 'Medium',
  Hard: 'Hard',
  Unfair: 'Unfair',
  Extreme: 'Extreme',
  Leicht: 'Easy',
  Mittel: 'Medium',
  Schwer: 'Hard',
  Extrem: 'Extreme'
};

/**
 * HoDoKu files the Nice Loops and the AIC as one step (getStepConfig),
 * sudokUI as two at the same price (docs/rating-chains.md): for matching
 * paths they are one class.
 */
export const CLASS: Record<string, string> = {
  NICE_LOOP: 'Nice Loop/AIC',
  AIC: 'Nice Loop/AIC',
  GROUPED_NICE_LOOP: 'Grouped Nice Loop/AIC',
  AIC_GROUPED: 'Grouped Nice Loop/AIC'
};
export const cls = (t: string) => CLASS[t] ?? t;
export const SINGLES = new Set(['FULL_HOUSE', 'NAKED_SINGLE', 'HIDDEN_SINGLE']);
export const isTech = (t: string): t is Tech => Object.prototype.hasOwnProperty.call(TECHS, t);

/**
 * sudokUI techniques on by default that HoDoKu does not rate with by
 * default: left out, the solve order is HoDoKu's own default set as near as
 * sudokUI has it (its Finned Franken fish are missing).
 */
export const NOT_HODOKU_DEFAULT: Tech[] = [
  'CHUTE_REMOTE_PAIR',
  'WXYZ_WING',
  'EXTENDED_RECTANGLE',
  'MEDUSA_3D',
  'X_CYCLES',
  'GROUPED_X_CYCLES',
  'AIC_ALS',
  'DEATH_BLOSSOM',
  'FIREWORKS',
  'TRIDAGON',
  'ALIGNED_PAIR_EXCLUSION',
  'EXOCET',
  'PATTERN_OVERLAY'
];
export const HODOKU_ORDER = SOLVE_ORDER.filter((t) => !NOT_HODOKU_DEFAULT.includes(t));

export interface Effects {
  place: string[];
  elim: string[];
}
export interface HStep extends Effects {
  raw: string;
  name: string;
  tech: string;
  score: number;
  /** the effects could not be read: the step still counts its price */
  unread?: boolean;
}
export interface Puzzle {
  label: string;
  line?: number;
  level: string;
  score: number;
  /** HoDoKu's own marks: bf (needed guessing), td (templates), gu (gave up) */
  marks: string[];
  givens: string;
  steps: HStep[];
  unparsed: string[];
}

/** HoDoKu's compressed cells: "r27c7" is r2c7 and r7c7; "r6c7,r9c9" two cells */
export function expandCells(spec: string): string[] {
  const out: string[] = [];
  for (const part of spec.split(',')) {
    const m = part.trim().match(/^r(\d+)c(\d+)$/);
    if (!m) throw new Error(`cells not read: ${spec}`);
    for (const r of m[1]) for (const c of m[2]) out.push(`r${r}c${c}`);
  }
  return out;
}

export function parseEffects(text: string): Effects {
  const place: string[] = [];
  const elim: string[] = [];
  for (const item of text.split(/,\s+/)) {
    const m = item.trim().match(/^(.*?)(<>|=)(\d+)$/);
    if (!m) throw new Error(`effect not read: ${item}`);
    for (const cell of expandCells(m[1])) for (const d of m[3]) (m[2] === '=' ? place : elim).push(`${cell}${m[2]}${d}`);
  }
  return { place, elim };
}

/** one step line, or null when no step name of HoDoKu's starts it */
export function parseStep(line: string): HStep | null {
  const name = NAMES.find((n) => line.startsWith(n) && /^($|[\s:])/.test(line.slice(n.length)));
  if (!name) return null;
  const [tech, score] = HODOKU[name];
  const arrow = line.lastIndexOf('=>');
  const colon = line.indexOf(':');
  const text = arrow >= 0 ? line.slice(arrow + 2).trim() : colon >= 0 ? line.slice(colon + 1).trim() : '';
  if (!text) return { raw: line, name, tech, score, place: [], elim: [], unread: tech !== '(Give Up)' };
  try {
    return { raw: line, name, tech, score, ...parseEffects(text) };
  } catch {
    return { raw: line, name, tech, score, place: [], elim: [], unread: true };
  }
}

export const BATCH_HEAD = /^([.0-9]{81})\s.*?#(\d+)\s+(\S+)\s+\((\d+)\)((?:\s+[a-z]+)*)\s*$/;

export function parseHodoku(text: string): Puzzle[] {
  const lines = text.split(/\r?\n/);
  const batch = lines.some((l) => BATCH_HEAD.test(l.trim()));
  const puzzles: Puzzle[] = [];
  let cur: Puzzle | null = null;
  if (batch) {
    for (const raw of lines) {
      const head = raw.trim().match(BATCH_HEAD);
      if (head && !raw.startsWith(' ')) {
        cur = {
          label: `#${head[2]}`,
          line: Number(head[2]),
          level: LEVEL_NAMES[head[3]] ?? head[3],
          score: Number(head[4]),
          marks: head[5].trim() ? head[5].trim().split(/\s+/) : [],
          givens: head[1].replace(/0/g, '.'),
          steps: [],
          unparsed: []
        };
        puzzles.push(cur);
        continue;
      }
      if (!cur || !raw.trim()) continue;
      // a step: three spaces in; a forcing chain's own chains follow it two spaces in
      if (!raw.startsWith('   ')) continue;
      const step = parseStep(raw.trim());
      if (step) cur.steps.push(step);
      else cur.unparsed.push(raw.trim());
    }
    return puzzles;
  }
  let mode: 'none' | 'givens' | 'grid' | 'steps' = 'none';
  for (const raw of lines) {
    const line = raw.trim();
    const head = line.match(/^(?:Hodoku \()?(Easy|Medium|Hard|Unfair|Extreme) (\d+)\)?$/);
    if (head) {
      cur = { label: line, level: head[1], score: Number(head[2]), marks: [], givens: '', steps: [], unparsed: [] };
      puzzles.push(cur);
      mode = 'none';
      continue;
    }
    if (!cur) continue;
    if (line === 'Givens:') {
      mode = 'givens';
      continue;
    }
    if (mode === 'givens' && /^[.0-9]{81}$/.test(line)) {
      cur.givens = line.replace(/0/g, '.');
      mode = 'steps';
      continue;
    }
    if (line === 'Initial state:' || line === 'Solution:') {
      mode = 'grid';
      continue;
    }
    if (mode === 'grid') {
      if (line === '' || /^[.|:'\-+0-9 ]+$/.test(line)) continue;
      mode = 'steps';
    }
    if (mode !== 'steps' || line === '' || line === 'Solution') continue;
    const step = parseStep(line);
    if (step) cur.steps.push(step);
    else cur.unparsed.push(line);
  }
  return puzzles;
}

export const cellIndex = (s: string) => (Number(s[1]) - 1) * 9 + Number(s[3]) - 1;
export const effectsOf = (s: Step): Effects => ({
  place: s.placements.map((p) => `${cellName(p.cell)}=${p.digit}`),
  elim: s.eliminations.map((e) => `${cellName(e.cell)}<>${e.digit}`)
});
const key = (e: Effects) => JSON.stringify([[...new Set(e.place)].sort(), [...new Set(e.elim)].sort()]);
export const sameEffects = (a: Effects, b: Effects) => key(a) === key(b);

/** HoDoKu's step in sudokUI's grid, each removal and placement checked against the solution */
export function applyHodoku(g: Grid, h: HStep, solution: Grid): string | null {
  if (h.unread) return `effects not read: ${h.raw}`;
  for (const e of h.elim) {
    const c = cellIndex(e);
    const d = Number(e.slice(-1));
    if (solution.values[c] === d) return `HoDoKu removes ${e}, the solution's digit`;
    g.cands[c] &= ~bit(d);
  }
  for (const p of h.place) {
    const c = cellIndex(p);
    const d = Number(p.slice(-1));
    if (solution.values[c] !== d) return `HoDoKu places ${p}, not the solution's digit`;
    if (g.values[c] === 0) setValue(g, c, d);
  }
  return null;
}

/** a HoDoKu output file, read as it is or, ending in .gz, uncompressed */
export function readHodokuFile(path: string): Puzzle[] {
  const text = path.endsWith('.gz') ? gunzipSync(readFileSync(path)).toString('utf8') : readFileSync(path, 'utf8');
  return parseHodoku(text);
}

/** sudokUI's techniques that are HoDoKu's technique (one, or the Nice Loop and the AIC together) */
export const familyOf = (tech: string): Tech[] => (Object.keys(TECHS) as Tech[]).filter((t) => cls(t) === cls(tech));
