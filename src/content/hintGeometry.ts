// Where a hint's arrows go (docs/hint-drawing.md, G9-G14), shared by every
// board that draws one: the app's (src/ui/Grid.tsx) and the Learn
// diagrams' (src/content/boardSvg.ts). Pure geometry: a board says where
// its candidates sit and how big a mark is, and gets back, for every link,
// either nothing (a link inside one cell, G12), a quiet tie, or an arrow
// with its path, its head and where its walk number goes. Each board paints
// the result in its own colours.
//
// The rules, in the spirit of HoDoKu's drawings, with what we changed noted:
// - an arrow is straight, from just outside its start mark to just outside
//   its target, with a head at the target only (G9);
// - it bends only when another mark of the same hint lies on its line, into
//   one gentle arc to the side that clears those marks, checked along the
//   whole curve, or, when marks beside both ends box it in, a curve with a
//   bend off each end (G10; HoDoKu always bends left by a fixed amount and
//   never checks); unrelated candidates and digits are crossed straight,
//   readable through the halo the board draws, and cut out of the line,
//   but an arrow of one digit keeps a mark's radius off the other
//   candidates of its digit the board shows, which it would seem to stop
//   at, softly, after the marks and the other arrows;
// - two links between the same two nodes are drawn side by side, not on top
//   of each other, and so are two links joined at the same two candidates,
//   apart from end to end with two heads where they bend too; a link
//   between other nodes than an earlier one's is joined elsewhere than at
//   the same two candidates where its nodes allow, but never by a line that
//   runs past those two, along the earlier one;
// - a group node is joined at its member nearest the other end (a centroid
//   can fall in a cell that is not one of its members), where the ray
//   towards the other end leaves that member's mark, a "one of these"
//   square's exactly;
// - a group's bar (docs/hint-drawing-sets.md, decisions 2 and 4) runs in
//   the glyph-free gutter beside its members, on the side that crosses the
//   least and bends the fewest straight arrows, and every arrow, start dot
//   and walk number keeps off it, an arrow passing only beside the member
//   it is anchored at, so no arrow runs between a group's members, or
//   beside its target where the bar runs along that target's rim and the
//   arrow comes in square-on; an arrow the bars or the tabs push onto
//   another, where without them the two are apart, is drawn again to keep
//   off the other arrows near its ends too;
// - an almost locked set (decisions 5-7) is a tight tile in each of its
//   cells, round that cell's candidates, which arrows cross as they cross
//   bands, with a lettered tab on a free place of the cell, inside or
//   beside the tile and never nearer another set's tile, which every
//   arrow, start dot and walk number keeps off, and no arrow for a link
//   between two of its digits (G12); a cell in two sets carries the
//   smaller set's tile and the other's outline dashed inside it;
// - a Death Blossom's tie from a stem's candidate to a petal's
//   (decision 15) is drawn as a colouring's weak tie (below), but where
//   its two candidates share a row or a column it runs along it, bending
//   only round what lies on it, when that keeps clear and is shorter,
//   counting what the digits it crosses cut out of it twice; and it
//   crosses another tie only where the crossing shows, never under a digit,
//   and as seldom as the drawings it tries allow, a crossing ranked before
//   its length (never the whole search for it: a phone's second);
// - the first node of each branch carries the start marker (G14), beside
//   its mark: after a switch inside the start cell, the first drawn arrow
//   leaves from the second node, not the first.
// A colouring (docs/hint-drawing-colouring.md) draws its ties and its weak
// ties in different frames, so each is laid out without the other:
// - a tie is a quiet line, straight unless another mark its cluster's frame
//   draws, or another candidate of its digit the board shows, lies on it;
//   then it bends round it as an arrow would, with no head, so it never
//   seems to join that candidate, and leaves an end it shares with another
//   tie at a clear angle off that tie, crossing it nowhere further on, so
//   the two never read as one line; a bend off each end runs beside no
//   other tie, and no bend crosses one twice;
// - a weak tie is an arrow with no head and no start marker, bent like
//   one, which also keeps off the other candidates of its digit the board
//   shows, so it never seems to join a third, and off the end of another
//   weak tie into its cell, so two of them come in apart; two into one
//   candidate that cross before it are drawn again, apart; boxed in at an
//   end by the marks beside its candidate, it comes in from a free side;
//   inside one cell it is four corner brackets round the cell;
// - a bend of either keeps off the grid lines, box lines first, where its
//   line would merge with theirs, and off the board's edge.
import type { CellDigit, ChainLink, Step } from '../engine/steps';
import { insideSet } from '../engine/steps';
import { alsClash } from '../engine/truth';
import { MARK } from './hintPalette';

export interface Point {
  x: number;
  y: number;
}

/** what a board tells the geometry about itself */
export interface Layout {
  /** the centre of a candidate's mark */
  centre(cd: CellDigit): Point;
  /** a mark's outer radius */
  r: number;
  /** a mark's outer radius where it is larger than `r` (a placement's outer ring, a "one of these" square's corners) */
  radiusOf?(cd: CellDigit): number;
  /**
   * how far a mark reaches from its centre along a direction (a unit
   * vector), where that is not its radius: a "one of these" square, 13 on
   * its axes and 15.5 at its corners (docs/hint-drawing-sets.md, decision
   * 4). An arrow's end and a start dot sit that far out, so they keep the
   * same gap off a square as off a disc at every angle
   */
  reach?(cd: CellDigit, dir: Point): number;
  /**
   * a digit is drawn at its place in its cell, cut out of the arrows (G11):
   * a head, a start dot and a walk number keep off it. Absent, a head is
   * steered off no digit, a start dot keeps off every place of its cell,
   * and a walk number takes every place for an empty one
   */
  shown?(cd: CellDigit): boolean;
  /** a cell holds a solved digit, drawn large in its middle, which a walk number keeps off */
  solved?(cell: number): boolean;
  /** a cell's size; the other sizes are fractions of it */
  cell: number;
  /** the grid's area: an arc stays inside it, and a cell's square is found from it */
  bounds: { x0: number; y0: number; x1: number; y1: number };
}

export type ArrowShape =
  /** a link inside one cell, or between two digits of one set: no arrow (G12) */
  | { kind: 'none'; link: number }
  /**
   * a conjugate pair or a bivalue cell in a colouring: a quiet line from end
   * to end, straight unless another mark of its frame, or another candidate
   * of its digit, lies on it (`trace`: points along it)
   */
  | { kind: 'tie'; link: number; d: string; trace: Point[] }
  | {
      kind: 'arrow';
      link: number;
      /** the shaft, ending where the head begins */
      d: string;
      /** the head, a filled triangle whose tip is just outside the target; none for a weak tie */
      head: Point[];
      strong: boolean;
      /** where the shaft starts */
      tail: Point;
      /** the middle of the shaft, where the walk's number goes */
      mid: Point;
      /** points along the shaft and the head, for what must keep clear of it */
      trace: Point[];
      /** a colouring's weak tie: no head, no start marker, its two ends alike */
      undirected?: true;
    }
  /**
   * a colouring's weak tie inside one cell: four corner brackets round the
   * cell, in the arrows' ink, the walk's number on a clear corner
   */
  | {
      kind: 'cell';
      link: number;
      cell: number;
      /** the four L-shapes */
      d: string;
      /** points along them, for what must keep clear of them */
      trace: Point[];
      /** each bracket's corner, upper left first and round the clock: where the walk's number may go */
      corners: Point[];
    };

/** the sizes, as fractions of a cell (docs/hint-drawing.md, Colours and sizes) */
export const SIZES = {
  /** a mark's outer radius */
  r: 0.13,
  /** the room between a mark's rim and an arrow's end */
  gap: 0.03,
  /** the shaft, and its halo's extra width */
  stroke: 0.03,
  halo: 0.02,
  /** the head's length and width */
  headLength: 0.14,
  headWidth: 0.11,
  /** an arrow passing closer than this to another mark's rim must bend */
  clearance: 0.05,
  /** the bulge of an arc, tried from the smallest */
  bulges: [0.22, 0.32, 0.45, 0.6, 0.8, 1.0],
  /** how far apart two links between the same nodes are drawn */
  pair: 0.09,
  /** the start marker's radius, and the most it is drawn at: a small
   *  board enlarges it (src/ui/styles.css), and the Learn diagrams draw it so */
  dot: 0.045,
  dotLarge: 0.063,
  /** a walk number's badge radius, and the most a small board enlarges it */
  badge: 0.1,
  badgeLarge: 0.16,
  /** corner brackets: each corner's inset from the cell's edge, and its arms' length at most */
  bracketInset: 0.055,
  bracketArm: 0.1,
  /**
   * how far a bracket's arm keeps from the middle of each candidate's place
   * in its cell: on a small board, the bracket's halo (half width 0.03)
   * off a mark's disc (0.13), and its stroke (0.02) off a shade's keyline
   * (0.15), with a little more; the bottom row of places sits nearer the
   * cell's edge than the top row, so the bottom corners' arms are shorter
   */
  bracketClear: 0.18,
  /**
   * the room a colouring's walk number keeps from another beyond their two
   * radii at the largest size a number is drawn: their outlines in the
   * board's colour (0.016 each) and a gap between them that shows (0.05)
   */
  badgeGap: 0.08,
  /** how near a grid line a weak tie's or a tie's bend may run along it */
  gridLine: 0.08,
  /**
   * how far round the member an arrow is anchored at its group's own bar is
   * no obstacle, beyond the gap and the bar's half width: a little more than
   * a "one of these" square's reach on its axes (docs/hint-drawing-sets.md,
   * decision 4), so the arrow can leave the member on the bar's side
   */
  barFree: 0.14
};

const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a: Point, k: number): Point => ({ x: a.x * k, y: a.y * k });
const len = (a: Point) => Math.hypot(a.x, a.y);
const unit = (a: Point): Point => {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l };
};
/** a quarter turn to the left on the screen (y down) */
const perp = (a: Point): Point => ({ x: a.y, y: -a.x });
const f = (n: number) => n.toFixed(1);

const key = (cd: CellDigit) => `${cd.cell}:${cd.digit}`;
const sameNode = (a: CellDigit[], b: CellDigit[]) =>
  a.length === b.length && a.every((cd) => b.some((o) => o.cell === cd.cell && o.digit === cd.digit));
const shareACell = (a: CellDigit[], b: CellDigit[]) => a.some((cd) => b.some((o) => o.cell === cd.cell));
const digitsOf = (node: CellDigit[]) => [...new Set(node.map((cd) => cd.digit))].sort().join(',');

/** the middle of a node's candidates */
function centroidOf(node: CellDigit[], layout: Layout): Point {
  const ps = node.map((cd) => layout.centre(cd));
  return { x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length };
}

/** a candidate's mark radius on this board */
const radius = (layout: Layout, cd: CellDigit) => layout.radiusOf?.(cd) ?? layout.r;

/** how far a candidate's mark reaches from its centre along a direction: its radius, or a square's exact reach */
const reachAt = (layout: Layout, cd: CellDigit, dir: Point) => (layout.reach ? layout.reach(cd, dir) : radius(layout, cd));

/**
 * How far a "one of these" square reaches from its centre along a
 * direction (a unit vector): a rounded square of half side `half` and
 * corner radius `corner`, so on the app's board 13 along its axes and 15.5
 * at its corners (docs/hint-drawing-sets.md, decision 4)
 */
export function squareReach(dir: Point, half: number, corner: number): number {
  const [ax, ay] = [Math.abs(dir.x), Math.abs(dir.y)];
  const edge = half / Math.max(ax, ay);
  // the ray leaves by a straight side, short of the rounding
  if (Math.min(ax, ay) * edge <= half - corner) return edge;
  // or by a corner's arc, round a centre `half - corner` in from both sides
  const c = half - corner;
  const along = (ax + ay) * c;
  return along + Math.sqrt(along * along - 2 * c * c + corner * corner);
}

/** the member a node is joined at: its candidate, or a group's member nearest `towards` */
function memberOf(node: CellDigit[], layout: Layout, towards?: Point): CellDigit {
  if (node.length === 1 || !towards) return node[0];
  let best = node[0];
  for (const cd of node) if (len(sub(layout.centre(cd), towards)) < len(sub(layout.centre(best), towards))) best = cd;
  return best;
}

/** the point a node is joined at: its candidate, or a group's member nearest `towards` */
export function anchorOf(node: CellDigit[], layout: Layout, towards?: Point): Point {
  if (node.length > 1 && !towards) return centroidOf(node, layout);
  return layout.centre(memberOf(node, layout, towards));
}

/** where a link's ends lie, straight: the candidates it joins, a group's member nearest the other end, and their centres */
function straightEnds(l: ChainLink, layout: Layout): { fromCd: CellDigit; toCd: CellDigit; a: Point; b: Point } {
  const fromCd = memberOf(l.from, layout, centroidOf(l.to, layout));
  const toCd = memberOf(l.to, layout, layout.centre(fromCd));
  return { fromCd, toCd, a: layout.centre(fromCd), b: layout.centre(toCd) };
}

/** the two nodes a link joins, in either direction */
const pairKeyOf = (l: ChainLink) => {
  const a = l.from.map(key).sort().join('+');
  const b = l.to.map(key).sort().join('+');
  return a < b ? `${a}|${b}` : `${b}|${a}`;
};
/** the two candidates a line joins, in either direction */
const endsKeyOf = (x: CellDigit, y: CellDigit) => (key(x) < key(y) ? `${key(x)}~${key(y)}` : `${key(y)}~${key(x)}`);

/**
 * Where each of a hint's links has its ends, straight (straightEnds); but a
 * link between other nodes than an earlier link's that would be joined at
 * the same two candidates (two sets that share cells, each joined at the
 * same member) is joined instead at the nearest two of its members no
 * earlier link between other nodes is joined at, so the two are never drawn
 * as one arrow carrying two walk numbers. Where its nodes have no such two
 * (two links joined at the same candidates as each other's), it keeps its
 * ends, and the arrows draw the two side by side
 */
function linkEnds(links: ChainLink[], layout: Layout): ReturnType<typeof straightEnds>[] {
  // the nodes of the first link joined at each two candidates
  const first = new Map<string, string>();
  return links.map((l) => {
    const ends = straightEnds(l, layout);
    if (silent(l)) return ends;
    const nodes = pairKeyOf(l);
    const taken = (x: CellDigit, y: CellDigit) => (first.get(endsKeyOf(x, y)) ?? nodes) !== nodes;
    let out = ends;
    if (taken(ends.fromCd, ends.toCd)) {
      let near: { fromCd: CellDigit; toCd: CellDigit; d: number } | undefined;
      // (two that would run past one of the taken two, along the earlier
      // link's line, do not part them: the two are drawn side by side)
      const past = (x: CellDigit, y: CellDigit) =>
        [ends.fromCd, ends.toCd].some((t) => key(t) !== key(x) && key(t) !== key(y) && distToSegment(layout.centre(t), layout.centre(x), layout.centre(y)) < radius(layout, t));
      for (const fromCd of l.from)
        for (const toCd of l.to) {
          if (key(fromCd) === key(toCd) || taken(fromCd, toCd) || past(fromCd, toCd)) continue;
          const d = len(sub(layout.centre(toCd), layout.centre(fromCd)));
          if (!near || d < near.d - 1e-9) near = { fromCd, toCd, d };
        }
      if (near) out = { fromCd: near.fromCd, toCd: near.toCd, a: layout.centre(near.fromCd), b: layout.centre(near.toCd) };
    }
    if (!first.has(endsKeyOf(out.fromCd, out.toCd))) first.set(endsKeyOf(out.fromCd, out.toCd), nodes);
    return out;
  });
}

/**
 * A group's bar (docs/hint-drawing-sets.md, decision 2): a straight line in
 * the glyph-free gutter beside the members, from the first member's centre
 * to the last's, moved MARK.groupBar off their line to one side
 */
export interface GroupBar {
  /** the group, an index into Step.sets */
  set: number;
  /** its members, in order along it */
  members: CellDigit[];
  /** its two ends */
  a: Point;
  b: Point;
}

