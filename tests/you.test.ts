/**
 * What decides that the player's own progress is shown, and where
 * (docs/you.md): the switches (src/state/settings.ts, showProgress,
 * titleInBar, showsYourRating), the way to You in the top bar
 * (src/ui/youChip.ts), what the questions before Steps and Restart know of
 * the player's rating (src/state/ratingHistory.ts), and the page You was
 * opened at (src/state/you.ts), with the page that stands for it where that
 * one is hidden. How it looks and moves is in tests/e2e.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { decodeReactText, withoutTags } from './htmlText';

const storage = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

const { useSettings, showsYourRating, choosePuzzleRating } = await import('../src/state/settings');
const { useRatingHistory, useKeptHelp, useStillCounts, useOffersRating, noteSolved } = await import('../src/state/ratingHistory');
const { newAccount } = await import('../src/personalRating/help');
const { solve } = await import('../src/engine/bruteForce');
const { gridToString, parseGrid } = await import('../src/engine/board');
const { fixedForm } = await import('../src/sudokuiRating/fixedForm');
const { useStats } = await import('../src/state/stats');
const { useYou, openYou, closeYou } = await import('../src/state/you');
const { useYouChip } = await import('../src/ui/youChip');
const { YouOpen } = await import('../src/ui/You');

const SETTINGS = 'sudokui-settings-v1';
const SHOWN = { ratingShown: 'sudokui', personalRating: true, showProgress: true, titleInBar: true, lang: 'en' } as const;
/** each switch that takes the player's rating away, by itself */
const OFF = [{ ratingShown: 'hodoku' }, { personalRating: false }, { showProgress: false }] as const;

/** puzzles this player has finished, each rated 1730 */
const PARTS = { open: 53, digits: 1_000_000, simple: 0, simpleRounds: 0, hard: 0, hardRounds: 0 };
const finished = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `${i}`.padStart(8, '0'), puzzle: `${i + 1}`.padEnd(81, '0'), day: '2026-12-01', no: i + 1, alone: true, parts: PARTS }));

/** drawn with the stores as they stand (a server render reads their first state: give it the one set here) */
function drawn(component: () => React.ReactNode): string {
  for (const store of [useSettings, useRatingHistory, useStats, useYou] as unknown as { getState: () => object; getInitialState: () => object }[]) Object.assign(store.getInitialState(), store.getState());
  return renderToStaticMarkup(createElement(component as React.FC));
}
/** what a hook says */
function said<T>(hook: () => T): T {
  let out: T;
  drawn(() => ((out = hook()), null));
  return out!;
}

const FIRST = { ...useSettings.getInitialState() };
beforeEach(() => {
  useSettings.setState({ ...FIRST, ...SHOWN });
  useRatingHistory.setState({ lines: [], notes: {}, title: null, fresh: null });
  useStats.setState({ bands: {}, techs: {}, logoRecords: {}, dailyDays: [] });
  closeYou();
});

