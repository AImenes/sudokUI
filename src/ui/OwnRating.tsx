// sudokUI's own rating in the rating card at the top of Learn's last tab
// (CurrentRating, Dialogs.tsx), for a player who has chosen it: the number,
// what the work is made of, and what the number means and does not mean.
// Under it, small, stand the same puzzle's numbers in two other systems, the
// SE rating and HoDoKu's, for those who know them. None of the three is
// worked out from another.
import React, { useLayoutEffect, useRef, useState } from 'react';
import { langRoot, useT } from '../content/i18n';
import { points } from '../content/points';
import { RATING_URL } from '../content/staticRoutes';
import { VERSION } from '../sudokuiRating/parameters';
import { retryOwnRating, useOwnRating } from '../state/ownRating';
import { retrySeRating, useSeRating } from '../state/seRating';
import { ESTIMATE_FROM, SHOWN_UP_TO, ownRatingText, workShares } from './ownRatingText';
import { softHyphens, nameIfBroken } from '../content/softHyphens';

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

/** key it by the puzzle: a figure asked for on one puzzle is not told of the next */
export function OwnRatingCard({ puzzle, won }: { puzzle: string; won: boolean }) {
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
  const line = useRef<HTMLParagraphElement>(null);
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
      <p className="own-rating-line" ref={line} tabIndex={-1}>
        <span aria-live="polite" aria-atomic="true">
          <span className="own-rating-value" aria-hidden={capped || undefined}>
            <Said dash={value === '—'} line={t('sudokUI {score}', { score: value })} words={t('sudokUI {score}', { score: text.words })} />
          </span>
          {capped && <span className="sr-only">{t('sudokUI {score}', { score: text.words })}</span>}
        </span>
        <span className="own-rating-preview">{softHyphens(t('Preview||the rating is still being tested'))}</span>
      </p>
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
      {shares && (won ? breakdown : (
        <details className="own-rating-about work-disclosure" onToggle={(e) => setExpanded(e.currentTarget.open)}>
          <summary>
            <span>
              {softHyphens(t('Puzzle breakdown'))}
              <small>{softHyphens(t('May reveal how to solve it.'))}</small>
            </span>
          </summary>
          {expanded && breakdown}
        </details>
      ))}
      <details className="own-rating-about">
        <summary aria-label={nameIfBroken(t('About the sudokUI rating'))}>{softHyphens(t('About the sudokUI rating'))}</summary>
        <p>{t('It estimates how much work a puzzle is for a person. The bars show each part’s share. A single hard step can take more effort than placing many digits.')}</p>
        <p>
          {t(
            'It was tuned on solving times from two other sites, and stays a preview until it has been tested on new players. From about {n} there are few times to go by.',
            { n: points(ESTIMATE_FROM) }
          )}
        </p>
        <p>{t('The level is always HoDoKu’s. Each number is on a scale of its own, so do not compare one with another.')}</p>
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

/** the SE rating, one line: the figure alone, never the step behind it */
function SeRatingLine({ puzzle }: { puzzle: string }) {
  const t = useT();
  const rating = useSeRating(puzzle);
  const line = useRef<HTMLParagraphElement>(null);
  const found = rating?.state === 'answered' ? rating.report : null;
  const value =
    rating?.state === 'answered'
      ? found
        ? found.atLeast
          ? t('at least {n}', { n: t.num1(found.rating) })
          : t.num1(found.rating)
        : t('no number')
      : rating?.state === 'failed'
      ? '—'
      : t('Working it out…');
  return (
    <div className="se-rating">
      <p className="other-rating" ref={line} tabIndex={-1}>
        <span aria-live="polite">
          <Said dash={value === '—'} line={t('SE {score}', { score: value })} words={t('SE {score}', { score: t('no number') })} />
        </span>
      </p>
      <p className="own-rating-note">
        {rating?.state === 'failed' ? (
          <>
            {t('Not worked out this time.')}{' '}
            <OnceButton line={line} onClick={() => retrySeRating(puzzle)}>{t('Try again')}</OnceButton>
          </>
        ) : (
          t('Rates the hardest step alone, from {low} to about {high}.', { low: t.num1(1), high: t.num(12) })
        )}
      </p>
    </div>
  );
}