/**
 * An almost locked set's tile in one of its cells (docs/hint-drawing-sets.md,
 * decision 5): the rectangle round the centres of the cell's candidates,
 * MARK.tile out, its outer edge kept MARK.tileMargin inside the cell; its
 * corners are MARK.tileRadius round, its outline drawn inwards
 */
export interface SetTile {
  /** the set, an index into Step.sets */
  set: number;
  cell: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** a set's letter tab on one of its tiles (decision 7): centred on a free candidate place of the tile's cell */
export interface SetTab {
  /** the set, an index into Step.sets */
  set: number;
  cell: number;
  letter: string;
  p: Point;
}

/**
 * A hint's groups and sets as the board draws them, worked out once from
 * the full view (G14), as the arrows are: its groups' bars, and its almost
 * locked sets' tiles and letter tabs, a tile and a tab for each cell of
 * each set
 */
export interface SetShapes {
  bars: GroupBar[];
  tiles: SetTile[];
  tabs: SetTab[];
}

/**
 * What a set's tabs keep off besides the marks, the bars and each other,
 * once the board has them (docs/hint-drawing-sets.md, decision 7): the
 * arrows' heads, the start dots and the walk numbers; and, where a place
 * allows it, the arrows' lines (`lines`), as far as an arrow keeps off a
 * tab, so that no arrow bends for one
 */
export interface TabAvoid {
  shapes?: ArrowShape[];
  dots?: Point[];
  badges?: Point[];
  lines?: boolean;
}

/**
 * what a group's bar costs on a side where it lies under a head that comes
 * in square-on over it (alongRim), and for each tile of an almost locked set
 * it runs through (groupBars): a little, more than the edge band's 10 and
 * far less than a mark it touches (100)
 */
const SQUARE_ON = 20;
const ACROSS_TILE = 20;

/** half a bar's width, at the widest it is drawn (a board under 330 CSS px), for what keeps off it */
const barHalf = (layout: Layout) => (MARK.groupBarStrokeTiny * layout.cell) / 2;

/**
 * A group's bar as obstacles for a line anchored at some candidates: the
 * whole bar, or, where one of them is its member, the stretches of it
 * beyond SIZES.barFree, the gap and the bar's half width from that member,
 * so a line can leave the member it is anchored at across its own bar
 * (decision 4), and nowhere else; and as far from each of `beside`, a
 * line's target along whose mark's rim the bar runs, the line coming
 * square-on to it (alongRim)
 */
function barStretches(bar: GroupBar, anchors: CellDigit[], layout: Layout, beside: CellDigit[] = []): Obstacle[] {
  const r = barHalf(layout);
  const free = (SIZES.barFree + SIZES.gap) * layout.cell + r;
  const ab = sub(bar.b, bar.a);
  const l2 = ab.x * ab.x + ab.y * ab.y || 1;
  let pieces: [number, number][] = [[0, 1]];
  for (const cd of [...anchors.filter((x) => bar.members.some((m) => key(m) === key(x))), ...beside]) {
    // the stretch within `free` of the member: |a + t (b - a) - m| < free
    const am = sub(bar.a, layout.centre(cd));
    const mid = (am.x * ab.x + am.y * ab.y) / l2;
    const disc = mid * mid - (am.x * am.x + am.y * am.y - free * free) / l2;
    if (disc <= 0) continue;
    const [t0, t1] = [-mid - Math.sqrt(disc), -mid + Math.sqrt(disc)];
    pieces = pieces.flatMap(([u, v]): [number, number][] => [
      [u, Math.min(v, t0)],
      [Math.max(u, t1), v]
    ]);
    pieces = pieces.filter(([u, v]) => v > u);
  }
  return pieces.map(([u, v]) => ({ p: add(bar.a, mul(ab, u)), q: add(bar.a, mul(ab, v)), r }));
}

/**
 * Whether another group's bar runs along the rim of the mark a line ends
 * at: its centre line within the mark's radius and the bar's half width
 * (in the gutter between two rows of a cell's places it lies 13 from the
 * row it does not join). A line that comes into the mark square-on to it
 * (squareTo) ends its head against the bar as against the rim, seeming to
 * join no other, and may cross it there as it may its own bar beside its
 * member (decision 4)
 */
function alongRim(bar: GroupBar, target: CellDigit, layout: Layout): boolean {
  return !bar.members.some((m) => key(m) === key(target)) && distToSegment(layout.centre(target), bar.a, bar.b) <= radius(layout, target) + barHalf(layout);
}

/** whether a line whose head points along `dir` comes square-on to a bar: within 60 degrees of straight across it */
function squareTo(bar: GroupBar, dir: Point): boolean {
  const along = unit(sub(bar.b, bar.a));
  return Math.abs(dir.x * along.x + dir.y * along.y) <= 0.5;
}

/**
 * The bars of a hint's groups (docs/hint-drawing-sets.md, decision 2), each
 * on the side of its members that crosses the least, scored as the design
 * gives it: 1000 for each digit the board shows that the bar would cross
 * (a candidate that is not a member, unmarked), 100 for each other mark of
 * the hint it would touch (within its radius, the keyline and the bar's
 * half width), 100 for each bar placed before it that it would touch, 500
 * for each straight arrow of the hint it would cross away from the member
 * the arrow is anchored at, 10 for running in an edge band (above members
 * in the top row of their cells' places, below the bottom row, and the
 * outer columns likewise), 1 for each solved digit it passes behind (cut
 * out by the digits, as the arrows are). A bar that bends no arrow only
 * because it runs along the rim of an arrow's target, the head coming in
 * square-on (alongRim), still lies under that head, and one that runs
 * through another set's tile (`tiles`, the almost locked sets') pushes the
 * set's letter tab out of it: each costs SQUARE_ON or ACROSS_TILE, a little,
 * so such a side loses to one that does neither where the two are
 * otherwise alike (review round 3 of phase 4, docs/hint-drawing-p4-round3.md).
 * The least wins; of two alike, below, or to the right. `marks` are the
 * candidates the full view marks
 */
function groupBars(step: Step, layout: Layout, marks: CellDigit[], tiles: SetTile[] = []): GroupBar[] {
  const sets = step.sets ?? [];
  if (!sets.some((set) => set.kind === 'group')) return [];
  const c = layout.cell;
  const gap = SIZES.gap * c;
  const r = barHalf(layout);
  const marked = new Set(marks.map(key));
  // the hint's arrows, straight, from just outside their marks, with their
  // heads and the candidates they are anchored at
  const links = step.links ?? [];
  const ends = linkEnds(links, layout);
  const arrows = links
    .flatMap((l, i) => (!l.undirected && !silent(l) ? [ends[i]] : []))
    .map(({ fromCd, toCd, a, b }) => {
      const u = unit(sub(b, a));
      const tail = add(a, mul(u, reachAt(layout, fromCd, u) + gap));
      const tip = sub(b, mul(u, reachAt(layout, toCd, mul(u, -1)) + gap));
      const head = len(sub(tip, tail)) > SIZES.headLength * c * 1.4 ? headAt(tip, u, layout) : [];
      return { anchors: [fromCd, toCd], target: toCd, u, tail, tip, head };
    });
  // whether the bar a-b, grown by its half width, meets a box
  const meets = (a: Point, b: Point, x0: number, x1: number, y0: number, y1: number) =>
    Math.min(a.x, b.x) - r < x1 && Math.max(a.x, b.x) + r > x0 && Math.min(a.y, b.y) - r < y1 && Math.max(a.y, b.y) + r > y0;
  // whether the bar a-b runs through a tile, its centre line more than its
  // half width inside the tile's edges: a bar beside a member in the gutter
  // next to its cell's edge lies along a tile's edge, which is not through it
  const through = (a: Point, b: Point, t: SetTile) =>
    Math.min(a.x, b.x) < t.x1 - r && Math.max(a.x, b.x) > t.x0 + r && Math.min(a.y, b.y) < t.y1 - r && Math.max(a.y, b.y) > t.y0 + r;
  const bars: GroupBar[] = [];
  sets.forEach((set, k) => {
    if (set.kind !== 'group') return;
    const members = [...set.members].sort((x, y) => x.cell - y.cell);
    const own = new Set(members.map(key));
    // a row's group has its bar above or below the members, a column's beside them
    const across = set.unit < 9;
    const ps = members.map((cd) => layout.centre(cd));
    // the members' place in their cells: the top, middle or bottom row of places (the left, middle or right column)
    const place = across ? Math.floor((members[0].digit - 1) / 3) : (members[0].digit - 1) % 3;
    const scored = [1, -1].map((side) => {
      const shift = across ? { x: 0, y: side * MARK.groupBar * c } : { x: side * MARK.groupBar * c, y: 0 };
      const bar: GroupBar = { set: k, members, a: add(ps[0], shift), b: add(ps[ps.length - 1], shift) };
      let score = (place === 0 && side === -1) || (place === 2 && side === 1) ? 10 : 0;
      for (let cell = 0; cell < 81; cell++) {
        const x0 = layout.bounds.x0 + (cell % 9) * c;
        const y0 = layout.bounds.y0 + Math.floor(cell / 9) * c;
        if (!meets(bar.a, bar.b, x0, x0 + c, y0, y0 + c)) continue;
        if (layout.solved?.(cell)) {
          if (meets(bar.a, bar.b, x0 + 0.34 * c, x0 + 0.66 * c, y0 + 0.29 * c, y0 + 0.71 * c)) score += 1;
          continue;
        }
        for (let digit = 1; digit <= 9; digit++) {
          const cd = { cell, digit };
          if (own.has(key(cd)) || marked.has(key(cd)) || !layout.shown?.(cd)) continue;
          const p = layout.centre(cd);
          if (meets(bar.a, bar.b, p.x - 0.064 * c, p.x + 0.064 * c, p.y - 0.096 * c, p.y + 0.07 * c)) score += 1000;
        }
      }
      for (const cd of marks) {
        if (own.has(key(cd))) continue;
        if (distToSegment(layout.centre(cd), bar.a, bar.b) < radius(layout, cd) + MARK.keylineSmall * c + r) score += 100;
      }
      for (const earlier of bars) if (segmentsApart(bar.a, bar.b, earlier.a, earlier.b) < 2 * r + 0.02 * c) score += 100;
      // an arrow the bar would bend: its shaft or its head nearer the bar
      // than the clearance the arrows keep, as they keep it (but beside the
      // member it is anchored at, or square-on into a target whose rim the
      // bar runs along)
      for (const { anchors, target, u, tail, tip, head } of arrows) {
        const beside = alongRim(bar, target, layout) && squareTo(bar, u) ? [target] : [];
        const bends = (by: CellDigit[]) => barStretches(bar, anchors, layout, by).some((o) => apartFrom(o, [tail, tip], head) - o.r < SIZES.clearance * c);
        if (bends(beside)) score += 500;
        else if (beside.length && bends([])) score += SQUARE_ON;
      }
      score += tiles.filter((t) => through(bar.a, bar.b, t)).length * ACROSS_TILE;
      return { bar, score };
    });
    bars.push(scored[1].score < scored[0].score ? scored[1].bar : scored[0].bar);
  });
  return bars;
}

/**
 * The tiles of a hint's almost locked sets (docs/hint-drawing-sets.md,
 * decision 5), one in each cell of each set: the rectangle round the
 * centres of the cell's candidates (every candidate of the cell is the
 * set's), MARK.tile out, its outer edge kept MARK.tileMargin inside the
 * cell, 3 units clear of a box line on every board. Nothing joins a set's
 * cells, so no tile covers a given, a removal or another candidate
 */
function setTiles(step: Step, layout: Layout): SetTile[] {
  const c = layout.cell;
  const out = MARK.tile * c;
  const margin = MARK.tileMargin * c;
  const tiles: SetTile[] = [];
  (step.sets ?? []).forEach((set, k) => {
    if (set.kind !== 'als') return;
    for (const cell of set.cells) {
      const ps = set.members.filter((m) => m.cell === cell).map((m) => layout.centre(m));
      if (!ps.length) continue;
      const box = boxOf(ps);
      const x = layout.bounds.x0 + (cell % 9) * c;
      const y = layout.bounds.y0 + Math.floor(cell / 9) * c;
      tiles.push({
        set: k,
        cell,
        x0: Math.max(box.x0 - out, x + margin),
        y0: Math.max(box.y0 - out, y + margin),
        x1: Math.min(box.x1 + out, x + c - margin),
        y1: Math.min(box.y1 + out, y + c - margin)
      });
    }
  });
  return tiles;
}

/** the order a tab tries the candidate places of its cell (decision 7): the corners, then the sides, then the middle */
const TAB_ORDER = [1, 3, 7, 9, 2, 4, 6, 8, 5];

/** a letter tab at the largest it is drawn, a small board's and the Learn diagrams' (decision 7): half its side, and its corners' radius */
const tabHalf = (layout: Layout) => (MARK.tabLarge / 2) * layout.cell;
const tabCorner = (layout: Layout) => MARK.tabRadius * (MARK.tabLarge / MARK.tab) * layout.cell;
/** the disc round a tab at its largest, keyline and all, which an arrow, a start dot and a walk number keep off: 18.4 on the app's board */
const tabRadius = (layout: Layout) => (MARK.tabLarge / 2) * Math.SQRT2 * layout.cell;

/** how far a point lies outside a tile's rectangle: none inside it */
const fromTile = (p: Point, t: SetTile) => Math.hypot(Math.max(t.x0 - p.x, 0, p.x - t.x1), Math.max(t.y0 - p.y, 0, p.y - t.y1));

/** the point of the segment a-b nearest to p */
function nearestOn(p: Point, a: Point, b: Point): Point {
  const { t } = toSegment(p, a, b);
  return add(a, mul(sub(b, a), t));
}

/**
 * Where the letter tabs go (docs/hint-drawing-sets.md, decision 7): one on
 * each tile, centred on a candidate place of the tile's cell that shows no
 * digit and lies no nearer another set's tile than its own (it would seem
 * to be that tile's tab), the places inside the tile's rectangle first,
 * then those beside it, the nearest first, each in TAB_ORDER. A place
 * inside the tile or beside it comes before one two places off (which
 * would seem to float off it): the first where the tab, at the size a
 * phone draws it, keeps from every mark (a member's digit counts as one),
 * every tab placed before it, every bar and whatever `avoid` gives (the
 * heads, the start dots and the walk numbers) the room two neighbouring
 * discs keep (2 units on the app's board) and, asked to, keeps off the
 * arrows' lines too, so none bends for it; else the first with that room,
 * the arrow bending round the tab; only then the places two off, alike;
 * if none, the place with most room. A cell in two sets carries both
 * tabs, each in its own place
 */
function setTabs(step: Step, layout: Layout, marks: CellDigit[], bars: GroupBar[], tiles: SetTile[], avoid?: TabAvoid): SetTab[] {
  const c = layout.cell;
  const sets = step.sets ?? [];
  const half = tabHalf(layout);
  const corner = tabCorner(layout);
  // two discs on neighbouring places: 0.28 of a cell apart, 0.13 each
  const keep = 0.02 * c;
  const reach = (dir: Point) => squareReach(dir, half, corner);
  const marked = new Set(marks.map(key));
  const markAt = marks.map((cd) => ({ cd, p: layout.centre(cd) }));
  const shapes = avoid?.shapes ?? [];
  const heads = shapes.flatMap((s) => (s.kind === 'arrow' && s.head.length ? [s.head] : []));
  // the lines drawn, which an arrow keeps a tab's radius and the clearance off
  const lines = avoid?.lines ? shapes.flatMap((s) => (s.kind === 'arrow' ? [partsOf(s).shaft] : s.kind === 'tie' || s.kind === 'cell' ? [s.trace] : [])) : [];
  const tabs: SetTab[] = [];
  // the room a tab centred at p leaves to the nearest thing it keeps off,
  // beyond the keep: its own reach towards that thing counts, a square's
  const roomAt = (p: Point) => {
    let least = Infinity;
    // something whose nearest point to the tab's centre is q, `beyond` further out
    const off = (q: Point, beyond: number, mutual = false) => {
      const d = len(sub(q, p));
      const dir = d ? mul(sub(q, p), 1 / d) : { x: 1, y: 0 };
      least = Math.min(least, d - reach(dir) * (mutual ? 2 : 1) - beyond);
    };
    for (const m of markAt) {
      const d = len(sub(m.p, p));
      const dir = d ? mul(sub(p, m.p), 1 / d) : { x: 1, y: 0 };
      off(m.p, reachAt(layout, m.cd, dir));
    }
    for (const t of tabs) off(t.p, 0, true);
    for (const bar of bars) off(nearestOn(p, bar.a, bar.b), barHalf(layout));
    for (const q of avoid?.dots ?? []) off(q, SIZES.dotLarge * c);
    for (const q of avoid?.badges ?? []) off(q, SIZES.badgeLarge * c);
    for (const head of heads) {
      if (inTriangle(p, head)) least = Math.min(least, -half);
      for (let k = 0; k < 3; k++) off(nearestOn(p, head[k], head[(k + 1) % 3]), 0);
    }
    return least - keep;
  };
  // (a hair's rounding: two places side by side keep the room exactly)
  const roomy = (p: Point) => roomAt(p) >= -1e-6;
  const offLines = (p: Point) => lines.every((line) => toPath(p, line) >= tabRadius(layout) + SIZES.clearance * c);
  for (const tile of tiles) {
    const set = sets[tile.set];
    const own = new Set(set.members.map(key));
    const at = (digit: number) => layout.centre({ cell: tile.cell, digit });
    const free = TAB_ORDER.filter((digit) => {
      const cd = { cell: tile.cell, digit };
      return !marked.has(key(cd)) && !own.has(key(cd)) && !(layout.shown?.(cd) ?? false);
    });
    // how far a place lies outside the tile's rectangle: none inside it, a pitch less its margin beside it
    const outside = (digit: number) => Math.round(fromTile(at(digit), tile));
    // (a stable sort: TAB_ORDER within each)
    const order = [...free].sort((a, b) => outside(a) - outside(b));
    // a place nearer another set's tile than its own would seem to be that
    // tile's tab, the cell there shared by two sets (decision 6): never
    // taken while another place is free
    const fair = order.filter((d) => tiles.every((t) => t.set === tile.set || fromTile(at(d), t) >= fromTile(at(d), tile)));
    const places = fair.length ? fair : order;
    // a place two pitches off the tile would seem to float off it: one inside
    // it or beside it that has the room comes first, even where an arrow's
    // line runs through it, and the arrow bends round the tab
    const near = places.filter((d) => outside(d) <= pitchOf(layout, tile.cell));
    const best =
      near.find((d) => roomy(at(d)) && offLines(at(d))) ??
      near.find((d) => roomy(at(d))) ??
      places.find((d) => roomy(at(d)) && offLines(at(d))) ??
      places.find((d) => roomy(at(d))) ??
      places.reduce<number | undefined>((b, d) => (b === undefined || roomAt(at(d)) > roomAt(at(b)) ? d : b), undefined);
    // an almost locked set's cell shows five digits at the most, so a place is always free
    tabs.push({ set: tile.set, cell: tile.cell, letter: set.letter ?? '', p: at(best ?? 5) });
  }
  return tabs;
}

/**
 * A hint's groups and sets as the board draws them (docs/hint-drawing-sets.md,
 * decisions 2 and 5-7): its groups' bars, then its almost locked sets'
 * tiles and their letter tabs, which keep off the marks, the bars and,
 * given them (`avoid`), the arrows' heads, the start dots and the walk
 * numbers. `marks` are the candidates the full view marks. A step with no
 * sets has none of them
 */
export function setShapes(step: Step, layout: Layout, marks: CellDigit[], avoid?: TabAvoid): SetShapes {
  const tiles = setTiles(step, layout);
  const bars = groupBars(step, layout, marks, tiles);
  return { bars, tiles, tabs: tiles.length ? setTabs(step, layout, marks, bars, tiles, avoid) : [] };
}

/**
 * The tiles a view draws, for the almost locked sets it draws (`drawn`,
 * indices into Step.sets), each with how many outline widths inside its
 * cell's tile it lies (decision 6): a cell in one set drawn is that set's
 * tile (`inset` 0: filled, outlined); a cell in two is the smaller set's
 * tile, of two alike the earlier's, and the other's outline dashed one
 * outline width inside it (`inset` 1), with no fill. A set that would then
 * have no tile of its own anywhere (its every cell in a smaller set, or in
 * one alike and earlier) takes the first of its cells whose set keeps
 * another, so every set shows its tint, as the decision means it to,
 * wherever the cells allow (four sets on three cells cannot). A view that
 * draws one of two sets on a cell draws only its tile. The dashed
 * outlines come after the tiles they lie in
 */
export function tilesIn(step: Step, shapes: SetShapes, drawn: Iterable<number>): (SetTile & { inset: number })[] {
  const on = [...new Set(drawn)].sort((a, b) => a - b);
  const size = (k: number) => step.sets![k].cells.length;
  const here = shapes.tiles.filter((t) => on.includes(t.set));
  // each cell's sets, the one whose tile it carries first: the smaller, of two alike the earlier
  const byCell = new Map<number, number[]>();
  for (const t of here) byCell.set(t.cell, [...(byCell.get(t.cell) ?? []), t.set]);
  for (const sets of byCell.values()) sets.sort((a, b) => size(a) - size(b) || a - b);
  const owned = (k: number) => [...byCell.values()].filter((sets) => sets[0] === k).length;
  for (const k of on) {
    if (owned(k)) continue;
    const cell = [...byCell].find(([, sets]) => sets.includes(k) && owned(sets[0]) > 1)?.[0];
    if (cell !== undefined) byCell.set(cell, [k, ...byCell.get(cell)!.filter((x) => x !== k)]);
  }
  return here.map((t) => ({ ...t, inset: byCell.get(t.cell)!.indexOf(t.set) })).sort((a, b) => a.inset - b.inset);
}

/** what the letter tabs ask of everything else: to keep off each, a disc round it at its largest */
const tabObstacles = (sets: SetShapes | undefined, layout: Layout): Obstacle[] =>
  (sets?.tabs ?? []).map((t) => ({ p: t.p, r: tabRadius(layout) }));

/** what the bars ask of a line anchored at some candidates: to keep off every bar but its own near the member it leaves from or ends at */
const barObstacles = (sets: SetShapes | undefined, anchors: CellDigit[], layout: Layout): Obstacle[] =>
  (sets?.bars ?? []).flatMap((bar) => barStretches(bar, anchors, layout));

/**
 * A link that needs no arrow (G12): its two ends share a cell and differ in
 * digit. A bivalue switch, or a set's change of digit, whose two digits may
 * cover different cells of the set: an arrow inside one cell, or from one
 * member to another, would say more than the set does ("if r8c3 is not 9
 * it is 3", where r8c3 could be 4 with the 3 elsewhere in the set). The
 * marks side by side say it, and the walk names it.
 */
export function insideOneCell(link: ChainLink): boolean {
  return shareACell(link.from, link.to) && digitsOf(link.from) !== digitsOf(link.to);
}

/**
 * A link that draws no line: one inside one cell (G12), or between two
 * digits of one almost locked set, whose tiles carry it
 * (docs/hint-drawing-sets.md, decision 10) wherever its two digits lie in
 * the set; a colouring's weak tie inside one cell is its brackets
 */
const silent = (link: ChainLink) => insideOneCell(link) || insideSet(link);

/** a colouring's weak tie: at most one of its two ends is true, and it claims nothing more */
const weakTie = (link: ChainLink) => !!link.undirected && !link.strong;
/** a colouring's tie: exactly one of its two ends is true */
const clusterTie = (link: ChainLink) => !!link.undirected && link.strong;

/**
 * Four corner brackets round a cell (docs/hint-drawing-colouring.md,
 * decision 9): a weak tie between two candidates of one cell, where a line
 * would be too short to see. Each is an L inset from the cell's corner,
 * its arms along the cell's sides, clear of the box lines, and clear of
 * every candidate's place in the cell at a small board's stroke and halo:
 * as long as that leaves them, up to their full length
 */
function bracketsOf(link: ChainLink, i: number, layout: Layout): ArrowShape {
  const cell = link.from.find((cd) => link.to.some((o) => o.cell === cd.cell))!.cell;
  const c = layout.cell;
  const x0 = layout.bounds.x0 + (cell % 9) * c;
  const y0 = layout.bounds.y0 + Math.floor(cell / 9) * c;
  const inset = SIZES.bracketInset * c;
  const clear = SIZES.bracketClear * c;
  const places = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => layout.centre({ cell, digit }));
  const corners = [
    { x: x0 + inset, y: y0 + inset },
    { x: x0 + c - inset, y: y0 + inset },
    { x: x0 + c - inset, y: y0 + c - inset },
    { x: x0 + inset, y: y0 + c - inset }
  ];
  // each corner's two arms run along the cell's sides, inwards, the two of
  // a corner as long as each other, shortened a step at a time until both
  // keep clear of every place
  const ls = corners.map((p) => {
    const sx = p.x < x0 + c / 2 ? 1 : -1;
    const sy = p.y < y0 + c / 2 ? 1 : -1;
    const clearOf = (arm: number) =>
      [{ x: p.x, y: p.y + sy * arm }, { x: p.x + sx * arm, y: p.y }].every((tip) => places.every((m) => toSegment(m, p, tip).dist >= clear));
    let arm = SIZES.bracketArm * c;
    while (arm > 0.04 * c && !clearOf(arm)) arm -= 0.005 * c;
    return [{ x: p.x, y: p.y + sy * arm }, p, { x: p.x + sx * arm, y: p.y }];
  });
  const d = ls.map(([a, p, b]) => `M ${f(a.x)} ${f(a.y)} L ${f(p.x)} ${f(p.y)} L ${f(b.x)} ${f(b.y)}`).join(' ');
  const trace = ls.flatMap(([a, p, b]) => [a, mul(add(a, p), 0.5), p, mul(add(p, b), 0.5), b]);
  return { kind: 'cell', link: i, cell, d, trace, corners };
}

