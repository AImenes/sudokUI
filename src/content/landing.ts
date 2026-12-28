// Copy for the static landing pages: what sudokUI does, addressed to the
// things people actually search for. Every sentence describes behaviour
// that exists in the app; when a feature changes, change it here too.
import { TECHS, ALL_TECHS, PRACTICE_TECHS } from '../engine/ratings';
import { OUR_RATING_URL, RATING_URL } from './staticRoutes';

export { OUR_RATING_URL, RATING_URL };

/** Project lineage from the upstream READMEs and GitHub fork relationship.
 * These are links to HoDoKu projects, separate from the sudokUI rater. */
export const HODOKU_CREDIT = {
  en: 'Thank you to Bernhard Hobiger for creating HoDoKu and sharing its source on {original}. On GitHub, {parent} started from that code. Thanks to {fork} and its contributors for continuing the work in their fork.',
  nb: 'Takk til Bernhard Hobiger som laget HoDoKu og delte kildekoden på {original}. På GitHub tok {parent} utgangspunkt i denne koden. Takk til {fork} og alle som har bidratt til å videreutvikle programmet der.',
  es: 'Gracias a Bernhard Hobiger por crear HoDoKu y compartir el código en {original}. En GitHub, {parent} partió de ese código. Gracias a quienes continúan ese trabajo en la bifurcación {fork}.',
  de: 'Danke an Bernhard Hobiger für HoDoKu und den offenen Quellcode auf {original}. Auf GitHub entstand daraus {parent}. Vielen Dank an {fork} und alle, die diese Arbeit in ihrem Fork fortsetzen.',
  fr: 'Merci à Bernhard Hobiger d’avoir créé HoDoKu et publié son code sur {original}. Sur GitHub, {parent} a repris ce code. Merci à {fork} et à toutes les personnes qui poursuivent ce travail dans leur version.'
};

const implemented = ALL_TECHS.filter((t) => TECHS[t].implemented).length;

export interface LandingSection {
  heading: string;
  paragraphs: string[];
  /** points under the paragraphs, each a sentence or two */
  points?: string[];
  /** the article about our rating: the tests' table under these paragraphs, and what is said below it (learnPages.ts, pairsTable) */
  table?: { caption: string; columns: [string, string]; coin: string; after: string[] };
}

/** where the article's {names} lead: the code and the documents, on GitHub */
const REPO = 'https://github.com/AImenes/sudokUI';
export const OUR_RATING_LINKS: Record<string, { label: string; href: string }> = {
  engine: { label: 'src/sudokuiRating', href: `${REPO}/tree/main/src/sudokuiRating` },
  python: { label: 'sudokui_rating.py', href: `${REPO}/blob/main/src/sudokuiRating/python/sudokui_rating.py` },
  recipe: { label: 'sudokui-rating-definition.md', href: `${REPO}/blob/main/docs/sudokui-rating-definition.md` },
  tests: { label: 'sudokui-rating-evidence.md', href: `${REPO}/blob/main/docs/sudokui-rating-evidence.md` },
  personal: { label: 'src/personalRating', href: `${REPO}/tree/main/src/personalRating` },
  simulation: { label: 'personal-rating-simulation.py', href: `${REPO}/blob/main/scripts/personal-rating-simulation.py` },
  issues: { label: 'GitHub', href: `${REPO}/issues` }
};

/**
 * The share of pairs each rating puts in the order people's times do, in
 * percent: all grades, and both puzzles Hard or above
 * (docs/sudokui-rating-evidence.md, section 2). Ours is the careful row,
 * its fitted numbers learned from the other site alone.
 */
export const PAIRS_IN_ORDER: readonly { name: string; shares: readonly [number, number] }[] = [
  { name: 'sudokUI', shares: [80, 80] },
  { name: 'SE', shares: [65, 54] },
  { name: 'HoDoKu', shares: [64, 65] }
];

