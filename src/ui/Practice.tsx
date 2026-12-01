// Learn → Practice: every technique that can be practised, by level and in
// the order puzzles need them, each with how often puzzles need it, the
// player's own record of it and a Practice button; then the techniques
// that cannot be practised, and why; then the player's record by level and
// the daily streak (src/content/practiceList.ts, src/state/stats.ts). No
// course: nothing is "next", nothing is held back. Everything here is on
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
      return t('{name}: the solver uses it on the hardest puzzles, but it has no pattern to spot, only trial and error.');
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
  /** a technique's page in Theory, or Theory itself */
  onLearn: (target: LearnTarget) => void;
  /** start a practice puzzle of the technique */
  onPractice: (tech: Tech) => void;
  /** open at the record (the win screen's Your record), not at the top */
  at?: 'record';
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
  useLayoutEffect(() => {
    if (at === 'record') record.current?.scrollIntoView({ block: 'start' });
  }, [at]);
  const theory = (tech: Tech) => (
    <button className="learn-link" onClick={() => onLearn({ tab: 'techniques', tech })}>
      {t.tech(tech)}
    </button>
  );

  return (
    <Modal title={t('Learn')} onClose={onClose} wide>
      <HubTabs active="practice" onTheory={() => onLearn({ tab: 'techniques' })} />
      <p className="dialog-note">
        {t(
          'Pick any technique to practise: sudokUI builds a puzzle that needs it and takes you to the move. They are in the order puzzles need them; ✓ marks the ones you have used on your own at least {n} times.',
          { n: LEARNED_AT }
        )}
      </p>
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
      <h4 className="setting-group practice-record-head" ref={record}>
        {t('Your record')}
      </h4>
      {played.length === 0 && !streak ? (
        <p className="dialog-note">{t('No finished games yet. Your solves by level, best times and the daily streak will show here.')}</p>
      ) : (
        <>
          <table className="practice-record">
            <thead>
              <tr>
                <th>{t('Level')}</th>
                <th>{t('Solves')}</th>
                <th>{t('Unassisted')}</th>
                <th>{t('Best')}</th>
                <th>{t('Average')}</th>
              </tr>
            </thead>
            <tbody>
              {played.map((l) => {
                const b = bands[l]!;
                return (
                  <tr key={l}>
                    <td>
                      <span className={`level-badge level-${l.toLowerCase()}`}>{t.level(l)}</span>
                    </td>
                    {/* each figure carries its column's name, which a phone shows beside it */}
                    <td data-label={t('Solves')}>{b.solves}</td>
                    <td data-label={t('Unassisted')}>{b.unassisted}</td>
                    <td data-label={t('Best')}>{clock(b.bestMs)}</td>
                    <td data-label={t('Average')}>{clock(b.totalMs / b.solves)}</td>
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
      <p className="dialog-note">{t('Your record stays on this device.')}</p>
    </Modal>
  );
}
