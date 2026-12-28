// You (docs/you.md): the one home of the player's own progress. A dialog
// over whatever opened it, with a first page that says it all in short and
// a page for each part: the rating and its titles, the best five, the record
// by level, the daily puzzles, the S puzzles, the techniques found, a copy of
// it all to keep or bring in, and what is shown of it. Everything here is
// worked out from what the device keeps (src/state/history.ts); hidden, it
// is kept all the same. There is no account, no ranking and no arrow.
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useT, type Translator } from '../content/i18n';
import { localDateKey, dateOfKey } from '../content/dailies';
import { DOORS } from '../content/season';
import { points } from '../content/points';
import { softHyphens, switchHyphens } from '../content/softHyphens';
import { LEVELS, TECHS, type Tech } from '../engine/ratings';
import { COPY_BYTES, type CopyFault } from '../progress/copy';
import { keepHelp } from '../state/gameStore';
import { bringIn, historyCopy, keepCopy, openCopy, solvesOf, takeOut, useCanTakeOut, useCopyPreview, useProgress, type FoundCopy, type Gain, type Progress } from '../state/history';
import { LOGO_COUNT, logoKey } from '../content/logoPuzzles';
import { useShowsOwnRating } from '../state/playerRating';
import { tryAgain, useRatingHistory, useYourRating, type YourRating } from '../state/ratingHistory';
import type { Written } from '../state/savesTogether';
import { useSettings } from '../state/settings';
import { dailyStreak } from '../state/stats';
import { closeYou, useYou, type YouPage } from '../state/you';
import { SplitS } from './SplitS';
import { Modal } from './Dialogs';
import { headingWords, nameIfHeadingBroken } from './headingWords';
import { Records } from './Records';
import { canShareFile, saveFile, sendFile, type Sent } from './send';
import { ProgressToggle, RatingPreferences, TitleToggle } from './RatingChoice';
import { Titles } from './titles';
import { TOLD_FROM } from '../personalRating/number';
import { useToday } from './useToday';
import { BestFives, HowItWorks, Next, RatingHead, RatingMoved, RatingNote, ratingWord, StartOver } from './YourRating';

const icons = {
  five: 'M7 4h10v4c0 4-2 6-5 6s-5-2-5-6ZM7 5H3c0 4 1 6 4 6M17 5h4c0 4-1 6-4 6M12 14v5M8 20h8',
  records: 'M5 20v-7h3v7M10.500 20V9h3v11M16 20V4h3v16M3 20h18',
  daily: 'M4 5h16v15H4ZM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  finds: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  copy: 'M4 8h15M16 4l4 4-4 4M20 16H5M8 12l-4 4 4 4',
  options: 'M3 8h7M16 8h5M3 16h4M13 16h8M16 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M13 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  save: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  bring: 'M12 15V3M7 8l5-5 5 5M4 15v5h16v-5',
  back: 'M15 5l-7 7 7 7'
};
const Icon = ({ name }: { name: keyof typeof icons }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={icons[name]} />
  </svg>
);

const titleOf = (t: Translator, page: YouPage): string =>
  ({
    home: t('You||the page with your own progress'),
    ratings: t('Ratings'),
    rating: t('Your rating'),
    five: t('Your best five'),
    records: t('Records by level'),
    daily: t('Daily puzzles'),
    s: t('S collection'),
    finds: t('Your techniques'),
    copy: t('Back up and restore'),
    found: t('Bring in a copy'),
    options: t('What is shown')
  })[page];

/** the techniques the player has used, in the solver's order */
const findsOf = (techs: Progress['techs']) =>
  (Object.keys(TECHS) as Tech[]).filter((tech) => techs[tech]?.unaided || techs[tech]?.hinted).sort((a, b) => TECHS[a].index - TECHS[b].index);

