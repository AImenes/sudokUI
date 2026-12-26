// The two ratings that are a number without a level, sudokUI's own and the
// SE rating, drawn as a rule with a pointer: on the rating page
// (src/ratePage/ratePage.ts) and as a picture to save, in the manner of
// HoDoKu's gauge beside them (gaugeImage.ts: the same width, outline, line
// and site name). Neither has a gauge, and neither has HoDoKu's five
// colours: those are the levels', and the levels are HoDoKu's.
// Pure string building, nothing fetched.
import { SHOWN_UP_TO, VERSION } from '../sudokuiRating/parameters';
import { f, GAUGE_WIDTH, INK, INK_OPACITY, LIGHT, OUTLINE, PAD, pictureSvg } from './gaugeImage';

interface Scale {
  from: number;
  to: number;
  /** a long mark with its number at each of these, and a short one between */
  step: number;
  between: number;
  colour: string;
}

export const SCALES = {
  /** up to where the rating is told as "3000+" */
  sudokui: { from: 0, to: SHOWN_UP_TO, step: 500, between: 100, colour: '#479174' },
  /** the easiest step it knows is 1, the hardest about 12 (docs/se-rating.md) */
  se: { from: 1, to: 12, step: 1, between: 0.5, colour: '#6d87b5' }
} as const satisfies Record<string, Scale>;

const LEFT = PAD + OUTLINE + 30;
const LENGTH = GAUGE_WIDTH - 2 * LEFT;
/** the bar's top edge and its height; its marks and numbers stand under it */
const BAR = 46;
const HIGH = 34;
const LABEL = 26;
const FOOT = BAR + HIGH + 30 + LABEL;

const along = ({ from, to }: Scale, n: number) => LEFT + (LENGTH * (Math.min(Math.max(n, from), to) - from)) / (to - from);

function shapes(scale: Scale, value: number, picture: boolean): string {
  const ink = picture ? LIGHT : 'currentColor';
  const x = along(scale, value);
  const marks = (step: number, long: number) => {
    let path = '';
    for (let i = 0; i <= Math.round((scale.to - scale.from) / step); i++) path += `M${f(along(scale, scale.from + i * step))} ${BAR + HIGH + 7}v${long}`;
    return path;
  };
  const lines: [string, number, number][] = [
    [marks(scale.step, 14), 4, 0.7],
    [marks(scale.between, 7), 3, 0.52]
  ];
  // the pointer: a drop over the bar, its tip on the number
  const tip = `M${f(x)} ${BAR + 8} l-17 -34 h34 Z`;
  const bar = `x="${LEFT}" y="${BAR}" width="${LENGTH}" height="${HIGH}" rx="6"`;
  const numbers: string[] = [];
  for (let n = scale.from; n <= scale.to; n += scale.step) numbers.push(`<text x="${f(along(scale, n))}" y="${FOOT - 4}">${n}</text>`);
  // only every other number where they stand close
  const shown = numbers.filter((_, i) => numbers.length < 8 || i % 2 === 1).join('');
  const dark = picture
    ? `<g opacity="${INK_OPACITY}" fill="${INK}" stroke="${INK}" stroke-width="${2 * OUTLINE}" stroke-linejoin="round" stroke-linecap="round">
<rect ${bar}/><path d="${tip}"/>${lines.map(([path, width]) => `<path fill="none" stroke-width="${width + OUTLINE}" d="${path}"/>`).join('')}
<g font-size="${LABEL}" stroke-width="5">${shown}</g></g>`
    : '';
  return `${dark}
<rect class="scale-rest" ${bar} fill="${picture ? LIGHT : 'currentColor'}" opacity="${picture ? 0.38 : 0.16}"/>
<path class="scale-done" d="M${LEFT + 6} ${BAR}H${f(Math.max(x, LEFT + 6))}v${HIGH}H${LEFT + 6}a6 6 0 0 1 -6 -6v-${HIGH - 12}a6 6 0 0 1 6 -6Z" fill="${scale.colour}"/>
${lines.map(([path, width, opacity]) => `<path fill="none" stroke="${ink}" stroke-linecap="round" stroke-width="${width}" opacity="${picture ? Math.min(1, opacity + 0.28) : opacity}" d="${path}"/>`).join('')}
<path class="scale-tip" d="${tip}" fill="${ink}"/>
<g font-size="${LABEL}" fill="${ink}"${picture ? '' : ' opacity="0.8"'}>${shown}</g>`;
}

/** the rule on the page, in the page's own colours */
export const scaleSvg = (scale: Scale, value: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GAUGE_WIDTH} ${FOOT + 4}" aria-hidden="true" focusable="false">${shapes(scale, value, false)}</svg>`;

/** the picture to save: the rule, the rating's line ("sudokUI 1730") and the site's name when asked for */
export const scalePicture = (scale: Scale, value: number, line: string, site: boolean): string =>
  pictureSvg({ line, site }, `<g font-family="system-ui">${shapes(scale, value, true)}</g>`, FOOT);

/** the files' names: the rating, and which version of the engine it is from, so that a picture can be told from a later one's */
export const ownFileName = (value: number): string => `sudokui-rating-${value >= SHOWN_UP_TO ? `${SHOWN_UP_TO}-plus` : value}-v${VERSION}.png`;
export const seFileName = ({ rating, atLeast }: { rating: number; atLeast: boolean }): string => `se-rating-${atLeast ? 'at-least-' : ''}${rating.toFixed(1)}.png`;
