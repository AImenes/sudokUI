/**
 * How sudokUI's own rating is told (src/ui/ownRatingText.ts, OwnRating.tsx,
 * tabTitle.ts; docs/sudokui-rating-app.md, section 1): always under its own
 * name, never with HoDoKu's number in its place, nothing exact from 3000 up
 * unless asked for, and not a word of it while the difficulty is hidden.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { decodeReactText } from './htmlText';
import nb from '../src/content/locales/ui.nb';
import es from '../src/content/locales/ui.es';
import de from '../src/content/locales/ui.de';
import fr from '../src/content/locales/ui.fr';

const storage = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

/** what the background work says, set by each test: the real engine's answers, given at once */
let answers: (puzzle: string | undefined) => OwnRating | undefined;
const asked: (string | undefined)[] = [];
vi.mock('../src/state/ownRating', async (real) => ({
  ...(await real<typeof import('../src/state/ownRating')>()),
  useOwnRating: (puzzle: string | undefined) => {
    asked.push(puzzle);
    return puzzle ? answers(puzzle) : undefined;
  }
}));

/** the SE rating the background work says, set by each test */
let seAnswers: (puzzle: string) => SeRating;
const seAsked: (string | undefined)[] = [];
vi.mock('../src/state/seRating', async (real) => ({
  ...(await real<typeof import('../src/state/seRating')>()),
  useSeRating: (puzzle: string | undefined) => {
    seAsked.push(puzzle);
    return puzzle ? seAnswers(puzzle) : undefined;
  }
}));

import type { OwnRating } from '../src/state/ownRating';
import type { SeRating } from '../src/state/seRating';
const { report, SHOWN_UP_TO } = await import('../src/sudokuiRating');
const { makeTranslator } = await import('../src/content/i18n');
const { ownRatingText, workShares } = await import('../src/ui/ownRatingText');
const { useGame } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { CurrentRating, ShareDialog, VictoryDialog } = await import('../src/ui/Dialogs');
const { ButtonHelp } = await import('../src/ui/buttonHelp');
const { AimSection } = await import('../src/ui/AimForRating');
const { HeaderSample } = await import('../src/ui/Appearance');
const { RatingExplainer } = await import('../src/ui/Learn');

const WORKED = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
/** a trial was needed: 2710 */
const TRIAL = '..1....8..7...4..164......5.94.6.3.........5...2.3....52......8.....3.2....5.79..';
/** Golden Nugget: far above 3000 */
const NUGGET = '.......39.....1..5..3.5.8....8.9...6.7...2...1..4.......9.8..5..2....6..4..7.....';

const done = (puzzle: string): OwnRating => ({ state: 'answered', report: report(puzzle) });
const points = (puzzle: string): number => {
  const { answer } = report(puzzle);
  if (answer.status !== 'rated') throw new Error(answer.status);
  return answer.rating;
};
const BEYOND: OwnRating = { state: 'answered', report: { answer: { version: '1.0', status: 'beyond' }, fixedForm: null, parts: null } };
const en = makeTranslator('en');

describe('the number, written', () => {
  it('an ordinary puzzle has its number', () => {
    expect(ownRatingText(done(WORKED), en)).toEqual({ short: '1730', words: '1730', number: true });
  });

  it('an estimate says so, for the eye and for the ear', () => {
    const n = points(TRIAL);
    expect(n).toBeLessThan(SHOWN_UP_TO);
    expect(ownRatingText(done(TRIAL), en)).toEqual({ short: `~${n}`, words: `about ${n}`, number: true });
  });

  it('from 3000 up it says no more than that', () => {
    expect(points(NUGGET)).toBeGreaterThan(SHOWN_UP_TO);
    expect(ownRatingText(done(NUGGET), en)).toEqual({ short: '3000+', words: '3000 or more', number: true });
  });

  it('waiting, failed and beyond hold no number, and are not taken for one another', () => {
    for (const rating of [undefined, { state: 'waiting' }] as (OwnRating | undefined)[]) expect(ownRatingText(rating, en).short).toBe('…');
    for (const rating of [{ state: 'failed', why: 'timeout' }, { state: 'failed', why: 'error' }, BEYOND] as OwnRating[])
      expect(ownRatingText(rating, en)).toEqual({ short: '—', words: 'no number', number: false });
  });

  it('is one number, the digits alone, in every language', () => {
    const all = [['nb', nb], ['es', es], ['de', de], ['fr', fr]] as const;
    for (const [lang, ui] of all) {
      const t = makeTranslator(lang, { ui } as never);
      expect([WORKED, NUGGET].map((p) => ownRatingText(done(p), t).short), lang).toEqual(['1730', '3000+']);
    }
  });
});

