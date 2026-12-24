# The sudokUI rating: the exact definition

**Version 1.0, frozen 24 December 2026.** Astra and I have agreed on it. The numbers never change under this version. A change to the recipe gets a new version number. The overview is [sudokui-rating.md](sudokui-rating.md).

**Programs.** [src/sudokuiRating](../src/sudokuiRating/README.md) in TypeScript, which is what the app runs, and one in plain Python beside it. `tests/fixtures/sudokui-rating-1.0.json` holds every figure for 107 puzzles, one of them beyond the rating, for anyone who writes a third.

This is enough to rebuild the rating in any language. Everything is whole-number arithmetic until the last line, so any language gives the same answer if its whole numbers are exact up to 2^53. `floor` rounds down.

**Three versions have existed.** The model that took the exam ([the evidence](sudokui-rating-evidence.md), section 3) had 100 random solvers and a factor of 8 for a trial within a trial. The first proposal, which is still in this repository's history, had 100 random solvers and a factor of 32. Version 1.0 has 101 solvers with fixed luck and a factor of 32. No puzzle that people have been timed on uses that factor. The new luck changed 3,529 of the 6,609 ratings behind the evidence, mostly by 10 points and never by more than 40. The order against people's times stayed the same (section 10). Only version 1.0 is the sudokUI rating.

**What this is not.** It is a recipe for a number, not a way to solve a puzzle. It strikes everything a group of methods finds in one go, which no person does. The names of its steps must not be shown to players as advice.

## 1. Input and answer

**Input.** 81 cells in reading order, with a dot or 0 for an open cell. The checks run in this order, and the first that fails gives the answer:

| Check | Status |
|---|---|
| Exactly 81 signs, all of them the ordinary signs 0 to 9 or a dot, and no digit twice among the givens of a row, column or box | otherwise `invalid` |
| At least one cell is open | otherwise `solved` |
| At least one solution | otherwise `no-solution` |
| At most one solution | otherwise `several-solutions` |
| The recipe below reaches the end | otherwise `beyond` |
| | `rated` |

Only `rated` has a number. A program that stops early because of time or because the user moved on must say so (`timeout`, `cancelled`), and must never turn that into one of the six answers above.

The text is taken as it stands. Nothing is trimmed or replaced, except that a program reading lines from a file takes off the line end first.

A full grid with an error in it is `invalid`, because some digit stands twice.

**Answer.** `version` (here `1.0`), `status`, and for `rated` also: `rating`, `estimate` (section 8), `work`, the three parts in milliseconds, the number of rounds and the highest rung (`none` if there was no round). Any other status comes alone, also `beyond`.

## 2. One fixed form

A turned or relabelled puzzle must get the same rating, and an extra given must not change how the cells are numbered. So everything happens on one agreed version of the puzzle, and its **solution** decides which.

- Solve the puzzle.
- Consider every version of the solution you can reach by swapping rows with columns, reordering the three bands of rows, reordering the rows inside a band, and doing the same with columns. That is 3,359,232 versions.
- In each version, rename the digits so that the first row reads 123456789. Write it as 81 characters in reading order.
- Use the version whose text is smallest. Move and rename the givens in the same way.
- If several versions give that same text, use the one among them whose givens have the smallest text, with 0 for an open cell.
- The cells of this version are numbered 1 to 81 in reading order. If the givens tie as well, it is the same grid, so nothing can differ.

(Build the text row by row and drop a version as soon as it is larger than the best so far.)

## 3. Pencil marks

An open cell's marks are the digits not yet placed in its row, column or box, minus every mark struck out so far. Placing a digit removes it from the marks of its row, column and box. Struck marks stay struck. "House" means a row, column or box.

## 4. Digits in view

A mark d of an open cell x is in view if at least one of these is true:

| Reason | Speed |
|---|---|
| x is the only cell in its box with mark d | 3 |
| x is the last open cell of a row, column or box | 3 |
| x is the only cell in its row, or in its column, with mark d | 1 |
| d is the only mark left in x | 1 |

If several are true, the highest speed counts. The puzzle has one solution, so a cell never has two digits in view.

## 5. Part 1: placing digits

There are 101 solvers, numbered 0 to 100. Their luck is a table of 101 whole numbers. For k from 0 to 100:

L(k) = floor(3000000 / (k + 1)) + floor(3000000 / (k + 2)) + ... + floor(3000000 / 101)

So L(100) = 29702, L(99) = 59702, L(50) = 2094198, L(1) = 12591800 and L(0) = 15591800. The sum of all 101 is 302997922. One look is 3,000,000 microseconds, or 3 seconds, and the average of the table is one look, apart from the rounding down.

