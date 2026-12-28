// The words the rating page's script says (ratePage.ts), in the page's
// language. They are the app's own (src/content/locales/ui.<lang>.ts, keyed
// by their English, as src/content/i18n.ts reads them): Load's refusals as
// the Import dialog says them, "Rating…", the picture's link and its tick,
// and the few the page alone says. The page carries the ones it needs in
// its language, written into it when it is built (learnPages.ts,
// ratingPage), so the script fetches no table of words, and in the order of
// PAGE_KEYS, which the script holds, so the page carries the words alone
// and stays light: nothing for English, whose words are the keys
// themselves.
//
// PAGE_KEYS lists every key the script and the words it borrows
// (src/content/importWords.ts) can ask for; tests/ratePage.test.ts holds it
// to exactly the keys those files use, so a key added there comes with its
// translations here.
import type { Lang } from '../state/settings';
import type { Level, LevelPick, Tech } from '../engine/ratings';
import type { Words } from '../content/importWords';

/** every key the page's script can say: its own (ratePage.ts) and Load's refusals (importWords.ts) */
export const PAGE_KEYS: readonly string[] = [
  // the page's own
  'Rating…',
  '{level} · HoDoKu {score}',
  'Save rating as PNG',
  'Share rating as PNG',
  'Saved',
  'Put sudokui.app on the picture',
  'Reveal the crux',
  'Play this puzzle',
  'Play this puzzle in sudokUI',
  'The crux: {tech} ({level}, {score}), the single most expensive step of HoDoKu’s solving path.',
  'This link is to a day’s puzzle rather than a puzzle itself. Open it in sudokUI to see its rating.',
  'The rating could not be worked out here. Check your connection and try again.',
  // sudokUI's own rating and the SE rating, as the app's card says them (src/ui/OwnRating.tsx)
  'Preview||the rating is still being tested',
  'Working it out…',
  'being worked out',
  'no number',
  'about {n}',
  'at least {n}',
  '{n} or more',
  'sudokUI {score}',
  'SE {score}',
  'Not worked out this time.',
  'Try again',
  'Every cell is filled, so there is nothing to rate.',
  'Beyond this rating: the puzzle has one solution, but this version cannot tell how a person would get there.',
  'Experimental score. Few puzzles this hard have human timing data.',
  'Experimental score. The rating’s own short list of methods was not enough for this puzzle.',
  'Show the experimental score',
  'Estimated work',
  'Placing digits',
  'Locked candidates and pairs',
  'Harder steps',
  '{p}%',
  'Rates the hardest step alone, from {low} to about {high}.',
  'Each number is on a scale of its own, so do not compare one with another.',
  'Copy the ratings as text',
  'Copied',
  // why Load refuses what was pasted (importWords.ts), and the notice's names for where a link came from
  'another sudoku site',
  'a sudokUI link',
  'diagonals',
  'an anti-knight rule',
  'an anti-king rule',
  'disjoint groups',
  'a non-consecutive rule',
  'extra regions',
  'irregular regions',
  'windoku regions',
  'odd and even cells',
  'thermometers',
  'palindromes',
  'renban lines',
  'whisper lines',
  'between lines',
  'region sum lines',
  'entropic lines',
  'lines',
  'killer cages',
  'cages',
  'little killer sums',
  'sandwich sums',
  'X-sums',
  'skyscrapers',
  'kropki dots',
  'XV pairs',
  'clones',
  'arrows',
  'quadruples',
  'minimum and maximum cells',
  'text and shapes',
  'shapes on the grid',
  'negative constraints',
  'fog of war',
  'other rules',
  "This short link only works on the site it came from. Copy a link that carries the puzzle itself from that site's share or export menu, or paste the puzzle as 81 characters.",
  'This is a variant puzzle ({list}); sudokUI plays classic sudoku only.',
  'This puzzle is not 9×9; sudokUI plays classic 9×9 sudoku only.',
  'The puzzle in this link could not be read.',
  'This link carries no puzzle.',
  'The pencil-mark grid could not be read: it needs 9 rows of 9 cells, each a digit or its candidates.',
  "A puzzle needs exactly 81 characters (digits and dots), a sudokUI link, or a puzzle's link from another sudoku site that sudokUI can read.",
  'This link looks cut off, so the entries and marks it shared could not be loaded',
  'The entries and marks this link shared could not be read',
  'Only {n} given. A puzzle needs at least 17 to have a unique solution.',
  'Only {n} givens. A puzzle needs at least 17 to have a unique solution.',
  'Conflicting givens: two {digit}s share a row, column or box.',
  'That is not a valid puzzle.',
  'This grid is already solved.',
  'The puzzle has no solution.',
  'The puzzle has more than one solution.',
  'The puzzle could not be rated.'
];

/** the words written into the page for its script (learnPages.ts, ratingPage): its language's, and where its links go */
export interface PageWords {
  lang: Lang;
  /** the app in the page's language: '/', '/nb/', '/es/' */
  app: string;
  /** the Learn pages in the page's language: '/learn/', '/nb/learn/' */
  learn: string;
  /** PAGE_KEYS in the page's language, in their order, null where the language has none; none at all for English */
  ui: (string | null)[];
  /** the levels' names in the page's language; none for English */
  levels: Partial<Record<Level, string>>;
  /** the techniques with a name of their own in the page's language */
  techs: Partial<Record<Tech, string>>;
}

/** what one language's tables hold, as the app's locale has them (src/content/i18n.ts, AppLocale) */
export interface PageTables {
  ui: Record<string, string>;
  levels: Record<LevelPick, string>;
  techNames: Partial<Record<Tech, string>>;
}

const LEVEL_NAMES: readonly Level[] = ['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'];

/** the page's words in a language, from that language's tables; English needs none */
export function pageWords(lang: Lang, tables?: PageTables): PageWords {
  const at = lang === 'en' ? '' : `/${lang}`;
  const base = { lang, app: `${at}/`, learn: `${at}/learn/` };
  if (lang === 'en' || !tables) return { ...base, ui: [], levels: {}, techs: {} };
  // by their place in PAGE_KEYS, so the page carries each key's words and not its English too
  const ui = PAGE_KEYS.map((key) => tables.ui[key] ?? null);
  const levels: Partial<Record<Level, string>> = {};
  for (const level of LEVEL_NAMES) levels[level] = tables.levels[level];
  return { ...base, ui, levels, techs: { ...tables.techNames } };
}

/** fills {name} placeholders; one without a value stays as it is (as src/content/i18n.ts, fill) */
const fill = (text: string, vars?: Record<string, string | number>) =>
  vars ? text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole)) : text;

/** the page's translator: a key in its language, English where it has none (as the app's) */
export interface PageTranslator extends Words {
  level(level: Level): string;
  /** a number with one decimal, written the language's way: 7.1 or 7,1 */
  num1(n: number): string;
}

export function translatorOf(words: PageWords): PageTranslator {
  const table = new Map<string, string>();
  PAGE_KEYS.forEach((key, i) => {
    const said = words.ui[i];
    if (typeof said === 'string') table.set(key, said);
  });
  const t = ((text: string, vars?: Record<string, string | number>) => fill(table.get(text) ?? text.split('||')[0], vars)) as PageTranslator;
  t.level = (level) => words.levels[level] ?? level;
  t.num1 = (n) => new Intl.NumberFormat(words.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
  return t;
}
