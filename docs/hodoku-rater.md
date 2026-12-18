# The HoDoKu-compatible rater (step 2), December 2026

Step 2 of the plan in [hodoku-comparison-2026-12.md](hodoku-comparison-2026-12.md)
("The owner's decision of 17 December 2026"): a rater that gives HoDoKu's
level and score for a puzzle, frozen once it matches HoDoKu, and never used
for hints. Its gate: HoDoKu's level for at least 99% of puzzles and HoDoKu's
exact score for at least 95%, on the 2,472-puzzle batch and on the held-out
10,000.

## Where we are, what's next

Work happens on branch `claude/hodoku-rater`, in parts. Each part ends in a
commit and a push, and updates this section, so a session that stops
anywhere can be picked up from the last part pushed.

| Part | What | State |
|---|---|---|
| 1 | Measure where a rater built from sudokUI's finders parts from HoDoKu, position by position | done, 18 December |
| 2 | HoDoKu's singles, taken in HoDoKu's order (its singles queues) | done, 18 December |
| 3a | The rater itself (`src/rater/rate.ts`), with HoDoKu's subsets, locked candidates and BUG+1 ported | done, 18 December |
| 3b | HoDoKu's chains: X-Chain, XY-Chain, Remote Pair, Turbot Fish (`ChainSolver`), Nice Loop/AIC and grouped (`TablingSolver`), each collected whole and sorted as HoDoKu sorts | next |
| 3c | The other families still on sudokUI's finders, by how often they part: wings, single-digit patterns, Sue de Coq, uniqueness, fish, ALS | to do |
| 4 | HoDoKu's Forcing Chain and Forcing Net; Multi Colors and Empty Rectangle as HoDoKu finds them | to do |
| 5 | Measure against the gate on both batches; freeze | to do |

Where the rater stands (18 December, after part 3a):

| | 2,472 batch | held-out 10,000 | gate |
|---|---|---|---|
| HoDoKu's level | 96.5% | 94.3% | 99% |
| HoDoKu's exact score | 69.9% | 67.0% | 95% |
| Within 50 | 78.5% | 76.4% | |
| HoDoKu's path, step for step | 63.5% | 60.4% | |

Before part 3a, sudokUI's own rating with HoDoKu's techniques gave the
exact score for 34.2% of the 10,000 and the level for 94.2%.

Measure it again (about a minute for the 2,472, four for the 10,000, on
four cores):

```bash
npx vite-node scripts/hodoku-rater-compare.ts -- tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz --workers 4
```

Scope, as agreed with the owner on 18 December: only the rater. It lives
in its own module, `src/rater/`, which the app does not import until step
3 is decided. The engine's finders, the hints and the UI are not changed
by this work. Where the rater needs a finder to behave as HoDoKu's does, it
gets its own copy or a wrapper in `src/rater/`, not a change to
`src/engine/`. Later, step 4's own rating can take this rater's score as
one of its inputs.

## Part 1: where a rater from sudokUI's finders parts from HoDoKu (18 December 2026)

`scripts/hodoku-rater-diagnostic.ts` replays HoDoKu's own path for every
puzzle and asks, at every position, singles included, what sudokUI's
finders in HoDoKu's order (`HODOKU_ORDER`) would take there.

| | 2,472 batch | held-out 10,000 |
|---|---|---|
| Positions | 153,747 | 619,227 |
| HoDoKu's technique, HoDoKu's very step | 109,576 (71.3%) | 442,126 (71.4%) |
| HoDoKu's technique, another instance | 43,880 (28.5%) | 176,438 (28.5%) |
| Another technique | 291 (0.19%) | 663 (0.11%) |
| Puzzles where every position picks HoDoKu's technique | 2,327 (94.1%) | 9,612 (96.1%) |

HoDoKu's score counts techniques, not instances. So the finders are
already right on the technique at 99.9% of positions. What moves the score
is which instance a rater takes, because another instance leads to another
path. The free-running rater with HoDoKu's techniques matched HoDoKu's
exact score on only 34.2% of the 10,000.

