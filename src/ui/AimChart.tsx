// The chart behind the ⓘ of New game's "Aim for a rating"
// (AimForRating.tsx, docs/new-game.md; the owner, December 2026: "Maybe
// have an (i) button [on] the aim where you can see the normal curve over
// which the difficulty label matches with rating ... so it could be
// possible to visualize how many hard puzzles [there are] from and to in
// difficulty"): where each level's ratings lie, drawn from the measured
// spread (src/content/ratingSpread.json) on the dial's own scale (aim.ts).
import React from 'react';
import { Level, LEVELS } from '../engine/ratings';
import { AIM_TOP, AIM_WITHIN, AIM_WITHIN_PER_CENT } from '../engine/aim';
import { SPREAD, stretchOf } from '../content/ratingSpread';
import { useT } from '../content/i18n';
import { softHyphens } from '../content/softHyphens';
import { AIM_LOW, AIM_TICKS, CURVE_SLICES, aimPlace, spreadCurve, figure, spoken } from './aim';

/** a level's curve as an SVG path over its row: the measured spread on the dial's scale, the row's full height at the level's peak */
function curvePath(level: Level): { area: string; line: string } {
  const heights = spreadCurve(level);
  const first = heights.findIndex((h) => h > 0.004);
  let last = heights.length - 1;
  while (last > first && heights[last] <= 0.004) last--;
  const y = (h: number) => (100 - 96 * h).toFixed(1);
  const pts: string[] = [];
  // from the baseline a slice before the first puzzle, through each slice's middle
  if (first > 0) pts.push(`${first - 0.5} 100`);
  else pts.push(`0 ${y(heights[0])}`);
  for (let i = first; i <= last; i++) pts.push(`${i + 0.5} ${y(heights[i])}`);
  // a level whose ratings run past the scale's end leaves at the right edge as high as it stands there
  const open = last === heights.length - 1;
  pts.push(open ? `${CURVE_SLICES} ${y(heights[last])}` : `${last + 1.5} 100`);
  const line = `M ${pts.join(' L ')}`;
  const x0 = first > 0 ? first - 0.5 : 0;
  const x1 = open ? CURVE_SLICES : last + 1.5;
  return { area: `${line} L ${x1} 100 L ${x0} 100 Z`, line };
}

const CURVES = Object.fromEntries(LEVELS.map((l) => [l, curvePath(l)])) as Record<Level, { area: string; line: string }>;

const pct = (place: number) => `${(100 * place).toFixed(2)}%`;

/**
 * The chart behind the ⓘ: where each level's ratings lie. A row a level,
 * all on the dial's scale: the measured spread as a filled curve in the
 * level's colour under the level's name (never colour alone), its median
 * as a tick with the figure beside the name, the stretch that may be
 * aimed at as a bar under the curve, and the rating now aimed at as one
 * line through every row. The drawing is hidden from a screen reader,
 * which is given the same figures as a sentence a level. It stands under
 * the part's controls, which may be out of sight above it by then: it has
 * a button of its own to close it by (`onClose`).
 */
export const AimChart = React.forwardRef<HTMLElement, { id: string; title: string; level: Level | null; rating: number; onClose: () => void }>(function AimChart(
  { id, title, level, rating, onClose },
  ref
) {
  const t = useT();
  return (
    <figure ref={ref} className="aim-chart" id={id} aria-label={title}>
      <div className="aim-chart-head">
        <figcaption className="aim-chart-title">{softHyphens(title)}</figcaption>
        <button className="aim-chart-close" aria-label={t('Close the chart')} onClick={onClose}>
          <span aria-hidden="true">✕</span>
        </button>
      </div>
      <ul className="sr-only">
        {LEVELS.map((l) => {
          const p = SPREAD.levels[l].percentiles;
          const [lo, hi] = stretchOf(l);
          return (
            <li key={l}>
              {t('{level}: most puzzles are rated {low} to {high}, half of them under {median}. The aim can be set from {from} to {to}', {
                level: t.level(l),
                low: p['10'],
                high: p['90'],
                median: p['50'],
                from: lo,
                to: spoken(t, hi)
              })}
            </li>
          );
        })}
      </ul>
      <div className="spread" aria-hidden="true">
        <div className="spread-rows">
          {LEVELS.map((l) => {
            const [lo, hi] = stretchOf(l);
            const median = SPREAD.levels[l].percentiles['50'];
            return (
              <div key={l} className={`spread-row${level === l ? ' chosen' : ''}`} data-level={l}>
                <div className="spread-head">
                  <span className="spread-name">
                    <i className="level-dot" />
                    {t.level(l)}
                  </span>
                  <span className="spread-nums">
                    {t('median {n}', { n: median })} · {t('{from} to {to}||a stretch of ratings', { from: lo, to: figure(hi) })}
                  </span>
                </div>
                <div className="spread-plot">
                  <svg className="spread-curve" viewBox={`0 0 ${CURVE_SLICES} 100`} preserveAspectRatio="none" focusable="false">
                    <path className="spread-area" d={CURVES[l].area} />
                    <path className="spread-line" d={CURVES[l].line} />
                  </svg>
                  <i className="spread-median" style={{ left: pct(aimPlace(median)) }} />
                  <i className="spread-stretch" style={{ left: pct(aimPlace(lo)), width: pct(aimPlace(hi) - aimPlace(lo)) }} />
                </div>
              </div>
            );
          })}
          <i className="spread-aim" style={{ left: pct(aimPlace(rating)) }}>
            <b className={aimPlace(rating) > 0.5 ? 'left' : undefined}>{figure(rating)}</b>
          </i>
        </div>
        <div className="spread-axis">
          {AIM_TICKS.filter((tick) => tick.label).map(({ rating: at }) => (
            <span key={at} className={at >= AIM_TOP ? 'end' : at <= AIM_LOW ? 'start' : at === 500 || at === 1000 ? 'minor' : 'minor close'} style={{ left: pct(aimPlace(at)) }}>
              {figure(at)}
            </span>
          ))}
        </div>
        <p className="spread-key">
          <span>
            <i className="key-median" />
            {t('median||the chart’s key: the tick at a level’s middle rating')}
          </span>
          <span>
            <i className="key-stretch" />
            {t('what the dial lights||the chart’s key: the bar under a level’s curve')}
          </span>
          <span>
            <i className="key-aim" />
            {t('your aim||the chart’s key: the line through every level')}
          </span>
        </p>
      </div>
      <p className="new-note">
        {softHyphens(
          t('A level is set by the hardest technique a puzzle needs, the rating by all the work in it, so the levels overlap: {hard} puzzles may be rated lower than {medium} ones', {
            hard: t.level('Hard'),
            medium: t.level('Medium')
          })
        )}
      </p>
      <p className="new-note">
        {softHyphens(t('With a level chosen, the dial lights where that level’s puzzles are rated, short of the rare ends a search seldom reaches: the aim stays inside it'))}
      </p>
      <p className="new-note">
        {softHyphens(
          t('"{find}" takes a puzzle rated within {within} of the aim; above {from}, within {percent}% of it', {
            find: t('Find a puzzle'),
            within: AIM_WITHIN,
            percent: AIM_WITHIN_PER_CENT,
            from: (100 * AIM_WITHIN) / AIM_WITHIN_PER_CENT
          })
        )}
      </p>
      <p className="new-note">{softHyphens(t('Measured on {n} puzzles from sudokUI’s own generator', { n: SPREAD.sample.toLocaleString(t.locale) }))}</p>
    </figure>
  );
});