/**
 * A link goes on from the one before: it leaves the node the other reached,
 * or, in a chain of sets, another digit of the set it reached (the set's
 * own link, which is not drawn). A tie neither goes on nor is gone on
 * from: a colouring's cluster has no reading order, and a witness arrow
 * that leaves a node a tie reached starts a branch of its own
 */
const goesOn = (links: ChainLink[], i: number) =>
  i > 0 &&
  !links[i - 1].undirected &&
  !links[i].undirected &&
  (sameNode(links[i - 1].to, links[i].from) || shareACell(links[i - 1].to, links[i].from));

/** the shortest distance from a point to the segment a-b, and where along it (0..1) */
function toSegment(p: Point, a: Point, b: Point): { dist: number; t: number } {
  const ab = sub(b, a);
  const l2 = ab.x * ab.x + ab.y * ab.y || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / l2));
  return { dist: len(sub(p, add(a, mul(ab, t)))), t };
}

/**
 * toSegment's distance, to the last bit, with no point made on the way: a
 * tie's bend search measures many shapes against many marks and lines
 */
function distToSegment(p: Point, a: Point, b: Point): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const l2 = abx * abx + aby * aby || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / l2));
  return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t));
}

/** a point of the quadratic curve a-c-b */
const quad = (a: Point, c: Point, b: Point, t: number): Point => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y
});

/** a point of the cubic curve a-c-d-b */
const cubic = (a: Point, c: Point, d: Point, b: Point, t: number): Point => {
  const s = 1 - t;
  return {
    x: s * s * s * a.x + 3 * s * s * t * c.x + 3 * s * t * t * d.x + t * t * t * b.x,
    y: s * s * s * a.y + 3 * s * s * t * c.y + 3 * s * t * t * d.y + t * t * t * b.y
  };
};

/**
 * something an arrow must keep clear of: a mark, or another arrow's end, a
 * disc of radius `r` round `p`; or a stretch of a group's bar, from `p` to
 * `q`, `r` its half width
 */
interface Obstacle {
  p: Point;
  r: number;
  q?: Point;
}

/** whether a point lies inside a filled triangle: on the same side of all three edges */
function inTriangle(p: Point, head: Point[]): boolean {
  const side = (a: Point, b: Point) => Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
  const s = [side(head[0], head[1]), side(head[1], head[2]), side(head[2], head[0])];
  return s.every((v) => v >= 0) || s.every((v) => v <= 0);
}

/** the shortest distance from a point to a polyline and, when given, a filled triangle */
function toPath(p: Point, path: Point[], head: Point[] = []): number {
  let least = path.length === 1 ? len(sub(p, path[0])) : Infinity;
  for (let k = 0; k + 1 < path.length; k++) least = Math.min(least, distToSegment(p, path[k], path[k + 1]));
  if (head.length === 3) {
    for (let k = 0; k < 3; k++) least = Math.min(least, distToSegment(p, head[k], head[(k + 1) % 3]));
    if (inTriangle(p, head)) least = 0;
  }
  return least;
}

/** whether the segments a-b and p-q cross */
function segmentsCross(a: Point, b: Point, p: Point, q: Point): boolean {
  const side = (u: Point, v: Point, r: Point) => Math.sign((v.x - u.x) * (r.y - u.y) - (v.y - u.y) * (r.x - u.x));
  return side(a, b, p) * side(a, b, q) < 0 && side(p, q, a) * side(p, q, b) < 0;
}

/** the shortest distance between the segments a-b and p-q */
function segmentsApart(a: Point, b: Point, p: Point, q: Point): number {
  if (segmentsCross(a, b, p, q)) return 0;
  return Math.min(distToSegment(a, p, q), distToSegment(b, p, q), distToSegment(p, a, b), distToSegment(q, a, b));
}

/** the shortest distance from the segment p-q to a polyline and, when given, a filled triangle */
function segmentToPath(p: Point, q: Point, path: Point[], head: Point[] = []): number {
  let least = path.length === 1 ? distToSegment(path[0], p, q) : Infinity;
  for (let k = 0; k + 1 < path.length; k++) least = Math.min(least, segmentsApart(path[k], path[k + 1], p, q));
  if (head.length === 3) {
    for (let k = 0; k < 3; k++) least = Math.min(least, segmentsApart(head[k], head[(k + 1) % 3], p, q));
    if (inTriangle(p, head) || inTriangle(q, head)) least = 0;
  }
  return least;
}

/** how far an obstacle's middle (a point, or a bar's centre line) lies from a polyline and a filled triangle */
const apartFrom = (o: Obstacle, path: Point[], head: Point[] = []) => (o.q ? segmentToPath(o.p, o.q, path, head) : toPath(o.p, path, head));

/**
 * How clear a line keeps of the obstacles: the least room left between the
 * line (its segments, not only its points) and any obstacle's rim, negative
 * when one is crossed; and minus a cell for a point too near the board's
 * edge for its halo
 */
function clearanceOf(points: Point[], obstacles: Obstacle[], layout: Layout, margin: number, head: Point[] = []): number {
  let least = Infinity;
  const { x0, y0, x1, y1 } = layout.bounds;
  for (const p of [...points, ...head]) {
    if (p.x < x0 + margin || p.x > x1 - margin || p.y < y0 + margin || p.y > y1 - margin) least = Math.min(least, -layout.cell);
  }
  for (const o of obstacles) least = Math.min(least, apartFrom(o, points, head) - o.r);
  return least;
}

/** the head of an arrow whose last stretch runs along `dir` to `tip` */
function headAt(tip: Point, dir: Point, layout: Layout): Point[] {
  const base = sub(tip, mul(dir, SIZES.headLength * layout.cell));
  const w = (SIZES.headWidth * layout.cell) / 2;
  return [tip, add(base, mul(perp(dir), w)), sub(base, mul(perp(dir), w))];
}

