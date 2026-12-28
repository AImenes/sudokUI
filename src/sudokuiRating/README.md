# The sudokUI rating engine

One number for how much work a sudoku is for a person. Version 1.0, a preview.

**[▶ Watch the sudokUI 2.2 rating video on YouTube](https://youtu.be/gwS4R4n3wL8)** · [Try the one-clue example](https://sudokui.app/sudoku-difficulty-rating/#sudokui) · [Read the evidence](../../docs/sudokui-rating-evidence.md)

This folder is the whole engine. It imports nothing from the rest of the app,
needs no package, reads no clock and draws no random numbers. The same puzzle
gives the same answer in every program that follows the definition, and so
does every turned or relabelled copy of it.

```ts
import { answer } from './sudokuiRating';

answer('..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..');
// { version: '1.0', status: 'rated', rating: 1730, estimate: false, work: 1002,
//   digits: 404216, rounds: 110612, wall: 487500, numberOfRounds: 2, highestRung: 1 }
```

The files import each other without endings (`./rate`), so use a bundler. To
try it alone, put the lines above in `main.ts`, beside a copy of this folder,
with `console.log(answer(...))` in the last one, and run:

```bash
npx tsx main.ts
```

The same in Python, which needs nothing installed:

```bash
python3 sudokuiRating/python/sudokui_rating.py <81 characters>
```

## What you get

`answer(puzzle)` takes 81 characters in reading order: 1 to 9, and a dot or 0
for an open cell. It trims nothing. It always answers with a `version` and a
`status`:

| Status | Meaning |
|---|---|
| `rated` | One solution, and the recipe finished. Only this one has a number |
| `invalid` | Not 81 cells, a strange sign, or a digit twice in a row, column or box |
| `solved` | No open cell |
| `no-solution` | Breaks no rule so far, but can't be finished |
| `several-solutions` | More than one way to finish |
| `beyond` | One solution, but this version of the recipe can't get there |

A `rated` answer has these too:

| Name | What it is | Unit |
|---|---|---|
| `rating` | The number | Points, a multiple of 10 |
| `estimate` | Few people have been timed on puzzles like it, or a digit had to be tried | true or false |
| `work` | All the work | Whole seconds |
| `digits` | Finding the digits | Milliseconds |
| `rounds` | Every round of eliminations, without the wall | Milliseconds |
| `wall` | The first time the simple steps were not enough. 0 if they always were | Milliseconds |
| `numberOfRounds` | How many rounds of eliminations | |
| `highestRung` | The hardest kind of round: 0 to 4, or `'none'` if there was no round | |

If you stop the work yourself, because of time or because the player moved
on, say so in your own words. Never turn that into one of these six.

`report(puzzle)` gives the same answer, the puzzle's fixed form (the same 81
characters for every turned or relabelled copy, so it works as the puzzle's
name) and the work split into digits, simple rounds and hard rounds, in
milliseconds. The wall is part of `hard` there. In Python, `answer` gives
these `parts` with the rest, and `fixed_form(puzzle, solution)` is a function
of its own.

A typical puzzle takes about 7 milliseconds on a server, and famous monsters
60 to 350. A puzzle beyond the rating can take over a second, since everything
is tried. Run it in a worker.

## Showing the number

- Call it "sudokUI rating" and give the version somewhere.
- Show 3000 and up as "3000+". If you show the exact figure, call it experimental.
- When `estimate` is true, say why. From 2700 up, few people have been timed on
  puzzles so hard. Below 2700, the rating's own short list of methods was not
  enough, and a digit had to be tried.
- Never show a number for a puzzle that isn't `rated`.

## The files

| File | What it does | Definition |
|---|---|---|
| `parameters.ts` | Every number the rating uses | sections 5 to 9 |
| `rate.ts` | The answer, the work and the rating | 1, 6, 7, 8 |
| `fixedForm.ts` | One agreed version of a puzzle | 2 |
| `board.ts` | Cells, houses and pencil marks | 3 |
| `inView.ts` | Which digits can be written now | 4 |
| `solvers.ts` | The 101 imaginary solvers placing digits | 5 |
| `eliminations.ts` | The five rungs of eliminations | 6 |
| `trials.ts` | Rungs 3 and 4 | 6 |
| `follow.ts` | Following singles quickly | |
| `solutions.ts` | How many solutions a grid has | 1 |

## Writing it in another language

Work from [the definition](../../docs/sudokui-rating-definition.md) alone. It
has the recipe, the test puzzles and the first steps of one puzzle worked by
hand. Then check your program against
[`tests/fixtures/sudokui-rating-1.0.json`](../../tests/fixtures/sudokui-rating-1.0.json),
which has every figure for more than a hundred puzzles, and one puzzle beyond
the rating. A single wrong millisecond means that something differs.

[`python/sudokui_rating.py`](python/sudokui_rating.py) is the same engine in
plain Python, written to be read.

## The licence

Free software under the GNU General Public License, version 3:
https://github.com/AImenes/sudokUI/blob/main/LICENSE. If you pass on a program
with this code in it, the whole program must come under the same licence, with
its source. Keep the licence with it.

## Changing it

Any change that can move a rating by one point needs a new version, a new
conformance file and a note in the definition. Speed-ups that change nothing
don't.

In sudokUI, run `npx vite-node scripts/rating-insights.ts` with the new version
in place. It keeps the old version's score for every published puzzle, so that
the two can be compared on the same times
([the rule](../../docs/sudokui-rating-next.md#8-which-times-may-judge-which-version)).
