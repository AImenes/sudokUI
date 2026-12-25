# The HoDoKu-compatible rater (step 2), December 2026

Step 2 of the plan in [hodoku-comparison-2026-12.md](hodoku-comparison-2026-12.md)
("The owner's decision of 17 December 2026"): a rater that gives HoDoKu's
level and score for a puzzle, frozen once it matches HoDoKu, and never used
for hints. Its gate: HoDoKu's level for at least 99% of puzzles and HoDoKu's
exact score for at least 95%, on the 2,472-puzzle batch and on a second batch of
10,000.

## Where we are, what's next

**Step 2 is done (18 December 2026).** The rater, `rateHodoku` in
`src/rater/rate.ts`, gives HoDoKu's level, HoDoKu's exact score and
HoDoKu's very solve path for every one of the 12,472 puzzles in the two batches.

sudokUI generated both batches. We checked the larger batch throughout
development, as the progress table below shows. These figures measure
compatibility with the archived HoDoKu output on those puzzles. They do
not establish agreement on every possible puzzle or predict solve times.

| | 2,472 batch | second 10,000 | gate |
|---|---|---|---|
| HoDoKu's level | 100% | 100% | 99% |
| HoDoKu's exact score | 100% | 100% | 95% |
| HoDoKu's path, step for step | 100% | 100% | |
| Positions replayed with HoDoKu's very step | 153,747 of 153,747 | 619,227 of 619,227 | |

Every technique HoDoKu rates with by default is ported from HoDoKu's own
source, with its search order, its sorting, its caches and its quirks. The
rater uses none of sudokUI's finders, so a change to the engine cannot
change it. It is frozen: it is meant to be HoDoKu, not to be improved.
`tests/raterReplay.test.ts` holds it there.

**Step 3 is done and released as 1.2.0 (19 December 2026).** 1.2.1 (the
same day) fixes two things an outside review of 1.2.0 found: "ready to
play offline" lay over the keys on a phone and took a tap (now the toast
says it), and Load rated a pasted puzzle on the main thread (now the
worker does: docs/import.md, Load and the worker). The rater is unchanged.

**Step 3 started on 19 December 2026**, on the owner's go-ahead (branch
`claude/hodoku-step3`): the app's level and number come from this rater,
under HoDoKu's name, one rating for everyone, with no setting for it; hints,
Steps, Scan and practice stay on sudokUI's engine, and since part 3.76 the
hints and Steps take HoDoKu's techniques first unless the player chooses
all of sudokUI's ([engines.md](engines.md)). The owner's reasons
(18 December): HoDoKu's rating is a standard serious players can check
against HoDoKu itself; it is frozen, so a better engine no longer moves a
puzzle's level, and a "Hard" stays a "Hard" as the user base grows; and
sudokUI's own ambition goes into its hints and into step 4, a rating of its
own calibrated on solve times, in which HoDoKu's score is one input. See
"Step 3: the switch" below for the parts and where they stand.

How it went, part by part:

| Part | What | Exact score, 2,472 / 10,000 |
|---|---|---|
| before | sudokUI's own rating, HoDoKu's techniques only | – / 34.2% |
| 1 | Where a rater from sudokUI's finders parts from HoDoKu, position by position | |
| 2 | HoDoKu's singles, in the order of its queues | |
| 3a | The rater; subsets, locked candidates, BUG+1 | 69.9% / 67.0% |
| 3b | X-Chain, XY-Chain, Remote Pair, Turbot Fish (`ChainSolver`) | 78.2% / 77.1% |
| 3b' | Nice Loop/AIC (`TablingSolver`) | 90.9% / 94.4% |
| 3b'' | Grouped Nice Loop/AIC (group nodes) | 92.8% / 95.3% |
| 3c | Wings, single-digit patterns, Sue de Coq, colouring, uniqueness, ALS, fish | 98.1% / 98.4% |
| 4 | Forcing Chain, then Forcing Net (`TablingSolver`) | 99.8% / 99.95%, then 100% / 100% |

Measure it again (a quarter of a minute for the 2,472, under a minute for
the 10,000, on four cores):

```bash
npx vite-node scripts/hodoku-rater-compare.ts -- tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz --workers 4
npx vite-node scripts/hodoku-rater-compare.ts -- tests/fixtures/hodoku-batch-2026-12-18-10k.txt.out.txt.gz --workers 4
```

Scope, as agreed with the owner on 18 December: only the rater. It lives
in its own module, `src/rater/`, which the app reads through one module
only, `src/engine/published.ts`, since step 3. The engine's finders, the hints and the UI were not changed
by this work. Later, step 4's own rating can take this rater's score as
one of its inputs.

## Part 1: where a rater from sudokUI's finders parts from HoDoKu (18 December 2026)

`scripts/hodoku-rater-diagnostic.ts` replays HoDoKu's own path for every
puzzle and asks, at every position, singles included, what sudokUI's
finders in HoDoKu's order (`HODOKU_ORDER`) would take there.

| | 2,472 batch | second 10,000 |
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

| | 2,472 batch | second 10,000 |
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

| | 2,472 batch | second 10,000 |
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

## Part 3b: HoDoKu's simple chains (18 December 2026)

`src/rater/chainSolver.ts` ports `ChainSolver` for X-Chain, XY-Chain,
Remote Pair and Turbot Fish. HoDoKu's search is kept as it is:

- **The links** (`getAllLinks`), cell by cell and digit by digit. A cell's
  other digit comes first, if the cell is bivalue and the chain is not an
  X-Chain. Then the house links, row, column, box, cells in order. Only an
  X-Chain or Turbot Fish counts a link strong: two cells left for the
  digit in the house. A box link between two cells of one row or column is
  skipped, because the row or column already listed it. So a strong box
  link between two cells of a row whose row link is weak stays weak.
- **The search** (`getChains`, `getChain`): from every cell and digit, a
  strong first link, depth first with HoDoKu's explicit stack. Chains are
  at most 20 links long (`Options.restrictChainSize`, on by default),
  Turbot Fish exactly 3. A chain is recorded only if no chain found before
  it removes the same candidates in as few links (`deletesMap`).
- **The pick**: `Collections.sort` with `SolutionStep.compareTo`, and the
  first. Most removals first. Between different removals: the shorter
  chain, then the lower weighted sum of the removals (`getIndexSumme`).
  Between the same removals: the shorter chain, then the lower digits.
  HoDoKu sorts a chain's removals (digit, then cell) while checking it
  against `deletesMap`, so it removes them in that order.