describe('what the work is made of', () => {
  it('makes 100 whatever the parts are', () => {
    const parts = (digits: number, simple: number, hard: number) => ({ open: 50, digits, simple, simpleRounds: 1, hard, hardRounds: 1 });
    expect(workShares(parts(1, 1, 1))).toEqual({ digits: 34, simple: 33, hard: 33 });
    expect(workShares(parts(5, 0, 0))).toEqual({ digits: 100, simple: 0, hard: 0 });
    for (const p of [WORKED, TRIAL, NUGGET]) {
      const { digits, simple, hard } = workShares(report(p).parts!);
      expect(digits + simple + hard).toBe(100);
    }
  });
});

const NO_GAME = { ...useGame.getState() };
const DEFAULTS = { ...useSettings.getState(), lang: 'en' as const };
/** a component as drawn with this game and these settings (a server render reads the stores' initial state) */
function drawn(component: React.FunctionComponent, puzzle: string, settings: Record<string, unknown> = {}, info: Record<string, unknown> = {}): string {
  useSettings.setState({ ...DEFAULTS, ...settings });
  useGame.setState({ ...NO_GAME, info: { puzzle, solution: '', score: 862, level: 'Hard', practiceTech: null, ...info } as never });
  Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
  Object.assign(useGame.getInitialState() as unknown as Record<string, unknown>, useGame.getState());
  return decodeReactText(renderToStaticMarkup(createElement(component)));
}
const wordsOf = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

beforeEach(() => {
  answers = (puzzle) => done(puzzle!);
  asked.length = 0;
  seAnswers = () => ({ state: 'answered', report: { rating: 4.2, atLeast: false } });
  seAsked.length = 0;
});
afterEach(() => {
  useSettings.setState(DEFAULTS);
  useGame.setState(NO_GAME);
});

