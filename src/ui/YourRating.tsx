// The player's own rating (docs/sudokui-rating-app.md, section 3), as You
// tells it (You.tsx): the number and the highest title reached, both lists of
// best five, how it works, and starting over. In the rating's own page of
// the guide, under the card of the puzzle on the board, stand one line of it
// and what help would take off that puzzle. Which way the last puzzle moved
// the number is told on its page in You alone, and it is never beside other
// players.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useT, type Translator } from '../content/i18n';
import { points } from '../content/points';
import { nameIfBroken, softHyphens } from '../content/softHyphens';
import { prices, type Help } from '../personalRating/credit';
import { TOLD_FROM, type Best } from '../personalRating/number';
import { TITLE_FROM } from '../personalRating/titles';
import type { Parts } from '../sudokuiRating';
import { askAgain, FASTEST_MS, countsForRating, helpOf, startOver, useRatingHistory, useYourRating, type YourRating } from '../state/ratingHistory';
import { useShowsOwnRating } from '../state/playerRating';
import { useGame, useRatingHidden } from '../state/gameStore';
import { useOwnRating } from '../state/ownRating';
import { useSettings } from '../state/settings';
import { openYou } from '../state/you';
import { OnceButton } from './OwnRating';
import { useConfirmationPress } from './useConfirmationPress';
import { titleNames, TitleIcon } from './titles';

/** "about 1750", or where the number stands while there is none */
export const ratingWord = (t: Translator, { number, waiting, stuck, finished }: YourRating): string =>
  number !== null ? t('about {n}', { n: points(number) }) : waiting ? (stuck ? t('no number') : t('Working it out…')) : t('{n} of {total}', { n: finished, total: TOLD_FROM });

/**
 * Name the earned title and the current number separately, including on
 * the summary card. Calibration uses the engine’s target, not the list size,
 * and the way to the next title is told by the rule itself (nextTitle).
 */
export function RatingHead({ you }: { you: YourRating }) {
  const t = useT();
  const own = useShowsOwnRating();
  const { number, title, nextTitle: next } = you;
  const named = (name: string, what: React.ReactElement) =>
    title !== null ? (
      <span className="rating-named">
        <small>{softHyphens(name)}</small> {what}
      </span>
    ) : (
      what
    );
  return (
    <>
      <span className="own-rating-line" aria-live="polite">
        {title === null ? (
          <span className="your-title">{own ? t('Your rating') : t('Your sudokUI rating')}</span>
        ) : (
          named(
            t('Highest title'),
            <span className="your-title">
              <TitleIcon title={title} />
              {softHyphens(titleNames(t)[title])}
            </span>
          )
        )}
        {named(own ? t('Rating now') : t('Your sudokUI rating'), <span className="own-rating-value">{ratingWord(t, you)}</span>)}
      </span>
      {number === null && !you.waiting && (
        <span className="rating-calibration" aria-hidden="true">
          {Array.from({ length: TOLD_FROM }, (_, i) => <span key={i} className={i < you.finished ? 'earned' : undefined} />)}
        </span>
      )}
      {next && (
        <>
          <span className="own-rating-track" aria-hidden="true">
            <span className="own-rating-bar" style={{ width: `${(100 * next.done) / next.takes}%` }} />
          </span>
          <span className="own-rating-note">{t('{n} of {total} puzzles worth {target} or more. Next title: {title}', { n: next.done, total: next.takes, target: points(TITLE_FROM[next.title]), title: titleNames(t)[next.title] })}</span>
        </>
      )}
    </>
  );
}

/**
 * Which way the last puzzle moved the number, in words beside a small arrow.
 * The number is told down to a whole 50 and most moves are smaller, so
 * without it a player who gets better sees nothing happen for weeks, and one
 * who sees it fall does not learn why. How many points it was is not told.
 */
