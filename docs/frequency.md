# How often sudokUI used each technique

`src/content/frequency.json` records how many sampled puzzles used each
technique on one solution path. The Learn and Hint panels and the static
guide show the exact counts. Practice and the rating table use shorter
labels. A player can often find another move or even follow a path that
never uses the technique.

`worth` in `src/content/frequency.ts` multiplies the observed share by the
technique's **sudokUI catalogue value** for the learning order. A puzzle's
published rating comes from HoDoKu's separate path and prices.

## What is counted

- **The sample** is the generator's raw output: `generatePuzzle`, 70%
  with rotational symmetry and 30% without, every level in the
  proportions it comes out in (in the run below: Easy 59.2%, Medium
  12.6%, Hard 16.7%, Unfair 4.6%, Extreme 6.8%). Not the puzzles a player
  asks for by level, and not sudoku at large: a collection of hand-picked
  hard puzzles would look very different.
- **Each puzzle** is solved with the full sudokUI order
  (`ratePuzzle`, `SOLVE_ORDER`, uniqueness enabled). Each technique
  counts once per puzzle, however often the solver used it.
- **The figure** is the count over the sample. Short labels use two
  significant digits for ratios such as “1 in 120” and percentages from
  10% up. Zero and one use get exact counts, as does a partial share
  that would round to 100%. Only complete coverage is labelled “all
  puzzles in this sample”. A missing count or empty sample is “Not
  measured”. Zero observations give no fixed upper bound for future
  puzzles.
- **Practice** marks a technique as rare below one sampled puzzle in
  a hundred as shown to the reader. A result displayed as “1 in 110” is
  rare, while “1 in 100” is on the boundary (`isRare` in
  `src/content/practiceList.ts`).

## The two scripts

- `scripts/measure-frequency.ts` (and `hunt-examples.ts`, which counts
  as it hunts) **add** their counts to the stored ones. Right for long
  runs while the solve order and the prices stay the same: the sample
  only grows, and the rarest techniques get more precise. It also saves
  practice puzzles for the rarest techniques (`practicePuzzles.json`).
- `scripts/refresh-frequency.ts` **replaces** them. Right after a change
  to the filing, when the stored counts describe a solve order that is
  gone. Every core generates and rates puzzles for the minutes given (25
  by default); the script then writes `frequency.json` and prints the old
  and new figure of every technique with the new one's 95% interval
  (Wilson's), the level mix, the techniques that crossed the 1-in-100
  line and those too near it for the sample to tell. `--dry` writes
  nothing.

  ```bash
  npx vite-node scripts/refresh-frequency.ts            # all cores, 25 minutes
  npx vite-node scripts/refresh-frequency.ts 10 2 --dry # 2 workers, 10 minutes, a look only
  ```

## The refresh of 1 December 2026

The AIC was filed with the Nice Loops on 26 November
([rating-chains.md](rating-chains.md)): an Alternating Inference Chain
now costs what a Nice Loop costs and is looked for right after it, before
the three ALS techniques, and the AIC with Groups likewise after the
Grouped Nice Loop. The stored figures, 5,533,732 puzzles counted under
the old filing, still put the AIC at 1 in 189 and the ALS-XZ at 1 in 37.

`refresh-frequency.ts` ran 25 minutes on the 4 cores of the build
machine: **271,567 puzzles**, which replaced the old counts.

**Precision.** A technique used in exactly 1 puzzle in 100 would
measure between 1 in 96 and 1 in 104 on this sample (95% interval: about
2,700 puzzles in the sample use it, give or take 4%). Every figure near
the line is that good; a technique much rarer than the line is not: at 1
in 10,000 the interval runs from about 1 in 7,000 to 1 in 15,000, and a
technique the sample never met could still be used in 1 puzzle in
70,000. The rare techniques before the chains, which the AIC change
did not move, were more precise in the old 5.5 million; a long run of
`measure-frequency.ts` now adds to the new counts, under the filing they
share.

**What moved.** The techniques before the chains are where they were
(within their noise). The chains and the ALS techniques moved as the
200-puzzle check of 26 November said they would, and so did the last
resorts the solver tries after them, Pattern Overlay and the Digit
Forcing Chain: with the AIC looked for earlier, fewer puzzles get that
far.

| Technique | Before (old filing) | Now | 95% interval |
| --- | --- | --- | --- |
| Alternating Inference Chain | 1 in 189 | 1 in 31 | 1 in 30 to 1 in 32 |
| AIC with Groups | 1 in 1,125 | 1 in 93 | 1 in 90 to 1 in 97 |
| Grouped Nice Loop | 1 in 158 | 1 in 350 | 1 in 326 to 1 in 375 |
| ALS-XZ | 1 in 37 | 1 in 138 | 1 in 133 to 1 in 145 |
| ALS-XY-Wing | 1 in 50 | 1 in 147 | 1 in 141 to 1 in 154 |
| ALS-XY-Chain | 1 in 98 | 1 in 234 | 1 in 221 to 1 in 248 |
| AIC with ALSs | 1 in 588 | 1 in 783 | 1 in 705 to 1 in 869 |
| Death Blossom | 1 in 2,432 | 1 in 3,121 | 1 in 2,531 to 1 in 3,850 |
| Digit Forcing Chain | 1 in 179 | 1 in 199 | 1 in 189 to 1 in 210 |
| Pattern Overlay | 1 in 740 | 1 in 946 | 1 in 843 to 1 in 1,062 |

(Death Blossom's move is barely outside the noise; the two last resorts'
are well outside it, about 4 and 4.6 standard errors. Neither can be
practised, so nothing in the practice list changes with them.)

The solver now uses AIC in about six times as many puzzles. Where an ALS step and an
AIC both apply, the solver takes whichever it tries first: the ALS step
before, the AIC now.

**Across the 1-in-100 line** (the practice list's "rare"):

- Up to it, no longer rare: the **Alternating Inference Chain** (1 in 189
  to 1 in 31) and the **AIC with Groups** (1 in 1,125 to 1 in 93).
- Down below it, now rare: the **ALS-XZ** (1 in 37 to 1 in 138), the
  **ALS-XY-Wing** (1 in 50 to 1 in 147) and the **ALS-XY-Chain** (1 in 98
  to 1 in 234), all well clear of the line.
- On the line: **Unique Rectangle Type 4**, 1 in 99 before and 1 in 101
  now. Its interval, 1 in 97 to 1 in 105, spans the line, and so did the
  old figure's, so either label would be honest. Two significant digits
  show it as "1 in 100 puzzles", and the list gives the label by the
  figure it shows, so its row has none, as before: a row never says "1 in
  100 puzzles" and "rare" at once.

No other technique's interval reaches the line.