Where the instance differs (10,000):

- **Singles: 167,918 positions.** Naked Single 76,056, Hidden Single
  61,684, Full House 30,178. HoDoKu does not scan the grid for singles. It
  keeps two queues, filled in the order the singles appear as cells are set
  and candidates removed (`Sudoku2.setCell`, `setCandidate`,
  `SudokuSinglesQueue`). It takes a Full House from the Naked Single queue
  first, then the oldest Naked Single, then the oldest Hidden Single. A
  Hidden Single costs 14 and a Naked Single 4, so the order decides how
  many cells end up Hidden Singles. This is part 2.
- **Chains: about 6,800 positions.** XY-Chain 2,913, AIC 2,024, Nice Loop
  1,642, Grouped Nice Loop and grouped AIC 212. HoDoKu collects every chain
  and takes the first in its own sort (`SolutionStep.compareTo`). Part 3.
- **BUG+1: 545 positions.** Read in part 4: probably HoDoKu removes the
  BUG cell's other candidates and the Naked Single that follows is a step
  of its own (4 more), where sudokUI places the digit in one step.
- **Subsets, wings, single-digit patterns, Sue de Coq, ALS: about 1,200
  positions.** Each finder's own search order. Part 3.

Where the technique differs, first in each puzzle (10,000):

- **Multi Colors → X-Chain (108):** sudokUI's Multi Colors misses what
  HoDoKu's finds (the 113 misses of the 10,000).
- **Naked Pair → Locked Pair (87), Locked Candidates → Locked Pair (34+7),
  Locked Triple → Locked Pair (9):** HoDoKu reads a Locked Pair otherwise.
  Read in part 4.
- **HoDoKu's Forcing Chain → sudokUI's Digit Forcing Chain or ALS-XY-Chain
  (67):** HoDoKu rates with one Forcing Chain at 500; the rater needs
  HoDoKu's. Where sudokUI finds an ALS-XY-Chain that HoDoKu does not, the
  rater needs HoDoKu's limits on that chain.
- **Unique Rectangle 3 → 4 (10), ALS-XZ → grouped AIC (10), Empty
  Rectangle misses (22), rectangles sudokUI sees and HoDoKu does not
  (8):** each a small finder difference.

Run it again:

```bash
npx vite-node scripts/hodoku-rater-diagnostic.ts -- tests/fixtures/hodoku-batch-2026-12-18-10k.txt.out.txt.gz --workers 4
```

About two minutes for the 10,000 on four cores.

## Part 2: HoDoKu's singles (18 December 2026)

`src/rater/hodokuSudoku.ts` ports HoDoKu's grid state: the candidates, the
count of cells per house and digit ("free"), and the two singles queues,
kept exactly as `Sudoku2.setCell` and `Sudoku2.setCandidate` keep them. A
puzzle is loaded as the batch solver loads it: the givens set one by one in
cell order on an empty grid. The singles are found as
`SimpleSolver.findFullHouse`, `findNakedSingle` and `findHiddenSingle` find
them. The candidates live in a sudokUI `Grid` made of the same arrays, so
sudokUI's finders can read the rater's state.

`scripts/hodoku-rater-singles.ts` replays HoDoKu's paths through it and
asks, at every step, which single the rater would take:

| | 2,472 batch | held-out 10,000 |
|---|---|---|
| Positions where the rater's single is not HoDoKu's | 112 of 153,747 (0.07%) | 221 of 619,227 (0.04%) |
| Puzzles with such a position | 39 (1.6%) | 118 (1.2%) |

In 134 of the 157 puzzles the first difference comes right after a step
that removes several candidates (Locked Pair 95, Locked Triple 21, a few
other techniques). In the other 23 it comes after a single; presumably an
earlier such step had already put the queue out of order, which part 3
will show. HoDoKu removes a
step's candidates in the order its finder lists them. The replay can only
use the order HoDoKu prints them in, so two new singles can join the queue
in the other order. In the rater itself, each finder will list its removals
in HoDoKu's order (part 3). `tests/raterSingles.test.ts` pins these counts.
They should fall to zero for the techniques ported.

