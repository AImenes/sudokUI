# Two engines, one app: sudokUI's engine and the HoDoKu rater

Written on 19 December 2026, for the owner and anyone after him, at the
owner's request: "a comprehensive doc that explains how the sudokUI engine
and the HoDoKu engine in this implementation co-operate and co-exist, what
they do and do not do, so that after this is live I can really understand
what we have just made and why it's smart." It describes the app as of
step 3 (docs/hodoku-rater.md), branch `claude/hodoku-step3`.

## In one paragraph

sudokUI carries two sudoku solvers. **The HoDoKu rater** is a faithful,
frozen copy of HoDoKu 2.2's solver: it gives every puzzle the level and the
score HoDoKu itself would print, and nothing else. **sudokUI's engine** is
the app's own, broader solver: it finds, explains and draws every hint, walks
the Steps, scans, teaches and generates. The number in the header is
HoDoKu's unless the player chooses otherwise, and anyone can check it in
HoDoKu; the help the player gets is sudokUI's, and by default it reasons with HoDoKu's
techniques first so that what it shows matches the number. When sudokUI's
own rating is good enough to take over the header, the default path moves to
sudokUI's full engine with it (the owner's rule).

Since 24 December 2026 there are two more programs that only rate, and
neither finds hints, makes puzzles or sets a level. **The sudokUI rating**
(`src/sudokuiRating`, [sudokui-rating.md](sudokui-rating.md)) is a preview a
player can choose in Settings or by tapping the number on the board.
It also supplies the score for personal ratings and *Challenge me*.
**The SE rating** (`src/explainer`, [se-rating.md](se-rating.md)) appears
for reference when comparing either score on the board, when viewing the
sudokUI card in Learn and in the public checker. Both come with the
app's offline copy, as every part does.

## The two engines

### The HoDoKu rater (`src/rater/`)

- **What it is.** A port of HoDoKu 2.2's solver, technique by technique, with
  its search order, its sorting, its caches and its quirks: singles in the
  order its queues hold them, subsets boxes before rows before columns,
  chains collected and the best taken (most eliminations, then the shortest,
  then the lowest cells). Every one of the 57 techniques HoDoKu rates with
  by default.
- **How we know it is right.** On the owner's 12,472 puzzles run through
  HoDoKu itself (two batches, December 2026) it gives the same level, the
  same score and the same solve path, step for step, for every puzzle:
  773,000 positions replayed with HoDoKu's own step. `tests/raterReplay.test.ts`
  holds it there.
- **What it does in the app.** The level and the score of every puzzle (the
  header, New game's levels, the pools, the dailies, the advent doors, Import,
  the rating page, the share pages); the crux the rating page reveals; the
  techniques named beside the rating in a share link and stored with the
  dailies.
- **What it does not do.** No hint, no drawing, no explanation: it produces
  a bare path (technique, placements, eliminations). It is never improved:
  it is meant to be HoDoKu, so a puzzle's level never moves because the
  engine got better. It uses none of sudokUI's finders, and a test makes sure
  no change to the engine can reach it.

### sudokUI's engine (`src/engine/`)

