# The SE rating, December 2026

SE is the number many hard-puzzle fans quote. It comes from Sudoku Explainer,
a program by Nicolas Juillerat. We have ported its rating to TypeScript, in
[src/explainer/](../src/explainer/README.md). That page has every detail. This
one is the short account.

Tap the number above the board to compare SE with HoDoKu and the
[sudokUI rating](sudokui-rating.md). The board and the dial in New can
use HoDoKu (the default) or sudokUI. SE is for reference only.

The public checker (`/sudoku-difficulty-rating/`) shows it to everyone since 25
December 2026, between our own rating and HoDoKu's: the number and its place on
the scale, never the step behind it, which would be a hint.

The owner's private page compares SE with the other two on the median times
of the closed dailies and doors ([how to read
it](connect-the-analytics.md#reading-the-rating-comparison)). Those SE ratings
are worked out ahead by `scripts/rating-insights.ts`, never on the server.

The board comparison spells out “Sudoku Explainer”. The public checker
and the card in Learn use the abbreviation “SE”.

## What it is

The program solves a puzzle step by step. At every step it takes the easiest
move it can find. Each kind of move has a price:

| Move | Rating |
|---|---|
| The last empty cell of a row, column or box | 1.0 |
| Hidden Single | 1.2 in a box, 1.5 in a row or column |
| Naked Single | 2.3 |
| Naked Pair | 3.0 |
| XY-Wing | 4.2 |
| Chains | from 6.5 up |
| Chains that lean on other chains | from 9.5 up |

**The SE rating is the price of the dearest move on the way (ER).** So it says
how hard the hardest step is. It doesn't say how many hard steps there are, or
how long the puzzle takes a person. HoDoKu's score adds up every step, so the
two often disagree.

The port also gives two smaller numbers. ED is the price of the first step. EP
is the highest price up to the first digit placed. The app doesn't need them.

## What it was checked against

We compared it with SukakuExplainer 1.18.1, a later version of the same
program, set to the rules and ratings of Sudoku Explainer 1.2.1. We did not run
the original 1.2.1.

On 24 December 2026 the port gave the same rating, and the same path step for
step, for all 14,005 puzzles of the answer key: 12,472 made by sudokUI's own
generator and 1,533 of the Cloud Sudoku data set (CC0). It did the same for
7,847 more, chosen to be hard or odd. That shows agreement on those puzzles. It
doesn't prove it for every puzzle.

The tests hold it there with 2,322 of these puzzles and 134,250 steps. Most are
from our own generator or from Cloud Sudoku. Eleven are a well-known public
puzzle or a small change to one. The rest of the test positions are made up or
lie on the paths of such puzzles. The tests say which.

The port is frozen. It is meant to be Sudoku Explainer, oversights included,
and not to be improved. It is never used for hints.

## How fast it is

On one core of a server at 2.1 GHz:

| SE | Usual time | 95 of 100 puzzles within |
|---|---|---|
| to 4.5 | under 1 ms | 3 ms |
| 4.6 to 7.5 | 1 to 5 ms | 16 ms |
| 7.6 to 8.5 | 23 ms | 62 ms |
| above 8.5 | 73 ms | 176 ms |

A few monsters are far slower. Golden Nugget (11.9) took 39 to 55 seconds, and a
phone is slower than a server. So the app runs it in a worker of its own
(`src/state/seRatingWorker.ts`), only while the card is open or the checker
waits for it, and gives it 6 seconds. When they are up, the port says "at least" with the number it is sure
of.

## The licence

This is our reading, not a lawyer's.

- The original is under the GNU Lesser General Public License (LGPL). The
  headers of its files name no version. The licence file beside them is version
  2.1.
- Section 3 of that licence lets anyone put a copy under the ordinary GNU
  General Public License (GPL) instead, version 2 or a newer one. We chose
  version 3, which sudokUI is under.
- In return, every notice that named the LGPL must name the GPL, with nothing
  else in it changed. Each ported file opens with the original's own notice,
  altered in that one place.
- Both licences ask us to say that we changed the files, and when. A second
  notice in each file does.
- It goes one way. Our copy can't go back to the LGPL. The original keeps its
  own licence.

So whatever uses the port must follow the GPL. The sudokUI rating's engine,
`src/sudokuiRating/`, takes nothing from it, nor from the HoDoKu rater, so that
it can come under another licence one day. A test holds that too.

## Run it again

```bash
npx vitest run tests/explainer
npx vite-node scripts/explainer-compare.ts -- tests/fixtures/explainer-key-2026-12.txt.gz --cap 60000
```

The first is the tests, one to two minutes of work that Vitest does side
by side. The second prints how many ratings and paths agree, and the times. For
a new answer key you need Java and the original program.
[src/explainer/README.md](../src/explainer/README.md) has the command and the
exact version.