`tests/raterReplay.test.ts` checks the four at every position of HoDoKu's
paths, as for part 3a: 1,437 more steps on the 2,472 and 6,166 more on the
10,000, all HoDoKu's very step. None fires where HoDoKu found nothing. The
singles left over: 8 and 9 (one fewer on the 10,000, now that a chain's
removals are replayed in HoDoKu's order).

Where the rater's path first parts from HoDoKu's now (10,000): Nice
Loop/AIC 1,834 of 2,494; XY-Wing, Skyscraper, Sue de Coq, W-Wing, Hidden
Rectangle about 370; Grouped Nice Loop 68; Multi Colors missed 88.

### Next: HoDoKu's tabling

HoDoKu finds Nice Loops and AICs with tables, not with a chain search
(`TablingSolver.getNiceLoops` → `doGetNiceLoops`):

1. `fillTables`: for every candidate, what setting it ("on") and removing
   it ("off") implies directly. `fillTablesWithGroupNodes` adds group nodes
   for the grouped loops. ALS nodes are off by default.
2. `expandTables`: each table takes in the tables of what it implies,
   keeping for each entry the entries it came from (`retIndices`, packed
   with a distance into a `long`, `TableEntry.makeSRetIndex`).
3. `checkNiceLoops(onTable)`, `checkNiceLoops(offTable)`,
   `checkAics(offTable)`: every entry that comes back to its start cell is
   a loop. `checkNiceLoop` and `checkAic` rebuild the chain from the
   `retIndices` (`addChain`, `buildChain`), keep it if it removes
   something, and `deletesMap` keeps the shortest per set of removals.
4. `Collections.sort(steps)` (`SolutionStep.compareTo`), the first.

Forcing Chains and Forcing Nets (part 4) use the same tables
(`doGetForcingChains`), sorted by `TablingComparator`. The port has to keep
`TableEntry`'s packing, its limits included (a fifth return index above
1023 is dropped, the distance is 9 bits), since they decide which chain is
rebuilt.

## Part 3b': HoDoKu's Nice Loops and AICs (18 December 2026)

`src/rater/tablingSolver.ts` ports the part of `TablingSolver` that finds
Nice Loops and AICs: `fillTables` (chains only), `expandTables`,
`checkNiceLoops`, `checkAics`, `checkNiceLoop`, `checkAic`, `addChain`
and `buildChain`, with `TableEntry` and `Chain`'s node encoding. Kept as
HoDoKu has them, quirks included:

- A table holds at most 1,000 entries. `expandTables` stops filling a
  full table, and an entry it then cannot add still marks the table's last
  entry.
- An entry's distance is 9 bits. A loop needs a distance above 2.
- `checkNiceLoop` reads "first link strong" from the table's second entry,
  not from the rebuilt chain.
- A rebuilt chain is dropped if it crosses itself (a lasso), or if its
  first or last link stays in the start cell.
- Steps are sorted by `SolutionStep.compareTo`. A step is equivalent to
  another only with the same type (discontinuous loop, continuous loop,
  AIC) and the same removals.

At every position of HoDoKu's paths the port finds HoDoKu's very step:
1,339 Nice Loop/AIC steps on the 2,472, 5,059 on the 10,000. It never
finds a loop where HoDoKu found none.

Where the rater's path first parts from HoDoKu's now (10,000, 808
puzzles): XY-Wing 142, Grouped Nice Loop 123, Multi Colors missed 101,
Skyscraper 79, Sue de Coq 74, W-Wing 58, Hidden Rectangle 54, Empty
Rectangle missed 22, Forcing Chain 23 and ALS-XY-Chain where HoDoKu needs
a Forcing Chain 10, Unique Rectangle 3 read as 4 10.

## Part 3b'': grouped Nice Loops and AICs (18 December 2026)

`fillTablesWithGroupNodes` and `GroupNode` are ported into the same
tables. Group nodes are two or three cells of a row, then of a column, in
one box, that hold the digit. Each gets an on and an off table. An on
table turns off every candidate that sees all of the node's cells, and
every other node of the digit in a shared house that does not overlap.
An off table turns on the only other candidate, or the only other node,
left in a house. For a grouped search HoDoKu collects every loop, grouped
or not, and takes the first after sorting.

At every position of HoDoKu's paths the port finds HoDoKu's very step: 254
grouped steps on the 2,472, 539 on the 10,000. It never finds a loop where
HoDoKu found none.

With this the second batch of 10,000 passes both gates (level 99.7%, exact score
95.3%). The 2,472 does not yet (92.8%). What remains, first parting on the
10,000 (718 puzzles): XY-Wing 143, Multi Colors missed 102, Skyscraper 79,
Sue de Coq 75, W-Wing 58, Hidden Rectangle 55, Forcing Chain 30 and
ALS-XY-Chain where HoDoKu needs a Forcing Chain 19, ALS-XY-Wing 30, Empty
Rectangle missed 22, Unique Rectangle 3 20 and read as 4 10.

## Part 3c: wings and single-digit patterns (18 December 2026)

`src/rater/wingSolver.ts` ports `WingSolver` (XY-Wing, XYZ-Wing, W-Wing).
`src/rater/singleDigitSolver.ts` ports `SingleDigitPatternSolver`
(Skyscraper, 2-String Kite, Empty Rectangle). HoDoKu sorts none of these.
It takes the first its search meets, so the order of the search is the
rule:

- XY-Wing: bivalue cells in order, each triple tried with each cell as
  pivot in HoDoKu's order (i, then j, then k). XYZ-Wing: three-candidate
  pivots in order, then pairs of bivalue cells.
- W-Wing: bivalue cells in order, then equal ones after them, the lower
  digit's removals first. The strong link is the first house, rows then
  columns then boxes, with the other digit twice.
- Skyscraper: every digit in rows, then every digit in columns.
- 2-String Kite: digit by digit, rows against columns. The search swaps a
  pair's two cells in place to line the boxes up, and the swap stays for
  the next pairs, as in HoDoKu.
- Empty Rectangle: digit by digit, box by box, HoDoKu's nine empty shapes
  in its order. HoDoKu's options skip an Empty Rectangle with only two
  candidates in the box, and duals.

At every position of HoDoKu's paths the ports find HoDoKu's very step:
4,014 steps on the 2,472. On the 10,000, 17,220 steps of every technique
ported in part 3c are checked. None fires where HoDoKu found nothing. The
Empty Rectangles sudokUI's own finder misses are found.

What remains on the 2,472 (184 puzzles part): Sue de Coq 30, HoDoKu's
Forcing Chain 30, ALS-XY-Chain against Forcing Chain 11 (7 one way, 4 the
other),
Multi Colors missed 25, Hidden Rectangle 19, Unique Rectangle 3 12,
Avoidable Rectangle where HoDoKu sees none 7, ALS 29, fish about 10.

## Part 3c: Sue de Coq and colouring (18 December 2026)