/**
 * How far a line runs along a grid line: the stretches within
 * SIZES.gridLine of one and nearly parallel to it, a box line's in full and
 * a cell line's at half, so a bend keeps off the box lines first (`lined`);
 * and along a box line or the board's edge alone (`boxed`). `at` gives the
 * line's points, from 0 to 1
 */
function alongGridLines(at: (s: number) => Point, layout: Layout): { lined: number; boxed: number } {
  const c = layout.cell;
  const near = SIZES.gridLine * c;
  const { x0, y0 } = layout.bounds;
  const n = 60;
  let [lined, boxed] = [0, 0];
  let prev = at(0);
  for (let k = 1; k <= n; k++) {
    const p = at(k / n);
    const m = mul(add(prev, p), 0.5);
    const [dx, dy] = [Math.abs(p.x - prev.x), Math.abs(p.y - prev.y)];
    // a stretch within about 11 degrees of upright lies along a column's
    // line, one within as much of level along a row's
    const [off, steep] = dy > 5 * dx ? [m.x - x0, true] : dx > 5 * dy ? [m.y - y0, true] : [0, false];
    const line = Math.round(off / c);
    if (steep && Math.abs(off - line * c) < near) {
      lined += (line % 3 === 0 ? 1 : 0.5) * Math.hypot(dx, dy);
      if (line % 3 === 0) boxed += Math.hypot(dx, dy);
    }
    prev = p;
  }
  return { lined, boxed };
}

/**
 * Where two ties leave the candidate they share, the least angle a bend
 * keeps off the other's line: from about 0.2 of a cell from the
 * candidate's centre on, the two are then further apart than their halos
 * (two straight ties leave one candidate at 26.6 degrees at the least,
 * across a box)
 */
const FORK_ANGLE = Math.PI / 6;
/** how far from the candidate's centre two ties that leave it may meet, a fraction of a cell: its mark, a gap and a little more */
const FORK_FREE = 0.2;
/**
 * a bend that crosses a tie it shares an end with, beyond FORK_FREE,
 * counts as missing FORK_ANGLE by this much (in radians, about 11
 * degrees): a loop is worse than a narrow fork and better than a fused one
 */
const FORK_CROSSED = 0.2;
/**
 * a fork missed by less than this (in radians, 10 degrees), with no
 * crossing, still reads as two lines leaving apart: running along a box
 * line or the board's edge, or beside another tie, is worse
 */
const FORK_SLIGHT = Math.PI / 18;
/**
 * a tie bent off each end that runs nearer than this to another tie of its
 * frame (a fraction of a cell), and nearly along it, runs beside it as a
 * rail: the two read as a braided double line, though their halos never
 * touch
 */
const RAIL = 0.25;
/** how far from the candidate two weak ties into it may cross, a fraction of a cell */
const WEAK_FREE = 0.25;

/** the smallest box round a polyline's points */
function boxOf(ps: Point[]): { x0: number; y0: number; x1: number; y1: number } {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of ps) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  return { x0, y0, x1, y1 };
}

/**
 * The arrows of a hint. `obstacles` are every mark the hint draws (its
 * nodes, removals, placements and pattern candidates); an arrow is never
 * bent for a candidate the hint does not mark. The arrows also keep their
 * arcs and heads clear of each other's ends. A colouring's tie keeps off
 * only the marks of the frame that draws it, its cluster's and those of
 * the clusters before it: the candidates the ties join, cluster by cluster
 * in the order their ties come (docs/hint-drawing-colouring.md); and the
 * candidates of its digit the board shows. `sets` are the hint's groups'
 * bars, which every line keeps off but beside the member it is anchored
 * at, and its sets' letter tabs, which every line keeps off; a link
 * between two digits of one set draws nothing
 */
