// "Aim for a rating", the third part of the New game menu
// (docs/new-game.md; the owner, December 2026: "a desired rating function
// that lets you set a difficulty wish and rating", "an interactive way on
// the speedometer ... a drag and drop function", "make sure impossible
// combos are not allowed"). A level comes from the hardest technique a
// puzzle needs and the rating from all the work in it, so the two are two
// controls:
//
// - the level: a row of chips, Any first, a radio group;
// - the rating: a half-circle dial on one neutral scale (aim.ts) with a
//   needle to drag, a slider under it for the keyboard and for screen
//   readers, and a number field with − and +. With a level chosen the dial
//   lights the stretch of ratings that level allows (ratingSpread.ts,
//   stretchOf), and the needle, the field and the keys stay inside it;
// - the ⓘ in the heading opens, in place, a chart of where each level's
//   ratings lie, drawn from the measured spread;
// - Find a puzzle searches for one of that level rated within ten of the
//   aim (src/state/aimSearch.ts).
import React, { useRef, useState } from 'react';
import { Level, LEVELS } from '../engine/ratings';
import { Aim, AIM_STEP, AIM_TOP } from '../engine/aim';
import type { PoolEntry } from '../engine/worker';
import { useT, Translator } from '../content/i18n';
import { softHyphens } from '../content/softHyphens';
import { AIM_DIAL, AIM_TICKS, aimAngle, aimAtAngle, aimPoint, aimRange, angleOfPoint, clampAim, gripPath, figure, spoken } from './aim';
import { AimChart } from './AimChart';
import { AimFind } from './AimFind';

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
  const { cx, cy, r, band, needle, knob, hub, labels } = AIM_DIAL;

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
          const [x1, y1] = aimPoint(deg, r + band / 2 + 2);
          const [x2, y2] = aimPoint(deg, r + band / 2 + (named ? 8 : 5));
          // the figures stand outside the track; the last, the scale's end, under it
          const [tx, ty] = at >= AIM_TOP ? [cx + r, cy + 17] : aimPoint(deg, labels);
          return (
            <g key={at}>
              {at < AIM_TOP && <line className="aim-tick" x1={x1} y1={y1} x2={x2} y2={y2} />}
              {named && (
                <text className={`aim-figure${at === 1000 || at >= AIM_TOP ? '' : ' minor'}`} x={tx} y={ty}>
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

  const title = t('Aim for a rating');
  const shown = softHyphens(title);
  const chartTitle = t('Where each level’s ratings lie');
  const from = lo;
  const to = figure(hi);
  const line =
    brought !== null
      ? level
        ? t('{typed} is outside {level}: its puzzles are rated from {from} to {to}', { typed: brought, level: t.level(level), from, to })
        : t('{typed} is off the scale: it runs from {from} to {to}', { typed: brought, from, to })
      : level
        ? t('{level} puzzles are rated from {from} to {to}', { level: t.level(level), from, to })
        : t('Any level: ratings from {from} to {to}', { from, to });

  return (
    // the part is named by its heading, as the others are; where the heading's long word carries soft hyphens for a narrow screen (Norwegian), by its plain words
    <section className="new-section" {...(shown === title ? { 'aria-labelledby': `${id}aim` } : { 'aria-label': title })}>
      <div className="new-heading-row aim-head">
        <h4 className="new-heading" id={`${id}aim`}>
          {shown}
        </h4>
        <button className="aim-info" aria-label={chartTitle} aria-expanded={chart} aria-controls={`${id}chart`} onClick={() => setChart(!chart)}>
          <span aria-hidden="true">ⓘ</span>
        </button>
      </div>
      {chart && <AimChart id={`${id}chart`} title={chartTitle} level={level} rating={rating} />}
      <div className="aim-levels" role="radiogroup" aria-label={t('Level')}>
        {([null, ...LEVELS] as (Level | null)[]).map((l) => (
          <label key={l ?? 'any'} className="aim-chip" data-level={l ?? undefined}>
            <input type="radio" name={`${id}level`} checked={level === l} onChange={() => setLevel(l)} />
            <span className="aim-chip-face">
              {l && <i className="level-dot" aria-hidden="true" />}
              {l ? t.level(l) : t('Any||any level: the first of the chips to choose a level by')}
            </span>
          </label>
        ))}
      </div>
      <div className="aim-set">
        <AimDial level={level} rating={rating} onChange={setRating} label={t('Rating to aim for')} valueText={aimWords(t, level, rating)} />
        <div className="aim-side">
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
                aria-label={t('Rating||the number field of an aim')}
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
    </section>
  );
}
