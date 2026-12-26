// The nine titles of a player's own rating, as they are drawn and named
// (docs/sudokui-rating-app.md, "Nine titles"; the rule is in
// src/personalRating/titles.ts). The drawings are Astra's. Add a chevron
// through Scout, then a curved bar through Strategist. The last three
// keep all six stripes and add a diamond, a star or a crown.
import React from 'react';
import { useT, type Translator } from '../content/i18n';
import { points } from '../content/points';
import { softHyphens } from '../content/softHyphens';
import { AMONG, CHALLENGE, TAKES, TITLE_FROM } from '../personalRating/titles';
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
export function Titles({ reached, next }: { reached: number | null; next: number | null }) {
  const t = useT();
  const names = titleNames(t);
  // Use Expert as a worked example before calibration and after Grandmaster.
  // Otherwise the rule names exactly the target on the progress bar.
  const goal = next ?? 6;
  const target = TITLE_FROM[goal];
  return (
    <>
      <div className="titles-room">
        <ol className="titles" role="list">
          {names.map((name, i) => (
            <li key={name} className={reached !== null && i <= reached ? 'title-reached' : undefined} aria-current={i === reached || undefined}>
              <span className="title-no">{i + 1}</span>
              <TitleIcon title={i} />
              <strong>{softHyphens(name)}</strong>
              <small>{i ? t('from {n}||a rating, and up', { n: points(TITLE_FROM[i]) }) : t('under {n}||a rating', { n: points(TITLE_FROM[1]) })}</small>
            </li>
          ))}
        </ol>
      </div>
      <p>{t('Your first title comes after ten qualifying solves. You keep every title you earn, even if your rating falls.')} {next !== null && t('The progress bar tracks the title you are closest to earning. It can change as older results drop out.')}</p>
      <p>{t('For {title}, only your last {window} qualifying puzzles rated {floor} or higher count. Earn at least {target} points on {needed} of them after help is deducted.', {
        title: names[goal], window: AMONG, floor: points(target - CHALLENGE), target: points(target), needed: TAKES
      })}</p>
    </>
  );
}