export function You({ first }: { first: YouPage }) {
  const t = useT();
  const shows = useSettings((s) => s.showProgress);
  const progress = useProgress();
  const you = useYourRating();
  // the pages gone through, the one shown last
  const [way, setWay] = useState<YouPage[]>([first]);
  const [found, setFound] = useState<FoundCopy | null>(null);
  /**
   * The page that stands for one asked for, worked out as it is drawn: with
   * the progress hidden (here, or in another tab) only the switches and the
   * copies are left, and without a rating of the player's own its two pages
   * are not there
   */
  const stands = (page: YouPage): YouPage => {
    if (page === 'found' && !found) return 'copy';
    if (page === 'copy' || page === 'found' || page === 'options' || page === 'ratings') return page;
    if (!shows) return 'options';
    return (page === 'rating' || page === 'five') && !you ? 'home' : page;
  };
  const page = stands(way[way.length - 1]);
  const panel = useRef<HTMLDivElement>(null);
  /** where each page left behind was scrolled to, and what was pressed on it */
  const left = useRef<{ top: number; key: string | null }[]>([]);
  const cameBack = useRef<{ top: number; key: string | null } | null>(null);

  const go = (to: YouPage) => {
    const pressed = document.activeElement?.closest<HTMLElement>('[data-to]');
    left.current.push({ top: panel.current?.scrollTop ?? 0, key: pressed?.dataset.to ?? null });
    setWay([...way, to]);
  };
  // back to the page before, or to the first one from a page opened straight from elsewhere
  const back = () => {
    cameBack.current = left.current.pop() ?? { top: 0, key: page };
    setWay(way.length > 1 ? way.slice(0, -1) : ['home']);
  };
  const before = way.length > 1 ? stands(way[way.length - 2]) : stands('home');
  const onEscape = () => {
    if (way.length < 2 || before === page) return false;
    back();
    return true;
  };

  const opened = useRef(false);
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    // (the dialog itself has the focus as it opens: its name is what a screen reader says first)
    if (!opened.current) return void (opened.current = true);
    const came = cameBack.current;
    cameBack.current = null;
    el.scrollTop = came?.top ?? 0;
    const row = came?.key && el.parentElement?.querySelector<HTMLElement>(`[data-to="${came.key}"]`);
    // When the player just enabled a rating, the invitation is now their card.
    const card = came?.key === 'ratings' && page === 'home' && el.querySelector<HTMLElement>('[data-to="rating"]');
    (row || card || el).focus({ preventScroll: true });
  }, [page]);
  // a puzzle that could not be worked out has another try each time the player comes to look
  React.useEffect(tryAgain, []);
  // a copy brought in stays once You closes, and help that came with it counts for the game on the board
  React.useEffect(
    () => () => {
      keepCopy();
      keepHelp();
    },
    []
  );

  const title = titleOf(t, page);
  return (
    <Modal
      title={titleOf(t, 'home')}
      className="settings-dialog you-dialog"
      onClose={closeYou}
      onEscape={onEscape}
      header={
        <>
          {before !== page && (
            <button type="button" className="pref-back" onClick={back} aria-label={titleOf(t, before)}>
              <Icon name="back" />
            </button>
          )}
          <h3>{headingWords(title)}</h3>
          {page === 'home' && (
            <button type="button" className="pref-back" data-to="options" onClick={() => go('options')} aria-label={titleOf(t, 'options')} title={titleOf(t, 'options')}>
              <Icon name="options" />
            </button>
          )}
          <button type="button" className="close-btn pref-done" onClick={closeYou}>{t('Done')}</button>
        </>
      }
    >
      {/* (tabbed to, it scrolls with the keys: a page of figures has nothing else in it to stand on) */}
      <div className="you-panel" ref={panel} tabIndex={0} role="region" aria-label={title} data-page={page}>
        {page === 'home' && <Home progress={progress} you={you} go={go} />}
        {page === 'ratings' && (
          <RatingPreferences inYou>
            {you && (
              <button type="button" className="you-rating-link" data-to="rating" onClick={() => go('rating')}>
                <span>{headingWords(titleOf(t, 'rating'))}</span>
                <strong>{ratingWord(t, you)}</strong>
                <Next />
              </button>
            )}
          </RatingPreferences>
        )}
        {page === 'rating' && you && <Rating you={you} progress={progress} />}
        {page === 'five' && you && <BestFives you={you} />}
        {page === 'records' && (Object.keys(progress.bands).length ? <Records bands={progress.bands} /> : <Nothing />)}
        {page === 'daily' && <Daily progress={progress} />}
        {page === 's' && <SCollection records={progress.logoRecords} />}
        {page === 'finds' && <Finds techs={progress.techs} />}
        {page === 'copy' && <Copies found={(copy) => { setFound(copy); go('found'); }} />}
        {page === 'found' && found && <Found found={found} cancel={back} />}
        {page === 'options' && <Options go={go} />}
      </div>
      {(page === 'home' || (page === 'options' && !shows)) && (
        <button type="button" className="you-foot" data-to="copy" aria-label={nameIfHeadingBroken(titleOf(t, 'copy'))} onClick={() => go('copy')}>
          <Icon name="copy" />
          <span>{headingWords(titleOf(t, 'copy'))}</span>
        </button>
      )}
    </Modal>
  );
}

