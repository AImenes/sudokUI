import { Grid, UNITS, bit, digitsOf, sees, rowOf, colOf, cellName, cellNames } from '../board';
import { Step, CellDigit, ChainSet, alternatingLinks, groupSet } from '../steps';
import { collectAls, alsSet } from './als';
import type { Als } from './als';
import { tr } from '../text';

/**
 * AIC with Groups (sudokuwiki.org/AIC_with_Groups) and Grouped Nice Loops.
 *
 * The AIC node set is extended with GROUP nodes: the 2–3 candidates of one
 * digit in a box∕line intersection, true when any of its cells holds the
 * digit. Links:
 * - strong, same digit: a unit's candidates for the digit split exactly into
 *   two disjoint nodes (cell–cell is the classic conjugate pair);
 * - strong, same cell: the two candidates of a bivalue cell;
 * - weak, same digit: two disjoint nodes with full mutual visibility;
 * - weak, same cell: two candidates of one cell (candidate nodes only —
 *   a group being true fixes no single cell, so it carries no cross-digit
 *   inference).
 *
 * ALS augmentation (sudokuwiki.org/AIC_with_ALSs): an Almost Locked Set
 * contributes one node per digit ("the digit is somewhere in the set").
 * Removing one digit from an ALS locks it and places every other digit, so
 * any two digit-nodes of the same ALS are STRONGLY linked; externally the
 * nodes weak-link exactly like groups (full visibility, same digit).
 *
 * Chains (strong ends): at least one end is true → candidates conflicting
 * with both ends fall. A group or ALS end's conflicts are the digit's
 * candidates in cells seeing all of the node's cells.
 *
 * Loops: continuous loops eliminate along every weak link (same-cell links
 * strip the cell's other candidates, same-digit links clear outside cells
 * seeing both nodes); a double-strong discontinuity at the start makes the
 * start node true — a candidate is placed, a group confines the digit.
 */

interface GNode {
  cells: number[];
  digit: number;
  /** index of the ALS this node belongs to, for ALS-augmented chains */
  als?: number;
}

/**
 * A chain's nodes, as the candidates its arrows join, and its sets
 * (docs/hint-drawing-sets.md, Data): each group node and each almost locked
 * set of two or more cells on the path, once, in order of first
 * appearance, the almost locked sets lettered A, B, ...; and each node's
 * set, none for a lone candidate or a node of a one-cell set, which is the
 * bivalue cell it is. A loop passes through groups only, so it has no
 * `alses`.
 */
function chainOf(
  g: Grid,
  nodes: GNode[],
  path: number[],
  alses: Als[] = []
): { ends: CellDigit[][]; sets: ChainSet[]; setOf: (number | undefined)[] } {
  const sets: ChainSet[] = [];
  const index = new Map<string, number>();
  let letters = 0;
  const setOf = path.map((n) => {
    const node = nodes[n];
    const als = node.als === undefined ? undefined : alses[node.als];
    if ((als?.cells ?? node.cells).length < 2) return undefined;
    // a group is its node; an almost locked set is every node of its digits
    const key = als ? `als ${node.als}` : `group ${n}`;
    if (!index.has(key)) {
      index.set(key, sets.length);
      sets.push(als ? alsSet(g, als, String.fromCharCode(65 + letters++)) : groupSet(node.cells, node.digit));
    }
    return index.get(key);
  });
  const ends = path.map((n) => nodes[n].cells.map((cell) => ({ cell, digit: nodes[n].digit })));
  return { ends, sets, setOf };
}

/** AIC with Groups: a chain through at least one group node, no almost locked set */
export function findGroupedAic(g: Grid, maxNodes = 10): Step | null {
  return search(g, 'chain', maxNodes, false);
}

/**
 * AIC with ALSs: a chain through at least one almost locked set (groups
 * may take part too). The search is the grouped one with the sets' nodes
 * added; it reports only chains that use a set, since one without is an
 * AIC with Groups, which is tried long before (ratings.ts).
 */
export function findAlsAic(g: Grid, maxNodes = 10): Step | null {
  return search(g, 'chain', maxNodes, true);
}

export function findGroupedNiceLoop(g: Grid, maxNodes = 10): Step | null {
  return search(g, 'loop', maxNodes, false);
}

/**
 * Depth first, as it always has, then, for the grouped chains and loops,
 * breadth first where that finds nothing (searchWide, below): the plain
 * chains' rule (searchAic, aic.ts). HoDoKu's paths took a grouped chain at
 * 62 positions of its 2,472 where the depth-first search found none
 * (docs/hodoku-comparison-2026-12.md). The chains with sets are left as
 * they were: HoDoKu's default steps have none to measure them by.
 */
