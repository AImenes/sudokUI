// Learn → Practice: every technique that can be practised, by level and in
// solver order, each with its frequency on the sampled paths, the
// player's own record of it and a Practice button; then the techniques
// that cannot be practised, and why (src/content/practiceList.ts,
// src/state/history.ts). The player's record by level stands in You
// (You.tsx), which the line at the top opens. No course: nothing is
// "next", nothing is held back. The record is kept on the device, and in
// the copy the player saves. Drawn by the New game menu's hand: a level is
// one of its headings over one box of rows (docs/learn.md, "Practice").
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Modal } from './Dialogs';
import { useProgress } from '../state/history';
import { useSettings } from '../state/settings';
import { dailyStreak } from '../state/stats';
import { openYou } from '../state/you';
import { practiceSections, unpractisable, LEARNED_AT, Unpractisable } from '../content/practiceList';
import { TECHS, Tech, Level } from '../engine/ratings';
import { frequencyLabel, FREQUENCY } from '../content/frequency';
import { techKey, poolSize } from '../state/pools';
import { useT, rich, Translator } from '../content/i18n';
import { HubTabs } from './HubTabs';
import { useBandWords } from './BandTable';
import type { LearnTarget } from './Learn';
import { EngineChips } from './EngineChips';
import { searchKey } from './techniqueSearch';

/** Shorter than the guide notes, without pulling the guide into the game. */
function unpractisableLine(t: Translator, u: Unpractisable): string {
  switch (u.kind) {
    case 'no-puzzles':
      return t('{name} · We haven’t found suitable practice puzzles yet.');
    case 'disabled':
      return t('{name} · Disabled by default in the sudokUI solver.');
    case 'guide-only':
      return t('{name} · Covered in the guide. The solver has no separate search for it.');
    case 'family':
      return t('{name} · A family of four variants (Digit, Nishio, Cell and Unit).');
    case 'rare':
      return t('{name} · Too rare for regular practice. Try the example in the guide.');
    case 'overlay':
      return t('{name} · The solver compares complete placements of one digit.');
    case 'forcing':
      return t('{name} · The solver tests assumptions and follows their consequences.');
    case 'fallback':
      return t('{name} · A last resort when the solver finds no other step.');
  }
}

export interface PracticePosition {
  scrollTop: number;
  query: string;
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
  onLearn: (target: LearnTarget, position: PracticePosition) => void;
  /** start a practice puzzle of the technique */
  onPractice: (tech: Tech) => void;
  /** where to open: scrolled as far as it was (back from Theory), or at the top (undefined) */
  at?: PracticePosition;
}) {
  // what the player has done with each technique, where they want to see it (You, Show my progress)
  const shows = useSettings((s) => s.showProgress);
  const { techs: played, bands, dailyDays } = useProgress();
  const techs = shows ? played : {};
  const t = useT();
  // each band's lead, in the words the guide uses
  const bandWords = useBandWords();
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(at?.query ?? '');
  const q = searchKey(query);
  const matches = ({ tech }: { tech: Tech }) =>
    !q || searchKey(t.tech(tech)).includes(q) || searchKey(TECHS[tech].name).includes(q);
  const sections = practiceSections(techs)
    .map(section => ({ ...section, rows: section.rows.filter(matches) }))
    .filter(section => section.rows.length);
  const unlisted = unpractisable().filter(matches);
  const streak = dailyStreak(dailyDays);
  /** the dialog, which is what scrolls */
  const scroller = () => search.current?.closest<HTMLElement>('.modal') ?? null;
  useLayoutEffect(() => {
    const el = at && scroller();
    if (el) el.scrollTop = at.scrollTop;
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
          <React.Fragment key={i}>{part === 'n' ? t.num(unaided) : part === 'h' ? t.num(hinted) : `{${part}}`}</React.Fragment>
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
      {/* one quiet way to the player's record, with the streak once it is
          two days or more (as the win screen says it) */}
      {!q && shows && Object.keys(bands).length > 0 && (
        <p className="practice-jump">
          {streak > 1 && <>🔥 {t('Daily streak: {n} days', { n: streak })} · </>}
          <button className="learn-link" onClick={() => openYou('records')}>
            {t('Your record')} <span aria-hidden="true">→</span>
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
              // Keep the sample qualifier beside a record, even on narrow
              // rows. Only an exact full count can display 100%.
              const fullSample = FREQUENCY.sample > 0 && FREQUENCY.counts[r.tech] === FREQUENCY.sample;
              return (
                <li key={r.tech} className={`practice-row${r.learned ? ' learned' : ''}${touched ? '' : ' untouched'}`}>
                  <span className="practice-head">
                    <span className="practice-description">
                      <span className="practice-name">{theory(r.tech)}</span>
                      <span className="practice-freq">
                        {fullSample ? t('100% of sample') : frequencyLabel(r.tech, FREQUENCY, t, t.num)}
                        {r.rare && <span className="practice-rare">{t('rare||a technique few puzzles need')}</span>}
                      </span>
                    </span>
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
                  <EngineChips tech={r.tech} />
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
          {t('Pick any technique to practise. By default the puzzle opens where you can use it. To play from the beginning, turn off “Jump to the technique” in Settings → Practice. One find is enough, and any example on the board counts.')}
        </p>
        <p className="new-note">
          {t('In a sample of {sample} generated puzzles, we counted each technique once per puzzle where sudokUI’s full solver used it. Other solutions may use different techniques.', { sample: t.num(FREQUENCY.sample) })}
        </p>
        {shows && <p className="new-note">
          {t('The figures by a name are your finds of it, on your own · from a hint; ✓ marks the ones you have used on your own at least {n} times.', {
            n: LEARNED_AT
          })}
        </p>}
      </div>}
      {!!unlisted.length && <details className="practice-unlisted" key={q ? 'matches' : 'all'} open={!!q}>
        <summary>{t('Techniques without practice puzzles')}</summary>
        <ul>
          {unlisted.map((u) => (
            <li key={u.tech}>{rich(unpractisableLine(t, u), { name: theory(u.tech) })}</li>
          ))}
        </ul>
      </details>}
      </HubTabs>
    </Modal>
  );
}