/** the dialog, while it is open */
export function YouOpen() {
  const at = useYou((s) => s.at);
  return at && <You first={at} />;
}

const Nothing = () => {
  const t = useT();
  return <p>{t('No finished games yet. Your solves by level, best times and the daily streak will show here.')}</p>;
};

function Home({ progress, you, go }: { progress: Progress; you: YourRating | null; go: (page: YouPage) => void }) {
  const t = useT();
  const { solved, alone } = solvesOf(progress.bands);
  const own = useShowsOwnRating();
  const enabled = useSettings((s) => s.personalRating && s.showProgress);
  const discover = enabled && !own && !you;
  // (puzzles are kept while it is off, so it may have something to show at once)
  const kept = useRatingHistory((s) => s.lines.length);
  // (a new day while it is open)
  useToday();
  const streak = dailyStreak(progress.dailyDays);
  const days = progress.dailyDays.length;
  const s = Object.keys(progress.logoRecords).length;
  const finds = findsOf(progress.techs).length;
  const best = you && (you.alone.average ?? you.helped.average);
  const row = (page: YouPage, mark: React.ReactNode, figure?: string) => (
    <li key={page}>
      <button type="button" className="you-row" data-to={page} aria-label={nameIfHeadingBroken([titleOf(t, page), figure].filter(Boolean).join(' '))} onClick={() => go(page)}>
        {mark}
        <span>{headingWords(titleOf(t, page))}</span>
        {figure && <small>{figure}</small>}
        <Next />
      </button>
    </li>
  );
  const rows = [
    you && (you.alone.credits.length > 0 || you.helped.credits.length > 0) && row('five', <Icon name="five" />,
      best === null ? undefined : `${points(best)} ${you.alone.average === null ? t('with help||after a number') : t('without help||after a number')}`),
    solved > 0 && row('records', <Icon name="records" />),
    (days > 0 || progress.doors.length > 0) && row('daily', <Icon name="daily" />, days ? t(days === 1 ? '{n} solved||one daily puzzle' : '{n} solved||daily puzzles', { n: days }) : undefined),
    s > 0 && row('s', <SplitS />, t('{n} of {total}', { n: s, total: LEVELS.length * LOGO_COUNT })),
    finds > 0 && row('finds', <Icon name="finds" />, String(finds))
  ].filter(Boolean);
  return (
    <>
      {discover && (
        <button type="button" className="you-discover" data-to="ratings" onClick={() => go('ratings')}>
          <SplitS />
          <span>
            <strong>{t('Discover your rating')}</strong>
            <small>
              {softHyphens(kept < TOLD_FROM
                ? t('Turn on Personal rating for a rating of your own and one of nine titles, after {n} different puzzles. HoDoKu stays on the board.', { n: TOLD_FROM })
                : t('You have finished enough puzzles for a rating and a title. Turn on Personal rating to see them. HoDoKu stays on the board.'))}
              {kept > 0 && kept < TOLD_FROM && ` ${t('So far: {n} of {total}.', { n: kept, total: TOLD_FROM })}`}
            </small>
          </span>
          <Next />
        </button>
      )}
      {you && (
        <button type="button" className="you-rating" data-to="rating" onClick={() => go('rating')}>
          <span className="you-rating-content">
            <RatingHead you={you} />
            {you.number === null && !you.waiting && (
              <span className="own-rating-note">{softHyphens(t('Finish {n} different puzzles with some credit left to see your rating. Take your time. You can use hints.', { n: TOLD_FROM }))}</span>
            )}
          </span>
          <Next />
        </button>
      )}
      {solved > 0 && (
        <dl className="you-figures">
          <Figure name={t('Solved')} value={t.num(solved)} />
          <Figure name={t('Unassisted')} value={t.num(alone)} />
          {/* a streak from two days, as elsewhere: one that broke is not brought up */}
          {streak > 1 ? <Figure name={t('Daily streak')} value={t('{n} days', { n: streak })} /> : <Figure name={t('Daily puzzles')} value={t.num(days)} />}
        </dl>
      )}
      {rows.length ? <ul className="you-rows">{rows}</ul> : <Nothing />}
    </>
  );
}