describe('the rating card', () => {
  const OWN = { ratingShown: 'sudokui' };

  it('holds HoDoKu’s rating alone for a player who has not chosen ours, and works nothing else out', () => {
    const plain = drawn(CurrentRating, WORKED);
    expect(plain).toContain('Hard · HoDoKu 862');
    expect(wordsOf(plain)).not.toMatch(/sudokUI|SE \d|1730/);
    expect([...asked, ...seAsked].filter(Boolean)).toEqual([]);
  });

  it('with ours chosen, leads with it, and holds the SE rating and HoDoKu’s small under it for reference', () => {
    const html = drawn(CurrentRating, WORKED, OWN);
    const places = ['sudokUI 1730', 'Other ratings, for reference', 'SE 4.2', 'Hard · HoDoKu 862'].map((name) => html.indexOf(name));
    expect(places.every((at) => at >= 0)).toBe(true);
    expect([...places].sort((a, b) => a - b)).toEqual(places);
    // HoDoKu's gauge leads only where HoDoKu does
    expect(html).not.toContain('import-stack');
    expect(drawn(CurrentRating, WORKED)).toContain('import-stack');
  });

  it('the guide names HoDoKu’s part, under the button about ours, whichever number is chosen', () => {
    for (const settings of [{}, OWN]) {
      const words = wordsOf(drawn(RatingExplainer, WORKED, settings));
      expect(words).toMatch(/How the sudokUI rating works .*HoDoKu rating The HoDoKu rating adds up the points/);
    }
  });

  it('calls our number a preview, and shows what the work is made of', () => {
    const words = wordsOf(drawn(CurrentRating, WORKED, OWN));
    expect(words).toMatch(/sudokUI 1730 Preview/);
    expect(words).toContain('May reveal how to solve it.');
    expect(words).not.toContain('Placing digits');
    Object.assign(useGame.getInitialState(), { won: true });
    const solved = wordsOf(decodeReactText(renderToStaticMarkup(createElement(CurrentRating))));
    expect(solved).toMatch(/Placing digits \d+% Locked candidates and pairs \d+% Harder steps \d+%/);
    expect(words).not.toContain('Experimental');
  });

  it('the SE rating has one decimal, written as each language writes it, and says when it is only a lower bound', () => {
    const se = (report: { rating: number; atLeast: boolean } | null) => {
      seAnswers = () => ({ state: 'answered', report });
      return wordsOf(drawn(CurrentRating, WORKED, OWN));
    };
    expect(se({ rating: 7, atLeast: false })).toContain('SE 7.0');
    expect(se({ rating: 11.3, atLeast: true })).toContain('SE at least 11.3');
    expect(se(null)).toContain('SE no number');
    seAnswers = () => ({ state: 'failed', why: 'timeout' });
    const failed = drawn(CurrentRating, WORKED, OWN);
    expect(failed).toContain('SE —');
    expect(failed).toContain('Try again');
    // the other two do not wait for it, or fail with it
    expect(failed).toContain('sudokUI 1730');
    expect(failed).toContain('Hard · HoDoKu 862');
    expect([['nb', nb], ['de', de]].map(([lang, ui]) => makeTranslator(lang as never, { ui } as never).num1(7))).toEqual(['7,0', '7,0']);
  });

  it('says that an estimate is one', () => {
    const words = wordsOf(drawn(CurrentRating, TRIAL, OWN));
    expect(words).toContain(`sudokUI about ${points(TRIAL)}`);
    expect(words).toContain('Experimental score. Few puzzles this hard have human timing data.');
    expect(words).not.toContain('Show the experimental score');
    // one under 2700 is no estimate for being hard: the rating had to try a digit where its methods ran out
    const lower = '....5...893.7...1..6....35....89..23..2.1.....7.5...8..5.......3471..8........7..';
    expect(points(lower)).toBe(2460);
    const said = wordsOf(drawn(CurrentRating, lower, OWN));
    expect(said).toContain('sudokUI about 2460');
    expect(said).toContain('Experimental score. The rating’s own short list of methods was not enough for this puzzle.');
    expect(said).not.toContain('Few puzzles this hard');
  });

  it('keeps the figure over 3000, and what it is made of, until it is asked for', () => {
    const html = drawn(CurrentRating, NUGGET, OWN);
    expect(wordsOf(html)).toContain('sudokUI 3000+');
    expect(html).toContain('Show the experimental score');
    expect(html).not.toContain(String(points(NUGGET)));
    expect(html).not.toContain('Harder steps');
  });

  it('a failed attempt offers another, and is not called beyond the rating', () => {
    answers = () => ({ state: 'failed', why: 'timeout' });
    const html = drawn(CurrentRating, WORKED, OWN);
    expect(html).toContain('Not worked out this time.');
    expect(html).toContain('Try again');
    expect(html).not.toContain('Beyond');
    answers = () => BEYOND;
    const beyond = drawn(CurrentRating, WORKED, OWN);
    expect(beyond).toContain('Beyond this rating');
    expect(beyond).not.toContain('Try again');
    expect(beyond).not.toContain('Harder steps');
  });

  it('where there is no number it says so to the ear, and why to everybody', () => {
    answers = () => BEYOND;
    expect(drawn(CurrentRating, WORKED, OWN)).toContain('<span aria-hidden="true">sudokUI —</span><span class="sr-only">sudokUI no number</span>');
    // a full grid opens as a game too, and is not beyond anything
    answers = () => ({ state: 'answered', report: { answer: { version: '1.0', status: 'solved' }, fixedForm: null, parts: null } });
    const full = drawn(CurrentRating, WORKED, OWN);
    expect(full).toContain('Every cell is filled, so there is nothing to rate.');
    expect(full).not.toContain('Beyond');
  });

  it('is not there, and asks for nothing, while the difficulty is hidden', () => {
    for (const ratingShown of ['hodoku', 'sudokui']) {
      expect(drawn(CurrentRating, WORKED, { ratingShown, hideRating: true })).toBe('');
      expect(drawn(CurrentRating, WORKED, { ratingShown }, { secret: true })).toBe('');
    }
    expect([...asked, ...seAsked].filter(Boolean)).toEqual([]);
  });

  it('is there again once the puzzle is solved, as the number in the top bar is', () => {
    const solved = () => (useGame.setState({ won: true }), Object.assign(useGame.getInitialState() as unknown as Record<string, unknown>, { won: true }), decodeReactText(renderToStaticMarkup(createElement(CurrentRating))));
    drawn(CurrentRating, WORKED, { ...OWN, hideRating: true });
    expect(solved()).toContain('sudokUI 1730');
    drawn(CurrentRating, WORKED, { hideRating: true });
    expect(solved()).toContain('Hard · HoDoKu 862');
  });
});