export function RatingMoved({ you: { moved } }: { you: YourRating }) {
  const t = useT();
  return (
    moved && (
      <p className="rating-moved">
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d={moved === 'up' ? 'M6 10V2M2.5 5.5 6 2l3.5 3.5' : 'M6 2v8M2.5 6.5 6 10l3.5-3.5'} />
        </svg>
        <span>{moved === 'up' ? t('The last puzzle that counted moved your rating up.') : t('The last puzzle that counted moved your rating down a little, because you were shown a step.')}</span>
      </p>
    )
  );
}

/** what the number is, or what it waits for. `before`: puzzles were finished before the app noted them, and stand in the records alone */
export function RatingNote({ you: { number, waiting, stuck }, before }: { you: YourRating; before: boolean }) {
  const t = useT();
  const line = useRef<HTMLParagraphElement>(null);
  const reflects = t('Your rating reflects the puzzles you’ve finished and the help you used. Solving faster earns no extra credit. You lose nothing by taking a break or leaving a puzzle.');
  return (
    <>
      {/* (what waits comes first: Try again gives the keyboard's place to this line, and it stays when nothing waits any more) */}
      <p ref={line} tabIndex={-1}>
        {waiting > 0 ? t('Puzzles still to be worked out: {n}', { n: waiting }) : number !== null ? reflects : t('Finish {n} different puzzles with some credit left to see your rating. Take your time. You can use hints.', { n: TOLD_FROM })}
      </p>
      <div role="status">
        {waiting > 0 && stuck && (
          <p>
            {t('Not worked out this time.')} <OnceButton line={line} onClick={askAgain}>{t('Try again')}</OnceButton>
          </p>
        )}
      </div>
      {waiting > 0 && number !== null && <p>{reflects}</p>}
      {number === null && !waiting && before && <p>{t('It starts with the puzzles you finish from now on. Your earlier solves are in your records.')}</p>}
    </>
  );
}

export function BestFives({ you: { alone, helped } }: { you: YourRating }) {
  const t = useT();
  return (
    <>
      <dl className="best-five">
        <BestFive name={t('Without help')} best={alone} />
        <BestFive name={t('With help')} best={helped} />
      </dl>
      <p>{t('The five puzzles that counted for most, and their average. With help, a puzzle counts as the part you did yourself.')}</p>
    </>
  );
}

function BestFive({ name, best: { credits, average } }: { name: string; best: Best }) {
  const t = useT();
  return (
    <div>
      <dt>{softHyphens(name)}</dt>
      <dd>
        <strong>{average === null ? t('{n} of 5', { n: credits.length }) : `${t('Average')} ${points(average)}`}</strong>
        {credits.length > 0 && <span>{credits.map(points).join('\u00a0· ')}</span>}
      </dd>
    </div>
  );
}

export function HowItWorks() {
  const t = useT();
  return (
    <>
      <p>{t('Only the first finish of a distinct puzzle can count, up to 3000 points. Practice, imported positions with entries or marks, and puzzles revealed through Steps are excluded.')}</p>
      <p>{t('Take as long as you like. To discourage copying, solves averaging less than {n} seconds per empty cell do not count.', { n: t.num1(FASTEST_MS / 1000) })}</p>
      <p>{t('From your 10th qualifying solve through your 20th, your rating is your fifth highest score after help. After that, a higher score closes a tenth of the gap, up to 50 points.')}</p>
      <p>{t('Only seeing a step on a puzzle just below your rating can lower it, by up to 20 points. The display rounds down in steps of 50. A change from 1800 to 1780 therefore shows as 1750.')}</p>
      <p>{t('Naming a technique can reduce your credit. Seeing the step can cost more.')} {t('Help stays with a puzzle until you finish it, also when you restart it.')}</p>
      <p>{t('Your rating is worked out on this device and never sent. You can hide it in Settings, and there is no ranking.')}</p>
    </>
  );
}

/**
 * Under the card of the puzzle on the board: one line with the player's own
 * title and number, which opens the rest in You, and what help would take
 * off this very puzzle, where it can still count.
 */
