// Learn → Practice: every technique that can be practised, by level and in
// the order puzzles need them, each with how often puzzles need it, the
// player's own record of it and a Practice button; then the techniques
// that cannot be practised, and why; then the player's record by level and
// the daily streak (src/content/practiceList.ts, src/state/stats.ts). No
// course: nothing is "next", nothing is held back. The record is kept on
// the device only. Drawn by the New game menu's hand: a level is one of
// its headings over one box of rows (docs/learn.md, "Practice").
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Modal } from './Dialogs';
import { useStats, dailyStreak, timedOf, TIMED_SINCE } from '../state/stats';
import { practiceSections, unpractisable, LEARNED_AT, Unpractisable } from '../content/practiceList';
import { LEVELS, TECHS, Tech, Level } from '../engine/ratings';
import { frequencyParts } from '../content/frequency';
import { techKey, poolSize } from '../state/pools';
import { useT, rich, msg, Translator } from '../content/i18n';
import { HubTabs } from './HubTabs';
import { useBandWords } from './BandTable';
import type { LearnTarget } from './Learn';
import { EngineChips } from './EngineChips';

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
  'never needed in the puzzles measured: the techniques that run first find what it finds': msg(
    '{name}: never needed in the puzzles measured. The techniques the solver tries first find what it finds.'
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

export interface PracticePosition {
  scrollTop: number;
  query: string;
}

// The translated and English technique names are already available on the
// board. Keep the Theory guide lazy. "xwing", "X-Wing" and "x wing" agree.
const searchKey = (text: string) =>
  text.normalize('NFD').toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu, '');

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
  onLearn: (target: LearnTarget, position: PracticePosition) => void;
  /** start a practice puzzle of the technique */
  onPractice: (tech: Tech) => void;
  /**
   * where to open: at the record (the win screen's Your record), scrolled
   * as far as it was (back from Theory), or at the top (undefined)
   */
  at?: 'record' | PracticePosition;
}) {
  const techs = useStats((s) => s.techs);
  const bands = useStats((s) => s.bands);
  const dailyDays = useStats((s) => s.dailyDays);
  const t = useT();
  // each band's lead, in the words the guide uses
  const bandWords = useBandWords();
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(typeof at === 'object' ? at.query : '');
  const q = searchKey(query);
  const matches = ({ tech }: { tech: Tech }) =>
    !q || searchKey(t.tech(tech)).includes(q) || searchKey(TECHS[tech].name).includes(q);
  const sections = practiceSections(techs)
    .map(section => ({ ...section, rows: section.rows.filter(matches) }))
    .filter(section => section.rows.length);
  const unlisted = unpractisable().filter(matches);
  const streak = dailyStreak(dailyDays);
  const played = LEVELS.filter((l) => bands[l]);
  // a best kept before the record kept timed solves apart (stats.ts,
  // TIMED_SINCE): shown under its own name, never as the timed best
  const earlier = played.some((l) => bands[l]!.bestMs > 0);
  const record = useRef<HTMLHeadingElement>(null);
  /** the dialog, which is what scrolls */
  const scroller = () => search.current?.closest<HTMLElement>('.modal') ?? null;
  const toRecord = () => record.current?.scrollIntoView({ block: 'start' });
  useLayoutEffect(() => {
    if (at === 'record') toRecord();
    else if (typeof at === 'object') {
      const el = scroller();
      if (el) el.scrollTop = at.scrollTop;
    }
  }, [at]);
  const learn = (target: LearnTarget) => onLearn(target, { scrollTop: scroller()?.scrollTop ?? 0, query });
  const theory = (tech: Tech) => (
    <button className="learn-link" onClick={() => learn({ tab: 'techniques', tech })}>
      {t.tech(tech)}
    </button>
  );

  /**
   * "3 unaided · 1 hinted" as one sentence of the language, its figures
   * and its dot always shown and its words too where the row has the
   * width: on a phone the tag is "3 · 1", and the words stay for a screen
   * reader (styles.css, .practice-words; what the figures are is said
   * once, under the list)
   */
  const standing = (unaided: number, hinted: number) =>
    t('{n} unaided · {h} hinted')
      .split(/\{(\w+)\}/)
      .map((part, i) =>
        i % 2 === 1 ? (
          <React.Fragment key={i}>{part === 'n' ? unaided : part === 'h' ? hinted : `{${part}}`}</React.Fragment>
        ) : (
          part.split(/(\s*·\s*)/).map((piece, j) =>
            j % 2 === 1 ? (
              <React.Fragment key={`${i}.${j}`}> · </React.Fragment>
            ) : (
              piece && (
                <span key={`${i}.${j}`} className="practice-words">
                  {piece}
                </span>
              )
            )
          )
        )
      );

  return (
    <Modal
      title={t('Learn')}
      onClose={onClose}
      onEscape={() => {
        if (!query) return false;
        setQuery('');
        search.current?.focus();
        return true;
      }}
      wide
      icon="🎓"
      className="learn-dialog"
    >
      <HubTabs active="practice" onTheory={() => learn({ tab: 'techniques' })}>
      <div className="practice-filter">
        <input
          ref={search}
          type="search"
          className="practice-search"
          aria-label={t('Search techniques')}
          placeholder={t('Search techniques')}
          autoComplete="off"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>
      {/* the record is what brings a player back, and it is 62 rows down:
          one quiet way to it from the top, with the streak once it is two
          days or more (as the win screen says it) */}
      {!q && (played.length > 0 || streak > 0) && (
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
      {/* a level is one of the New game menu's headings, with the level's
          dot, over one box of rows, as the menu's list of levels is */}
      {sections.map(({ level, rows }) => (
        <section key={level} className="practice-section" data-level={level}>
          <h4 className="new-heading practice-level">
            <span className="level-dot" aria-hidden="true" />
            <span className="practice-level-name">{t.level(level)}</span>
            <span className="practice-lead">{bandWords.leads[level as Level]}</span>
          </h4>
          <ul className="practice-rows">
            {rows.map((r) => {
              const ready = poolSize(techKey(r.tech)) > 0;
              const touched = r.unaided > 0 || r.hinted > 0;
              return (
                <li key={r.tech} className={`practice-row${r.learned ? ' learned' : ''}${touched ? '' : ' untouched'}`}>
                  <span className="practice-head">
                    <span className="practice-name">{theory(r.tech)}</span>
                    <EngineChips tech={r.tech} />
                    {/* the player's standing with it, a tag at the end of the name's line; a technique never met has none */}
                    {touched && (
                      <span className="practice-play">
                        {r.learned && (
                          <span className="practice-mark" aria-hidden="true">
                            ✓
                          </span>
                        )}
                        <span>{standing(r.unaided, r.hinted)}</span>
                      </span>
                    )}
                  </span>
                  <span className="practice-freq">
                    {frequencyText(t, r.tech)}
                    {r.rare && <span className="practice-rare">{t('rare||a technique few puzzles need')}</span>}
                  </span>
                  <button
                    className="practice-go"
                    onClick={() => onPractice(r.tech)}
                    // 62 buttons a screen reader would otherwise all call "Practice"
                    aria-label={t('Practice {tech}||the practice list button, read out', { tech: t.tech(r.tech) })}
                    title={ready ? t('a puzzle is ready and starts instantly') : undefined}
                  >
                    <span className="practice-go-face">
                      {t('Practice')}
                      {ready && <span className="pool-dot" aria-hidden="true" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {q && !sections.length && !unlisted.length && (
        <p className="dialog-note practice-empty" role="status">{t('No technique matches “{q}”.', { q: query.trim() })}</p>
      )}
      {/* what the list is, under it, as the menu's notes stand under its list of levels */}
      {!q && <div className="new-foot">
        <p className="new-note">
          {t('Pick any technique to practise: sudokUI builds a puzzle that needs it and takes you to the move. One find is enough, and any example on the board counts.')}
        </p>
        <p className="new-note">
          {t('The figures by a name are your finds of it, on your own · from a hint; ✓ marks the ones you have used on your own at least {n} times.', {
            n: LEARNED_AT
          })}
        </p>
      </div>}
      {!!unlisted.length && <details className="practice-unlisted" key={q ? 'matches' : 'all'} open={!!q}>
        <summary>{t('Not practisable, and why')}</summary>
        <ul>
          {unlisted.map((u) => (
            <li key={u.tech}>{rich(unpractisableLine(t, u), { name: theory(u.tech) })}</li>
          ))}
        </ul>
      </details>}
      {!q && <>
        <h4 className="new-heading practice-record-head" ref={record} tabIndex={-1}>
          {t('Your record')}
        </h4>
        {played.length === 0 && !streak ? (
          <p className="new-note practice-none">{t('No finished games yet. Your solves by level, best times and the daily streak will show here.')}</p>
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
                  // the timed games alone (src/state/timing.ts): none yet is a
                  // dash, not a time of zero
                  const timed = timedOf(b);
                  const none = t('No timed solve yet');
                  return (
                    <tr key={l} role="row" data-level={l}>
                      <td role="cell">
                        <span className="level-dot" aria-hidden="true" />
                        {t.level(l)}
                      </td>
                      {/* each figure carries its column's name, which a phone shows beside it */}
                      <td role="cell" data-label={t('Solves')}>{b.solves}</td>
                      <td role="cell" data-label={t('Unassisted')}>{b.unassisted}</td>
                      <td role="cell" data-label={t('Best')}>
                        {timed.solves ? clock(timed.bestMs) : <span title={none} aria-label={none}>–</span>}
                        {b.bestMs > 0 && (
                          <span className="record-earlier">{t('Best before {version}: {time}', { version: TIMED_SINCE, time: clock(b.bestMs) })}</span>
                        )}
                      </td>
                      <td role="cell" data-label={t('Average')}>
                        {timed.solves ? clock(timed.totalMs / timed.solves) : <span title={none} aria-label={none}>–</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="new-note">{t('Best and Average count timed solves only. Viewing Steps during play leaves a solve untimed.')}</p>
            {earlier && <p className="new-note">{t('Earlier records may include solution walkthroughs.')}</p>}
          </>
        )}
        <div className="new-foot">
          {(played.length > 0 || streak > 0) && (
            <p className="new-note">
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
          )}
          <p className="new-note">{t('This record is kept only on this device.')}</p>
        </div>
      </>}
      </HubTabs>
    </Modal>
  );
}
