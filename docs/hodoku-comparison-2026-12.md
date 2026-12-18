# sudokUI against HoDoKu itself: 18 puzzles, December 2026

The owner exported 18 puzzles from the HoDoKu app on 17 December 2026,
each with HoDoKu's level, score and full solve path
([tests/fixtures/hodoku-paths-2026-12.txt](../tests/fixtures/hodoku-paths-2026-12.txt)):
3 Easy, 3 Medium, 4 Hard, 5 Unfair and 3 Extreme. This is the
measurement the handover asked for before any "HoDoKu mode" is built
([HANDOVER-TO-LOCAL.md](HANDOVER-TO-LOCAL.md), item 5). The owner asked
two questions:

1. Is it fair to call sudokUI's rating "the HoDoKu rating"?
2. If A is HoDoKu's set of techniques and B is sudokUI's, is A a subset
   of B?

No engine code was changed for this. `scripts/compare-hodoku.ts` reads
the export and calls the engine's public functions.

## The answers

**The batch of 2,472 puzzles, the same evening, corrects the first
answer:** the levels agree on 85.5% of them, not all. Easy and Medium
always agree; Hard, Unfair and Extreme agree on 82% to 88%. See "What
the 2,472 puzzles say" at the end. The answers below are from the first
18.

1. **The levels are HoDoKu's; the number is not HoDoKu's number.** The
   level agreed on all 18 puzzles. The score was exact on 4 of 18, within
   50 on 8 of 18 and off by up to 36%. On the 12 Hard, Unfair and Extreme
   puzzles it averaged 174 below HoDoKu's. Calling it "HoDoKu's levels"
   or "a rating on HoDoKu's scale" is accurate. Calling the figure "the
   HoDoKu rating" invites anyone who checks it in HoDoKu to find a
   different number on most hard puzzles.
2. **No, A is not a subset of B.** sudokUI has 61 of HoDoKu's 90
   techniques. Of the 57 HoDoKu uses when it rates a puzzle (its defaults),
   sudokUI has 55: **Finned Franken X-Wing and Finned Franken Swordfish
   are missing**. The other 27 missing ones are fish HoDoKu leaves off by
   default (Mutant, Finned Mutant, the larger Franken and finned fish,
   Kraken). sudokUI also has 13 techniques that HoDoKu does not use by
   default, so the two sets overlap without either containing the other.

The second answer matters less for the first than it seems. The gap in
the number does not come from what sudokUI lacks; no puzzle here needed
a Finned Franken fish. It comes from what sudokUI has in addition, and
from which instance of a technique each engine picks. More techniques
make sudokUI's figure *less* like HoDoKu's, not more.

## Method

- **The export is read exactly.** Summing HoDoKu's own prices
  (Options.java `DEFAULT_SOLVER_STEPS`) over each exported path gives
  HoDoKu's printed score on all 18 puzzles. Replaying every exported step
  in sudokUI's grid and checking it against the solution found no step
  that removes a true candidate or places a wrong digit.
- **sudokUI rates each puzzle twice:** once as the app does, and once with
  the solve order cut to the techniques HoDoKu uses by default (leaving
  out Chute Remote Pair, WXYZ-Wing, Extended Rectangle, 3D Medusa,
  X-Cycles, Grouped X-Cycles, AIC with ALSs, Death Blossom, Fireworks,
  Tridagon, Aligned Pair Exclusion, Exocet and Pattern Overlay). The
  second run is the "HoDoKu mode" of the handover, done with the existing
  `ratePuzzle(puzzle, order)`.
- **The paths are compared on the steps that are not singles.** Both
  engines run singles to a fixpoint before any other step, and that
  fixpoint does not depend on order. So up to the first different step,
  both engines stand on the same grid.
- **HoDoKu's path is replayed in sudokUI.** At each of HoDoKu's 176 steps
  that are not singles, the script asks whether sudokUI's finder for the
  same technique fires and gives HoDoKu's exact eliminations.

## Results

| Puzzle (HoDoKu) | sudokUI | Difference | HoDoKu's techniques only | Same steps (not singles) | Where they part |
| --- | --- | --- | --- | --- | --- |
| Unfair 1772 | Unfair 1138 | −634 | Unfair 1408 | 4 of 10 | another Nice Loop picked; later a Chute Remote Pair |
| Extreme 2934 | Extreme 2654 | −280 | Extreme 2734 | 8 of 22 | Chute Remote Pair before HoDoKu's Empty Rectangle; the AIC search runs dry (below) |
| Extreme 2680 | Extreme 2320 | −360 | Extreme 2676 | 7 of 16 | Chute Remote Pair, 3D Medusa, WXYZ-Wing |
| Extreme 2710 | Extreme 2600 | −110 | **Extreme 3800** | 9 of 21 | another Continuous Nice Loop picked |
| Easy 220 | Easy 220 | 0 | Easy 220 | singles only | |
| Easy 360 | Easy 360 | 0 | Easy 360 | singles only | |
| Easy 316 | Easy 326 | +10 | Easy 326 | singles only | one more Hidden Single |
| Medium 890 | Medium 890 | 0 | Medium 890 | 10 of 10 | |
| Medium 878 | Medium 758 | −120 | Medium 758 | 6 of 9 | Hidden Pair found in a row, HoDoKu's in a box |
| Medium 894 | Medium 924 | +30 | Medium 924 | 10 of 10 | three more Hidden Singles |
| Hard 1344 | Hard 1234 | −110 | Hard 1314 | 0 of 7 | Chute Remote Pair before HoDoKu's 2-String Kite |
| Hard 1032 | Hard 1022 | −10 | Hard 1022 | 7 of 7 | one fewer Hidden Single |
| Hard 1116 | Hard 1236 | +120 | Hard 1236 | 5 of 8 | another Turbot Fish picked |
| Hard 1384 | Hard 1384 | 0 | Hard 1384 | 10 of 10 | |
| Unfair 1730 | Unfair 1520 | −210 | Unfair 1496 | 11 of 15 | WXYZ-Wing before HoDoKu's XY-Chain |
| Unfair 1666 | Unfair 1346 | −320 | Unfair 1626 | 4 of 13 | Naked Pair found in a row, HoDoKu's in a box; then 3D Medusa |
| Unfair 1792 | Unfair 1592 | −200 | **Extreme 1898** | 5 of 10 | 3D Medusa before HoDoKu's AIC |
| Unfair 1614 | Unfair 1634 | +20 | Unfair 1514 | 7 of 8 | WXYZ-Wing before HoDoKu's XY-Chain |