**Solver i needs L((i + c)^3 mod 101) for the digit of cell c.** Here c is the cell's number, 1 to 81, in the fixed form. The cube is taken first, then the remainder. Over the 101 solvers, each cell meets every number of the table exactly once.

Whenever at least one digit is in view, all solvers take a turn. Each starts from the same position, with none of its needs used up, and repeats this until no digit is in view:

1. E = open cells.
2. For each digit in view, divide what is left of its need by the speed it has now, and round up. T is the smallest of these.
3. Add T x E to the digit total. This is in microseconds.
4. Take T x speed off the need of every digit in view. Other cells keep theirs.
5. Place every digit whose need is now 0 or less, all at once.

All solvers end each stretch in the same position, and the puzzle continues from there. The order of the solvers doesn't matter.

At the very end, **digits = floor(total over all solvers and stretches / 101000)**, in milliseconds.

## 6. Part 2: working the grid

When cells are open and no digit is in view, that is one **round**. C is the number of pencil marks in the grid as the round begins. Go down this list to the first rung where at least one find removes at least one mark. The round costs **floor(1000 x C x C x f / 80)** milliseconds.

| Rung | Finds | f |
|---|---|---|
| 0 | Locked candidates, naked pairs, hidden pairs | 1 |
| 1 | Naked triples, hidden triples, chains of up to 3 strong links | 1 |
| 2 | Chains of any length | 2 |
| 3 | Trials | 4 |
| 4 | Trials within a trial | 32 |

All kinds of finds on a rung are looked for, also when one of them has already found something. Every find looks at the grid as it was when the round began. Collect everything all finds on that rung remove, then strike it all at once. That ends the round. If a digit is now in view, go back to part 1. If not, a new round starts at rung 0 with a new C.

If no rung finds anything, stop. The status is `beyond` and there is no number.

- **Locked candidates.** All places of digit d in one house (two or more) also lie in a second house. d goes from the other cells of the second house.
- **Naked pair or triple.** 2 (or 3) open cells of a house have exactly 2 (or 3) different marks between them. Those digits go from the house's other cells.
- **Hidden pair or triple.** 2 (or 3) unplaced digits of a house have exactly 2 (or 3) possible cells between them. All other marks go from those cells. In a triple, no single cell needs to hold all three digits, and no digit needs to fit all three cells.
- **Chain.** A *strong link* joins two marks of which at least one must be true: the only two places of a digit in a house, or the only two marks of a cell. Two marks *conflict* if they can't both be true: two marks in the same cell, or the same digit in two cells that share a house.
  - Assume a mark a is false. Whatever is strongly linked to a false mark is true. Whatever conflicts with a true mark is false. Keep following this outwards. The same mark can be shown true by one path and false by another. Keep two separate notes for each mark, shown true and shown false. One never blocks the other. Conflicts add no distance, only strong links do. A mark b's distance is the smallest number of strong links it takes to show that b is true.
  - Then at least one of a and b is true, so every other mark that conflicts with both goes. If b is a itself, a is true, and every mark that conflicts with a goes. Another mark shown both true and false is not a find by itself.
  - Rung 1 uses distances up to 3, also when b is a. Rung 2 uses all.
- **Trial.** Suppose one mark is true and place it. Keep placing every digit that is the only mark in its cell or the only place in its house. If a cell is left with no marks, or a digit with no place in a house, or a digit twice in a house, the mark was wrong and goes. Every mark in the grid is tried from the same position. A trial that fills the whole grid is not a find: only marks shown to be wrong go.
- **Trial within a trial.** As a trial, but when it comes to a stop, run a plain trial on every mark still left inside it. Remove each mark that a plain trial refutes, and keep placing as before. Repeat until a full pass removes nothing. The outer mark is wrong as soon as one of the three contradictions appears in its own position, also after marks have been removed there. The inner trials never go deeper. The order in which marks are tried, placed or removed makes no difference.

Forum readers will know rungs 3 and 4 as trial and error with singles, depth 1 and depth 2. Here they stand in for every pattern this short list doesn't know, and are not advice to guess.

## 7. Part 3: the first wall

At the first round on rung 1 or higher, add **floor(7500 x C)** milliseconds, once per puzzle, with C as that round began.

## 8. The rating

