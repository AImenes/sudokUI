// Learn → Practice: every technique that can be practised, by level and in
// the order puzzles need them, each with how often puzzles need it, the
// player's own record of it and a Practice button; then the techniques
// that cannot be practised, and why; then the player's record by level and
// the daily streak (src/content/practiceList.ts, src/state/stats.ts). No
// course: nothing is "next", nothing is held back. The record is kept on
// the device only.
import React, { useLayoutEffect, useRef } from 'react';
import { Modal } from './Dialogs';
import { useStats, dailyStreak } from '../state/stats';
import { practiceSections, unpractisable, LEARNED_AT, Unpractisable } from '../content/practiceList';
import { LEVELS, Tech, Level } from '../engine/ratings';
import { frequencyParts } from '../content/frequency';
import { techKey, poolSize } from '../state/pools';
import { useT, rich, msg, Translator } from '../content/i18n';
import { HubTabs } from './HubTabs';
import { useBandWords } from './BandTable';
import type { LearnTarget } from './Learn';

/**
 * "34% of puzzles", "1 in 120 puzzles", or '' for a technique the solver
 * never uses: frequencyLabel's English, one whole phrase per kind. Not
 * through useLearnText, which would pull the guide into the main chunk.
 */
function frequencyText(t: Translator, tech: Tech): string {
  const p = frequencyParts(tech);
  if (!p) return '';
  if (p.kind === 'fewer') return t('fewer than 1 in {n} puzzles', { n: t.num(p.n) });
  if (p.kind === 'every') return t('every puzzle');
  if (p.kind === 'share') return t('{p}% of puzzles', { p: p.percent });
  return t('1 in {n} puzzles', { n: t.num(p.n) });
}

const clock = (ms: number) => {
  const secs = Math.floor(ms / 1000);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
};

// engine/ratings.ts imports no translation, so the reasons of its
// NOT_PRACTISABLE are matched here, word for word, to a line of the list;
// a reason changed there shows in English until it is matched again
const NOT_PRACTISABLE_LINES: Record<string, string> = {
  'never needed in practice: X-Chains, which run first, find the same loops': msg(
    '{name}: never needed. X-Chains, which the solver tries first, find the same loops.'
  ),
  'never needed in practice: basic and finned fish, which run first, find what it finds': msg(
    '{name}: never needed. Basic and finned fish, which the solver tries first, find what it finds.'
  ),
  'only ever needed in specially constructed puzzles; none can be generated': msg(
    '{name}: needed only in puzzles made by hand for it, and none can be generated.'
  )
};

/** why a technique cannot be practised, in one line with its name in it */
function unpractisableLine(t: Translator, u: Unpractisable): string {
  switch (u.kind) {
    case 'no-pattern':
      // not "pattern" (Pattern Overlay is one of these) nor "trial and
      // error" (Brute Force's other name in Norwegian)
      return t('{name}: the solver uses it on the hardest puzzles, but there is nothing on the board to spot: it tries digits and sees where they lead.');
    case 'too-rare':
      return t('{name}: the solver uses it on the hardest puzzles, but so few puzzles need it that none can be made to practise on.');
    case 'redundant':
      return t('{name}: never needed. Easier techniques always find what it finds first.');
    case 'not-implemented':
      return t('{name}: left out of sudokUI on purpose. The chain techniques already find everything it can.');
    case 'not-practisable':
      return NOT_PRACTISABLE_LINES[u.reason!] ? t(NOT_PRACTISABLE_LINES[u.reason!]) : `{name}: ${u.reason}`;
  }
}