export function arrowShapes(links: ChainLink[], layout: Layout, obstacles: CellDigit[], sets?: SetShapes): ArrowShape[] {
  const c = layout.cell;
  const gap = SIZES.gap * c;
  const headLength = SIZES.headLength * c;
  const need = SIZES.clearance * c;
  const margin = ((SIZES.stroke + SIZES.halo) * c) / 2;
  const marks = obstacles.map((cd) => ({ cd, p: layout.centre(cd), r: radius(layout, cd) }));
  const tabs = tabObstacles(sets, layout);
  const centre = { x: (layout.bounds.x0 + layout.bounds.x1) / 2, y: (layout.bounds.y0 + layout.bounds.y1) / 2 };
  const marked = new Set(obstacles.map(key));
  // the other digits a target's cell shows, which its head keeps off where
  // it can: every digit is cut out of the arrows (G11), and a head cut away
  // would seem to end on the wrong digit
  const digitsRound = (cd: CellDigit): Obstacle[] =>
    [1, 2, 3, 4, 5, 6, 7, 8, 9]
      .filter((d) => d !== cd.digit && !marked.has(`${cd.cell}:${d}`) && (layout.shown?.({ cell: cd.cell, digit: d }) ?? false))
      .map((d) => ({ p: layout.centre({ cell: cd.cell, digit: d }), r: glyphOf(layout, cd.cell) }));
  // the candidates of a weak tie's digit the board shows and the hint does
  // not mark, to be kept off as if marked, along the whole line drawn
  const sameDigit = (l: ChainLink, own: Set<string>): Obstacle[] => {
    const digits = new Set([...l.from, ...l.to].map((cd) => cd.digit));
    if (digits.size !== 1 || !layout.shown) return [];
    const digit = [...digits][0];
    const out: Obstacle[] = [];
    for (let cell = 0; cell < 81; cell++) {
      const cd = { cell, digit };
      if (own.has(key(cd)) || marked.has(key(cd)) || !layout.shown(cd)) continue;
      out.push({ p: layout.centre(cd), r: layout.r });
    }
    return out;
  };
  // a weak tie has no head to say which candidate of a cell it ends at, so
  // each of its ends keeps further from the other marks of its cell than
  // from its own, by the clearance, as a head keeps off the digits round its
  // target (G10): an end in the gap between two rings would seem to go into
  // the other. How much room an end at `p` by its candidate `cd` leaves
  // (none to keep: all clear)
  const endRoom = (cd: CellDigit, p: Point) =>
    Math.min(...marks.filter((m) => m.cd.cell === cd.cell && key(m.cd) !== key(cd)).map((m) => len(sub(p, m.p)) - m.r - gap - need));

  // a colouring's clusters, as its ties join them, and the first tie of
  // each: a tie is drawn in its cluster's frame, with the candidates of its
  // cluster and of the clusters whose ties come before
  const root = new Map<string, string>();
  const rootOf = (k: string): string => {
    while (root.get(k) !== k) k = root.get(k)!;
    return k;
  };
  const tied = new Map<string, CellDigit>();
  for (const l of links) {
    if (!clusterTie(l)) continue;
    for (const cd of [...l.from, ...l.to]) {
      if (!root.has(key(cd))) root.set(key(cd), key(cd));
      tied.set(key(cd), cd);
      const [ra, rb] = [rootOf(key(cd)), rootOf(key(l.from[0]))];
      if (ra !== rb) root.set(ra, rb);
    }
  }
  const firstTie = new Map<string, number>();
  links.forEach((l, i) => {
    if (clusterTie(l) && !firstTie.has(rootOf(key(l.from[0])))) firstTie.set(rootOf(key(l.from[0])), i);
  });
  const clusterOf = (l: ChainLink) => firstTie.get(rootOf(key(l.from[0])))!;
  /** the candidates the frame of tie `l` draws, worked out once a frame */
  const frames = new Map<number, CellDigit[]>();
  const frameOf = (l: ChainLink) => {
    const k = clusterOf(l);
    if (!frames.has(k)) frames.set(k, [...tied].filter(([t]) => firstTie.get(rootOf(t))! <= k).map(([, cd]) => cd));
    return frames.get(k)!;
  };
  // what a tie keeps off: the other marks its frame draws, and the other
  // candidates of its digit the board shows, which a line of that digit
  // would seem to join as well, whether the hint marks them or not (a
  // removal is a candidate of the digit, though the cluster's frame does
  // not mark it); a Remote Pair's ties join cells that see each other, so
  // another of the digit can lie on the line, and a bend can pass one
  const showing = new Map<number, CellDigit[]>();
  const tieObstacles = (l: ChainLink, own: Set<string>): Obstacle[] => {
    const frame = frameOf(l).filter((cd) => !own.has(key(cd)));
    const out: Obstacle[] = frame.map((cd) => ({ p: layout.centre(cd), r: radius(layout, cd) }));
    const digits = new Set([...l.from, ...l.to].map((cd) => cd.digit));
    const shown = layout.shown;
    if (digits.size !== 1 || !shown) return out;
    const digit = [...digits][0];
    if (!showing.has(digit)) showing.set(digit, Array.from({ length: 81 }, (_, cell) => ({ cell, digit })).filter((cd) => shown(cd)));
    const drawn = new Set(frame.map(key));
    for (const cd of showing.get(digit)!) if (!own.has(key(cd)) && !drawn.has(key(cd))) out.push({ p: layout.centre(cd), r: layout.r });
    return out;
  };

  // where each link's ends lie, straight: the candidates it joins, never,
  // on a step with sets, the two an earlier link between other nodes is
  // joined at where its nodes have others. A step with no sets is drawn as
  // before phase 4, byte for byte (docs/hint-drawing-sets.md, As built)
  const ends = sets ? linkEnds(links, layout) : links.map((l) => straightEnds(l, layout));

  // links between the same two nodes, in either direction, are spread apart;
  // and so are two links between other nodes joined at the same two
  // candidates all the same, which would otherwise be drawn as one arrow
  const pairKey = pairKeyOf;
  const endsKey = (i: number) => endsKeyOf(ends[i].fromCd, ends[i].toCd);
  const pairs = new Map<string, number[]>();
  /** the links each link is spread among, itself included, in link order */
  const groupOf: number[][] = links.map((_, i) => [i]);
  links.forEach((l, i) => {
    if (silent(l)) return;
    // (on a step with sets: one with none spreads the links between the
    // same two nodes alone, as before phase 4)
    const group = pairs.get(pairKey(l)) ?? (sets ? pairs.get(endsKey(i)) : undefined) ?? [];
    group.push(i);
    pairs.set(pairKey(l), group);
    if (sets) pairs.set(endsKey(i), group);
    groupOf[i] = group;
  });
  // the one direction a group's sideways shift is measured in, so links
  // running opposite ways still end up apart: from the node first in its
  // key to the other; a link that joins other nodes at the same candidates
  // takes the way of the group's first link
  const alongOf = (i: number): Point => {
    const l = links[i];
    const u = unit(sub(ends[i].b, ends[i].a));
    const first = groupOf[i][0];
    if (pairKey(l) === pairKey(links[first])) return pairKey(l).startsWith(l.from.map(key).sort().join('+')) ? u : mul(u, -1);
    const way = alongOf(first);
    return u.x * way.x + u.y * way.y >= 0 ? u : mul(u, -1);
  };
  // the other arrows' ends, straight, just outside their marks: an arc or a
  // head keeps clear of them too
  const arrowEnds = links.flatMap((l, i): (Obstacle & { link: number })[] => {
    if (silent(l) || (l.undirected && !weakTie(l))) return [];
    const { fromCd, toCd, a, b } = ends[i];
    const u = unit(sub(b, a));
    const w = (SIZES.headWidth * c) / 2;
    return [
      { link: i, p: add(a, mul(u, reachAt(layout, fromCd, u) + gap)), r: w },
      { link: i, p: sub(b, mul(u, reachAt(layout, toCd, mul(u, -1)) + gap + headLength / 2)), r: w }
    ];
  });

  // the line each link is drawn as, once chosen (in link order), and its
  // straight line until then: an arrow keeps from running along another
  const chosen: (Point[] | null)[] = links.map(() => null);
  // and how clear of the marks it keeps, and its ends' room, once chosen
  const kept: { room: number; headRoom: number; run: number }[] = links.map(() => ({ room: Infinity, headRoom: Infinity, run: 0 }));
  const lineOf = (j: number): Point[] | null => {
    if (chosen[j]) return chosen[j];
    if (silent(links[j])) return null;
    const { fromCd, toCd, a, b } = ends[j];
    const u = unit(sub(b, a));
    return len(sub(b, a)) <= reachAt(layout, fromCd, u) + reachAt(layout, toCd, mul(u, -1)) + 2 * gap ? null : [a, b];
  };
  // where the other weak ties end at another candidate of a cell this one
  // joins, as drawn once chosen, straight until then, just outside their
  // marks: a weak tie keeps a mark's radius and a gap off them, so two
  // weak ties into one cell come in apart and never cross under its marks
  const besideEnds = (i: number): Obstacle[] => {
    const mine = [ends[i].fromCd, ends[i].toCd];
    return links.flatMap((o, j): Obstacle[] => {
      if (j === i || !weakTie(o) || silent(o) || groupOf[j] === groupOf[i]) return [];
      const line = lineOf(j);
      if (!line) return [];
      const { fromCd, toCd, a, b } = ends[j];
      const u = unit(sub(b, a));
      const at: [CellDigit, Point][] = chosen[j]
        ? [
            [fromCd, line[0]],
            [toCd, line[line.length - 1]]
          ]
        : [
            [fromCd, add(a, mul(u, radius(layout, fromCd) + gap))],
            [toCd, sub(b, mul(u, radius(layout, toCd) + gap))]
          ];
      return at
        .filter(([cd]) => mine.some((m) => m.cell === cd.cell) && !mine.some((m) => key(m) === key(cd)))
        .map(([cd, p]) => ({ p, r: radius(layout, cd) + gap }));
    });
  };

  const draw = (l: ChainLink, i: number, apart = false, along = false): ArrowShape => {
    if (insideSet(l)) return { kind: 'none', link: i };
    if (insideOneCell(l)) return weakTie(l) ? bracketsOf(l, i, layout) : { kind: 'none', link: i };
    const { fromCd, toCd, a, b } = ends[i];
    const u = unit(sub(b, a));
    // each end just outside its mark, a gap off it, straight towards the
    // other end (a square reaches further at its corners than along its axes)
    const ra = reachAt(layout, fromCd, u) + gap;
    const rb = reachAt(layout, toCd, mul(u, -1)) + gap;
    // a degenerate link, its ends on one candidate or touching: nothing to draw
    if (len(sub(b, a)) <= ra + rb) return { kind: 'none', link: i };
    // the two nodes of the pair, spread sideways when more than one link joins
    // them, or joins other nodes at the same two candidates
    const group = groupOf[i];
    const spread = group.length > 1 ? (group.indexOf(i) - (group.length - 1) / 2) * SIZES.pair * c : 0;
    const shift = mul(perp(alongOf(i)), spread);
    // another link of its group drawn before it: its line, and its middle
    const before = group.find((j) => j !== i && chosen[j]);
    const beside = before !== undefined ? chosen[before]! : undefined;
    const besideMid = beside && halfway(beside);

    const own = new Set([...l.from, ...l.to].map(key));
    const tie = clusterTie(l);
    // a colouring's line keeps off the board's edge, a box line, as it
    // keeps from running along one: nearer, its halo would touch the border
    // and the two would merge
    const inside = l.undirected ? SIZES.gridLine * c : margin;
    // a group's bar is an obstacle for every line but beside the member it
    // is anchored at, and a set's letter tab for every line
    // (docs/hint-drawing-sets.md, decision 4); a colouring has no sets
    const bars = [...barObstacles(sets, [fromCd, toCd], layout), ...tabs];
    // and another group's bar along the rim of the target's mark, but
    // beside the target for a drawing whose head comes square-on to it
    // (alongRim): the bars, by the way a drawing's head points
    const rims = (sets?.bars ?? []).filter((bar) => alongRim(bar, toCd, layout));
    const barsInto = (dir: Point) =>
      rims.some((bar) => squareTo(bar, dir))
        ? [...(sets?.bars ?? []).flatMap((bar) => barStretches(bar, [fromCd, toCd], layout, rims.includes(bar) && squareTo(bar, dir) ? [toCd] : [])), ...tabs]
        : bars;
    // a tie: straight from end to end, unless another mark its frame draws,
    // or another candidate of its digit the board shows, lies within its
    // radius and a gap of the line, which it would seem to join; then it
    // bends round those, and nothing else, as an arrow does (G10), with no
    // head
    const seen: Obstacle[] = tie ? [...tieObstacles(l, own), ...bars] : [];
    if (tie) {
      const p0 = add(add(a, mul(u, ra)), shift);
      const p1 = add(sub(b, mul(u, rb)), shift);
      if (seen.every((o) => (o.q ? apartFrom(o, [p0, p1]) : toSegment(o.p, p0, p1).dist) >= o.r + gap)) {
        chosen[i] = [p0, p1];
        return { kind: 'tie', link: i, d: `M ${f(p0.x)} ${f(p0.y)} L ${f(p1.x)} ${f(p1.y)}`, trace: [p0, p1] };
      }
    }
    // and, drawn again by the along pass, the heads of the other arrows
    // into its target, so the two heads read as two
    const headsInto = (): Obstacle[] =>
      links.flatMap((o, j) => (j !== i && chosen[j] && !o.undirected && key(ends[j].toCd) === key(toCd) ? [{ p: chosen[j]![chosen[j]!.length - 1], r: SIZES.headWidth * c * 0.75 }] : []));
    const round = tie ? [] : [...digitsRound(toCd), ...(along ? headsInto() : [])];
    // everything but the bars and tabs
    const rest: Obstacle[] = tie
      ? []
      : [
          ...marks.filter((m) => !own.has(key(m.cd))),
          // other arrows' ends, but not those that meet this one at its own
          // marks, where arrows into and out of one node always gather
          ...arrowEnds.filter((e) => e.link !== i && len(sub(e.p, a)) > ra + headLength + 1 && len(sub(e.p, b)) > rb + headLength + 1),
          // a weak tie also keeps off the other candidates of its digit the
          // board shows, so it never seems to run through a third one (a
          // wrap's house always has another place for its digit), and off
          // the ends of the other weak ties into its cells
          ...(weakTie(l) ? [...sameDigit(l, own), ...besideEnds(i)] : [])
        ];
    const others: Obstacle[] = tie ? seen : [...rest, ...bars];
    // what a drawing keeps clear of, by the way its head points
    const othersInto = (dir: Point) => (rims.length && !tie ? [...rest, ...barsInto(dir)] : others);
    // an arrow of one digit also keeps off the other candidates of its digit
    // the board shows and the hint does not mark (it keeps off those it marks
    // already), which it would seem to stop at on the way (readability
    // report M7): softly, by a mark's radius from the candidate's middle and
    // no clearance, so a gentle arc or a half-pitch shift is enough, and
    // only after the marks, the other arrows and the pair it is drawn
    // beside (G10); a weak tie keeps off them as it keeps off the marks
    const strays: Obstacle[] = !l.undirected ? sameDigit(l, own) : [];
    const strayOf = (shaft: Point[], head: Point[]) => (strays.length ? Math.min(...strays.map((o) => apartFrom(o, shaft, head) - o.r)) : Infinity);

    // the other links' lines, but those joining the same two nodes, which are
    // drawn side by side on purpose, and those never drawn with this one: a
    // tie is drawn with its own cluster's ties only, a weak tie never with a tie
    const lines = links.flatMap((o, j) => {
      if (j === i || group.includes(j)) return [];
      if (tie ? !clusterTie(o) || clusterOf(o) !== clusterOf(l) : weakTie(l) && clusterTie(o)) return [];
      return [lineOf(j)].filter((x): x is Point[] => !!x);
    });
    const lineBoxes = tie ? lines.map((line) => boxOf(line)) : [];
    const near = (SIZES.stroke + SIZES.halo) * c + 1;
    // how far a shaft runs along another line, away from its own ends, where
    // arrows into and out of a node always gather; an arrow drawn again to
    // keep off the others there too (`along`, below) counts its ends as well
    const runOf = (shaft: Point[], lines: Point[][]) => {
      let run = 0;
      for (let k = 0; k + 1 < shaft.length; k++) {
        const m = mul(add(shaft[k], shaft[k + 1]), 0.5);
        if (!along && (len(sub(m, a)) < 0.45 * c || len(sub(m, b)) < 0.45 * c)) continue;
        if (lines.some((line) => toPath(m, line) < near)) run += len(sub(shaft[k + 1], shaft[k]));
      }
      return run;
    };
    // a tie's bend: the other ties of its frame that end at one of its own
    // two candidates, at which end, the way each leaves it and its line. Two
    // lines that leave one candidate the same way look like one line that
    // joins their far ends, two candidates of one shade, so a bend leaves
    // its ends at a clear angle to them; and it does not cross one of them
    // further on, where the two would close a loop and each seem to go on
    // along the other. A weak tie drawn again to keep `apart`: the other
    // weak ties into one of its own two candidates, all drawn in the full
    // view, which it does not cross away from that candidate, where the two
    // would swap sides just before it
    const weak = weakTie(l);
    // a Death Blossom's tie, from a stem's candidate to a petal's
    // (docs/hint-drawing-sets.md, decision 15): it keeps its crossings with
    // the other ties where they show, never under a digit, which is cut out
    // of both lines, so the two would seem to bend into each other there
    const blossom = weak && (l.fromSet !== undefined || l.toSet !== undefined);
    const hiddenOf = (shaft: Point[]) => (blossom ? lines.reduce((n, line) => n + crossingsOf(shaft, line).filter((p) => underDigit(p, layout, marked)).length, 0) : 0);
    // and it crosses the other ties of its stem as seldom as the drawings
    // it tries allow, a crossing ranked before its length, so a reader
    // following one tie from the stem seldom ends at another's petal
    // (readability report M11)
    const crossOf = (shaft: Point[]) => (blossom ? lines.reduce((n, line) => n + crossingsOf(shaft, line).length, 0) : 0);
    const forks =
      tie || (weak && apart)
        ? links.flatMap((o, j) => {
            if (j === i || (tie ? !clusterTie(o) || clusterOf(o) !== clusterOf(l) : !weakTie(o) || group.includes(j))) return [];
            const line = lineOf(j);
            if (!line) return [];
            return [ends[i].fromCd, ends[i].toCd].flatMap((cd, end) => {
              const at = layout.centre(cd);
              if (key(ends[j].fromCd) === key(cd)) return [{ end, at, line, lb: boxOf(line), dir: unit(sub(line[1], line[0])) }];
              if (key(ends[j].toCd) === key(cd)) return [{ end, at, line, lb: boxOf(line), dir: unit(sub(line[line.length - 2], line[line.length - 1])) }];
              return [];
            });
          })
        : [];
    // the least angle between the way a shaft leaves an end and the way a
    // tie it shares that end with leaves it, and whether it crosses such a
    // tie beyond that end's mark (a weak tie's: a quarter of a cell from it)
    const forkOf = (shaft: Point[], box: ReturnType<typeof boxOf>) => {
      const n = shaft.length;
      const out = [unit(sub(shaft[1], shaft[0])), unit(sub(shaft[n - 2], shaft[n - 1]))];
      let angle = Math.PI;
      let crossed = false;
      for (const { end, at, line, dir, lb } of forks) {
        angle = Math.min(angle, Math.acos(Math.max(-1, Math.min(1, out[end].x * dir.x + out[end].y * dir.y))));
        crossed ||= crossesBeyond(shaft, box, line, lb, at, (tie ? FORK_FREE : WEAK_FREE) * c);
      }
      return { angle, crossed };
    };
    // a tie's bend: how far it runs `beside` another tie of its frame,
    // nearer than RAIL and within 30 degrees of along it, away from its own
    // ends, and a cell more for each tie it crosses twice, a loop round it
    // or, near it, a braided double line between the crossings
    const railOf = (shaft: Point[], box: ReturnType<typeof boxOf>, beside: boolean) => {
      const reach = RAIL * c;
      let rail = 0;
      lines.forEach((line, k) => {
        const lb = lineBoxes[k];
        if (Math.max(lb.x0 - box.x1, box.x0 - lb.x1, lb.y0 - box.y1, box.y0 - lb.y1) > reach) return;
        for (let q = 0; beside && q + 1 < shaft.length; q++) {
          const m = mul(add(shaft[q], shaft[q + 1]), 0.5);
          if (len(sub(m, a)) < 0.45 * c || len(sub(m, b)) < 0.45 * c) continue;
          const step = sub(shaft[q + 1], shaft[q]);
          let [least, at] = [Infinity, 0];
          for (let p = 0; p + 1 < line.length; p++) {
            const d = distToSegment(m, line[p], line[p + 1]);
            if (d < least) [least, at] = [d, p];
          }
          const other = unit(sub(line[at + 1], line[at]));
          if (least < reach && Math.abs(step.x * other.x + step.y * other.y) >= Math.cos(Math.PI / 6) * len(step)) rail += len(step);
        }
        if (crossings(shaft, line) >= 2) rail += c;
      });
      return rail;
    };

    // a candidate drawing: straight (no control point), one arc (one), or,
    // where marks box in both ends, an arc that leaves and arrives steeply,
    // each end on its own (two); scored by how clear it keeps of the hint's
    // other marks and the other arrows' ends, along its whole length and its
    // head (G9, G10), and a colouring's line by how little it runs along a
    // grid line, where its dashes would merge with the line
    const shape = (controls: Point[]) => {
      const first = controls[0];
      const last = controls[controls.length - 1];
      // a bent line leaves and arrives along its first and last bends, where
      // its mark reaches that way; spread beside another between the same
      // two nodes, it leaves and arrives beside it as well, each end moved
      // round its mark, so the two have two heads, apart: by its spread, or,
      // another of them drawn before it, a pair's width from that one's end
      // on the side of it its own middle lies, so the two never cross there
      const across = perp(alongOf(i));
      const middle = controls.length === 2 ? cubic(a, controls[0], controls[1], b, 0.5) : controls.length ? quad(a, controls[0], b, 0.5) : a;
      const side = spread && besideMid ? Math.sign((middle.x - besideMid.x) * across.x + (middle.y - besideMid.y) * across.y) || Math.sign(spread) : 0;
      // (a step with no sets keeps its ends where they were before phase 4)
      const rim = (p: Point, cd: CellDigit, way: Point) => {
        const reach = reachAt(layout, cd, way) + gap;
        if (!spread || !sets) return add(p, mul(way, reach));
        const round = perp(way);
        // how far round the mark the end is moved, as an angle from `way`:
        // by its spread along the tangent there, or a pair's width of rim
        // from the other's end, measured round the mark, not along the
        // tangent (which shrinks once the end is put back on the rim)
        let turn = Math.atan2(shift.x * round.x + shift.y * round.y, reach);
        if (beside) {
          const other = len(sub(beside[0], p)) < len(sub(beside[beside.length - 1], p)) ? beside[0] : beside[beside.length - 1];
          const towards = round.x * across.x + round.y * across.y;
          const d = sub(other, p);
          const at = Math.atan2(d.x * round.x + d.y * round.y, d.x * way.x + d.y * way.y);
          const by = (Math.abs(towards) > 0.2 ? Math.sign(towards) * side : -Math.sign(at) || 1) * SIZES.pair * c;
          turn = at + by / reach;
          // but never round to the far side of its mark, where the line
          // would leave back over its own candidate or lay its head on
          // its target's digit (review round 4): beyond TURN_MOST of its
          // way, a pair's width along the tangent, which cannot pass 90°
          if (Math.abs(turn) > TURN_MOST) turn = Math.atan2(d.x * round.x + d.y * round.y + by, reach);
          turn = Math.max(-TURN_MOST, Math.min(TURN_MOST, turn));
        }
        const w = add(mul(way, Math.cos(turn)), mul(round, Math.sin(turn)));
        return add(p, mul(w, reachAt(layout, cd, w) + gap));
      };
      const out = first && unit(sub(first, a));
      const into = last && unit(sub(last, b));
      const tail = out ? rim(a, fromCd, out) : add(add(a, mul(u, ra)), shift);
      const tip = into ? rim(b, toCd, into) : add(sub(b, mul(u, rb)), shift);
      const dir = unit(sub(tip, last ?? tail));
      const hasHead = !l.undirected && len(sub(tip, tail)) > headLength * 1.4;
      const head = hasHead ? headAt(tip, dir, layout) : [];
      const at = (s: number) =>
        controls.length === 2
          ? cubic(tail, controls[0], controls[1], tip, s)
          : controls.length === 1
            ? quad(tail, controls[0], tip, s)
            : add(tail, mul(sub(tip, tail), s));
      const shaft = Array.from({ length: 21 }, (_, k) => at(k / 20));
      // the head's room from the digits round its target, a weak tie's ends'
      // from the other marks of their cells (none: all clear)
      const headRoom = head.length ? Math.min(...round.map((o) => toPath(o.p, [], head) - o.r)) : weak ? Math.min(endRoom(fromCd, tail), endRoom(toCd, tip)) : Infinity;
      if (!tie) {
        const trace = [...shaft, ...head];
        const { lined, boxed } = l.undirected && controls.length ? alongGridLines(at, layout) : { lined: 0, boxed: 0 };
        const fork = forks.length && forkOf(shaft, boxOf(shaft)).crossed ? FORK_CROSSED * c : 0;
        return {
          tail,
          tip,
          dir,
          head,
          trace,
          shaft,
          controls,
          mid: at(0.5),
          room: clearanceOf(shaft, othersInto(dir), layout, inside, head),
          run: runOf(shaft, lines),
          headRoom,
          lined,
          boxed,
          fork,
          rail: 0,
          hidden: hiddenOf(shaft),
          cross: crossOf(shaft),
          // how often it crosses the other of its pair drawn before it, side by side (review round 3)
          pairX: sets && beside ? crossings(shaft, beside) : 0,
          // how far it keeps off the other candidates of its digit (M7): negative over one
          stray: strayOf(shaft, head),
          path: undefined as string | undefined
        };
      }
      // a tie tries many bends among many marks and lines, and only those
      // near a bend can tell it from another: its room is never told apart
      // beyond `need` (better, ok), and a mark or a line farther than that
      // from its box leaves the room and the run as they are; the run, the
      // rail and the grid lines are worked out only when a choice comes to them
      const box = boxOf(shaft);
      const reach = (o: Obstacle) => {
        if (o.q) return true;
        const dx = Math.max(box.x0 - o.p.x, 0, o.p.x - box.x1);
        const dy = Math.max(box.y0 - o.p.y, 0, o.p.y - box.y1);
        return dx * dx + dy * dy <= (o.r + need + 1) * (o.r + need + 1);
      };
      const room = Math.min(clearanceOf(shaft, others.filter(reach), layout, inside), need);
      let fork: number | undefined;
      let run: number | undefined;
      let rail: number | undefined;
      let grid: { lined: number; boxed: number } | undefined;
      return {
        tail,
        tip,
        dir,
        head,
        trace: shaft,
        shaft,
        controls,
        mid: at(0.5),
        room,
        hidden: 0,
        cross: 0,
        pairX: 0,
        stray: Infinity,
        path: undefined as string | undefined,
        get run() {
          return (run ??= runOf(
            shaft,
            lines.filter((_, k) => {
              const lb = lineBoxes[k];
              return Math.max(lb.x0 - box.x1, box.x0 - lb.x1, lb.y0 - box.y1, box.y0 - lb.y1) <= near + 1;
            })
          ));
        },
        headRoom,
        get lined() {
          return (grid ??= controls.length ? alongGridLines(at, layout) : { lined: 0, boxed: 0 }).lined;
        },
        get boxed() {
          return (grid ??= controls.length ? alongGridLines(at, layout) : { lined: 0, boxed: 0 }).boxed;
        },
        // how far it misses a clear angle off a tie it shares an end with, as
        // a length a cell from the end, and FORK_CROSSED more where it
        // crosses one
        get fork() {
          if (fork === undefined) {
            const { angle, crossed } = forkOf(shaft, box);
            fork = Math.max(0, FORK_ANGLE - angle) * c + (crossed ? FORK_CROSSED * c : 0);
          }
          return fork;
        },
        // how far a bend off each end runs beside another tie of its frame
        // (an arc that does so runs there along the bulge the marks need,
        // and its run counts), and a cell for each tie it crosses twice
        get rail() {
          return (rail ??= controls.length ? railOf(shaft, box, controls.length === 2) : 0);
        }
      };
    };
    type Shape = ReturnType<typeof shape>;
    // a drawing that keeps clear of the marks, runs along no other arrow,
    // nor along a grid line, and lands its head off the target cell's other
    // digits; failing that, in that order: a head on a digit is painted
    // back over the cut (G11), an arrow lost in another is not. A tie's
    // bend also leaves its ends apart from the ties it shares them with,
    // which comes after the marks and before the other lines; a slight miss
    // with no crossing is better than running beside another tie or along
    // a box line or the board's edge. It then keeps from running beside
    // another tie of its frame, nearer than its halo or not, and from
    // crossing one twice. A weak tie drawn again to keep apart crosses no
    // other into its candidates, after the marks
    const lining = 0.1 * c;
    const slight = FORK_SLIGHT * c;
    // (all but a Death Blossom tie's crossings of the other ties, which may be
    // more than any drawing can leave out: they rank the drawings tried, and
    // have one short pass of their own below, never the whole search)
    const clean = (s: Shape) =>
      s.room >= need && s.hidden === 0 && s.fork === 0 && s.rail <= 0.3 * c && s.run <= 0.3 * c && s.pairX === 0 && s.stray >= 0 && s.lined <= lining && s.headRoom >= 0;
    const ok = clean;
    const better = (x: Shape, y: Shape) => {
      const [rx, ry] = [Math.min(x.room, need), Math.min(y.room, need)];
      if (Math.abs(rx - ry) > 0.01) return rx > ry;
      if (x.hidden !== y.hidden) return x.hidden < y.hidden;
      if (x.cross !== y.cross) return x.cross < y.cross;
      if (Math.abs(x.fork - y.fork) > 1) {
        if (x.fork <= slight && y.fork <= slight) {
          const [wx, wy] = [x, y].map((s) => Math.max(s.rail - 0.3 * c, 0) + Math.max(s.boxed - lining, 0));
          if (Math.abs(wx - wy) > 1) return wx < wy;
        }
        return x.fork < y.fork;
      }
      const [ax, ay] = [Math.max(x.rail, 0.3 * c), Math.max(y.rail, 0.3 * c)];
      if (Math.abs(ax - ay) > 1) return ax < ay;
      const [ux, uy] = [Math.max(x.run, 0.3 * c), Math.max(y.run, 0.3 * c)];
      if (Math.abs(ux - uy) > 1) return ux < uy;
      // (two links side by side, crossing, read as two that swap)
      if (x.pairX !== y.pairX) return x.pairX < y.pairX;
      // (over a candidate of its own digit, the arrow seems to stop there: M7)
      const [sx, sy] = [Math.min(x.stray, 0), Math.min(y.stray, 0)];
      if (Math.abs(sx - sy) > 0.01) return sx > sy;
      const [gx, gy] = [Math.max(x.lined, lining), Math.max(y.lined, lining)];
      if (Math.abs(gx - gy) > 1) return gx < gy;
      return Math.min(x.headRoom, 0) > Math.min(y.headRoom, 0) + 0.01;
    };

    // between two equally good drawings, the one bending towards the board's middle
    const pickOf = (p: Shape, q: Shape) =>
      better(p, q) ? p : better(q, p) ? q : len(sub(p.controls[0], centre)) <= len(sub(q.controls[0], centre)) ? p : q;

    // a Death Blossom's tie along the row or column its two candidates share
    // (below): straight along the line, and round each stretch of it that
    // comes too near something it keeps off (another candidate of its digit,
    // a mark, another tie's end, a tab) a bump to one side, its top as low as
    // passes that and as long as covers it, its slopes eased in and out at
    // two steepnesses; a bump that would reach an end comes off or into that
    // end instead
    const detours = (): Shape[] => {
      const span = len(sub(b, a));
      const out: Shape[] = [];
      const pt = (q: Point) => `${f(q.x)} ${f(q.y)}`;
      for (const side of [1, -1]) {
        const across = mul(perp(u), side);
        const P = (s: number, h: number) => add(add(a, mul(u, s)), mul(across, h));
        // what lies on the line: how far along it, and how far to this side the line must be to pass it there
        const blocks = others
          .flatMap((o) => {
            if (o.q) return [];
            const v = sub(o.p, a);
            const [s, h] = [v.x * u.x + v.y * u.y, v.x * across.x + v.y * across.y];
            const R = o.r + need + 1;
            return Math.abs(h) < R && s > ra - R && s < span - rb + R ? [{ s, top: h + R, R }] : [];
          })
          .sort((x, y) => x.s - y.s);
        if (!blocks.length) continue;
        for (const slope of [2.5, 3.5]) {
          // the bumps, two whose slopes would meet run into one
          const bumps: { s0: number; s1: number; top: number }[] = [];
          for (const k of blocks) {
            const last = bumps[bumps.length - 1];
            if (last && k.s - k.R / 2 - slope * k.top < last.s1 + slope * last.top) {
              last.s1 = Math.max(last.s1, k.s + k.R / 2);
              last.top = Math.max(last.top, k.top);
            } else bumps.push({ s0: k.s - k.R / 2, s1: k.s + k.R / 2, top: k.top });
          }
          const d: string[] = [];
          const pts: Point[] = [];
          let along = -Infinity;
          let fails = false;
          const line = (q: Point) => {
            const p = pts[pts.length - 1];
            const n = Math.max(1, Math.ceil(len(sub(q, p)) / (0.08 * c)));
            for (let k = 1; k <= n; k++) pts.push(add(p, mul(sub(q, p), k / n)));
            d.push(`L ${pt(q)}`);
          };
          const curve = (p1: Point, p2: Point, q: Point) => {
            const p0 = pts[pts.length - 1];
            for (let k = 1; k <= 16; k++) pts.push(cubic(p0, p1, p2, q, k / 16));
            d.push(`C ${pt(p1)} ${pt(p2)} ${pt(q)}`);
          };
          // the line goes on along the board, never back
          const onTo = (s: number) => {
            if (s < along - 0.01) fails = true;
            along = s;
          };
          let tail: Point;
          let tip: Point | undefined;
          bumps.forEach(({ s0, s1, top }, k) => {
            const w = slope * top;
            if (k === 0 && s0 - w < ra + 0.1 * c) {
              // off the start, straight into the top
              if (s0 <= ra) fails = true;
              const to = P(s0, top);
              const off = unit(sub(to, a));
              tail = add(a, mul(off, reachAt(layout, fromCd, off) + gap));
              pts.push(tail);
              d.push(`M ${pt(tail)}`);
              const third = len(sub(to, tail)) / 3;
              curve(add(tail, mul(off, third)), P(s0 - third, top), to);
              onTo(s0);
            } else {
              if (k === 0) {
                tail = P(ra, 0);
                pts.push(tail);
                d.push(`M ${pt(tail)}`);
                onTo(ra);
              }
              onTo(s0 - w);
              line(P(s0 - w, 0));
              curve(P(s0 - w / 2, 0), P(s0 - w / 2, top), P(s0, top));
              onTo(s0);
            }
            if (s1 > s0) line(P(s1, top));
            onTo(s1);
            if (k === bumps.length - 1 && s1 + w > span - rb - 0.1 * c) {
              // off the top, straight into the end
              if (s1 >= span - rb) fails = true;
              const from = P(s1, top);
              const into = unit(sub(from, b));
              tip = add(b, mul(into, reachAt(layout, toCd, into) + gap));
              const third = len(sub(tip, from)) / 3;
              curve(P(s1 + third, top), add(tip, mul(into, third)), tip);
            } else {
              curve(P(s1 + w / 2, top), P(s1 + w / 2, 0), P(s1 + w, 0));
              onTo(s1 + w);
            }
          });
          if (!tip) {
            onTo(span - rb);
            tip = P(span - rb, 0);
            line(tip);
          }
          if (fails) continue;
          const at = (t: number) => {
            const x = Math.max(0, Math.min(1, t)) * (pts.length - 1);
            const k = Math.min(Math.floor(x), pts.length - 2);
            return add(pts[k], mul(sub(pts[k + 1], pts[k]), x - k));
          };
          const { lined, boxed } = alongGridLines(at, layout);
          out.push({
            tail: tail!,
            tip,
            dir: unit(sub(tip, pts[pts.length - 2])),
            head: [],
            trace: pts,
            shaft: pts,
            controls: [],
            mid: halfway(pts),
            room: clearanceOf(pts, others, layout, inside),
            run: runOf(pts, lines),
            headRoom: Math.min(endRoom(fromCd, tail!), endRoom(toCd, tip)),
            lined,
            boxed,
            fork: forks.length && forkOf(pts, boxOf(pts)).crossed ? FORK_CROSSED * c : 0,
            rail: 0,
            hidden: hiddenOf(pts),
            cross: crossOf(pts),
            pairX: 0,
            stray: Infinity,
            path: d.join(' ')
          });
        }
      }
      return out;
    };
    // how long a drawing is, with what of it the digits it crosses cut out counted twice
    const costOf = (s: Shape) => {
      let length = 0;
      for (let k = 1; k < s.shaft.length; k++) length += len(sub(s.shaft[k], s.shaft[k - 1]));
      return length + cutUnderDigits(s.shaft, layout, marked);
    };

    let best = shape([]);
    // a weak tie boxed in at an end, by marks beside its candidate there,
    // or drawn again to keep apart from another weak tie into it: it comes
    // into each end from a side where the end is clearly its candidate's
    // (endRoom), a control point along that way off each end, as near or
    // far as the marks between need; the gentlest that does. Kept apart, it
    // tries these first, so it turns from its line no more than it must
    const steer = () => {
      const span = len(sub(b, a));
      const ways = (from: Point, cd: CellDigit, r: number, along: Point) =>
        TURNS.flatMap((t) => {
          const w = rotate(along, t);
          return endRoom(cd, add(from, mul(w, r))) >= 0 ? [{ w, t: Math.abs(t) }] : [];
        });
      const into = ways(b, toCd, rb, mul(u, -1));
      const tries = ways(a, fromCd, ra, u)
        .flatMap((p) => into.map((q) => ({ p, q })))
        .sort((x, y) => x.p.t + x.q.t - (y.p.t + y.q.t));
      for (const { p, q } of tries)
        // (along its line at both ends, the reach makes no odds: one straight line)
        for (const ka of p.t || q.t ? REACH : REACH.slice(0, 1))
          for (const kb of p.t || q.t ? REACH : REACH.slice(0, 1)) {
            const s = shape([add(add(a, mul(p.w, ka * span)), shift), add(add(b, mul(q.w, kb * span)), shift)]);
            if (better(s, best)) best = s;
            if (ok(best)) return;
          }
    };
    if (weak && apart && !ok(best)) steer();
    if (!ok(best)) {
      // one gentle arc, the smallest that does, on the side with more room
      // (the board's middle on a tie, so the choice never rests on
      // rounding); turning midway first, then nearer either end, which lets
      // an arrow come in steeply past a mark or a digit beside its target,
      // or leave steeply past one beside its start; if none does, the
      // clearest drawing of all
      for (const bulge of SIZES.bulges) {
        for (const at of [0.5, 0.78, 0.22, 0.9, 0.1, 0.65, 0.35, 1, 0]) {
          const base = add(a, mul(sub(b, a), at));
          const [p, q] = [1, -1].map((side) => shape([add(add(base, mul(perp(u), side * bulge * c * 2)), shift)]));
          const pick = pickOf(p, q);
          if (better(pick, best)) best = pick;
          if (ok(best)) break;
        }
        if (ok(best)) break;
      }
    }
    // what a bend off each end can mend: the marks, and a tie's fork, its
    // run along another tie and its loop round one, a weak tie's crossing,
    // an arrow's run along another drawn again to keep off it; not the grid
    // lines alone, which a bend off each end escapes only to run beside the
    // ties it then has to pass
    // (a Death Blossom tie's crossings of the other ties rank the drawings
    // these searches try, but start none: below, one short pass of its own)
    const mend = (s: Shape) => s.room < need || s.hidden > 0 || s.fork > 0 || s.stray < 0 || ((tie || along) && (s.rail > 0.3 * c || s.run > 0.3 * c));
    if (mend(best)) {
      // marks beside both ends on the line: one arc cannot leave steeply and
      // arrive steeply too, so two control points, one off each end, on one
      // side, leaning in, square or out; the smallest that does. A tie
      // tries them too when no arc leaves its ends apart from the other
      // ties there, or keeps off their lines; a weak tie when no arc keeps
      // from crossing another into its candidate
      for (const k of [0.4, 0.6, 0.8, 1.1, 1.5, 2]) {
        for (const lean of [0, 0.35, -0.35]) {
          const [p, q] = [1, -1].map((side) => {
            const off = mul(perp(u), side * k * c);
            return shape([add(add(add(a, off), mul(u, lean * k * c)), shift), add(add(sub(b, mul(u, lean * k * c)), off), shift)]);
          });
          const pick = pickOf(p, q);
          if (better(pick, best)) best = pick;
          if (ok(best)) break;
        }
        if (ok(best)) break;
      }
    }
    if (tie && mend(best)) {
      // a tie whose ends each have ties beside its line, on either side: it
      // leaves one end to one side and comes into the other from the other,
      // apart from them both, a control point off each end on either side;
      // the smallest that does
      for (const k of [0.4, 0.6, 0.8, 1.1, 1.5]) {
        for (const lean of [0, 0.35, -0.35]) {
          const [p, q] = [1, -1].map((side) => {
            const off = mul(perp(u), side * k * c);
            return shape([add(add(add(a, off), mul(u, lean * k * c)), shift), add(sub(sub(b, mul(u, lean * k * c)), off), shift)]);
          });
          const pick = pickOf(p, q);
          if (better(pick, best)) best = pick;
          if (ok(best)) break;
        }
        if (ok(best)) break;
      }
    }

    // a Death Blossom tie clean of everything but the other ties it crosses:
    // a few arcs, either way round, one off each end or one off both; never
    // the full search, which may find no drawing without a crossing and
    // would cost a phone a second (review of the readability pass)
    // (not a tie along the row or column its two candidates share: it runs
    // along it, below, as phase 4's first review settled)
    const alongLine = group.length === 1 && (fromCd.cell % 9 === toCd.cell % 9 || Math.floor(fromCd.cell / 9) === Math.floor(toCd.cell / 9));
    if (blossom && !alongLine && clean(best) && best.cross > 0) {
      for (const k of [0.6, 1.1, 2]) {
        for (const two of [false, true]) {
          const [p, q] = [1, -1].map((side) => {
            const off = mul(perp(u), side * k * c);
            return shape([add(add(a, off), shift), two ? add(sub(b, off), shift) : add(add(b, off), shift)]);
          });
          const pick = pickOf(p, q);
          if (better(pick, best)) best = pick;
          if (best.cross === 0) break;
        }
        if (best.cross === 0) break;
      }
    }

    if (weak && !apart && (best.room < need || best.headRoom < 0 || best.hidden > 0)) steer();
    // a Death Blossom's tie whose two candidates share a row or a column of
    // the board runs along it, as it would straight, bending only round what
    // it keeps off there (another candidate of its digit, most often), where
    // that keeps clear of everything a drawing keeps clear of, and the
    // drawing found does not or is longer, counting what of it the digits
    // it crosses cut out twice
    if (blossom && alongLine) {
      for (const s of detours()) if (clean(s) && (!clean(best) || costOf(s) < costOf(best) - 1)) best = s;
    }

    const { tail, tip, dir, head, trace, controls, mid } = best;
    chosen[i] = best.shaft;
    kept[i] = { room: best.room, headRoom: best.headRoom, run: best.run };
    // the shaft runs a little under the head so no seam shows between them
    const end = head.length ? sub(tip, mul(dir, headLength * 0.75)) : tip;
    const pt = (q: Point) => `${f(q.x)} ${f(q.y)}`;
    const d =
      best.path ??
      (controls.length === 2
        ? `M ${pt(tail)} C ${pt(controls[0])} ${pt(controls[1])} ${pt(end)}`
        : controls.length === 1
          ? `M ${pt(tail)} Q ${pt(controls[0])} ${pt(end)}`
          : `M ${pt(tail)} L ${pt(end)}`);
    if (tie) return { kind: 'tie', link: i, d, trace: best.shaft };
    return { kind: 'arrow', link: i, d, head, strong: l.strong, tail, mid, trace, ...(weak ? { undirected: true as const } : {}) };
  };

  const shapes = links.map((l, i) => draw(l, i));
  // on a step with sets, two links spread side by side whose ends close up
  // (the first bent, by a bar or a tab, and moved round its marks by its
  // spread alone, the later straight, which never looks at it): the first
  // is drawn again knowing the later, a pair's width of rim from its ends,
  // so the two have two heads (G10). The new drawing is kept only where
  // the ends are apart and it keeps as clear of the marks
  if (sets) {
    const apartAt = 0.85 * SIZES.pair * c;
    const closeUp = (i: number, j: number) => {
      const [p, q] = [chosen[i], chosen[j]];
      if (!p || !q) return false;
      return [p[0], p[p.length - 1]].some((e) => Math.min(len(sub(e, q[0])), len(sub(e, q[q.length - 1]))) < apartAt);
    };
    for (const group of new Set(groupOf)) {
      if (group.length < 2) continue;
      const [i, ...later] = group;
      if (shapes[i].kind !== 'arrow' || !later.some((j) => closeUp(i, j))) continue;
      const [was, then] = [chosen[i], kept[i]];
      const again = draw(links[i], i);
      if (!later.some((j) => closeUp(i, j)) && kept[i].room >= Math.min(then.room, need) - 0.01) shapes[i] = again;
      else {
        chosen[i] = was;
        kept[i] = then;
      }
    }
  }
  // two weak ties into one candidate that cross away from it, where they
  // would swap sides just before it: the earlier is drawn again knowing
  // the later, kept apart from it, or else the later knowing the earlier.
  // The new drawing is kept only where it crosses no weak tie into its
  // candidates and keeps as clear of the marks, its ends as clearly their
  // candidates', as the one it replaces
  const crosses = (i: number, j: number) => {
    if (j === i || !weakTie(links[i]) || !weakTie(links[j]) || groupOf[j] === groupOf[i] || !chosen[i] || !chosen[j]) return false;
    const at = [ends[i].fromCd, ends[i].toCd].find((cd) => key(cd) === key(ends[j].fromCd) || key(cd) === key(ends[j].toCd));
    return !!at && crossesBeyond(chosen[i]!, boxOf(chosen[i]!), chosen[j]!, boxOf(chosen[j]!), layout.centre(at), WEAK_FREE * c);
  };
  const crossing = (i: number) => links.some((_, j) => crosses(i, j));
  const redraw = (i: number) => {
    const [was, then] = [chosen[i], kept[i]];
    const again = draw(links[i], i, true);
    const now = kept[i];
    if (!crossing(i) && now.room >= Math.min(then.room, need) - 0.01 && now.headRoom >= Math.min(then.headRoom, 0) - 0.01) {
      shapes[i] = again;
      return true;
    }
    chosen[i] = was;
    kept[i] = then;
    return false;
  };
  links.forEach((_, i) => {
    for (let j = i + 1; j < links.length; j++) if (crosses(i, j) && !redraw(i)) redraw(j);
  });
  // two arrows that run along each other, near a node where arrows gather
  // (where an arrow's run along another is not counted), as the hint would
  // not draw them without its groups' bars and its sets' tabs: one of them
  // bent for a bar or a tab, onto the other. The one the bars and tabs
  // moved (of two, the later) is drawn again knowing the other, counting
  // its run along every other arrow from end to end, after the marks and
  // before its head's room (G10), or else the other; the new drawing is
  // kept only where it runs along none and keeps as clear of the marks
  if (sets && (sets.bars.length || sets.tabs.length)) {
    const touch = (SIZES.stroke + SIZES.halo) * c + 1;
    const directed = (k: number) => shapes[k].kind === 'arrow' && !links[k].undirected;
    // how far one line runs within a stroke and a halo of another
    const runAlong = (p: Point[], q: Point[]) => {
      let run = 0;
      for (let k = 0; k + 1 < p.length; k++) if (toPath(mul(add(p[k], p[k + 1]), 0.5), q) < touch) run += len(sub(p[k + 1], p[k]));
      return run;
    };
    const sharedRun = (lines: (Point[] | null)[], i: number, j: number) => {
      const [a, b] = [lines[i], lines[j]];
      return a && b ? Math.max(runAlong(a, b), runAlong(b, a)) : 0;
    };
    // or whose heads lie within a head's width of each other, one head
    // seeming to end two arrows
    const tipOf = (x: ArrowShape) => (x.kind === 'arrow' && x.head?.length ? x.head[0] : null);
    const tipGap = (drawn: ArrowShape[], i: number, j: number) => {
      const [p, q] = [tipOf(drawn[i]), tipOf(drawn[j])];
      return p && q ? len(sub(p, q)) : Infinity;
    };
    const headWidth = SIZES.headWidth * c;
    const runLimit = 0.3 * c;
    const together = (i: number, j: number, run = sharedRun(chosen, i, j)) => run > runLimit || tipGap(shapes, i, j) < headWidth;
    const pairs: [number, number][] = [];
    links.forEach((_, i) => {
      for (let j = i + 1; j < links.length; j++) if (directed(i) && directed(j) && groupOf[j] !== groupOf[i] && together(i, j)) pairs.push([i, j]);
    });
    if (pairs.length) {
      // (still a step with sets: its ends are joined and spread as its own)
      const plain = arrowShapes(links, layout, obstacles, { bars: [], tiles: [], tabs: [] });
      const plainLines = plain.map((s) => (s.kind === 'arrow' ? partsOf(s).shaft : null));
      const moved = (k: number) => plain[k].kind !== shapes[k].kind || (plain[k] as { d?: string }).d !== (shapes[k] as { d?: string }).d;
      // (its head as far from the other's as the plain drawing has them, up to a head's width)
      const redrawAlong = (k: number, other: number) => {
        const [was, then, shape] = [chosen[k], kept[k], shapes[k]];
        shapes[k] = draw(links[k], k, false, true);
        const apart = tipGap(shapes, k, other) >= Math.min(tipGap(plain, k, other), headWidth) - 0.5;
        if (kept[k].run <= runLimit && apart && kept[k].room >= Math.min(then.room, need) - 0.01) return true;
        chosen[k] = was;
        kept[k] = then;
        shapes[k] = shape;
        return false;
      };
      for (const [i, j] of pairs) {
        // Earlier redraws may have separated this pair.
        const now = sharedRun(chosen, i, j);
        if (!together(i, j, now)) continue;
        // Even if the plain arrows already overlap, a group can push one
        // much further along the other. Retry if it adds another 0.3 cell.
        const before = sharedRun(plainLines, i, j);
        if (before > runLimit && now <= before + runLimit) continue;
        if (now <= runLimit && tipGap(plain, i, j) <= tipGap(shapes, i, j) + 1) continue;
        const order = moved(i) && !moved(j) ? [i, j] : [j, i];
        if (!redrawAlong(order[0], order[1])) redrawAlong(order[1], order[0]);
      }
    }
  }
  return shapes;
}

