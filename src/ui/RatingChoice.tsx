// Settings, Playing: whose rating stands beside the level, chosen by the
// two marks (the owner's asking of 24 December 2026). sudokUI's own is to
// the left, and HoDoKu's is the default until the owner says otherwise
// (state/settings.ts, ratingShown). The words under the question mark say
// what the choice changes and what it leaves alone.
import React, { useState } from 'react';
import { useT } from '../content/i18n';
import { softHyphens } from '../content/softHyphens';
import { useSettings } from '../state/settings';
import { useShowsOwnRating } from '../state/playerRating';
import { HodokuMark } from './HodokuMark';
import { HelpQuestion } from './HelpQuestion';
import { SplitS } from './SplitS';

export function RatingChoice() {
  const t = useT();
  const set = useSettings((s) => s.set);
  const own = useShowsOwnRating();
  const [explained, setExplained] = useState(false);
  const name = t('Puzzle rating||the setting: whose number is shown');
  return (
    <div className="setting-row stack choice-row" role="group" aria-label={name}>
      <div className="setting-text hint-order-heading">
        <span>{softHyphens(name)}</span>
        <HelpQuestion label={t('About the two ratings')} expanded={explained} controls="rating-choice-note" onClick={() => setExplained(!explained)} />
      </div>
      <div className="pref-grid rating-choice">
        {(['sudokui', 'hodoku'] as const).map((choice) => (
          <button key={choice} aria-pressed={own === (choice === 'sudokui')} onClick={() => set({ ratingShown: choice })}>
            {choice === 'sudokui' ? <SplitS /> : <HodokuMark />}
            <span>{choice === 'sudokui' ? t('sudokUI (preview)') : 'HoDoKu'}</span>
          </button>
        ))}
      </div>
      <div id="rating-choice-note" className="hint-engine-note" hidden={!explained}>
        <dl>
          <dt>sudokUI</dt>
          <dd>
            {t(
              'Estimates the effort of solving a puzzle. A higher number means more work. Your speed plays no part. This preview still needs testing with new players.'
            )}
          </dd>
          <dt>HoDoKu</dt>
          <dd>{t('Adds up a price for every step of a solution. The levels come from this rating.')}</dd>
          <dt>{t('What the choice changes')}</dt>
          <dd>
            {t(
              'The number beside the level, in the browser tab and when you win. On a small screen H means HoDoKu, and sudokUI’s number has no H. The gauge at the top belongs to HoDoKu, so it shows only beside HoDoKu’s number. In Import, sudokUI’s number is added and HoDoKu’s stays.'
            )}{' '}
            {t('Your personal rating and its titles show with sudokUI’s number. Puzzles you finish with HoDoKu chosen count too.')}
          </dd>
          <dt>{t('What stays the same')}</dt>
          <dd>{t('Levels, records, links and pictures follow HoDoKu whatever you choose, and a hidden difficulty stays hidden while you play. You can switch back at any time, and nothing is lost.')}</dd>
        </dl>
        <p>
          {t('Each number is on a scale of its own, so do not compare one with another.')}{' '}
          {t('With sudokUI chosen, a tap on the number shows the SE rating and HoDoKu’s too.')}
        </p>
      </div>
    </div>
  );
}
