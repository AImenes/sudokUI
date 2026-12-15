// The drawings behind the New game menu's two large buttons (Dialogs.tsx,
// NewGameDialog; the owner, December 2026: "Daily has a faded calendar
// drawn in its background with today's date on it; Advent has a faded
// Christmas motif across the whole button with today's door on it").
// Each is drawn a few ways, and the day chooses which (artOf): a day
// always looks the same, so nothing changes between two openings and a
// test can name the day it means. Inline SVG in the button's own inks
// (styles.css, .today-art), for the eye only: a screen reader hears the
// button's words.
import React from 'react';
import { dateOfKey } from '../content/dailies';
import { doorOf, seasonYear, doorDate } from '../content/season';

/** the ways the daily's calendar is drawn: a tear-off leaf, a wall calendar on its nail, a pad of leaves */
export const DAILY_ARTS = ['leaf', 'wall', 'pad'] as const;
/** the ways the advent button's motif is drawn: firs in the snow, a string of lights, snowflakes */
export const ADVENT_ARTS = ['firs', 'lights', 'flakes'] as const;

export type DailyArt = (typeof DAILY_ARTS)[number];
export type AdventArt = (typeof ADVENT_ARTS)[number];

/**
 * The drawing of a day, out of a round of them: the whole days since
 * 1 January 1970 count through the round, so each day draws the one after
 * yesterday's and the same day always draws the same. `shift` starts a
 * second round elsewhere, so the two buttons do not turn in step. A key
 * that names no day draws the first.
 */
export function artOf<T>(arts: readonly T[], date: string, shift = 0): T {
  const d = dateOfKey(date);
  const day = d ? Math.round(d.getTime() / 86_400_000) : 0;
  return arts[(((day + shift) % arts.length) + arts.length) % arts.length];
}

/** a month's short name as a calendar's band prints it: DEC, DES, DIC */
const monthBand = (d: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(d).replace(/\./g, '').toUpperCase();

/** a calendar's leaf: its wash and outline, the band with the month, the day in large figures */
function Leaf({ day, month, folded = false }: { day: number; month: string; folded?: boolean }) {
  // a tear-off leaf lifts at its lower right corner
  const outline = folded ? 'M26 19h48a9 9 0 0 1 9 9v44L68 87H26a9 9 0 0 1-9-9V28a9 9 0 0 1 9-9z' : 'M26 19h48a9 9 0 0 1 9 9v50a9 9 0 0 1-9 9H26a9 9 0 0 1-9-9V28a9 9 0 0 1 9-9z';
  return (
    <>
      <path className="art-wash" d={outline} />
      <path d={outline} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      {folded && <path className="art-fold" d="M83 72h-8a7 7 0 0 0-7 7v8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
      <path d="M17 40V28a9 9 0 0 1 9-9h48a9 9 0 0 1 9 9v12z" fill="currentColor" />
      <text className="art-band" x="50" y="34" textAnchor="middle">
        {month}
      </text>
      <text className="art-day" x="50" y="76" textAnchor="middle">
        {day}
      </text>
    </>
  );
}

/**
 * The daily's calendar with the day on it, faded behind the button's
 * words: the leaf the day tears off, a wall calendar with the week's
 * days under the date and today's filled, or a pad with the leaves to
 * come behind it.
 */
export function DailyDrawing({ date, locale }: { date: string; locale: string }) {
  const d = dateOfKey(date);
  if (!d) return null;
  const art = artOf(DAILY_ARTS, date);
  const day = d.getUTCDate();
  const month = monthBand(d, locale);
  // Monday first, as the week's row is read
  const weekday = (d.getUTCDay() + 6) % 7;
  return (
    <svg className="today-art daily-art" data-art={art} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {art === 'leaf' && (
        <g transform="rotate(-8 50 53)">
          <path d="M33 12v11M67 12v11" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
          <Leaf day={day} month={month} folded />
        </g>
      )}
      {art === 'wall' && (
        <>
          <path d="M31 20L50 7l19 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="50" cy="7" r="3" fill="currentColor" />
          <Leaf day={day} month={month} />
          <g fill="currentColor">
            {Array.from({ length: 7 }, (_, i) => (
              <circle key={i} cx={29 + i * 7} cy="82" r={i === weekday ? 2.6 : 1.7} fillOpacity={i === weekday ? 1 : 0.45} />
            ))}
          </g>
        </>
      )}
      {art === 'pad' && (
        <g transform="rotate(6 50 53)">
          <path d="M33 9h46a9 9 0 0 1 9 9v52" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.45" />
          <path d="M29 14h46a9 9 0 0 1 9 9v52" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.7" />
          <Leaf day={day} month={month} />
        </g>
      )}
    </svg>
  );
}

/** a figure for a path, to one decimal */
const n = (v: number) => Math.round(v * 10) / 10;

/** a fir: three tiers, each wider and lower than the one above, and a trunk; its foot at (x, 150), h tall */
const fir = (x: number, h: number) => {
  const half = h * 0.34;
  const top = 150 - h;
  const trunk = h * 0.14;
  const body = h - trunk;
  const tiers = [0, 1, 2].map((i) => {
    const w = half * (0.55 + i * 0.225);
    return `M${x} ${n(top + (body * i) / 4.2)}L${n(x + w)} ${n(top + (body * (i + 2)) / 4)}H${n(x - w)}z`;
  });
  return `${tiers.join('')}M${n(x - half * 0.14)} ${n(150 - trunk)}h${n(half * 0.28)}v${n(trunk)}h${n(-half * 0.28)}z`;
};

/** a snowflake: three strokes through a point, each end forked; r its reach */
function Flake({ x, y, r, turn = 0 }: { x: number; y: number; r: number; turn?: number }) {
  const f = r * 0.34;
  const arm = `M0 ${-r}V${r}M${-f} ${-r + f * 0.2}L0 ${-r + f * 1.2}l${f} ${-f}M${-f} ${r - f * 0.2}L0 ${r - f * 1.2}l${f} ${f}`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} fill="none" stroke="currentColor" strokeWidth={Math.max(1.6, r / 7)} strokeLinecap="round" strokeLinejoin="round">
      <path d={arm} />
      <path d={arm} transform="rotate(60)" />
      <path d={arm} transform="rotate(120)" />
    </g>
  );
}