| | As the app rates | HoDoKu's techniques only |
| --- | --- | --- |
| Level the same as HoDoKu's | 18 of 18 | 17 of 18 |
| Score exactly HoDoKu's | 4 of 18 | 4 of 18 |
| Score within 50 | 8 of 18 | 10 of 18 |
| Mean difference | −121 | +14 |
| Median size of the difference, as a share of HoDoKu's score | 6.1% | 3.3% |
| Largest size of the difference, as a share | 35.8% | 40.2% |
| Rank correlation with HoDoKu (Spearman) | 0.94 | 0.98 |

In the replay, sudokUI's finder for the same technique fired at 175 of
HoDoKu's 176 steps, and gave HoDoKu's exact eliminations at 153. sudokUI
**can see** almost everything HoDoKu used; the differences are in **which
step it takes**.

18 of 18 levels is a good sign, not a proof. With 18 puzzles, all it
rules out is a level mismatch rate much above about one in six. The
mechanisms below will move some puzzles across a level line on a larger
sample.

## Why the numbers differ

Four causes, each confirmed in HoDoKu's source
(the maintained fork, github.com/PseudoFish/Hodoku):

1. **sudokUI's extra techniques come first and cost less.** sudokUI's
   path used a technique HoDoKu lacks in 9 of the 12 Hard, Unfair and
   Extreme puzzles:
   - Chute Remote Pair (index 2850, 110) runs before Skyscraper, 2-String
     Kite, Empty Rectangle and W-Wing (120 to 150).
   - WXYZ-Wing (3450, 200) runs before the finned fish and every chain.
   - 3D Medusa (5370, 250) runs before X-Chain, XY-Chain and AIC (260 to
     280), and often removes more than they do.

   This is the main reason sudokUI rates hard puzzles lower. Extreme 2680
   shows it most cleanly: 2320 as the app rates, and 2676 against HoDoKu's
   2680 with HoDoKu's techniques only.
2. **Chains: HoDoKu takes the best one, sudokUI the first one.**
   HoDoKu's `ChainSolver` and `TablingSolver` collect every X-Chain,
   XY-Chain, Turbot Fish, Nice Loop and AIC, then sort them
   (`SolutionStep.compareTo`): most eliminations first, then the shorter
   chain, then the lower index sum. sudokUI's chain finders (chains.ts,
   aic.ts) return the first chain their search reaches. With HoDoKu's
   techniques only, this alone takes Extreme 2710 from 2710 to 3800
   (8 XY-Chains where HoDoKu needs 3). It also lifts Unfair 1792 to
   Extreme. In the app, 3D Medusa hides this by cleaning up what the weaker
   chains leave.
3. **Singles and subsets are found in a different order.**
   - **Singles.** HoDoKu takes naked and hidden singles from queues in the
     order they appeared (`SimpleSolver.findNakedSingle`, `getNsQueue`).
     sudokUI scans the grid in cell order. So the same placement can be a
     Naked Single (4) in one engine and a Hidden Single (14) in the other.
     This is the whole difference on Easy 316 (+10), Medium 894 (+30) and
     Hard 1032 (−10), whose other steps are identical.
   - **Subsets.** HoDoKu looks for subsets in boxes first, then rows, then
     columns (`findNakedXle`, `findHiddenXle`). sudokUI looks in rows,
     then columns, then boxes (board.ts `UNITS`). On Medium 878 the two
     engines take different Hidden Pairs, and HoDoKu then needs a Naked
     Triple that sudokUI does not (−120).
4. **One search runs out of budget.** On Extreme 2934, sudokUI's AIC
   search (aic.ts, `searchAic`, a depth-first search with 60,000 steps
   allowed and chains up to 12 nodes) finds nothing. With a limit of 6, 8
   or 10 nodes it finds valid AICs in the same position. The search spends
   its whole budget on long paths from the first candidates. sudokUI then
   takes an ALS-XZ (300) where an AIC (280) was there. It came up once
   in the 18 puzzles. It is a search limit,
   not a missing technique, and it makes a rating depend on the budget.

None of the price differences between the two engines came into play
here. sudokUI's Cell and Unit Forcing Chains cost 550 where HoDoKu's
Forcing Chain costs 500, and sudokUI uses Death Blossom, which HoDoKu
leaves off by default.

## The two technique sets

HoDoKu has 90 techniques in `DEFAULT_SOLVER_STEPS` and uses 57 of
them by default. The table counts HoDoKu's Forcing Chain as sudokUI's
Digit, Nishio, Cell and Unit Forcing Chains. It counts Template Set and
Template Delete as sudokUI's Pattern Overlay, which does both (HoDoKu
leaves them off and prices them at 10000; sudokUI uses Pattern Overlay
at 500).

| HoDoKu technique | HoDoKu default | In sudokUI |
| --- | --- | --- |
| Singles, intersections, subsets, basic fish, Remote Pair, BUG+1, single-digit patterns, wings, uniqueness (UR 1–6, Hidden and Avoidable Rectangles), finned and sashimi X-Wing, Swordfish and Jellyfish, Sue de Coq, Simple and Multi Colors, X-Chain, XY-Chain, Nice Loop/AIC, Grouped Nice Loop/AIC, ALS-XZ, ALS-XY-Wing, ALS-XY-Chain, Franken X-Wing and Swordfish, Forcing Chain, Forcing Net, Brute Force | on | yes, same index and price (Forcing Chain split in four) |
| Squirmbag, Whale, Leviathan | off | yes, off |
| Death Blossom | off | yes, **on** |
| Template Set, Template Delete | off | as Pattern Overlay, on |
| **Finned Franken X-Wing (390), Finned Franken Swordfish (410)** | **on** | **no** |
| Franken Jellyfish, Squirmbag, Whale, Leviathan | off | no |
| Finned Franken Jellyfish, Squirmbag, Whale, Leviathan | off | no |
| Finned and Sashimi Squirmbag, Whale, Leviathan | off | no |
| Mutant and Finned Mutant fish, all sizes (12) | off | no |
| Kraken Fish | off | no |

sudokUI's own techniques, on by default, with no HoDoKu counterpart in
its default set: Chute Remote Pair, WXYZ-Wing, Extended Rectangle, 3D
Medusa, AIC with ALSs, Aligned Pair Exclusion, Fireworks, Tridagon,
Exocet and Pattern Overlay, plus Death Blossom. X-Cycles and Grouped
X-Cycles are new names more than new logic: HoDoKu finds the same loops
and calls them Nice Loops.