/** a polyline's point halfway along it */
function halfway(path: Point[]): Point {
  let total = 0;
  for (let k = 1; k < path.length; k++) total += len(sub(path[k], path[k - 1]));
  let left = total / 2;
  for (let k = 1; k < path.length; k++) {
    const step = len(sub(path[k], path[k - 1]));
    if (step >= left && step > 0) return add(path[k - 1], mul(sub(path[k], path[k - 1]), left / step));
    left -= step;
  }
  return path[path.length - 1];
}

/** where two polylines cross */
function crossingsOf(p: Point[], q: Point[]): Point[] {
  const out: Point[] = [];
  const pb = boxOf(p);
  const qb = boxOf(q);
  if (qb.x0 > pb.x1 || pb.x0 > qb.x1 || qb.y0 > pb.y1 || pb.y0 > qb.y1) return out;
  for (let k = 1; k < p.length; k++)
    for (let m = 1; m < q.length; m++) {
      const [a, b, c, d] = [p[k - 1], p[k], q[m - 1], q[m]];
      if (!segmentsCross(a, b, c, d)) continue;
      const r = sub(b, a);
      const s = sub(d, c);
      const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / (r.x * s.y - r.y * s.x);
      out.push(add(a, mul(r, t)));
    }
  return out;
}

