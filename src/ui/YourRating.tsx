// The player's own rating (docs/sudokui-rating-app.md, section 3): in the
// rating's own page of the guide, under the card of the puzzle on the
// board, and at the top of the player's record. It is told here and
// nowhere else: not in the top bar, not beside other players, and never
// with an arrow up or down. With it stands the title it has reached.
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useT, type Translator } from '../content/i18n';
import { localDateKey } from '../content/dailies';
import { points } from '../content/points';
import { softHyphens } from '../content/softHyphens';
import { COPY_BYTES, type Copy, type CopyFault } from '../personalRating/copy';
import { prices, type Help } from '../personalRating/credit';
import type { Best } from '../personalRating/number';
import { wayToNext } from '../personalRating/titles';
import type { Parts } from '../sudokuiRating';
import { bringIn, countsForRating, eraseRating, helpOf, openCopy, ratingCopy, ratingFrom, useKeepsRating, useRatingHistory } from '../state/ratingHistory';
import { useGame, useRatingHidden } from '../state/gameStore';
import { useOwnRating } from '../state/ownRating';
import { titleNames, TitleIcon, Titles } from './titles';
import { sendFile } from './send';

/** `here`: the puzzle on the board, where its rating is told and it can still count: what help would take from it */
export function YourRating({ here }: { here?: { parts: Parts; had: Help } | null }) {
  const t = useT();
  const id = React.useId();
  const on = useKeepsRating();
  const lines = useRatingHistory((s) => s.lines);
  const you = useMemo(() => ratingFrom(lines), [lines]);
  if (!on) return null;
  const { number, title, finished, missing, waiting, alone, helped } = you;
  const next = number !== null && title !== null ? wayToNext(number, title) : null;
  return (
    <section className="your-rating" aria-labelledby={id}>
      <h4 className="learn-label" id={id}>{t('Your rating')}</h4>
      <div className="your-rating-body">
        <p className="own-rating-line" aria-live="polite">
          {title !== null && (
            <span className="your-title">
              <TitleIcon title={title} />
              {softHyphens(titleNames(t)[title])}
            </span>
          )}
          <span className="own-rating-value">
            {number !== null
              ? t('about {n}', { n: points(number) })
              : waiting
              ? t('Working it out…')
              : t(missing === 1 ? '{n} puzzle to go' : '{n} puzzles to go', { n: missing })}
          </span>
        </p>
        {next && title !== null && (
          <>
            <span className="own-rating-track" aria-hidden="true">
              <span className="own-rating-bar" style={{ width: `${next.done * 100}%` }} />
            </span>
            <p className="own-rating-note">{t('{n} points to {title}', { n: points(next.points), title: titleNames(t)[title + 1] })}</p>
          </>
        )}
        <p className="own-rating-note">
          {number !== null
            ? t('Roughly how hard a puzzle you can manage. It moves slowly, it hardly ever falls, and a puzzle you leave costs nothing.')
            : waiting
            ? t('Puzzles still to be worked out: {n}', { n: waiting })
            : t('It appears once you have finished five puzzles, at any speed and with help if you like.')}
        </p>
        {number !== null && waiting > 0 && <p className="own-rating-note">{t('Puzzles still to be worked out: {n}', { n: waiting })}</p>}
        <Titles reached={title} />
        {finished > 0 && (
          <details className="own-rating-about">
            <summary>{softHyphens(t('Your best five'))}</summary>
            <dl className="best-five">
              <BestFive name={t('Without help')} best={alone} />
              <BestFive name={t('With help')} best={helped} />
            </dl>
            <p>{t('With help, a puzzle counts as the part you did yourself.')}</p>
          </details>
        )}
        <details className="own-rating-about">
          <summary>{softHyphens(t('How your rating works'))}</summary>
          <p>{t('Every puzzle you finish counts once, the first time. Without help, it counts as its sudokUI rating. Practice does not count, and neither does a puzzle whose solution you opened with Steps.')}</p>
          <p>{t('Your first ten puzzles set the number. After that, a puzzle worth more pulls it up a tenth of the way, 50 points at most. An easier one changes nothing.')}</p>
          <p>{t('It can go down a little, 20 points at most, and only when you were shown a step on a puzzle a little under your number. It is shown to the nearest 50.')}</p>
          <Prices here={here} />
          <p>{t('Help stays with a puzzle until you finish it, also when you restart it.')}</p>
          <p>{t('Your rating is kept in this browser and never sent. There is no ranking, and you can switch it off in Settings.')}</p>
          <History finished={lines.length} />
        </details>
      </div>
    </section>
  );
}