So A ⊄ B, and B ⊄ A. On the techniques HoDoKu rates with, B lacks two;
on everything else, B is broader.

## What the site says today

The glossary already says the number "is not always HoDoKu's number"
(glossary.ts, `rating` and `hodoku`). Two places say more than the data
supports:

- The HoDoKu landing page (landing.ts) is titled "HoDoKu-compatible
  ratings" and says sudokUI "rates and explains sudoku the way HoDoKu
  does" and "The total is the HoDoKu rating."
- Its "Where they differ" section puts the differences down to techniques
  that one engine has and the other does not. The data shows two more
  causes, which apply even when both engines use the same techniques:
  - the order singles and subsets are found in (Easy 316, a puzzle of
    singles only, rates 326 here and 316 in HoDoKu);
  - which chain is picked (Hard 1116, +120, with only techniques the two
    share).

A wording that holds up: **"rated on HoDoKu's scale: HoDoKu's five
levels and its technique scores. sudokUI knows more techniques and picks
its steps its own way, so on hard puzzles its score is usually lower than
the one HoDoKu prints."** The levels can keep HoDoKu's name.

**The owner's decision of 17 December 2026: keep the wording for now.**
The site goes on saying "HoDoKu rating" and "HoDoKu-compatible" as it
does today. Don't change those words, in any language, unless the owner
asks.

## If the number is ever to be HoDoKu's

The handover's "HoDoKu mode" would need all of the following. Leaving out
sudokUI's extra techniques alone is not enough: it brought the median
closer (3.3%) but the worst case further away (40%), and it moved one
level.

1. HoDoKu's default technique set: sudokUI's extras off, Death Blossom
   off, Finned Franken X-Wing and Swordfish added.
2. HoDoKu's order for singles: by the order they appeared, not by cell.
3. HoDoKu's order for subsets: boxes, then rows, then columns.
4. HoDoKu's choice among chains and Turbot Fish: collect them all, then
   take the most eliminations, then the shortest, then the lowest index
   sum.
5. Forcing Chain at 500 whatever its kind.
6. The AIC search fixed so its budget cannot hide a chain that exists
   (shortest chains first). This one belongs in the app whatever is
   decided about the name.

## Re-running and growing the set

```
npx vite-node scripts/compare-hodoku.ts
npx vite-node scripts/compare-hodoku.ts <HoDoKu output> --out out.json
```

The script reads both of HoDoKu's outputs: the app's text export (as in
the first 18) and the batch solver's file (below). It flags any puzzle
whose path does not add up to HoDoKu's printed score (a sign the output
was misread) and any step it could not read. It then sums up level
agreement, scores, a table of levels, the results by where the puzzles
came from, and which HoDoKu techniques missing here HoDoKu's paths
actually used.

## The batch run (17 December 2026)

Eighteen puzzles rule out little, so the owner runs 2,472
through HoDoKu's batch solver. `scripts/build-hodoku-batch.ts` wrote the
puzzle file, `tests/fixtures/hodoku-batch-2026-12.txt` (one puzzle a
line), and its manifest, `tests/fixtures/hodoku-batch-2026-12.json`
(each puzzle's line, where it came from, and its sudokUI rating at the
time). The puzzles:

- every puzzle sudokUI stores: the dailies, the advent doors, the seeds,
  the practice puzzles, the technique examples and the first 18 (lines 1
  to 18, so they can be checked against the first export);
- puzzles from the app's generator:
  - a sample of each level;
  - extra puzzles whose sudokUI score lies near HoDoKu's level limits of
    800, 1000, 1600 and 1800, widened downwards because sudokUI scores
    hard puzzles lower;
  - puzzles whose sudokUI path uses one of sudokUI's own techniques,
    where a level is most likely to differ.

HoDoKu runs it from a command prompt, with the file's full path. A
relative path may be read from HoDoKu's own folder. With no console, HoDoKu
opens a window of its own for its progress, and leaves it open when done:

```
hodoku.exe /bs C:\Users\<you>\Downloads\hodoku-batch-2026-12.txt /vp
```

`/bs` solves every line and `/vp` writes each solve path. The output goes
next to the input as `hodoku-batch-2026-12.txt.out.txt`: each puzzle as
`<puzzle> #<line> <Level> (<score>)`, then its steps, three spaces in.
Leave HoDoKu's solver settings at their defaults and its language
English; the script checks every path against HoDoKu's printed score, so
a changed price shows up. Then:

```
npx vite-node scripts/compare-hodoku.ts tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz --quiet
```

The script finds the manifest by the file's name.
HoDoKu's output is kept compressed, as
`tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz`, and the script reads
it as it is.

## What the 2,472 puzzles say

The owner ran the batch on 17 December 2026. HoDoKu solved every puzzle
without guessing. Every one of its 2,472 paths sums to its printed score,
so the output was read exactly. The first 18 came out exactly as in the
app's export. The figures above, from 18 puzzles, were too kind.

| | As the app rates | HoDoKu's techniques only |
| --- | --- | --- |
| Level the same as HoDoKu's | 2114 of 2472 (85.5%) | 2342 of 2472 (94.7%) |
| Score exactly HoDoKu's | 21.2% | 33.6% |
| Score within 50 | 55.5% | 71.9% |
| Median size of the difference | 4.3% | 1.5% |
| 90th percentile of that | 30.5% | 22.2% |
| Rank correlation (Spearman) | 0.963 | 0.986 |

The puzzles were picked to find differences: near the level limits, and
where sudokUI uses its own techniques. So these are worse than a random
puzzle's odds. The fairer view is by sudokUI's level, from the generated
puzzles taken at random within each level. It answers: when sudokUI says
a level, how often does HoDoKu say the same?

| sudokUI says | HoDoKu agrees |
| --- | --- |
| Easy | 150 of 150 |
| Medium | 150 of 150 (and all 151 Medium dailies) |
| Hard | 176 of 200, 88% (265 of 300 Hard dailies) |
| Unfair | 123 of 150, 82% |
| Extreme | 124 of 150, 83% |

- **The dailies.** 4 of the 72 published so far are Hard in sudokUI and
  Unfair or Extreme in HoDoKu. So are 31 of the 379 still to come.