`src/rater/sueDeCoqSolver.ts` ports `MiscellaneousSolver`'s Sue de Coq:
rows against boxes, then columns against boxes. In each intersection it
tries pairs of cells, then, inside each pair, triples, then the line's
subsets and the box's subsets in the depth-first order of HoDoKu's
explicit stack. It removes the box's candidates first, then the line's.
`src/rater/coloringSolver.ts` ports `ColoringSolver`: clusters of conjugate
pairs digit by digit, coloured depth first through row, column and box,
from the lowest cell left. Simple Colors tries Wrap before Trap; Multi
Colors tries "a colour sees both colours of the other cluster" before "the
colours see each other", for every ordered pair of clusters. HoDoKu takes
the first step each search meets.

At every position of HoDoKu's paths both find HoDoKu's very step: 261 Sue
de Coq and 78 colouring steps on the 2,472. On the 10,000, 1,245 more
steps are checked. With Multi Colors' removals now in HoDoKu's order, the
singles left over fall to 2 on the 2,472 and 5 on the 10,000. Each comes
after a technique not yet ported. The Multi Colors sudokUI's own finder
misses are found.

What remains on the 2,472 (126 puzzles part): HoDoKu's Forcing Chain 30
and ALS-XY-Chain against Forcing Chain 11, Hidden Rectangle 19, Unique
Rectangle 3 13, Avoidable Rectangle where HoDoKu sees none 7, ALS-XZ 14,
ALS-XY-Wing 13, fish about 12.

## Part 3c: uniqueness (18 December 2026)

`src/rater/uniquenessSolver.ts` ports `UniquenessSolver`: Unique Rectangle
types 1 to 6, Hidden Rectangle, Avoidable Rectangle 1 and 2. At a position
HoDoKu's search for type 1 scans every rectangle. It returns the first type
1 it meets and keeps every other step it meets. The searches for the other
types, at the same position, return the first kept step of their type. So
each type gets the first step of that type in one complete scan. The port
does that scan. Kept as HoDoKu has them:

- Rectangles are scanned from every bivalue cell, its partner in the box
  (row, then column), then the far pair, line by line.
- With `allowUniquenessMissingCandidates` (on by default), a corner counts
  if no placed digit sees it ("allowed"), whatever its candidates. The
  far side's second cell is checked for the second digit twice, the first
  cell not at all.
- A rectangle is checked once per position, told apart by its four cells
  only, with HoDoKu's key `((a·10 + b)·10 + c)·10 + d`, which can take two
  rectangles for one, in a list of 400.
- Per rectangle, in order: type 1; type 2, or 5 if the extra cells are
  three or diagonal; type 3 in the row, column, box (a naked subset with
  the two extra cells as one, its removals in the house's order and then
  the box's); type 4; type 6; the Hidden Rectangle from each two-digit
  corner.
- Avoidable Rectangles start from placed cells that are not givens.

At every position of HoDoKu's paths the port finds HoDoKu's very step: 906
steps on the 2,472. None fires where HoDoKu found nothing. With Unique
Rectangle 3's removals in HoDoKu's order, the singles left over fall to
none on the 2,472 and 2 on the 10,000 (one puzzle, after a Jellyfish; fish
are not ported yet).

What remains on the 2,472 (85 puzzles part): HoDoKu's Forcing Chain 30,
ALS-XY-Chain against Forcing Chain 11, ALS-XZ 15, ALS-XY-Wing 14, fish
about 12. Next: ALS (`AlsSolver`), fish (`FishSolver`), then HoDoKu's
Forcing Chain and Forcing Net (part 4).

## Part 3c: almost locked sets (18 December 2026)

`src/rater/alsSolver.ts` ports `AlsSolver` (ALS-XZ, ALS-XY-Wing,
ALS-XY-Chain) with `Als`, `RestrictedCommon` and the ALS and restricted
common lists of `SudokuStepFinder`, by HoDoKu's default options (no
overlap, one chain per set of removals):

- The ALSs are found house by house (rows, columns, boxes), each house's
  subsets depth first, a set of cells kept once. Single bivalue cells are
  ALSs too.
- A restricted common only goes forward, from an ALS to a later one in that
  list (`setRcOnlyForward(true)`). So HoDoKu's ALS-XY-Chain only goes
  forward too. This is why it misses chains sudokUI's own finder finds,
  and needs a Forcing Chain there.
- ALS-XZ and ALS-XY-Wing take the first step their search meets.
  ALS-XY-Chain collects every chain (up to 50 links), keeps one per set of
  removals (the one with fewer cells), and takes the first after
  `AlsComparator`.
- `RestrictedCommon.checkRC`, for a link used by both its digits, checks
  the next link against the first digit twice. That is a slip in HoDoKu,
  kept.

The lists are kept while the position does not change, as HoDoKu caches
them by step number. At every position of HoDoKu's paths the port finds
HoDoKu's very step: 173 ALS steps on the 2,472, 307 on the 10,000. None
fires where HoDoKu found nothing.

What remains on the 2,472 (57 puzzles part): HoDoKu's Forcing Chain 46 and
Forcing Net 1 (part 4), fish 10 (`FishSolver`, next).

## Part 3c: fish (18 December 2026)

`src/rater/fishSolver.ts` ports `FishSolver` for HoDoKu's default fish:
X-Wing, Swordfish, Jellyfish, their Finned and Sashimi forms, Franken and
Finned Franken X-Wing and Swordfish. HoDoKu's defaults: at most 5 fins and
2 endo fins, no template check for fish this small. HoDoKu takes the first
fish its search meets: digit by digit, rows as base first then columns
(boxes on both sides for Franken), base units depth first, then cover
units depth first. A Finned search that meets a Sashimi fish keeps it for
the Sashimi search at the same position, and the other way round, so each
takes the first fish of its own kind. A Franken search takes whatever fish
it meets. The port skips cover branches that cannot bring the uncovered
base cells within the fins allowed. They hold no fish, so the first fish
found stays the same.

At every position of HoDoKu's paths the port finds HoDoKu's very step:
1,093 fish steps on the 2,472, 4,435 on the 10,000.

So every technique HoDoKu rates with by default is ported except its
Forcing Chain and Forcing Net. Replayed through the rater, HoDoKu's own
paths give no step that differs: 153,590 steps on the 2,472, 618,999 on the
10,000. The positions not checked are those where HoDoKu took a Forcing
Chain or Net: 157 on the 2,472, 228 on the 10,000. On the 2,472 every puzzle whose path still parts from
HoDoKu's parts at a Forcing Chain (46) or Forcing Net (1). That is part 4.

## Part 4: HoDoKu's Forcing Chain (18 December 2026)

HoDoKu's Forcing Chain (`TablingSolver.getForcingChains`) uses the very
tables of the grouped Nice Loop: chains only, with group nodes, expanded.
`checkForcingChains` reads conclusions off them:

- **One table leads to a contradiction** (`checkOneChain`), so its premise
  is false. The premise turned the other way, a candidate both on and off,
  two digits on in a cell, a digit on twice in a house, an empty cell with
  every candidate off, or a house where every cell the digit is allowed in
  is off.
- **A candidate on and off agree** (`checkTwoChains`) on something else.
- **Every candidate of a cell, or every place of a digit in a house,
  agrees** (`checkAllChainsForHouse`).

HoDoKu sorts the steps with its `TablingComparator`. A step that sets a
cell comes first, the lowest cell first. Every other step removes one
candidate, and the lowest (cell · 10 + digit) comes first. Steps with the
same conclusion differ only in their chains, which only order them among
themselves. So the step HoDoKu takes is fixed by what the tables conclude,
and `src/rater/tablingSolver.ts` (`forcingChain`) collects the conclusions
without rebuilding the chains.

At every position of HoDoKu's paths it finds HoDoKu's very conclusion: 138
Forcing Chain steps on the 2,472. The second batch of 10,000 replays with no step
differing in 619,214. The only positions not checked are HoDoKu's Forcing
Nets: 19 on the 2,472, 13 on the 10,000.

## Part 4: HoDoKu's Forcing Net (18 December 2026)

HoDoKu's Forcing Net (`TablingSolver.getForcingNets`) fills its tables
otherwise (`fillTables` for nets, `getTableEntry`). Each premise, a
candidate set or removed, is played forward on a copy of the grid with
four rounds of every naked and hidden single, read off the copy's singles
queues in their order (`ANZ_TABLE_LOOK_AHEAD`). Each cell set records the
entries it follows from (`setCell`): a Naked Single its cell's other
candidates off, a Hidden Single the digit off in the other cells of the
house with the fewest. Those are a table entry's second to fifth back
pointers. HoDoKu reads the position's own candidates where it asks its
finder, whose candidate sets stay cached for the position, not the copy.
Group nodes are added and the tables expanded, as for the Forcing Chain.

The conclusions are the Forcing Chain's. But `replaceOrCopyStep` keeps a
step only if one of its chains is a net. That is, rebuilding the chain
(`buildChain`) meets an entry with more than one back pointer, whose
branch (a "min") `addChain` joins to the chain. The port checks that for
each step's chains. Among the nets kept, the step taken is fixed by its
conclusion, as for the Forcing Chain.

At every position of HoDoKu's paths the port finds HoDoKu's very
conclusion: the 19 Forcing Nets of the 2,472 and the 13 of the 10,000. With
it, both batches replay with no step differing anywhere, and the rater,
run on its own, gives HoDoKu's level, score and path for all 12,472
puzzles.

## Step 3: the switch (from 19 December 2026)

### Parts