const Figure = ({ name, value }: { name: string; value: string }) => (
  <div>
    <dt>{softHyphens(name)}</dt>
    <dd>{value}</dd>
  </div>
);

function Rating({ you, progress }: { you: YourRating; progress: Progress }) {
  const t = useT();
  const parts = React.useId();
  const own = useShowsOwnRating();
  return (
    <>
      <div className="you-rating">
        <RatingHead you={you} />
        <RatingMoved you={you} />
      </div>
      {!own && <p>{t('Every number here is on sudokUI’s scale. HoDoKu’s score on the board is on another.')}</p>}
      <RatingNote you={you} before={!you.finished && !you.waiting && solvesOf(progress.bands).solved > 0} />
      <h4 id={`${parts}t`}>{t('The nine titles')}</h4>
      <Titles reached={you.title} next={you.nextTitle?.title ?? null} />
      <details className="own-rating-about">
        <summary>{softHyphens(t('How your rating works'))}</summary>
        <HowItWorks />
      </details>
      <StartOver />
    </>
  );
}

function Daily({ progress: { dailyDays, doors } }: { progress: Progress }) {
  const t = useT();
  useToday();
  const streak = dailyStreak(dailyDays);
  const month = new Intl.DateTimeFormat(t.locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const months = new Map<string, number>();
  for (const day of [...dailyDays].sort().reverse()) months.set(day.slice(0, 7), (months.get(day.slice(0, 7)) ?? 0) + 1);
  const years = new Map<string, number>();
  for (const door of doors) years.set(door.slice(0, 4), (years.get(door.slice(0, 4)) ?? 0) + 1);
  return (
    <>
      <dl className="you-list">
        {streak > 1 && <Pair name={t('Daily streak')} value={t('{n} days', { n: streak })} />}
        {dailyDays.length > 0 && <Pair name={t('Solved')} value={t.num(dailyDays.length)} />}
        {[...years].sort().reverse().map(([year, n]) => (
          <Pair key={year} name={t('Advent calendar {year}', { year })} value={t('{n} of {total}', { n, total: DOORS })} />
        ))}
      </dl>
      {months.size > 0 && (
        <>
          <h4>{t('By month')}</h4>
          <dl className="you-list">
            {[...months].map(([key, n]) => {
              const first = dateOfKey(`${key}-01`);
              return <Pair key={key} name={first ? month.format(first) : key} value={t.num(n)} />;
            })}
          </dl>
        </>
      )}
    </>
  );
}

const Pair = ({ name, value }: { name: React.ReactNode; value: string }) => (
  <div>
    <dt>{name}</dt>
    <dd>{value}</dd>
  </div>
);

function SCollection({ records }: { records: Progress['logoRecords'] }) {
  const t = useT();
  return (
    <>
      <dl className="you-list">
        {LEVELS.map((level) => {
          const all = Array.from({ length: LOGO_COUNT }, (_, i) => records[logoKey(level, i + 1)]);
          return (
            <Pair
              key={level}
              name={
                <span data-level={level}>
                  <span className="level-dot" aria-hidden="true" />
                  {t.level(level)}
                </span>
              }
              value={t('{solved}/{total} solved · {unaided} unaided', {
                solved: all.filter((ms) => ms !== undefined).length,
                total: LOGO_COUNT,
                unaided: all.filter((ms) => typeof ms === 'number').length
              })}
            />
          );
        })}
      </dl>
      <p>{t('The puzzles and your best times are under New game, sudokUI puzzles.')}</p>
    </>
  );
}

function Finds({ techs }: { techs: Progress['techs'] }) {
  const t = useT();
  return (
    <>
      <dl className="you-list">
        {findsOf(techs).map((tech) => (
          <Pair key={tech} name={softHyphens(t.tech(tech))} value={nearPairs(t('{n} unaided · {h} hinted', { n: t.num(techs[tech]!.unaided), h: t.num(techs[tech]!.hinted) }))} />
        ))}
      </dl>
      <p>{t('Every move of your own is credited with the easiest technique that justifies it')}.</p>
    </>
  );
}

function Options({ go }: { go: (page: YouPage) => void }) {
  const t = useT();
  const shows = useSettings((s) => s.showProgress);
  return (
    <>
      <ProgressToggle />
      <TitleToggle />
      {shows && (
        <button type="button" className="you-row" data-to="ratings" aria-label={t('Ratings')} onClick={() => go('ratings')}>
          <SplitS />
          <span>{switchHyphens(t('Ratings'))}</span>
          <Next />
        </button>
      )}
      <div className="you-box">
        <strong>{t('Saved on this device')}</strong>
        <p>{t('Hiding your progress keeps it. To remove it, use Erase play history in Settings, under Data and Privacy.')}</p>
      </div>
    </>
  );
}

/** "40 unaided · 2 hinted", broken at the dot alone */
const nearPairs = (text: string): string => text.split(' · ').map((half) => half.replace(/ /g, '\u00a0')).join(' · ');

const faultLine = (t: Translator, fault: CopyFault): string =>
  fault === 'newer'
    ? t('This copy is from a newer version of sudokUI. Update the app, then bring it in again.')
    : fault === 'damaged'
    ? t('This copy is damaged, so nothing was brought in.')
    : t('This file is not a copy of sudokUI progress.');

const sentLine = (t: Translator, sent: Sent, sending: boolean): string =>
  sent === 'saved'
    ? t('Saved')
    : sent === 'shared'
    ? t('Sent||a copy of the history')
    : sent === 'cancelled'
    ? t('Cancelled')
    : sending
    ? t('The copy could not be sent')
    : t('The copy could not be saved');

/** the way to take the last copy out again, for as long as there is one. `stuck`: the browser would not write it, so the copy stays, and so does the button */
function TakeOut({ done, stuck }: { done: () => void; stuck: () => void }) {
  const t = useT();
  return (
    useCanTakeOut() && (
      <>
        <button type="button" className="learn-link" onClick={() => (takeOut() ? done() : stuck())}>{t('Take it out again')}</button>
        <p>{t('You can do that until you close You.')}</p>
      </>
    )
  );
}

/** save a copy, or choose one to bring in */
function Copies({ found }: { found: (copy: FoundCopy) => void }) {
  const t = useT();
  const file = useRef<HTMLInputElement>(null);
  const [said, setSaid] = useState('');
  const says = useRef<HTMLParagraphElement>(null);
  const cameIn = useCanTakeOut();
  const what = React.useId();
  // a touch screen's own sheet beside saving, where it takes such a file. It goes as plain text: Chrome on Android says that it can
  // share a .json, and then refuses each one (its list of kinds has none). A copy is read by what is in it, whatever its name
  const sheet = useMemo(() => canShareFile(new File(['{}'], 'sudokui.txt', { type: 'text/plain' })), []);
  // (the file is made and handed on inside the press: a browser's sheet opens only then)
  const send = (how: (made: File) => Sent | Promise<Sent>) => {
    setSaid('');
    const text = historyCopy();
    const [end, type] = how === sendFile ? ['txt', 'text/plain'] : ['json', 'application/json'];
    const made = text === null ? null : new File([text], `sudokui-history-${localDateKey()}.${end}`, { type });
    void Promise.resolve(made ? how(made) : 'failed').then((sent) => setSaid(sentLine(t, sent, how === sendFile)));
  };
  const open = async (chosen: File | undefined) => {
    setSaid('');
    if (!chosen) return;
    const text = chosen.size > COPY_BYTES ? '' : await chosen.text().catch(() => '');
    let copy: ReturnType<typeof openCopy> = 'damaged';
    try {
      copy = openCopy(text);
    } catch {
      /* a file nobody could have saved here */
    }
    if (typeof copy === 'string') setSaid(faultLine(t, copy));
    else found(copy);
  };
  return (
    <>
      <p>{t('Keep a copy of your progress, or take it to another device. No account needed.')}</p>
      <ul className="you-rows">
        <li>
          <button type="button" className="you-row" aria-describedby={what} onClick={() => send(saveFile)}>
            <Icon name="save" />
            <span>
              {t('Save a copy')}
              <small>{t('Your progress in one file')}</small>
            </span>
          </button>
        </li>
        {sheet && (
          <li>
            <button type="button" className="you-row" aria-describedby={what} onClick={() => send(sendFile)}>
              <Icon name="copy" />
              <span>
                {t('Send a copy')}
                <small>{t('To another app, or straight to your other device')}</small>
              </span>
            </button>
          </li>
        )}
        <li>
          <button type="button" className="you-row" data-to="found" onClick={() => file.current?.click()}>
            <Icon name="bring" />
            <span>
              {t('Bring in a copy')}
              <small>{t('You see what is new before anything changes')}</small>
            </span>
          </button>
        </li>
      </ul>
      <input
        ref={file}
        type="file"
        accept=".json,application/json,.txt,text/plain"
        hidden
        aria-label={t('Bring in a copy')}
        onChange={(e) => {
          void open(e.target.files?.[0]);
          // the same file may be chosen again
          e.target.value = '';
        }}
      />
      <p className="you-said" ref={says} tabIndex={-1} role="status">{said}</p>
      {cameIn && (
        <div className="you-box">
          <strong>{t('The last copy you brought in stands beside what was already here.')}</strong>
          <TakeOut
            done={() => {
              setSaid(t('It is out again, and all is as it was.'));
              says.current?.focus();
            }}
            stuck={() => setSaid(t('It could not be taken out. Nothing has changed.'))}
          />
        </div>
      )}
      <div className="you-box" id={what}>
        <strong>{t('What is in it')}</strong>
        <p>{t('Your solves, times, techniques, S puzzles and title, the dailies and Advent doors you have solved, and the list of finished puzzles kept for your rating, each with its day and the help you had. Help on puzzles you have not finished is there too. No name, no settings and no game in progress. Anyone who has the file can read it.')}</p>
      </div>
    </>
  );
}

/** what a copy would bring, before anything changes; then that it is in, and the way to take it out again */
function Found({ found: original, cancel }: { found: FoundCopy; cancel: () => void }) {
  const t = useT();
  const [is, setIs] = useState<'asked' | 'out' | 'stuck' | Written>('asked');
  const found = useCopyPreview(original, is === 'asked');
  const said = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    if (is !== 'asked') said.current?.focus();
  }, [is]);
  const { solved, daily, doors, s, rated, number } = found;
  const rows = (
    [
      [t('Solved'), solved],
      [t('Daily puzzles'), daily],
      [t('Advent doors'), doors],
      [t('S puzzles'), s],
      [t('Puzzles in rating history'), rated]
    ] as [string, Gain][]
  ).filter(([, { here, added }]) => here || added);
  const more = rows.some(([, { added }]) => added);
  const heads = [t('Here'), t('New||in a copy of the history'), t('Together')];
  const { news, leftOut } = found;
  const notKept = t('This browser saves nothing for this site, so a copy can’t be brought in. Allow the site to save data, then try again.');
  const already = solved.inCopy - solved.added;
  const told = (n: number | null) => (n === null ? '–' : t('about {n}', { n: points(n) }));
  if (is !== 'asked')
    return (
      <>
        <p ref={said} tabIndex={-1} role="status">
          {is === 'in'
            ? t('It is in, beside what was already here.')
            : is === 'out'
            ? t('It is out again, and all is as it was.')
            : is === 'stuck'
            ? t('It could not be taken out. Nothing has changed.')
            : is === 'closed'
            ? notKept
            : t('The browser has no room for it, so nothing was brought in.')}
        </p>
        {(is === 'in' || is === 'stuck') && <TakeOut done={() => setIs('out')} stuck={() => setIs('stuck')} />}
      </>
    );
  return (
    <>
      {/* the roles spelled out, and each figure with its column's name: on the narrowest screens it is laid out as blocks (you.css) */}
      {rows.length > 0 && (
        <table className="you-gains" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader"><span className="sr-only">{t('What')}</span></th>
              {heads.map((name) => <th key={name} role="columnheader">{name}</th>)}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.map(([name, { here, added }]) => (
              <tr key={name} role="row">
                <th role="rowheader">{headingWords(name)}</th>
                {[t.num(here), added ? `+${t.num(added)}` : '0', t.num(here + added)].map((figure, i) => <td key={heads[i]} role="cell" data-label={heads[i]}>{figure}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {news && !more && <p>{t('No new solves, but something else in the copy is not here yet: times, techniques, help or a title.')}</p>}
      {already > 0 && news && <p>{t(already === 1 ? '{n} of the solves in the copy is already here.' : '{n} of the solves in the copy are already here.', { n: t.num(already) })}</p>}
      {/* An earlier finish in the copy can replace a later one even if
          every puzzle is already here. That can put the player back below the calibration threshold. */}
      {number && news && (number.waiting || number.here !== number.then || (rated.added > 0 && number.then !== null)) && (
        <p>
          {number.waiting
            ? t('Your rating is worked out again from all the puzzles together, and may change.')
            : number.then === null
            ? t('The earlier solve counts. You would have fewer than {n} qualifying puzzles, so your rating of {here} would be hidden. You keep your title.', { n: TOLD_FROM, here: told(number.here) })
            : number.here === null
            ? t('Your rating, worked out from all the puzzles together: {then}.', { then: told(number.then) })
            : t('Your rating, worked out from all the puzzles together: {then}. So far: {here}. A title you have reached stays.', { then: told(number.then), here: told(number.here) })}
        </p>
      )}
      {found.strange && <p><strong>{t('Nothing shows that this copy is from one of your own devices. Make sure it is yours.')}</strong></p>}
      {leftOut > 0 && <p>{t('With this copy there is help on more unfinished puzzles than the app remembers. Left out, the oldest first: {n}.', { n: t.num(leftOut) })}</p>}
      {found.unsure && <p>{t('If you set up one of these devices from the other, some solves may be counted twice.')}</p>}
      {news && found.closed ? (
        <p><strong>{notKept}</strong></p>
      ) : news ? (
        <>
          <div className="you-box">
            <strong>{switchHyphens(t('Your board and settings stay'))}</strong>
            <p>{t('The copy is put beside what is here. Help in it counts here too, also in the game you are playing. No time is sent for a daily or a door in it that you had not solved on this device.')}</p>
          </div>
          <div className="you-ask">
            <button type="button" className="aim-find" onClick={() => setIs(bringIn(found.copy))}>{t('Bring it in')}</button>
            <button type="button" className="aim-find quiet" onClick={cancel}>{t('Cancel')}</button>
          </div>
        </>
      ) : (
        <p>{leftOut > 0 ? t('Everything else in this copy is already here.') : t('Everything in this copy is already here.')}</p>
      )}
    </>
  );
}
