// "Aim for a rating" in New game. The dial, number and search all use
// the selected puzzle rating. On sudokUI's scale the rating stands alone.
// On HoDoKu's scale it may be paired with a level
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
import type { Aim } from '../engine/aim';
import type { PoolEntry } from '../engine/worker';
import { useT, Translator } from '../content/i18n';
import { softHyphens } from '../content/softHyphens';
import { headingWords, nameIfHeadingBroken } from './headingWords';
import { AIM_DIAL, aimPoint, angleOfPoint, clampAim, effortScale, effortWindow, figurePlace, gripPath, hodokuScale, spoken } from './aim';
import { AimChart } from './AimChart';
import { AimFind, type BeginSearch } from './AimFind';
import { EffortFind } from './AimEffort';
import { useShowsOwnRating } from '../state/playerRating';

/** the aim as the menu was last left, for as long as the page lives: the menu opens on it again */
let lastAim: Aim = { level: null, rating: 500 };
let lastEffort = 1500;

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
 * The track is the whole scale. On sudokUI the lit arc runs up to the
 * needle. On HoDoKu it shows the whole range allowed by the chosen level.
 *
 * A pointer takes hold on the ring around the track (`.aim-grip`, cut to
 * the ring by a clip path): it alone has touch-action none, so a drag
 * there moves the needle and never scrolls the dialog, a touch anywhere
 * else on the dial scrolls as on any other part of the menu, and a tap
 * on the track moves the needle there. The slider is a range input laid
 * over the dial, unseen and out of the pointer's way: the keyboard's and
 * a screen reader's, which also moves a native range by its own gestures.
 */
