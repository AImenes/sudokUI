/**
 * The chain trainer: the player builds a chain on the board one candidate
 * at a time, and the engine says what each link is and what the chain
 * proves so far (docs/chain-trainer.md). The reverse of the hint
 * renderer: there the engine writes the chain and the player reads it.
 *
 * The vocabulary is the AIC's. A strong link joins two candidates of which
 * at least one is true: the two candidates of a bivalue cell, or a
 * conjugate pair (a digit's only two places in a house). A weak link joins
 * two that cannot both be true: two candidates of one cell, or the same
 * digit in two cells that see each other. A chain alternates strong, weak,
 * strong... and a strong link may serve as a weak one. A chain that starts
 * and ends with a strong link proves that one of its two ends is true, so
 * every candidate that sees both ends is false.
 */
import { Grid, bit, popcount, sees, cellName } from './board';
import { CellDigit, ChainLink, Step, linkHouse } from './steps';
import { labelled, tr, unitName } from './text';

export type LinkKind = 'strong' | 'weak';

export interface Verdict {
  kind: LinkKind | null;
  /** why, in the technique's words */
  why: string;
}

export interface Chain {
  nodes: CellDigit[];
  /** links[i] joins nodes[i] and nodes[i + 1] */
  links: LinkKind[];
  /** the last node is the first again: a continuous loop */
  closed?: boolean;
}

export const EMPTY_CHAIN: Chain = { nodes: [], links: [] };

const same = (a: CellDigit, b: CellDigit) => a.cell === b.cell && a.digit === b.digit;
const isCand = (g: Grid, cd: CellDigit) => g.values[cd.cell] === 0 && !!(g.cands[cd.cell] & bit(cd.digit));

/**
 * What joins two candidates in this position, if anything. The messages
 * below quote the why after a colon, and a strong link's also at the start
 * of a sentence, which is why those begin with a cell name in every language.
 */
export function classifyLink(g: Grid, a: CellDigit, b: CellDigit): Verdict {
  if (same(a, b)) return { kind: null, why: tr`that is the same candidate` };
  if (!isCand(g, a) || !isCand(g, b)) return { kind: null, why: tr`that is not a candidate in this position` };
  if (a.cell === b.cell) {
    return popcount(g.cands[a.cell]) === 2
      ? { kind: 'strong', why: tr`${cellName(a.cell)} holds only ${a.digit} and ${b.digit}, so one of them is true` }
      : { kind: 'weak', why: tr`${a.digit} and ${b.digit} share ${cellName(a.cell)}, so they cannot both be true` };
  }
  if (a.digit !== b.digit) {
    return { kind: null, why: tr`${cellName(a.cell)} and ${cellName(b.cell)} hold different digits in different cells: no link` };
  }
  if (!sees(a.cell, b.cell)) {
    return { kind: null, why: tr`${cellName(a.cell)} and ${cellName(b.cell)} do not see each other: no link on ${a.digit}` };
  }
  // the house that makes the link, as a hint's link names it: a row or column before the box
  const conjugate = linkHouse(g, [a.cell, b.cell], a.digit, true);
  if (conjugate >= 0) {
    return { kind: 'strong', why: tr`${cellName(a.cell)} and ${cellName(b.cell)} are the only places for ${a.digit} in ${unitName(conjugate)}, so one of them is true` };
  }
  const shared = linkHouse(g, [a.cell, b.cell], a.digit, false);
  return { kind: 'weak', why: tr`${cellName(a.cell)} and ${cellName(b.cell)} see each other in ${unitName(shared)}, so they cannot both be ${a.digit}` };
}

/** the kind of link the chain needs next: strong at even positions */
export const needs = (chain: Chain): LinkKind => (chain.links.length % 2 === 0 ? 'strong' : 'weak');

export interface Extension {
  ok: boolean;
  chain: Chain;
  /** what happened, for the panel */
  message: string;
}

