// The live board comparison and Learn share the same puzzle, scores and
// spoiler-safe breakdown. Each system is worked out independently.
import React, { useLayoutEffect, useRef, useState } from 'react';
import { choosePuzzleRating } from '../state/settings';
import { SplitS } from './SplitS';
import { HodokuMark } from './HodokuMark';
import { langRoot, useT, type Translator } from '../content/i18n';
import { points } from '../content/points';
import { RATING_URL } from '../content/staticRoutes';
import { VERSION } from '../sudokuiRating/parameters';
import { retryOwnRating, useOwnRating } from '../state/ownRating';
import { retrySeRating, useSeRating, type SeRating } from '../state/seRating';
import { ESTIMATE_FROM, SHOWN_UP_TO, ownRatingText, workShares } from './ownRatingText';
import { nameIfBroken, softHyphens } from '../content/softHyphens';

/**
 * A button that goes once it has done its work, pressed or not (a rating
 * that failed offline is tried again by itself). It must not take the
 * keyboard's place with it: focus goes to the line the button was about.
 */
export function OnceButton({ line, onClick, children }: { line: React.RefObject<HTMLElement>; onClick: () => void; children: React.ReactNode }) {
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const it = button.current;
    return () => {
      if (it && document.activeElement === it) line.current?.focus({ preventScroll: true });
    };
  }, [line]);
  return (
    <button ref={button} type="button" className="learn-link" onClick={onClick}>
      {children}
    </button>
  );
}

/** the line as written; a dash alone is nothing to the ear, so where there is no number a screen reader is told that */
const Said = ({ dash, line, words }: { dash: boolean; line: string; words: string }) =>
  dash ? (
    <>
      <span aria-hidden="true">{line}</span>
      <span className="sr-only">{words}</span>
    </>
  ) : (
    <>{line}</>
  );

interface Comparison {
  own: boolean;
  score: number;
}

/** A tiny map of the original givens makes it clear which puzzle is being
 * rated. Never show the player's entries, pencil marks or a solution. */
export function Givens({ puzzle }: { puzzle: string }) {
  const dots: string[] = [];
  for (let i = 0; i < 81; i++) {
    if (!/[1-9]/.test(puzzle[i])) continue;
    const x = i % 9, y = Math.floor(i / 9);
    dots.push(`M${x * 4 + Math.floor(x / 3) * 2 + 1} ${y * 4 + Math.floor(y / 3) * 2 + 1}h3v3h-3Z`);
  }
  return (
    <svg className="rating-givens" viewBox="0 0 41 41" aria-hidden="true">
      <path d="M13 0V41M27 0V41M0 13H41M0 27H41" stroke="currentColor" opacity=".3" />
      <path d={dots.join('')} fill="currentColor" />
    </svg>
  );
}

const explainer = 'Sudoku Explainer';

/** A compact, single-stroke SE monogram in the same ink as the other marks. */
const ExplainerMark = () => (
  <svg viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M13 5H6a3.5 3.5 0 0 0 0 7h4a3.5 3.5 0 0 1 0 7H2M29 5H19v14h10M19 12h8"/>
  </svg>
);

function PuzzleScores({ puzzle, compare, value, spoken }: {
  puzzle: string; compare: Comparison; value: string; spoken: string;
}) {
  const t = useT();
  // The current choice leads on opening. Keep both buttons in place
  // while the card is open, even if the player changes their mind.
  const [first] = useState(compare.own);
  const label = t('Show on board');
  const own = useOwnRating(puzzle);
  const se = useSeRating(puzzle);
  const settled = [own, se].every((rating) => rating?.state === 'answered' || rating?.state === 'failed');
  const seText = seRatingText(se, t);
  return (
    <>
      <div className="rating-picker" role="group" aria-label={label}>
        <div className="rating-pick-label">{softHyphens(label)}</div>
        {[first, !first].map(isOwn => (
          <button type="button" key={String(isOwn)} aria-pressed={isOwn === compare.own}
            className="rating-option" data-system={isOwn ? 'sudokui' : 'hodoku'}
            onClick={() => choosePuzzleRating(isOwn ? 'sudokui' : 'hodoku')}>
            <span className="system-mark">{isOwn ? <SplitS /> : <HodokuMark />}</span>
            <span className="rating-meaning">
              <strong>{isOwn ? t('sudokUI (preview)') : 'HoDoKu'}</strong>
              <small>{softHyphens(isOwn ? t('Estimated effort') : t('Total step cost'))}</small>
            </span>
            <span className={isOwn ? 'own-rating-value' : 'hodoku-value'}>
              {isOwn ? <Said dash={value !== spoken} line={value} words={spoken} /> : compare.score}
            </span>
            <span className="rating-check" aria-hidden="true" />
          </button>
        ))}
      </div>
      <SeRatingLine puzzle={puzzle} compact />
      {/* The numbers come one by one, and alone neither says whose it is:
          a screen reader is told both by name, once, when both are there. */}
      <span className="sr-only" role="status">
        {settled && `${t('sudokUI {score}', { score: spoken })}, ${explainer} ${seText === '—' ? t('no number') : seText}`}
      </span>
    </>
  );
}

