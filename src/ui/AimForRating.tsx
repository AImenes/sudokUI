// "Aim for a rating", the third part of the New game menu
// (docs/new-game.md; the owner, December 2026: "a desired rating function
// that lets you set a difficulty wish and rating", "an interactive way on
// the speedometer ... a drag and drop function", "make sure impossible
// combos are not allowed"). A level comes from the hardest technique a
// puzzle needs and the rating from all the work in it, so the two are two
// controls:
//
// - the level: chips, Any first, a radio group, on a grid of equal columns
//   that reach both edges of the part (useChipColumns);
// - the rating: a half-circle dial on one neutral scale (aim.ts) with a
//   needle to drag, a slider under it for the keyboard and for screen
//   readers, and a number field with − and +. With a level chosen the dial
//   lights the stretch of ratings that level allows (ratingSpread.ts,
//   stretchOf), and the needle, the field and the keys stay inside it;
// - the ⓘ in the heading opens, in place and under the controls (nothing
//   above it moves), a chart of where each level's ratings lie, drawn from
//   the measured spread;
// - Find a puzzle searches for one of that level rated within ten of the
//   aim, or within 2% of it above 500 (src/state/aimSearch.ts).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Level, LEVELS } from '../engine/ratings';
import { Aim, AIM_STEP, AIM_TOP } from '../engine/aim';
import type { PoolEntry } from '../engine/worker';
import { useT, Translator } from '../content/i18n';
import { softHyphens } from '../content/softHyphens';
import { headingWords, nameIfHeadingBroken } from './headingWords';
import { AIM_DIAL, AIM_LOW, AIM_TICKS, aimAngle, aimAtAngle, aimPoint, aimRange, angleOfPoint, clampAim, figurePlace, gripPath, figure, spoken } from './aim';
import { AimChart } from './AimChart';
import { AimFind } from './AimFind';
import { useShowsOwnRating } from '../state/playerRating';

/** the aim as the menu was last left, for as long as the page lives: the menu opens on it again */
let lastAim: Aim = { level: null, rating: 500 };

/** an aim read out: "Hard, 700", "Any level, 700" */
const aimWords = (t: Translator, level: Level | null, rating: number) =>
  level
    ? t('{level}, {rating}||an aim read out: a level and a rating', { level: t.level(level), rating: spoken(t, rating) })
    : t('Any level, {rating}', { rating: spoken(t, rating) });