/** snow in the air: a scatter of dots, the same every time */
const SNOW: [number, number, number][] = [
  [14, 22, 1.8],
  [38, 54, 1.4],
  [61, 16, 2.2],
  [83, 70, 1.5],
  [102, 34, 1.9],
  [124, 12, 1.4],
  [139, 62, 2.1],
  [158, 28, 1.6],
  [176, 78, 1.4],
  [189, 46, 2],
  [211, 18, 1.5],
  [228, 60, 1.9]
];

/** the bulbs of the string of lights: where each hangs on the wire, and which of the three inks it wears */
const BULBS: [number, number][] = [
  [20, 3.3],
  [40, 6],
  [60, 5.3],
  [100, 5.9],
  [120, 7.5],
  [140, 5.9],
  [180, 5.3],
  [200, 6],
  [220, 3.3]
];

/**
 * The advent button's Christmas motif, faded across the whole button:
 * firs in falling snow, a string of lights, or snowflakes. It covers the
 * button at any shape (the drawing is cut at the sides, never squeezed).
 */
export function AdventMotif({ date }: { date: string }) {
  const art = artOf(ADVENT_ARTS, date, 1);
  return (
    <svg
      className="today-art advent-motif"
      data-art={art}
      viewBox="0 0 240 150"
      preserveAspectRatio={art === 'lights' ? 'xMidYMin slice' : art === 'firs' ? 'xMidYMax slice' : 'xMidYMid slice'}
      aria-hidden="true"
      focusable="false"
    >
      {art === 'firs' && (
        <>
          <g className="art-snow">
            {SNOW.map(([x, y, r]) => (
              <circle key={x} cx={x} cy={y} r={r} />
            ))}
          </g>
          <path className="art-pine" d={[fir(14, 30), fir(40, 42), fir(66, 26), fir(93, 38), fir(121, 46), fir(149, 30), fir(175, 40), fir(203, 28), fir(229, 36)].join('')} />
          <path className="art-snow" d="M0 150v-9q40-8 80-3t80-2 80-4v18z" fillOpacity="0.7" />
        </>
      )}
      {art === 'lights' && (
        <>
          {/* close under the button's upper edge, over its words */}
          <path className="art-pine art-line" d="M-4 -3Q40 13 80 1Q120 14 160 1Q200 13 244 -3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          {BULBS.map(([x, y], i) => (
            <g key={x} className={['art-berry', 'art-gold', 'art-pine'][i % 3]}>
              <rect x={x - 1.3} y={y - 0.4} width="2.6" height="2.6" rx="0.9" fillOpacity="0.7" />
              <ellipse cx={x} cy={y + 5.4} rx="2.8" ry="3.7" />
            </g>
          ))}
          <g className="art-snow">
            {SNOW.filter(([, y]) => y > 44).map(([x, y, r]) => (
              <circle key={x} cx={x} cy={y + 50} r={r} />
            ))}
            <circle cx="30" cy="120" r="1.8" />
            <circle cx="112" cy="134" r="1.5" />
            <circle cx="206" cy="112" r="1.9" />
          </g>
        </>
      )}
      {art === 'flakes' && (
        <>
          <g className="art-snow">
            {/* in the lower half and at the sides, where the words are not */}
            <Flake x={70} y={124} r={17} turn={8} />
            <Flake x={128} y={98} r={11} turn={20} />
            <Flake x={176} y={132} r={9} turn={-10} />
            <Flake x={214} y={84} r={15} turn={14} />
            <Flake x={18} y={96} r={12} turn={30} />
            <Flake x={226} y={24} r={10} />
          </g>
          <g className="art-snow" fillOpacity="0.8">
            {SNOW.filter((_, i) => i % 2 === 0).map(([x, y, r]) => (
              <circle key={x} cx={x + 22} cy={y + 62} r={r} />
            ))}
          </g>
        </>
      )}
    </svg>
  );
}