- **Which way the levels part.** Of the 358 that differ, sudokUI is lower
  on 256 and higher on 102. The largest groups: HoDoKu Unfair but sudokUI
  Hard (139); HoDoKu Extreme but sudokUI Unfair (94); HoDoKu Unfair but
  sudokUI Extreme (74).
- **sudokUI's own techniques cause most of it.** Rating with HoDoKu's
  techniques only puts 260 of the 358 right. The 130 left come from
  which instance each engine picks, and from the finder gaps below.
- **Scores by HoDoKu's level.** sudokUI is within a few points on Easy,
  Medium and Hard on average. It is 28 above on Unfair and 268 below on
  Extreme. With HoDoKu's techniques only, it is 84 above and 53 below.

### The techniques sudokUI lacks hardly matter

On HoDoKu's 2,472 paths, Finned Franken Swordfish was used 10 times, in
10 puzzles (0.4%). Finned Franken X-Wing was never used. HoDoKu's Forcing
Chain was used 138 times in 64 puzzles. sudokUI has it as four techniques,
two of them priced 550 instead of 500.

### Where sudokUI's finders miss what HoDoKu finds

HoDoKu's path was replayed in sudokUI's grid: 20,509 steps other than
singles. At 459 of them (2.2%), sudokUI's finder for the same technique
finds nothing at all. These are gaps in the engine, not in the rating:
a hint misses the same pattern.

| Technique | HoDoKu steps sudokUI's finder misses |
| --- | --- |
| Sue de Coq | 128 of 261, about half: HoDoKu's form with more cells, e.g. `r12c1 - {1369} (r5689c1 - {23568}, r3c23 - {129})` |
| Nice Loop / AIC | 88 (the search budget, above, and chains it does not reach) |
| Grouped Nice Loop / AIC | 62 |
| Hidden Rectangle | 36 of 455 |
| ALS-XY-Wing | 31 of 85 |
| Multi Colors | 24 of 48, half |
| Naked Pair | 23: pairs in a box and a line that sudokUI files as Locked Pairs (40, not 60) |
| Uniqueness Test 4 | 19 of 104 |
| ALS-XZ | 17 of 75 |
| Others (Uniqueness Tests 1, 2, 3 and 6, Empty Rectangle, ALS-XY-Chain) | 31 |

At 88.1% of the 20,509 steps, sudokUI's finder gives HoDoKu's very
eliminations.

## The owner's decision of 17 December 2026: the plan

The goal, in the owner's words: to make the next HoDoKu for the
community, and perhaps one day to have sudokUI's paths be the golden
standard. With about 50 completed games a day and players arriving, what
the app says has to be correct. The plan, in order:

1. **Correctness first: close the finder gaps.** sudokUI's finders must
   find every step HoDoKu finds with the same technique. The 20,509
   HoDoKu steps replayed above are the measure. A state-of-the-art engine
   must not miss what a 2009 one sees. Started the same night.
2. **A HoDoKu-compatible rater, frozen.** It uses HoDoKu's default
   techniques (with the Finned Franken fish), HoDoKu's prices (Forcing
   Chain at 500) and HoDoKu's rules for which step to take, ported from
   its source (both GPLv3). It is never improved and never drives hints.
   It may set the level and the number only once it matches HoDoKu on at
   least 99% of levels and 95% of exact scores of the 2,472 puzzles.
   The work, in parts, and where it stands: [hodoku-rater.md](hodoku-rater.md).
   Done on 18 December 2026: the rater gives HoDoKu's level, exact score and
   path for all 12,472 puzzles of both batches.