export function YourRatingHere() {
  const t = useT();
  const id = React.useId();
  const you = useYourRating();
  const info = useGame((s) => s.info);
  const custom = useGame((s) => s.custom);
  const won = useGame((s) => s.won);
  // the prices tell which kinds of work a puzzle has: not while its difficulty is kept secret
  const secret = useRatingHidden() && !won;
  const asked = you && info && !custom && !secret && countsForRating(info) ? info : null;
  const rating = useOwnRating(asked?.puzzle);
  const assisted = useGame((s) => s.assisted);
  const solved = useGame((s) => s.solved);
  const untimed = useGame((s) => s.untimed);
  const had = useRatingHistory((s) => asked && helpOf(s, { info: asked, assisted, solved, untimed }));
  if (!you) return null;
  const parts = rating?.state === 'answered' ? rating.report.parts : null;
  const number = you.number === null && !you.waiting
    ? t('{n} of {total} puzzles', { n: you.finished, total: TOLD_FROM })
    : ratingWord(t, you);
  const line = you.title === null ? number : `${titleNames(t)[you.title]} · ${number}`;
  return (
    <section className="your-rating" aria-labelledby={id}>
      <h4 className="learn-label" id={id}>{t('Your sudokUI rating')}</h4>
      <div className="your-rating-body">
        <button type="button" className="your-rating-open" aria-label={nameIfBroken(line)} onClick={() => openYou('rating')}>
          {you.title !== null && <TitleIcon title={you.title} />}
          <span>{softHyphens(line)}</span>
          <Next />
        </button>
        {asked && !won && !had && <p className="own-rating-note">{t('This puzzle no longer counts toward your rating.')}</p>}
        {parts && had && <Prices parts={parts} had={had} />}
      </div>
    </section>
  );
}

/**
 * On the win screen, once, for a player with HoDoKu's score on the board who
 * has ten puzzles saved. Only after the calculation do we know how many
 * qualify. The win screen gives the result. `told` means it already shows a
 * new title, so this need not. Turned off again while the screen is open, it
 * says where to turn it on, as after No
 */
export function RatingOffer({ told }: { told: boolean }) {
  const t = useT();
  const id = React.useId();
  const you = useYourRating();
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  const place = useRef<HTMLDivElement>(null);
  // asked once, whatever comes of it, as with the line on counting plays
  useEffect(() => useSettings.getState().set({ personalOffered: true }), []);
  const say = (yes: boolean) => {
    setAnswer(yes ? 'yes' : 'no');
    if (yes) useSettings.getState().set({ personalAlongside: true });
    place.current?.focus({ preventScroll: true });
  };
  const link = (words: string) => (
    <button type="button" className="learn-link" aria-label={nameIfBroken(words)} onClick={() => openYou('rating')}>
      {softHyphens(words)}
    </button>
  );
  return (
    <div className={answer ? 'rating-offer answered' : 'rating-offer'} ref={place} tabIndex={-1} role="group" aria-labelledby={id}>
      {answer === null ? (
        <>
          <strong id={id}>{softHyphens(t('Turn on Personal rating?'))}</strong>
          <p>{softHyphens(t('You earn a personal rating and one of nine titles after {n} qualifying solves. Both stay on this device. HoDoKu stays on the board.', { n: TOLD_FROM }))}</p>
          <div className="rating-offer-row">
            <button type="button" onClick={() => say(true)}>{t('Turn it on')}</button>
            <button type="button" onClick={() => say(false)}>{t('No thanks')}</button>
          </div>
        </>
      ) : (
        <div id={id} role="status">
          {answer === 'no' || !you ? (
            <p>{t('You can turn it on later in {settings}, under {ratings}.', { settings: t('Settings'), ratings: t('Ratings') })}</p>
          ) : you.waiting > 0 && !you.stuck ? (
            <p>{t('Working it out…')}</p>
          ) : !you.waiting && you.number === null ? (
            link(t('{n} of {total} puzzles', { n: you.finished, total: TOLD_FROM }))
          ) : (
            link(you.title === null || told ? t('See the nine titles') : t('Your title: {title}', { title: titleNames(t)[you.title] }))
          )}
        </div>
      )}
    </div>
  );
}