Reading HoDoKu's subset finder for this showed two things part 3 needs:

- **A Locked Pair or Locked Triple, for HoDoKu, removes candidates in two
  houses.** Its cells share a box and a line, and removals in the line
  count only outside the box (`SimpleSolver.createSubsetStep`,
  `anzFoundConstraints > 1`). A pair in a box and a row that removes only
  in one of them is a Naked Pair, at 60 rather than 40, and is tried after
  Locked Candidates. sudokUI calls it a Locked Pair. That is the 87 + 41 +
  9 puzzles of part 1 where HoDoKu took a Naked Pair or Locked Candidates
  and sudokUI a Locked Pair.
- **Subsets are searched box by box, then row by row, then column by
  column**, cells in the house's order. A step's removals go house by house
  (row, column, box), cells in order, digits in order.

## Part 3a: the rater, and HoDoKu's subsets and locked candidates (18 December 2026)

`src/rater/rate.ts` solves as HoDoKu's `SudokuSolver.solve` does. At each
step it takes the first technique in HoDoKu's order
(`src/rater/hodokuSteps.ts`, HoDoKu's default steps, copied from
`Options.DEFAULT_SOLVER_STEPS`) that finds something. It adds that
technique's price and keeps the highest level. At the end it raises the
level while the score is above the level's maximum. A step is played as
HoDoKu's `doStep` plays it: its removals in the order the finder lists
them, then its cells set.

The finders, so far:

- **Ported from HoDoKu** (`src/rater/simpleSolver.ts`): Locked Pair and
  Triple, Locked Candidates, Naked and Hidden Pairs, Triples and Quadruples
  (`SimpleSolver`), BUG+1 (`UniquenessSolver.getBugPlus1`) and brute force
  (`BruteForceSolver`: the middle empty cell). Each returns the step
  HoDoKu's returns, with its removals in HoDoKu's order. HoDoKu's BUG+1
  removes the cell's other candidates, and the Naked Single that follows
  is a step of its own.
- **Still sudokUI's** (`findStep` on the rater's grid): every other
  technique. HoDoKu's Nice Loop is sudokUI's Nice Loop, then its AIC; the
  grouped ones likewise; HoDoKu's Forcing Chain is sudokUI's Digit, Nishio,
  Cell and Unit Forcing Chains in turn.

`tests/raterReplay.test.ts` replays HoDoKu's paths and asks the ported
finders at every position, in HoDoKu's order, as HoDoKu's solver asks them.
Up to HoDoKu's own technique each must find nothing. HoDoKu's own
technique, where ported, must find HoDoKu's very step:

| | 2,472 batch | held-out 10,000 |
|---|---|---|
| Ported steps checked | 144,035 | 580,488 |
| Not HoDoKu's | 8, all singles | 10, all singles |

No subset, locked candidates or BUG+1 step differs. The few singles that
do come right after a technique not yet ported, whose removals the replay
can only take in the order HoDoKu prints them.

Where the rater's path first parts from HoDoKu's (10,000):

| First parting | Puzzles |
|---|---|
| Nice Loop/AIC, another loop | 1,764 |
| XY-Chain, another chain | 1,504 |
| XY-Wing, Skyscraper, W-Wing, Turbot Fish, Sue de Coq, Hidden Rectangle, other instances | 388 |
| Multi Colors missed (an X-Chain taken instead) | 86 |
| Grouped Nice Loop, another loop | 68 |
| Other | about 150 |

So part 3b is the chains. HoDoKu does not take the first chain it finds.
`ChainSolver.getXChains`, `getXYChains`, `getRemotePairs` and
`getTurbotChains` collect every chain and take the first after
`Collections.sort` (`SolutionStep.compareTo`: most removals first, then
by the cells, then the shorter chain). `TablingSolver.getNiceLoops` does
the same for Nice Loops and AICs. Forcing chains and nets are sorted by
`TablingComparator`. Matching HoDoKu's pick means HoDoKu's own search, so
that the same chains, with the same lengths, are there to sort.

