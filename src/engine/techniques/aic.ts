import { Grid, UNITS, bit, digitsOf, popcount, sees, cellName } from '../board';
import { Step, CellDigit, alternatingLinks } from '../steps';
import { tr } from '../text';

/**
 * Alternating Inference Chains (sudokuwiki.org/Alternating_Inference_Chains).
 *
 * Nodes are candidates (cell, digit). Strong links ("if OFF then ON"):
 * conjugate pairs (a digit with exactly two places in a unit) and bivalue
 * cells. Weak links ("if ON then OFF"): the same digit twice in one unit, or
 * two digits in the same cell.
 *
 * A chain that starts and ends with strong links proves that at least one of
 * its two end candidates is true, so any candidate that conflicts with BOTH
 * ends is eliminated. "Conflicts with" a candidate e in cell E means: lives
 * in E with a different digit, or is the same digit as e in a cell seeing E.
 * (Same-digit ends make this the familiar "sees both ends" rule.)
 */

const nid = (cell: number, digit: number) => cell * 9 + digit - 1;
const nCell = (id: number) => Math.floor(id / 9);
const nDigit = (id: number) => (id % 9) + 1;

interface NodeGraph {
  strong: Map<number, number[]>;
  candidates: number[]; // all node ids present in the grid
}

function buildGraph(g: Grid): NodeGraph {
  const strong = new Map<number, number[]>();
  const candidates: number[] = [];
  const add = (a: number, b: number) => {
    if (!strong.has(a)) strong.set(a, []);
    strong.get(a)!.push(b);
  };
  for (let c = 0; c < 81; c++) {
    if (g.values[c] !== 0) continue;
    const ds = digitsOf(g.cands[c]);
    for (const d of ds) candidates.push(nid(c, d));
    if (ds.length === 2) {
      add(nid(c, ds[0]), nid(c, ds[1]));
      add(nid(c, ds[1]), nid(c, ds[0]));
    }
  }
  for (const unit of UNITS) {
    for (let d = 1; d <= 9; d++) {
      const uc = unit.filter((c) => g.values[c] === 0 && g.cands[c] & bit(d));
      if (uc.length === 2) {
        add(nid(uc[0], d), nid(uc[1], d));
        add(nid(uc[1], d), nid(uc[0], d));
      }
    }
  }
  return { strong, candidates };
}

/** Node ids that conflict with (are weakly linked to) candidate `id`. */
function conflictsOf(g: Grid, id: number): Set<number> {
  const out = new Set<number>();
  const cell = nCell(id);
  const digit = nDigit(id);
  for (const d of digitsOf(g.cands[cell])) {
    if (d !== digit) out.add(nid(cell, d));
  }
  for (let c = 0; c < 81; c++) {
    if (c === cell || g.values[c] !== 0) continue;
    if (g.cands[c] & bit(digit) && sees(c, cell)) out.add(nid(c, digit));
  }
  return out;
}

export function findAic(g: Grid, maxNodes = 12): Step | null {
  return searchAic(g, 'chain', maxNodes);
}

/**
 * Nice Loops: the AIC search closed into a cycle.
 * - Continuous loop (perfect alternation): along every weak link exactly one
 *   endpoint is true — a same-cell weak link strips all OTHER candidates of
 *   that cell, a same-digit weak link strips the digit from outside cells
 *   seeing both endpoints.
 * - Discontinuous loop with two strong links at the start node: assuming the
 *   start candidate false forces it true, so it is PLACED.
 * (The double-weak discontinuity is the plain AIC elimination: the
 * candidate where the two weak links meet conflicts with both ends of the
 * chain between them. The chain search finds it, tried right after this one
 * and at the same price, ratings.ts.)
 */
export function findNiceLoop(g: Grid, maxNodes = 12): Step | null {
  return searchAic(g, 'loop', maxNodes);
}

/**
 * Depth first, as it always has, then breadth first where that finds
 * nothing (searchAicWide). The depth-first search keeps the chain it has
 * always found wherever it finds one, so no solve path that took a chain
 * before takes another now; where it found none, its budget had run out
 * before it had tried every start, or every chain was longer than its
 * limit, and HoDoKu's paths took a chain at 88 such positions of its
 * 2,472 (docs/hodoku-comparison-2026-12.md).
 */
function searchAic(g: Grid, mode: 'chain' | 'loop', maxNodes: number): Step | null {
  return searchAicDeep(g, mode, maxNodes) ?? searchAicWide(g, mode);
}