| Part | What | State |
|---|---|---|
| 3.1 | What changes for the stored puzzles if they take the rater's level and score (`scripts/hodoku-rater-impact.ts`) | done, 19 December |
| 3.2 | The owner's decisions on the dailies, advent door 24, the seeds and the practice puzzles (below) | decided, 19 December |
| 3.3 | The rater in the generator and the worker: an early stop once a puzzle is past the level asked for (it changes no rating), the generator's aim and picks by the rater's level and score, its speed measured; the pools re-keyed | done, 19 December (below) |
| 3.4 | The stored puzzles re-rated as decided (dailies, advent, seeds, practice), their tests | done, 19 December (below) |
| 3.5 | Imported and pasted puzzles rated by the rater in the worker | done with 3.3: Load, Import's figure before loading, the rating page |
| 3.6 | The header: HoDoKu's level and score, named as HoDoKu's; a tap shows where sudokUI's path is easier than HoDoKu's; five languages; docs/architecture.md | decided on the evening of 19 December 2026 (below): one number, HoDoKu's; the rating page's crux is HoDoKu's (3.75); the tap on the rating comes after 1.2.0 |
| 3.75 | The owner's ask of 19 December 2026: the words say the rating is HoDoKu's, that it does not always match sudokUI's steps, and that sudokUI's own rating will come; links shared before the switch still work | done (below) |
| 3.76 | A setting for hints and Steps: HoDoKu's techniques first (the default) or all of sudokUI's; the rating unchanged (the owner's decisions of 19 December 2026, evening, below) | done, 19 December (below); docs/engines.md explains it |
| 3.7 | Saved games and solve-time stats: games keep the rating they were started with; the stats by pick go on | done: a game begun before keeps its figure (tests/e2e/linksAcrossRating.spec.ts); a record stays under the level it was won at |
| 3.8 | Check, merge, live check | done 19 December 2026, on the owner's word ("Merge and release 1.2.0"): main (the corner marks choice, merged in first, conflicts resolved and reviewed), the unit tests (3,021 passed on the merge), the browser tests (all passed on the merge), Settings screenshots in five languages sent to the owner. The release notes' checks found How the rating works still saying hints may take an easier way: corrected in five languages before the merge. The live check runs after the push (.github/workflows/live-check.yml) |
| 3.9 | Release 1.2.0 (the owner's call, 19 December 2026): `package.json` and `package-lock.json` to 1.2.0 (the version Settings shows and clients report to the admin view); an annotated tag `v1.2.0` on the merge commit; a GitHub release with notes on everything since 1.1.0 (German and French): the engine's new finders of step 1, the rating the same for every player, HoDoKu's rating. 1.1.0 was never tagged. The Android app wraps the site (a trusted web activity), so it takes 1.2.0 with no new Play build | done 19 December 2026: version 1.2.0, the tag v1.2.0 on main, a GitHub release whose notes cover 1.1.0 in brief and all since in full, checked for facts and tone before publishing |
| 3.10 | Release 1.2.1 (the owner's word, 19 December 2026: "go ahead. we make this 1.2.1."): two bugs an outside review of 1.2.0 found and our own checks confirmed. The first visit's "ready to play offline" stood in the update bar over the keys of a 320 x 568 phone and took a tap: the toast says it now, after any notice of the game (tests/e2e/offlineLine.spec.ts). Load rated its puzzle on the main thread (AI Escargot about a second, the page frozen): every load that needs a fresh rating asks the worker through one cache (src/state/rateOff.ts, tests/e2e/loadWorker.spec.ts). `package.json` and `package-lock.json` to 1.2.1 | built 19 December 2026; the merge, the tag and the release notes are the owner's call |

### 3.1: what changes for the stored puzzles (19 December 2026)

Every stored puzzle rated by the rater, against the level and score stored
with it (rated by sudokUI's engine when it was made). Today is 19 December
2026; the dailies run from 7 October 2026 to the end of 2027.

| Set | Puzzles | Same level | Other level | Same pick | Same score |
|---|---|---|---|---|---|
| Dailies, past | 73 | 69 | 4 | 69 | 27 |
| Dailies, today and later | 378 | 347 | 31 | 347 | 163 |
| Advent doors | 24 | 23 | 1 | 22 | 8 |
| Seeds | 141 | 115 | 26 | 105 | 11 |
| Practice puzzles | 320 | 289 | 31 | 278 | 56 |

Of the 93 level changes, 50 are Hard → Unfair: sudokUI's own techniques
(WXYZ-Wing, 3D Medusa, X-Cycles, AIC with ALSs and others HoDoKu does not
rate with) solve them where HoDoKu needs a chain. The others: Unfair →
Extreme 16, Extreme → Unfair 11, Unfair → Hard 8, Hard → Extreme 4, Extreme
→ Hard 3, Medium → Hard 1. The slowest puzzle to rate took 0.8 seconds.

**The dailies.** Every change is a Hard daily that HoDoKu rates Unfair or
Extreme, out of the dailies' bands (Medium, a gentle Hard, Hard). The
server does not store or use a daily's level, so its label is the app's
alone.

- Past (played): 14 October (Hard 812 → Unfair 1192), 1 November (Hard 572
  → Unfair 742), 11 November (Hard 1424 → Unfair 1754), 11 December (Hard
  1386 → Extreme 1946).
- Ahead: 31 days, 28 to Unfair and 3 to Extreme (25 January, 18 February
  and 16 October 2027). The others: 1 January; 15 February; 2, 8, 11 and
  19 March; 1, 7, 10 and 25 April; 13 May; 12, 15 and 18 June; 8 July; 7,
  16 and 22 September; 10 and 19 October; 24 and 27 November; 5, 6, 9, 18,
  24 and 30 December 2027.

**Advent door 24** (24 December, not yet open): Medium 998 → Hard 1018.
HoDoKu's score passes Medium's limit of 1000 by 18.

**The seeds** (the generator's starting puzzles, by band): Unfair keeps 33
of 48 (8 would be Extreme, 7 Hard), Extreme 33 of 47 (8 Unfair, 3 Hard, 3
Nightmare), Nightmare 39 of 46 (7 Extreme).

**The practice puzzles** are picked by the technique sudokUI's path needs,
which does not change; 31 would show another level.

**Speed.** On 500 of the puzzles in the second batch, the rater against the engine's
own rating (`ratePuzzle`), one core: Easy 13 ms against 29 in all, Medium
16 against 43, Hard 407 against 409, Unfair 1.4 s against 2.1, Extreme
4.4 s against 10.9. The rater is never slower, so generating puzzles by
its rating will not be slower than today.

### 3.2: the owner's decisions (19 December 2026)

The owner took the recommendations below, and added two things: the 2027
advent calendar is to be made with the new rater, and the search for a
target rating (New game, "a rating") is to go by the new rater too. So:

- Past dailies keep their puzzles and show HoDoKu's level.
- The 31 dailies ahead that leave their band get fresh puzzles in their
  band by HoDoKu's rating; from the switch on, every day keeps its puzzle.
- The 2026 advent calendar keeps its puzzles; door 24 shows Hard 1018.
- `scripts/build-advent.ts` rates with the new rater from the 2027
  calendar on.
- Seeds move to the band HoDoKu's rating puts them in, and the bands are
  topped up.
- Practice puzzles show HoDoKu's level.
- New game's levels and its search for a rating both go by the rater.

The recommendations as they were put to the owner:

1. **Past dailies whose level changes (4).** Recommended: keep the puzzles
   (they were played) and show HoDoKu's level for them, like every other
   puzzle, so the archive reads the same as the rest of the app.
2. **Dailies ahead that leave their band (31).** "A published daily is a
   promise" (scripts/build-dailies.ts) was written so a rating change
   would not move a puzzle people may have played. Nobody has played these
   yet. Recommended: give those 31 days fresh puzzles that are in their
   band by HoDoKu's rating, so every daily stays Medium to Hard, and keep
   the promise from here on for every day as it stands after the switch.
   The other way: keep them and let 31 dailies show Unfair or Extreme.
3. **Advent door 24.** Recommended: keep the puzzle and show Hard 1018.
4. **Seeds.** Recommended: move each seed to the band HoDoKu's rating puts
   it in, and top the bands up with `scripts/build-seeds.ts`.
5. **Practice puzzles.** Recommended: show HoDoKu's level; they stay
   chosen by technique.


### 3.3 and 3.5: the app rates with the rater (19 December 2026)

`src/engine/published.ts` is the one module of the app that reads the
rater (`tests/raterReplay.test.ts` holds it so). `hodokuFigure` is HoDoKu's
level and score; `publishedRating` puts them on sudokUI's own path
(`ratePuzzle`), which still gives what the engine is for: the techniques
worth naming and practising, the filters a puzzle passes to be served for
its level (`fitForLevel`), the crux. Everything that gives a puzzle its
level and number goes through it:

- the generator and the worker: New game's levels, the background top-ups,
  the seeds served through an isomorphism, practice, and the search for a
  rating (`attemptFor`, `attemptInFull`, `generateWhere`, `serve`,
  `serveAim`); a player waiting for a level has the rater stop as soon as
  the puzzle is past it (`maxLevel`, which changes no rating), and a
  practice candidate is checked on sudokUI's path for its technique first,
  the refusal that comes soonest;
- Load (`validatePuzzle`), Import's figure before loading
  (`previewRating`) and the rating page (`explainRating`; its crux stays on
  sudokUI's path for now, part 3.6);
- the pools: one per pick and one per technique for every player, the
  store renamed `sudokui-pools-v15` so no puzzle rated by the engine is
  served under HoDoKu's name.

**The daily derived from the date** (`src/engine/daily.ts`, the fallback
for a day the published list does not cover) still picks its puzzle by
sudokUI's path, so no day's puzzle moved, and shows HoDoKu's figure, as the
owner decided for the dailies already played. Of the four dates
`tests/daily.test.ts` pins, two keep their figures (Hard 844 and 784);
25 December 2026 shows Medium 448 (468 before) and 1 March 2027 Extreme
2728 (Hard 1448), though the list serves both of those days.

**HoDoKu's rating is the grid's, not the puzzle's up to symmetry.** HoDoKu
looks for each technique cell by cell and takes the first it finds, so a
puzzle turned, mirrored or relabelled can take another path and get
another score. The Washington Post puzzle rates Extreme 3376; forty random
isomorphs of it rated from 1946 to 3386, a Nightmare (over 3000) in 23.
sudokUI's engine varies too, less. Nothing in the app assumed otherwise:
a seed is served as a random isomorph rated afresh, and only if it is
still of the band asked for (else the next seed is tried), and a shared
puzzle is the grid itself. The seeds in `src/content/seeds.json`, an
isomorph each, measured in this state (before 3.4 re-bands them): Unfair
94% in band, Extreme 73%, Nightmare 64%; bench-generator's own fresh
seeds, rated by HoDoKu from the start, hold 100%, 96% and 99%.

**The Washington Post puzzle: 3376, not the 3356 noted in November.**
`docs/rating-chains.md` notes HoDoKu's figure as 3356; the rater gives
3376, Extreme either way. The rater gives HoDoKu's exact score for all
12,472 puzzles of the owner's two batches, and this puzzle was in
neither. The note may come from HoDoKu's window, whose settings can
differ from the batch run's defaults. To settle it, the owner can run the
puzzle through the batch as before (one line).

**Speed** (`scripts/bench-generator.ts 20`, `scripts/bench-aim.ts 4`, the
same machine, main at ece2a42 and this branch run side by side, one core
each, so both are a little slow; a phone is two to three times slower):

| | main (sudokUI's engine) | HoDoKu's rating |
| --- | --- | --- |
| One attempt rated in full, mean | 13 ms | 21 ms |
| Waiting for Medium, mean | 23 ms | 45 ms |
| Waiting for Hard, mean | 35 ms | 49 ms |
| Waiting for Unfair, mean | 197 ms | 194 ms |
| Waiting for Extreme, mean (p90) | 252 ms (762 ms) | 459 ms (1.5 s) |
| Waiting for Nightmare, mean (p90) | 782 ms (2.6 s) | 1.3 s (3.1 s) |
| A seed's isomorph rated: Unfair, Extreme, Nightmare | 19 ms, 182 ms, 472 ms | 52 ms, 408 ms, 1.0 s |
| Practice X-Wing, mean | 85 ms | 315 ms |
| Practice Swordfish, mean | 428 ms | 678 ms |
| Practice ALS-XZ, mean | 5.5 s | 9.0 s |

Most of the time is sudokUI's path, which every candidate still needs for
the filters and the techniques; it grew with step 1's finders. On
generated Extreme puzzles the rater takes 106 ms on average (54 ms median;
a Forcing Chain or Net puzzle, 2 in 40, up to a second), sudokUI's path
258 ms. The rare bands are served from the seeds and from pools stocked in
the background, and the rarest techniques from the saved practice
puzzles, so a waiting player meets these times only on a cold start. On
the rating page AI Escargot (Extreme 24894) takes the rater 1.6 s and
sudokUI's path, for its crux, 3.6 s.

The search for a rating (New game, "a rating"), four searches an aim
within a minute:

| Aim | Found | Time to a hit, median | Longest | Closest when none |
| --- | --- | --- | --- | --- |
| Any 200 | 4 of 4 | 2.2 s | 4.1 s | |
| Medium 890 | 4 of 4 | 15.0 s | 22.0 s | |
| Hard 1570 | 3 of 4 | 7.1 s | 8.7 s | 46 off |
| Unfair 760 | 3 of 4 | 32.7 s | 43.9 s | 20 off |
| Extreme 3000 | 4 of 4 | 4.3 s | 24.2 s | |
| Extreme 3990 | 4 of 4 | 9.3 s | 24.1 s | |

The window a level allows an aim comes from where its puzzles' ratings
lie (`src/content/ratingSpread.json`), measured again with HoDoKu's rating
for this part.

### 3.4: the stored puzzles re-rated, as decided (19 December 2026)

**The dailies** (`npx vite-node scripts/build-dailies.ts --rerate
2026-12-31 2027-12-31`, once). Every day in the file shows HoDoKu's level
and score (231 of the 451 days changed figure). Every day of 2026 keeps
the puzzle it was published with: `tests/dailies.test.ts` pins the SHA-256
of those 86 puzzles. No day between the switch and 31 December left its
band, so whichever day the switch goes live on, nobody's puzzle changes.
Four days already played leave their band: 14 October (Unfair 1192), 1
November (Unfair 742), 11 November (Unfair 1754) and 11 December (Extreme
1946). From 1 January 2027 every day is of its band by HoDoKu's rating:
the 31 days it put out of their band (all Hard by the engine; three
Extreme, 28 Unfair) have fresh puzzles, made as a new day is, the first
on 1 January 2027. `build-dailies.ts` rates with the app's rating from
now on; a gentle Hard's one Hard-class step is still counted on sudokUI's
path.

**The advent calendar.** The doors of 2026 keep their puzzles and show
HoDoKu's figures (`scripts/rerate-stored.ts`): door 24 is Hard 1018.
Under HoDoKu's figures the doors no longer rise at every door, as they
did by the engine's:

1: 104, 2: 144, 3: 176, 4: 282, 5: 238, 6: 286, 7: 250, 8: 330, 9: 358,
10: 404, 11: 514, 12: 510, 13: 548, 14: 596, 15: 500, 16: 626, 17: 530,
18: 616, 19: Medium 582, 20: Medium 836, 21: Medium 882, 22: Medium 926,
23: Medium 956, 24: Hard 1018

Doors 5, 7, 12, 15, 17 and 19 are rated lower than the door before (the
engine had 104 to 998, rising every day). The calendar shows each door's
level and score, so a player sees it. The owner's to decide whether 2026
shows these or the figures it was made with; nothing else depends on it.

`scripts/adventDoors.ts` rates a year's doors by the rating it was made
by (`doorRating`): sudokUI's engine's for 2026 (`ENGINE_RATED_UNTIL`), so
`tests/adventDoors.test.ts` still makes doors 1 to 3 of 2026 again exactly,
and HoDoKu's from 2027, whose doors climb by HoDoKu's figures.

**The 2027 calendar is not built yet, and must not be before its
season.** The public advent page shows the latest calendar in
`advent.json` (`pageCalendar`), so adding 2027 now would put next year's
locked doors in place of this month's. A trial run by HoDoKu's rating
(19 December 2026, not written) made doors 1 to 16 within their tolerance,
door 17 8 points over its aim (640 for 632, the tolerance 6), and then
stopped: `door 18: no Easy puzzle rated above 640 found`. A puzzle of
singles alone reaches about 640 on HoDoKu's scale as on the engine's
(`SINGLES_REACH`), and door 17's overshoot left door 18 no room. Before
the build in October or November 2027 the last Easy doors' aims
(`doorAim`) want room under HoDoKu's reach, measured again by HoDoKu's
rating, or the climb must not overshoot a door's aim by more than the
next door can take.

**The seeds** (`SEEDS_BEFORE=… npx vite-node scripts/rerate-stored.ts`,
then `scripts/build-seeds.ts 12 3`). Each seed went to the band HoDoKu's
rating puts it in, if fit for it, and the bands were topped up to 48 and
chosen again for variety.

**The practice puzzles.** 316 of 320 kept, with HoDoKu's level and score;
four are dropped, HoDoKu rating them past the level their technique may
lead to (`practiceCeiling`), where the worker would not serve them: one
Unique Rectangle Type 2, two Avoidable Rectangle Type 2 and one Sashimi
X-Wing. Each of those techniques keeps 10 or 11.

**The share cards.** The example boards of the Hard and the Extreme card
(`scripts/og-share-cards.ts`) were the engine's Hard and Extreme; HoDoKu
rates them Unfair 1398 and Hard 1364, so the script now names a Hard 1148
and an Extreme 2722. The pictures in `public/og/` were rendered on Windows,
whose Arial this container does not have, so they are left as they were:
re-render them on the owner's machine with
`npx vite-node scripts/og-share-cards.ts`. A card shows a level's name and
an example board, never a figure.

### 3.75: the words, the crux, and links shared before (19 December 2026)

The owner: "go over the texts and say that the rating is HoDoKu's and
doesn't match our steps, and that we will make our own rating system in
the future. You should also verify that now that ratings change, URLs
still work from shares."

**The words**, in all five languages:

- How the rating works (the ⓘ by the score: `src/content/rating.ts` and
  each locale's `rating`): the rating is HoDoKu's own, from a faithful copy
  of HoDoKu 2.2's solver, checked on 12,472 puzzles; hints, Steps and
  practice use sudokUI's own solver, which can take another way, so the
  steps shown do not always add up to the rating; the uniqueness setting
  changes the hints, not the rating; and sudokUI will get a rating of its
  own, from how long players take, with HoDoKu's score as one input. The
  summary stays three sentences, which the help splits into its points.
- The glossary's "rating" and "HoDoKu" entries say the same.
- The /hodoku/ page no longer says sudokUI's rating can differ from
  HoDoKu's; it says the path of the hints can, and that HoDoKu's search
  goes cell by cell, so a puzzle turned or relabelled can rate differently,
  in HoDoKu too.
- The home page's "HoDoKu-compatible scores" stays: it is still true.
- The advent page's "every door is rated higher than the one before" is
  untrue of 2026 under HoDoKu's figures; it waits on the owner's call on
  the 2026 doors (3.4).

**The crux on the rating page is HoDoKu's.** It was the priciest step of
sudokUI's path, shown beside HoDoKu's figure: the UR3 test puzzle showed
HoDoKu's Hard 1410 with sudokUI's WXYZ-Wing. It is now the priciest step of
HoDoKu's own path (`hodokuCrux`, src/engine/published.ts), an XYZ-Wing
there, and the sentence says "of HoDoKu's solving path". The page also no
longer runs sudokUI's solver at all: AI Escargot takes the rater's 1.6 s,
not 1.6 s and 3.6 s. The Steps panel in the game still marks the crux of
sudokUI's path, the one it shows, so the two can name different steps.
HoDoKu's step names are all sudokUI's technique names, with the same
levels and scores, so the page names and links them as before.

**Links shared before the switch** (`tests/e2e/linksAcrossRating.spec.ts`):
a puzzle's address carries the figure it had when shared (`?b=unfair&s=1322`),
which only a chat app's preview reads (src/content/share.ts); the app
rates the puzzle again on opening, shows HoDoKu's figure and writes it
into the address, in all five languages, with a challenger's
time and techniques too. A preview a chat app has already fetched keeps
the old figure. A daily keeps its puzzle and shows HoDoKu's figure (11
December 2026: Extreme 1946, Hard 1386 when played); an advent door
likewise (door 24 on its day: Hard 1018). A game begun before keeps the
figure it began with.

### The owner's decisions of 19 December 2026, evening

Recorded as the owner gave them, after parts 3.3 to 3.75.

**The direction.** HoDoKu's rating is today's standard because anyone can
check it. It is not our goal. HoDoKu is becoming legacy, and its score is
not a complete view of difficulty. We intend to outclass it with a rating
of our own.

Rule: the rating in the header and the default solving path belong to the
same system. Today that is HoDoKu. When our own rating takes over, the
default path moves to sudokUI's full engine with it.

**Decided.**

1. One number in the header: HoDoKu's, the same for every player. No
   second sudokUI figure next to it. (The owner's decision of 24 December
   2026 allows a setting that puts sudokUI's own rating there instead, as a
   preview; HoDoKu's stays the default.)
2. The 2026 advent doors show HoDoKu's figures. The sentence "every door
   is rated higher than the one before" is corrected in all five
   languages.

**To build before 1.2.0: a setting for hints and Steps.**

- Two choices: HoDoKu's techniques (the default), or all of sudokUI's.
- It changes hints and Steps only, never the rating. It is independent of
  the uniqueness setting and works together with it, and sits beside the
  uniqueness setting in Settings.
- With HoDoKu's techniques, sudokUI's own are used only where HoDoKu's
  find nothing.
- Where sudokUI's engine also sees one of its own techniques, the hint
  offers it: "sudokUI also sees a 3D Medusa here". It is not called
  easier: the prices of our own techniques are our choice, not evidence.
- The full engine stays for practice, Scan, why-not proofs and move
  credit (justify), generation, pools, stored puzzles and Learn's
  frequencies. Every caller of `hintOrder` is checked. A player's valid
  Medusa move must still count.
- Techniques named beside the HoDoKu rating come from the same path as
  the rating; the share and challenge texts are checked too.
- A hint report records the new setting.

Why: the owner compared the crux on both paths (the priciest step's
technique, with AIC counted as Nice Loop and sudokUI's four forcing chains
as Forcing Chain), on the held-out `generated:<level>` puzzles that pass
`fitForLevel`, and on the 451 dailies:

| | now | HoDoKu's techniques only |
| --- | --- | --- |
| Hard | 78% | 99.5% |
| Unfair | 43% | 99% |
| Extreme | 64% | 97% |
| Dailies | 89% | 100% |

This is to be reproduced by a script in the repository. It covers full
solves from the start only, so hints from mid-game positions are measured
too. Step prices still will not always add up to the rating, so the text
that says so stays.

**After 1.2.0.**

1. A tap on the rating shows the givens, the HoDoKu score, "harder than X%
   of the puzzles sudokUI generates", and the crux, hidden until asked
   for. Nothing pops up when a game starts.
2. A design document for sudokUI's own rating, with no code yet. It must
   cover:
   - what HoDoKu's score leaves out, such as how many useful moves are
     available at each point and where a solver gets stuck;
   - symmetry: a turned or relabelled puzzle must get the same rating (in
     HoDoKu, forty versions of the Washington Post puzzle rated 1946 to
     3386);
   - the bar for taking over the header: it predicts solve times better
     than HoDoKu's score and Sudoku Explainer's, on puzzles not used to
     build it, and the data is published; HoDoKu's score then stays one
     tap away;
   - data: ordinary games record the level, a 15-second time bucket and
     whether help was used, but not the score or the puzzle; dailies store
     time and hints per puzzle. It proposes the least that needs adding,
     and what the privacy page must say. The owner approves before
     anything is collected.

**Release.** The hold stays. The work starts now; the branch is merged to
main when the work is finished and the owner says so. Before Christmas is
fine: the advent calendar has 1 to 3 plays a day. Correctness comes
first, as always. Public texts never speak badly of HoDoKu.

**Later the same evening.**

- The setting's two choices read "HoDoKu's techniques first" and "All of
  sudokUI's techniques" ("only" would overclaim: sudokUI's own step in
  where HoDoKu's find nothing, and the hint says what sudokUI also sees).
- Settings are regrouped: a section "Engine and Hints" holds the hint
  settings, the uniqueness setting and the new one among them; Practice
  has a section of its own; the "Daily puzzle" section goes, and its
  sending of times moves to the Privacy section, renamed "Data and
  Privacy". Screenshots of Settings before the merge.
- That sending of times becomes general: when on, every solve without
  help sends its time, not only a daily's. The payload is proposed to the
  owner first (the puzzle, the seconds, the input mode and the app
  version; nothing that names a player or a device; the server checks the
  solve against the puzzle), with the privacy page's words in five
  languages, and nothing is collected before the owner approves it.
- Theory and Practice label each technique by engine: "HoDoKu" where
  HoDoKu's rating uses it, "sudokUI" on every technique (Death Blossom,
  which HoDoKu has but leaves off by default, says so). The labels rank
  neither engine.
- `docs/engines.md` explains, for the owner and others, how sudokUI's
  engine and the HoDoKu rater work together: what each does and does not
  do, where each is used, the setting, the small offset between them and
  how drift is tested, and how the header moves to sudokUI's own rating
  later. It is written once the setting is built, so it describes what
  ships.
- The crux comparison becomes a test with floors, so a change to
  sudokUI's engine that pulls the default path away from HoDoKu's fails.

### 3.76: the setting for hints and Steps, as decided (19 December 2026)

Built as the owner decided that evening; [engines.md](engines.md) explains
the whole of it for a reader new to it, and docs/architecture.md says
which parts of the app follow the setting.

- **The setting.** Settings, Engine and Hints: "Hints and Steps use",
  "HoDoKu's techniques first" (the default) or "All of sudokUI's
  techniques" (`settings.hintTechniques`, `'hodoku'` or `'all'`), beside
  the uniqueness setting, which works with either. The rating does not
  change with it; its hint says so.
- **The order.** With HoDoKu's techniques first, the hints and Steps try
  the techniques HoDoKu's rating uses, then sudokUI's own, each in the
  solver's order (`HODOKU_FIRST_ORDER`, src/engine/hintOrders.ts). Both
  orders run the same finders in the same relative order, so a hint parts
  from the full engine's only where one of sudokUI's own would have come
  first. X-Cycles is left among sudokUI's own there, though Theory labels
  it HoDoKu's too (HoDoKu finds every X-Cycle as a Nice Loop): taken
  among HoDoKu's, the crux agreed less (on the Extreme puzzles 94.6%
  rather than 96.9%).
- **The offer.** Where a hint with HoDoKu's techniques passes over one of
  sudokUI's own that sees a step earlier in the solver's order, the hint
  says "sudokUI also sees a step with {name} here." and "Show it", which
  shows that step in its place. It is not called easier. Only the own
  finders before the hint's are asked, so the offer costs little.
- **What keeps the full engine.** Practice, Scan, why-not proofs, the
  credit of a move (`justify`), generation, the pools, the stored puzzles
  and Learn's frequencies: every caller of `hintOrder` was checked. A
  player's valid 3D Medusa move still counts (tests/hintTechniques.test.ts).
- **The techniques beside the rating** come from HoDoKu's path, like the
  rating: the share and challenge texts (`hodokuTechs`), and the dailies'
  `techs` in src/content/dailies.json, which `scripts/build-dailies.ts`
  now names from HoDoKu's path (82 days changed their techniques; no
  puzzle and no figure changed).
- **A hint report** carries the setting and where the step came from
  (docs/online-goals.md, Feedback).
- **Theory and Practice** label each technique "HoDoKu" where HoDoKu's
  rating uses it (dimmed, and read out as off by default, where HoDoKu
  has it but leaves it off) and "sudokUI" on every one
  (`src/ui/EngineChips.tsx`). The labels rank neither engine. In
  Practice's list on a screen under 584 px they are read out but not
  shown, as the tag's words are: beside the name they squeezed it to a
  word a line and took each row to three lines, so a small phone showed
  four rows rather than the five tuned for (tests/e2e/learnLook.spec.ts
  caught it). Theory shows them at every width.

**The owner's table, reproduced.** `scripts/hint-crux-agreement.ts`
measures it on the second batch (`tests/fixtures/hodoku-batch-2026-12-18-10k.json`,
the `generated:<level>` puzzles fit for their level) and the 451 dailies:
the crux of each path (its priciest step's technique, the first of them,
with AIC counted as Nice Loop and sudokUI's four forcing chains as Forcing
Chain), and, from the middle of a game, how often each path's hint is of
the kind HoDoKu takes there (every position along HoDoKu's own path where
HoDoKu takes more than a single, with HoDoKu's candidates):

| Group | Puzzles | full (before) | HoDoKu's only | HoDoKu's first | Mid-game hints: full | only | first |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hard | 1,088 | 77.8% | 99.5% | 99.5% | 90.7% | 99.4% | 99.4% |
| Unfair | 1,103 | 43.2% | 99.1% | 99.1% | 81.5% | 99.7% | 99.7% |
| Extreme | 1,086 | 63.7% | 96.9% | 96.9% | 77.9% | 98.8% | 98.8% |
| Dailies | 451 | 88.7% | 100% | 100% | 93.5% | 99.9% | 99.9% |

5,931 puzzles rated, 151 of the batch's left out as not fit for their
level. "HoDoKu's first" and "HoDoKu's only" agree on every puzzle: on
none of them did HoDoKu's techniques find nothing, so sudokUI's own never
had to step in. What is left over is the choice within a technique (HoDoKu
collects every instance and takes the one that removes most; sudokUI's
finders take the first they find), not the order of techniques.

```bash
npx vite-node scripts/hint-crux-agreement.ts            # the whole batch and the dailies
npx vite-node scripts/hint-crux-agreement.ts --sample 200
```

**Drift fails a test.** `tests/hintCrux.test.ts` measures a fixed sample
with the same code (`scripts/cruxAgreement.ts`): the first 150 dailies,
whose crux with HoDoKu's techniques first must be HoDoKu's on every one,
with mid-game hints 98% or more; and every 25th Unfair or Extreme puzzle
of the second batch, grouped by HoDoKu's level, at 95% or more for the
crux and 98% or more mid-game. In both the full engine must stay plainly
lower, so the test would notice the two orders becoming one.