/**
 * Today's door, on the advent button: door n on n December, its number
 * on it; in November the first door, locked, with the day it opens under
 * its number (1 DEC); from 25 to 31 December, when every door is open and
 * none is the day's, a door with a star.
 */
export function AdventDoor({ date, locale }: { date: string; locale: string }) {
  const year = seasonYear(date);
  if (year === null) return null;
  const today = doorOf(date);
  const soon = date < doorDate(year, 1);
  const first = dateOfKey(doorDate(year, 1));
  return (
    <svg className="today-art advent-door-art" data-door={soon ? 'soon' : today ?? 'all'} viewBox="0 0 64 80" aria-hidden="true" focusable="false">
      {/* the door stands in front of the motif: nothing of it shows through */}
      <path className="art-ground" d="M9 74V30a23 23 0 0 1 46 0v44zM3 74h58" />
      <g className="art-faded">
      <path className="art-wash" d="M9 74V30a23 23 0 0 1 46 0v44z" />
      <path d="M9 74V30a23 23 0 0 1 46 0v44z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M3 74h58" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      {soon ? (
        <>
          {/* locked until its day: a padlock in the arch, 1 and the month under it */}
          <path d="M27.5 22v-3.5a4.5 4.5 0 0 1 9 0V22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="25" y="21.5" width="14" height="10" rx="2.5" fill="currentColor" />
          <text className="art-day" x="32" y="55" textAnchor="middle" style={{ fontSize: 22 }}>
            1
          </text>
          <text className="art-month" x="32" y="67" textAnchor="middle">
            {first ? monthBand(first, locale) : ''}
          </text>
        </>
      ) : today ? (
        <>
          <path d="M32 13.5l1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-1.9-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z" fill="currentColor" />
          <text className="art-day" x="32" y="58" textAnchor="middle" style={{ fontSize: today > 9 ? 27 : 30 }}>
            {today}
          </text>
        </>
      ) : (
        <path d="M32 27l5.3 11 12 1.6-8.8 8.4 2.2 12L32 54.2 21.3 60l2.2-12-8.8-8.4 12-1.6z" fill="currentColor" />
      )}
      </g>
    </svg>
  );
}
