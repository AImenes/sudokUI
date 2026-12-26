// The nine titles of a player's own rating, as they are drawn and named
// (docs/sudokui-rating-app.md, "Nine titles"; the rule is in
// src/personalRating/titles.ts). The drawings are Astra's. Add a chevron
// through Scout, then a curved bar through Strategist. The last three
// keep all six stripes and add a diamond, a star or a crown.
import React from 'react';
import { useT, type Translator } from '../content/i18n';
import { points } from '../content/points';
import { softHyphens } from '../content/softHyphens';
import { TITLE_FROM } from '../personalRating/titles';
import novice from './icons/title-novice.svg?raw';
import apprentice from './icons/title-apprentice.svg?raw';
import scout from './icons/title-scout.svg?raw';
import knight from './icons/title-knight.svg?raw';
import tactician from './icons/title-tactician.svg?raw';
import strategist from './icons/title-strategist.svg?raw';
import expert from './icons/title-expert.svg?raw';
import master from './icons/title-master.svg?raw';
import grandmaster from './icons/title-grandmaster.svg?raw';

const DRAWINGS = [novice, apprentice, scout, knight, tactician, strategist, expert, master, grandmaster];

/** their names, in the order of TITLE_FROM */
export const titleNames = (t: Translator): string[] => [
  t('Novice||a title: 1 of 9'),
  t('Apprentice||a title: 2 of 9'),
  t('Scout||a title: 3 of 9'),
  t('Knight||a title: 4 of 9'),
  t('Tactician||a title: 5 of 9'),
  t('Strategist||a title: 6 of 9'),
  t('Expert||a title: 7 of 9'),
  t('Master||a title: 8 of 9'),
  t('Grandmaster||a title: 9 of 9')
];

/** beside its name, which says it all: nothing for a screen reader */
export const TitleIcon = ({ title }: { title: number }) => <span className="title-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: DRAWINGS[title] }} />;

/** all nine: three by three as in a sudoku box, or a list where there is no room for that (menus.css) */
export function Titles({ reached }: { reached: number | null }) {
  const t = useT();
  return (
    <>
      <div className="titles-room">
        <ol className="titles" role="list">
          {titleNames(t).map((name, i) => (
            <li key={name} className={reached !== null && i <= reached ? 'title-reached' : undefined} aria-current={i === reached || undefined}>
              <span className="title-no">{i + 1}</span>
              <TitleIcon title={i} />
              <strong>{softHyphens(name)}</strong>
              <small>{i ? t('from {n}||a rating, and up', { n: points(TITLE_FROM[i]) }) : t('under {n}||a rating', { n: points(TITLE_FROM[1]) })}</small>
            </li>
          ))}
        </ol>
      </div>
      <p>{t('A title takes five puzzles that counted for that much, among your last twenty rated at most 400 under it. Easier ones take no place among the twenty. With help, a puzzle counts as the part you did yourself.')} {t('Your first title comes with your rating, after ten puzzles.')}</p>
      <p>{t('A title marks how far you have come, not where you stand among others. Once you have reached it, it is yours to keep. Your rating moves in small steps, up and down, and a title takes five puzzles, so the two may say different things.')}</p>
    </>
  );
}
