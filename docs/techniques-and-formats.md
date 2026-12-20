# Solving techniques and puzzle formats

[Back to sudokUI](../README.md) · [Engine overview](engines.md) · [Adding a technique](#adding-a-technique) · [Text formats](#text-formats)

## Technique library

The [catalogue](../src/engine/ratings.ts) lists 82 entries. Of the 79
marked implemented, four are disabled by default (≈ below). The 75
enabled entries include Brute Force, a fallback for a complete solve.
With uniqueness enabled, [Scan](../src/engine/humanSolver.ts) can run
74 finders and show one example per matching technique. Practice offers
62 dedicated drills. The [guide](https://sudokui.app/learn/) explains
the availability of each technique.

| Family | Techniques |
| --- | --- |
| Singles | Full House · Naked Single · Hidden Single |
| Intersections | Locked Pair · Locked Triple · Pointing · Claiming |
| Subsets | Naked/Hidden Pair · Triple · Quadruple |
| Basic fish | X-Wing · Swordfish · Jellyfish · ≈ Squirmbag · ≈ Whale · ≈ Leviathan |
| Finned fish | Finned/Sashimi X-Wing · Swordfish · Jellyfish |
| Complex fish | Franken X-Wing · Franken Swordfish (set-cover fish theorem) · Finned Franken X-Wing · Finned Franken Swordfish (exo and endo fins, as HoDoKu finds them) |
| Single-digit patterns | Skyscraper · 2-String Kite · Turbot Fish · Empty Rectangle |
| Wings | XY-Wing · XYZ-Wing · W-Wing · WXYZ-Wing |
| Uniqueness | Unique Rectangle Types 1–6 · Hidden Rectangle · Avoidable Rectangles 1/2 · Extended Rectangles · BUG+1 |
| Colouring | Simple Colours · Multi Colours · 3D Medusa |
| Chains & loops | Remote Pairs · Chute Remote Pairs · X-Chain · X-Cycles · XY-Chain · AICs · Nice Loops — each with grouped and ALS-augmented variants |
| ALS | ALS-XZ · ALS-XY-Wing · ALS-XY-Chain · Sue de Coq · Death Blossom |
| Miscellaneous | Aligned Pair Exclusion · Fireworks · Tridagon (per-position impossibility proof) |
| Last resorts | Exocet (per-position template proof) · ≈ Double Exocet · Pattern Overlay · Nishio / Digit / Cell / Unit forcing · Forcing Net with intersections |

The guide also documents Twinned XY-Chains, SK Loops and the generic
Forcing Chain. There are no separate finders for these entries. See
[the two engines](engines.md) for how sudokUI groups techniques and
where that differs from HoDoKu.

## Checking a technique

The [soundness harness](../tests/soundness.test.ts) checks each proposed
placement against a puzzle’s solution and rejects any elimination that
would remove a solution digit. [Dedicated searches](../tests/hunt-heavy.test.ts)
exercise the expensive finders. Rare patterns have synthetic test positions.

The engine also checks some deductions on the position itself. Exocet
checks its base and target relation by enumerating digit templates.
Tridagon checks the possible assignments of the three digits to the
twelve pattern cells.

## Adding a technique

1. Write a finder in `src/engine/techniques/` returning a `Step`
   (placements, eliminations, highlight data, human-readable description).
2. Register it in `humanSolver.ts` and flip `implemented: true` in
   `ratings.ts`.
3. Run `npm test`. The soundness harness checks the new
   finder wherever it fires. Add a synthetic-position test if the pattern is
   rare in random puzzles.
4. Add its entry to `src/content/techniqueDocs.ts` (the type
   system insists on one per technique) and its address to the slug
   snapshot in `tests/content.test.ts`. If it is another technique in
   disguise (a Hidden Single is a 1-fish), say so in `src/content/kin.ts`. Run
   `npx vite-node scripts/hunt-examples.ts` to find it a worked example.

## Text formats

Positions and steps travel between players as text, so sudokUI reads and
writes the formats the community, and HoDoKu, use
(`src/content/textGrid.ts`, `src/content/eureka.ts`,
`src/content/importLinks.ts`).

**Import reads**

- The 81-character puzzle string, dots or zeros for empty cells,
  with or without box lines.
- A link from SudokuPad (`sudokupad.app/scl…`, `/fpuzzles…` or `/scf…`). A
  short id such as `sudokupad.app/6dP4FN27HB` needs SudokuPad's own lookup
  and is refused. The other formats are f-puzzles (`f-puzzles.com/?load=…`), Sudoku Exchange
  (`sudokuexchange.com/play/?s=…`, long or shortened) or sudoku.coach
  (`sudoku.coach/en/play/…`), and the app's own `/p/` links, pasted on
  their own or inside a sentence. A variant puzzle (cages, thermometers,
  extra rules) is refused with a description of its extra rules.
- The pencil-mark grid: nine rows of nine cells, a placed digit or the
  cell's candidates in each, with or without box lines, drawn with
  `.`, `:`, `'` and `-` (HoDoKu and most forum posts) or `+` and `-`
  (SudokuWiki). The candidates become centre marks under the exhaustive
  contract, so hints continue from them. A cell written as one digit is
  read as placed, as the forums read it.
- HoDoKu's library string, `:0000:x:<81 cells>:<deleted candidates>:…`,
  placed digits marked `+` and deleted candidates as `dRC` codes
  (`418` = the 4 of r1c8).
- The 81-character line followed by one candidate token per cell, or by
  the `dRC` codes of the candidates removed.

**Share → Position as text writes** the pencil-mark grid as HoDoKu does. It includes Auto candidates, your remaining candidates when you have confirmed them, or all candidates otherwise.

```
.-------------.-------------.-------------.
| 2   13  8   | 7   9   5   | 6   13  4   |
| 6   137 147 | 8   2   34  | 17  9   5   |
| 9   5   47  | 6   1   34  | 2   37  8   |
:-------------+-------------+-------------:
| 7   9   5   | 4   3   2   | 8   6   1   |
| 1   2   3   | 9   6   8   | 5   4   7   |
| 4   8   6   | 1   5   7   | 3   2   9   |
:-------------+-------------+-------------:
| 8   4   2   | 3   7   1   | 9   5   6   |
| 3   6   17  | 5   8   9   | 4   17  2   |
| 5   17  9   | 2   4   6   | 17  8   3   |
'-------------'-------------'-------------'
```

**Hint → Copy step writes** the technique's name and one line of notation.
Chains use Eureka notation. A strong link is `=` and a weak link is `-`.
A group looks like `(2)r3c23`, an ALS like `(8=9){r78c8}`. Continuous loops end in `- loop`.

```
XY-Chain: (4=3)r1c6 - (3=1)r5c6 - (1=6)r5c7 - (6=4)r2c7 => r1c9<>4
```

Every other technique is written the way HoDoKu writes it, the pattern
then `=>` what it does, placements as `r1c1=5` and removals as `r1c1<>5`.

```
X-Wing: 7 r38 c38 => r2c3<>7
Naked Pair: 2,5 in r9c27 => r9c6<>5
ALS-XZ: A=r8c2,r9c1 {159}, B=r7c8,r8c9 {159}, X=1, Z=5 => r7c1<>5
```