/** key it by the puzzle: a figure asked for on one puzzle is not told of the next */
export function OwnRatingCard({ puzzle, won, compare }: { puzzle: string; won: boolean; compare?: Comparison }) {
  const t = useT();
  const rating = useOwnRating(puzzle);
  const [asked, setAsked] = useState(false);
  const report = rating?.state === 'answered' ? rating.report : null;
  const answer = report?.answer.status === 'rated' ? report.answer : null;
  const over = !!answer && answer.rating >= SHOWN_UP_TO;
  const capped = over && !asked;
  const text = ownRatingText(rating, t);
  const value =
    rating?.state !== 'answered' && rating?.state !== 'failed'
      ? t('Working it out…')
      : over && asked
      ? t('about {n}', { n: points(answer.rating) })
      : text.number && !over
      ? text.words
      : text.short;
  const line = useRef<HTMLDivElement>(null);
  const shares = report?.parts && (!over || asked) ? workShares(report.parts) : null;
  // Keep the puzzle's methods out of the document (including Find and
  // assistive technology) until requested. The parent keys this by puzzle.
  const [expanded, setExpanded] = useState(false);
  const breakdown = shares && (
    <dl className="own-rating-work" aria-label={t('Estimated work')}>
      {(
        [
          [t('Placing digits'), shares.digits],
          [t('Locked candidates and pairs'), shares.simple],
          [t('Harder steps'), shares.hard]
        ] as [string, number][]
      ).map(([name, share]) => (
        <div key={name}>
          <dt>{softHyphens(name)}</dt>
          <dd>
            <span className="own-rating-track" aria-hidden="true">
              <span className="own-rating-bar" style={{ inlineSize: `${share}%` }} />
            </span>
            <span>{t('{p}%', { p: share })}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div className="own-rating">
      {compare ? (
        <div className="compare-ratings" ref={line} tabIndex={-1}>
          <PuzzleScores puzzle={puzzle} compare={compare}
            value={over && asked ? value : text.short}
            spoken={over && asked ? value : text.words} />
          <p className="own-rating-note">{t('Higher is harder. Each number has its own scale, so do not compare one with another.')}</p>
        </div>
      ) : (
      <div className="own-rating-line" ref={line} tabIndex={-1}>
        <span aria-live="polite" aria-atomic="true">
          <span className="own-rating-value" aria-hidden={capped || undefined}>
            <Said dash={value === '—'} line={t('sudokUI {score}', { score: value })} words={t('sudokUI {score}', { score: text.words })} />
          </span>
          {capped && <span className="sr-only">{t('sudokUI {score}', { score: text.words })}</span>}
        </span>
        <span className="own-rating-preview">{softHyphens(t('Preview||the rating is still being tested'))}</span>
      </div>
      )}
      {rating?.state === 'failed' && (
        <p className="own-rating-note">
          {t('Not worked out this time.')}{' '}
          <OnceButton line={line} onClick={() => retryOwnRating(puzzle)}>{t('Try again')}</OnceButton>
        </p>
      )}
      {report && !answer && (
        <p className="own-rating-note">
          {report.answer.status === 'solved'
            ? t('Every cell is filled, so there is nothing to rate.')
            : t('Beyond this rating: the puzzle has one solution, but this version cannot tell how a person would get there.')}
        </p>
      )}
      {answer?.estimate && (
        <p className="own-rating-note">
          {answer.rating < ESTIMATE_FROM ? t('Experimental score. The rating’s own short list of methods was not enough for this puzzle.') : t('Experimental score. Few puzzles this hard have human timing data.')}{' '}
          {capped && (
            <OnceButton line={line} onClick={() => setAsked(true)}>{t('Show the experimental score')}</OnceButton>
          )}
        </p>
      )}
      {shares && (won ? (
        <>
          {compare && <strong className="work-heading">sudokUI · {t('Estimated effort')}</strong>}
          {breakdown}
        </>
      ) : (
        <details className="own-rating-about work-disclosure" onToggle={(e) => setExpanded(e.currentTarget.open)}>
          <summary>
            <span>
              {compare && 'sudokUI · '}{softHyphens(t('Puzzle breakdown'))}
              <small>{softHyphens(t('May reveal how to solve it.'))}</small>
            </span>
          </summary>
          {expanded && breakdown}
        </details>
      ))}
      <details className="own-rating-about">
        <summary aria-label={nameIfBroken(compare ? t('Why the ratings differ') : t('About the sudokUI rating'))}>{softHyphens(compare ? t('Why the ratings differ') : t('About the sudokUI rating'))}</summary>
        {compare && (
          <>
            <p><strong>HoDoKu</strong> · {t('Adds up the points for each step. The total and the hardest technique determine the level.')}</p>
            <p><strong>{explainer}</strong> · {t('Rates the hardest step on its path. A single tough step can give a high score even in a short solve.')}</p>
          </>
        )}
        <p>{compare && <strong>sudokUI · </strong>}{t('It estimates how much work a puzzle is for a person. A single hard step can take more effort than placing many digits.')}{shares && (won || expanded) && ` ${t('The bars show each part’s share.')}`}</p>
        <p>
          {t(
            'It was tuned on solving times from two other sites, and stays a preview until it has been tested on new players. From about {n} there are few times to go by.',
            { n: points(ESTIMATE_FROM) }
          )}
        </p>
        <p>{t('The level is always HoDoKu’s.')}{!compare && ` ${t('Each number is on a scale of its own, so do not compare one with another.')}`}</p>
        <div className="own-rating-source">
          <a href={`${langRoot(t.lang)}${RATING_URL.slice(1)}#sudokui`} target="_blank" rel="noreferrer">
            {softHyphens(t('See a worked example'))}
          </a>
          <span>{t('Version {v}', { v: VERSION })}</span>
        </div>
      </details>
    </div>
  );
}

/**
 * The same puzzle in the other systems, for reference: a line each, with a
 * word on what it measures. `hodoku` is its line as the card says it, level
 * and figure.
 */
export function OtherRatings({ puzzle, hodoku }: { puzzle: string; hodoku: string }) {
  const t = useT();
  const id = React.useId();
  return (
    <div className="other-ratings" role="group" aria-labelledby={id}>
      <p className="other-ratings-title" id={id}>{t('Other ratings, for reference')}</p>
      <SeRatingLine puzzle={puzzle} />
      <div className="hodoku-rating">
        <p className="other-rating">{hodoku}</p>
        <p className="own-rating-note">{t('Adds up the points for each step. The total and the hardest technique determine the level.')}</p>
      </div>
    </div>
  );
}

/** the SE rating as written: the figure alone, never the step behind it */
function seRatingText(rating: SeRating | undefined, t: Translator): string {
  if (rating?.state === 'failed') return '—';
  if (rating?.state !== 'answered') return t('Working it out…');
  const found = rating.report;
  if (!found) return t('no number');
  return found.atLeast ? t('at least {n}', { n: t.num1(found.rating) }) : t.num1(found.rating);
}

/** the SE rating, one line. In the comparison the card itself tells a
 * screen reader when it is there, with its name (PuzzleScores) */
function SeRatingLine({ puzzle, compact = false }: { puzzle: string; compact?: boolean }) {
  const t = useT();
  const rating = useSeRating(puzzle);
  const line = useRef<HTMLParagraphElement>(null);
  const value = seRatingText(rating, t);
  return (
    <div className="se-rating">
      {compact && (
        <>
          <span className="system-mark"><ExplainerMark /></span>
          <span className="rating-meaning">
            <strong>{explainer}</strong>
            <small>{softHyphens(t('Hardest step'))}</small>
          </span>
        </>
      )}
      <p className={value.length > 5 ? 'other-rating long-value' : 'other-rating'} ref={line} tabIndex={-1}>
        <span aria-live={compact ? undefined : 'polite'}>
          {compact
            ? <Said dash={value === '—'} line={value} words={t('no number')} />
            : <Said dash={value === '—'} line={t('SE {score}', { score: value })} words={t('SE {score}', { score: t('no number') })} />}
        </span>
      </p>
      {(!compact || rating?.state === 'failed') && <p className="own-rating-note">
        {rating?.state === 'failed' ? (
          <>
            {t('Not worked out this time.')}{' '}
            <OnceButton line={line} onClick={() => retrySeRating(puzzle)}>{t('Try again')}</OnceButton>
          </>
        ) : (
          t('Rates the hardest step alone, from {low} to about {high}.', { low: t.num1(1), high: t.num(12) })
        )}
      </p>}
    </div>
  );
}