/** under the card of the puzzle on the board, with what help would take from that puzzle */
export function YourRatingHere() {
  const info = useGame((s) => s.info);
  const custom = useGame((s) => s.custom);
  const won = useGame((s) => s.won);
  // the prices tell which kinds of work a puzzle has: not while its difficulty is kept secret
  const secret = useRatingHidden() && !won;
  const on = useKeepsRating();
  const asked = on && info && !custom && !secret && countsForRating(info) ? info : null;
  const rating = useOwnRating(asked?.puzzle);
  const assisted = useGame((s) => s.assisted);
  const had = useRatingHistory((s) => asked && helpOf(s, { info: asked, assisted }));
  const parts = rating?.state === 'answered' ? rating.report.parts : null;
  return <YourRating here={parts && had && { parts, had }} />;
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

/** what help takes: from the puzzle on the board where it is known, else in words. Always all of it at once, so that nothing hints at the next step */
function Prices({ here }: { here?: { parts: Parts; had: Help } | null }) {
  const t = useT();
  if (!here) return <p>{t('Help takes the work it saved you off that one puzzle: a digit very little, a hard step the most.')}</p>;
  const { digit, simple, hard, marks, check } = prices(here.parts, here.had);
  const rows: [string, number | null][] = [
    [t('A digit'), digit],
    [t('A locked candidate or pair'), simple],
    [t('A harder step'), hard],
    [t('Candidates filled in for you'), marks],
    [t('Check'), check]
  ];
  return (
    <>
      <p>{t('What the next help would take off this puzzle, in points. The name of a step takes about half, and of a digit nothing:')}</p>
      <dl className="help-prices">
        {rows.map(([name, price]) => price !== null && (
          <div key={name}>
            <dt>{softHyphens(name)}</dt>
            <dd>{price}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

const faultLine = (t: Translator, fault: CopyFault | 'full'): string =>
  fault === 'newer'
    ? t('This copy is from a newer version of sudokUI. Update the app, then bring it in again.')
    : fault === 'damaged'
    ? t('This copy is damaged, so nothing was brought in.')
    : fault === 'full'
    ? t('The browser has no room for it, so nothing was brought in.')
    : t('This file is not a copy of a rating history.');

/** save a copy, bring one in, start over: quiet, at the very end */
function History({ finished }: { finished: number }) {
  const t = useT();
  const file = useRef<HTMLInputElement>(null);
  const [found, setFound] = useState<{ copy: Copy; finished: number; added: number } | null>(null);
  const [erase, setErase] = useState(false);
  const [said, setSaid] = useState('');
  // each question takes the focus to its Cancel, whose description it is,
  // and gives it back to the button that asked; where that one has gone
  // with the history, to the one that always stands
  const bring = useRef<HTMLButtonElement>(null);
  const over = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const askId = React.useId();
  const asking = !!found || erase;
  useLayoutEffect(() => {
    if (asking) cancel.current?.focus();
  }, [asking, found]);
  const close = (back: React.RefObject<HTMLButtonElement | null>) => {
    back.current?.focus();
    setFound(null);
    setErase(false);
  };
  const open = async (chosen: File | undefined) => {
    setFound(null);
    setErase(false);
    if (!chosen) return;
    const copy = chosen.size > COPY_BYTES ? 'large' : openCopy(await chosen.text().catch(() => ''));
    if (typeof copy === 'string') setSaid(faultLine(t, copy === 'large' ? 'other' : copy));
    else {
      setSaid('');
      setFound(copy);
    }
  };
  return (
    <div className="rating-copy">
      <div className="rating-copy-row">
        {finished > 0 && (
          <button type="button" className="learn-link" onClick={() => void sendFile(new File([ratingCopy()], `sudokui-rating-${localDateKey()}.json`, { type: 'application/json' }))}>
            {t('Save a copy')}
          </button>
        )}
        <button ref={bring} type="button" className="learn-link" onClick={() => file.current?.click()}>
          {t('Bring in a copy')}
        </button>
        {finished > 0 && (
          <button ref={over} type="button" className="learn-link" aria-expanded={erase} onClick={() => { setErase(!erase); setFound(null); setSaid(''); }}>
            {t('Start over')}
          </button>
        )}
        <input
          ref={file}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label={t('Bring in a copy')}
          onChange={(e) => {
            void open(e.target.files?.[0]);
            // the same file may be chosen again
            e.target.value = '';
          }}
        />
      </div>
      {found && (
        <div className="rating-copy-ask">
          <p id={askId}>{t('Finished puzzles in the copy: {n}. New here: {m}.', { n: found.finished, m: found.added })}</p>
          <div className="rating-copy-row">
            <button type="button" className="learn-link" onClick={() => {
              setSaid(bringIn(found.copy) ? t('Brought in.') : faultLine(t, 'full'));
              close(bring);
            }}>
              {t('Bring it in')}
            </button>
            <button ref={cancel} type="button" className="learn-link" aria-describedby={askId} onClick={() => close(bring)}>{t('Cancel')}</button>
          </div>
        </div>
      )}
      {erase && (
        <div className="rating-copy-ask">
          <p id={askId}>{t('This removes your rating and both lists from this browser. Your other records stay.')}</p>
          <div className="rating-copy-row">
            <button type="button" className="learn-link" onClick={() => { close(bring); eraseRating(); setSaid(t('Your rating starts over.')); }}>
              {t('Remove my rating')}
            </button>
            <button ref={cancel} type="button" className="learn-link" aria-describedby={askId} onClick={() => close(over)}>{t('Cancel')}</button>
          </div>
        </div>
      )}
      <p className="rating-copy-said" role="status">{said}</p>
    </div>
  );
}