describe('the switches', () => {
  it('a new player has their progress shown, and the title in the bar once there is one', () => {
    expect(FIRST).toMatchObject({ showProgress: true, titleInBar: true });
  });

  it('so has one whose settings are from before the switches, and a choice made is kept', async () => {
    const { showProgress: _, titleInBar: __, ...before } = JSON.parse(storage.get(SETTINGS)!).state;
    storage.set(SETTINGS, JSON.stringify({ state: before, version: 3 }));
    await useSettings.persist.rehydrate();
    expect(useSettings.getState()).toMatchObject({ showProgress: true, titleInBar: true });
    useSettings.getState().set({ showProgress: false, titleInBar: false });
    await useSettings.persist.rehydrate();
    expect(useSettings.getState()).toMatchObject({ showProgress: false, titleInBar: false });
  });

  it('existing preferences stay unchanged and HoDoKu can opt into a sudokUI personal rating', () => {
    const shown = [true, false].flatMap((showProgress) =>
      [true, false].flatMap((personalRating) => (['sudokui', 'hodoku'] as const).map((ratingShown) => ({ showProgress, personalRating, ratingShown }))));
    expect(shown.filter(showsYourRating)).toEqual([{ showProgress: true, personalRating: true, ratingShown: 'sudokui' }]);
    for (const s of shown) {
      expect(showsYourRating({ ...s, personalAlongside: true })).toBe(s.showProgress && s.personalRating);
    }
  });

  it('a look at sudokUI’s score and back turns nothing on; a puzzle finished with it does', () => {
    useSettings.setState({ showProgress: true, personalRating: true, ratingShown: 'hodoku', personalAlongside: undefined });
    choosePuzzleRating('sudokui');
    expect(showsYourRating(useSettings.getState())).toBe(true);
    choosePuzzleRating('hodoku');
    expect(showsYourRating(useSettings.getState())).toBe(false);
    choosePuzzleRating('sudokui');
    const puzzle = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
    const solution = gridToString(solve(parseGrid(puzzle)!)!);
    noteSolved({ info: { puzzle, solution, score: 1000, level: 'Hard', practiceTech: null }, assisted: false, autoCandidates: false, ms: 600_000 });
    choosePuzzleRating('hodoku');
    expect(showsYourRating(useSettings.getState())).toBe(true);
    // switched off, it stays off whichever score is shown and whatever is finished
    useSettings.setState({ personalRating: false, personalAlongside: false });
    choosePuzzleRating('sudokui');
    noteSolved({ info: { puzzle, solution, score: 1000, level: 'Hard', practiceTech: null }, assisted: false, autoCandidates: false, ms: 600_000 });
    choosePuzzleRating('hodoku');
    expect(showsYourRating(useSettings.getState())).toBe(false);
  });

  it('who had sudokUI’s score on the board before 2.2.3 keeps the rating beside either; nobody else gets it', async () => {
    for (const [state, kept] of [
      [{ ratingShown: 'sudokui', personalRating: true }, true],
      [{ ratingShown: 'sudokui' }, true],
      [{ ratingShown: 'sudokui', personalRating: false }, false],
      [{ ratingShown: 'hodoku', personalRating: true }, false],
      [{ ratingShown: 'hodoku', personalRating: true, personalAlongside: true }, true],
      // (a save 2.2.3 has written says so with personalOffered: there, only looked at)
      [{ ratingShown: 'sudokui', personalRating: true, personalOffered: false }, false],
      [{ ratingShown: 'sudokui', personalRating: true, personalOffered: true, personalAlongside: false }, false]
    ] as const) {
      useSettings.setState({ personalAlongside: undefined });
      storage.set(SETTINGS, JSON.stringify({ state, version: 3 }));
      await useSettings.persist.rehydrate();
      choosePuzzleRating('hodoku');
      expect(showsYourRating(useSettings.getState()), JSON.stringify(state)).toBe(kept);
    }
  });

  it('the win screen offers the title once: ten puzzles kept, HoDoKu’s score shown, nothing switched off', () => {
    const offers = () => said(useOffersRating);
    useSettings.setState({ showProgress: true, personalRating: true, ratingShown: 'hodoku', personalAlongside: undefined, personalOffered: false });
    useRatingHistory.setState({ lines: finished(9) });
    expect(offers()).toBe(false);
    useRatingHistory.setState({ lines: finished(10) });
    expect(offers()).toBe(true);
    for (const off of [{ showProgress: false }, { personalRating: false }, { ratingShown: 'sudokui' as const }, { personalAlongside: true }, { personalOffered: true }]) {
      const before = useSettings.getState();
      useSettings.setState(off);
      expect(offers(), JSON.stringify(off)).toBe(false);
      useSettings.setState(before);
    }
    expect(offers()).toBe(true);
  });

  it('hiding the progress leaves the other two as they were, for when it is shown again', () => {
    for (const other of [true, false]) {
      useSettings.getState().set({ titleInBar: other, personalRating: other });
      useSettings.getState().set({ showProgress: false });
      useSettings.getState().set({ showProgress: true });
      expect(useSettings.getState()).toMatchObject({ titleInBar: other, personalRating: other });
    }
  });
});

describe('the way to You in the top bar', () => {
  it('is there with a number and its title, in words for a screen reader too', () => {
    useRatingHistory.setState({ lines: finished(10) });
    expect(said(useYouChip)).toEqual({ title: 4, name: 'Tactician', number: '1700', label: 'You: Tactician, about 1700' });
  });

  it('stands without the number beside HoDoKu’s score, which is on another scale', () => {
    useRatingHistory.setState({ lines: finished(10) });
    useSettings.setState({ ...SHOWN, ratingShown: 'hodoku', personalAlongside: true });
    expect(said(useYouChip)).toEqual({ title: 4, name: 'Tactician', number: '', label: 'You: Tactician' });
    useSettings.setState({ personalAlongside: undefined });
  });

  it('wears the highest title reached, not the one the number stands at', () => {
    useRatingHistory.setState({ lines: finished(10), title: 6 });
    expect(said(useYouChip)).toMatchObject({ title: 6, name: 'Expert', number: '1700' });
  });

  it('waits for the tenth puzzle, and while a long history is worked out', () => {
    expect(said(useYouChip)).toBeNull();
    useRatingHistory.setState({ lines: finished(9) });
    expect(said(useYouChip)).toBeNull();
    // also with a title from before: the title alone says less than the bar has room for
    useRatingHistory.setState({ lines: finished(11).map(({ parts: _, ...line }) => line), title: 6 });
    expect(said(useYouChip)).toBeNull();
  });

  it('is gone with its own switch, and with anything that hides the rating', () => {
    useRatingHistory.setState({ lines: finished(10) });
    for (const off of [...OFF, { titleInBar: false }]) {
      useSettings.setState({ ...SHOWN, ...off });
      expect(said(useYouChip), JSON.stringify(off)).toBeNull();
    }
    useSettings.setState(SHOWN);
    expect(said(useYouChip)).not.toBeNull();
  });
});

