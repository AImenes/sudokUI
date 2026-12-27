// "Find a puzzle", the search of New game's "Aim for a rating"
// (AimForRating.tsx, docs/new-game.md): a puzzle of the level aimed at, or
// of any, rated within ten of the aim, or within 2% of it above 500
// (src/engine/aim.ts, aimWithin; src/state/aimSearch.ts). While it
// runs the part says that it is searching and how many puzzles it has
// tried, and from the first candidate on the closest so far, which may be
// played; a hit starts the game at once; after a minute without one the
// search stops by itself and offers the closest. Another aim, and the
// menu closing, end it.
//
// The one button is Find a puzzle and then Stop, in the same place: the
// second half of a double click or a double tap on Find is not a wish to
// stop, and does nothing (send.ts, secondHalf).
import React, { useEffect, useRef, useState } from 'react';
import { Aim, aimWithin, judged } from '../engine/aim';
import type { PoolEntry } from '../engine/worker';
import { useT } from '../content/i18n';
import { searchAim, AimSearch, AimSearchState } from '../state/aimSearch';
import { useGame } from '../state/gameStore';
import { dropPooled } from '../state/pools';
import { figure } from './aim';
import { secondHalf, Press } from './send';

export type BeginSearch = (cancel?: () => void) => void;

/** Only the latest press in New may play a result. Choosing another game
 * usually closes New. A question about which to keep leaves it open. */
export function useNewSearch(): BeginSearch {
  const active = useRef<() => void>();
  useEffect(() => useGame.subscribe((now, before) => {
    if ((now.keepAsk && !before.keepAsk) || now.info !== before.info || now.setAside !== before.setAside || now.customBackup !== before.customBackup) active.current?.();
  }), []);
  return (cancel) => {
    active.current?.();
    active.current = cancel;
  };
}

/** Stop replaces Find in place. The second half of a double tap still
 * belongs to Find, even if the search has already started. */
export function useFindButton(searching: boolean, find: () => void, stop: () => void) {
  const found = useRef<Press>({ at: -Infinity, count: 0 });
  return (e: React.MouseEvent) => {
    const click = { timeStamp: e.nativeEvent.timeStamp, detail: e.detail };
    if (searching) {
      if (!secondHalf(found.current, click, e.detail === 0)) stop();
      return;
    }
    found.current = { at: click.timeStamp, count: click.detail };
    find();
  };
}

/** the search, tied to the aim and to the part's life */
function useAimSearch(aim: Aim, onPlay: (entry: PoolEntry) => void, begin?: BeginSearch) {
  const [state, setState] = useState<AimSearchState | null>(null);
  const run = useRef<AimSearch | null>(null);
  const reset = () => {
    run.current?.cancel();
    run.current = null;
    setState(null);
  };
  // another aim: whatever was being searched for is the last aim's, and over; so it is when the menu closes
  useEffect(() => reset, [aim.level, aim.rating]);
  return {
    state,
    find: () => {
      let pending = true;
      begin?.(() => { if (pending) reset(); });
      reset();
      run.current = searchAim(aim, {
        state: (next) => {
          pending = next.phase === 'searching';
          setState(next);
        },
        // the search is over, and the part back at its start: the menu
        // stays when the player keeps the games they have (startFound)
        hit: (entry) => {
          pending = false;
          setState(null);
          onPlay(entry);
        }
      });
    },
    stop: () => run.current?.stop(),
    /** the closest so far, played: it leaves the pools it was filed in */
    playClosest: () => {
      const closest = state?.closest;
      if (!closest) return;
      // (stopped, not forgotten: it stays on offer when the player is asked which game to keep, and keeps things as they are)
      run.current?.stop();
      begin?.();
      dropPooled(closest.puzzle);
      onPlay(closest);
    }
  };
}

/** a level and its rating as one word of a line: the two never part at the line's end, the rating alone on the next */
const bound = (line: string) => line.replace(/ · /g, '\u00a0·\u00a0');

/** the button that starts and stops the search, and what the search has to say */
export function AimFind({ aim, onPlay, begin }: { aim: Aim; onPlay: (entry: PoolEntry) => void; begin?: BeginSearch }) {
  const t = useT();
  const search = useAimSearch(aim, onPlay, begin);
  const s = search.state;
  const searching = s?.phase === 'searching';
  const click = useFindButton(searching, search.find, search.stop);
  const near = s?.closest ? judged(s.closest) : null;
  const closest = near ? { level: t.level(near.level), rating: near.score } : null;
  const status = !s
    ? ''
    : searching
      ? closest
        ? t('Closest so far: {level} · {rating}', closest)
        : t('Searching for a matching puzzle')
      : s.phase === 'failed' || !closest
        ? s.phase === 'stopped'
          ? t('Stopped||a search')
          : t('No puzzle could be found this time. Please try again')
        : s.phase === 'timeout'
          ? t('Nothing within {within} of {aim} after a minute. The closest: {level} · {rating}', { within: aimWithin(s.aim.rating), aim: figure(s.aim.rating), ...closest })
          : t('Stopped. The closest: {level} · {rating}', closest);

  return (
    <div className="aim-go">
      <button className={`aim-find${searching ? ' stop' : ''}`} onClick={click}>
        {searching ? t('Stop||a search') : t('Find a puzzle')}
      </button>
      {s && (
        <div className="aim-found">
          <p className="aim-status">
            <span role="status">{bound(status)}</span>
            {searching && <span className="aim-tried">{s.tried === 1 ? t('1 puzzle tried') : t('{n} puzzles tried', { n: s.tried })}</span>}
          </p>
          {closest && s.phase !== 'failed' && (
            <button className="aim-play" onClick={search.playClosest}>
              {t('Play this one')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