/** Try to add a candidate to the end of the chain. */
export function extend(g: Grid, chain: Chain, node: CellDigit): Extension {
  if (!isCand(g, node)) return { ok: false, chain, message: tr`${cellName(node.cell)} has no ${node.digit} to tap.` };
  if (chain.nodes.length === 0) {
    return {
      ok: true,
      chain: { nodes: [node], links: [] },
      message: tr`${node.digit} in ${cellName(node.cell)} starts the chain. Now tap a candidate strongly linked to it: the other candidate of a bivalue cell, or the digit's only other place in a row, column or box.`
    };
  }
  if (chain.closed) return { ok: false, chain, message: tr`The loop is closed. Apply what it proves, or clear it and start another.` };
  const closing = chain.nodes.length >= 3 && same(node, chain.nodes[0]);
  if (!closing && chain.nodes.some((n) => same(n, node))) {
    return { ok: false, chain, message: tr`${node.digit} in ${cellName(node.cell)} is already in the chain.` };
  }
  const last = chain.nodes[chain.nodes.length - 1];
  const v = classifyLink(g, last, node);
  if (!v.kind) return { ok: false, chain, message: tr`Not a link: ${v.why}.` };
  const need = needs(chain);
  if (need === 'strong' && v.kind === 'weak') {
    return {
      ok: false,
      chain,
      message: tr`Only a weak link: ${v.why}. The chain needs a strong link here (one of the two true): a bivalue cell or a conjugate pair.`
    };
  }
  if (closing && (chain.links.length + 1) % 2 === 1) {
    // only a strong link gets here (a weak one was refused above), so the why opens with a cell name
    return {
      ok: false,
      chain,
      message: tr`${v.why}, but a loop must alternate all the way round, so it closes on an even number of links; this would be link ${chain.links.length + 1}.`
    };
  }
  const next: Chain = { nodes: [...chain.nodes, node], links: [...chain.links, v.kind], closed: closing || undefined };
  const used = need === 'weak' && v.kind === 'strong' ? tr`Strong link, used as weak` : v.kind === 'strong' ? tr`Strong link` : tr`Weak link`;
  const loop = closing ? tr` The loop is closed: every weak link in it now works as a strong link too.` : '';
  return { ok: true, chain: next, message: `${labelled([used, v.why])}.${loop}` };
}

/** the candidates that could be tapped next, by the link they would make */
export function nextLinks(g: Grid, chain: Chain): { strong: CellDigit[]; weak: CellDigit[] } {
  const out = { strong: [] as CellDigit[], weak: [] as CellDigit[] };
  if (!chain.nodes.length || chain.closed) return out;
  const last = chain.nodes[chain.nodes.length - 1];
  const need = needs(chain);
  for (let cell = 0; cell < 81; cell++) {
    if (g.values[cell]) continue;
    for (let digit = 1; digit <= 9; digit++) {
      const c = { cell, digit };
      if (!(g.cands[cell] & bit(digit))) continue;
      const closing = chain.nodes.length >= 3 && same(c, chain.nodes[0]);
      if (!closing && chain.nodes.some((n) => same(n, c))) continue;
      const v = classifyLink(g, last, c);
      if (!v.kind) continue;
      if (closing && (chain.links.length + 1) % 2 === 1) continue;
      if (v.kind === 'strong') out.strong.push(c);
      else if (need === 'weak') out.weak.push(c);
    }
  }
  return out;
}

/** The chain read from its first candidate: what being false there forces. */
export function statement(chain: Chain): string {
  const { nodes, links } = chain;
  if (!links.length) return '';
  const parts: string[] = [tr`If the ${nodes[0].digit} in ${cellName(nodes[0].cell)} is false`];
  for (let i = 0; i < links.length; i++) {
    // at even links the previous node is false, so this one is true; at odd links the reverse
    const back = chain.closed && i === links.length - 1;
    const d = nodes[i + 1].digit;
    const c = cellName(nodes[i + 1].cell);
    const clause = i === 0 ? tr`then the ${d} in ${c} is true` : i % 2 === 0 ? tr`so the ${d} in ${c} is true` : tr`so the ${d} in ${c} is false`;
    parts.push(back ? tr`${clause} again, as assumed` : clause);
  }
  return parts.join(', ') + (chain.closed ? tr`: the loop holds whichever way round it is read.` : '.');
}