describe('the questions before Steps and Restart', () => {
  const PUZZLE = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';

  it('speak of the player’s rating where it is shown, and say nothing of it where it is not', () => {
    const solution = gridToString(solve(parseGrid(PUZZLE)!)!);
    const game = { info: { puzzle: PUZZLE, solution, score: 1000, level: 'Hard' as const, practiceTech: null }, assisted: true };
    const both = () => [said(() => useStillCounts(game)), said(() => useKeptHelp(game.info))];
    useRatingHistory.setState({ notes: { [fixedForm(PUZZLE, solution)]: { ...newAccount(), checks: 1 } } });
    expect(both()).toEqual([true, true]);
    for (const off of OFF) {
      useSettings.setState({ ...SHOWN, ...off });
      expect(both(), JSON.stringify(off)).toEqual([false, false]);
    }
  });
});

describe('You', () => {
  /** the page it shows, and the rows and buttons that lead on */
  const you = () => {
    const html = drawn(YouOpen as () => React.ReactNode);
    return {
      page: /data-page="([^"]+)"/.exec(html)?.[1] ?? null,
      to: [...html.matchAll(/data-to="([^"]+)"/g)].map(([, to]) => to),
      text: decodeReactText(withoutTags(html)).split('\u00AD').join('')
    };
  };

  it('is closed until it is asked for, opens at its first page or the one asked for, and closes', () => {
    expect(useYou.getInitialState()).toEqual({ at: null });
    expect(drawn(YouOpen as () => React.ReactNode)).toBe('');
    openYou();
    expect(useYou.getState().at).toBe('home');
    expect(you().page).toBe('home');
    openYou('records');
    expect(useYou.getState().at).toBe('records');
    expect(you().page).toBe('records');
    closeYou();
    expect(useYou.getState().at).toBeNull();
    expect(drawn(YouOpen as () => React.ReactNode)).toBe('');
  });

  it('nothing solved yet: a sentence, the switches and the copies', () => {
    openYou();
    useSettings.setState({ ratingShown: 'hodoku' });
    expect(you()).toMatchObject({ page: 'home', to: ['options', 'ratings', 'copy'] });
    expect(you().text).toContain('Discover your rating');
    expect(you().text).toContain('No finished games yet. Your solves by level, best times and the daily streak will show here.');
  });

  it('beside HoDoKu’s score the invitation says how far there is to a rating, and when there is one already', () => {
    openYou();
    useSettings.setState({ ratingShown: 'hodoku' });
    expect(you().text).toContain('after 10 different puzzles');
    expect(you().text).not.toContain('So far');
    useRatingHistory.setState({ lines: finished(3) });
    expect(you().text).toContain('after 10 different puzzles');
    expect(you().text).toContain('So far: 3 of 10.');
    useRatingHistory.setState({ lines: finished(10) });
    expect(you().text).toContain('Turn on Personal rating for a rating and a title from the puzzles you have finished.');
    expect(you().text).not.toContain('after 10');
  });

  it('with the original HoDoKu defaults there is no title, no number and no best five, and all else is there', () => {
    useRatingHistory.setState({ lines: finished(10), title: 4 });
    useStats.setState({ bands: { Easy: { solves: 3, unassisted: 2, bestMs: 0, totalMs: 0 } }, techs: { X_WING: { unaided: 1, hinted: 0, lastUsed: '' } }, logoRecords: { 's1-Easy-1': 1000 }, dailyDays: ['2026-12-01'] });
    openYou();
    expect(you().to).toEqual(['options', 'rating', 'five', 'records', 'daily', 's', 'finds', 'copy']);
    expect(you().text).toContain('Tactician');
    useSettings.setState({ ratingShown: 'hodoku' });
    expect(you().to).toEqual(['options', 'ratings', 'records', 'daily', 's', 'finds', 'copy']);
    expect(you().text).toContain('Discover your rating');
    useSettings.setState({ personalRating: false });
    expect(you().to).toEqual(['options', 'records', 'daily', 's', 'finds', 'copy']);
    expect(you().text).not.toContain('Discover your rating');
    useSettings.setState({ personalRating: true });
    expect(you().text).not.toMatch(/Tactician|1700/);
    // and its pages lead to the first one
    for (const page of ['rating', 'five'] as const) {
      openYou(page);
      expect(you().page, page).toBe('home');
    }
  });

  it('with the progress hidden, whatever it was opened at shows the switches and the way to the copies alone', () => {
    useRatingHistory.setState({ lines: finished(10) });
    useStats.setState({ bands: { Easy: { solves: 3, unassisted: 2, bestMs: 0, totalMs: 0 } }, dailyDays: ['2026-12-01'] });
    useSettings.setState({ showProgress: false });
    for (const page of ['home', 'rating', 'five', 'records', 'daily', 's', 'finds', 'options'] as const) {
      openYou(page);
      const { page: stands, to, text } = you();
      expect([stands, to], page).toEqual(['options', ['copy']]);
      expect(text, page).not.toMatch(/Tactician|1700|Solved/);
    }
    // the copies can be reached all the same
    openYou('copy');
    expect(you().page).toBe('copy');
  });
});
