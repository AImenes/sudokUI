// The advent calendar in the app (docs/advent-calendar.md): New, then
// Advent calendar, from 1 November to 31 December of the player's local
// date (src/content/season.ts, calendarOpen). It shows the 24 doors: an
// open one with its day and its HoDoKu rating, and whether it was solved on
// any device the player keeps their history on (src/state/history.ts) or is
// in progress here; a locked one (every door in November) with the day it
// opens. A door opens through
// src/ui/links.ts (startDoor), which never loses a game under way. From
// 1 January nothing of it shows (App.tsx).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Modal } from './Dialogs';
import { useT } from '../content/i18n';
import { useGame } from '../state/gameStore';
import type { GameInfo } from '../state/gameStore';
import { useProgress } from '../state/history';
import { useSettings } from '../state/settings';
import { calendarYears, doorDay, findDoor, loadAdvent } from '../content/advent';
import { DOORS, doorDate, doorOpen } from '../content/season';
import type { AdventDoor } from '../content/advent';

/** the doors, 1 to 24 */
const ALL = Array.from({ length: DOORS }, (_, i) => i + 1);

export function AdventDialog({ today, onClose, onDoor }: { today: string; onClose: () => void; onDoor: (year: number, door: number) => void }) {
  const t = useT();
  const year = Number(today.slice(0, 4));
  // the published doors, for their ratings: undefined while they load, null when they cannot be had
  const [doors, setDoors] = useState<AdventDoor[] | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void loadAdvent().then((list) => live && setDoors(list));
    return () => {
      live = false;
    };
  }, []);
  const current = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    // Wait for the ratings to size the rows. Leave the introduction in
    // view whenever today's door already fits, and respect manual scroll.
    const button = current.current;
    const dialog = button?.closest('.advent-dialog');
    if (doors === undefined || !button || !dialog || dialog.scrollTop) return;
    const below = button.getBoundingClientRect().bottom - dialog.getBoundingClientRect().bottom;
    if (below > 0) dialog.scrollTop = below + 12;
  }, [doors, today]);
  // here, or on another device that a copy came from
  const { doors: opened } = useProgress();
  // "Hide difficulty while playing": a door tells its level once it is solved
  const hideRating = useSettings((s) => s.hideRating);
  // a door game on the board, in the slot, or behind a puzzle being typed in
  const held = useGame((s) =>
    [s.custom ? s.customBackup?.info : s.info, s.setAside?.custom ? s.setAside.customBackup?.info : s.setAside?.info]
      .filter((info): info is GameInfo => !!info?.adventDoor && info.adventYear === year)
      .map((info) => info.adventDoor!)
      .join(',')
  );
  const inProgress = new Set(held.split(',').filter(Boolean).map(Number));
  // this December's doors not in the published file (a build from an
  // earlier year): nothing to open, said plainly, not as a lost connection
  const unpublished = !!doors && !calendarYears(doors).includes(year);

  return (
    <Modal title={t('Advent calendar')} onClose={onClose} className="advent-dialog">
      <div className="advent-year">{year}</div>
      <p className="dialog-note">
        {t('A door a day from 1 to 24 December, the same puzzle for everyone. Door 1 is very easy, and the doors get harder through the month; the last ones ask for more than singles.')}
      </p>
      <ul className="advent-doors">
        {ALL.map((door) => {
          const date = doorDate(year, door);
          // the long day for the name a screen reader reads, the short one on the door
          const day = doorDay(date, t.locale);
          const short = doorDay(date, t.locale, 'short');
          // a door still to come is there to reach and read, in its
          // order, by Tab and by a screen reader: it says when it opens,
          // and pressing it does nothing
          if (!doorOpen(year, door, today) || unpublished) {
            const label = unpublished && doorOpen(year, door, today) ? t('Door {door}, {date}', { door, date: day }) : t('Door {door}, opens on {date}', { door, date: day });
            return (
              <li key={door}>
                <button className="advent-door locked" aria-disabled="true" aria-label={label}>
                  <strong>{door}</strong>
                  <span className="advent-date">{short}</span>
                  <svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <path d="M5 7V5a3 3 0 0 1 6 0v2" />
                    <rect x="3.5" y="7" width="9" height="7" rx="1.5" />
                  </svg>
                </button>
              </li>
            );
          }
          const found = doors ? findDoor(doors, year, door) : undefined;
          const solved = opened.includes(`${year}-${door}`);
          const state = solved ? t('solved||a door of the advent calendar') : inProgress.has(door) ? t('in progress||a door of the advent calendar') : '';
          const told = found && (solved || !hideRating) ? found : undefined;
          const rating = told ? t('{level} (HoDoKu {score})', { level: t.level(told.level), score: told.score }) : '';
          // on the door, the level, HoDoKu's name and its number on a line
          // each, on every door alike, so no row is taller for a longer
          // level's name or a fourth digit. The number says whose it is:
          // sudokUI has a rating of its own too, and the doors keep HoDoKu's
          return (
            <li key={door}>
              <button
                className={`advent-door${solved ? ' solved' : ''}${date === today ? ' today' : ''}`}
                ref={date === today ? current : undefined}
                aria-current={date === today ? 'date' : undefined}
                onClick={() => onDoor(year, door)}
                aria-label={[t('Door {door}, {date}', { door, date: day }), rating, state].filter(Boolean).join(', ')}
              >
                <strong>
                  {door}
                  {solved ? ' ✓' : ''}
                </strong>
                <span className="advent-date">{short}</span>
                {told && (
                  <span className="advent-rating">
                    <span>{t.level(told.level)}</span>
                    <span>
                      <small>HoDoKu</small> <b>{told.score}</b>
                    </span>
                  </span>
                )}
                {!solved && state && <span className="advent-state">{state}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {doors === null && <p className="dialog-note">{t('The doors’ ratings could not be loaded. Check the connection and try again')}</p>}
      {unpublished && <p className="dialog-note">{t('The doors of the {year} advent calendar are not ready yet', { year })}</p>}
      <p className="dialog-note">
        {t('A time without help counts in everyone’s times on its door’s day and up to a week late, until 31 December, if you send it from the win screen.')}
      </p>
    </Modal>
  );
}
