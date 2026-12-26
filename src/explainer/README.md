# The Explainer-compatible rater

`rateExplainer` in [rate.ts](rate.ts) gives a puzzle's ER, EP and ED, and the
whole path behind them. It targets Sudoku Explainer 1.2.1. We checked it
against SukakuExplainer 1.18.1 set to the rules of 1.2.1, as detailed below. It is a port to
TypeScript of Sudoku Explainer's own rules, with their search order, their
sorting and their oversights. The app reaches it through one file only,
`src/state/seRatingWorker.ts`, and it is never used for hints. It is frozen: it
is meant to be Sudoku Explainer, not to be improved. The short account for
people is [docs/se-rating.md](../../docs/se-rating.md).

```ts
rateExplainer('53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79');
// { er: 1.2, ep: 1.2, ed: 1.2, steps: [...], atLeast: false }
```

- The text is 81 digits and dots with anything between them, or a line as
  Explainer reads it: by position, anything but 1 to 9 an empty cell, what
  follows the 81st left out.
- `null` means fewer than 81 cells, or not exactly one solution.
- A grid that is full already has no step, and `er` is 0.
- `limit` and `budgetMs` stop early. `atLeast` is then true and `er` a lower
  bound. The budget covers the check for one solution; when it runs out there,
  the answer is `er` 1.0 with no steps, and the puzzle may turn out invalid.

## What it was checked against

The reference is **SukakuExplainer 1.18.1**, a later version of Sudoku Explainer
that can be set to the rules and ratings of 1.2.1. The original 1.2.1 was not
run. Source: <https://github.com/SudokuMonster/SukakuExplainer>, commit
`362854eea4e983017726d406ac9ee8a28909bcc7` (22 September 2021).

The answer key was printed by

```bash
java -Xmx1g -cp <classes> diuf.sudoku.test.serate \
  --techs=1111111111010111011011011011000010100010111111 \
  --islkSudokuBUG=0 --islkSudokuURUL=0 \
  --start="PUZZLE %g%n" --after="%r|%s%n" --format="FINAL %r %p %d" \
  --input=<a puzzle on each line> --output=<key file>
```

`--techs` has a digit for each entry of the Java's `SolvingTechnique`, in order.
It turns off the 15 later additions: VLocking, the generalised naked
sets, TurbotFish, the strong-linked fishes and the wings from WXYZ up. The two
`islk` options turn off later corrections to the BUG and unique loop rules.
`revisedRating`, `batchSolving` and `FCPlus` are 0 when not given, as here.

Every step of every path was compared: rule, rating, cells and values, in order.

| 24 December 2026 | Puzzles | Same ER, EP, ED and path |
|---|---|---|
| The key: 12,472 made by sudokUI's generator, 1,533 of Wang's Cloud Sudoku (CC0) | 14,005 | 14,005 (861,736 steps) |
| Others, chosen to be hard or odd, up to ER 11.9 | 7,847 | 7,847 (523,796 steps) |

370 more texts have no solution or several. Explainer rates some of them; the
port answers `null`. These figures measure agreement with that program on those
puzzles. They do not prove it for every puzzle, and they say nothing about how
long a person takes.

The time for one puzzle of the key, on one core of a server at 2.1 GHz:

| ER | Puzzles | Median | 95% | Worst |
|---|---|---|---|---|
| to 2.0 | 3,146 | 0.4 ms | 0.7 ms | 6 ms |
| 2.1 to 4.5 | 2,696 | 0.9 ms | 2.3 ms | 20 ms |
| 4.6 to 6.5 | 315 | 1.4 ms | 3.4 ms | 49 ms |
| 6.6 to 7.5 | 7,325 | 5.0 ms | 16 ms | 176 ms |
| 7.6 to 8.5 | 475 | 23 ms | 62 ms | 88 ms |
| above 8.5 | 48 | 73 ms | 176 ms | 209 ms |

Run it again, on key files made with the command above, or on the smaller key
that the tests use:

```bash
npx vite-node scripts/explainer-compare.ts -- <key files> --shard 1/2 --cap 60000
npx vite-node scripts/explainer-compare.ts -- tests/fixtures/explainer-key-2026-12.txt.gz --cap 60000
npx vitest run tests/explainer
```

## Known limits

- **Time.** The slowest puzzle measured, Golden Nugget (ER 11.9), took 39 to
  55 seconds. Give a budget wherever somebody waits.
- **The last three rules**, `NestedForcingChain 4.1` to `4.3`, may be the later
  program's own: an older form of them, rated 11.0 and up, is commented out in
  its source. No puzzle measured comes to them. What they lean on was compared
  with the Java's own class, and is the same (`explainer-nested-hints.txt`); no
  whole path shows them.
- **Positions, not puzzles.** Some orders in the code decide next to no puzzle.
  The fixtures in `tests/fixtures/explainer-*` hold positions for these, some of
  them made up, answered by the Java's classes.

## Licence

Sudoku Explainer is Copyright (C) 2006-2009 Nicolas Juillerat. `serate`, the
command line that prints ER, EP and ED, is by gsf. SukakuExplainer is by the
contributors its README names (dobrichev, 1to9only, SudokuMonster, sudokuwiki)
and lkSudoku, whom its source credits. Its licence file is the GNU Lesser
General Public License, version 2.1.

Section 3 of that licence allows a copy to be put under the ordinary GNU General
Public License instead, version 2 or a newer one. This port is under version 3,
the licence of the rest of sudokUI (`LICENSE` at the root). For this copy that
cannot be undone; the original keeps its own licence.

Each ported file opens with the original's own notice, copied from the Java
file. Only the licence it names is altered, as section 3 asks. Below it stands
our notice: ported and changed for sudokUI in December 2026, and from which
classes. Four files were written for sudokUI and say so: `clock.ts`,
`javaOrder.ts`, `marks.ts` and `solutions.ts`. `tests/explainerReplay.test.ts`
holds the notices there.

A rating engine that is to be used under other terms than the GPL must take
nothing from this folder.
