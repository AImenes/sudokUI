// The SVG board. Renders back to front (docs/hint-drawing.md G11): per cell
// the background → user colours → peer/same-digit tints → selection →
// error tint; then a hint's house bands, its sets' tiles, its groups' bars
// (cut out by the digits), its marks and its solved-digit outlines; the
// grid lines; a hint's arrows and ties (halos first), with every digit cut
// out of them; the cell content (the big digit, corner
// marks at digit-bound 3×3 positions, the centre-mark line, or the
// auto-candidate 3×3 view); the bars over removed candidates; the sets'
// letter tabs; and last the start dots and the walk's numbers. Pointer
// events implement drag multi-select.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useGame, engineGrid, CellState } from '../state/gameStore';
import { useSettings } from '../state/settings';
import { bivaluePairs } from '../state/bivalue';
import { bit, digitsOf, PEERS, UNITS } from '../engine/board';
import { walkFrames, drawnLinks } from '../engine/hintFrames';
import { tilesIn, pointsOf, SIZES } from '../content/hintGeometry';
import type { ArrowShape, HintDrawing } from '../content/hintGeometry';
import { SIZE, M, candX, candY, boardDrawing } from './boardLayout';
import { pencilLayout, inRows, type CornerStyle, PERIMETER, GRID_SIZE, EDGE_SIZE, LINE_SIZE, LINE_Y, longLineSize, LONG_LINE_Y, KEPT_SIZE, keptSpot, rowSpot, markFrame, keptRingSide, KEPT_RING_DASH_OFFSET } from '../content/pencilLayout';
import { MARK } from '../content/hintPalette';
import { frameMarks, isShade } from '../content/hintMarks';
import type { BarStyle } from '../content/hintMarks';
import { useT, msg, translator } from '../content/i18n';
import { nextTip } from './tips';
import type { Translator } from '../content/i18n';
import { touchIntent, cellsBetween, INTENT_MS, SLOP_PX } from './touchIntent';
import type { TouchIntent, ScrollRoom } from './touchIntent';
import { PALETTE, PALETTE_OPACITY } from '../content/playerColours';
import { BRAND, SITE_HOST } from './brand';

/** the tip that names multi-select has been shown once this session */
let dragTipShown = false;

/** a hint's arrows, start dots and walk numbers, its groups' bars and its sets' tiles and tabs, worked out once for the whole hint */
type Drawing = HintDrawing;

/**
 * A hint's arrows (docs/hint-drawing.md G7-G14), straight from mark to
 * mark in the one neutral ink, solid into a true node and dashed into a
 * false one, bent only round the hint's own marks
 * (src/content/hintGeometry.ts), worked out once for the whole hint (a
 * `Drawing`) and drawn as the walk's frame says. Drawn in two layers: the lines over the
 * grid lines and the marks but under the digits, every halo before every
 * line, with the digits cut out of them (`mask`), so a digit an arrow
 * crosses stays whole; and the start dots and the walk's numbers over
 * everything, each in a group a small board enlarges (styles.css). A link
 * inside one cell draws nothing, its two marks say it; a colouring's weak
 * tie there draws corner brackets round the cell
 * (docs/hint-drawing-colouring.md), and between two cells a dashed line
 * with no head.
 */