/**
 * The boxes the digits a cell shows take out of the lines (G11), with the
 * outline the cut-out draws round each (src/ui/styles.css .knockout, 4 CSS
 * px at the least, about 0.04 of a cell on a phone): a solved digit's in
 * the cell's middle, or each pencilled candidate's at its place, but those
 * the hint marks
 */
function digitBoxes(layout: Layout, cell: number, marked: Set<string>): { x0: number; y0: number; x1: number; y1: number }[] {
  const c = layout.cell;
  const x = layout.bounds.x0 + (cell % 9) * c;
  const y = layout.bounds.y0 + Math.floor(cell / 9) * c;
  const m = 0.04 * c;
  if (layout.solved?.(cell)) return [{ x0: x + 0.34 * c - m, y0: y + 0.29 * c - m, x1: x + 0.66 * c + m, y1: y + 0.71 * c + m }];
  const out: { x0: number; y0: number; x1: number; y1: number }[] = [];
  for (let digit = 1; digit <= 9; digit++) {
    const cd = { cell, digit };
    if (marked.has(key(cd)) || !layout.shown?.(cd)) continue;
    const p = layout.centre(cd);
    out.push({ x0: p.x - 0.064 * c - m, y0: p.y - 0.096 * c - m, x1: p.x + 0.064 * c + m, y1: p.y + 0.07 * c + m });
  }
  return out;
}

/** the cell a point of the board lies in, or -1 off the board */
function cellAt(p: Point, layout: Layout): number {
  const col = Math.floor((p.x - layout.bounds.x0) / layout.cell);
  const row = Math.floor((p.y - layout.bounds.y0) / layout.cell);
  return col < 0 || col > 8 || row < 0 || row > 8 ? -1 : row * 9 + col;
}

/** whether a point lies under a digit the board shows, cut out of the lines */
function underDigit(p: Point, layout: Layout, marked: Set<string>): boolean {
  const cell = cellAt(p, layout);
  return cell >= 0 && digitBoxes(layout, cell, marked).some((b) => p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1);
}

/** how much of a polyline runs under the digits the board shows, cut out of it */
function cutUnderDigits(path: Point[], layout: Layout, marked: Set<string>): number {
  const boxes = new Map<number, ReturnType<typeof digitBoxes>>();
  let cut = 0;
  for (let k = 1; k < path.length; k++) {
    const [p, q] = [path[k - 1], path[k]];
    const [from, to] = [cellAt({ x: Math.min(p.x, q.x), y: Math.min(p.y, q.y) }, layout), cellAt({ x: Math.max(p.x, q.x), y: Math.max(p.y, q.y) }, layout)];
    if (from < 0 || to < 0) continue;
    const cells: number[] = [];
    for (let row = Math.floor(from / 9); row <= Math.floor(to / 9); row++) for (let col = from % 9; col <= to % 9; col++) cells.push(row * 9 + col);
    for (const cell of cells) {
      if (!boxes.has(cell)) boxes.set(cell, digitBoxes(layout, cell, marked));
      for (const box of boxes.get(cell)!) {
        // the part of p-q inside the box (Liang-Barsky)
        let [t0, t1] = [0, 1];
        const v = sub(q, p);
        for (const [dv, lo, hi, pv] of [
          [v.x, box.x0, box.x1, p.x],
          [v.y, box.y0, box.y1, p.y]
        ]) {
          if (Math.abs(dv) < 1e-12) {
            if (pv < lo || pv > hi) t1 = -1;
            continue;
          }
          const [ta, tb] = [(lo - pv) / dv, (hi - pv) / dv];
          t0 = Math.max(t0, Math.min(ta, tb));
          t1 = Math.min(t1, Math.max(ta, tb));
        }
        if (t1 > t0) cut += (t1 - t0) * len(v);
      }
    }
  }
  return cut;
}

/** the turns tried off a boxed-in weak tie's ends, in radians (0, 23, 46 and 69 degrees), and how far its control points reach, fractions of the line */
const TURNS = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2];
/** the furthest round its mark, from the way it leaves or arrives, a pair's end is moved: 75 degrees */
const TURN_MOST = (75 * Math.PI) / 180;
const REACH = [0.15, 0.3, 0.5];
/** a direction turned by `t` radians */
const rotate = (v: Point, t: number): Point => ({ x: v.x * Math.cos(t) - v.y * Math.sin(t), y: v.x * Math.sin(t) + v.y * Math.cos(t) });

/** how many times two polylines cross */
function crossings(p: Point[], q: Point[]): number {
  const side = (a: Point, b: Point, r: Point) => Math.sign((b.x - a.x) * (r.y - a.y) - (b.y - a.y) * (r.x - a.x));
  let n = 0;
  for (let k = 1; k < p.length; k++)
    for (let m = 1; m < q.length; m++) if (side(p[k - 1], p[k], q[m - 1]) * side(p[k - 1], p[k], q[m]) < 0 && side(q[m - 1], q[m], p[k - 1]) * side(q[m - 1], q[m], p[k]) < 0) n++;
  return n;
}

/** whether a polyline crosses another (each with the box round it) further than `free` from `at` along the first */
function crossesBeyond(p: Point[], pb: ReturnType<typeof boxOf>, q: Point[], qb: ReturnType<typeof boxOf>, at: Point, free: number): boolean {
  // two lines whose boxes do not meet do not cross
  if (qb.x0 > pb.x1 || pb.x0 > qb.x1 || qb.y0 > pb.y1 || pb.y0 > qb.y1) return false;
  const side = (a: Point, b: Point, r: Point) => Math.sign((b.x - a.x) * (r.y - a.y) - (b.y - a.y) * (r.x - a.x));
  for (let k = 1; k < p.length; k++) {
    if (len(sub(p[k - 1], at)) < free || len(sub(p[k], at)) < free) continue;
    for (let m = 1; m < q.length; m++)
      if (side(p[k - 1], p[k], q[m - 1]) * side(p[k - 1], p[k], q[m]) < 0 && side(q[m - 1], q[m], p[k - 1]) * side(q[m - 1], q[m], p[k]) < 0) return true;
  }
  return false;
}

/** the distance between two neighbouring digits' places in a cell */
const pitchOf = (layout: Layout, cell: number) => len(sub(layout.centre({ cell, digit: 2 }), layout.centre({ cell, digit: 1 })));

/** the room a cell's pencilled digit takes in the arrows, cut-out margin and all: its share of the pitch */
const glyphOf = (layout: Layout, cell: number) => 0.3 * pitchOf(layout, cell) + 0.02 * layout.cell;

/** a drawn arrow's shaft (its points along the line) and head */
const partsOf = (s: Extract<ArrowShape, { kind: 'arrow' }>) => ({ shaft: s.trace.slice(0, s.trace.length - s.head.length), head: s.head });

/**
 * Where the start markers go (G14): beside the first node of every branch
 * that infers something (a branch of ties only, a colouring's cluster or a
 * Death Blossom's weak tie, has no reading order, nor has a petal's lock,
 * which draws nothing; a chain of sets goes on through each set, so it has
 * one start). The dot stays inside its node's cell and off the places of the
 * cell's other digits, so it never sits on a grid line or reads as part of
 * a pencilled digit, and keeps clear of the arrows, the ties and the other
 * marks, at the largest size it is drawn, nearer its own node than any
 * other mark, so it never seems to mark the node the first arrow leaves
 * from after a switch: upper left when that is clear, then round the
 * clock, else wherever has most room among the places that are its node's.
 * `shapes` are the arrows already worked out, when the board has them;
 * `sets` the hint's groups' bars, which a dot keeps off, the whole of each,
 * and its sets' letter tabs. A chain that opens inside a set (a link
 * between two of its digits, which draws nothing) has its dot by the
 * candidate of its first node nearest the first line drawn
 */