export interface LandingPage {
  /** canonical URL path, with leading and trailing slash */
  url: string;
  /** short name for breadcrumbs and navigation */
  name: string;
  title: string;
  description: string;
  h1: string;
  lead: string;
  sections: LandingSection[];
  cta: { label: string; href: string };
  /** replaces the call to action with a paste-a-puzzle box, so labelled */
  puzzleBox?: string;
  /** further reading, shown as links under the call to action */
  related: { label: string; href: string }[];
}

export const LANDING_PAGES: LandingPage[] = [
  {
    url: '/daily-sudoku/',
    name: 'Daily sudoku',
    title: 'Daily sudoku: the same puzzle for everyone | sudokUI',
    description:
      'One new sudoku every day, identical for every player in the world. Free, no account, no ads. Solve today’s puzzle and compare times with friends.',
    h1: 'Daily sudoku',
    lead: 'One new sudoku every day, identical for every player in the world. Solve it, then compare times with friends who played the very same board.',
    sections: [
      {
        heading: 'How it works',
        paragraphs: [
          'A new puzzle opens at midnight in your time zone. Solve it without help and you can send your time on the puzzle date or up to 7 days later. The summary shows the number of unassisted results submitted. A rounded typical time appears after 10 submissions and updates every 10 more.'
        ]
      },
      {
        heading: 'How hard is it?',
        paragraphs: [
          'The daily is usually Medium or Hard. The top bar shows the level and HoDoKu score by default. To keep both hidden until you finish, turn on “Hide difficulty while playing” in Settings.'
        ]
      },
      {
        heading: 'A fair race',
        paragraphs: [
          'The daily starts with automatic candidates off for everyone. Finish without anything from the Assist box, such as hints, checks or automatic candidates, and the result counts as an unassisted solve.',
          'For a timed solve, “Challenge a friend” shares your time and a link to the puzzle. If your device has no share menu, the app copies the message. For an untimed solve, use “Share puzzle” to send the puzzle without a time.'
        ]
      }
    ],
    cta: { label: 'Play today’s daily', href: '/#daily' },
    related: [
      { label: 'How the HoDoKu rating works', href: RATING_URL },
      { label: 'Every technique explained', href: '/learn/' }
    ]
  },
  {
    url: '/sudoku-solver/',
    name: 'Sudoku solver',
    title: 'Sudoku solver that explains every step | sudokUI',
    description:
      'Enter a sudoku with exactly one solution. Follow one solution path step by step, with moves explained on the board and brute force as a fallback.',
    h1: 'A sudoku solver that explains every step',
    lead: 'Enter a valid sudoku with exactly one solution. sudokUI explains each move on the board. If it finds no logical step under your settings, Steps can place a digit by brute force and continue.',
    sections: [
      {
        heading: 'Enter your puzzle',
        paragraphs: [
          'Choose Import and paste the puzzle as 81 characters (digits, with dots or zeros for empty cells), or choose New, then Type it in, and type the givens onto the board. sudokUI checks that the puzzle has exactly one solution before it starts.'
        ]
      },
      {
        heading: 'See the whole solution path',
        paragraphs: [
          'Steps shows one complete path. At each position it uses the first move it finds under your settings. It marks the step worth the most sudokUI points as the crux, unless the path consists entirely of singles. Select a step to see the board just before it.'
        ]
      },
      {
        heading: 'Or take one step at a time',
        paragraphs: [
          'Hint names the technique and can show you the move before you apply it. Scan shows one example for each enabled technique it finds in this position. Check flags wrong digits.'
        ]
      },
      {
        heading: `Explore ${ALL_TECHS.length} techniques`,
        paragraphs: [
          `The guide explains ${ALL_TECHS.length} techniques. Practise ${PRACTICE_TECHS.length} of them on real puzzles. Before showing a hint, sudokUI checks its placements and eliminations against the solution.`
        ]
      },
      {
        heading: 'Solving on your device',
        paragraphs: [
          'The solver runs on your device without an account or ads. Once loaded, it works offline. By default, when you play online, the app reports game starts and completions without a player ID. You can turn these counts off in Settings.'
        ]
      }
    ],
    cta: { label: 'Open the solver', href: '/' },
    puzzleBox: 'Solve this puzzle',
    related: [
      { label: 'Every technique explained', href: '/learn/' },
      { label: 'How the HoDoKu rating works', href: RATING_URL }
    ]
  },
  {
    url: '/hodoku/',
    name: 'HoDoKu',
    title: 'HoDoKu-compatible sudoku ratings in your browser | sudokUI',
    description:
      'Check a sudoku’s difficulty in your browser using HoDoKu’s rating rules. Use sudokUI on a phone, tablet, Mac or PC, even offline.',
    h1: 'HoDoKu-compatible ratings, in your browser',
    lead: 'sudokUI uses HoDoKu’s rating rules in your browser. Play on a phone, tablet or computer with nothing to install. Once loaded, the app also works offline.',
    sections: [
      {
        heading: 'What HoDoKu is',
        paragraphs: [
          'HoDoKu is a free sudoku generator, solver, trainer and analyser by Bernhard Hobiger, written in Java and released under the GPLv3. Its technique catalogue and scores became a common reference for rating sudoku difficulty. Bernhard Hobiger released version 2.2 in 2012.'
        ]
      },
      {
        heading: 'What sudokUI shares with it',
        paragraphs: [
          'sudokUI follows the technique order and scoring rules of HoDoKu 2.2. sudokUI matched HoDoKu’s level, exact score and solving path on all 12,472 puzzles generated by sudokUI for the test.',
          'The five difficulty levels are HoDoKu’s as well, with HoDoKu’s limits: Easy (800), Medium (1000), Hard (1600), Unfair (1800) and Extreme with no limit. A puzzle’s level is the highest level of any technique on its solve path, raised while its score is above the limit, as in HoDoKu.'
        ]
      },
      {
        heading: 'Where they differ',
        paragraphs: [
          'sudokUI is an independent project and is not affiliated with HoDoKu.',
          'For hints, Steps and practice sudokUI uses a solver of its own. It adds techniques HoDoKu does not have, such as WXYZ-Wing, Chute Remote Pair, 3D Medusa, Fireworks, Tridagon and Exocet, and it leaves out a few of HoDoKu’s, such as Mutant and Kraken Fish. So the path its hints take can differ from HoDoKu’s, and the scores of its steps do not always add up to the rating.',
          'sudokUI also has a rating of its own, a preview you can switch on in Settings. It estimates how much work a puzzle is for a person, and was tuned on solving times from two other sites. The HoDoKu rating stays the default: it is the standard anyone can check in HoDoKu itself.',
          'New game also offers two narrower picks HoDoKu does not have: Beginner, the Easy puzzles scoring 400 or less, and Nightmare, the Extreme puzzles scoring over 3000. A puzzle’s level is always one of HoDoKu’s five.'
        ]
      },
      {
        heading: 'The same puzzle in both',
        paragraphs: [
          'To compare ratings, paste the same 81 characters into both programs. HoDoKu searches cell by cell, so rotating the grid or swapping digits can change the rating. In sudokUI, paste the puzzle into Import and choose Reveal rating. Load the puzzle to see the solution path in Steps or the techniques available now in Scan.'
        ]
      }
    ],
    cta: { label: 'Open sudokUI', href: '/' },
    related: [
      { label: 'How the HoDoKu rating works', href: RATING_URL },
      { label: 'Score of every technique', href: `${RATING_URL}#scores` },
      { label: 'Why the sudokUI rating?', href: OUR_RATING_URL },
      { label: 'HoDoKu’s own site', href: 'https://hodoku.sourceforge.net/' }
    ]
  },
  {
    url: OUR_RATING_URL,
    name: 'The sudokUI rating',
    title: 'Why the sudokUI rating? One number for the work it takes',
    description:
      'What the sudokUI rating measures, how it did against people’s solving times, where it still goes wrong, and where to find the open code.',
    h1: 'Why the sudokUI rating?',
    lead: 'One number for how much work a sudoku is for a person. This is how it works, how it did in our tests, and where it still goes wrong.',
    sections: [
      {
        heading: 'A name and a number are two things',
        paragraphs: [
          '“Hard” is a name. It tells you what kind of puzzle to expect. “1730” is a number. It lets you put two Hard puzzles in order.',
          'sudokUI keeps the two apart. The names, from Easy to Extreme, come from HoDoKu, a free sudoku program, and your records and times are kept by them. The sudokUI rating is only a number. If you choose it, no puzzle you have played changes its name.',
          'The two mostly agree, but not always. A Medium puzzle can get a higher number than a Hard one.'
        ]
      },
      {
        heading: 'What HoDoKu and SE are good at',
        paragraphs: [
          'HoDoKu adds up the cost of the steps along its solution path. SE rates the hardest step on its own path. You might find a different way through the same puzzle.',
          'Does HoDoKu’s score really see that? We tested it against people’s solving times on a British sudoku site. Take two puzzles that the site gave the same grade, close in time, and whose hardest step has the same SE rating. HoDoKu’s score still says which one takes people longer in 62% of the pairs, where a coin would get 50%. It adds up every step, also those that a rating of the hardest step cannot see.',
          'Neither was ever adjusted to match people’s solving times. Tap the number above the board to compare all three ratings. Under “Show on board”, choose HoDoKu or sudokUI. SE is for reference. In New, set the dial to find a puzzle on your chosen scale.'
        ]
      },
      {
        heading: 'What ours measures',
        paragraphs: [
          'We do not give every technique a price of its own. We ask how long a person looks for the next thing. Three things decide most of that:'
        ],
        points: [
          'How much there is to find. When nine digits can be placed right now, you soon see one. When only one can, you search the whole grid.',
          'How crowded the grid is when you are stuck. A pattern is harder to find among 150 pencil marks than among 60.',
          'The first time your usual methods are not enough. You have to look at the grid in a new way. That costs a lot once, and much less after that. Looking for long chains counts double, and looking for the very hardest steps many times more.'
        ]
      },
      {
        heading: 'From work to a number',
        paragraphs: [
          'The program searches for digits as 101 imaginary solvers, each with slightly different luck. It averages their work. It adds the work of eliminations and the extra effort of the first difficult transition. In the usual range, 500 points more means about two to two and a half times the work.',
          'Twice the work is not twice the time. On that British site, 1000 points more meant about twice as long from an easy puzzle to a hard one, and about one and a half times as long between two hard ones. Players of a Chinese app slow down more.',
          'A gap under 100 points tells you little. Between two hard puzzles that close, the order is right only a little more often than a coin would be.'
        ]
      },
      {
        heading: 'How it did',
        paragraphs: [
          'The British site printed daily puzzles together with the average time its readers reported. We took pairs of puzzles with the same printed grade, from the same weekday and close in time. Then we asked each rating which of the two took people longer.'
        ],
        table: {
          caption: 'Pairs put in the right order',
          columns: ['All puzzles', 'Both Hard or above'],
          coin: 'The line marks 50%, what a coin would get. Hard is HoDoKu’s level.',
          after: [
            'There were 6403 pairs, and in 1440 of them both puzzles were Hard or above. The puzzles in each pair appeared no more than 91 days apart. Ties in time or rating counted half. The one point between SE and HoDoKu overall is too close to call. In the Hard subset, the rounded figures put HoDoKu eleven points ahead.',
            'Our row is the careful one. The rating was built partly on puzzles from this same site, which could give it a home advantage. Three prices in it were set from people’s solving times, most of them from this site. For this table we set those three again, from the Chinese app’s times alone. The version in sudokUI gets 81% and 80%.',
            'The comparison is not quite even. HoDoKu’s score and the SE rating were never adjusted to match people’s times, and ours was. Another open rating that was adjusted to times got 78% and 71% in the same test, as counted by one of the two AIs that designed ours. And a research model we built from everything HoDoKu and SE know, adjusted to the British times, does as well as ours on the hard pairs.',
            'Every test, with what failed and what we dropped, is in {tests}.'
          ]
        }
      },
      {
        heading: 'Where it still goes wrong',
        paragraphs: ['The rating is a preview, and HoDoKu’s is the one sudokUI shows until you choose ours. These are the reasons:'],
        points: [
          'It speaks about people who finished. It says little about how many give up.',
          'From 2700 up there is hardly any human time behind it. sudokUI then writes the number as ~2720, and the highest ones as 3000+. A few lower numbers get the ~ too, where the rating’s own short list of methods was not enough.',
          'We decided what it should count with puzzles from the British site and the Chinese app in view. It has not yet been tested on a site it has never seen.',
          'It can be too high for a puzzle where the hardest step is one easy triple.',
          'No sudoku expert has checked it yet. Two AIs from different companies designed it, and the second repeated most of the tests with code of its own.'
        ]
      },
      {
        heading: 'A rating of your own',
        paragraphs: [
          'Like chess and climbing, sudokUI lets you track your progress with a number of your own. Turn on Personal rating under Settings › Ratings. It always uses the sudokUI scale, even when the board shows HoDoKu.',
          'Your rating reflects what you have achieved. It appears after ten qualifying solves. Until the twentieth it is your fifth highest credit. Without help, the credit for a puzzle is its sudokUI rating, up to 3000 points. Help can reduce it. After twenty, a higher credit pulls your rating up by a tenth of the gap, 50 points at most. An easier solve leaves it alone unless you were shown a step on a puzzle just below your rating. Then it can fall by up to 20.',
          'Once your rating appears, New › Challenge me looks for a puzzle just above it. The button is available while your rating is visible and below 3000.',
          'Solving one 2200 does not make you a 2200 player. Speed earns no extra points, and leaving a puzzle costs nothing. Nine titles mark the way, from Novice to Grandmaster. The first comes with your rating. The other targets range from 1000 to 2500. You keep every title you earn.',
          'We look at your last 20 qualifying solves for each title, skipping puzzles rated more than 400 points below its target. For Expert, puzzles rated 1600 or higher take a spot. Five must earn at least 2000 points each after help. A new puzzle can push an old one out of the 20, so your progress can change before you earn the title.',
          'Your history stays on this device. You can hide your rating and keep recording solves, or erase your history separately. There is no account or leaderboard. We tested the rule on simulated players. It still needs testing with real people.'
        ]
      },
      {
        heading: 'Use it in your own project',
        paragraphs: [
          'The code is free software under the GPL, version 3, and written to be reused. The engine needs nothing else from sudokUI. If you like it, use it. If you pass on a program with this code in it, that program must be under the GPL too, with its source. Please say which version your numbers come from. This one is 1.0.'
        ],
        points: [
          'The engine in TypeScript: {engine}',
          'The same engine in Python, with the same numbers: {python}',
          'The recipe step by step, with test puzzles, to build it in any language: {recipe}',
          'The personal rating: {personal}',
          'The simulated players we tried it on: {simulation}',
          'A puzzle where the number is clearly wrong helps us most. Tell us on {issues}.'
        ]
      }
    ],
    cta: { label: 'Rate your own puzzle', href: RATING_URL },
    related: [
      { label: 'How the HoDoKu rating works', href: `${RATING_URL}#how-it-works` },
      { label: 'About HoDoKu', href: '/hodoku/' },
      { label: 'Every technique explained', href: '/learn/' }
    ]
  },
  {
    url: '/how-the-best-solve/',
    name: 'Solving faster',
    title: 'How to solve sudoku faster | sudokUI',
    description:
      'Practise solving sudoku faster. Scan for singles, try Snyder notation and learn when to add candidates, with a routine you can use on paper or in sudokUI.',
    h1: 'How to solve sudoku faster',
    lead: 'Try scanning the grid before you write down every candidate. Add notes when you need them. Here is a routine you can practise on paper or in sudokUI.',
    sections: [
      {
        heading: 'Start with a scan',
        paragraphs: [
          'Pick a digit and find a box where it is missing. Look along each row and column that crosses the box. If the digit already appears there, it cannot go in any cell of the box on that line.',
          'If just one empty cell in the box remains possible, put the digit there. You found a hidden single by cross-hatching. Try the same digit in the other boxes before you move to the next digit.',
          'After scanning the boxes for digits 1 to 9, check every row and column for hidden singles. Does a missing digit have only one possible place? Then check each empty cell for a naked single. Does only one digit fit? Whenever you place a digit, recheck its row, column and box, then repeat the sweep.'
        ]
      },
      {
        heading: 'Snyder notation',
        paragraphs: [
          'In Snyder notation, named after Thomas Snyder, you mark a digit in a box only when it has exactly two possible places. Use Corner to mark both cells. If two digits are each confined to the same two cells, they form a hidden pair.',
          'Suppose the only places for 6 in the middle-left box are r4c1 and r5c1. Both are in column 1, so you can rule out 6 everywhere else in that column. This is pointing.'
        ]
      },
      {
        heading: 'A practice order to try',
        paragraphs: [
          'After singles, look for pointing and claiming. For claiming, check the entire row or column. If every possible place for a missing digit lies in one box, rule it out in the rest of that box. Next, look for naked and hidden pairs and triples. Add full candidate lists as needed.',
          'Try X-Wing, Skyscraper and 2-String Kite on a single digit, then XY-Wing and W-Wing on bivalue cells, then chains. The guide groups techniques by family. The rater uses HoDoKu’s fixed order and falls back to brute force if needed. Hint and Steps use the first move they find under your settings.',
          'Check again for singles after each elimination. Removing one candidate can leave a digit with just one possible place, or a cell with just one possible digit.'
        ]
      },
      {
        heading: 'Expert puzzles: candidates, then links',
        paragraphs: [
          'When singles run out, look for a digit with only two places left in a unit or a cell with only two candidates. In either case exactly one of the two options is true. Try following the consequences of each choice. If both paths rule out the same candidate, you can remove it. Colouring helps you keep track of the two possibilities.',
          'Use uniqueness deductions only if you know or assume the puzzle has exactly one solution. In a Unique Rectangle, filling all four corners with just the same two digits would let you swap those digits and get another solution. At least one corner must therefore take a different digit.'
        ]
      },
      {
        heading: 'Practise one pattern at a time',
        paragraphs: [
          'Choose a technique in Learn. By default, Practice opens a puzzle at a move where you can use it. To solve from the start, turn off “Jump to the technique” in Settings under Practice.',
          'To plan your practice, choose “Most worth learning first” in the guide. The ranking uses a sample of puzzles generated by sudokUI. It multiplies each technique’s sudokUI point value by the share of puzzles where the full solver used it at least once.'
        ]
      },
      {
        heading: 'How Hint and Scan read your marks',
        paragraphs: [
          'New games start with Auto candidates off. Practice turns them on when it skips ahead to the technique.',
          'Snyder marks are partial. When asked, choose “They are partial notes”. Hint and Scan use the placed digits and any eliminations already applied. A missing mark alone rules nothing out.',
          'Choose “They are my remaining candidates” only if every marked cell lists all its remaining candidates. Hint and Scan then read each cell’s corner and centre marks together. Both tools count as help.'
        ]
      }
    ],
    cta: { label: 'Play sudokUI', href: '/' },
    related: [
      { label: 'Every technique explained', href: '/learn/' },
      { label: 'How the HoDoKu rating works', href: RATING_URL }
    ]
  }
];

export const COUNTS = {
  catalogued: ALL_TECHS.length,
  implemented,
  practice: PRACTICE_TECHS.length
};