/** weakly linked: cannot both be true */
const weakTo = (c: CellDigit, n: CellDigit) =>
  !same(c, n) && ((c.cell === n.cell && c.digit !== n.digit) || (c.digit === n.digit && sees(c.cell, n.cell)));

/** What a chain that ends on a strong link removes: every candidate that sees both ends. */
export function conclusions(g: Grid, chain: Chain): CellDigit[] {
  const { nodes, links } = chain;
  if (chain.closed) return loopConclusions(g, chain);
  if (links.length < 1 || links.length % 2 === 0) return [];
  const a = nodes[0];
  const z = nodes[nodes.length - 1];
  const out: CellDigit[] = [];
  for (let cell = 0; cell < 81; cell++) {
    if (g.values[cell]) continue;
    for (let digit = 1; digit <= 9; digit++) {
      const c = { cell, digit };
      if (!(g.cands[cell] & bit(digit))) continue;
      if (nodes.some((n) => same(n, c))) continue;
      if (weakTo(c, a) && weakTo(c, z)) out.push(c);
    }
  }
  return out;
}

/**
 * A continuous loop: every weak link is a strong link too, so whatever
 * else could take a weak link's place is false: the other candidates of a
 * cell the link runs inside, or the digit in every cell that sees both
 * ends of a link between cells.
 */
function loopConclusions(g: Grid, chain: Chain): CellDigit[] {
  const { nodes, links } = chain;
  const out: CellDigit[] = [];
  const add = (c: CellDigit) => {
    if (!(g.cands[c.cell] & bit(c.digit)) || g.values[c.cell]) return;
    if (nodes.some((n) => same(n, c)) || out.some((o) => same(o, c))) return;
    out.push(c);
  };
  for (let i = 1; i < links.length; i += 2) {
    const a = nodes[i];
    const b = nodes[i + 1];
    if (a.cell === b.cell) {
      for (let d = 1; d <= 9; d++) if (d !== a.digit && d !== b.digit) add({ cell: a.cell, digit: d });
    } else {
      for (let cell = 0; cell < 81; cell++) if (cell !== a.cell && cell !== b.cell && sees(cell, a.cell) && sees(cell, b.cell)) add({ cell, digit: a.digit });
    }
  }
  return out;
}

export interface Drawing {
  /** mark the candidates that could be tapped next */
  suggest?: boolean;
  /** the practice goal: candidates to remove */
  goal?: CellDigit[];
}

