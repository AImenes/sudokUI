// The two ways to ask for a sudokUI puzzle in New. A manual aim can
// search for up to a minute, and offers the closest match when that ends
// or the player stops it. Its rating is told, also where the difficulty is
// hidden while playing, as HoDoKu's dial does (AimFind.tsx): the player has
// asked for a number, and Play this one cannot be judged without it. A
// personal challenge must clear the player's rating and never shows a
// candidate, its level or how to solve it.
import React, { useEffect, useRef, useState } from 'react';
import type { PoolEntry } from '../engine/worker';
import type { EffortMatch } from '../state/effortSearch';
import { stillAsked, useGame, whileChosen } from '../state/gameStore';
import { play, usePlay } from '../state/play';
import { useYourRating } from '../state/ratingHistory';
import { useT } from '../content/i18n';
import { heldDots, softHyphens } from '../content/softHyphens';
import { effortScale, effortWindow, stretchTarget } from './aim';
import { useFindButton, type BeginSearch } from './AimFind';
import './aimEffort.css';

type Props = { begin?: BeginSearch; onPlay: (entry: PoolEntry, challenge?: string) => void };
type Search = Props & { target: number; above?: number };

function useEffort({ target, above, onPlay, begin }: Search) {
  const t = useT();
  const run = useRef<{ end: AbortController; stopped: boolean }>();
  const [status, setStatus] = useState<'searching' | 'failed' | 'stopped' | EffortMatch | null>(null);
  const cancel = () => {
    run.current?.end.abort();
    run.current = undefined;
    setStatus(null);
  };
  useEffect(() => cancel, [target, above]);

  const find = async () => {
    begin?.(() => { if (run.current) cancel(); });
    const one = { end: new AbortController(), stopped: false };
    const { signal } = one.end;
    const stopped = () => one.stopped;
    // A link or another load can arrive even while the menu is open.
    // Reserve a turn before the lazy import, just as for an import by URL.
    const wanted = stillAsked(useGame.getState, () => run.current === one);
    run.current = one;
    setStatus('searching');
    const search = import('../state/effortSearch').then(({ findEffort }) => wanted() ? findEffort({ target, above, signal, stopped }) : null);
    const match = await whileChosen(search.catch(() => null), () => wanted() && !one.stopped);
    if (run.current !== one) return;
    if (!wanted()) return cancel();
    run.current = undefined;
    if (!match) return setStatus(one.stopped ? 'stopped' : 'failed');
    const { from, to } = effortWindow(target);
    // After Stop no game starts by itself, however good the match.
    if (above === undefined && (one.stopped || match.rating < from || match.rating > to)) return setStatus(match);
    setStatus(null);
    const challenge = above === undefined ? undefined : match.rating >= effortScale.top
      ? `${effortScale.top}+`
      : `${match.estimate ? '~' : ''}${match.rating}`;
    onPlay(match.entry, challenge);
  };
  const stop = () => {
    const one = run.current;
    if (above !== undefined || !one) cancel();
    else {
      one.stopped = true;
      one.end.abort();
    }
    setStatus('stopped');
  };
  const searching = status === 'searching';
  // The dial's search is long, so it does not go on where nobody sees it.
  // The closest so far waits for the player to come back. Nor does it behind
  // the cover, once another window has taken the play: it could start nothing.
  useEffect(() => {
    if (!searching || above !== undefined) return;
    return usePlay.subscribe(({ hidden }) => { if (run.current && (hidden || !play.acts())) stop(); });
  }, [searching, above]);
  const closest = typeof status === 'object' ? status : null;
  const line = searching
    ? t('Searching for a matching puzzle')
    : status === 'failed' ? t('No puzzle could be found this time. Please try again')
    : status === 'stopped' ? t('Stopped||a search') : '';
  const click = useFindButton(searching, find, stop);
  return { searching, closest, line, click };
}

export function EffortFind(props: Props & { target: number }) {
  const t = useT();
  const { searching, closest, line, click } = useEffort(props);
  const match = closest && heldDots(
    t('Closest match · sudokUI {rating}', {
      rating: closest.rating >= effortScale.top ? t('{n} or more', { n: effortScale.top })
        : closest.estimate ? t('about {n}', { n: closest.rating }) : closest.rating
    })
  );
  return (
    <div className="aim-go">
      <button className={`aim-find${searching ? ' stop' : ''}`} onClick={click}>
        {searching ? t('Stop||a search') : t('Find a puzzle')}
      </button>
      {(line || closest) && (
        <div className="aim-found">
          <p className="aim-status" role="status">{softHyphens(match ?? line)}</p>
          {closest && (
            <button className="aim-play" onClick={() => {
              props.begin?.();
              props.onPlay(closest.entry);
            }}>
              {t('Play this one')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function StretchRating(props: Props) {
  const you = useYourRating();
  if (!you || you.number === null) return null;
  const target = stretchTarget(you.number, you.waiting);
  return target === null ? null : <Challenge {...props} target={target} above={you.number} />;
}

function Challenge(props: Search) {
  const t = useT();
  const { searching, line, click } = useEffort(props);
  return (
    <>
      <button className="new-stretch" onClick={click}>
        <svg className="stretch-mark" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M3 24 12 9l4.5 7.5L20 11l9 13H3Z" />
          <path d="M8 16 11 17 13 15 16.5 16.5M12 9V3h7l-2 2 2 2h-7" />
        </svg>
        <span className="stretch-text">
          <strong>{searching ? t('Stop||a search') : t('Challenge me')}</strong>
          <span>{softHyphens(searching ? line : t('Just above my sudokUI rating'))}</span>
        </span>
        <svg className="stretch-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          {searching ? <rect x="5" y="5" width="10" height="10" rx="2" /> : <path d="m8 5 5 5-5 5" />}
        </svg>
      </button>
      {line && <p className={searching ? 'sr-only' : 'new-note'} role="status">{softHyphens(line)}</p>}
    </>
  );
}