function ChainArrows({
  layer,
  drawing,
  drawn,
  frameOf,
  mask
}: {
  layer: 'lines' | 'labels';
  drawing: Drawing;
  /** the links drawn: all of them, or those the walk's frame draws (src/engine/hintFrames.ts drawnLinks) */
  drawn: Set<number>;
  /** the walk's frame that brings in a link, when walking: each arrow wears its number */
  frameOf?: (link: number) => number;
  /** the mask that cuts the digits out of the lines */
  mask?: string;
}) {
  const shapes = drawing.shapes.filter((s) => drawn.has(s.link));
  const w = SIZES.stroke * SIZE;
  const arrows = shapes.filter((s): s is Extract<ArrowShape, { kind: 'arrow' }> => s.kind === 'arrow');
  const ties = shapes.filter((s): s is Extract<ArrowShape, { kind: 'tie' }> => s.kind === 'tie');
  const brackets = shapes.filter((s): s is Extract<ArrowShape, { kind: 'cell' }> => s.kind === 'cell');
  if (layer === 'labels') {
    return (
      <g className="chain-labels">
        {/* the first node of each branch wears a dot: reading starts here */}
        {drawing.dots
          .filter((p) => drawn.has(p.link))
          .map((p) => (
            <g key={`s${p.link}`} transform={`translate(${p.x} ${p.y})`}>
              <circle className="chain-start" r={SIZES.dot * SIZE} fill="var(--hint-arrow)" stroke="var(--cell-bg)" strokeWidth={2} />
            </g>
          ))}
        {frameOf &&
          [...arrows, ...brackets].map((s) => {
            const p = drawing.badges.get(s.link) ?? (s.kind === 'arrow' ? s.mid : s.corners[0]);
            return (
              <g key={`b${s.link}`} className="walk-badge" transform={`translate(${p.x} ${p.y})`}>
                <g className="walk-badge-body">
                  <circle r={SIZES.badge * SIZE} fill="var(--hint-arrow)" stroke="var(--cell-bg)" strokeWidth={2} />
                  <text y={4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--cell-bg)">
                    {frameOf(s.link)}
                  </text>
                </g>
              </g>
            );
          })}
      </g>
    );
  }
  return (
    <g className="chain-arrows" mask={mask ? `url(#${mask})` : undefined}>
      {ties.map((s) => (
        <g key={`t${s.link}`}>
          <path className="chain-tie-halo" d={s.d} fill="none" stroke="var(--cell-bg)" strokeWidth={5} opacity={0.5} strokeLinecap="round" />
          <path className="chain-tie" d={s.d} fill="none" stroke="var(--hint-arrow)" strokeWidth={2} strokeLinecap="round" opacity={0.5} />
        </g>
      ))}
      {/* a thin halo in the board colour parts each arrow from the grid lines and the marks it crosses */}
      <g className="chain-halos">
        {arrows.map((s) => (
          <g key={`h${s.link}`}>
            <path className="chain-halo" d={s.d} fill="none" stroke="var(--cell-bg)" strokeWidth={w + SIZES.halo * SIZE} opacity={0.75} strokeLinecap="round" />
            {s.head.length > 0 && (
              <polygon points={pointsOf(s.head)} fill="var(--cell-bg)" stroke="var(--cell-bg)" strokeWidth={SIZES.halo * SIZE} strokeLinejoin="round" opacity={0.75} />
            )}
          </g>
        ))}
        {brackets.map((s) => (
          <path
            key={`hb${s.link}`}
            className="chain-bracket-halo"
            d={s.d}
            fill="none"
            stroke="var(--cell-bg)"
            strokeWidth={w + SIZES.halo * SIZE}
            opacity={0.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </g>
      {arrows.map((s) => (
        <g key={`a${s.link}`}>
          <path
            className={s.strong ? 'chain-shaft' : s.undirected ? 'chain-shaft weak weak-tie' : 'chain-shaft weak'}
            d={s.d}
            fill="none"
            stroke="var(--hint-arrow)"
            strokeWidth={w}
            strokeDasharray={s.strong ? undefined : '8 6'}
            strokeLinecap={s.strong ? 'round' : 'butt'}
          />
          {s.head.length > 0 && <polygon points={pointsOf(s.head)} fill="var(--hint-arrow)" />}
        </g>
      ))}
      {/* a colouring's weak tie inside one cell: corner brackets round it */}
      {brackets.map((s) => (
        <path
          key={`b${s.link}`}
          className="chain-bracket"
          d={s.d}
          fill="none"
          stroke="var(--hint-arrow)"
          strokeWidth={w}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}

/** the rectangle a unit band covers */
function unitRect(unit: number): { x: number; y: number; w: number; h: number } {
  if (unit < 9) return { x: M, y: M + unit * SIZE, w: 9 * SIZE, h: SIZE };
  if (unit < 18) return { x: M + (unit - 9) * SIZE, y: M, w: SIZE, h: 9 * SIZE };
  const b = unit - 18;
  return { x: M + (b % 3) * 3 * SIZE, y: M + Math.floor(b / 3) * 3 * SIZE, w: 3 * SIZE, h: 3 * SIZE };
}

/** a band's rectangle: its house's, or where a line meets the box it is cut to (an Exocet's mini-line) */
function bandRect(unit: number, within?: number): { x: number; y: number; w: number; h: number } {
  const r = unitRect(unit);
  if (within === undefined) return r;
  const b = unitRect(within);
  const [x, y] = [Math.max(r.x, b.x), Math.max(r.y, b.y)];
  return { x, y, w: Math.min(r.x + r.w, b.x + b.w) - x, h: Math.min(r.y + r.h, b.y + b.h) - y };
}

/** Text colour for a candidate a hint marks: near-black on every filled
 *  mark, whatever the theme; the theme's ink inside a removal's ring, unless
 *  the ring is filled with the colour the candidate carried (an older
 *  colouring) */
const hintTextFill = (kind: string) =>
  kind === 'elim' || kind === 'node' || kind === 'false' || kind === 'oneOf' || kind === 'member' ? 'var(--hint-in-ring)' : 'var(--hint-on-fill)';

/** a group's bar takes its members' mark's ink (docs/hint-drawing-sets.md, decisions 2 and 3) */
const BAR_INK: Record<BarStyle, string> = {
  oneOf: 'var(--hint-place-ink)',
  false: 'var(--hint-false)',
  primary: 'var(--hint-primary-ink)',
  elim: 'var(--hint-elim)'
};

/** the fill and the edge of each kind of hint mark (src/content/hintPalette.ts) */
const MARK_FILL: Record<string, { fill: string; ink: string }> = {
  primary: { fill: 'var(--hint-primary)', ink: 'var(--hint-primary-ink)' },
  secondary: { fill: 'var(--hint-secondary)', ink: 'var(--hint-secondary-ink)' },
  fin: { fill: 'var(--hint-fin)', ink: 'var(--hint-fin-ink)' },
  place: { fill: 'var(--hint-place)', ink: 'var(--hint-place-ink)' },
  true: { fill: 'var(--hint-place)', ink: 'var(--hint-place-ink)' },
  elim: { fill: 'var(--hint-elim)', ink: 'var(--hint-elim)' },
  // a colouring's shades (docs/hint-drawing-colouring.md, Colours)
  purpleDark: { fill: 'var(--hint-purple)', ink: 'var(--hint-purple-ink)' },
  purpleLight: { fill: 'var(--hint-purple-light)', ink: 'var(--hint-purple-light-ink)' },
  orangeDark: { fill: 'var(--hint-orange)', ink: 'var(--hint-orange-ink)' },
  orangeLight: { fill: 'var(--hint-orange-light)', ink: 'var(--hint-orange-light-ink)' }
};

/**
 * One hint mark on a candidate (docs/hint-drawing.md G1-G5): a filled disc
 * with an edge in its ink for a role; a disc with an outer ring for a
 * placement; a ring for a removal, tinted inside, or filled with the colour
 * a colouring gave it (the bar over its digit is drawn later, on top)
 */
function HintMark({ x, y, kind, inside, part }: { x: number; y: number; kind: string; inside?: string; part?: 'key' | 'body' }) {
  const s = SIZE;
  // the keyline: a thin ring in the board's colour round the whole mark;
  // `part` draws the keyline alone, or the mark without it, for a mark on
  // a set's tile, whose outline goes between the two (Grid, below)
  const key = part !== 'body';
  const body = part !== 'key';
  const keyOf = (outer: number, width = MARK.keyline, className?: string) =>
    key && <circle className={className} cx={x} cy={y} r={(outer + width / 2) * s} fill="none" stroke="var(--cell-bg)" strokeWidth={width * s} />;
  const keyline = keyOf(MARK.disc);
  // an almost locked set's member: no shape, its digit bold in the ring's
  // ink on the set's tile (docs/hint-drawing-sets.md, decision 10)
  if (kind === 'member') return null;
  if (kind === 'false') {
    // a chain node the chain makes false (G2): a ring in the false colour,
    // faintly tinted inside, round its digit
    return (
      <g>
        {keyline}
        {body && (
          <circle
            className="hint-ring"
            cx={x}
            cy={y}
            r={MARK.ring * s}
            fill="var(--hint-false)"
            style={{ fillOpacity: 'var(--hint-ring-tint)' }}
            stroke="var(--hint-false)"
            strokeWidth={MARK.ringStroke * s}
          />
        )}
      </g>
    );
  }
  if (kind === 'oneOf') {
    // one of several candidates read as one node is true (a TRUE group, a
    // set's true digit): a pale "one of these" square, never a true disc,
    // edged inside in the true ink; its keyline wider on a small board, as
    // a shade's (styles.css; docs/hint-drawing-sets.md, decision 1)
    const half = MARK.oneOf * s;
    const round = MARK.oneOfRadius * s;
    const edge = MARK.oneOfEdge * s;
    const squareKey = (width: number, className: string) =>
      key && (
        <rect
          className={className}
          x={x - half - (width * s) / 2}
          y={y - half - (width * s) / 2}
          width={2 * half + width * s}
          height={2 * half + width * s}
          rx={round + (width * s) / 2}
          fill="none"
          stroke="var(--cell-bg)"
          strokeWidth={width * s}
        />
      );
    return (
      <g>
        {squareKey(MARK.keyline, 'hint-one-of-wide')}
        {squareKey(MARK.keylineSmall, 'hint-one-of-small')}
        {body && (
          <rect
            className="hint-one-of"
            x={x - half + edge / 2}
            y={y - half + edge / 2}
            width={2 * half - edge}
            height={2 * half - edge}
            rx={round - edge / 2}
            fill="var(--hint-one-of)"
            stroke="var(--hint-place-ink)"
            strokeWidth={edge}
          />
        )}
      </g>
    );
  }
  if (kind === 'node') {
    // a chain node no colour claims (a colouring's witness target): a plain
    // ring in the arrow's ink round its digit, for the arrow to end on
    return (
      <g>
        {keyline}
        {body && <circle className="hint-node" cx={x} cy={y} r={MARK.ring * s} fill="none" stroke="var(--hint-arrow)" strokeWidth={MARK.ringStroke * s} />}
      </g>
    );
  }
  if (kind === 'elim' || kind === 'elimOn') {
    return inside ? (
      <g>
        {keyline}
        {body && <circle className="hint-ring" cx={x} cy={y} r={MARK.ring * s} fill={MARK_FILL[inside].fill} stroke="var(--hint-elim)" strokeWidth={MARK.ringStroke * s} />}
      </g>
    ) : (
      <g>
        {keyline}
        {body && <circle cx={x} cy={y} r={MARK.ring * s} fill="var(--hint-elim)" style={{ fillOpacity: 'var(--hint-ring-tint)' }} />}
        {body && <circle className="hint-ring" cx={x} cy={y} r={MARK.ring * s} fill="none" stroke="var(--hint-elim)" strokeWidth={MARK.ringStroke * s} />}
      </g>
    );
  }
  if (kind === 'place' || kind === 'placeOn') {
    // the disc in the colour the step names for it, when it is a chain
    // node (G5), and the placement's outer ring; a small board shows the
    // second ring, thicker and moved out with its thickness so the gap to
    // the disc stays (styles.css; G3, G14a)
    const { fill, ink } = MARK_FILL[kind === 'placeOn' && inside ? inside : 'place'];
    const ring = MARK_FILL.place.ink;
    return (
      <g>
        {[
          ['hint-place-wide', MARK.placeRing, MARK.placeRingStroke],
          ['hint-place-small', MARK.placeRingSmall, MARK.placeRingSmallStroke]
        ].map(([cls, r, w]) => (
          <g key={cls as string} className={cls as string}>
            {keyOf((r as number) + (w as number) / 2)}
            {body && <circle cx={x} cy={y} r={(r as number) * s} fill="none" stroke={ring} strokeWidth={(w as number) * s} />}
          </g>
        ))}
        {body && <circle cx={x} cy={y} r={(MARK.disc - MARK.edge / 2) * s} fill={fill} stroke={ink} strokeWidth={MARK.edge * s} />}
      </g>
    );
  }
  const { fill, ink } = MARK_FILL[kind];
  if (isShade(kind)) {
    // a colouring's shade: on a light board a thin rim in the cluster's
    // dark shade, the same on every board, so the light shade keeps its
    // fill and a phone does not mix it into the dark one (on a dark board
    // the rim is the fill); the keyline parts it from the player's own cell
    // colours, and a small board draws it wider (styles.css, as the
    // placement's ring)
    return (
      <g>
        {keyOf(MARK.disc, MARK.keyline, 'hint-shade-wide')}
        {keyOf(MARK.disc, MARK.keylineSmall, 'hint-shade-small')}
        {body && <circle className="hint-shade" cx={x} cy={y} r={(MARK.disc - MARK.shadeEdge / 2) * s} fill={fill} stroke={ink} strokeWidth={MARK.shadeEdge * s} />}
      </g>
    );
  }
  return (
    <g>
      {keyline}
      {body && <circle cx={x} cy={y} r={(MARK.disc - MARK.edge / 2) * s} fill={fill} stroke={ink} strokeWidth={MARK.edge * s} />}
    </g>
  );
}

/**
 * How a cell's manual pencil marks are drawn (auto candidates handled
 * separately), by the rule the picture a player shares draws them by too
 * (src/content/pencilLayout.ts). The rules, chosen so nothing ever overlaps:
 *
 * - hint highlights on the cell → everything promotes to the 3×3 grid so the
 *   highlight circles sit exactly on the digits (corner-sourced digits stay
 *   bold, centre-sourced regular);
 * - centre marks only → a centred line while it reads like a note (≤4
 *   digits), the 3×3 grid once it is an exhaustive list (5+);
 * - corner marks, by the player's "Corner marks" (Settings): with 3×3, the
 *   default, alone at their digit-bound 3×3 positions, and beside centre
 *   marks round the cell's perimeter while the centre line keeps the
 *   middle: up to six at its corners and the middle of its top and bottom,
 *   seven or more in two rows along the top and the bottom, in digit
 *   order; with Corners first, round the perimeter so whether or not the
 *   cell holds centre marks; with Two rows, in two rows whatever their
 *   number, each at its digit's own spot (1 2 3 4 5 along the top, 6 7 8 9
 *   along the bottom), above and below the line if any. With Corners first
 *   and Two rows no corner mark moves when a centre mark comes or goes.
 */
/**
 * A line of centre marks. With "Frame highlighted digits" on, the held or
 * selected digit gets the box a corner mark gets: a line is one text, so
 * the box is measured on the drawn glyph (exact in every font, and again
 * once the web fonts have loaded), and the digit is given a little room
 */
function CentreLine({
  x,
  y,
  fontSize,
  fontWeight,
  ds,
  hlDigit,
  frame
}: {
  x: number;
  y: number;
  fontSize: number;
  fontWeight?: number;
  ds: number[];
  hlDigit: number;
  frame: boolean;
}) {
  const ref = useRef<SVGTextElement>(null);
  const font = useSettings((s) => s.font);
  const k = frame ? ds.indexOf(hlDigit) : -1;
  const [box, setBox] = useState<{ x: number; width: number } | null>(null);
  const key = ds.join('');
  useLayoutEffect(() => {
    let live = true;
    const measure = () => {
      const el = ref.current;
      if (!live) return;
      if (k < 0 || !el || typeof el.getExtentOfChar !== 'function') return setBox(null);
      try {
        const r = el.getExtentOfChar(k);
        setBox({ x: r.x, width: r.width });
      } catch {
        setBox(null);
      }
    };
    measure();
    if (k >= 0 && typeof document !== 'undefined') void document.fonts?.ready.then(measure);
    return () => {
      live = false;
    };
  }, [k, key, fontSize, font]);
  const room = 3;
  return (
    <>
      {box && k >= 0 && (
        <rect
          className="centre-frame"
          x={box.x - 2}
          y={y - fontSize * 0.81}
          width={box.width + 4}
          height={fontSize * 1.05}
          rx={5}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={1.6}
        />
      )}
      <text ref={ref} x={x} y={y} textAnchor="middle" fontSize={fontSize} fontWeight={fontWeight} fill="var(--cand)">
        {ds.map((d, i) =>
          d === hlDigit ? (
            <tspan key={d} fill="var(--accent)" fontWeight={700} dx={k >= 0 && i > 0 ? room : undefined}>
              {d}
            </tspan>
          ) : (
            <tspan key={d} dx={k >= 0 && i === k + 1 ? room : undefined}>
              {d}
            </tspan>
          )
        )}
      </text>
    </>
  );
}

/** a cell's marks as "Hide marks" has them drawn: none */
const NO_MARKS = { corner: 0, center: 0 };

export function renderMarks(
  cell: { corner: number; center: number },
  x: number,
  y: number,
  marks: Map<number, string> | undefined,
  hlDigit = 0,
  frame = false,
  /** the cell is ringed as a bivalue cell: its two digits a touch heavier */
  pair = false,
  /** the hint marks the cell in its full view: its digits stay on the 3×3 grid through every frame of the walk */
  promote = false,
  /** "Corner marks" (Settings): where the corner marks stand (src/content/pencilLayout.ts CornerStyle) */
  style: CornerStyle = 'grid'
): React.ReactNode {
  const cornerDs = digitsOf(cell.corner);
  const centerDs = digitsOf(cell.center);
  if (!cornerDs.length && !centerDs.length && !marks?.size) return null;

  // same-digit highlight (hint circles win): the held/selected digit lights
  // up wherever the player has pencilled it
  const hl = (d: number) => d === hlDigit && !marks?.has(d);

  const gridText = (d: number, bold: boolean) => (
    <React.Fragment key={`g${d}`}>
      {hl(d) && frame && (
        <rect
          x={x + candX(d) - 11}
          y={y + candY(d) - 19}
          width={22}
          height={25}
          rx={5}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={1.6}
        />
      )}
      <text
        x={x + candX(d)}
        y={y + candY(d)}
        textAnchor="middle"
        fontSize={GRID_SIZE}
        fontWeight={marks?.has(d) ? 700 : hl(d) ? 700 : bold || pair ? 600 : 400}
        fill={marks?.has(d) ? hintTextFill(marks.get(d)!) : hl(d) ? 'var(--accent)' : 'var(--cand)'}
      >
        {d}
      </text>
    </React.Fragment>
  );

  // hint promotion: union of both layers on the 3×3 grid, and every digit
  // the hint marks, pencilled or not: a mark with no digit says nothing
  if ((marks && marks.size > 0) || promote) {
    const union = [...new Set([...cornerDs, ...centerDs, ...(marks?.keys() ?? [])])].sort((a, b) => a - b);
    return <>{union.map((d) => gridText(d, cell.corner ? (cell.corner & bit(d)) !== 0 : false))}</>;
  }

  // (a hint's mark on a digit leaves the line's highlight off, as hl does)
  const lineHl = hlDigit && !marks?.has(hlDigit) ? hlDigit : 0;
  const centerLine =
    centerDs.length > 0 && centerDs.length <= 4 ? (
      <CentreLine key="cl" x={x + SIZE / 2} y={y + LINE_Y} fontSize={LINE_SIZE} fontWeight={pair ? 600 : undefined} ds={centerDs} hlDigit={lineHl} frame={frame} />
    ) : null;

  // beside corner marks, the line of up to four as it is alone, a longer one smaller: the same
  // round the edge and between the two kept rows
  const lineBeside = () =>
    !centerDs.length ? null : centerLine ?? <CentreLine key="cl2" x={x + SIZE / 2} y={y + LONG_LINE_Y} fontSize={longLineSize(centerDs.length)} ds={centerDs} hlDigit={lineHl} frame={frame} />;

  // the layout the picture a player shares draws by too (src/content/pencilLayout.ts)
  const layout = pencilLayout(cell.corner, cell.center, style);
  switch (layout) {
    // two rows: each digit at its own spot, or seven or more in digit order
    case 'kept':
    case 'rows':
      return (
        <>
          {cornerDs.map((d, k) => {
            const [kx, ky] = layout === 'kept' ? keptSpot(d) : rowSpot(k, cornerDs.length);
            return (
              <React.Fragment key={`k${d}`}>
                {hl(d) && frame && <rect {...markFrame(x + kx, y + ky, KEPT_SIZE)} rx={4.5} fill="none" stroke="var(--accent)" strokeWidth={1.6} />}
                <text
                  x={x + kx}
                  y={y + ky}
                  textAnchor="middle"
                  fontSize={KEPT_SIZE}
                  fontWeight={hl(d) ? 700 : 600}
                  fill={hl(d) ? 'var(--accent)' : 'var(--cand)'}
                >
                  {d}
                </text>
              </React.Fragment>
            );
          })}
          {lineBeside()}
        </>
      );
    case 'edge':
      return (
        <>
          {cornerDs.map((d, k) => (
            <React.Fragment key={`p${d}`}>
              {hl(d) && frame && (
                <rect
                  x={x + PERIMETER[k][0] - 10}
                  y={y + PERIMETER[k][1] - 17}
                  width={20}
                  height={22}
                  rx={5}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={1.6}
                />
              )}
              <text
                x={x + PERIMETER[k][0]}
                y={y + PERIMETER[k][1]}
                textAnchor="middle"
                fontSize={EDGE_SIZE}
                fontWeight={hl(d) ? 700 : 600}
                fill={hl(d) ? 'var(--accent)' : 'var(--cand)'}
              >
                {d}
              </text>
            </React.Fragment>
          ))}
          {lineBeside()}
        </>
      );
    case 'grid':
      return <>{cornerDs.map((d) => gridText(d, true))}</>;
    // centre only: line while it reads like a note, grid once it's a full list
    case 'line':
      return centerLine;
    case 'list':
      return <>{centerDs.map((d) => gridText(d, false))}</>;
    case 'none':
      return null;
  }
}

/** the selected cell in words, for the live region beside the board */
export function describeSelection(
  cells: CellState[],
  selection: number[],
  autoCandidates: boolean,
  t: Translator = translator(),
  /** "Hide marks" is on: an empty cell's marks or candidates are not read out either, only that they are hidden */
  hidden = false
): string {
  if (!selection.length) return t('No cell selected.');
  if (selection.length > 1) return t('{n} cells selected.', { n: selection.length });
  const i = selection[0];
  const c = cells[i];
  const where = { row: Math.floor(i / 9) + 1, col: (i % 9) + 1 };
  if (c.value) return t(c.given ? 'Row {row}, column {col}: {digit}, given.' : 'Row {row}, column {col}: {digit}.', { ...where, digit: c.value });
  const digits = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & (1 << (d - 1))).join(' ');
  if (hidden && (autoCandidates ? engineGrid(cells).cands[i] : c.corner | c.center)) return t('Row {row}, column {col}: empty, marks hidden.', where);
  if (autoCandidates) {
    const cands = digits(engineGrid(cells).cands[i]);
    return cands
      ? t('Row {row}, column {col}: empty, candidates {digits}.', { ...where, digits: cands })
      : t('Row {row}, column {col}: empty, candidates none.', where);
  }
  const marks = { ...where, corner: digits(c.corner), centre: digits(c.center) };
  if (c.corner && c.center) return t('Row {row}, column {col}: empty, corner marks {corner}, centre marks {centre}.', marks);
  if (c.corner) return t('Row {row}, column {col}: empty, corner marks {corner}.', marks);
  if (c.center) return t('Row {row}, column {col}: empty, centre marks {centre}.', marks);
  return t('Row {row}, column {col}: empty.', where);
}

export function Grid({ cursor }: { cursor?: number }) {
  const cells = useGame((s) => s.cells);
  const selection = useGame((s) => s.selection);
  const select = useGame((s) => s.select);
  const selectAllOf = useGame((s) => s.selectAllOf);
  const autoCandidates = useGame((s) => s.autoCandidates);
  const hint = useGame((s) => s.hint);
  const hintStage = useGame((s) => s.hintStage);
  const walkIndex = useGame((s) => s.walkIndex);
  const errors = useGame((s) => s.errors);
  const paused = useGame((s) => s.paused);
  const won = useGame((s) => s.won);
  const away = useGame((s) => s.away);
  const togglePause = useGame((s) => s.togglePause);
  const armedDigit = useGame((s) => s.armedDigit);
  // the digit a long press or a double click asked for, and the selection it made (see trackDigits)
  const [askedDigit, setAskedDigit] = useState<{ digit: number; selection: number[] } | null>(null);
  const input = useGame((s) => s.input);
  const chainTap = useGame((s) => s.chainTap);
  const multiSelect = useGame((s) => s.multiSelect);
  const markContract = useGame((s) => s.markContract);
  const {
    highlightPeers,
    highlightSameDigit,
    showConflicts,
    showPoodle,
    frameHighlights,
    cornerStyle,
    hideMarks,
    highlightBivalue,
    digitTints,
    tintStrength,
    setTracker,
    setColors,
    scrollOverBoard
  } = useSettings();
  const t = useT();
  /**
   * The colours a cell shows. With the set tracker on, a cell painted in
   * both sets' colours shows neither: it counts in neither set
   * (src/engine/sets.ts), so the board shows exactly what is counted. Only
   * the drawing changes; the cell keeps its colours, and they come back
   * when the tracker is switched off.
   */
  const shownColors = (colors: number[]) =>
    setTracker && colors.includes(setColors[0]) && colors.includes(setColors[1])
      ? colors.filter((c) => c !== setColors[0] && c !== setColors[1])
      : colors;

  // entered digits that repeat within a row, column or box: a rule check
  // against the board alone, nothing to do with the solution
  const conflicts = React.useMemo(() => {
    const out = new Set<number>();
    if (!showConflicts) return out;
    for (let i = 0; i < 81; i++) {
      const v = cells[i].value;
      if (!v || cells[i].given) continue;
      if (PEERS[i].some((p) => cells[p].value === v)) out.add(i);
    }
    return out;
  }, [cells, showConflicts]);

  const svgRef = useRef<SVGSVGElement>(null);
  // The phone header stays in view while the board scrolls away. Bring
  // the pause card back under it, then restore the playing position unless
  // the player scrolled, resized the window or changed games in between.
  useLayoutEffect(() => {
    if (!paused || won) return;
    const board = svgRef.current;
    const layout = board?.closest<HTMLElement>('.layout');
    if (!board || !layout || layout.scrollTop <= 0) return;
    const top = layout.getBoundingClientRect().top;
    if (board.getBoundingClientRect().top >= top) return;
    const { scrollTop, clientHeight, clientWidth } = layout;
    const puzzle = useGame.getState().info?.puzzle;
    layout.scrollTop = 0;
    return () => {
      if (layout.scrollTop || clientHeight !== layout.clientHeight || clientWidth !== layout.clientWidth) return;
      if (useGame.getState().info?.puzzle !== puzzle || document.activeElement === board) return;
      layout.scrollTop = scrollTop;
    };
  }, [paused, won]);
  const dragging = useRef(false);
  const additive = useRef(false);

  const walking = !!hint && hintStage === 'walk';
  const showHint = hint && (hintStage === 'full' || walking);
  // the walk shows the drawing one frame at a time (the panel reads the same frame)
  const frames = walking && hint ? walkFrames(hint) : [];
  const frame = frames.length ? frames[Math.min(walkIndex, frames.length - 1)] : null;
  // a fresh tip each time the game pauses
  // a fresh tip each time the game pauses, one that fits this device (tips.ts)
  const pauseTip = React.useMemo(() => (paused ? nextTip() : ''), [paused]);
  const canonical = React.useMemo(
    () => (autoCandidates ? engineGrid(cells) : null),
    [cells, autoCandidates]
  );
  // the cells left with exactly two candidates, each with its pair, ringed
  // on request (Settings, or B): a view of the marks as the player wrote
  // them, and out of the way while a hint draws, so the drawing has the
  // board to itself; and with the marks, while "Hide marks" hides them
  const pairs = React.useMemo(
    () =>
      highlightBivalue && !showHint && !hideMarks
        ? bivaluePairs(cells, autoCandidates, markContract, canonical ?? undefined)
        : new Map<number, [number, number]>(),
    [highlightBivalue, showHint, hideMarks, cells, autoCandidates, markContract, canonical]
  );

  const selSet = new Set(selection);
  // an armed digit (number-first entry) is tracked like a selected one
  const selectedValues = armedDigit
    ? new Set([armedDigit])
    : new Set(selection.map((i) => cells[i].value).filter((v) => v > 0));
  // while a hint draws, the peer and same-digit tints step aside, as the
  // bivalue rings do: the gold same-digit tint would read as a hint's band
  // a long press on a placed digit, or the double click that does the same,
  // asks for that digit as plainly as arming it does: its pencil marks light
  // up (framed with "Frame highlighted pencil marks" on) whatever "Highlight
  // matching digits" says, until the selection changes (the selection the
  // gesture made, kept by its identity: any change is a new array)
  const asked = askedDigit !== null && askedDigit.selection === selection;
  const trackDigits = !showHint && (highlightSameDigit || armedDigit !== null || asked);
  // the digit being tracked (one distinct value selected — a click on a
  // placed digit, or the hold/double-click select-all gesture): its pencil
  // occurrences light up too, wherever the player has actually marked them
  const hlDigit = trackDigits && selectedValues.size === 1 ? [...selectedValues][0] : 0;
  const peerSet = new Set<number>();
  if (highlightPeers && selection.length === 1 && !showHint) {
    const i = selection[0];
    const r = Math.floor(i / 9);
    const c = i % 9;
    for (let k = 0; k < 9; k++) {
      peerSet.add(r * 9 + k);
      peerSet.add(k * 9 + c);
    }
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 3; cc++) peerSet.add((br + rr) * 9 + bc + cc);
  }

  // a hint's marks (src/content/hintMarks.ts, docs/hint-drawing.md G1-G5):
  // a candidate's mark, the colour inside a colouring's removal, a solved
  // cell's colour on its digit. A hint never tints a cell.
  const drawn = showHint ? frameMarks(hint, frame, (c) => cells[c].value > 0) : null;
  const bands = drawn?.bands ?? [];
  const hintMarks = drawn?.cands ?? new Map<number, Map<number, string>>();
  const hintRings = drawn?.inside ?? new Map<number, Map<number, string>>();
  const valueMarks = drawn?.values ?? new Map<number, string>();
  // the walk's frame that brings in each link, for the arrows' numbers
  const frameOfLink = React.useMemo(() => {
    if (!walking || !hint) return [] as number[];
    const frames = walkFrames(hint);
    return (hint.links ?? []).map((_, i) => frames.findIndex((fr) => fr.links > i) + 1);
  }, [walking, hint]);
  // the cells the hint marks in its full view: their digits stay at their
  // places on the 3×3 through every frame, where the geometry expects them
  const promoted = React.useMemo(
    () => (showHint ? new Set(frameMarks(hint, null, (c) => cells[c].value > 0).cands.keys()) : new Set<number>()),
    [showHint, hint, cells]
  );
  // the arrows, start dots and walk numbers, the groups' bars and the
  // sets' tiles and tabs, worked out once for the whole hint
  // (src/ui/boardLayout.ts boardDrawing); a frame draws the first of them
  // (with "Hide marks" on the board shows no digit but the hint's own, so
  // the geometry keeps off those alone, as the picture's does with its
  // candidates off)
  const drawing = React.useMemo(
    (): Drawing | null =>
      showHint && hint.links?.length
        ? boardDrawing(hint, hideMarks ? (c) => ({ ...cells[c], ...NO_MARKS }) : (c) => cells[c], canonical ? (c) => (hideMarks ? 0 : canonical.cands[c]) : null, cornerStyle)
        : null,
    [showHint, hint, cells, canonical, hideMarks, cornerStyle]
  );
  // the links the frame draws, or the full view's (src/engine/hintFrames.ts)
  const drawnSet = showHint ? drawnLinks(hint, frame) : new Set<number>();
  // the mask that cuts the digits out of a hint's arrows, named for this board
  const maskId = `knockout${React.useId().replace(/:/g, '')}`;


  // the board's place on the page, read once when a pointer lands and
  // kept for the drag, so no move asks the browser for a layout; a scroll
  // or a resize forgets it, and the next read asks again
  const boardRect = useRef<DOMRect | null>(null);
  const rectOfBoard = (svg: SVGSVGElement) => (boardRect.current ??= svg.getBoundingClientRect());

  /** the candidate glyph under the pointer, for the chain trainer */
  const candidateFromEvent = (e: React.PointerEvent): { cell: number; digit: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = rectOfBoard(svg);
    const x = ((e.clientX - rect.left) / rect.width) * (SIZE * 9 + M * 2) - M;
    const y = ((e.clientY - rect.top) / rect.height) * (SIZE * 9 + M * 2) - M;
    const c = Math.floor(x / SIZE);
    const r = Math.floor(y / SIZE);
    if (r < 0 || r > 8 || c < 0 || c > 8) return null;
    const cell = r * 9 + c;
    if (cells[cell].value) return null;
    const mask = (canonical ?? engineGrid(cells)).cands[cell];
    let best: { cell: number; digit: number } | null = null;
    let nearest = 22;
    for (let d = 1; d <= 9; d++) {
      if (!(mask & (1 << (d - 1)))) continue;
      const dist = Math.hypot(x - c * SIZE - candX(d), y - r * SIZE - (candY(d) - 7));
      if (dist < nearest) {
        nearest = dist;
        best = { cell, digit: d };
      }
    }
    return best;
  };
  const cellFromEvent = (e: React.PointerEvent): number | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = rectOfBoard(svg);
    const x = ((e.clientX - rect.left) / rect.width) * (SIZE * 9 + M * 2) - M;
    const y = ((e.clientY - rect.top) / rect.height) * (SIZE * 9 + M * 2) - M;
    const c = Math.floor(x / SIZE);
    const r = Math.floor(y / SIZE);
    if (r < 0 || r > 8 || c < 0 || c > 8) return null;
    return r * 9 + c;
  };

  // long-press on a digit = "highlight all of this digit", the deliberate
  // touch counterpart to double-click (which also still works)
  const longPress = useRef<{ timer: number; cell: number } | null>(null);
  const cancelLongPress = () => {
    if (longPress.current) {
      window.clearTimeout(longPress.current.timer);
      longPress.current = null;
    }
  };

  // Alt + drag selects a rectangle: it spans from the cell where the drag
  // began to the cell under the pointer, and follows the pointer both ways
  const anchor = useRef<number | null>(null);
  const before = useRef<number[]>([]);
  // the cell the drag was last seen in (undefined before its first move,
  // null off the board): a move within it adds nothing, so the store is
  // not written and the board not redrawn for every pixel the pointer
  // travels
  const reached = useRef<number | null | undefined>(undefined);
  // what a drag does to the cells it crosses: adds them, or, in
  // multi-select from a cell that was selected, takes them out
  const paint = useRef<'add' | 'remove'>('add');
  // a finger or a pen is down on the board (a mouse is not): the long
  // press that asks for a context menu is the board's, not the browser's
  const fingerDown = useRef(false);

  // A touch is highlighted at once and settled by its movement, not by the
  // clock (touchIntent.ts). The press cell is selected the moment the
  // finger lands, as a tentative choice. A finger that then moves mostly
  // up or down past the slop, a way the page can scroll, is scrolling:
  // the selection goes back to what it was, and the browser has the
  // gesture (touch-action: pan-y; it reports a pointercancel when it
  // takes it, which puts the selection back too). A finger that moves
  // sideways past the slop, or steeply where the page has no room to
  // scroll (down, at the top of the page), or that rests for INTENT_MS,
  // is marking: the press cell stays selected, the drag extends from it
  // in any direction, and the page is held still under it. A lift within the slop is a tap, which the landing has already
  // performed; an armed digit is entered on the lift, never on the
  // landing, so a scroll can never enter a digit.
  //
  // From a tablet's width up the board does not scroll the page (its
  // touch-action has no pan-y, styles.css): no move is a scroll there, and
  // a finger past the slop is marking whichever way it goes. Multi-select
  // (the Multi button, M) does the same at any size, with the tablet's
  // touch-action; a tap then adds a cell or takes it out, as Ctrl-click
  // does, and a drag paints cells in or, from a selected cell, out.
  interface Touch {
    cell: number;
    additive: boolean;
    x: number;
    y: number;
    /** the selection before the landing, put back if the touch scrolls */
    before: number[];
    intent: TouchIntent;
    /** which way a swipe over the board scrolls the page: a steep move the other way is marking */
    pans: ScrollRoom;
    /** the drag has left the press cell, so the lift is no tap */
    left: boolean;
    /** the finger this is about; a second finger is a pinch, not a touch of its own */
    pointerId: number;
    /** the chain trainer's candidate under the finger, picked on the lift */
    chain: { cell: number; digit: number } | null;
  }
  const touch = useRef<Touch | null>(null);
  const intentTimer = useRef<number | null>(null);
  /** a committed drag holds the page still (the touchmove listener below) */
  const holdDrag = useRef(false);
  const clearIntentTimer = () => {
    if (intentTimer.current !== null) window.clearTimeout(intentTimer.current);
    intentTimer.current = null;
  };
  /**
   * Which way a finger on the board can scroll the page, read at each
   * landing. The stylesheet decides whether the board pans at all (not
   * from a tablet's width up, nor in multi-select; a tablet turned on its
   * side, or a window made narrow, changes the answer); the page's own
   * scroller decides the rest: at its top a finger pulling down has
   * nowhere to go, so it is selecting, and at its bottom the same for a
   * push up. A browser that does not know touch-action pans regardless.
   */
  const scrollRoom = (): ScrollRoom => {
    const svg = svgRef.current;
    if (!svg) return { up: true, down: true };
    const action = getComputedStyle(svg).touchAction;
    if (action === 'pinch-zoom' || action === 'none') return { up: false, down: false };
    // the nearest ancestor that scrolls (.layout), else the page itself
    let el: HTMLElement | null = svg.parentElement;
    while (el && !(el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    const scroller = el ?? (document.scrollingElement as HTMLElement | null);
    if (!scroller) return { up: true, down: true };
    return {
      // a finger moving up brings the page below it into view
      up: scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1,
      // a finger moving down brings back what is above
      down: scroller.scrollTop > 0
    };
  };
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    // only a non-passive listener can keep the page from scrolling under a
    // drag that has been committed; until then it never prevents anything,
    // and the browser scrolls as it likes
    const keep = (e: TouchEvent) => {
      if (holdDrag.current && e.cancelable) e.preventDefault();
    };
    svg.addEventListener('touchmove', keep, { passive: false });
    // the board's cached place on the page is stale once anything moves
    const forget = () => {
      boardRect.current = null;
    };
    window.addEventListener('scroll', forget, true);
    window.addEventListener('resize', forget);
    window.visualViewport?.addEventListener('resize', forget);
    window.visualViewport?.addEventListener('scroll', forget);
    return () => {
      svg.removeEventListener('touchmove', keep);
      window.removeEventListener('scroll', forget, true);
      window.removeEventListener('resize', forget);
      window.visualViewport?.removeEventListener('resize', forget);
      window.visualViewport?.removeEventListener('scroll', forget);
    };
  }, []);

  /** the touch is marking: the drag begins from the press cell */
  const commitTouch = (t: Touch) => {
    t.intent = 'drag';
    clearIntentTimer();
    if (t.chain) return;
    holdDrag.current = true;
    dragging.current = true;
    // only now, with the intent settled, is the pointer captured, so the
    // drag keeps reporting if the finger leaves the board; before this a
    // capture could stand between the browser and its scroll
    capturePointer(t.pointerId);
  };
  /** the touch is a scroll: the tentative highlight goes back */
  const scrollTouch = (t: Touch) => {
    t.intent = 'scroll';
    clearIntentTimer();
    cancelLongPress();
    // the snapshot, not select(): an armed digit stays armed
    if (!t.chain) useGame.setState({ selection: t.before });
  };
  /**
   * The board itself holds the capture, never the rect under the pointer:
   * the landing's own highlight re-renders the cell, and a rect that is
   * gone takes its capture with it (and would throw if asked for one)
   */
  const capturePointer = (pointerId: number) => {
    try {
      svgRef.current?.setPointerCapture(pointerId);
    } catch {
      // the pointer is already up: nothing to hold
    }
  };

  // every cell holding a digit: in multi-select they join the selection,
  // otherwise they are the selection (the long press and the double-click
  // are one gesture to the help, so they agree)
  const selectDigit = (v: number) => {
    if (useGame.getState().multiSelect) select(cells.map((c, i) => (c.value === v ? i : -1)).filter((i) => i >= 0), true);
    else selectAllOf(v);
    setAskedDigit({ digit: v, selection: useGame.getState().selection });
  };

  const startLongPress = (cell: number) => {
    if (!cells[cell].value) return;
    longPress.current = {
      cell,
      timer: window.setTimeout(() => {
        longPress.current = null;
        // the press is spent: the lift does nothing, and a finger that
        // drifts on adds nothing to the digit's cells (the page stays
        // held until the lift)
        touch.current = null;
        dragging.current = false;
        anchor.current = null;
        reached.current = undefined;
        selectDigit(cells[cell].value);
      }, 500)
    };
  };

  // a tap on a cell: select it, deselect it, or add it to the selection
  const tapCell = (cell: number, add: boolean) => {
    // read the live selection (not this render's snapshot) so back-to-back
    // interactions resolve against the current state
    const sel = useGame.getState().selection;
    // tapping the lone selected cell deselects it — on touch there is no
    // Escape key, so this is the way out of a highlight
    if (!add && sel.length === 1 && sel[0] === cell) {
      select([], false);
      return;
    }
    // modifier-clicking an already-selected cell removes it from the
    // selection instead of re-adding it
    if (add && sel.includes(cell)) {
      select(sel.filter((i) => i !== cell), false);
      return;
    }
    select([cell], add);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    // A modifier key can switch the browser to :focus-visible after a
    // click. Only an actual focus change should light the whole board.
    svgRef.current?.setAttribute('data-pointer-focus', '');
    fingerDown.current = e.pointerType !== 'mouse';
    const g = useGame.getState();
    // multi-select makes every plain press additive; with a digit armed
    // the press still enters the digit, as number-first entry promises
    const multi = g.multiSelect && !g.armedDigit;
    const add = e.ctrlKey || e.metaKey || multi;
    // a second finger is a pinch (touch-action allows the zoom): the
    // browser's gesture from here on. A highlight the first finger lit
    // goes back; a drag it had committed keeps its cells and lets go of
    // the page
    if (e.pointerType === 'touch' && !e.isPrimary) {
      const t = touch.current;
      if (t && t.intent === 'undecided') scrollTouch(t);
      else if (t) {
        t.intent = 'scroll';
        cancelLongPress();
        holdDrag.current = false;
        dragging.current = false;
      }
      return;
    }
    // a fresh read of the board's place for this gesture: anything may
    // have moved it since the last one without a scroll or a resize
    boardRect.current = null;
    // building a chain: a tap picks a candidate, not a cell
    if (useGame.getState().chain) {
      const hit = candidateFromEvent(e);
      if (!hit) return;
      if (e.pointerType === 'touch') {
        touch.current = {
          cell: hit.cell,
          additive: add,
          x: e.clientX,
          y: e.clientY,
          before: [],
          intent: 'undecided',
          pans: scrollRoom(),
          left: false,
          pointerId: e.pointerId,
          chain: hit
        };
      } else {
        chainTap(hit.cell, hit.digit);
      }
      return;
    }
    const cell = cellFromEvent(e);
    if (cell === null) return;
    // a drag from a cell that multi-select had selected takes cells out
    const was = useGame.getState().selection;
    paint.current = multi && was.includes(cell) ? 'remove' : 'add';
    if (e.pointerType === 'touch') {
      touch.current = {
        cell,
        additive: add,
        x: e.clientX,
        y: e.clientY,
        before: was,
        intent: 'undecided',
        pans: scrollRoom(),
        left: false,
        pointerId: e.pointerId,
        chain: null
      };
      dragging.current = false;
      anchor.current = cell;
      reached.current = undefined;
      additive.current = add;
      before.current = add ? was : [];
      // the tentative highlight, in the frame of the landing; with a digit
      // armed the cell lights up now and takes the digit on the lift
      if (useGame.getState().armedDigit && !add) select([cell], false);
      else tapCell(cell, add);
      startLongPress(cell);
      clearIntentTimer();
      intentTimer.current = window.setTimeout(() => {
        intentTimer.current = null;
        const t = touch.current;
        // still within the slop: a rest, so marking from here on
        if (t && t.intent === 'undecided') commitTouch(t);
      }, INTENT_MS);
      return;
    }
    // number-first: with a digit armed, a plain tap enters it here
    const armed = useGame.getState().armedDigit;
    if (armed && !add) {
      select([cell], false);
      input(armed);
      return;
    }
    dragging.current = true;
    additive.current = add;
    anchor.current = cell;
    reached.current = undefined;
    // with Ctrl/Cmd held as well, the rectangle adds to what was
    // selected already
    before.current = add ? was : [];
    capturePointer(e.pointerId);
    startLongPress(cell);
    tapCell(cell, add);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const t = touch.current;
    if (t) {
      // another finger's moves are the pinch's, not this touch's
      if (e.pointerId !== t.pointerId) return;
      if (t.intent === 'scroll') return;
      if (t.intent === 'undecided') {
        const intent = touchIntent(e.clientX - t.x, e.clientY - t.y, t.pans);
        if (intent === 'undecided') return;
        if (intent === 'scroll') {
          scrollTouch(t);
          return;
        }
        commitTouch(t);
      }
      if (t.chain) return;
      // a finger that has travelled past the slop is dragging, not
      // pressing: no long press from here, however slowly it leaves the
      // press cell (a cell on a tablet is 80 px, and a careful drag out of
      // a digit took the half second and lit every cell of that digit)
      if (longPress.current && Math.hypot(e.clientX - t.x, e.clientY - t.y) > SLOP_PX) cancelLongPress();
      const under = cellFromEvent(e);
      if (under !== null && under !== t.cell) t.left = true;
    }
    if (!dragging.current) return;
    const cell = cellFromEvent(e);
    const from = reached.current;
    // still in the cell it was in: nothing to add
    if (cell === from) return;
    reached.current = cell;
    // off the board: where the drag comes back is a place of its own, not
    // the end of a line from where it left
    if (cell === null) return;
    // leaving the press cell turns the gesture into a drag-select
    if (longPress.current && cell !== longPress.current.cell) cancelLongPress();
    if (e.altKey && anchor.current !== null) {
      const [r0, c0] = [Math.floor(anchor.current / 9), anchor.current % 9];
      const [r1, c1] = [Math.floor(cell / 9), cell % 9];
      const rect: number[] = [];
      for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) {
        for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) rect.push(r * 9 + c);
      }
      select([...new Set([...before.current, ...rect])], false);
      return;
    }
    // this cell and every cell on the way to it: from the last one, or,
    // at the drag's first move, from the press cell, itself included (a
    // tap on the lone selected cell had deselected it); a drag that comes
    // back onto the board starts afresh where it does
    const press = anchor.current;
    const run = from === undefined && press !== null ? [press, ...cellsBetween(press, cell)] : from == null ? [cell] : cellsBetween(from, cell);
    if (paint.current === 'remove') {
      const out = new Set(run);
      select(useGame.getState().selection.filter((i) => !out.has(i)), false);
    } else select(run, true);
  };
  const endPointer = () => {
    dragging.current = false;
    anchor.current = null;
    reached.current = undefined;
    boardRect.current = null;
    fingerDown.current = false;
    touch.current = null;
    cancelLongPress();
    clearIntentTimer();
    holdDrag.current = false;
  };
  // a tab or app switch in the middle of a gesture: no lift will come, so
  // the gesture ends here, timers and all (the refs are the same objects
  // on every render, so the first render's endPointer serves)
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) endPointer();
    };
    const gone = () => endPointer();
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('blur', gone);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('blur', gone);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const onPointerUp = (e: React.PointerEvent) => {
    const t = touch.current;
    if (t && e.pointerId !== t.pointerId) return;
    endPointer();
    if (!t || t.intent === 'scroll') return;
    if (t.chain) {
      // the finger lifted where it landed: now it picks the candidate
      if (t.intent === 'undecided') chainTap(t.chain.cell, t.chain.digit);
      return;
    }
    // the landing selected the cell; a lift that never left it is the
    // tap that enters an armed digit
    const armed = useGame.getState().armedDigit;
    if (armed && !t.additive && !t.left) input(armed);
  };
  // the browser took the touch for a scroll or a pinch: a tentative
  // highlight goes back; a committed drag keeps what it has selected
  const onPointerCancel = (e: React.PointerEvent) => {
    const tc = touch.current;
    if (tc && e.pointerId !== tc.pointerId) return;
    if (tc && tc.intent === 'undecided' && !tc.chain) useGame.setState({ selection: tc.before });
    // the browser took a drag the board had committed to (a scroll it did
    // not let go of): the cells so far stay, and once a session the toast
    // names the mode in which this cannot happen. Only where the page had
    // room to scroll under the finger: a pinch or a system gesture cancels
    // a drag too, on a tablet as well, and the mode would change nothing
    if (tc && tc.intent === 'drag' && !tc.chain && (tc.pans.up || tc.pans.down) && !useGame.getState().multiSelect && !dragTipShown) {
      dragTipShown = true;
      useGame.setState({ notice: t('Tip: turn off “{setting}” in Settings, or use Multi-select (M), to drag without the page scrolling', { setting: t('Scroll by swiping over the board') }) });
    }
    endPointer();
  };
  // a long press on Android asks for a context menu: the board has none,
  // and a finger or a pen that is still down is selecting, or has just
  // lit every cell of a digit (a mouse's right click is unaffected)
  const onContextMenu = (e: React.MouseEvent) => {
    if (fingerDown.current) e.preventDefault();
  };
  // the board loses its capture after a lift or a cancel, which the
  // handlers above have settled already; a rect losing the implicit touch
  // capture when the board takes it over (capturePointer) ends nothing
  const onLostPointerCapture = (e: React.PointerEvent) => {
    if (e.target === e.currentTarget) endPointer();
  };
  const onDoubleClick = (e: React.MouseEvent) => {
    const cell = cellFromEvent(e as unknown as React.PointerEvent);
    if (cell !== null && cells[cell].value) selectDigit(cells[cell].value);
  };

  // a hint's colour on a solved digit or a house band is the role's ink,
  // which on a dark board is its fill
  const hintInk = (kind: string) => MARK_FILL[kind]?.ink ?? 'var(--hint-primary-ink)';
  const hintFill = (kind: string) => MARK_FILL[kind]?.fill ?? 'var(--hint-primary)';

  // the digits (hidden while paused): drawn on the board, and in the mask
  // that cuts them out of a hint's arrows
  const content =
    !paused || won
      ? cells.map((cell, i) => {
          const conflict = conflicts.has(i);
          const x = M + (i % 9) * SIZE;
          const y = M + Math.floor(i / 9) * SIZE;
          const marks = hintMarks.get(i);
          // with auto candidates on, the engine's candidates, and every
          // digit a hint marks besides (a mark with no digit says nothing).
          // "Hide marks" takes the candidates and the player's own marks
          // out of sight, never the digits a hint marks
          const candDisplay =
            autoCandidates && !cell.value
              ? (hideMarks ? 0 : canonical!.cands[i]) | [...(marks?.keys() ?? [])].reduce((m, d) => m | bit(d), 0)
              : 0;
          return (
            <g key={i}>
              {cell.value > 0 ? (
                <>
                  {/* a repeated digit is red and underlined: the line says it
                      where red alone would not, as beside Rosé's own red
                      digits or to a colour-blind eye (a rect: the mask that
                      cuts digits out of the arrows leaves it out) */}
                  {conflict && (
                    <rect className="conflict-mark" x={x + SIZE / 2 - 16} y={y + SIZE / 2 + 28} width={32} height={4} rx={2} fill="var(--danger-text)" />
                  )}
                  <text
                    x={x + SIZE / 2}
                    y={y + SIZE / 2 + 21}
                    textAnchor="middle"
                    className="board-digit"
                    fontSize={58}
                    fontWeight={cell.given ? 700 : 500}
                    fill={
                      valueMarks.has(i)
                        ? hintInk(valueMarks.get(i)!)
                        : conflict
                          ? 'var(--danger-text)'
                          : cell.given
                            ? 'var(--given)'
                            : 'var(--entered)'
                    }
                    // an opt-in slight colour per digit, mixed into the theme's
                    // own digit colour so every theme keeps its character; a
                    // browser without color-mix ignores this and keeps `fill`
                    style={
                      digitTints && !conflict && !valueMarks.has(i)
                        ? {
                            fill: `color-mix(in srgb, var(${
                              cell.given ? '--given' : '--entered'
                            }) ${100 - tintStrength}%, var(--tint-${cell.value}))`
                          }
                        : undefined
                    }
                  >
                    {cell.value}
                  </text>
                </>
              ) : candDisplay ? (
                digitsOf(candDisplay).map((d) => (
                  <React.Fragment key={d}>
                    {d === hlDigit && frameHighlights && !marks?.has(d) && (
                      <rect
                        x={x + candX(d) - 11}
                        y={y + candY(d) - 19}
                        width={22}
                        height={25}
                        rx={5}
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth={1.6}
                      />
                    )}
                    <text
                      x={x + candX(d)}
                      y={y + candY(d)}
                      textAnchor="middle"
                      fontSize={23}
                      fontWeight={marks?.has(d) ? 700 : d === hlDigit ? 700 : pairs.has(i) ? 600 : 400}
                      fill={
                        marks?.has(d)
                          ? hintTextFill(marks.get(d)!)
                          : d === hlDigit
                            ? 'var(--accent)'
                            : 'var(--cand)'
                      }
                    >
                      {d}
                    </text>
                  </React.Fragment>
                ))
              ) : autoCandidates ? null /* every candidate struck: an empty cell, as the status says; the player's own marks stay hidden */ : (
                renderMarks(hideMarks ? NO_MARKS : cell, x, y, marks, hlDigit, frameHighlights, pairs.has(i), promoted.has(i), cornerStyle)
              )}
            </g>
          );
        })
      : null; /* pause card is drawn as an HTML overlay below */
  const arrowsShown = !!drawing && drawnSet.size > 0 && (!paused || won);
  // the lines and the mask that cuts the digits out of them, only when a
  // line is drawn (a switch inside one cell draws none, but has its start dot)
  const linesShown = arrowsShown && drawing!.shapes.some((s) => s.kind !== 'none' && drawnSet.has(s.link));
  // the groups' bars the view draws, each in its members' mark's ink, where
  // the geometry put it (docs/hint-drawing-sets.md, decisions 2 and 3)
  const groupBars =
    drawing && drawn && (!paused || won)
      ? drawn.sets.flatMap(({ set, style }) => {
          const bar = style !== 'als' && drawing.sets.bars.find((b) => b.set === set);
          return bar ? [{ bar, style }] : [];
        })
      : [];
  // the almost locked sets the view draws: a tile in each of their cells,
  // a cell in two the smaller set's tile and the other's outline dashed
  // inside it, and a letter tab on each, in the set's tint and ink
  // (docs/hint-drawing-sets.md, decisions 5-8)
  const tints = new Map((drawn?.sets ?? []).flatMap((m) => (m.tint ? [[m.set, m.tint] as const] : [])));
  const setTiles = drawing && hint && (!paused || won) ? tilesIn(hint, drawing.sets, tints.keys()) : [];
  const tiled = new Set(setTiles.map((t) => t.cell));
  const setTabs = drawing && (!paused || won) ? drawing.sets.tabs.filter((t) => tints.has(t.set)) : [];
  // the mask that cuts the digits out of the bars and the arrows: before
  // the bars when any is drawn, else where the arrows are
  const knockout = (linesShown || groupBars.length > 0) && (
    <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={SIZE * 9 + M * 2} height={SIZE * 9 + M * 2}>
      <rect width={SIZE * 9 + M * 2} height={SIZE * 9 + M * 2} fill="#fff" />
      <g className="knockout">{content}</g>
      {/* a head is never cut: where no approach keeps it off a
          digit, the digit is drawn over it */}
      {drawing!.shapes.map((s) =>
        s.kind === 'arrow' && drawnSet.has(s.link) && s.head.length ? (
          <polygon key={s.link} points={pointsOf(s.head)} fill="#fff" stroke="#fff" strokeWidth={SIZES.halo * SIZE * 2} strokeLinejoin="round" />
        ) : null
      )}
    </mask>
  );

  // what a screen reader hears: the selected cell and what is in it, read
  // out as the selection moves (the arrow keys move it; digits enter)
  const announced = cursor === undefined
    ? describeSelection(cells, selection, autoCandidates, t, hideMarks)
    : t('Row {row}, column {col}. {n} cells selected.', {
        row: Math.floor(cursor / 9) + 1, col: cursor % 9 + 1, n: selection.length
      });
  // the status line starts empty and is filled a moment after the page
  // comes up: a live region that has its words from the start is not read
  // out, and a game brought back behind the pause card (a reload, the app
  // opened again) should be heard to be paused
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSettled(true), 300);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="grid-wrap">
      <svg
        ref={svgRef}
        className="board"
        viewBox={`0 0 ${SIZE * 9 + M * 2} ${SIZE * 9 + M * 2}`}
        onPointerDown={onPointerDown}
        onBlur={(e) => e.currentTarget.removeAttribute('data-pointer-focus')}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onLostPointerCapture={onLostPointerCapture}
        onDoubleClick={onDoubleClick}
        onContextMenu={onContextMenu}
        data-multiselect={multiSelect ? 'true' : undefined}
        data-noscroll={scrollOverBoard ? undefined : 'true'}
        tabIndex={0}
        role="application"
        aria-label={t('Sudoku board. Arrow keys move between cells, digits enter, Backspace erases.')}
        aria-describedby="board-status"
      >
        {/* cell layers */}
        {cells.map((cell, i) => {
          const x = M + (i % 9) * SIZE;
          const y = M + Math.floor(i / 9) * SIZE;
          const isSel = selSet.has(i);
          const isErr = errors.includes(i);
          const samePeer = peerSet.has(i) && !isSel;
          const sameDigit = trackDigits && !isSel && cell.value > 0 && selectedValues.has(cell.value);
          // the cell's own marks are drawn in two rows round a centre line (renderMarks, 'kept' and 'rows'): a
          // ring there is its two sides alone (a ringed cell is empty, and none is ringed while a hint shows)
          const keptRing = !autoCandidates && inRows(pencilLayout(cell.corner, cell.center, cornerStyle));
          return (
            <g key={i}>
              <rect x={x} y={y} width={SIZE} height={SIZE} fill="var(--cell-bg)" />
              {shownColors(cell.colors).map((col, k, shown) => (
                <rect
                  key={k}
                  x={x + (SIZE / shown.length) * k}
                  y={y}
                  width={SIZE / shown.length}
                  height={SIZE}
                  fill={PALETTE[col]}
                  opacity={PALETTE_OPACITY}
                />
              ))}
              {/* the highlights that come and go with the selection take no
                  pointer (styles.css, .board rect[fill=...]) */}
              {samePeer && (
                <rect x={x} y={y} width={SIZE} height={SIZE} fill="var(--peer-bg)" />
              )}
              {sameDigit && (
                <rect x={x} y={y} width={SIZE} height={SIZE} fill="var(--same-bg)" />
              )}
              {isSel && (
                <rect
                  x={x + 3}
                  y={y + 3}
                  width={SIZE - 6}
                  height={SIZE - 6}
                  fill="var(--sel-bg)"
                  stroke="var(--sel-border)"
                  strokeWidth={5}
                  opacity={0.9}
                />
              )}
              {i === cursor && (!paused || won) && (
                <path
                  className="selection-cursor"
                  d={`M${x + 7} ${y + 24}v-17h17 M${x + 76} ${y + 7}h17v17 M${x + 93} ${y + 76}v17h-17 M${x + 24} ${y + 93}h-17v-17`}
                  stroke="var(--text)" strokeWidth={5} fill="none" pointerEvents="none"
                />
              )}
              {/* a dashed ring in the pair's two colours, the digit tints,
                  half each (the smaller digit on the left): cells holding
                  the same pair wear the same two colours, so a remote pair
                  or a W-Wing shows from across the board. A thin dashed
                  stroke, so it is never read as a hint's colour or the
                  player's own, which fill cells and ring candidates. A
                  cell drawn with its corner marks in two rows (the choice
                  Two rows, or seven or more of them round the edge)
                  wears the ring's two sides alone, between the rows,
                  which the whole ring would run through
                  (src/content/pencilLayout.ts keptRingSide) */}
              {pairs.has(i) && (!paused || won) && (
                <g className="bivalue" data-pair={pairs.get(i)!.join('')}>
                  <path
                    d={keptRing ? keptRingSide(x, y, false) : `M ${x + 50} ${y + 7} H ${x + 16} A 9 9 0 0 0 ${x + 7} ${y + 16} V ${y + 84} A 9 9 0 0 0 ${x + 16} ${y + 93} H ${x + 50}`}
                    fill="none"
                    stroke={`var(--tint-${pairs.get(i)![0]}, var(--cand))`}
                    strokeWidth={3.5}
                    strokeDasharray="8 6"
                    strokeDashoffset={keptRing ? KEPT_RING_DASH_OFFSET : undefined}
                    opacity={0.85}
                  />
                  <path
                    d={keptRing ? keptRingSide(x, y, true) : `M ${x + 50} ${y + 7} H ${x + 84} A 9 9 0 0 1 ${x + 93} ${y + 16} V ${y + 84} A 9 9 0 0 1 ${x + 84} ${y + 93} H ${x + 50}`}
                    fill="none"
                    stroke={`var(--tint-${pairs.get(i)![1]}, var(--cand))`}
                    strokeWidth={3.5}
                    strokeDasharray="8 6"
                    strokeDashoffset={keptRing ? KEPT_RING_DASH_OFFSET : undefined}
                    opacity={0.85}
                  />
                </g>
              )}
              {isErr && (
                <rect x={x} y={y} width={SIZE} height={SIZE} fill="var(--error-bg)" opacity={0.5} />
              )}
            </g>
          );
        })}

        {/* house bands (G15): the houses a pattern lives in, under its marks,
            carried by a full-strength outline over a barely-there fill:
            solid for the pattern, dashed for a cover, dotted for a fins' box */}
        {bands.map(({ unit, role, within }, k) => {
          const r = bandRect(unit, within);
          const inset = role === 'fin' ? MARK.finInset * SIZE : 3.5;
          return (
            <g key={`band-${k}`} className="hint-band">
              <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={hintFill(role)} style={{ fillOpacity: 'var(--hint-band-alpha)' }} />
              <rect
                x={r.x + inset}
                y={r.y + inset}
                width={r.w - 2 * inset}
                height={r.h - 2 * inset}
                fill="none"
                stroke={hintInk(role)}
                strokeWidth={role === 'fin' ? MARK.finWidth * SIZE : 3}
                strokeDasharray={
                  role === 'secondary' ? MARK.coverDash.map((d) => d * SIZE).join(' ') : role === 'fin' ? MARK.finDots.map((d) => d * SIZE).join(' ') : undefined
                }
                strokeLinecap={role === 'fin' ? 'round' : undefined}
                rx={8}
              />
            </g>
          );
        })}

        {/* an almost locked set's tiles (G11, docs/hint-drawing-sets.md
            decisions 5 and 6): over the bands and under everything else, a
            tile round each cell's candidates in the set's tint at half
            strength; its outline is drawn over its marks' keylines, below */}
        {setTiles.map(
          (tile) =>
            tile.inset === 0 && (
              <g key={`tile-${tile.set}-${tile.cell}`} className="hint-tile-fill">
                <rect
                  x={tile.x0}
                  y={tile.y0}
                  width={tile.x1 - tile.x0}
                  height={tile.y1 - tile.y0}
                  rx={MARK.tileRadius * SIZE}
                  fill={`var(--hint-set-${tints.get(tile.set)!})`}
                  style={{ fillOpacity: 'var(--hint-set-alpha)' }}
                />
              </g>
            )
        )}

        {/* a group's bar (G11, docs/hint-drawing-sets.md decision 2): a
            straight line in the gutter beside its members, in their mark's
            ink, under the marks, whose keylines part them from it, with the
            digits cut out of it as out of the arrows */}
        {groupBars.length > 0 && knockout}
        {groupBars.length > 0 && (
          <g className="hint-group-bars" mask={`url(#${maskId})`}>
            {groupBars.map(({ bar, style }) => (
              <line
                key={`gb-${bar.set}`}
                className="hint-group-bar"
                x1={bar.a.x}
                y1={bar.a.y}
                x2={bar.b.x}
                y2={bar.b.y}
                stroke={BAR_INK[style]}
                strokeWidth={MARK.groupBarStroke * SIZE}
                strokeLinecap="round"
              />
            ))}
          </g>
        )}

        {/* the keylines of the marks on a set's tiles, then the tiles'
            outlines over them, in the set's ink, stroked inwards, each width
            a drawing of its own for its board's size (styles.css
            .hint-tile-wide, -small, -tiny), then the marks: a mark in a
            tile's edge row reaches its outer edge, keyline and all, on a
            small board, and its keyline would hide the outline there
            (docs/hint-drawing-sets.md, decision 5); a cell in two sets
            draws the other set's outline dashed, one outline width inside */}
        {(!paused || won) &&
          [...hintMarks].flatMap(([i, m]) =>
            cells[i].value || !tiled.has(i)
              ? []
              : [...m.entries()].map(([d, kind]) => (
                  <HintMark
                    key={`k-${i}-${d}`}
                    x={M + (i % 9) * SIZE + candX(d)}
                    y={M + Math.floor(i / 9) * SIZE + candY(d) - 7}
                    kind={kind}
                    inside={hintRings.get(i)?.get(d)}
                    part="key"
                  />
                ))
          )}
        {setTabs.map((tab) => {
          const half = (MARK.tab * SIZE) / 2;
          const k = MARK.keyline * SIZE;
          return (
            <g key={`tab-key-${tab.set}-${tab.cell}`} transform={`translate(${tab.p.x} ${tab.p.y})`}>
              <g className="hint-tab-key">
                <rect
                  x={-half - k / 2}
                  y={-half - k / 2}
                  width={2 * half + k}
                  height={2 * half + k}
                  rx={MARK.tabRadius * SIZE + k / 2}
                  fill="none"
                  stroke="var(--cell-bg)"
                  strokeWidth={k}
                />
              </g>
            </g>
          );
        })}
        {setTiles.map((tile) => {
          const tint = tints.get(tile.set)!;
          const rx = MARK.tileRadius * SIZE;
          return (
            <g key={`edge-${tile.set}-${tile.cell}`} className="hint-tile">
              {(
                [
                  ['wide', MARK.tileStroke],
                  ['small', MARK.tileStrokeSmall],
                  ['tiny', MARK.tileStrokeTiny]
                ] as const
              ).map(([size, width]) => {
                const w = width * SIZE;
                const k = tile.inset * w + w / 2;
                return (
                  <rect
                    key={size}
                    className={`hint-tile-${size}`}
                    x={tile.x0 + k}
                    y={tile.y0 + k}
                    width={tile.x1 - tile.x0 - 2 * k}
                    height={tile.y1 - tile.y0 - 2 * k}
                    rx={Math.max(rx - k, 0)}
                    fill="none"
                    stroke={`var(--hint-set-${tint}-ink)`}
                    strokeWidth={w}
                    strokeDasharray={tile.inset ? MARK.tileDash.map((d) => d * SIZE).join(' ') : undefined}
                  />
                );
              })}
            </g>
          );
        })}

        {/* a hint's marks, under the grid lines, the arrows and the digits */}
        {(!paused || won) &&
          [...hintMarks].flatMap(([i, m]) =>
            cells[i].value
              ? []
              : [...m.entries()].map(([d, kind]) => (
                  <HintMark
                    key={`m-${i}-${d}`}
                    x={M + (i % 9) * SIZE + candX(d)}
                    y={M + Math.floor(i / 9) * SIZE + candY(d) - 7}
                    kind={kind}
                    inside={hintRings.get(i)?.get(d)}
                    part={tiled.has(i) ? 'body' : undefined}
                  />
                ))
          )}
        {/* a solved cell the hint names (G1): its digit in the role's ink,
            and a rounded square round it, so it is told by shape as well
            as colour (a role's ink can sit close to the entered digits') */}
        {(!paused || won) &&
          [...valueMarks].map(([i, kind]) => (
            <rect
              key={`v-${i}`}
              className="hint-value"
              x={M + (i % 9) * SIZE + 9}
              y={M + Math.floor(i / 9) * SIZE + 9}
              width={SIZE - 18}
              height={SIZE - 18}
              rx={14}
              fill="none"
              stroke={hintInk(kind)}
              strokeWidth={3}
            />
          ))}

        {/* grid lines: the boxes' own, and the thin ones inside a box, which
            a look may draw quieter (--line-thin, the Christmas look's) */}
        {Array.from({ length: 10 }, (_, k) => (
          <React.Fragment key={k}>
            <line
              x1={M + k * SIZE}
              y1={M}
              x2={M + k * SIZE}
              y2={M + 9 * SIZE}
              stroke={k % 3 === 0 ? 'var(--line)' : 'var(--line-thin, var(--line))'}
              strokeWidth={k % 3 === 0 ? 6 : 1.5}
              strokeLinecap="round"
            />
            <line
              x1={M}
              y1={M + k * SIZE}
              x2={M + 9 * SIZE}
              y2={M + k * SIZE}
              stroke={k % 3 === 0 ? 'var(--line)' : 'var(--line-thin, var(--line))'}
              strokeWidth={k % 3 === 0 ? 6 : 1.5}
              strokeLinecap="round"
            />
          </React.Fragment>
        ))}

        {/* a hint's arrows (G11): over the grid lines and the marks, under
            the digits, with every digit cut out of them (the mask holds the
            same digits, thickened, in black), so a digit an arrow crosses
            stays whole and is never struck through */}
        {linesShown && (
          <>
            {groupBars.length === 0 && knockout}
            <ChainArrows layer="lines" drawing={drawing!} drawn={drawnSet} mask={maskId} />
          </>
        )}

        {/* content (hidden while paused) */}
        {content}

        {/* the bar over a removed candidate's digit (G3): drawn above the
            digit, the one sign every reader knows for "not this" */}
        {(!paused || won) &&
          [...hintMarks].flatMap(([i, m]) =>
            [...m]
              .filter(([, kind]) => kind === 'elim' || kind === 'elimOn')
              .map(([d]) => {
                const cx = M + (i % 9) * SIZE + candX(d);
                const cy = M + Math.floor(i / 9) * SIZE + candY(d) - 7;
                const b = MARK.bar * SIZE;
                return (
                  <line
                    key={`bar-${i}-${d}`}
                    className="hint-bar"
                    x1={cx - b}
                    y1={cy - b}
                    x2={cx + b}
                    y2={cy + b}
                    stroke="var(--hint-elim)"
                    strokeWidth={MARK.barStroke * SIZE}
                  />
                );
              })
          )}

        {/* a set's letter tabs (G11, docs/hint-drawing-sets.md decision 7):
            over the digits and the removal bars, under the start dots and
            the walk's numbers; a rounded square in the set's ink (its
            keyline drawn apart, under the tile's outline, above), the
            letter bold in the board's colour, drawn about its place's
            centre in a group moved there, which a small board enlarges
            (styles.css .hint-tab) */}
        {setTabs.map((tab) => {
          const half = (MARK.tab * SIZE) / 2;
          return (
            <g key={`tab-${tab.set}-${tab.cell}`} transform={`translate(${tab.p.x} ${tab.p.y})`}>
              <g className="hint-tab">
                <rect x={-half} y={-half} width={2 * half} height={2 * half} rx={MARK.tabRadius * SIZE} fill={`var(--hint-set-${tints.get(tab.set)}-ink)`} />
                <text y={4.5} textAnchor="middle" fontSize={MARK.tabLetter * SIZE} fontWeight={700} fill="var(--cell-bg)">
                  {tab.letter}
                </text>
              </g>
            </g>
          );
        })}

        {/* the start dots and the walk's numbers, over everything */}
        {arrowsShown && (
          <ChainArrows layer="labels" drawing={drawing!} drawn={drawnSet} frameOf={walking ? (link) => frameOfLink[link] : undefined} />
        )}

      </svg>
      {/* paused, the card covers the board: the status says so, not what a
          cell holds, and says it again when the page is shown (a pause the
          page took while hidden, gameStore.ts setAway, is heard on return) */}
      <div id="board-status" className="sr-only" aria-live="polite" aria-atomic="true">
        {!settled ? '' : paused && !won ? (away ? '' : t('Paused. Press P to resume.')) : announced}
      </div>
      {paused && !won && (
        <div className="pause-card">
          <h3>{t('Paused')}</h3>
          {pauseTip && <p className="pause-tip">{t('Did you know? {tip}', { tip: t(pauseTip) })}</p>}
          <button
            className="resume-btn"
            onClick={(e) => {
              togglePause();
              // pressed from the keyboard, the focus goes back to the board
              // rather than to the page as the card goes (a tap leaves it be)
              if (e.detail === 0) svgRef.current?.focus();
            }}
          >
            ⏵ {t('Resume (P)')}
          </button>
          {/* the app's mark and address, quiet but big enough to read from
              the next seat: a phone paused on the bus says what it plays.
              Beside Nutella, when she is shown, so a small board holds both */}
          <div className="pause-foot">
            {showPoodle && (
              <img className="pause-poodle" src="/poodle.png" width="76" alt="" aria-hidden="true" />
            )}
            <p className="pause-brand">
              <span className="brand-mark" aria-hidden="true">{BRAND[1]}</span>
              <span className="pause-site">{SITE_HOST}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export { PALETTE };

/** each palette colour's word, for what a screen reader reads (the
 *  Colour keys, the set tracker's swatches in Settings) */
const PALETTE_WORDS = [
  msg('red||a colour of the Colour keys'),
  msg('orange||a colour of the Colour keys'),
  msg('yellow||a colour of the Colour keys'),
  msg('green||a colour of the Colour keys'),
  msg('teal||a colour of the Colour keys'),
  msg('blue||a colour of the Colour keys'),
  msg('purple||a colour of the Colour keys'),
  msg('pink||a colour of the Colour keys'),
  msg('grey||a colour of the Colour keys')
];

/** a palette colour by its key and its word: "Colour 3, yellow" */
export const colourName = (t: Translator, k: number) =>
  t('Colour {n}, {colour}', { n: k + 1, colour: t(PALETTE_WORDS[k]) });