function AimDial({ scale, level, rating, onChange, label, valueText }: {
  scale: typeof effortScale;
  level: Level | null;
  rating: number;
  onChange: (rating: number) => void;
  label: string;
  valueText: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { lo, hi, angle, clamp, ticks, figure } = scale;
  const own = scale === effortScale;
  const { cx, cy, r, band, needle, knob, hub, tick } = AIM_DIAL;

  const point = (e: React.PointerEvent) => {
    const box = svg.current?.getBoundingClientRect();
    if (box) onChange(scale.at(angleOfPoint(e.clientX, e.clientY, box)));
  };
  const step = (by: number) => onChange(clamp(rating + by));
  const onKey = (e: React.KeyboardEvent) => {
    const to: Record<string, () => void> = {
      ArrowRight: () => step(scale.step),
      ArrowUp: () => step(scale.step),
      ArrowLeft: () => step(-scale.step),
      ArrowDown: () => step(-scale.step),
      PageUp: () => step(10 * scale.step),
      PageDown: () => step(-10 * scale.step),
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
        step={scale.step}
        value={rating}
        aria-label={label}
        aria-valuetext={valueText}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        onKeyDown={onKey}
      />
      <svg ref={svg} className="aim-svg" viewBox={`0 0 ${AIM_DIAL.width} ${AIM_DIAL.height}`} aria-hidden="true" focusable="false">
        <path className="aim-track" d={arcPath(0, 180)} strokeWidth={band} />
        <path className="aim-lit" d={arcPath(angle(lo), angle(own ? rating : hi))} strokeWidth={band} />
        {ticks.map(({ rating: at, label: named }) => {
          const deg = angle(at);
          // the track's two ends are their own marks
          const end = deg <= 0 || deg >= 180;
          const central = own ? at === 1500 || at === 2000 : at === 1000;
          const [x1, y1] = aimPoint(deg, r + band / 2 + tick.gap);
          const [x2, y2] = aimPoint(deg, r + band / 2 + tick.gap + (named ? tick.long : tick.short));
          const at0 = named ? figurePlace(at, angle) : null;
          return (
            <g key={at}>
              {!end && <line className="aim-tick" x1={x1} y1={y1} x2={x2} y2={y2} />}
              {at0 && (
                <text className={`aim-figure${at0.hang ? ' end' : central ? '' : ' minor'}`} x={at0.x.toFixed(2)} y={at0.y.toFixed(2)} textAnchor={at0.anchor}>
                  {figure(at)}
                </text>
              )}
            </g>
          );
        })}
        <g className="aim-hand" style={{ transform: `rotate(${angle(rating)}deg)` }}>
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

type AimProps = { onPlay: (entry: PoolEntry) => void; begin?: BeginSearch };

export function AimSection(props: AimProps) {
  const own = useShowsOwnRating();
  return <AimControls key={own ? 'sudokui' : 'hodoku'} own={own} {...props} />;
}

function AimControls({ own, onPlay, begin }: AimProps & { own: boolean }) {
  const t = useT();
  const id = React.useId();
  const [aim, setAimState] = useState<Aim>(() => own ? { level: null, rating: lastEffort } : lastAim);
  /** the number field's text while it is being typed in */
  const [draft, setDraft] = useState<string | null>(null);
  /** a typed number that was brought to the nearest end of what the level allows */
  const [brought, setBrought] = useState<number | null>(null);
  const [chart, setChart] = useState(false);
  const { level, rating } = aim;
  const scale = own ? effortScale : hodokuScale(level);
  const { lo, hi, top } = scale;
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
    if (next.rating !== rating || next.level !== level) begin?.();
    if (own) lastEffort = next.rating;
    else lastAim = next;
    setAimState(next);
    setDraft(null);
    setBrought(typed);
  };
  const setRating = (to: number) => setAim({ level, rating: scale.clamp(to) });
  /** the level changes: the rating stays where the new level allows it, and goes to the nearest allowed rating where it does not */
  const setLevel = (to: Level | null) => setAim({ level: to, rating: clampAim(rating, to) });
  /** what was typed, taken: brought inside what the level allows, and the line says so */
  const commit = () => {
    if (draft === null) return;
    const typed = parseInt(draft, 10);
    // nothing typed, or the rating as it stood: nothing changes, and a search under way goes on.
    // (typed after a number that was off the scale, it is answered with the range again)
    if (typed === rating) setBrought(null);
    if (Number.isNaN(typed) || typed === rating) return setDraft(null);
    const to = scale.clamp(typed);
    setAim({ level, rating: to }, typed < lo || (typed > hi && hi < top) ? typed : null);
  };

  const title = t('Aim for a rating');
  const scaleName = own ? t('sudokUI rating') : t('HoDoKu rating');
  const valueText = own
    ? `sudokUI ${rating >= top ? t('{n} or more', { n: top }) : rating}`
    : aimWords(t, level, rating);
  const plain = nameIfHeadingBroken(title);
  const chartTitle = t('Where each level’s ratings lie');
  const from = lo;
  const to = scale.figure(hi);
  const line =
    brought !== null
      ? level
        ? t('{typed} is outside {level}: an aim there runs from {from} to {to}', { typed: brought, level: t.level(level), from, to })
        : t('{typed} is off the scale: it runs from {from} to {to}', { typed: brought, from, to })
      : own
        ? rating >= top ? t('{n} or more', { n: top }) : t('{from} to {to}||a stretch of ratings', effortWindow(rating))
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
        {!own && (
          <button ref={info} className="aim-info" aria-label={chartTitle} aria-expanded={chart} aria-controls={`${id}chart`} onClick={() => setChart(!chart)}>
            <span aria-hidden="true">ⓘ</span>
          </button>
        )}
      </div>
      {!own && (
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
      )}
      <div className="aim-set" data-scale={own ? 'sudokui' : undefined}>
        <AimDial scale={scale} level={level} rating={rating} onChange={setRating} label={t('Rating to aim for')} valueText={valueText} />
        <div className="aim-side">
          <span id={`${id}aim-scale`} className="new-note aim-scale">{softHyphens(scaleName)}</span>
          <div className="aim-stepper">
            <button className="aim-step" aria-label={t('{n} lower', { n: scale.step })} aria-disabled={rating <= lo || undefined} onClick={() => rating > lo && setRating(rating - scale.step)}>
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
                aria-label={own ? scaleName : t('Rating||the number field of an aim')}
                aria-describedby={own ? undefined : `${id}aim-scale`}
                value={draft ?? String(rating)}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => {
                  // Typing a new target must retire a pending result before blur.
                  begin?.();
                  setDraft(e.target.value.replace(/\D/g, ''));
                }}
                onBlur={commit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commit();
                  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    setRating(rating + (e.key === 'ArrowUp' ? scale.step : -scale.step));
                  }
                }}
              />
              {draft === null && rating >= top && (
                <span className="aim-plus" aria-hidden="true">
                  +
                </span>
              )}
            </span>
            <button className="aim-step" aria-label={t('{n} higher', { n: scale.step })} aria-disabled={rating >= hi || undefined} onClick={() => rating < hi && setRating(rating + scale.step)}>
              <span aria-hidden="true">+</span>
            </button>
          </div>
          <p className={`new-note aim-line${brought !== null ? ' brought' : ''}`} role="status">
            {softHyphens(line)}
          </p>
          {own
            ? <EffortFind target={rating} begin={begin} onPlay={onPlay} />
            : <AimFind aim={aim} begin={begin} onPlay={onPlay} />}
        </div>
      </div>
      {chart && <AimChart ref={figureBox} id={`${id}chart`} title={chartTitle} level={level} rating={rating} onClose={closeChart} />}
    </section>
  );
}
