// The rating gauge as a picture of its own, for a video's thumbnail. A
// player made a video with sudokUI only to read each puzzle's rating
// (pasting it into Import, src/ui/importRating.ts), and the owner wants
// creators to be able to put the speedometer in their thumbnails: "The
// main thing here is the speedometer." So the picture is the app's gauge
// (dial.ts, as RatingGauge.tsx draws it: its five arcs, in its geometry,
// the needle at the puzzle's place, dialAngle, standing still), under it the level and the
// score as the Import dialog's line says them, in large type (with the
// line's mark, a small *, where the line has it), and, small, unless the
// player turned that line off, sudokui.app. Nothing else: no technique, no
// step, no puzzle, no solution.
//
// Its ground is transparent, so it drops onto any thumbnail. Each arc, the
// needle, the hub and the words wear a thin dark outline, and the needle
// and the words are light, so it reads on a light, a dark and a busy
// picture alike. The arcs take the light themes' mid tones (styles.css,
// .gauge-arc), each apart from its neighbours.
//
// Pure string building with the system's fonts and nothing fetched: no
// link, no image, no foreign object, so a canvas makes it a PNG on the
// device, offline (src/ui/boardPng.ts, svgToPng), as the board's picture
// is made (src/content/boardImage.ts). The Import dialog hands it on as
// the board's picture goes, saved as a file or, on a phone, through the
// share menu (Dialogs.tsx, RatingStack); it is never sent to sudokui.app.
import { LEVELS, type Level } from '../engine/ratings';
import { DIAL, GAP, SEG, dialAngle } from './dial';

/** each level's arc: the light themes' mid tones of the app's gauge (styles.css, .gauge-arc) */
export const ARC_COLOURS: Record<Level, string> = {
  Easy: '#3c9a46',
  Medium: '#93a82e',
  Hard: '#d9a40c',
  Unfair: '#e2782a',
  Extreme: '#cf3d4c'
};

/** the picture's width in its own units */
export const GAUGE_WIDTH = 640;
/** pixels per unit of the PNG: 1280 px wide, sharp at half a 1280 by 720 thumbnail and more */
export const GAUGE_SCALE = 2;
/** picture units per unit of the app's dial (DIAL) */
const K = 6;
/** how far the dark outline reaches beyond each shape, in picture units */
export const OUTLINE = 4;
/** the outline's ink and how strongly it is laid: dark enough to hold the light needle and words on white, faint enough to stay an edge */
export const INK = '#10131c';
const INK_OPACITY = 0.6;
const WORD_INK_OPACITY = 0.85;
/** the needle, the hub and the words */
export const LIGHT = '#f6f7fb';
/** room round the edge, for the outlines */
const PAD = 12;

const R_OUT = (DIAL.r + DIAL.band / 2) * K;
const R_IN = (DIAL.r - DIAL.band / 2) * K;
const CX = GAUGE_WIDTH / 2;
const CY = PAD + OUTLINE + R_OUT;
const HUB = DIAL.hub * K;
const NEEDLE = DIAL.needle * K;
const NEEDLE_WIDTH = DIAL.needleWidth * K;
/** the level and the score: this size where they fit, smaller where a language's words are long */
export const LINE_SIZE = 60;
/**
 * The site's name, under the level line: the owner first asked for it very
 * small (12), then, with a tick beside the link to leave it off, "a little
 * bigger when it is not excluded" (16), then "increase the text size of
 * sudokui.app in the png": 22, about three eighths of the level line's
 * full size, and still smaller than the line at its smallest, for the
 * longest words
 */
export const SITE_SIZE = 22;
/** the site's name, as the picture prints it and the Import dialog's tick names it */
export const SITE = 'sudokui.app';