describe('the help', () => {
  const level = (html: string) => wordsOf(html).match(/Level and rating (How hard the puzzle is: its level and its [^.]*\. Higher is harder\.)/)?.[1];

  it('names the number the player chose, also while the difficulty is hidden, and then works nothing out', () => {
    expect(level(drawn(HELP, WORKED))).toBe('How hard the puzzle is: its level and its HoDoKu rating. Higher is harder.');
    expect(level(drawn(HELP, WORKED, { ratingShown: 'sudokui' }))).toBe('How hard the puzzle is: its level and its sudokUI rating, a preview. Higher is harder.');
    asked.length = 0;
    for (const [settings, info] of [[{ hideRating: true }, {}], [{}, { secret: true }]] as const) {
      const html = drawn(HELP, WORKED, { ratingShown: 'sudokui', ...settings }, info);
      expect(level(html)).toBe('How hard the puzzle is: its level and its sudokUI rating, a preview. Higher is harder.');
      expect(html).not.toContain('1730');
    }
    expect(asked.filter(Boolean)).toEqual([]);
  });
  const HELP = () => createElement(ButtonHelp, { t: en });
});

describe('the setting', () => {
  it('is HoDoKu until the player chooses, also for a player who saved settings before it was there', () => {
    expect(DEFAULTS.ratingShown).toBe('hodoku');
    const { merge } = useSettings.persist.getOptions();
    const { ratingShown: _, ...older } = DEFAULTS;
    expect((merge!(older, DEFAULTS) as typeof DEFAULTS).ratingShown).toBe('hodoku');
  });

  it('keeps the dotted line under the number until the player takes it off, also for a player who saved settings before the switch was there', () => {
    expect(DEFAULTS.scoreLine).toBe(true);
    const { merge } = useSettings.persist.getOptions();
    const { scoreLine: _, ...older } = DEFAULTS;
    expect((merge!(older, DEFAULTS) as typeof DEFAULTS).scoreLine).toBe(true);
    expect((merge!({ ...older, scoreLine: false }, DEFAULTS) as typeof DEFAULTS).scoreLine).toBe(false);
  });

  it('the sample of the top bar follows it, without HoDoKu’s gauge beside the other number', () => {
    const sample = () => createElement(HeaderSample, { hidden: false });
    const plain = drawn(sample, WORKED, { showGauge: true });
    expect(plain).toContain('234');
    expect(plain).toContain('rating-gauge');
    expect(plain).toContain('hodoku-mark');
    const own = drawn(sample, WORKED, { showGauge: true, ratingShown: 'sudokui' });
    // ours has no mark: one logo in the bar is enough
    expect(own).not.toContain('hodoku-mark');
    expect(own.split('brand-mark')).toHaveLength(2);
    expect(own).toContain('770');
    expect(own).not.toContain('234');
    expect(own).not.toContain('rating-gauge');
  });
});