- **What it is.** The [catalogue](techniques-and-formats.md#technique-library)
  has 82 entries. With uniqueness enabled the full solve order includes
  74 finders and the Brute Force fallback. A finder returns the step,
  the cells and candidates to highlight, any chain links and the text
  for an explanation in five languages. The solver knows
  every technique HoDoKu rates with, and more: WXYZ-Wing, Chute Remote Pair,
  3D Medusa, AIC with ALSs, Death Blossom (which HoDoKu has but leaves off),
  Fireworks, Tridagon, Exocet, Pattern Overlay and others.
- **What it does.** It powers Hints, Steps, Scan and Practice. It also
  explains mistakes, attributes moves (`justify`) and filters generated
  puzzles (`fitForLevel`). Learn uses it for worked examples and to
  measure how often each technique appears in [the sample](frequency.md).
- **What it no longer does.** Since 19 December 2026 it does not give the
  main rating in the header. Its own score (`ratePuzzle`) is used in
  generation, practice and frequency measurements. The optional
  developer tools also show it for comparison.

## Where each is used

| What the player sees | Engine | Why |
| --- | --- | --- |
| Level and HoDoKu rating in the header, win screen, share pages | HoDoKu rater | One checkable standard, the same for everyone |
| The number in the header, the tab, the win line and Import for a player who has chosen sudokUI | The sudokUI rating | A preview. The level beside it stays HoDoKu's |
| SE in the comparison, Learn and the public checker | The SE rating | For players who know that scale |
| New game's levels and HoDoKu dial | HoDoKu rater for the level and score, sudokUI's engine for the filters | Search by level and score |
| The sudokUI dial in New, personal ratings and Challenge me | The sudokUI rating | Search by estimated effort across levels and track personal progress |
| Daily puzzles and advent doors | HoDoKu rater for the figure | As above; 2026's doors were built by the engine and show HoDoKu's figures |
| Import's figure, the rating page | HoDoKu rater, figure and crux | The crux is the step the figure is about |
| Techniques named in a share link | HoDoKu rater's path | Named beside the rating, so from its path |
| Hints | sudokUI's engine, HoDoKu's techniques first (the setting) | Explained and drawn; the same kind of step the rating counts |
| Steps | sudokUI's engine, by the same setting | As hints |
| "sudokUI also sees …" beside a hint | sudokUI's engine, its own techniques | Shows what sudokUI adds, without claiming it is easier |
| Practice | sudokUI's engine, full order | A 3D Medusa drill must reach a 3D Medusa |
| Scan | sudokUI's enabled finders, subject to the uniqueness setting | One example per matching technique in the current position |
| Check's proofs, the credit of a move | sudokUI's engine, all techniques | A player's valid 3D Medusa counts as one |
| Learn's examples and frequencies | sudokUI's engine | Its catalogue |
| Engine labels in Learn and Practice | both | Says which engines have each technique |

## Where they meet: `src/engine/published.ts`

The app reads the rater through this one module (a test fails if any other
module imports it). It holds:

- `hodokuFigure(puzzle)`: HoDoKu's level and score.
- `publishedRating(puzzle)`: sudokUI's path with HoDoKu's level and score on
  it; what the generator, the pools and New game go by.
- `hodokuCrux(puzzle)` and `hodokuTechs(puzzle)`: the crux and the
  techniques of HoDoKu's own path.
- `HODOKU_TECHS`: which of sudokUI's techniques are HoDoKu's, as hints take
  them first; `HODOKU_KIND`: the sudokUI techniques HoDoKu files under one
  of its own (AIC and X-Cycles as Nice Loops, the four forcing chains as its
  Forcing Chain); `enginesOf(tech)` for the labels; `hodokuPrice(tech)`.

## The setting: "Hints and Steps use"

In Settings, under **Hints and Steps**, beside "Use uniqueness in hints":

- **HoDoKu's techniques first** (the default). The order the engine looks
  in puts HoDoKu's techniques first, each in the solver's order, and
  sudokUI's own after them, so they fire only where HoDoKu's find nothing
  (`src/engine/hintOrders.ts`). The path and hardest step can still
  differ from those used for the published rating.
- **All of sudokUI's techniques.** The solver tries enabled techniques
  in catalogue index order. An earlier technique can cost more points
  than a later one.

It works with the uniqueness setting (either combination), changes hints and
Steps only, never the rating, and a practice game takes the full engine
whatever it says. A hint report says which setting a hint was found under and
where it came from: the hint button, a practice game's hint, the step a hint
offered, Scan, or Check's proof.

**The offer.** With HoDoKu's techniques first, where the full engine would
take one of its own techniques at this position, the hint says so once it is
shown in full: "sudokUI also sees a step with WXYZ-Wing here", and Show it
puts that step in the hint's place. It never calls it easier: the price of
sudokUI's own techniques is sudokUI's choice, not evidence. (Both orders run
the same finders in the same relative order, so they part only where one of
sudokUI's own fires first; the offer asks only those, so it costs little.)

## How close they are, and where they still differ

Measured on 19 December 2026 (`scripts/hint-crux-agreement.ts`, the
held-out batch of 10,000 by HoDoKu's level, puzzles fit for it; the 451
dailies). The crux is the technique of the path's priciest step:

| | Before: the full engine | HoDoKu's techniques first |
| --- | --- | --- |
| Hard (1,088 puzzles) | 77.8% | 99.5% |
| Unfair (1,103) | 43.2% | 99.1% |
| Extreme (1,086) | 63.7% | 96.9% |
| Dailies (451) | 88.7% | 100% |
| Hints from mid-game positions | 78% to 94% | 98.8% to 99.9% |

The fallback to sudokUI's own techniques never fired in those 5,931 solves:
HoDoKu's techniques, Forcing Chain and Forcing Net included, always find a
step. Under the default, sudokUI's own techniques reach the player through
the offer, practice, Scan, the proofs and the credit.

What still differs, and why it is fine:

- **Which instance of a technique.** Both try techniques easiest first, in
  HoDoKu's order. Within a technique, HoDoKu collects every instance and
  takes the best (for chains: most eliminations, then the shortest);
  sudokUI's finders take the first they meet. So a hint can show a
  different X-Wing or chain than HoDoKu would, and a step's price along the
  way can differ. That is the remaining 0.5 to 3%, and why the words in the
  app say that the steps shown do not always add up to the rating.
- **Prices of sudokUI's own techniques** are sudokUI's choice, and HoDoKu's
  rating does not count them. Learn says so on each of them, and the labels
  show which engines have which technique. A Cell or Unit Forcing Chain
  costs 550 in sudokUI and counts as HoDoKu's Forcing Chain, 500.
- **A turned or relabelled puzzle** can get another HoDoKu score: HoDoKu
  looks for each technique cell by cell. Forty versions of the Washington
  Post puzzle rated from 1946 to 3386. That is HoDoKu's own behaviour, and a
  reason sudokUI's own rating must be the same for every version of a puzzle.

## How drift is kept out

- `tests/raterReplay.test.ts`: the rater against HoDoKu's own paths, and
  that it reads nothing of sudokUI's engine.
- `tests/hintCrux.test.ts`: on a fixed sample, the default path's crux and
  mid-game hints stay HoDoKu's kind, at floors under the figures above. A
  change to a shared finder that picks another instance more often, or a new
  technique placed wrongly in the order, fails here.
- `tests/hintTechniques.test.ts`: the orders, the offer, practice, Steps and
  their jumps, and the credit of a move (a 3D Medusa and a WXYZ-Wing).

So improving sudokUI's engine widens the gap only where that is the point:
in "All of sudokUI's techniques", practice, Scan and Learn. The default path
stays pinned to HoDoKu's kind, and the number never moves.

## Why it is built this way

1. **A standard anyone can check.** Serious solvers know HoDoKu. A rating
   that is exactly HoDoKu's can be checked in HoDoKu, puzzle by puzzle; one
   that is "HoDoKu-like" invites doubt.
2. **Levels that hold still.** The rater is frozen, so a Hard stays a Hard
   as the engine improves and the user base grows.
3. **Freedom for the engine.** sudokUI's engine can grow (new techniques,
   better hints, new ideas) without moving a single rating.
4. **One system per screen.** Unless the player chooses otherwise, the
   number in the header and the default steps come from the same system, so the crux, the Steps and the rating
   tell one story.
5. **A road to something better.** HoDoKu's score is not a complete view of
   difficulty: it ignores how many useful moves a position offers and where
   people get stuck. sudokUI's own rating, tuned on real solve times and
   worked out without HoDoKu's score, becomes the default only when the
   seven conditions in [sudokui-rating-next.md](sudokui-rating-next.md),
   section 4, are met. HoDoKu's figure then stays one tap away, and the
   default path moves to sudokUI's full engine with the header.

## Files

| File | What it is |
| --- | --- |
| `src/rater/` | The HoDoKu rater (frozen) |
| `src/engine/published.ts` | The one door from the app to the rater |
| `src/engine/hintOrders.ts` | The hint and Steps orders by the setting |
| `src/engine/humanSolver.ts`, `src/engine/techniques/` | sudokUI's engine |
| `src/engine/ratings.ts` | The catalogue: levels, scores, order |
| `src/ui/EngineChips.tsx` | The engine labels |
| `scripts/hint-crux-agreement.ts`, `scripts/cruxAgreement.ts` | The measurement above |
| `docs/hodoku-rater.md` | How the rater was built, step 3, the owner's decisions |