const arcPath = (from: number, to: number) => {
  const [x1, y1] = aimPoint(from);
  const [x2, y2] = aimPoint(to);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${AIM_DIAL.r} ${AIM_DIAL.r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

const GRIP = gripPath();

/**
 * The dial. The track is the whole scale; the stretch the level allows is
 * lit over it, in the level's colour (the whole scale, in a neutral ink,
 * with no level chosen); the needle and its knob stand at the aim.
 *
 * A pointer takes hold on the ring around the track (`.aim-grip`, cut to
 * the ring by a clip path): it alone has touch-action none, so a drag
 * there moves the needle and never scrolls the dialog, a touch anywhere
 * else on the dial scrolls as on any other part of the menu, and a tap
 * on the track moves the needle there. The slider is a range input laid
 * over the dial, unseen and out of the pointer's way: the keyboard's and
 * a screen reader's, which also moves a native range by its own gestures.
 */
function AimDial({ level, rating, onChange, label, valueText }: { level: Level | null; rating: number; onChange: (rating: number) => void; label: string; valueText: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [lo, hi] = aimRange(level);
  const { cx, cy, r, band, needle, knob, hub, tick } = AIM_DIAL;

  const point = (e: React.PointerEvent) => {
    const box = svg.current?.getBoundingClientRect();
    if (box) onChange(aimAtAngle(angleOfPoint(e.clientX, e.clientY, box), level));
  };
  const step = (by: number) => onChange(clampAim(rating + by, level));
  const onKey = (e: React.KeyboardEvent) => {
    const to: Record<string, () => void> = {
      ArrowRight: () => step(AIM_STEP),
      ArrowUp: () => step(AIM_STEP),
      ArrowLeft: () => step(-AIM_STEP),
      ArrowDown: () => step(-AIM_STEP),
      PageUp: () => step(10 * AIM_STEP),
      PageDown: () => step(-10 * AIM_STEP),
      Home: () => onChange(lo),
      End: () => onChange(hi)
    };
    const act = to[e.key];
    if (!act || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    act();
  };

  return (
    <div className={`aim-dial${dragging ? ' dragging' : ''}`} data-level={level ?? undefined}>
      <input
        ref={range}
        className="aim-range"
        type="range"
        min={lo}
        max={hi}
        step={AIM_STEP}
        value={rating}
        aria-label={label}
        aria-valuetext={valueText}
        onChange={(e) => onChange(clampAim(Number(e.target.value), level))}
        onKeyDown={onKey}
      />
      <svg ref={svg} className="aim-svg" viewBox={`0 0 ${AIM_DIAL.width} ${AIM_DIAL.height}`} aria-hidden="true" focusable="false">
        <path className="aim-track" d={arcPath(0, 180)} strokeWidth={band} />
        <path className="aim-lit" d={arcPath(aimAngle(lo), aimAngle(hi))} strokeWidth={band} />
        {AIM_TICKS.map(({ rating: at, label: named }) => {
          const deg = aimAngle(at);
          // the track's two ends are their own marks
          const end = at <= AIM_LOW || at >= AIM_TOP;
          const [x1, y1] = aimPoint(deg, r + band / 2 + tick.gap);
          const [x2, y2] = aimPoint(deg, r + band / 2 + tick.gap + (named ? tick.long : tick.short));
          const at0 = named ? figurePlace(at) : null;
          return (
            <g key={at}>
              {!end && <line className="aim-tick" x1={x1} y1={y1} x2={x2} y2={y2} />}
              {at0 && (
                <text className={`aim-figure${at0.hang ? ' end' : at === 1000 ? '' : ' minor'}`} x={at0.x.toFixed(2)} y={at0.y.toFixed(2)} textAnchor={at0.anchor}>
                  {figure(at)}
                </text>
              )}
            </g>
          );
        })}
        <g className="aim-hand" style={{ transform: `rotate(${aimAngle(rating)}deg)` }}>
          <line className="aim-needle" x1={cx} y1={cy} x2={cx - needle} y2={cy} />
          <circle className="aim-knob" cx={cx - r} cy={cy} r={knob} />
        </g>
        <circle className="aim-hub" cx={cx} cy={cy} r={hub} />
      </svg>
      <div
        className="aim-grip"
        style={{ clipPath: GRIP, WebkitClipPath: GRIP }}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          setDragging(true);
          point(e);
          // the keys carry on from where the pointer left the needle
          range.current?.focus({ preventScroll: true });
        }}
        onPointerMove={(e) => dragging && point(e)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onLostPointerCapture={() => setDragging(false)}
      />
    </div>
  );
}

/**
 * How the six chips stand: in one row where they fit side by side as wide
 * as their words (a desk), else in three equal columns where the longest
 * name fits one, else in two, else one under the other (a phone zoomed
 * far in). Measured, since a name is as wide as the language and the
 * phone's own typeface make it, before the first paint and whenever the
 * part's width or a name's changes; whichever it is, every row reaches
 * both edges of the part.
 */
function useChipColumns(box: React.RefObject<HTMLDivElement>, locale: string): 1 | 2 | 3 | 6 {
  const [columns, setColumns] = useState<1 | 2 | 3 | 6>(3);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const px = (v: string) => parseFloat(v) || 0;
    const measure = () => {
      const faces = Array.from(el.querySelectorAll<HTMLElement>('.aim-chip-face'));
      if (!faces.length) return;
      const widths = faces.map((face) => {
        const css = getComputedStyle(face);
        const dot = face.querySelector<HTMLElement>('.level-dot');
        const name = face.querySelector<HTMLElement>('.aim-chip-name');
        // (the name as wide as its word, also where its chip is too narrow for it just now)
        const word = name ? Math.max(name.getBoundingClientRect().width, name.scrollWidth) : 0;
        return px(css.paddingLeft) + px(css.paddingRight) + px(css.borderLeftWidth) + px(css.borderRightWidth) + px(css.columnGap) + (dot?.offsetWidth ?? 0) + word;
      });
      const gap = px(getComputedStyle(el).columnGap);
      const room = el.clientWidth;
      const widest = Math.max(...widths);
      const fits = (n: number) => n * widest + (n - 1) * gap <= room;
      const sideBySide = widths.reduce((a, b) => a + b, 0) + (widths.length - 1) * gap <= room;
      setColumns(sideBySide ? 6 : fits(3) ? 3 : fits(2) ? 2 : 1);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    el.querySelectorAll('.aim-chip-name').forEach((name) => watch.observe(name));
    return () => watch.disconnect();
  }, [box, locale]);
  return columns;
}

/** at once where the player asked for reduced motion */
const glide = (): ScrollBehavior => (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

export function AimSection({ onPlay }: { onPlay: (entry: PoolEntry) => void }) {
  const t = useT();
  const id = React.useId();
  const [aim, setAimState] = useState<Aim>(() => ({ level: lastAim.level, rating: clampAim(lastAim.rating, lastAim.level) }));
  /** the number field's text while it is being typed in */
  const [draft, setDraft] = useState<string | null>(null);
  /** a typed number that was brought to the nearest end of what the level allows */
  const [brought, setBrought] = useState<number | null>(null);
  const [chart, setChart] = useState(false);
  const { level, rating } = aim;
  const [lo, hi] = aimRange(level);
  const chips = useRef<HTMLDivElement>(null);
  const columns = useChipColumns(chips, t.locale);
  // the chart opens under the controls, where it may be out of sight: it is
  // brought into view, only as far as that takes; closed by its own button,
  // the view and the focus go back to the ⓘ that opened it
  const info = useRef<HTMLButtonElement>(null);
  const figureBox = useRef<HTMLElement>(null);
  const back = useRef(false);
  useEffect(() => {
    if (chart) figureBox.current?.scrollIntoView?.({ block: 'nearest', behavior: glide() });
    else if (back.current) {
      info.current?.focus({ preventScroll: true });
      info.current?.scrollIntoView?.({ block: 'nearest', behavior: glide() });
    }
    back.current = false;
  }, [chart]);
  const closeChart = () => {
    back.current = true;
    setChart(false);
  };

  const setAim = (next: Aim, typed: number | null = null) => {
    lastAim = next;
    setAimState(next);
    setDraft(null);
    setBrought(typed);
  };
  const setRating = (to: number) => setAim({ level, rating: clampAim(to, level) });
  /** the level changes: the rating stays where the new level allows it, and goes to the nearest allowed rating where it does not */
  const setLevel = (to: Level | null) => setAim({ level: to, rating: clampAim(rating, to) });
  /** what was typed, taken: brought inside what the level allows, and the line says so */
  const commit = () => {
    if (draft === null) return;
    const typed = parseInt(draft, 10);
    // nothing typed, or the rating as it stood: nothing changes, and a search under way goes on
    if (Number.isNaN(typed) || typed === rating) return setDraft(null);
    const to = clampAim(typed, level);
    setAim({ level, rating: to }, typed < lo || (typed > hi && hi < AIM_TOP) ? typed : null);
  };

  // the aim is on HoDoKu's scale; with sudokUI's own number in the top bar the part says so
  const named = useShowsOwnRating();
  const title = named ? t('Aim for a HoDoKu rating') : t('Aim for a rating');
  const plain = nameIfHeadingBroken(title);
  const chartTitle = t('Where each level’s ratings lie');
  const from = lo;
  const to = figure(hi);
  const line =
    brought !== null
      ? level
        ? t('{typed} is outside {level}: an aim there runs from {from} to {to}', { typed: brought, level: t.level(level), from, to })
        : t('{typed} is off the scale: it runs from {from} to {to}', { typed: brought, from, to })
      : level
        ? t('{level}: an aim from {from} to {to}', { level: t.level(level), from, to })
        : t('Any level: an aim from {from} to {to}', { from, to });

  return (
    // the part is named by its heading, as the others are; where the heading's long word carries soft hyphens for a narrow screen ("vanskelighetsgrad", "dificultad"), by its plain words
    <section className="new-section" {...(plain ? { 'aria-label': plain } : { 'aria-labelledby': `${id}aim` })}>
      <div className="new-heading-row aim-head">
        <h4 className="new-heading" id={`${id}aim`}>
          {headingWords(title)}
        </h4>
        <button ref={info} className="aim-info" aria-label={chartTitle} aria-expanded={chart} aria-controls={`${id}chart`} onClick={() => setChart(!chart)}>
          <span aria-hidden="true">ⓘ</span>
        </button>
      </div>
      <div ref={chips} className="aim-levels" data-columns={columns} role="radiogroup" aria-label={t('Level')}>
        {([null, ...LEVELS] as (Level | null)[]).map((l) => (
          <label key={l ?? 'any'} className="aim-chip" data-level={l ?? undefined}>
            <input type="radio" name={`${id}level`} checked={level === l} onChange={() => setLevel(l)} />
            {/* a dot and a name, standing alike in every chip: the dot in the ink the dial lights the chip's stretch with, Any's the neutral one of the whole scale */}
            <span className="aim-chip-face">
              <i className="level-dot" aria-hidden="true" />
              <span className="aim-chip-name">{l ? t.level(l) : t('Any||any level: the first of the chips to choose a level by')}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="aim-set">
        <AimDial level={level} rating={rating} onChange={setRating} label={t('Rating to aim for')} valueText={aimWords(t, level, rating)} />
        <div className="aim-side">
          <span id={`${id}aim-scale`} className="new-note aim-scale">{softHyphens(t('HoDoKu rating'))}</span>
          <div className="aim-stepper">
            <button className="aim-step" aria-label={t('{n} lower', { n: AIM_STEP })} aria-disabled={rating <= lo || undefined} onClick={() => rating > lo && setRating(rating - AIM_STEP)}>
              <span aria-hidden="true">−</span>
            </button>
            {/* the number is the field's own text, always: the scale's end wears its + beside it, so focusing the field changes nothing in it and what is typed replaces what was selected */}
            <span className="aim-number">
              <input
                className="aim-field"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="done"
                maxLength={5}
                aria-label={named ? t('HoDoKu rating') : t('Rating||the number field of an aim')}
                aria-describedby={named ? undefined : `${id}aim-scale`}
                value={draft ?? String(rating)}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
                onBlur={commit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commit();
                  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    setRating(rating + (e.key === 'ArrowUp' ? AIM_STEP : -AIM_STEP));
                  }
                }}
              />
              {draft === null && rating >= AIM_TOP && (
                <span className="aim-plus" aria-hidden="true">
                  +
                </span>
              )}
            </span>
            <button className="aim-step" aria-label={t('{n} higher', { n: AIM_STEP })} aria-disabled={rating >= hi || undefined} onClick={() => rating < hi && setRating(rating + AIM_STEP)}>
              <span aria-hidden="true">+</span>
            </button>
          </div>
          <p className={`new-note aim-line${brought !== null ? ' brought' : ''}`} role="status">
            {softHyphens(line)}
          </p>
          <AimFind aim={aim} onPlay={onPlay} />
        </div>
      </div>
      {chart && <AimChart ref={figureBox} id={`${id}chart`} title={chartTitle} level={level} rating={rating} onClose={closeChart} />}
    </section>
  );
}