export function PracticeDialog({
  onClose,
  onLearn,
  onPractice,
  at
}: {
  onClose: () => void;
  /**
   * a technique's page in Theory, or Theory itself, with how far the list
   * was scrolled, so Theory's Practice tab can bring the player back there
   */
  onLearn: (target: LearnTarget, scrollTop: number) => void;
  /** start a practice puzzle of the technique */
  onPractice: (tech: Tech) => void;
  /**
   * where to open: at the record (the win screen's Your record), scrolled
   * as far as it was (back from Theory), or at the top (undefined)
   */
  at?: 'record' | number;
}) {
  const techs = useStats((s) => s.techs);
  const bands = useStats((s) => s.bands);
  const dailyDays = useStats((s) => s.dailyDays);
  const t = useT();
  // each band's lead, in the words the guide uses
  const bandWords = useBandWords();
  const sections = practiceSections(techs);
  const unlisted = unpractisable();
  const streak = dailyStreak(dailyDays);
  const played = LEVELS.filter((l) => bands[l]);
  const record = useRef<HTMLHeadingElement>(null);
  /** the dialog, which is what scrolls */
  const scroller = () => record.current?.closest<HTMLElement>('.modal') ?? null;
  const toRecord = () => record.current?.scrollIntoView({ block: 'start' });
  useLayoutEffect(() => {
    if (at === 'record') toRecord();
    else if (typeof at === 'number') {
      const el = scroller();
      if (el) el.scrollTop = at;
    }
  }, [at]);
  const learn = (target: LearnTarget) => onLearn(target, scroller()?.scrollTop ?? 0);
  const theory = (tech: Tech) => (
    <button className="learn-link" onClick={() => learn({ tab: 'techniques', tech })}>
      {t.tech(tech)}
    </button>
  );

  return (
    <Modal title={t('Learn')} onClose={onClose} wide>
      <HubTabs active="practice" onTheory={() => learn({ tab: 'techniques' })}>
      <p className="dialog-note">
        {t(
          'Pick any technique to practise: sudokUI builds a puzzle that needs it and takes you to the move. One find is enough, and any example on the board counts. They are in the order puzzles need them; ✓ marks the ones you have used on your own at least {n} times.',
          { n: LEARNED_AT }
        )}
      </p>
      {/* the record is what brings a player back, and it is 61 rows down:
          one quiet way to it from the top, with the streak once it is two
          days or more (as the win screen says it) */}
      {(played.length > 0 || streak > 0) && (
        <p className="practice-jump">
          {streak > 1 && <>🔥 {t('Daily streak: {n} days', { n: streak })} · </>}
          <button
            className="learn-link"
            onClick={() => {
              toRecord();
              record.current?.focus({ preventScroll: true });
            }}
          >
            {t('Your record')} <span aria-hidden="true">↓</span>
          </button>
        </p>
      )}
      {sections.map(({ level, rows }) => (
        <section key={level} className="practice-section">
          <h4 className="setting-group">
            <span className={`level-badge level-${level.toLowerCase()}`}>{t.level(level)}</span> {bandWords.leads[level as Level]}
          </h4>
          <ul className="practice-rows">
            {rows.map((r) => {
              const ready = poolSize(techKey(r.tech)) > 0;
              return (
                <li key={r.tech} className={`practice-row${r.learned ? ' learned' : ''}${r.unaided || r.hinted ? '' : ' untouched'}`}>
                  <span className="practice-mark" aria-hidden="true">
                    {r.learned ? '✓' : ''}
                  </span>
                  <span className="practice-name">
                    {theory(r.tech)}
                    <span className="practice-freq">
                      {frequencyText(t, r.tech)}
                      {r.rare && <span className="practice-rare">{t('rare||a technique few puzzles need')}</span>}
                    </span>
                  </span>
                  <span className="practice-play">
                    {r.unaided || r.hinted ? t('{n} unaided · {h} hinted', { n: r.unaided, h: r.hinted }) : t('not yet')}
                  </span>
                  <button
                    className="ghost practice-go"
                    onClick={() => onPractice(r.tech)}
                    // 61 buttons a screen reader would otherwise all call "Practice"
                    aria-label={t('Practice {tech}||the practice list button, read out', { tech: t.tech(r.tech) })}
                    title={ready ? t('a puzzle is ready and starts instantly') : undefined}
                  >
                    {t('Practice')}
                    {ready && <span className="pool-dot" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <details className="practice-unlisted">
        <summary>{t('Not practisable, and why')}</summary>
        <ul>
          {unlisted.map((u) => (
            <li key={u.tech}>{rich(unpractisableLine(t, u), { name: theory(u.tech) })}</li>
          ))}
        </ul>
      </details>
      <h4 className="practice-record-head" ref={record} tabIndex={-1}>
        {t('Your record')}
      </h4>
      {played.length === 0 && !streak ? (
        <p className="dialog-note">{t('No finished games yet. Your solves by level, best times and the daily streak will show here.')}</p>
      ) : (
        <>
          {/* the roles spelled out: on a phone the table is laid out as blocks
              (styles.css), and some browsers then drop a table's own roles */}
          <table className="practice-record" role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader">{t('Level')}</th>
                <th role="columnheader">{t('Solves')}</th>
                <th role="columnheader">{t('Unassisted')}</th>
                <th role="columnheader">{t('Best')}</th>
                <th role="columnheader">{t('Average')}</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {played.map((l) => {
                const b = bands[l]!;
                return (
                  <tr key={l} role="row">
                    <td role="cell">
                      <span className={`level-badge level-${l.toLowerCase()}`}>{t.level(l)}</span>
                    </td>
                    {/* each figure carries its column's name, which a phone shows beside it */}
                    <td role="cell" data-label={t('Solves')}>{b.solves}</td>
                    <td role="cell" data-label={t('Unassisted')}>{b.unassisted}</td>
                    <td role="cell" data-label={t('Best')}>{clock(b.bestMs)}</td>
                    <td role="cell" data-label={t('Average')}>{clock(b.totalMs / b.solves)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="dialog-note">
            🔥{' '}
            {/* each count agrees its own word, so four whole sentences */}
            {t(
              streak === 1
                ? dailyDays.length === 1
                  ? 'Daily streak: {n} day · {solved} daily puzzle solved'
                  : 'Daily streak: {n} day · {solved} daily puzzles solved'
                : dailyDays.length === 1
                  ? 'Daily streak: {n} days · {solved} daily puzzle solved'
                  : 'Daily streak: {n} days · {solved} daily puzzles solved',
              { n: streak, solved: dailyDays.length }
            )}
          </p>
        </>
      )}
      <p className="dialog-note">{t('This record is kept only on this device.')}</p>
      </HubTabs>
    </Modal>
  );
}