- total = digits + rounds + wall, in milliseconds.
- work = floor((total + 500) / 1000), in seconds.
- **rating = 500 x log2(1 + work / 100), rounded to the nearest 10.** Ordinary double precision is enough, and an exact half can't occur.
- **estimate** is true if the highest rung used is 3 or 4, or if the rounded rating is 2,700 or more. Few people have been timed on such puzzles.
- For programs that want a word, the level comes from the rounded rating: Easy under 1,200, Medium under 1,600, Hard under 2,000, Unfair under 2,400, Extreme from 2,400. sudokUI itself keeps HoDoKu's levels.
- Show 3,000 or more as "3,000+". The exact number may be shown beside it when it is marked as an estimate.

## 9. Where the numbers come from

| Number | Value | Status |
|---|---|---|
| Speed of a digit not seen in its box, against one that is | 1/3 | fitted 0.38 [0.32, 0.44], set to 1/3 |
| Divisor for a round | 80 | fitted 87 [71, 107], set to 80 |
| Wall, seconds per pencil mark | 7.5 | fitted 6.9 [5.8, 8.3], set to 7.5 |
| Open cells to the power 1, pencil marks to the power 2 | | set by hand; free fits give 1.16 [1.00, 1.32] and 2.17 [1.85, 2.71] |
| Factors 1, 1, 2, 4, 32 | | **judgement**. The 282 UK puzzles with longer chains would rather have about 1 than 2 [0.35, 1.55], but in time that is only about 1%. The 7 UK puzzles that need a trial would rather have about 9 than 4 [3.7, 16], so 4 is still possible. No timed puzzle needs a trial within a trial |
| Chains of up to 3 links count as short | 3 | convention; the score barely moves if it is changed |
| 101 solvers, fixed luck | | convention. 101 is a prime number, and 100 can't be divided by 3. That is why the cubes give every remainder once, and every cell meets every number of the table once. The typical error is 3 points, as with 400 random solvers |
| 500 and 100 in the last line | | chosen so that most puzzles land between 800 and 2,800 |

The row on the factors uses all 5,076 UK puzzles, the exam puzzles among them, as a second look. The other fits and intervals use 5,021 puzzles together: the 3,488 UK puzzles that were not set aside for the exam, and the 1,533 Chinese ones. Fitted on one site alone, the numbers move further ([the evidence](sudokui-rating-evidence.md), section 2). I chose neat values inside the intervals. With the older random luck, the score in section 6 of the evidence was the same with the exact fitted numbers (0.776, cross-validated) as with these (0.778).

## 10. The promise, and why it holds

**Take a puzzle that needs only digits, and add correct givens, but not all of them. The rating cannot rise, as long as the fixed form of section 2 still lays the old givens inside the new ones.** If the solution has only one way to reach its smallest text, that is certain. Nearly all solutions have only one. What can happen otherwise is described below. (With every digit given the puzzle is `solved` and has no rating.)

Follow one solver on both puzzles, side by side. They have the same solution, so each cell has the same number and needs the same looks. At the start, every cell that is filled in the first puzzle is also filled in the second. As long as that holds, a digit in view in the first puzzle is either already placed in the second or in view there too, at least as fast. An extra correct digit only takes wrong marks away. For the same reason a digit in view stays in view until it is placed, and its speed never falls. So nothing is found later in the second puzzle than in the first. The second puzzle never has more open cells at any moment, and open cells are what the solver pays for. Averages and rounding keep the order.

(T is only a shortcut. Nothing in view changes between two steps, so the result is the same as counting one unit at a time, and rounding T up changes nothing.)

The idea of the proof is Astra's, for the average over endlessly many random solvers. Tying the luck to the cells makes it hold for every single solver. An agent with a program of its own then tried to break it, with 60,890 pairs of puzzles, and could not.

**The exception.** If the solution itself looks the same after a turn or a swap of lines, the two puzzles may get different cell numbers. Then 0.16% of 9,256 extra givens showed a higher rating, by 20 points at most. Astra looked for a case on purpose and found one that goes from 1,150 to 1,170. A solution like that was behind 1 of 18,249 ordinary puzzles, but for every puzzle from a simple generator that only shuffles a pattern grid such as 123456789, 456789123, 789123456. Trying all tied versions would remove the exception, and take up to four seconds on such a grid. I didn't think it was worth that. Astra has tried a rule that shares the luck evenly between the tied versions. It is an idea for a later version, not a part of this one.

**Puzzles that need more than placing digits are not covered.** There, 0.8% of 8,565 extra givens showed a higher rating. Half of the rises are 40 points or less, and one in four is 100 or more. The largest we found is 390, in a puzzle that needs a trial. Among puzzles that need a trial, 6% of the extra givens showed a higher rating. The usual reason: the extra given shows one lone digit that is slow to find, and the solver looks for it before the round that would have opened the grid.