/** the arrow of a row that opens something */
export const Next = () => (
  <svg className="row-next" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 5l7 7-7 7" />
  </svg>
);

/** what help would take off the puzzle on the board: always all of it at once, so that nothing hints at the next step */
function Prices({ parts, had }: { parts: Parts; had: Help }) {
  const t = useT();
  const { digit, simple, hard, marks, check } = prices(parts, had);
  const rows: [string, number | null][] = [
    [t('Revealing a digit'), digit],
    [t('A locked candidate or pair'), simple],
    [t('A harder step'), hard],
    [t('Candidates filled in for you'), marks],
    [t('Check'), check]
  ];
  return (
    <details className="own-rating-about">
      <summary>{softHyphens(t('What help takes from this puzzle'))}</summary>
      <p>{t('These points come off your credit for this puzzle. For a Single or Full House, the technique name is free. Revealing the digit can cost points. For other steps, the name alone can cost points.')}</p>
      <dl className="help-prices">
        {rows.map(([name, price]) => price !== null && (
          <div key={name}>
            <dt>{softHyphens(name)}</dt>
            <dd>{price}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

/**
 * In the question before Hint and Scan: the most that one step can take from
 * the puzzle on the board, whichever kind comes, so that it says nothing of
 * the next one. Nothing while the difficulty is hidden, or before the number is there
 */
export function DearestStep() {
  const t = useT();
  const info = useGame((s) => s.info);
  const hidden = useRatingHidden();
  const asked = info && !hidden && countsForRating(info) ? info : null;
  const rating = useOwnRating(asked?.puzzle);
  const assisted = useGame((s) => s.assisted);
  const solved = useGame((s) => s.solved);
  const untimed = useGame((s) => s.untimed);
  const had = useRatingHistory((s) => asked && helpOf(s, { info: asked, assisted, solved, untimed }));
  const parts = rating?.state === 'answered' ? rating.report.parts : null;
  if (!parts || !had) return null;
  const { digit, simple, hard } = prices(parts, had);
  const most = Math.max(digit, simple ?? 0, hard ?? 0);
  return most > 0 ? <> {t('One step takes at most {n} points here.', { n: points(most) })}</> : null;
}

/** quiet, at the very end: the rating thrown away, with the question first */
export function StartOver() {
  const t = useT();
  const press = useConfirmationPress();
  const [ask, setAsk] = useState(false);
  const [said, setSaid] = useState('');
  const button = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const id = React.useId();
  const some = useRatingHistory((s) => s.lines.length > 0 || s.title !== null);
  // the question takes the focus to its Cancel, whose description it is, and gives it back
  useLayoutEffect(() => {
    if (ask) cancel.current?.focus();
  }, [ask]);
  return (
    <div className="rating-copy">
      {some && (
        <button ref={button} type="button" className="learn-link" aria-expanded={ask} onClick={(e) => { press.remember(e); setAsk(!ask); setSaid(''); }}>
          {t('Start over')}
        </button>
      )}
      {ask && (
        <div className="rating-copy-ask">
          <p id={id}>{t('This removes your rating, your title, both lists and the finished puzzles they are made from. Your other records stay. A copy you have saved can bring back what is in it.')}</p>
          <div className="rating-copy-row">
            <button type="button" className="learn-link" onClick={(e) => {
              if (press.repeated(e)) return;
              const saved = startOver();
              setAsk(false);
              setSaid(saved ? t('Your rating starts over.') : t('Could not save this reset. Nothing has changed.'));
              line.current?.focus();
            }}>
              {t('Remove my rating')}
            </button>
            <button ref={cancel} type="button" className="learn-link" aria-describedby={id} onClick={() => { setAsk(false); button.current?.focus(); }}>{t('Cancel')}</button>
          </div>
        </div>
      )}
      <p className="rating-copy-said" role="status" tabIndex={-1} ref={line}>{said}</p>
    </div>
  );
}