export function startMarkers(
  links: ChainLink[],
  layout: Layout,
  obstacles: CellDigit[] = [],
  shapes: ArrowShape[] = arrowShapes(links, layout, obstacles),
  sets?: SetShapes
): (Point & { link: number; at: CellDigit })[] {
  const c = layout.cell;
  const dot = SIZES.dotLarge * c;
  // a cell line's half width, a box line's when the edge is one, and a little more
  const line = (box: boolean) => (box ? 0.03 : 0.0075) * c + 0.005 * c;
  const arrows = shapes.flatMap((s) => (s.kind === 'arrow' ? [partsOf(s)] : []));
  const ties = shapes.flatMap((s) => (s.kind === 'tie' ? [s.trace] : []));
  const out: (Point & { link: number; at: CellDigit })[] = [];
  links.forEach((l, i) => {
    if (goesOn(links, i)) return;
    // the branch's links, up to the next branch
    let j = i;
    while (j + 1 < links.length && goesOn(links, j + 1)) j++;
    // a branch that draws no arrow (a colouring's ties, a Death Blossom's
    // weak ties and the petals' locks inside them) claims no reading order
    if (links.slice(i, j + 1).every((b) => b.undirected || insideSet(b))) return;
    const next = links.slice(i, j + 1).find((b) => !silent(b)) ?? l;
    const at = memberOf(l.from, layout, centroidOf(next.to, layout));
    const a = layout.centre(at);
    // beside its mark, the gap's half and the dot off it, which way it lies
    const reach = (dir: Point) => reachAt(layout, at, dir) + (SIZES.gap * c) / 2 + dot;
    const own = new Set(l.from.map(key));
    // its cell's square, and the places of the cell's other digits
    const col = at.cell % 9;
    const row = Math.floor(at.cell / 9);
    const x0 = layout.bounds.x0 + col * c;
    const y0 = layout.bounds.y0 + row * c;
    const pitch = len(sub(layout.centre({ cell: at.cell, digit: 2 }), layout.centre({ cell: at.cell, digit: 1 })));
    const marks = obstacles.filter((cd) => !own.has(key(cd))).map((cd) => ({ p: layout.centre(cd), r: radius(layout, cd) }));
    const others: Obstacle[] = [
      ...marks,
      ...(sets?.bars ?? []).map((bar) => ({ p: bar.a, q: bar.b, r: barHalf(layout) })),
      ...tabObstacles(sets, layout),
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9]
        .filter((d) => d !== at.digit && (layout.shown?.({ cell: at.cell, digit: d }) ?? true))
        .map((d) => ({ p: layout.centre({ cell: at.cell, digit: d }), r: 0.3 * pitch }))
    ];
    // clear enough: the first such side in the order below wins
    const enough = (SIZES.gap * c) / 2;
    let best: { p: Point; room: number; owned: boolean } | null = null;
    for (let k = 0; k < 8; k++) {
      const angle = Math.PI * (1.25 + k / 4);
      const dir = { x: Math.cos(angle), y: Math.sin(angle) };
      const p = add(a, mul(dir, reach(dir)));
      const room =
        Math.min(
          ...others.map((o) => (o.q ? distToSegment(p, o.p, o.q) : len(sub(p, o.p))) - o.r),
          p.x - x0 - line(col % 3 === 0),
          x0 + c - p.x - line(col % 3 === 2),
          p.y - y0 - line(row % 3 === 0),
          y0 + c - p.y - line(row % 3 === 2),
          ...arrows.map((s) => toPath(p, s.shaft, s.head) - (SIZES.stroke * c) / 2),
          ...ties.map((tie) => toPath(p, tie) - 0.015 * c)
        ) - dot;
      // the node's own: its rim nearer than any other mark's, by a margin
      const owned = len(sub(p, a)) - reachAt(layout, at, dir) + 0.02 * c <= Math.min(...marks.map((m) => len(sub(p, m.p)) - m.r));
      if (room >= enough && owned) {
        best = { p, room, owned };
        break;
      }
      const rank = (x: { room: number; owned: boolean }) => (x.owned && x.room > -dot / 2 ? 1e6 : 0) + x.room;
      if (!best || rank({ room, owned }) > rank(best) + 0.5) best = { p, room, owned };
    }
    out.push({ ...best!.p, link: i, at });
  });
  return out;
}

/**
 * Where the walk's numbers go (G14): on each arrow's own shaft, in link
 * order, as near its middle as keeps clear of the numbers already placed,
 * the hint's marks, the start dots and every head (its own included), at
 * the largest size a number is drawn, and off the digits the board shows
 * (a pencilled digit, a solved one) at the size a wide board draws it;
 * beside the shaft when nothing on it is clear; the clearest place when
 * nothing is. Corner brackets take theirs on the first clear corner, by
 * the same rules. A colouring's numbers keep a gap from each other and from
 * the marks too, and are placed without its ties, which are never drawn
 * with them. A number keeps off the groups' bars and the sets' letter tabs
 * (`sets`) as off the marks
 */
export function badgePoints(
  shapes: ArrowShape[],
  layout: Layout,
  obstacles: CellDigit[],
  dots: Point[] = [],
  sets?: SetShapes
): Map<number, Point> {
  const c = layout.cell;
  const r = SIZES.badgeLarge * c;
  const small = SIZES.badge * c;
  const marks = obstacles.map((cd) => ({ p: layout.centre(cd), r: radius(layout, cd) }));
  // a group's bar, which a number keeps off, the whole of it, as off a mark, and a set's letter tab
  const bars = (sets?.bars ?? []).map((bar) => ({ p: bar.a, q: bar.b, r: barHalf(layout) }));
  const tabs = tabObstacles(sets, layout);
  const marked = new Set(obstacles.map(key));
  const arrows = shapes.flatMap((s) => (s.kind === 'arrow' ? [s] : []));
  // the digits drawn round a point, its cell's and the neighbours': a
  // pencilled digit at its place, a solved digit in its cell's middle; and
  // an unsolved cell's empty places, where a number would read as a
  // candidate the cell does not have
  const digitsNear = (p: Point): (Obstacle & { empty: boolean })[] => {
    const col = Math.floor((p.x - layout.bounds.x0) / c);
    const row = Math.floor((p.y - layout.bounds.y0) / c);
    const out: (Obstacle & { empty: boolean })[] = [];
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const [rr, cc] = [row + dr, col + dc];
        if (rr < 0 || rr > 8 || cc < 0 || cc > 8) continue;
        const cell = rr * 9 + cc;
        if (layout.solved?.(cell)) {
          out.push({ p: { x: layout.bounds.x0 + (cc + 0.5) * c, y: layout.bounds.y0 + (rr + 0.5) * c }, r: 0.2 * c, empty: false });
          continue;
        }
        for (let d = 1; d <= 9; d++) {
          const cd = { cell, digit: d };
          if (marked.has(key(cd))) continue;
          const shown = layout.shown?.(cd) ?? false;
          out.push({ p: layout.centre(cd), r: (shown ? 0.25 : 0.2) * pitchOf(layout, cell), empty: !shown });
        }
      }
    return out;
  };
  const placed: Point[] = [];
  const out = new Map<number, Point>();
  const numbered = shapes.filter((s): s is Extract<ArrowShape, { kind: 'arrow' | 'cell' }> => s.kind === 'arrow' || s.kind === 'cell');
  for (const s of numbered) {
    // a bracket's own lines, which its number keeps beside rather than on
    const bracket = s.kind === 'cell' ? s.trace : null;
    const { shaft } = s.kind === 'arrow' ? partsOf(s) : { shaft: s.corners };
    const middle = (shaft.length - 1) / 2;
    // from the middle outwards, never into the last fifth at either end;
    // then the same places beside the shaft, either side
    const order = Array.from({ length: shaft.length }, (_, k) => k)
      .filter((k) => Math.abs(k - middle) <= shaft.length * 0.3)
      .sort((x, y) => Math.abs(x - middle) - Math.abs(y - middle) || x - y);
    const beside = (k: number, side: number) => {
      const along = unit(sub(shaft[Math.min(k + 1, shaft.length - 1)], shaft[Math.max(k - 1, 0)]));
      return add(shaft[k], mul(perp(along), side * (r + SIZES.stroke * c)));
    };
    // a weak arrow keeps a dash, a gap and a dash in sight on one side of
    // its number, at the phone's dash, so the frame that brings it in still
    // shows it is dashed (G8); a short one takes its number beside it
    const along = shaft.map((_, k) => (k ? len(sub(shaft[k], shaft[k - 1])) : 0)).reduce<number[]>((acc, x, k) => [...acc, (acc[k - 1] ?? 0) + x], []);
    const total = along[along.length - 1];
    const dashes = (k: number) => s.kind === 'cell' || s.strong || Math.max(along[k] - r, total - along[k] - r - SIZES.headLength * c) >= 0.3 * c;
    // the places on the shaft that would hide its dashes, kept for when
    // nothing else is clear: a number on its own arrow beats one on another
    const crowded = bracket ? [] : order.filter((k) => !dashes(k)).map((k) => ({ p: shaft[k], on: true }));
    const spots = bracket
      ? shaft.map((p) => ({ p, on: true }))
      : [
          ...order.filter(dashes).map((k) => ({ p: shaft[k], on: true })),
          ...order.flatMap((k) => [beside(k, 1), beside(k, -1)].map((q) => ({ p: q, on: false })))
        ];
    // a colouring's weak tie or brackets: never drawn with a tie
    const colouring = s.kind === 'cell' || !!s.undirected;
    const otherShafts = [
      ...arrows.filter((a) => a !== s).map((a) => partsOf(a).shaft),
      ...shapes.flatMap((x) => ((x.kind === 'tie' && !colouring) || (x.kind === 'cell' && x !== s) ? [x.trace] : []))
    ];
    // a colouring's number keeps a gap from the others too, so two never
    // touch on a phone and read as one; and from the marks, their keyline
    // at its widest included, so it never sits against a candidate's ring
    const apart = 2 * r + (colouring ? SIZES.badgeGap * c : 0);
    const offMarks = r + (colouring ? (MARK.keylineSmall + SIZES.badgeGap) * c : 0);
    // what a number must keep clear of: the numbers placed, the marks, the
    // dots, every head, the board's edge; and, beside its shaft, every other
    // arrow, so it is never nearer another arrow than its own
    const hard = (q: { p: Point; on: boolean }) =>
      Math.min(
        ...placed.map((x) => len(sub(q.p, x)) - apart),
        ...marks.map((m) => len(sub(q.p, m.p)) - m.r - offMarks),
        ...bars.map((o) => distToSegment(q.p, o.p, o.q) - o.r - r),
        ...tabs.map((o) => len(sub(q.p, o.p)) - o.r - r),
        ...dots.map((x) => len(sub(q.p, x)) - SIZES.dotLarge * c - r),
        ...arrows.map((a) => (a.head.length ? toPath(q.p, [], a.head) - r : Infinity)),
        ...(q.on ? [] : otherShafts.map((sh) => toPath(q.p, sh) - r - SIZES.stroke * c)),
        q.p.x - layout.bounds.x0 - r,
        layout.bounds.x1 - q.p.x - r,
        q.p.y - layout.bounds.y0 - r,
        layout.bounds.y1 - q.p.y - r
      );
    // what it had best keep clear of, at a size: the digits, and on its
    // shaft the other arrows (a crossing is still its own arrow)
    // empty places count 'clear' (the whole number off them), 'off' (its
    // middle off them, so it does not stand where a digit would) or not at all
    const soft = (q: { p: Point; on: boolean }, size: number, empty: 'clear' | 'off' | 'none') =>
      Math.min(
        ...digitsNear(q.p).map((o) =>
          !o.empty ? len(sub(q.p, o.p)) - o.r - size : empty === 'clear' ? len(sub(q.p, o.p)) - o.r - size : empty === 'off' ? len(sub(q.p, o.p)) - 1.75 * o.r : Infinity
        ),
        ...(q.on ? otherShafts.map((sh) => toPath(q.p, sh) - size - (SIZES.stroke * c) / 2) : [])
      );
    // on its shaft before beside it: clear of every place at the size a
    // small board draws it, else of the digits shown at that size and off
    // the empty places; then the same beside the shaft; then the same at
    // the size a wide board draws it; then off the digits shown only; else
    // the clearest spot
    const tiers: [boolean, number, 'clear' | 'off' | 'none'][] = [
      [true, r, 'clear'],
      [true, r, 'off'],
      [false, r, 'clear'],
      [false, r, 'off'],
      [true, small, 'off'],
      [false, small, 'off'],
      [true, small, 'none'],
      [false, small, 'none']
    ];
    let found: Point | null = null;
    for (const [on, size, empty] of tiers) {
      const q = spots.find((x) => x.on === on && hard(x) >= 0 && soft(x, size, empty) >= 0);
      if (q) {
        found = q.p;
        break;
      }
    }
    if (!found) found = crowded.find((x) => hard(x) >= 0 && soft(x, small, 'none') >= 0)?.p ?? null;
    if (!found) {
      const score = (q: { p: Point; on: boolean }) => {
        const h = hard(q);
        return h >= 0 ? 1e6 + soft(q, small, 'none') : h;
      };
      const all = [...spots, ...crowded];
      found = all.reduce((x, y) => (score(y) > score(x) ? y : x), all[0]).p;
    }
    const at = found ?? (s.kind === 'arrow' ? s.mid : s.corners[0]);
    placed.push(at);
    out.set(s.link, at);
  }
  return out;
}

/** a hint's drawing, worked out once for the whole hint (G14) */
export interface HintDrawing {
  /** its groups' bars and its sets' tiles and letter tabs */
  sets: SetShapes;
  /** an arrow, a tie, a corner bracket or nothing for each link */
  shapes: ArrowShape[];
  /** the start dots */
  dots: (Point & { link: number; at: CellDigit })[];
  /** where each line's walk number goes */
  badges: Map<number, Point>;
}

/**
 * A hint's drawing, as every board works it out once from the full view's
 * marks (`marks`) and every link (G14): the groups' bars and the sets'
 * tiles and tabs first, then the arrows, the start dots and the walk
 * numbers, which keep off them. The tabs are placed knowing the drawing
 * the hint has without them: they keep off its heads, its start dots and
 * its walk numbers (docs/hint-drawing-sets.md, decision 7) and, where a
 * place allows it, off its lines, so no arrow bends for a tab; the
 * arrows, the dots and the numbers are then worked out round the tabs. An
 * ALS pattern whose chain clashes has no start dot. A step with no sets is
 * laid out as the four calls lay it out
 */
export function hintDrawing(step: Step, layout: Layout, marks: CellDigit[]): HintDrawing {
  const links = step.links ?? [];
  // an ALS pattern whose chain clashes draws no truth and words no premise:
  // no dot says where a reading starts (docs/hint-drawing-sets.md, decision 13)
  const clash = alsClash(step);
  const around = (sets: SetShapes): HintDrawing => {
    const shapes = arrowShapes(links, layout, marks, step.sets?.length ? sets : undefined);
    const dots = clash ? [] : startMarkers(links, layout, marks, shapes, sets);
    return { sets, shapes, dots, badges: badgePoints(shapes, layout, marks, dots, sets) };
  };
  const first = setShapes(step, layout, marks);
  if (!first.tabs.length) return around(first);
  const bare = around({ ...first, tabs: [] });
  return around(setShapes(step, layout, marks, { shapes: bare.shapes, dots: bare.dots, badges: [...bare.badges.values()], lines: true }));
}

/** a polygon's points, for an SVG `points` attribute */
export const pointsOf = (ps: Point[]) => ps.map((p) => `${f(p.x)},${f(p.y)}`).join(' ');