**Three things hold for every puzzle.** An extra given never needs a higher rung, never makes the wall larger, and never turns a rating into `beyond`. Every find still works, or is already done, when some marks are gone. In 24,373 pairs there was no exception.

### Why not random solvers

Version 1 of this proposal drew 100 solvers with a random generator. The error is the typical distance in points from the average of 20,000 random solvers, on 1,501 puzzles. "Shown higher" is the share of 7,662 extra givens after which a digits-only puzzle shows a higher rating.

| Rule | Error, all | Error, digits only | Extra given shown higher | Largest rise | Time on a server |
|---|---|---|---|---|---|
| 100 random solvers | 6.0 | 9.3 | 2.45% | 40 | 9 ms |
| 400 random solvers | 3.0 | 4.9 | 0.91% | 20 | 14 ms |
| **101 solvers with fixed luck** | **3.2** | **4.8** | **0** | **none** | **7 ms** |
| 251 solvers with fixed luck | 2.3 | 3.6 | 0 | none | 12 ms |
| 100 solvers, the same without the cube: L(i x c mod 101) | 4.5 | 6.8 | 0, by the proof | none, by the proof | |

The average result of both rules is almost the same by design (0.4 points apart on 1,501 puzzles), so nothing had to be fitted again. On those 5,021 puzzles (section 9) the order against people's times is the same: 0.777 with the new rule and 0.778 with the old, a difference of -0.0003 [-0.0012, +0.0007].

## 11. Checks made so far

- **Two clean-room rebuilds.** Two agents wrote the engine from sections 1 to 8 and 12 of this text alone, one in C++ and one in plain Python. Both got every known answer on the first working run. Then they rated 293 puzzles they had no answers for. All 283 ratings match the reference program to the millisecond, in every part. (That lab program isn't published. The app's engine and the Python one are, in src/sudokuiRating.) The other ten got the right status from both. Their questions are answered in the text above.
- **Turned and relabelled copies** get the same number: 406 puzzles in four versions each, and 664 copies of 166 other puzzles, monsters among them. No difference in any part.
- **Speed.** 7 milliseconds for a typical puzzle in Node on our server. The slowest of 12,472 generated puzzles takes about 26, and famous monsters 60 to 350. A puzzle beyond the rating is slower, since everything is tried: Loki takes about four times as long as the slowest rated ones. Counting what still hides each digit, instead of searching the grid again, is Astra's idea.
- **Not checked:** phones, Safari, memory use, and any rebuild by a person.

## 12. Test puzzles

Milliseconds for each part, then rounds, highest rung, work and rating. The app's generator made the first nine. AI Escargot, Golden Nugget and Loki are famous and written down from memory. The two symmetric ones were made by the clean-room agents.

| Puzzle | Digits | Rounds | Wall | Number of rounds | Highest rung | Work | Rating |
|---|---|---|---|---|---|---|---|
| `.9..2.8...1....2..5..781.....86...2..2.574.3..3...26.....937..1..9....7...1.5..9.` | 331212 | 0 | 0 | 0 | none | 331 | 1,050 |
| `.31.......6.8...79....1..2.2..361..8..4.2.6..3..548..2.2..7....49...3.6.......28.` | 433931 | 171112 | 0 | 1 | 0 | 605 | 1,410 |
| `..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..` | 404216 | 110612 | 487500 | 2 | 1 | 1002 | 1,730 |
| `2.685...7.574.......4..73....2....1..8..1..3..3....5....85..1.......467.4...319.8` | 306340 | 99250 | 465000 | 2 | 1 | 871 | 1,640 |
| `9..1.......3..71...6.....3..2...96.5..8.2.4..7.46...1..4.....2...97..5.......5..9` | 866633 | 516612 | 1012500 | 2 | 1 | 2396 | 2,320 |
| `.....5.139...8...4...2..7..65.3.7...83.....97...6.8.35..4..9...1...4...876.8.....` | 756438 | 587362 | 922500 | 4 | 1 | 2266 | 2,280 |
| `.32..7...4..5..8....5.14.....7.4..1...3...5...8..6.9.....45.6....9..2..8...1..32.` | 1188437 | 2697898 | 1170000 | 11 | 1 | 5056 | 2,840 |
| `978...6.....2....8..6.7..3.1....8....59...84....5....9.8..1.2..4....2.....2...364` | 564087 | 639750 | 705000 | 3 | 2 | 1909 | 2,160 |
| `57..........4.3...2.3.951.86....13...9.....2...58....71.234.7.9...5.9..........13` | 488647 | 1727524 | 997500 | 5 | 3 | 3214 | 2,530 |
| AI Escargot, `1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..` | 115866 | 20310400 | 1620000 | 2 | 4 | 22046 | 3,900 |
| Golden Nugget, `.......39.....1..5..3.5.8....8.9...6.7...2...1..4.......9.8..5..2....6..4..7.....` | 135807 | 23425600 | 1815000 | 1 | 4 | 25376 | 4,000 |
| Symmetric solution, tests the tie rule in section 2: `1...56.....6..9...78.1.............7.6..9.2.....2.436..3..4.978...97......8...6.2` | 652357 | 185000 | 660000 | 2 | 1 | 1497 | 2,000 |
| Another one: `023006700000080100700003050204067000060000004891230507000608002008000045912000008` | 193738 | 0 | 0 | 0 | none | 194 | 780 |
| Probably Loki (mith, 2022), `57....9..........8.1.........168..4......28.9..2.9416.....2.....6.9.82.4...41.6..` | | | | | | | beyond this rating |