/** the depth-first search, from each start in the grid's order, the first chain it meets */
function searchAicDeep(g: Grid, mode: 'chain' | 'loop', maxNodes: number): Step | null {
  const { strong, candidates } = buildGraph(g);
  if (!strong.size) return null;
  let budget = 60000;

  const weakLinked = (a: number, b: number) =>
    nCell(a) === nCell(b)
      ? nDigit(a) !== nDigit(b)
      : nDigit(a) === nDigit(b) && sees(nCell(a), nCell(b));

  // weak successors of a node: same cell other digits + same digit in peers
  const weakNbrs = (id: number): number[] => {
    const cell = nCell(id);
    const digit = nDigit(id);
    const out: number[] = [];
    for (const d of digitsOf(g.cands[cell])) if (d !== digit) out.push(nid(cell, d));
    for (let c = 0; c < 81; c++) {
      if (c === cell || g.values[c] !== 0) continue;
      if (g.cands[c] & bit(digit) && sees(c, cell)) out.push(nid(c, digit));
    }
    return out;
  };

  for (const start of candidates) {
    if (!strong.has(start)) continue;
    const startConf = conflictsOf(g, start);

    const dfs = (path: number[], nextType: 'strong' | 'weak'): Step | null => {
      if (budget-- <= 0 || path.length > maxNodes) return null;
      const cur = path[path.length - 1];
      const start = path[0];

      if (mode === 'chain' && nextType === 'weak' && path.length >= 4) {
        // a strong link just ended the chain (odd link count) -> evaluate
        const endConf = conflictsOf(g, cur);
        const elims: CellDigit[] = [];
        for (const id of startConf) {
          if (!endConf.has(id) || path.includes(id)) continue;
          elims.push({ cell: nCell(id), digit: nDigit(id) });
        }
        if (elims.length) return chainStep(path, elims);
      }

      if (mode === 'loop' && path.length >= 4) {
        const lastWasStrong = nextType === 'weak';
        if (!lastWasStrong && (strong.get(cur) ?? []).includes(start)) {
          // weak entry + strong closure: single flaw at start -> start is TRUE
          return placedLoop(path);
        }
        if (lastWasStrong && weakLinked(cur, start) && path.length % 2 === 0) {
          // perfect alternation -> continuous loop eliminations
          const step = continuousLoop(g, path);
          if (step) return step;
        }
      }

      const nexts = nextType === 'strong' ? (strong.get(cur) ?? []) : weakNbrs(cur);
      for (const next of nexts) {
        if (path.includes(next)) continue;
        const res = dfs([...path, next], nextType === 'strong' ? 'weak' : 'strong');
        if (res) return res;
      }
      return null;
    };

    const res = dfs([start], 'strong');
    if (res) return res;
    if (budget <= 0) return null;
  }
  return null;
}

/** the AIC's step: a chain that starts and ends with strong links, and what conflicts with both its ends */
function chainStep(path: number[], elims: CellDigit[]): Step {
  const a = path[0];
  const b = path[path.length - 1];
  return {
    tech: 'AIC',
    truth: 'derived',
    labels: { primary: tr`the chain` },
    placements: [],
    eliminations: elims,
    primary: path.map((id) => ({ cell: nCell(id), digit: nDigit(id) })),
    links: alternatingLinks(path.map((id) => [{ cell: nCell(id), digit: nDigit(id) }])),
    // in words, the chain's notation left to Copy step (the
    // readability report's L2: one name in the panel, its title)
    description: tr`AIC: if ${cellName(nCell(a))} is not ${nDigit(a)}, the chain's links make its last candidate true: ${cellName(nCell(b))} is then ${nDigit(b)}. So one of the two is true, and a candidate that would make both false cannot be true.`
  };
}

/** a discontinuous Nice Loop closing with two strong links at its start, which is placed */
function placedLoop(path: number[]): Step {
  const start = path[0];
  return {
    tech: 'NICE_LOOP',
    truth: 'derived',
    labels: { primary: tr`the loop` },
    placements: [{ cell: nCell(start), digit: nDigit(start) }],
    eliminations: [],
    primary: path.map((id) => ({ cell: nCell(id), digit: nDigit(id) })),
    links: alternatingLinks(
      path.map((id) => [{ cell: nCell(id), digit: nDigit(id) }]),
      'strong'
    ),
    description: tr`Nice Loop: the loop ${path
      .map((id) => `${nDigit(id)}@${cellName(nCell(id))}`)
      .join(' → ')} closes with two strong links at ${nDigit(start)}@${cellName(nCell(start))}; denying it forces it, so it is placed.`
  };
}

/**
 * The same chains found breadth first, where the depth-first search found
 * none: its budget ran out before it had tried every start, or the only
 * chains are longer than its limit. From every start that has a strong
 * link, assumed false, it follows the links in turn, strong then weak, and
 * reaches each candidate by the shortest such chain. Of every chain found
 * it takes the one that removes the most, the shortest of those, and the
 * first in the grid's order of those: HoDoKu's own order for its chains
 * (SolutionStep.compareTo), docs/hodoku-comparison-2026-12.md. A chain
 * that would pass through one candidate twice is not taken.
 */
