import { Fragment, useId, useLayoutEffect, useRef, useState } from 'react';
import { FIRST_PUZZLE } from '../content/firstPuzzle';
import { useProgress } from '../state/history';
import { useSettings } from '../state/settings';
import { useGame, useRatingHidden } from '../state/gameStore';
import { clockOf } from '../content/share';
import { LOGO_COUNT, logoKey, logoNumber } from '../content/logoPuzzles';
import { useT } from '../content/i18n';
import { LEVELS, type Level } from '../engine/ratings';

function PuzzleMark() {
  return (
    <svg className="logo-puzzle-mark" aria-hidden="true" viewBox="0 0 45 45" width="42" height="42" fill="currentColor">
      {[...FIRST_PUZZLE.puzzle].map((d, i) => d !== '.' && (
        <rect key={i} x={5 * (i % 9) + 0.5} y={5 * Math.floor(i / 9) + 0.5} width="4" height="4" rx="1" />
      ))}
    </svg>
  );
}

function Chevron() {
  return (
    <svg className="logo-chevron" aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none">
      <path d="m8 5 5 5-5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  );
}

const PAGE_SIZE = 25;
const numbers = Array.from({ length: LOGO_COUNT }, (_, i) => i + 1);
type PlayLogo = (level: Level, number?: number) => void;

function LevelGrid({ level, records, onPlay }: {
  level: Level;
  records: (number | null | undefined)[];
  onPlay: PlayLogo;
}) {
  const t = useT();
  const hidden = useRatingHidden();
  // the player's own times and counts, where they want to see them (You, Show my progress)
  const shows = useSettings((s) => s.showProgress);
  const current = useGame((s) => s.info?.level === level && !s.solved && !s.custom &&
    !s.info.fromPosition && !s.info.practiceTech ? logoNumber(level, s.info.puzzle) : undefined);
  const next = numbers.find((n) => records[n - 1] === undefined);
  const [offset, setOffset] = useState(next && next > PAGE_SIZE ? PAGE_SIZE : 0);
  const best = t('Best unaided time');
  const aided = t('Solved with help');
  return (
    <div className="logo-panel">
      <div className="logo-order">
        <strong>{t.level(level)}</strong>
        {!hidden && <span>{t('By HoDoKu rating · Low to high')}</span>}
      </div>
      <div className="logo-pages">
        {[0, PAGE_SIZE].map((start) => {
          const end = start + PAGE_SIZE;
          const solved = records.slice(start, end).filter((v) => v !== undefined).length;
          return (
            <button key={start} aria-pressed={offset === start} onClick={() => setOffset(start)}>
              {start + 1}–{end}
              {shows && <small>{solved}/{PAGE_SIZE}</small>}
            </button>
          );
        })}
      </div>
      <div className="logo-grid">
        {numbers.slice(offset, offset + PAGE_SIZE).map((n) => {
          const ms = records[n - 1];
          const time = typeof ms === 'number' ? clockOf(Math.floor(ms / 1000)) : null;
          // hidden, a puzzle is solved or it is not: one tick, with no time and no word of help
          const done = !shows && ms !== undefined;
          const status = done ? 'done' : time ? 'best' : ms === null ? 'aided' : n === next ? 'next' : 'open';
          const line = done ? '✓' : time ?? (ms === null ? t('Aided') : n === next ? t('Next||short label in the numbered S grid') : null);
          const label = [t.level(level) + ' ' + n, done ? t('Solved||one S puzzle') : time ? best + ' ' + time : ms === null ? aided : line,
            n === current && t('Resume game')].filter(Boolean).join(' · ');
          return (
            <button key={n} className="logo-cell" data-state={status} aria-label={label}
              aria-current={n === current || undefined} onClick={() => onPlay(level, n)}>
              {n}
              {line && <small>{line}</small>}
            </button>
          );
        })}
      </div>
      {shows && <div className="logo-key"><span>{best}</span><span>{aided}</span></div>}
      <div className="logo-actions">
        {next ? (
          <button className="logo-next" onClick={() => onPlay(level, next)}>
            {next === current ? t('Resume game') : t('Next unsolved')} · {next}
          </button>
        ) : <strong>{t('All solved!')}</strong>}
        <button className="logo-random" onClick={() => onPlay(level)}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 5h1c6 0 7 10 13 10h2m-3-3 3 3-3 3M2 15h1c2 0 3.5-1.2 4.8-3m4.4-4C13.5 6.2 15 5 17 5h1m-3-3 3 3-3 3" />
          </svg>
          {t('Random')}
        </button>
      </div>
    </div>
  );
}

export function LogoPuzzles({ card, onPlay }: { card: boolean; onPlay: PlayLogo }) {
  const t = useT();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [selected, select] = useState<Level | null>(null);
  const { logoRecords: records } = useProgress();
  const shows = useSettings((s) => s.showProgress);
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open || !box.current) return;
    const el = box.current;
    const dialog = el.closest('.modal')!;
    const room = dialog.clientHeight - (parseFloat(getComputedStyle(dialog).scrollPaddingTop) || 0);
    // On short screens anchor the level above the grid, clear of the sticky heading.
    const row = el.querySelector('.logo-level[aria-expanded="true"]');
    const panel = el.querySelector('.logo-panel');
    let target: Element = el;
    if (row && panel && el.offsetHeight > room) {
      const area = panel.getBoundingClientRect();
      const level = row.getBoundingClientRect();
      // Keep the introduction if it fits. In two columns, start at the
      // top of the grid even when the player chooses the very last level.
      if (area.bottom - el.getBoundingClientRect().top > room - 12) {
        target = area.left > level.right - 1 ? panel : row;
      }
    }
    target.scrollIntoView({ block: el.offsetHeight > room ? 'start' : 'nearest' });
  }, [open, selected]);

  const title = t('sudokUI puzzles');
  const count = t('{total} puzzles · {n} per level', { total: LEVELS.length * LOGO_COUNT, n: LOGO_COUNT });
  const toggle = {
    'aria-labelledby': id, 'aria-describedby': `${id}count`, 'aria-controls': `${id}levels`,
    'aria-expanded': open, onClick: () => setOpen(!open)
  };
  const levels = open && (
    <>
      <div className="logo-intro">
        <strong>{t('Welcome to the logo-shaped puzzles!')}</strong>
        {t('The S stays the same. Each puzzle has different starting digits and its own solution.')}
      </div>
      <div className="logo-levels">
        {LEVELS.map((level) => {
          const times = numbers.map((n) => records[logoKey(level, n)]);
          const solved = times.filter((v) => v !== undefined).length;
          const unaided = times.filter((v) => typeof v === 'number').length;
          const active = selected === level;
          return (
            <Fragment key={level}>
              <button className="logo-level" data-level={level} aria-expanded={active}
                onClick={() => select(active ? null : level)}>
                <span className="level-dot" aria-hidden="true" />
                <span className="logo-name">{t.level(level)}</span>
                {shows && <small>{t('{solved}/{total} solved · {unaided} unaided', { solved, total: LOGO_COUNT, unaided })}</small>}
                <Chevron />
              </button>
              {active && <LevelGrid level={level} records={times} onPlay={onPlay} />}
            </Fragment>
          );
        })}
      </div>
      {shows && <div className="logo-local">{t('Progress and personal bests are saved on this device.')}</div>}
    </>
  );

  // A sibling of the daily button, followed in tab order by the full-width
  // level picker. A closed picker takes up no row or gap in the grid.
  if (card) return (
    <>
      <button className="today-card collection logo-toggle" {...toggle}>
        <PuzzleMark />
        <span className="today-text">
          <strong id={id}>{title}</strong>
          <span id={`${id}count`}>{count.replace(' · ', '\n')}</span>
        </span>
      </button>
      <div ref={box} className="logo-puzzles" role="region" aria-labelledby={id} id={`${id}levels`} hidden={!open}>
        {levels}
      </div>
    </>
  );

  return (
    <section className="new-section" aria-labelledby={id}>
      <div className="logo-puzzles" ref={box}>
        <h4 aria-labelledby={id}>
          <button className="logo-toggle" {...toggle}>
            <PuzzleMark />
            <span>
              <strong id={id}>{title}</strong>
              <small id={`${id}count`}>{count}</small>
            </span>
            <Chevron />
          </button>
        </h4>
        <div id={`${id}levels`} hidden={!open}>{levels}</div>
      </div>
    </section>
  );
}