**The other four statuses.** All four are made from the third puzzle above.

| Grid | Status |
|---|---|
| `3.6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..` | `invalid` |
| `296781453351496278874235961432817695569342817718659342123564789947128536685973124` | `solved` |
| `4.6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..` | `no-solution` |
| `........3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..` | `several-solutions` |

**Two pairs for testing the promise.** The second puzzle of each pair has one given more.

| Puzzle | Digits | Rating |
|---|---|---|
| `....5..8...47....1.38.465.....23....28..7..14....14.....739.25.9....53...5..2....` | 345676 | 1,080 |
| `....5.48...47....1.38.465.....23....28..7..14....14.....739.25.9....53...5..2....` | 344570 | 1,080 |
| `..6....8.8...5....4...286.7.2..15...96.....73...39..1.6.283...4....6...9.9....7..` | 519204 | 1,310 |
| `2.6....8.8...5....4...286.7.2..15...96.....73...39..1.6.283...4....6...9.9....7..` | 516553 | 1,310 |

**The first steps of the worked puzzle (the third in the first table).** Fixed form of the solution: `123456789456789132789132564215973648837645291964821375371594826598267413642318957`. Fixed form of the puzzle: `100450700006000030080032004015900600007000001060800300070004800500000010040008950`. r6c3 means row 6, column 3 of the fixed form.

| Solver 0 | Open cells | Digits in view | Sum of speeds | T | Microseconds added | Places |
|---|---|---|---|---|---|---|
| | 53 | 9 | 21 | 90005 | 4770265 | r6c3 = 4 |
| | 52 | 8 | 20 | 13713 | 713076 | r2c1 = 4 |
| | 51 | 8 | 20 | 92848 | 4735248 | r3c1 = 7 |
| | 50 | 7 | 17 | 22885 | 1144250 | r7c4 = 5 |

After the first stretch (53 to 27 open cells) all 101 solvers have used 35845026249 microseconds. The rounds then begin with 68 and 65 marks. At the end the total is 40825850699, so digits = 404216.

Cell r6c3 has number 48. 48^3 leaves 98 when divided by 101, L(98) = 90005, and its speed is 1, so the first T is 90005.

**Famous puzzles** (grids and names from memory; estimates, all of them "3,000+")

| Puzzle | SE | Rating |
|---|---|---|
| Inkala 2010, `..53.....8......2..7..1.5..4....53...1..7...6..32...8..6.5....9..4....3......97..` | 10.6 | 3,860 |
| AI Escargot, above | 10.5 | 3,900 |
| Kolk, `12.3....435....1....4........54..2..6...7.........8.9...31..5.......9.7.....6...8` | 10.9 | 3,940 |
| Easter Monster, `1.......2.9.4...5...6...7...5.9.3.......7.......85..4.7.....6...3...9.8...2.....1` | 11.6 | 3,980 |
| Golden Nugget, above | 11.9 | 4,000 |
| Fata Morgana, `........3..1..56...9..4..7......9.5.7.......8.5.4.2....8..2..9...35..1..6........` | 10.8 | 4,020 |
| Platinum Blonde, `.......12........3..23..4....18....5.6..7.8.......9.....85.....9...4.5..47...6...` | 10.6 | 4,050 |
| Inkala 2012, `8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..` | 10.7 | 4,060 |