3. **Switch over.** The level and the number come from that rater, under
   HoDoKu's name. Hints, paths and practice stay on sudokUI's engine.
   Stored puzzles are re-rated and the dailies whose level changes are
   dealt with. One number in the header, not two. A tap shows where
   sudokUI's path is easier than HoDoKu's ("HoDoKu needs an XY-Chain
   here; sudokUI found a WXYZ-Wing").
4. **A sudokUI rating of its own, later.** It is calibrated on players'
   real solve times, measured against HoDoKu's and Sudoku Explainer's
   ratings, and published with its data. It takes the header only when it
   predicts solve times better. HoDoKu's own documentation says its rating
   is "meant primarily as a tool for filtering" and "can't … provide an
   absolute measure of difficulty". So the place for a standard is open,
   to be won with evidence.

This revises the stance of [rating-chains.md](rating-chains.md) (25
November: "we shouldn't put too much emphasis on matching HoDoKu") for
the rating's number only. The engine stays sudokUI's own, and HoDoKu is
matched by the separate rater.

## Step 1, the first gap closed: the general Sue de Coq (17 December 2026)

sudokUI's Sue de Coq found only the basic form: one bivalue cell in the
line and one in the box, splitting the four extra digits of two or three
cells where the line meets the box. HoDoKu finds the general form
(solver/MiscellaneousSolver.java), where any group of cells in the line
and any in the box may take the extra digits, holding digits of their own
too. sudokUI missed 128 of HoDoKu's 261 Sue de Coq steps.

**What changed.** `findSueDeCoq` (src/engine/techniques/sueDeCoq.ts) still
tries the basic form first, exactly as before. So a path that took a basic
Sue de Coq takes the same one, and its hint, walk and words are unchanged.
Only where the basic form finds nothing does the general search run.

The general form's proof is a count. The line's group, A, takes at least
as many of the shared cells' digits as it has cells beyond its own extra
digits. The box's group, B, takes as many more again, of digits A lacks.
When those add up to the shared cells' surplus, each shared cell keeps
exactly one digit, and every count is tight. So every digit of the
pattern is used inside it, in the line or in the box, and leaves the rest
of that house. The hint walks this count in two frames, the line's group
and then the box's, with a sentence of its own in all five languages.

**How it is proven.**

- At all 128 positions where HoDoKu found a Sue de Coq and sudokUI did
  not, it now finds one, and everything it removes is false in the
  solution (tests/hodokuMisses.test.ts, which holds every gap closed from
  now on).
- Before every step of HoDoKu's 2,472 paths, 20,657 positions in all, it
  fired 4,910 times and never removed a true candidate
  (scripts/hodoku-soundness.ts).
- tests/chuteSueDeCoq.test.ts holds every general-form claim the hint
  makes to the solution along its two paths (62 Sue de Coqs, 22 before).

**What it moved.** The general Sue de Coq runs where HoDoKu runs it: index
5300, before Simple Colors, Multi Colors, 3D Medusa and every chain. Some
solve paths now take it, so some ratings rose. It is an Unfair technique,
so a Hard puzzle whose path now takes one becomes Unfair, as it is in
HoDoKu.

- **Dailies and advent doors:** all 451 dailies and all 24 doors rate
  exactly as before. Nothing published moved.
- **Practice puzzles:** 9 of 326 no longer needed their technique cleanly
  and were replaced with new ones that do (Simple Colors 2, Multi Colors
  1, X-Chain 1, Grouped X-Cycles 1, Grouped Nice Loop 3, from
  build-practice's own worker). 17 more kept their technique with a new
  score (scripts/rerate-stored.ts).
- **Seeds:** 10 re-scored within their band. Three moved to the band they
  now belong to: one Extreme to Nightmare, two Nightmare to Extreme. One
  Extreme seed now rates 1082, Unfair, where the general Sue de Coq takes
  a shorter path, and left, since the Unfair band was full.
- **Worked examples:** two moved.
  - 3D Medusa's stored puzzle now reaches the technique four steps later,
    on a board whose walk numbers crowd, so a new example was hunted.
  - The Grouped Nice Loop's puzzle no longer needs one, so a new example
    was found that keeps decision 22 of docs/hint-drawing-sets.md (a TRUE
    group of three): a continuous loop, the first use on a clean path.
- **Tests that name positions:**
  - Two positions the colouring tests draw are kept as the old paths
    reached them (tests/fixtures/pathsBefore.json, as for the AIC change
    of docs/rating-chains.md).
  - Two tests that drew the solver's next step, a 3D Medusa where a
    general Sue de Coq now comes first, ask the Medusa finder for it.
  - The Build-it-yourself practice tests use a current X-Chain practice
    puzzle.
  - The counts along the practice pools' paths are written again, with
    the old figures in their comments.

**What it did to the comparison** (the same 2,472 puzzles, HoDoKu's ratings
unchanged):

| | Before | With the general Sue de Coq |
| --- | --- | --- |
| Level the same as HoDoKu's, as the app rates | 2114 (85.5%) | 2127 (86.0%) |
| The same, with HoDoKu's techniques only | 2342 (94.7%) | 2360 (95.5%) |
| Score exactly HoDoKu's, as the app rates | 525 (21.2%) | 531 (21.5%) |
| HoDoKu's steps sudokUI's finder for the technique finds | 20,050 of 20,509 (97.8%) | 20,178 (98.4%) |
| ... with HoDoKu's very eliminations | 18,072 (88.1%) | 18,193 (88.7%) |

## The two missing fish: Finned Franken X-Wing and Swordfish (17 December 2026)

The owner's decision: implement them like every other technique, so that
sudokUI has every technique HoDoKu rates with by default. They are
documented, taught, translated, practised where they can be, and their
correctness proven.

**What they are.** A Franken fish (two or three rows or boxes as the base,
as many columns or boxes as the cover, or rows and columns swapped, a box
on one side at least) whose base also holds fins. Exo fins are base
candidates in no cover set. Endo fins are candidates two base sets share,
where a row meets a box. If no fin is the digit, the base places it in
distinct cells inside the covers, one in each, which fills every cover. So
no other cover cell can hold it, nor a base cell lying in two covers. If a
fin is the digit, no cell that sees it can be. Either way, the digit goes
wherever it sees every fin. HoDoKu's defaults bound the search: at most 5
exo fins and 2 endo fins (Options.java MAX_FINS, MAX_ENDO_FINS). They sit
at HoDoKu's index and price: Finned Franken X-Wing 6700 at 390, Finned
Franken Swordfish 6800 at 410, both Unfair.

**How they are proven.**

- At the 10 positions where HoDoKu's own paths took a Finned Franken
  Swordfish, sudokUI's finder finds a fish that removes exactly what
  HoDoKu's removed. See tests/finnedFranken.test.ts, with the positions in
  tests/fixtures/hodoku-finned-franken-2026-12.json.
- Before every step of HoDoKu's 2,472 paths, 20,657 positions, the two
  finders fired 26,841 times and never removed a true candidate.
- The hint's own claims hold wherever it is checked: its fins see every
  removal, its base sets hold exactly the fish and the fins, and a box
  takes part.

**The hint.** The base sets are drawn as the pattern's band, the cover
sets as the second band, and the fins in the fin colour. The walk goes:
the base's candidates, then that all but the fins lie in the covers, then
the fins, then the conclusion, which says both cases (no fin true, a fin
true). The sentences are new in all five languages, and French names them
"Franken X-Wing à aileron" and "Franken Swordfish à aileron", as it names
the other finned fish.

**Where they are needed.** sudokUI's solver tries them after every
technique of its own but the forcing chains, Exocet and Pattern Overlay.
Over 3,932 puzzles (the two HoDoKu batches, the hard ones
over-represented):

- the Finned Franken Swordfish was needed in 9 (8 of them cleanly), as in
  HoDoKu's 10 of 2,472;
- the Finned Franken X-Wing was never needed, in sudokUI's paths or in
  HoDoKu's.

So the Swordfish can be practised, from 6 stored puzzles
(src/content/practicePuzzles.json), and has a worked example. Two more
were found and left out, for how their paths' colourings draw: in one a
walk number sits on another mark, in the other two 3D Medusa ties cross
twice, which the drawing tests allow at most 8 times over all the pools'
paths (it made 12). The X-Wing
is listed with the techniques that cannot be practised, with the reason
measured: "never needed in the puzzles measured: the techniques that run
first find what it finds". The frequencies on the Learn pages were
measured afresh (scripts/refresh-frequency.ts) for both, and for the
general Sue de Coq before them.

**What moved.** Only paths that reach the forcing chains, Exocet or
Pattern Overlay can change. Two Nightmare seeds were re-rated. The stored
Exocet example's puzzle now meets a Finned Franken Swordfish first, so a
published Exocet puzzle was found for the example instead. The site's
counts follow: 82 techniques catalogued, 79 implemented, 62 that can be
practised. The pages that said sudokUI lacks HoDoKu's Finned Franken fish
(the HoDoKu landing page and the rating page, in five languages) no
longer do.

## Step 1, the next gaps: chains searched breadth first where depth first finds none (18 December 2026)

**The gap.** At 88 positions of HoDoKu's 2,472 paths, HoDoKu took a Nice
Loop or an AIC where sudokUI's finders found none, and at 62 a grouped
one. sudokUI's chain search (src/engine/techniques/aic.ts and
groupedAic.ts) is depth first: it tries each start in the grid's order,
takes the first chain it meets, and stops at a budget (60,000 nodes for
the plain chains, 40,000 for the grouped) or at 12 and 10 nodes. At 78 of
the 88 the budget ran out before every start was tried. At the other 10
every chain was longer than 12 nodes (the ones found now run to 19). Trying shorter
limits once the budget ran out found 71 of the 88 and 20 of the 62.

**The change.** Where the depth-first search finds nothing, a
breadth-first search follows the links from every start, strong then
weak, and reaches each candidate by its shortest chain. Of every chain
found it takes the one that removes the most, then the shortest, then
the first in the grid's order. That is HoDoKu's own order for chains
(SolutionStep.compareTo). A chain that passes through one candidate
twice is not taken, nor a grouped chain whose nodes of one digit share a
cell. The grouped search does the same, and counts only chains that hold
a group. The chains with sets (AIC with ALS) are left as they were:
HoDoKu's default steps have none to measure them by.

Where the depth-first search finds a chain, it is the chain it always
found. No hint changes at a position where a chain was found before.

**How it is proven.**

- At all 88 and all 62 positions a chain is found now, and what it
  removes or places agrees with the solution (tests/hodokuMisses.test.ts).
- Before every step of HoDoKu's 2,472 paths, 20,657 positions, the four
  finders (Nice Loop, AIC and their grouped forms) never removed a true
  candidate nor placed a wrong digit (scripts/hodoku-soundness.ts).
- Rating 600 puzzles took 13% less time than before: a chain is found
  where the solver used to go on to harder, slower techniques.

**What it measures.** On the batch of 2,472 puzzles:

| | before | after |
|---|---|---|
| HoDoKu's steps sudokUI's finder fires at | 20,188 (98.4%) | 20,338 (99.1%) |
| with HoDoKu's very eliminations | 18,203 (88.7%) | 18,333 (89.3%) |
| levels, as the app rates | 2,127 (86.0%) | 2,132 (86.2%) |
| levels, HoDoKu's techniques only | 2,360 (95.5%) | 2,370 (95.9%) |
| scores within 50, HoDoKu's techniques only | 1,819 (73.6%) | 1,856 (75.1%) |

The finders now miss only Hidden Rectangle (36), ALS-XY-Wing (31),
Multi Colors (24), Naked Pair (23), Uniqueness Test 4 (19), ALS-XZ (17)
and a few others, 181 steps in all.

**What moved.**

- Practice pools: puzzles that no longer need their technique cleanly
  were dropped (3 AIC, 1 Grouped Nice Loop, 2 AIC with Groups, 3 AIC with
  ALS, 2 Fireworks, 4 Aligned Pair Exclusion) and new ones generated in
  their place. Aligned Pair Exclusion went from 6 puzzles to 2 and back to
  9; Fireworks, the rarest, has 8. Two pool puzzles were left out for how
  their paths draw: a Fireworks practice whose path now meets two 3D
  Medusa ties crossing twice (the drawing tests allow 8 such pairs over
  all the pools' paths; it made 10), and an Avoidable Rectangle practice
  whose path now offers a grouped chain drawn with an arrow along another.
- Seeds: 28 re-rated, two dropped, one moved into Extreme.
- Worked examples: the AIC, the ALS-XY-Wing and the Aligned Pair
  Exclusion have new ones, as their puzzles no longer need them. The AIC
  with Groups, the ALS-XY-Chain, the Death Blossom and the Fireworks keep
  theirs, at a moved step or with other earlier steps.
- The Washington Post puzzle of November 2026 rates Extreme 2222 without
  uniqueness, 2226 before.
- Two test positions whose paths moved are kept as they were
  (tests/fixtures/pathsBefore.json). One practice-credit test needed a
  board where only a turned board finds the practised chain, and none of
  27 chain practices has one now, so it makes up the two answers the
  solver gave before.
- The frequencies on the Learn pages were measured afresh, over 346,764
  generated puzzles (scripts/refresh-frequency.ts). The Nice Loop is now
  needed in 1 in 22 puzzles (1 in 26 before), the Grouped Nice Loop in 1
  in 226 (1 in 487), and the techniques the chains now come before are
  needed less often: the AIC 1 in 38 (1 in 31), ALS-XZ 1 in 273 (1 in
  138), ALS-XY-Wing 1 in 244 (1 in 145). The AIC with Groups went under
  the 1-in-100 line the practice list marks as rare (1 in 105, from 1 in
  94), and Uniqueness Test 4 went back under it (1 in 101), within the
  noise. The script's main process had read a shard half written and
  stopped; its workers now write each shard whole and rename it into
  place, and `--merge` sums the last run's shards without a new run.

## What is left, and why (18 December 2026)

The 181 steps the finders still miss fall into four kinds. None was
changed tonight: the first two need the owner's decision.

1. **Uniqueness with a missing candidate (64 steps; closed the same day,
   below).** Every one of the
   36 Hidden Rectangle misses, all 19 Uniqueness Test 4 misses, the 4
   Uniqueness Test 1 misses and 5 of the 9 Uniqueness Test 3 misses are
   rectangles where a corner has already lost one of the two digits to an
   earlier step. HoDoKu allows that by default
   (Options.ALLOW_UNIQUENESS_MISSING_CANDIDATES = true, used in
   UniquenessSolver.findUniquenessForStartCell); sudokUI asks for both
   digits in every corner. The logic holds either way: the deadly pattern
   cannot form, for one reason more. Allowing it is a teaching decision,
   as the hint must then explain a corner that no longer shows the digit.
2. **Bigger almost locked sets (48 steps; 46 closed the same day,
   below).** sudokUI collects sets of up
   to 4 cells (collectAls in src/engine/techniques/als.ts). In HoDoKu's 31
   ALS-XY-Wing misses and 17 ALS-XZ misses, most sets have 5 to 7 cells.
   Lifting the limit costs search time, and bigger sets are harder to show.
3. **Naked Pair against Locked Pair (23 steps).** HoDoKu names these
   pairs, in a line and a box at once, a Naked Pair. sudokUI files every
   such pair as a Locked Pair, and its Locked Pair finder fires at all 23.
   Only the name and the price differ.
4. **Multi Colors with two-cell clusters (24 steps), and a few others**
   (Empty Rectangle 9, ALS-XY-Chain 5, the other 4 Uniqueness Test 3, Test
   6 3, Test 2 1).
   sudokUI's Multi Colors asks for clusters of 3 cells or more; HoDoKu's
   take 2.

## The owner's decisions of 18 December 2026

The two open gaps of "What is left, and why", and the uniqueness setting:

1. **Rectangles with a missing candidate: allowed**, as HoDoKu allows
   them. Where a corner has lost one of the two digits to an earlier step,
   the uniqueness techniques still apply: the swapped grid would still be
   a valid solution, so the pattern cannot form. The hints and the Learn
   pages say so.
2. **Bigger almost locked sets: allowed, as a fallback.** The ALS finders
   look among sets of up to 4 cells first, as before; only where they find
   nothing do they look among sets of up to 7 cells, as HoDoKu does. Where
   a small set exists, the hint is the one it always was.
3. **The rating is the puzzle's, the same for every player.** The
   setting "Use uniqueness in hints" changes the hints and the practice
   credit only, no longer the rating the header, the share picture and the
   records show. A player without uniqueness is given, for a level, only
   puzzles whose level is the same with uniqueness and without it. Done
   the same day: the figure worked out without uniqueness, its faded
   stand-in and its note are gone (docs/architecture.md, "The rating is
   the puzzle's; the uniqueness setting changes the hints").

## Step 1 again: rectangles with a missing candidate (18 December 2026)

The owner's first decision of the day, done. The rectangle finders
(Unique Rectangle Types 1 to 6 and Hidden Rectangle, in
src/engine/techniques/uniqueness.ts) look first at rectangles whose four
corners hold both digits, as before. Only where those give nothing do
they look at rectangles where a corner has lost one of the two to an
earlier step, as HoDoKu does (UniquenessSolver
findUniquenessForStartCell): one corner holds only the two digits, every
corner holds one of them at least, and no solved cell in a corner's row,
column or box holds a missing digit. That last rule matters. A digit a
solved cell rules out would make the swap break a house, so there would
be no second solution and no argument. Two rules keep each hint's own
argument whole: a Hidden Rectangle needs its key digit in both its row
partner and its column partner, and a Type 4 needs its locked digit in
both roof cells. Without them the cell in question would be a hidden
single, and the step would be true for another reason than the one it
gives.

**The hint.** The walk names the corner that has lost a digit ("7 and 8
are candidates in the rectangle's corners, though r6c1 has already lost
its 7") and ends on why that does not save it: "swapped, the grid would
still be a valid solution". The marks are drawn only on candidates the
board has; the missing digit is not drawn (a follow-up: a mark for a
candidate that is gone). The glossary's "unique rectangle" says the same
in one sentence. All of it is in the five languages.

**How it is proven.**

- At HoDoKu's positions, every miss of these finders that comes from a
  missing candidate is found now: all 36 Hidden Rectangle, 19 Type 4, 4
  Type 1, 3 Type 6 and 1 Type 2 misses, and 5 of the 9 Type 3 misses
  (tests/hodokuMisses.test.ts). The other 4 Type 3 misses are a form of
  Type 3 sudokUI does not have. 35 of the 36 Hidden Rectangles remove
  exactly what HoDoKu removed, and every one of the others.
- Over HoDoKu's 20,657 positions the seven finders never removed a true
  candidate (scripts/hodoku-soundness.ts).
- tests/uniquenessWalk.test.ts works each walk out from the grid alone,
  now with the missing corners, and checks that every missing digit was
  lost to an earlier step.

**What it measures.** On the batch of 2,472 puzzles: the finders fire at
20,406 of HoDoKu's 20,519 steps (99.4%, from 99.1%); levels agree at
2,380 (96.3%, from 95.9%) with HoDoKu's techniques only and at 2,140
(86.6%, from 86.2%) as the app rates; scores within 50 at 1,885 (76.3%,
from 75.1%).

**What moved.** One Sashimi Swordfish and one Grouped X-Cycles practice
puzzle no longer needed their technique cleanly and were dropped (11 left
in each); two seeds dropped and one moved into Extreme. The Sashimi
Swordfish example has a new puzzle, and the Multi Colors example moved
two steps on. One test position was kept as it was before.

## Step 1 again: bigger almost locked sets (18 December 2026)

The owner's second decision of the day, done. ALS-XZ and ALS-XY-Wing
(src/engine/techniques/als.ts) look among the sets of up to 4 cells first,
exactly as before; only where those give nothing do they look among every
set of up to 7 cells, as HoDoKu does. The second search skips the pairs,
and the wings and hinges, made only of small sets, which the first one
tried. At HoDoKu's positions there are about 230 such sets, 300 at most,
so the second search collects them all with no cap. The ALS-XY-Chain is
left as it was: its 5 misses are chains of five sets, where sudokUI's
chain has four, and bigger sets found none of them while costing time.
Death Blossom, Aligned Pair Exclusion and the AIC with ALS are left as
they were too.

**How it is proven.** At HoDoKu's positions, 16 of the 17 ALS-XZ misses
and 30 of the 31 ALS-XY-Wing misses are found now (13 and 24 of them with
HoDoKu's very removals). The two left are a doubly linked ALS-XZ, which
removes by another rule, and a wing sudokUI does not form. Over HoDoKu's
20,657 positions the two finders never removed a true candidate.

**What it measures.** The finders fire at 20,452 of HoDoKu's 20,519 steps
(99.7%, from 99.4%). Levels agree as before (96.3% with HoDoKu's
techniques only, 86.6% as the app rates); the scores come a little closer
(within 50 of HoDoKu's: 1,887, from 1,885; the mean difference -2, from
-6). Rating 600 puzzles takes 10 to 15% longer.

**What moved.** Bigger sets now come before techniques that run after
them, so some practice puzzles no longer need theirs: 7 Aligned Pair
Exclusion (2 left; one more generated in 40 minutes on two cores, so 3),
3 Fireworks (5 left) and 3 AIC with ALS (3 generated in their place). The
AIC with ALS, Death Blossom, Aligned Pair Exclusion and Digit Forcing
Chain examples moved or have new puzzles; the tests that pin the Death
Blossom's walk keep the old one (tests/fixtures/examplesBefore.json), as
its finder is the same. One test position was kept as it was.

## For the owner's next HoDoKu run (18 December 2026)

1. **A held-out set**, to check tonight's changes on puzzles they were
   never measured on. `tests/fixtures/hodoku-batch-2026-12-18.txt` holds
   1,460 puzzles from the app's generator, none of them in the first
   batch (scripts/build-hodoku-batch.ts --held-out), with its manifest
   beside it. Run it as the first batch was:

   ```
   hodoku.exe /bs C:\Users\<you>\Downloads\hodoku-batch-2026-12-18.txt /vp
   ```

   Then compare it, as the first batch was compared:

   ```
   npx vite-node scripts/compare-hodoku.ts tests/fixtures/hodoku-batch-2026-12-18.txt.out.txt --quiet
   ```

2. **Finned Franken fish from HoDoKu itself.** HoDoKu can search for
   puzzles whose path holds a given technique, `/s` with `/sc` and its
   short name (fff2 is the Finned Franken X-Wing, fff3 the Swordfish). It
   writes each puzzle as it finds it and runs until `q` and Enter are
   typed in its window:

   ```
   hodoku.exe /s /sc fff2 /o C:\Users\<you>\Downloads\fff2.txt
   hodoku.exe /s /sc fff3 /o C:\Users\<you>\Downloads\fff3.txt
   ```

   Running each file through `/bs … /vp` then gives HoDoKu's paths for
   them. No Finned Franken X-Wing turned up in either batch, so these are
   the first HoDoKu examples of it that sudokUI's finder can be held to.
3. **A held-out set of 10,000** (18 December 2026, after the merge).
   `tests/fixtures/hodoku-batch-2026-12-18-10k.txt` holds 10,000 puzzles
   from the app's generator, none of them in either earlier batch, in the
   same mix as the held-out set of 1,460 scaled up: by sudokUI level,
   near HoDoKu's level limits, and with sudokUI's own techniques
   (scripts/build-hodoku-batch.ts --size, built in four shards of 2,500
   and merged). By sudokUI's level as built: Easy 1,028, Medium 1,095,
   Hard 3,788, Unfair 2,218, Extreme 1,871. Run and compare it as the
   others:

   ```
   hodoku.exe /bs C:\Users\<you>\Downloads\hodoku-batch-2026-12-18-10k.txt /vp
   npx vite-node scripts/compare-hodoku.ts tests/fixtures/hodoku-batch-2026-12-18-10k.txt.out.txt --quiet
   ```

   HoDoKu's output with `/vp` was about 2 MB for every 1,000 puzzles of the
   first batch, so about 20 MB here; it compresses about six times.

**Follow-ups found on the way, not done tonight:**

- sudokUI's Copy step line for fish writes its houses apart (`c69 b1`) and
  its fins as one list (`fr2c2,r7c1`), where HoDoKu writes `c69b1` and
  `fr2c2 fr7c1`. It also lists removals one by one where HoDoKu groups
  them (`r23c7<>1`).
- Its Sue de Coq line is not HoDoKu's form
  (`r12c1 - {1369} (r5689c1 - {23568}, r3c23 - {129})`).

## The held-out 10,000 (18 December 2026)

The owner ran the held-out batch of 10,000 through HoDoKu
(`tests/fixtures/hodoku-batch-2026-12-18-10k.txt.out.txt.gz`, with its
manifest beside it), with the engine as merged that day. None of these
puzzles was in the batch the finders were measured and changed on.

**The finders hold.** sudokUI's finder fires at 82,362 of HoDoKu's 82,614
steps (99.7%), as on the first batch, and finds nothing at none of the
chains, rectangles or ALS-XY-Wings closed that day. What it misses: Multi
Colors 113, Naked Pair (filed as a Locked Pair) 86, Empty Rectangle 23,
ALS-XY-Chain 13, Uniqueness Test 3 11, ALS-XZ 6.

**The levels.** The puzzles' levels by HoDoKu: Easy 1,028, Medium 1,095,
Hard 3,220, Unfair 2,571, Extreme 2,086.

| | as the app rates | HoDoKu's techniques only |
|---|---|---|
| same level | 84.7% | 94.2% |
| one level apart | 14.3% | 5.8% |
| two or more apart | 1.0% | 0.0% |
| sudokUI rates it higher / lower | 4.2% / 11.2% | 3.5% / 2.3% |
| Easy and Medium, precision and recall | 100% | 100% |
| Hard: precision / recall | 83.4% / 98.1% | 99.7% / 99.7% |
| Unfair: precision / recall | 75.7% / 65.3% | 90.6% / 86.3% |
| Extreme: precision / recall | 80.5% / 72.2% | 84.4% / 89.3% |

Precision: of the puzzles sudokUI gives a level, the share HoDoKu gives
it too; recall: of the puzzles HoDoKu gives a level, the share sudokUI
gives it too. As the app rates, sudokUI mostly rates a puzzle lower, not
higher: its own techniques find easier ways, and most of what HoDoKu
calls Unfair but sudokUI calls Hard is that (537 puzzles).

**The scores and the order.**

| | as the app rates | HoDoKu's techniques only |
|---|---|---|
| exactly HoDoKu's score | 18.5% | 34.2% |
| within 50 / within 100 | 52.8% / 62.2% | 74.4% / 78.2% |
| median / mean difference, absolute | 44 / 175 | 10 / 114 |
| Spearman (the two rankings) | 0.956 | 0.981 |
| Kendall tau | 0.849 | 0.918 |
| two puzzles in the same order, where both rate them apart | 92.4% | 95.9% |
| within HoDoKu's Hard / Unfair / Extreme, Spearman | 0.913 / 0.602 / 0.676 | 0.993 / 0.766 / 0.773 |
| HoDoKu's hardest tenth in sudokUI's hardest tenth | 73.6% | 80.7% |

Over all levels the order agrees well; inside Unfair and Extreme it is
loose, where both engines' scores come from a few expensive steps and
which step each takes there decides the score. Scores are seldom exactly
HoDoKu's even where the levels agree, as the step taken differs: the
reason step 2 of the plan is a separate rater with HoDoKu's own choice of
step, whose gate is 95% of exact scores.

**Against the first batch.** On the puzzles the finders were changed on,
the agreement was 86.6% (app) and 96.3% (HoDoKu's techniques only),
Spearman 0.966 and 0.989. The held-out figures are about 2 points lower,
as the held-out set has no stored puzzles (the dailies and pools agree
more) and more hard ones; by kind of generated puzzle the two batches
agree within a point or two (generated Hard 88.6%, Unfair 80.8%,
Extreme 86.1% here, as the app rates). The changes of 17 and 18 December
were not fitted to the first batch.