describe('a number to look at, and nothing else', () => {
  // Levels, the S puzzles, dailies, records, links, pictures and the counts
  // are HoDoKu's whatever the player looks at (docs/sudokui-rating-app.md,
  // section 1). They cannot follow the choice by accident while none of
  // them can see it: these are the only files that may. (The counts know
  // which one is chosen, a word from a closed list on a start's line and
  // the owner's decision of 28 December 2026; the level and every number
  // on their lines stay HoDoKu's.)
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .map((f) => `src/${f.replace(/\\/g, '/')}`)
    .filter((f) => /\.tsx?$/.test(f) && !f.startsWith('src/sudokuiRating/') && !f.startsWith('src/content/locales/'));
  const having = (what: RegExp) => files.filter((f) => what.test(readFileSync(f, 'utf8'))).sort();

  it('only the choice’s own row, and the one hook that reads it, know the setting', () => {
    expect(having(/\bratingShown\b/)).toEqual(['src/state/playerRating.ts', 'src/state/settings.ts', 'src/state/telemetry.ts', 'src/ui/RatingChoice.tsx']);
    expect(having(/\buseShowsOwnRating\b/)).toEqual([
      'src/state/playerRating.ts',
      'src/ui/AimForRating.tsx',
      'src/ui/App.tsx',
      'src/ui/Appearance.tsx',
      'src/ui/Dialogs.tsx',
      'src/ui/Learn.tsx',
      'src/ui/RatingChoice.tsx',
      // You offers the direct path to the rating choices when HoDoKu is selected.
      'src/ui/You.tsx',
      'src/ui/YourRating.tsx',
      'src/ui/buttonHelp.tsx',
      // the player's own number stands in the top bar beside sudokUI's alone: beside HoDoKu's the title stands by itself
      'src/ui/youChip.ts'
    ]);
  });

  // (what the scan of files cannot see: the dialogs hold the number, the link, the picture's line and the records together)
  it('Share, and all of the win screen but that number, are the same whichever is chosen', () => {
    const share = () => createElement(ShareDialog, { onClose: () => {} });
    const plain = drawn(share, WORKED);
    expect(plain).toContain('Share this puzzle');
    expect(drawn(share, WORKED, { ratingShown: 'sudokui' })).toBe(plain);
    const win = () => createElement(VictoryDialog, { onNewGame: () => {}, onClose: () => {}, onRecord: () => {} });
    const words = drawn(win, WORKED);
    expect(words).toContain('Hard · HoDoKu rating 862');
    const own = drawn(win, WORKED, { ratingShown: 'sudokui' });
    expect(own).toContain('Hard · sudokUI rating 1730');
    const without = (html: string) => wordsOf(html).replace(/(HoDoKu rating 862|sudokUI rating 1730)( · \d+:\d\d)?/g, '#');
    expect(without(own)).toBe(without(words));
  });

  it('a number not yet known is left out of what the win screen says as it opens, and said when it comes', () => {
    answers = () => ({ state: 'waiting' });
    const html = drawn(() => createElement(VictoryDialog, { onNewGame: () => {}, onClose: () => {}, onRecord: () => {} }), WORKED, { ratingShown: 'sudokui' });
    const id = html.match(/aria-describedby="([^"]+)"/)![1];
    expect(html).toMatch(new RegExp(`id="${id}"[^>]*>Hard · \\d+:\\d\\d<`));
    expect(html).toContain('<span class="sr-only" role="status"></span>');
  });

  it('New aims on the chosen scale, with level restrictions only on HoDoKu’s scale', () => {
    const aim = () => createElement(AimSection, { onPlay: () => {} });
    const standard = drawn(aim, WORKED);
    expect(wordsOf(standard)).toContain('HoDoKu rating');
    expect(standard).toMatch(/aria-describedby="[^"]*aim-scale"/);
    const html = drawn(aim, WORKED, { ratingShown: 'sudokui' });
    expect(wordsOf(html)).toContain('sudokUI rating');
    expect(html).toContain('aria-label="sudokUI rating"');
    expect(html).toContain('min="500" max="3000" step="10"');
    expect(html).not.toMatch(/HoDoKu|4000|aim-info|radiogroup/);
  });

  it('the dial and search share only constants and types with the engine, and the game, its counts and links stay independent', () => {
    // (the player's own rating is made of the numbers of the puzzles they have finished: src/personalRating, src/state/ratingHistory.ts)
    expect(having(/from '[^']*sudokuiRating/)).toEqual([
      'src/personalRating/credit.ts',
      'src/personalRating/history.ts',
      'src/progress/copy.ts',
      'src/ratePage/ratePage.ts',
      'src/state/effortSearch.ts',
      'src/state/history.ts',
      'src/state/ownRating.ts',
      'src/state/ownRatingWorker.ts',
      'src/state/ratingHistory.ts',
      'src/ui/OwnRating.tsx',
      'src/ui/YourRating.tsx',
      'src/ui/aim.ts',
      'src/ui/ownRatingText.ts',
      'src/ui/scaleImage.ts'
    ]);
    // (the public checker has its engine in a worker too: it and its drawing take the version, where 3000+ begins, and types)
    const taken = (f: string) => readFileSync(f, 'utf8').match(/^.*from '[^']*sudokuiRating.*$/gm);
    expect(taken('src/ui/aim.ts')).toEqual(["import { SHOWN_UP_TO, STEP } from '../sudokuiRating/parameters';"]);
    expect(taken('src/state/effortSearch.ts')).toEqual(["import type { Report } from '../sudokuiRating';", "import { SHOWN_UP_TO } from '../sudokuiRating/parameters';"]);
    expect(taken('src/ratePage/ratePage.ts')).toEqual(["import { VERSION } from '../sudokuiRating/parameters';", "import type { Report } from '../sudokuiRating';"]);
    expect(taken('src/ui/scaleImage.ts')).toEqual(["import { SHOWN_UP_TO, VERSION } from '../sudokuiRating/parameters';"]);
    expect(having(/from '[^']*\/scaleImage'/)).toEqual(['src/ratePage/ratePage.ts']);
    // (a copy of the history says which version of the engine its lines are from, and takes nothing else of it)
    for (const f of ['src/progress/copy.ts', 'src/state/history.ts'])
      expect(readFileSync(f, 'utf8').match(/^.*sudokuiRating.*$/gm), f).toEqual(["import { VERSION } from '../sudokuiRating/parameters';"]);
    expect(having(/\buseOwnRating\b/)).toEqual(['src/state/ownRating.ts', 'src/ui/App.tsx', 'src/ui/Dialogs.tsx', 'src/ui/OwnRating.tsx', 'src/ui/YourRating.tsx', 'src/ui/buttonHelp.tsx']);
    expect(having(/from '[^']*\/seRating(Worker)?'|\buseSeRating\b/)).toEqual(['src/ratePage/ratePage.ts', 'src/state/seRating.ts', 'src/ui/OwnRating.tsx']);
    // the page takes types alone from the files the workers run, or it would carry both engines itself
    for (const f of files)
      for (const [line] of readFileSync(f, 'utf8').matchAll(/^.*from '[^']*(?:own|se)RatingWorker'.*$/gm)) expect(line, f).toMatch(/^import type \{[^}]*\} from /);
    expect(having(/import type \{[^}]*\} from '\.\/(own|se)RatingWorker'/)).toEqual(['src/state/ownRating.ts', 'src/state/seRating.ts']);
    for (const f of readdirSync('worker')) if (/\.ts$/.test(f)) expect(readFileSync(`worker/${f}`, 'utf8'), f).not.toMatch(/sudokuiRating|ownRating|seRating|explainer/);
  });
});

describe('the tab’s title', () => {
  it('a technique being read keeps the tab though the board’s number arrives meanwhile', async () => {
    const page = { title: 'sudokUI' };
    vi.stubGlobal('document', page);
    vi.resetModules();
    const { nameTab, nameTopic } = await import('../src/ui/tabTitle');
    nameTab('sudokUI');
    const close = nameTopic('sudokUI | X-Wing');
    nameTab('sudokUI | 1730');
    expect(page.title).toBe('sudokUI | X-Wing');
    const closeNext = nameTopic('sudokUI | Skyscraper');
    close();
    expect(page.title).toBe('sudokUI | Skyscraper');
    closeNext();
    expect(page.title).toBe('sudokUI | 1730');
    // a language chosen meanwhile names the tab itself (i18n.ts)
    const last = nameTopic('sudokUI | X-Wing');
    page.title = 'Gratis sudoku';
    last();
    expect(page.title).toBe('Gratis sudoku');
    vi.unstubAllGlobals();
  });
});