/** The chain as a step, so the board draws it like a hint. */
export function chainStep(g: Grid, chain: Chain, opts: Drawing = {}): Step {
  const { nodes, links } = chain;
  const eliminations = conclusions(g, chain);
  const next = opts.suggest ? nextLinks(g, chain) : { strong: [], weak: [] };
  const suggested = [...next.strong, ...next.weak];
  // each link is drawn as the kind it is USED as, strong at the even links
  // and weak at the odd ones (docs/hint-drawing.md G8): solid into a true
  // node, dashed into a false one. A pair that is strong but used as a weak
  // link is dashed, and its sentence says so. A link between two cells names
  // the house that makes it (docs/hint-readability-2026-11.md M17): the
  // house whose only places for the digit they are, or where they see each
  // other; a link inside a cell keeps its own words
  const drawn: ChainLink[] = links.map((kind, i) => {
    const [a, b] = [nodes[i], nodes[i + 1]];
    const [d, e, p, q] = [a.digit, b.digit, cellName(a.cell), cellName(b.cell)];
    const u = a.cell === b.cell ? -1 : linkHouse(g, [a.cell, b.cell], d, kind === 'strong');
    const house = u < 0 ? null : unitName(u);
    const text = house
      ? i % 2 === 0
        ? tr`If the ${d} in ${p} is false, the ${e} in ${q} is true (strong link: they are the only ${d}s in ${house}).`
        : kind === 'strong'
          ? tr`If the ${d} in ${p} is true, the ${e} in ${q} is false (a strong link in ${house}, used here as a weak one).`
          : tr`If the ${d} in ${p} is true, the ${e} in ${q} is false (weak link: they see each other in ${house}).`
      : i % 2 === 0
        ? tr`If the ${d} in ${p} is false, the ${e} in ${q} is true (strong link).`
        : kind === 'strong'
          ? tr`If the ${d} in ${p} is true, the ${e} in ${q} is false (a strong link, used here as a weak one).`
          : tr`If the ${d} in ${p} is true, the ${e} in ${q} is false (weak link).`;
    return { from: [a], to: [b], strong: i % 2 === 0, text };
  });
  const allSameDigit = nodes.every((n) => n.digit === nodes[0].digit);
  const ends = links.length && links.length % 2 === 1;
  // the removed candidates, as a list after a colon
  const removed = () => eliminations.map((e) => tr`${e.digit} in ${cellName(e.cell)}`).join(', ');
  const verdict = !links.length
    ? ''
    : chain.closed
      ? eliminations.length
        ? tr` Every weak link in the loop is a strong link too, so what else could sit in its place is false: ${removed()}.`
        : tr` The loop holds, but nothing else sits on its weak links: it removes nothing.`
      : !ends
      ? tr` The chain ends on a weak link: add a strong link to finish it.`
      : eliminations.length
        ? tr` One of the two ends is true, so every candidate that sees both is false: ${removed()}.`
        : tr` One of the two ends is true, but no candidate sees both yet: keep going, or start elsewhere.`;
  // the goal still to reach: a candidate the chain has not yet removed and
  // the player has not already removed or solved some other way
  const goal = (opts.goal ?? []).filter((c) => isCand(g, c) && !eliminations.some((e) => same(e, c)));
  return {
    tech: chain.closed ? (allSameDigit ? 'X_CYCLES' : 'NICE_LOOP') : allSameDigit ? 'X_CHAIN' : 'AIC',
    placements: [],
    eliminations,
    primary: nodes,
    secondary: suggested.length ? suggested : undefined,
    fins: goal.length ? goal : undefined,
    labels: {
      primary: tr`your chain, read along the arrows`,
      secondary: tr`where you could go next: a candidate linked to the last one`,
      fins: tr`the goal: a candidate your chain should remove`
    },
    links: drawn,
    truth: 'derived',
    description: `${statement(chain)}${verdict}`.trim()
  };
}

/**
 * Whether the trainer can take a step's removal as its goal ("Build it
 * yourself" on the practice bar): the step is a chain of single
 * candidates, so the player can build it one tap at a time. A colouring's
 * weak ties say how its drawing argues, not what the chain is: its chain
 * is its clusters' ties, and a weak tie may join more than one candidate
 * (3D Medusa rule 3 joins a cell's two shades at once to what they remove),
 * so weak ties are left out. A step with sets (docs/hint-drawing-sets.md,
 * decision 21) is refused whatever its links: the trainer builds neither a
 * group, one node of several candidates, nor an almost locked set, whose
 * own link is strong only through the whole set, even where the links
 * between sets are single candidates (an ALS-XZ's restricted common, a
 * Death Blossom's).
 */
export function buildable(step: Step | null | undefined): boolean {
  if (step?.sets?.length) return false;
  const chain = (step?.links ?? []).filter((l) => !(l.undirected && !l.strong));
  return chain.length > 0 && chain.every((l) => l.from.length === 1 && l.to.length === 1);
}
