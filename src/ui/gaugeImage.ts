// A transparent, local thumbnail for creators. Import, Learn and the
// public checker share their scale, marks, needle and colours with this
// export. The PNG adds an outline for light, dark and busy backgrounds.
// It carries only the rating and, optionally, the site name.
// Pure string building with the system's fonts and nothing fetched: no
// link, no image, no foreign object, so a canvas makes it a PNG on the
// device, offline (src/ui/boardPng.ts, svgToPng), as the board's picture
// is made (src/content/boardImage.ts). The Import dialog hands it on as
// the board's picture goes, saved as a file or, on a phone, through the
// share menu (Dialogs.tsx, RatingStack); it is never sent to sudokui.app.
import { LEVELS, type Level } from '../engine/ratings';
import { DIAL, GAP, SEG, dialAngle } from './dial';

/** Shared by the checker and the export, independent of the page theme. */
export const ARC_COLOURS: Record<Level, string> = {
  Easy: '#479174',
  Medium: '#a0b05f',
  Hard: '#d9ac4d',
  Unfair: '#d78246',
  Extreme: '#b95a51'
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
export const INK_OPACITY = 0.6;
const WORD_INK_OPACITY = 0.85;
/** the needle, the hub and the words */
export const LIGHT = '#f6f7fb';
/** room round the edge, for the outlines */
export const PAD = 12;

const R_OUT = (DIAL.r + DIAL.band / 2) * K;
const R_IN = (DIAL.r - DIAL.band / 2) * K;
const CX = GAUGE_WIDTH / 2;
const CY = PAD + OUTLINE + R_OUT;
const HUB = DIAL.hub * K;
const NEEDLE = DIAL.needle * K;
// Extra clearance above the outer tick marks and their outlines.
const TOP = 40;
/** the level and the score: this size where they fit, smaller where a language's words are long */
export const LINE_SIZE = 60;
/** 15px at a 320px display width, half the full-size score. */
export const SITE_SIZE = 30;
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

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const f = (n: number) => String(Math.round(n * 100) / 100);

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

/** the picture as an SVG document: the gauge, the level and the score, and the site's name when asked for */
export const gaugeSvg = (p: GaugePicture): string =>
  // the words start a little under the hub
  pictureSvg(p, `<g transform="translate(0 ${TOP})">${dialShapes(p.level, p.score, true)}</g>`, TOP + CY + HUB + OUTLINE);

/** a drawing with the rating's line under it, and the site's name: this gauge's, and the scales' of the other ratings (scaleImage.ts). `foot`: how far down the drawing reaches */
export function pictureSvg(p: Pick<GaugePicture, 'line' | 'mark' | 'site'>, drawing: string, foot: number): string {
  const size = lineSize(p.line, p.mark);
  const baseline = foot + 22 + 0.74 * size;
  const siteBaseline = baseline + 0.26 * size + 10 + SITE_SIZE;
  const height = Math.ceil((p.site ? siteBaseline + 0.3 * SITE_SIZE : baseline + 0.26 * size) + PAD);
  const words = (attrs: string) =>
    `<text x="${CX}" y="${f(baseline)}" font-size="${size}" ${attrs}>${esc(p.line)}${p.mark ? `<tspan font-size="${f(size * 0.6)}" dy="${f(-size * 0.32)}">*</tspan>` : ''}</text>`;
  const site = (attrs: string) => `<text x="${CX}" y="${f(siteBaseline)}" font-size="${SITE_SIZE}" ${attrs}>${SITE}</text>`;
  const title = p.site ? `${p.line}${p.mark ? '*' : ''}, ${SITE}` : `${p.line}${p.mark ? '*' : ''}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GAUGE_WIDTH} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>text{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-weight:700;text-anchor:middle}</style>
${drawing}
<g class="words">
${words(`fill="${INK}" stroke="${INK}" stroke-width="${f(size * 0.16)}" stroke-linejoin="round" opacity="${WORD_INK_OPACITY}"`)}
${words(`fill="${LIGHT}"`)}
${p.site ? `${site(`fill="${INK}" stroke="${INK}" stroke-width="${f(SITE_SIZE * 0.18)}" stroke-linejoin="round" opacity="${WORD_INK_OPACITY}"`)}\n${site(`fill="${LIGHT}"`)}` : ''}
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

/** The page can animate the rotor. A still export uses the same paths
 * and angle, with a dark edge behind each stroke for contrast. */
function dialShapes(level: Level, score: number, picture: boolean): string {
  const angle = Math.round(dialAngle(level, score) * 1000) / 1000;
  const turn = `rotate(${angle} ${CX} ${CY})`;
  const ink = picture ? LIGHT : 'currentColor';
  const inner = R_IN - 16;
  const tip = `M${CX - NEEDLE - 28} ${CY} L${CX} ${CY - 13} v26 Z`;
  const marks = [
    [divisions(true), 6, 0.7],
    [divisions(false), 4, 0.52],
    [`M${at(0, inner)}A${inner} ${inner} 0 0 1 ${at(180, inner)}`, 3, 0.25]
  ] as const;
  const scale = marks.map(([path, width, opacity]) =>
    `<path stroke-width="${width}" opacity="${picture ? Math.min(1, opacity + 0.28) : opacity}" d="${path}"/>`
  ).join('');
  const outline = picture ? `<g class="outline" opacity="${INK_OPACITY}" fill="${INK}" stroke="${INK}" stroke-width="${2 * OUTLINE}" stroke-linejoin="round" stroke-linecap="round">
${LEVELS.map((_, i) => `<path d="${band(i)}"/>`).join('')}
${marks.map(([path, width]) => `<path fill="none" stroke-width="${width + OUTLINE}" d="${path}"/>`).join('')}
<path d="${tip}" transform="${turn}"/>
<circle cx="${CX}" cy="${CY}" r="${HUB}"/>
</g>` : '';
  const rotor = picture ? '' : ` style="transform-origin:${CX}px ${CY}px;--start:-${angle}deg" class="rotor"`;
  return `${outline}
<g fill="none" stroke="${ink}" stroke-linecap="round">${scale}</g>
${LEVELS.map((l, i) => `<path class="arc level-${l.toLowerCase()}" d="${band(i)}" fill="${ARC_COLOURS[l]}"/>`).join('')}
<g${rotor}>
  <path d="${tip}" transform="${turn}" fill="${ink}"/>
  <line class="needle" x1="${CX}" y1="${CY}" x2="${CX - NEEDLE}" y2="${CY}" transform="${turn}" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
</g>
<circle cx="${CX}" cy="${CY}" r="${HUB}" fill="${ink}"/>
<circle class="hub" cx="${CX}" cy="${CY}" r="17" fill="${INK}"/>
<circle cx="${CX}" cy="${CY}" r="7" fill="${ink}"/>`;
}

/** The on-page instrument, with clearance for its fine divisions. */
export function dialSvg(level: Level, score: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GAUGE_WIDTH} ${CY + 78}" aria-hidden="true" focusable="false">
<g transform="translate(0 32)">${dialShapes(level, score, false)}</g>
</svg>`;
}

/** the file's name: the rating it is, HoDoKu's, so that it never stands under sudokUI's own rating's name (scaleImage.ts), the level in English and the score, hodoku-rating-hard-773.png */
export const gaugeFileName = (level: Level, score: number) => `hodoku-rating-${level.toLowerCase()}-${Math.round(score)}.png`;