/** what the picture shows */
export interface GaugePicture {
  level: Level;
  score: number;
  /** the level and the score as the Import dialog's line says them, in the app's language: 'Hard · HoDoKu 773' */
  line: string;
  /** the line carries the top bar's mark, a figure of the player's own: a small * after the score */
  mark?: boolean;
  /** the line naming sudokui.app, on unless the player turned it off, in the Import dialog or the Share dialog (ShareImage.tsx, readChoice) */
  site: boolean;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = (n: number) => String(Math.round(n * 100) / 100);

/** a point on the dial: `deg` from its left end, `r` from its centre */
const at = (deg: number, r: number) => {
  const t = Math.PI - (deg * Math.PI) / 180;
  return `${f(CX + r * Math.cos(t))} ${f(CY - r * Math.sin(t))}`;
};

/** a level's arc as a band of its own: the app draws it as a line 10 units wide, the picture as its outline */
const band = (i: number) => {
  const a = i * SEG + GAP / 2;
  const b = (i + 1) * SEG - GAP / 2;
  return `M ${at(a, R_OUT)} A ${R_OUT} ${R_OUT} 0 0 1 ${at(b, R_OUT)} L ${at(b, R_IN)} A ${R_IN} ${R_IN} 0 0 0 ${at(a, R_IN)} Z`;
};

/**
 * The width of a line of bold type, in ems, as a wide system face sets it
 * (DejaVu Sans Bold, which a Linux desktop without the common faces falls
 * back to): a little over what the usual faces need, so the line always
 * fits the picture, never cut at its edge
 */
export function emWidth(text: string): number {
  let em = 0;
  for (const ch of text) {
    if (/[0-9]/.test(ch)) em += 0.7;
    else if (ch === ' ') em += 0.35;
    else if (/[ijlft'.,:;·]/.test(ch)) em += 0.44;
    else if (/[mwMW]/.test(ch)) em += 1.04;
    else if (ch === 'r') em += 0.5;
    else if (ch === '*') em += 0.52;
    else if (ch === ch.toUpperCase() && ch !== ch.toLowerCase()) em += 0.8;
    else em += 0.7;
  }
  return em;
}

/** the line's size: LINE_SIZE where it fits across the picture, smaller where it would not */
export function lineSize(line: string, mark = false): number {
  const room = GAUGE_WIDTH - 2 * (PAD + OUTLINE);
  // the mark is set at 0.6 of the line's size
  const em = emWidth(line) + (mark ? 0.6 * emWidth('*') : 0);
  return Math.min(LINE_SIZE, Math.floor(room / em));
}

/** the dial's drawing: each arc, the needle at `angle` and the hub, over their dark outline */
function dialShapes(angle: number): string {
  const needle = `x1="${CX}" y1="${CY}" x2="${CX - NEEDLE}" y2="${CY}" transform="rotate(${Math.round(angle * 1000) / 1000} ${CX} ${CY})"`;
  return `<g class="outline" opacity="${INK_OPACITY}" fill="${INK}" stroke="${INK}" stroke-width="${2 * OUTLINE}" stroke-linejoin="round" stroke-linecap="round">
${LEVELS.map((_, i) => `<path d="${band(i)}"/>`).join('\n')}
<line ${needle} stroke-width="${NEEDLE_WIDTH + 2 * OUTLINE}"/>
<circle cx="${CX}" cy="${CY}" r="${HUB}"/>
</g>
${LEVELS.map((l, i) => `<path class="arc level-${l.toLowerCase()}" d="${band(i)}" fill="${ARC_COLOURS[l]}"/>`).join('\n')}
<line class="needle" ${needle} stroke="${LIGHT}" stroke-width="${NEEDLE_WIDTH}" stroke-linecap="round"/>
<circle class="hub" cx="${CX}" cy="${CY}" r="${HUB}" fill="${LIGHT}"/>`;
}

/** the picture as an SVG document: the gauge, the level and the score, and the site's name when asked for */
export function gaugeSvg(p: GaugePicture): string {
  const angle = dialAngle(p.level, p.score);
  const size = lineSize(p.line, p.mark);
  // the words start a little under the hub
  const baseline = CY + HUB + OUTLINE + 22 + 0.74 * size;
  const siteBaseline = baseline + 0.26 * size + 10 + SITE_SIZE;
  const height = Math.ceil((p.site ? siteBaseline + 0.3 * SITE_SIZE : baseline + 0.26 * size) + PAD);
  const words = (attrs: string) =>
    `<text x="${CX}" y="${f(baseline)}" font-size="${size}" ${attrs}>${esc(p.line)}${p.mark ? `<tspan font-size="${f(size * 0.6)}" dy="${f(-size * 0.32)}">*</tspan>` : ''}</text>`;
  const site = (attrs: string) => `<text x="${CX}" y="${f(siteBaseline)}" font-size="${SITE_SIZE}" ${attrs}>${SITE}</text>`;
  const title = p.site ? `${p.line}${p.mark ? '*' : ''}, ${SITE}` : `${p.line}${p.mark ? '*' : ''}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GAUGE_WIDTH} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>text{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-weight:700;text-anchor:middle}</style>
${dialShapes(angle)}
<g class="words">
${words(`fill="${INK}" stroke="${INK}" stroke-width="${f(size * 0.16)}" stroke-linejoin="round" opacity="${WORD_INK_OPACITY}"`)}
${words(`fill="${LIGHT}"`)}
${p.site ? `${site(`fill="${INK}" stroke="${INK}" stroke-width="${f(SITE_SIZE * 0.24)}" stroke-linejoin="round" opacity="${WORD_INK_OPACITY}"`)}\n${site(`fill="${LIGHT}"`)}` : ''}
</g>
</svg>
`;
}

/** Fine divisions on the checker dial. The five colour bands each cover
 * one level, so the divisions are relative to a band, not a linear score. */
function divisions(major: boolean): string {
  const count = LEVELS.length * 8;
  const marks = [];
  for (let i = 0; i <= count; i++) {
    if ((i % 4 === 0) !== major) continue;
    const a = (180 * i) / count;
    marks.push(`M${at(a, R_OUT + 13)}L${at(a, R_OUT + (major ? 36 : 23))}`);
  }
  return marks.join('');
}

/** The larger on-page instrument shares the export's angles and bands.
 * Keep the final angle on the needle itself. CSS can sweep the outer
 * group into place without changing the reading or the exported image. */
export function dialSvg(level: Level, score: number): string {
  const angle = Math.round(dialAngle(level, score) * 1000) / 1000;
  const inner = R_IN - 16;
  const turn = `rotate(${angle} ${CX} ${CY})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GAUGE_WIDTH} ${CY + 78}" aria-hidden="true" focusable="false">
<g transform="translate(0 32)">
<g fill="none" stroke="currentColor" stroke-linecap="round">
  <path stroke-width="6" opacity=".7" d="${divisions(true)}"/>
  <path stroke-width="4" opacity=".46" d="${divisions(false)}"/>
  <path stroke-width="3" opacity=".25" d="M${at(0, inner)}A${inner} ${inner} 0 0 1 ${at(180, inner)}"/>
</g>
${LEVELS.map((l, i) => `<path class="arc level-${l.toLowerCase()}" d="${band(i)}" fill="${ARC_COLOURS[l]}"/>`).join('\n')}
<g style="transform-origin:${CX}px ${CY}px;--start:-${angle}deg" class="rotor">
  <path d="M${CX - NEEDLE - 28} ${CY} L${CX} ${CY - 13} v26 Z" transform="${turn}" fill="currentColor"/>
  <line class="needle" x1="${CX}" y1="${CY}" x2="${CX - NEEDLE}" y2="${CY}" transform="${turn}" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
</g>
<circle cx="${CX}" cy="${CY}" r="${HUB}" fill="currentColor"/>
<circle class="hub" cx="${CX}" cy="${CY}" r="17"/>
<circle cx="${CX}" cy="${CY}" r="7" fill="currentColor"/>
</g>
</svg>`;
}

/** the file's name: the level in English and the score, sudokui-rating-hard-773.png */
export const gaugeFileName = (level: Level, score: number) => `sudokui-rating-${level.toLowerCase()}-${Math.round(score)}.png`;