function searchAicWide(g: Grid, mode: 'chain' | 'loop', maxNodes = 40): Step | null {
  const { strong, candidates } = buildGraph(g);
  if (!strong.size) return null;
  const weak = new Map<number, number[]>();
  for (const id of candidates) weak.set(id, [...conflictsOf(g, id)]);
  const conflicts = new Map<number, Set<number>>();
  const conflictsOfId = (id: number) => {
    let c = conflicts.get(id);
    if (!c) conflicts.set(id, (c = conflictsOf(g, id)));
    return c;
  };
  const weakLinked = (a: number, b: number) => conflictsOfId(a).has(b);

  let best: { step: Step; removes: number; length: number } | null = null;
  const consider = (step: Step | null, length: number) => {
    if (!step) return;
    const removes = step.placements.length ? 1000 : step.eliminations.length;
    if (!best || removes > best.removes || (removes === best.removes && length < best.length)) best = { step, removes, length };
  };

  // a state is a candidate assumed false (2 id) or true (2 id + 1)
  const parent = new Int32Array(729 * 2);
  const depth = new Int32Array(729 * 2);
  for (const s of candidates) {
    if (!strong.has(s)) continue;
    parent.fill(-2);
    parent[s * 2] = -1;
    depth[s * 2] = 1;
    const queue = [s * 2];
    const pathTo = (state: number): number[] => {
      const out: number[] = [];
      for (let st = state; st !== -1; st = parent[st]) out.push(st >> 1);
      return out.reverse();
    };
    const simple = (path: number[]) => new Set(path).size === path.length;
    for (let q = 0; q < queue.length; q++) {
      const st = queue[q];
      const id = st >> 1;
      const on = st & 1;
      if (depth[st] >= maxNodes) continue;
      for (const next of on ? weak.get(id)! : (strong.get(id) ?? [])) {
        const ns = next * 2 + (on ? 0 : 1);
        if (parent[ns] !== -2) continue;
        parent[ns] = st;
        depth[ns] = depth[st] + 1;
        queue.push(ns);
        if (on) continue;
        // next is true, reached by a strong link
        if (mode === 'loop' && next === s) {
          // the start's denial forces it: the loop closes with two strong links at it
          const path = pathTo(st);
          if (path.length >= 4 && simple(path)) consider(placedLoop(path), path.length);
          continue;
        }
        const path = pathTo(ns);
        if (path.length < 4 || !simple(path)) continue;
        if (mode === 'chain') {
          const endConf = conflictsOfId(next);
          const inPath = new Set(path);
          const elims: CellDigit[] = [];
          for (const c of conflictsOfId(s)) if (endConf.has(c) && !inPath.has(c)) elims.push({ cell: nCell(c), digit: nDigit(c) });
          if (elims.length) consider(chainStep(path, elims), path.length);
        } else if (path.length % 2 === 0 && weakLinked(next, s)) {
          consider(continuousLoop(g, path), path.length);
        }
      }
    }
  }
  return (best as { step: Step } | null)?.step ?? null;
}

/** Rule-1 eliminations for a continuous multi-digit loop. */
function continuousLoop(g: Grid, path: number[]): Step | null {
  const inPath = new Set(path);
  const elims: CellDigit[] = [];
  const seen = new Set<string>();
  const add = (cell: number, digit: number) => {
    const key = `${cell}-${digit}`;
    if (!seen.has(key)) {
      seen.add(key);
      elims.push({ cell, digit });
    }
  };
  // links alternate strong, weak, ...; weak links sit at odd path indices
  // (link into path[i] for even i>=2) plus the closure
  for (let i = 1; i < path.length; i += 2) {
    const u = path[i];
    const v = path[(i + 1) % path.length];
    if (nCell(u) === nCell(v)) {
      // same-cell weak link: the cell is one of the two loop digits
      for (const d of digitsOf(g.cands[nCell(u)])) {
        if (d !== nDigit(u) && d !== nDigit(v)) add(nCell(u), d);
      }
    } else {
      // same-digit weak link: one endpoint is that digit
      const d = nDigit(u);
      for (let c = 0; c < 81; c++) {
        if (g.values[c] !== 0 || !(g.cands[c] & bit(d))) continue;
        if (inPath.has(nid(c, d))) continue;
        if (sees(c, nCell(u)) && sees(c, nCell(v))) add(c, d);
      }
    }
  }
  if (!elims.length) return null;
  return {
    tech: 'NICE_LOOP',
    truth: 'derived',
    labels: { primary: tr`the loop` },
    placements: [],
    eliminations: elims,
    primary: path.map((id) => ({ cell: nCell(id), digit: nDigit(id) })),
    links: alternatingLinks(
      path.map((id) => [{ cell: nCell(id), digit: nDigit(id) }]),
      'weak'
    ),
    description: tr`Nice Loop: the continuous loop ${path
      .map((id) => `${nDigit(id)}@${cellName(nCell(id))}`)
      .join(' → ')} alternates perfectly; every weak link has exactly one true side, clearing other candidates along it.`
  };
}
