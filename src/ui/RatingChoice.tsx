// Settings, Ratings: whose rating stands beside the level, chosen by the
// two marks (the owner's asking of 24 December 2026). sudokUI's own is to
// the left, and HoDoKu's is the default until the owner says otherwise
// (state/settings.ts, ratingShown). The words under the question mark say
// what the choice changes and what it leaves alone.
import React, { useState } from 'react';
import { langRoot, useT } from '../content/i18n';
import { nameIfBroken, softHyphens } from '../content/softHyphens';
import { OUR_RATING_URL } from '../content/staticRoutes';
import { useSettings, showsYourRating, choosePuzzleRating } from '../state/settings';
import { useShowsOwnRating } from '../state/playerRating';
import { useGame } from '../state/gameStore';
import { HeaderSample } from './Appearance';
import { Toggle } from './Toggle';
import { HodokuMark } from './HodokuMark';
import { HelpQuestion } from './HelpQuestion';
import { SplitS } from './SplitS';

// The same controls in Settings and in You. You can sit over Settings,
// so the two help disclosures need independent IDs.
function RatingChoice({ note }: { note: string }) {
  const t = useT();
  const own = useShowsOwnRating();
  const [explained, setExplained] = useState(false);
  const name = t('Puzzle rating||the setting: whose number is shown');
  return (
    <div className="setting-row stack choice-row" role="group" aria-label={name}>
      <div className="setting-text hint-order-heading">
        <span>{softHyphens(name)}</span>
        <HelpQuestion label={t('About the two ratings')} expanded={explained} controls={note} onClick={() => setExplained(!explained)} />
      </div>
      <div className="pref-grid rating-choice">
        {(['sudokui', 'hodoku'] as const).map((choice) => (
          <button
            key={choice}
            aria-label={choice === 'sudokui' ? t('sudokUI (preview)') : 'HoDoKu'}
            aria-describedby={`${note}-${choice}`}
            aria-pressed={own === (choice === 'sudokui')}
            onClick={() => choosePuzzleRating(choice)}
          >
            {choice === 'sudokui' ? <SplitS /> : <HodokuMark />}
            <span>{choice === 'sudokui' ? t('sudokUI (preview)') : 'HoDoKu'}</span>
            <small id={`${note}-${choice}`}>{softHyphens(choice === 'sudokui' ? t('Estimated effort') : t('Total step cost'))}</small>
          </button>
        ))}
      </div>
      <small className="rating-stays">{softHyphens(t('HoDoKu sets the level. Your choice leaves hints and records unchanged.'))}</small>
      <p className="dialog-note">
        <a href={`${langRoot(t.lang)}${OUR_RATING_URL.slice(1)}`} target="_blank" rel="noopener" aria-label={nameIfBroken(t('How the sudokUI rating works'))}>
          {softHyphens(t('How the sudokUI rating works'))}
        </a>
      </p>
      <div id={note} className="hint-engine-note" hidden={!explained}>
        <dl>
          <dt>sudokUI</dt>
          <dd>
            {t(
              'Estimates the effort of solving a puzzle. A higher number means more work. Your speed plays no part. This preview still needs testing with new players.'
            )}
          </dd>
          <dt>HoDoKu</dt>
          <dd>{t('Adds up the points for each step. The total and the hardest technique determine the level.')}</dd>
          <dt>{t('What the choice changes')}</dt>
          <dd>
            {t(
              'Your choice sets the number on the board, in the browser tab, at the finish and on the dial in New. On a small screen H marks HoDoKu. Only HoDoKu has a gauge in the top bar. Import always shows HoDoKu and adds sudokUI when selected.'
            )}{' '}
            {t('Your personal rating always uses sudokUI. You can turn it on with either puzzle rating.')}
          </dd>
          <dt>{t('What stays the same')}</dt>
          <dd>{t('Levels, records, links and pictures follow HoDoKu whatever you choose, and a hidden difficulty stays hidden while you play. You can switch back at any time, and nothing is lost.')}</dd>
        </dl>
        <p>
          {t('Each number is on a scale of its own, so do not compare one with another.')}{' '}
          {t('Tap the number on the board to compare all three ratings or switch the one you see.')}
        </p>
      </div>
    </div>
  );
}

export function ProgressToggle() {
  const t = useT();
  const shown = useSettings((s) => s.showProgress);
  const set = useSettings((s) => s.set);
  return (
    <Toggle
      label={t('Show my progress')}
      hint={t('Turn off to hide titles, records and streaks. New results still save here.')}
      value={shown}
      onChange={(v) => set({ showProgress: v })}
    />
  );
}

export function TitleToggle() {
  const t = useT();
  const s = useSettings();
  const enabled = showsYourRating(s);
  return (
    <Toggle
      label={t('Show my title in the top bar')}
      hint={!s.showProgress
        ? t('Turn on Show my progress first.')
        : enabled
          ? t('Once you earn a title, its badge opens You. It appears when there’s room beside the timer.')
          : t('Available with Personal rating in Ratings.')}
      sub
      disabled={!enabled}
      value={enabled && s.titleInBar}
      onChange={(v) => s.set({ titleInBar: v })}
    />
  );
}

export function RatingPreferences({ inYou = false, children }: { inYou?: boolean; children?: React.ReactNode }) {
  const s = useSettings();
  const own = useShowsOwnRating();
  const secret = useGame((g) => !!g.info?.secret);
  const reveal = useGame((g) => g.revealRating);
  const t = useT();
  const personal = showsYourRating(s);
  const progress = (
    <>
      <ProgressToggle />
      <Toggle
        label={t('Personal rating')}
        hint={
          !s.showProgress
            ? t('Turn on Show my progress to see your rating.')
            : t('A rating and a title of your own, from the puzzles you finish. It works with either puzzle rating and stays on this device.')
        }
        disabled={!s.showProgress}
        sub
        value={personal}
        onChange={(v) => s.set({ personalRating: v, personalAlongside: v })}
      />
      {children}
      {personal && <TitleToggle />}
    </>
  );
  return (
    <div className="rating-preferences">
      {inYou && progress}
      <RatingChoice note={inYou ? 'you-rating-choice-note' : 'rating-choice-note'} />
      <HeaderSample hidden={s.hideRating || secret} />
      <Toggle
        label={t('Dotted line under the rating')}
        hint={t('Without the line, you can still tap the number to compare ratings.')}
        value={s.scoreLine}
        onChange={(v) => s.set({ scoreLine: v })}
      />
      <Toggle
        label={t('Show rating gauge')}
        hint={own ? t('The gauge uses the HoDoKu scale.') : t('Appears after the rating when there is room')}
        disabled={own}
        value={!own && s.showGauge}
        onChange={(v) => s.set({ showGauge: v })}
      />
      <Toggle
        label={t('Hide difficulty while playing')}
        hint={t(
          "See the level and rating at the finish. For one game, choose “{surprise}” in {newGame}.",
          { surprise: t('Surprise me'), newGame: t('New game') }
        )}
        value={s.hideRating || secret}
        onChange={(v) => {
          s.set({ hideRating: v });
          if (!v) reveal();
        }}
      />
      {!inYou && progress}
    </div>
  );
}