function search(g: Grid, mode: 'chain' | 'loop', maxNodes: number, withAls: boolean): Step | null {
  return searchFrom(g, mode, maxNodes, withAls, false) ?? (withAls ? null : searchFrom(g, mode, maxNodes, withAls, true));
}

/** the nodes and links, then the depth-first search, or with wide the breadth-first one */
function searchFrom(g: Grid, mode: 'chain' | 'loop', maxNodes: number, withAls: boolean, wide: boolean): Step | null {
  // ---- nodes ----
  const nodes: GNode[] = [];
  const candId = new Map<number, number>(); // cell*9+digit-1 -> node id
  for (let c = 0; c < 81; c++) {
    if (g.values[c] !== 0) continue;
    for (const d of digitsOf(g.cands[c])) {
      candId.set(c * 9 + d - 1, nodes.length);
      nodes.push({ cells: [c], digit: d });
    }
  }
  const firstGroup = nodes.length;
  for (let d = 1; d <= 9; d++) {
    const mask = bit(d);
    for (let b = 0; b < 9; b++) {
      const inBox = UNITS[18 + b].filter((c) => g.values[c] === 0 && g.cands[c] & mask);
      for (const lineOf of [rowOf, colOf]) {
        const byLine = new Map<number, number[]>();
        for (const c of inBox) {
          const l = lineOf(c);
          if (!byLine.has(l)) byLine.set(l, []);
          byLine.get(l)!.push(c);
        }
        for (const seg of byLine.values()) {
          if (seg.length >= 2) nodes.push({ cells: seg, digit: d });
        }
      }
    }
  }
  // ALS digit-nodes (chain mode only): one node per digit of each ALS,
  // internally strong-linked pairwise
  const alsPairs: [number, number][] = [];
  const alses = withAls ? collectAls(g, 3, 90) : [];
  if (withAls) {
    for (let a = 0; a < alses.length; a++) {
      const ids: number[] = [];
      for (const d of digitsOf(alses[a].mask)) {
        const cells = alses[a].cells.filter((c) => g.cands[c] & bit(d));
        if (!cells.length) continue;
        ids.push(nodes.length);
        nodes.push({ cells, digit: d, als: a });
      }
      for (let x = 0; x < ids.length; x++) {
        for (let y = x + 1; y < ids.length; y++) alsPairs.push([ids[x], ids[y]]);
      }
    }
  }
  // no groups (or, with sets, no set) -> nothing this search may report
  if (withAls ? alses.length === 0 : firstGroup === nodes.length) return null;

  const disjoint = (a: GNode, b: GNode) => !a.cells.some((c) => b.cells.includes(c));
  const sameDigitWeak = (a: GNode, b: GNode) =>
    a.digit === b.digit &&
    disjoint(a, b) &&
    a.cells.every((ca) => b.cells.every((cb) => sees(ca, cb)));
  const weakLinked = (a: GNode, b: GNode) => {
    if (a.digit === b.digit) return sameDigitWeak(a, b);
    return (
      a.cells.length === 1 && b.cells.length === 1 && a.cells[0] === b.cells[0]
    );
  };

  // ---- strong links ----
  const strong = new Map<number, number[]>();
  const addStrong = (i: number, j: number) => {
    if (!strong.has(i)) strong.set(i, []);
    if (!strong.has(j)) strong.set(j, []);
    strong.get(i)!.push(j);
    strong.get(j)!.push(i);
  };
  for (let c = 0; c < 81; c++) {
    if (g.values[c] !== 0) continue;
    const ds = digitsOf(g.cands[c]);
    if (ds.length === 2) {
      addStrong(candId.get(c * 9 + ds[0] - 1)!, candId.get(c * 9 + ds[1] - 1)!);
    }
  }
  for (const [x, y] of alsPairs) addStrong(x, y);
  for (let d = 1; d <= 9; d++) {
    const mask = bit(d);
    const digitNodes: number[] = [];
    for (let n = 0; n < nodes.length; n++) {
      if (nodes[n].digit === d && nodes[n].als === undefined) digitNodes.push(n);
    }
    for (const unit of UNITS) {
      const uc = unit.filter((c) => g.values[c] === 0 && g.cands[c] & mask);
      if (uc.length < 2) continue;
      const inUnit = digitNodes.filter((n) => nodes[n].cells.every((c) => unit.includes(c)));
      for (let x = 0; x < inUnit.length; x++) {
        for (let y = x + 1; y < inUnit.length; y++) {
          const A = nodes[inUnit[x]];
          const B = nodes[inUnit[y]];
          if (!disjoint(A, B)) continue;
          if (A.cells.length + B.cells.length !== uc.length) continue;
          // cell–cell conjugates belong to plain AIC; require a group somewhere
          addStrong(inUnit[x], inUnit[y]);
        }
      }
    }
  }
  if (!strong.size) return null;

  /** candidates conflicting with a node being true */
  const conflictsOf = (n: number): Set<number> => {
    const out = new Set<number>(); // encoded cell*9+digit-1
    const node = nodes[n];
    if (node.cells.length === 1) {
      const cell = node.cells[0];
      for (const d of digitsOf(g.cands[cell])) {
        if (d !== node.digit) out.add(cell * 9 + d - 1);
      }
    }
    for (let c = 0; c < 81; c++) {
      if (g.values[c] !== 0 || node.cells.includes(c)) continue;
      if (!(g.cands[c] & bit(node.digit))) continue;
      if (node.cells.every((nc) => sees(c, nc))) out.add(c * 9 + node.digit - 1);
    }
    return out;
  };

  const coveredByPath = (path: number[], cell: number, digit: number) =>
    path.some((p) => nodes[p].digit === digit && nodes[p].cells.includes(cell));

  const overlapsPath = (path: number[], n: number) =>
    path.some((p) => nodes[p].digit === nodes[n].digit && !disjoint(nodes[p], nodes[n]));

  const label = (n: number) =>
    `${nodes[n].digit}@${nodes[n].cells.length === 1 ? cellName(nodes[n].cells[0]) : `[${cellNames(nodes[n].cells)}]`}`;

  const chainStep = (path: number[], elims: CellDigit[], alsInPath: boolean): Step => {
    const chain = path.map(label).join(' → ');
    const { ends, sets, setOf } = chainOf(g, nodes, path, alses);
    // A bivalue cell can be a one-cell ALS even when it has no drawn set.
    const multipleAls = alsInPath && new Set(path.map(p => nodes[p].als).filter(a => a !== undefined)).size > 1;
    return {
      tech: alsInPath ? 'AIC_ALS' : 'AIC_GROUPED',
      truth: 'derived',
      placements: [],
      eliminations: elims,
      primary: path.flatMap((n) =>
        nodes[n].cells.map((cell) => ({ cell, digit: nodes[n].digit }))
      ),
      links: alternatingLinks(ends, undefined, setOf),
      ...(sets.length > 0 && { sets }),
      description: alsInPath
        ? multipleAls
          ? tr`AIC with ALSs: ${chain}. At least one end is true, so candidates conflicting with both ends are removed.`
          : tr`AIC with an ALS: ${chain}. At least one end is true, so candidates conflicting with both ends are removed.`
        : tr`Grouped AIC: ${chain}; at least one end is true, so candidates conflicting with both ends are removed.`
    };
  };

  let budget = 40000;

  const weakCache = new Map<number, number[]>();
  const weakNbrs = (n: number): number[] => {
    const cached = weakCache.get(n);
    if (cached) return cached;
    const out: number[] = [];
    for (let m = 0; m < nodes.length; m++) {
      if (m !== n && weakLinked(nodes[n], nodes[m])) out.push(m);
    }
    weakCache.set(n, out);
    return out;
  };

  if (wide) return searchWide();

  /**
   * The same chains found breadth first (the plain chains' searchAicWide,
   * aic.ts): from every start that has a strong link, assumed false, each
   * node is reached by the shortest chain, and by the shortest that holds a
   * group, which is the one this search may report. Of every chain found
   * it takes the one that removes the most, the shortest of those, and the
   * first in the nodes' order of those. A chain whose nodes of one digit
   * share a cell is not taken.
   */
  function searchWide(maxLength = 40): Step | null {
    const N = nodes.length;
    const isGroup = (n: number) => nodes[n].cells.length > 1;
    // a state: node, true (1) or false (0), and whether the chain to it holds a group
    const stateOf = (n: number, on: number, group: number) => (n * 2 + on) * 2 + group;
    const parent = new Int32Array(N * 4);
    const depth = new Int32Array(N * 4);
    const pathTo = (state: number): number[] => {
      const out: number[] = [];
      for (let st = state; st !== -1; st = parent[st]) out.push(st >> 2);
      return out.reverse();
    };
    const valid = (path: number[]) => {
      for (let i = 0; i < path.length; i++)
        for (let j = i + 1; j < path.length; j++) {
          if (path[i] === path[j]) return false;
          if (nodes[path[i]].digit === nodes[path[j]].digit && !disjoint(nodes[path[i]], nodes[path[j]])) return false;
        }
      return true;
    };
    let best: { step: Step; removes: number; length: number } | null = null;
    const consider = (step: Step | null, length: number) => {
      if (!step) return;
      const removes = step.placements.length ? 1000 : step.eliminations.length;
      if (!best || removes > best.removes || (removes === best.removes && length < best.length)) best = { step, removes, length };
    };
    for (let start = 0; start < N; start++) {
      if (!strong.has(start)) continue;
      const startConf = mode === 'chain' ? conflictsOf(start) : null;
      parent.fill(-2);
      const root = stateOf(start, 0, isGroup(start) ? 1 : 0);
      parent[root] = -1;
      depth[root] = 1;
      const queue = [root];
      for (let q = 0; q < queue.length; q++) {
        const st = queue[q];
        const n = st >> 2;
        const on = (st >> 1) & 1;
        const group = st & 1;
        if (depth[st] >= maxLength) continue;
        for (const next of on ? weakNbrs(n) : (strong.get(n) ?? [])) {
          const ns = stateOf(next, on ? 0 : 1, group || isGroup(next) ? 1 : 0);
          if (parent[ns] !== -2) continue;
          parent[ns] = st;
          depth[ns] = depth[st] + 1;
          queue.push(ns);
          if (on || !(ns & 1)) continue;
          // next is true, reached by a strong link, on a chain that holds a group
          if (mode === 'loop' && next === start) {
            const path = pathTo(st);
            if (path.length >= 4 && valid(path) && path.some(isGroup)) consider(loopRule2(g, nodes, path), path.length);
            continue;
          }
          const path = pathTo(ns);
          if (path.length < 4 || !valid(path)) continue;
          if (mode === 'chain') {
            const endConf = conflictsOf(next);
            const elims: CellDigit[] = [];
            for (const id of startConf!) {
              if (!endConf.has(id)) continue;
              const cell = Math.floor(id / 9);
              const digit = (id % 9) + 1;
              if (!coveredByPath(path, cell, digit)) elims.push({ cell, digit });
            }
            if (elims.length) consider(chainStep(path, elims, false), path.length);
          } else if (path.length % 2 === 0 && weakLinked(nodes[next], nodes[start])) {
            consider(loopRule1(g, nodes, path, coveredByPath), path.length);
          }
        }
      }
    }
    return (best as { step: Step } | null)?.step ?? null;
  }

  for (let start = 0; start < nodes.length; start++) {
    if (!strong.has(start)) continue;
    const startConf = mode === 'chain' ? conflictsOf(start) : null;

    const dfs = (path: number[], nextType: 'strong' | 'weak'): Step | null => {
      if (budget-- <= 0 || path.length > maxNodes) return null;
      const cur = path[path.length - 1];
      const groupInPath = path.some((p) => nodes[p].cells.length > 1);

      const alsInPath = path.some((p) => nodes[p].als !== undefined);
      if (mode === 'chain' && nextType === 'weak' && path.length >= 4 && (withAls ? alsInPath : groupInPath)) {
        const endConf = conflictsOf(cur);
        const elims: CellDigit[] = [];
        for (const id of startConf!) {
          if (!endConf.has(id)) continue;
          const cell = Math.floor(id / 9);
          const digit = (id % 9) + 1;
          if (coveredByPath(path, cell, digit)) continue;
          elims.push({ cell, digit });
        }
        if (elims.length) return chainStep(path, elims, alsInPath);
      }

      if (mode === 'loop' && path.length >= 4 && groupInPath) {
        const lastWasStrong = nextType === 'weak';
        if (!lastWasStrong && (strong.get(cur) ?? []).includes(path[0])) {
          const step = loopRule2(g, nodes, path);
          if (step) return step;
        }
        if (
          lastWasStrong &&
          weakLinked(nodes[cur], nodes[path[0]]) &&
          path.length % 2 === 0
        ) {
          const step = loopRule1(g, nodes, path, coveredByPath);
          if (step) return step;
        }
      }

      const nexts = nextType === 'strong' ? (strong.get(cur) ?? []) : weakNbrs(cur);
      for (const next of nexts) {
        if (path.includes(next) || overlapsPath(path, next)) continue;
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

/** double-strong discontinuity at the start: the start node is TRUE */
function loopRule2(g: Grid, nodes: GNode[], path: number[]): Step | null {
  const start = nodes[path[0]];
  const { ends, sets, setOf } = chainOf(g, nodes, path);
  // in words, the loop's notation left to Copy step (the readability report's L3)
  const d = start.digit;
  if (start.cells.length === 1) {
    return {
      tech: 'GROUPED_NICE_LOOP',
      truth: 'derived',
      labels: { primary: tr`the loop, with grouped nodes` },
      placements: [{ cell: start.cells[0], digit: start.digit }],
      eliminations: [],
      primary: path.flatMap((n) => nodes[n].cells.map((cell) => ({ cell, digit: nodes[n].digit }))),
      links: alternatingLinks(ends, 'strong', setOf),
      ...(sets.length > 0 && { sets }),
      description: tr`Grouped Nice Loop: if ${cellName(start.cells[0])} is not ${d}, the loop's links lead back round and make it ${d}, so ${cellName(start.cells[0])} is ${d}.`
    };
  }
  const inPath = new Set(path.flatMap((n) => nodes[n].cells.map((c) => c * 9 + nodes[n].digit - 1)));
  const elims: CellDigit[] = [];
  for (let c = 0; c < 81; c++) {
    if (g.values[c] !== 0 || !(g.cands[c] & bit(start.digit))) continue;
    if (inPath.has(c * 9 + start.digit - 1)) continue;
    if (start.cells.every((sc) => sees(c, sc))) elims.push({ cell: c, digit: start.digit });
  }
  if (!elims.length) return null;
  return {
    tech: 'GROUPED_NICE_LOOP',
    truth: 'derived',
    labels: { primary: tr`the loop, with grouped nodes` },
    placements: [],
    eliminations: elims,
    primary: path.flatMap((n) => nodes[n].cells.map((cell) => ({ cell, digit: nodes[n].digit }))),
    links: alternatingLinks(ends, 'strong', setOf),
    ...(sets.length > 0 && { sets }),
    description: tr`Grouped Nice Loop: if none of ${cellNames(start.cells)} is ${d}, the loop's links lead back round and make one of them ${d}, so one of them is ${d}, and no other cell that sees all of them can be ${d}.`
  };
}

/** continuous loop: eliminate along every weak link */
function loopRule1(
  g: Grid,
  nodes: GNode[],
  path: number[],
  coveredByPath: (path: number[], cell: number, digit: number) => boolean
): Step | null {
  const elims: CellDigit[] = [];
  const seen = new Set<string>();
  const add = (cell: number, digit: number) => {
    const key = `${cell}-${digit}`;
    if (!seen.has(key)) {
      seen.add(key);
      elims.push({ cell, digit });
    }
  };
  for (let i = 1; i < path.length; i += 2) {
    const U = nodes[path[i]];
    const V = nodes[path[(i + 1) % path.length]];
    if (U.digit !== V.digit) {
      // same-cell weak link between two candidates of one cell
      const cell = U.cells[0];
      for (const d of digitsOf(g.cands[cell])) {
        if (d !== U.digit && d !== V.digit) add(cell, d);
      }
    } else {
      const d = U.digit;
      for (let c = 0; c < 81; c++) {
        if (g.values[c] !== 0 || !(g.cands[c] & bit(d))) continue;
        if (coveredByPath(path, c, d)) continue;
        if (U.cells.every((u) => sees(c, u)) && V.cells.every((v) => sees(c, v))) add(c, d);
      }
    }
  }
  if (!elims.length) return null;
  const { ends, sets, setOf } = chainOf(g, nodes, path);
  const start = nodes[path[0]];
  return {
    tech: 'GROUPED_NICE_LOOP',
    truth: 'derived',
    labels: { primary: tr`the loop, with grouped nodes` },
    placements: [],
    eliminations: elims,
    primary: path.flatMap((n) => nodes[n].cells.map((cell) => ({ cell, digit: nodes[n].digit }))),
    links: alternatingLinks(ends, 'weak', setOf),
    ...(sets.length > 0 && { sets }),
    // one lead line in words, the loop's notation left to Copy step (the readability report's L3)
    description:
      start.cells.length === 1
        ? tr`Grouped Nice Loop: this loop of strong and weak links in turn starts and ends at ${cellName(start.cells[0])}, so it holds whichever way round it is read: each weak link has exactly one true end, and a candidate that would make both ends of one false cannot be true.`
        : tr`Grouped Nice Loop: this loop of strong and weak links in turn starts and ends at the group ${cellNames(start.cells)}, so it holds whichever way round it is read: each weak link has exactly one true end, and a candidate that would make both ends of one false cannot be true.`
  };
}
