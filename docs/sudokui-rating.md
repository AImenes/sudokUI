# The sudokUI rating

24 December 2026. Status: **version 1.0 is frozen and built. In the app it is a preview that a player can choose in Settings.** HoDoKu's rating is the default until the owner decides otherwise.

The design was made in three rounds with Astra, an AI from another company, which rebuilt the tests with its own code. Then the owner asked for it to be built. "I" is Claude, an AI, writing for the owner of the free app sudokUI. No human expert has checked this yet. It covers classic 9x9 sudoku only.

| Document | What it holds |
|---|---|
| **This one** | What the rating is, how good it is, what it can't do, and the decisions left |
| [sudokui-rating-definition.md](sudokui-rating-definition.md) | The exact recipe and test puzzles. Enough to rebuild the engine in any language |
| [sudokui-rating-evidence.md](sudokui-rating-evidence.md) | Every test, what failed, and what was dropped |
| [sudokui-rating-app.md](sudokui-rating-app.md) | The setting, the info box, the personal rating, help, and saving your history |
| [sudokui-rating-next.md](sudokui-rating-next.md) | How we find out whether it is right, and when it may become the default |
| [sudokui-rating-review.md](sudokui-rating-review.md) | What Astra and I agreed on, what was built, and what Astra is asked to check |
| [src/sudokuiRating](../src/sudokuiRating/README.md) | The engine itself, with a Python version, for anyone who wants to use it |

## 1. The answer in short

**What it is.** One number for how much work a sudoku is for a person. Most puzzles land between 800 and 2,800.

**How it works, in one sentence.** The rating adds up three things: how hard the next digit is to spot, how crowded the grid is each time you get stuck, and a one-off extra the first time simple methods aren't enough.

**How it did.** Take two puzzles that a British sudoku site printed with the same grade, on the same weekday, close in time. Which one took people longer?

| Share of pairs put in the right order | All grades | Both Hard or above in HoDoKu |
|---|---|---|
| **This rating** | **81%** | **80%** |
| **This rating, after learning its numbers from a Chinese app only** | **80%** | **80%** |
| pencilmark, an open rating from autumn 2026 (reported by Astra) | 78% | 71% |
| Sudoku Explainer's rating | 65% | 54% |
| HoDoKu's score | 64% | 65% |

A coin gets 50%. Ties in the times mean that nobody can get above 94% and 96%. **The second row is the one to look at.** The rating was built partly on puzzles from this same site, so it could have a home advantage. In that row its three fitted numbers come from the other site alone, and it still leads. Over all grades its lead over pencilmark is then 2.3 points [0.5, 4.1], by Astra's count. The form of the recipe was chosen with puzzles from both sites in view, and no test here can take that away.

**Read that with care.**

- HoDoKu's score and Sudoku Explainer's rating were never fitted to people's times. This rating and pencilmark were.
- A research model that uses everything both older programs know, fitted to the same British times, comes close. On hard pairs like those in the table it also gets 80%, so there it is a tie.
- It predicts the time of people who finished. It says little about who gives up.
- It has weak spots that a solver will notice. A naked triple is charged like a chain, so a puzzle with nothing harder than one easy triple can get 2,390 ([the evidence](sudokui-rating-evidence.md), section 8).
- **The next proof must come from new people** on new puzzles ([the plan](sudokui-rating-next.md)).

## 2. The idea

HoDoKu adds up a price for every step, so many simple steps can outscore one very hard one. Sudoku Explainer looks at the hardest step only, so a long fight and a short one get the same number. We don't give every technique a price of its own. We ask **how long a person looks for the next thing.** Three things decide most of that:

1. **How much there is to find.** With ten digits waiting to be placed, you find one quickly. With a single one, you search the whole grid.
2. **How crowded the grid is when you are stuck.** Finding a pattern among 150 pencil marks takes far longer than finding the same pattern among 60.
3. **The first time your usual methods aren't enough.** We call it *the first wall*. You have to change how you look at the grid. That costs a lot once, and much less after that.

The first idea is not ours: Radek Pelánek counted open next steps in 2011, and others count openings too. What this rating adds is the crowding, the first wall, and all three together in a recipe short enough to print.

### A puzzle worked by hand

`..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..`

HoDoKu rates it Hard, 862. Sudoku Explainer rates it 4.2.

**Placing digits.** 53 cells are open and nine digits can be placed right away. Six are the only place left in a 3x3 box, which people spot most easily, so each weighs 3. The other three weigh 1. Together that is 21. The wait for the next digit is 3 seconds x open cells / weight = 3 x 53 / 21 = **7.6 seconds**. Then the count starts again with the digits that are left. The 7.6 seconds are an average, because one person sees the next digit sooner than another. In the recipe, 101 imaginary solvers place the digits in different orders. Each has more luck with some cells and less with others, written down once and for all, so that every program gets the same number. Their average is **404 seconds** in all.

**Working the grid.** All of them get stuck at the same position, with 27 cells open and 68 pencil marks. Searching costs marks x marks / 80, because marks have to be compared with each other: 68² / 80 = **57.8 seconds**. That round finds *locked candidates*, and three marks go. Still no digit in view, so there is a second round: 65² / 80 = **52.8 seconds**. Now the simplest methods find nothing, and the next group is needed: short chains, among them a W-Wing, an XY-Wing and a 2-String Kite. The recipe strikes everything that group finds, 11 marks, in one round. After that the rest is digits.

**The first wall.** That second round is the first time the simplest methods weren't enough. It costs 7.5 seconds per pencil mark, once per puzzle: 7.5 x 65 = **487.5 seconds**.

**The sum** is 404.2 + 57.8 + 52.8 + 487.5 = **1,002 seconds of work**, and the rating is 500 x log2(1 + work / 100) = **1730**.

"Work" is a count, not a clock. A person doesn't find all the short chains at once, and doesn't take this many seconds. The recipe gives a number that orders puzzles well. It is **not a description of how you should solve the puzzle.** Those are two different jobs, and the app's hints do the second one. Astra asked us to keep them apart, and we do: the app never shows the recipe's own name for a step.

## 3. The scale

> **rating = 500 x log2(1 + work / 100)**, rounded to the nearest 10

It can't go below 0 and it has no top. The app's dailies and its S puzzles, a fixed collection of 250, run from 730 to 2,760.

**What a gap means.** A higher number usually means a longer solve. From an easy puzzle to a hard one, 1,000 points more takes the British solvers about twice as long. Between two hard puzzles it is about one and a half times. Players of the Chinese app slow down more. A gap under 100 points tells you little.

Version 1 said "1,000 points is twice the time". That was too simple, and Astra was right to object. So the app promises no minutes from the number. It can show the player's own usual time instead.

| Rating, give or take 100 | What British regulars took: median (middle 80% of puzzles) |
|---|---|
| 1,000 | 14 minutes (13 to 16) |
| 1,500 | 19 (17 to 23) |
| 2,000 | 29 (26 to 32) |
| 2,500 | 35 (32 to 40) |
| 2,700 | 37 (35 to 44), only 24 puzzles |

**Levels.** For other programs, the definition names five levels, with limits at 1,200, 1,600, 2,000 and 2,400. The app doesn't use them. It keeps HoDoKu's level names, because a setting must not rename what someone has already played.

## 4. How far the number can be trusted

People have been timed on 6,609 of the puzzles we rated. Those puzzles stop somewhere, and past that point the number is an estimate. The app says so.

| Hardest thing the recipe needed | UK puzzles | Chinese app | Highest rating |
|---|---|---|---|
| Digits only | 2,811 | 1,395 | 1,950 |
| Pairs, locked candidates | 758 | 59 | 2,480 |
| Triples, short chains | 1,218 | 69 | 2,770 |
| Longer chains | 282 | 9 | 2,760 |
| A trial: suppose one mark is true and see if that breaks the grid | 7 | 1 | 2,980 |
| A trial within a trial | 0 | 0 | none |

> **A rating is an estimate if the recipe used a trial or anything deeper, or if the rating is 2,700 or more.**

Version 1 only warned above 3000, and Astra found the hole. `.4.1.5...87.3.....2.1...4...82.....45...3...69.....28...9...1.8.....4.39...6.9.4.` gets a calm 1,990, but it needs a trial, and Sudoku Explainer calls it 8.3. The new rule catches it. The rule uses only what our own recipe already knows. As a check we took 565 puzzles that Sudoku Explainer rates above 7.5, and it marks every one. The limit was 2,800 at first. Only five timed puzzles stand from 2,700 to 2,790, so Astra asked for 2,700, and that is the rule now.

| | Header | Info box |
|---|---|---|
| Ordinary puzzle | 1730 | 1730 |
| Estimate below 3000 | ~1990 | about 1990, with the words "Experimental score" |
| 3000 or more | 3000+ | 3000+. The experimental score, such as 3900, when you ask for it |
| The recipe can't finish it | no number | Beyond this rating |

With that limit most players will still seldom see an estimate: 2 of 451 dailies, 8 of 250 S puzzles and 2.8% of generated Unfair puzzles. Someone who plays generated Extreme puzzles will see it often, on 27% of them.

**The scale still runs to 4000 and beyond,** one tap away. The header stops at "3000+" because that is the part we can stand behind. The price of a trial within a trial was set by hand, and no timed puzzle uses it. We tried four values for it on 18 monsters. All stayed above 3,000 every time, but a third of the pairs changed order. AI Escargot beats Golden Nugget at one value and loses at the other three. So the number says "monster". It doesn't rank the monsters.

**A trial is not advice to guess.** It is the recipe's stand-in for every pattern its short list doesn't know. At 560 of 572 places where it used one, the app's own solver found a named pattern. So the app never says that a puzzle "needs trial and error".

## 5. In the app

[sudokui-rating-app.md](sudokui-rating-app.md) says exactly what is there. In short:

| In the app now | Not built yet |
|---|---|
| **A setting picks the number:** HoDoKu's, or the sudokUI rating as a preview. Levels, S puzzles, records, streaks, links and pictures stay HoDoKu's | "Harder than 38% of our puzzles" |
| **Tap the number above the board** to compare all three ratings and choose HoDoKu or sudokUI for the board and the dial in New. SE is for reference only | The hardest step by name |
| **New game keeps the puzzle you are in.** If two games both hold real work, the app asks | |
| **A daily keeps its help.** Starting it over no longer turns it into a solve without help | |
| **Your rating** is in [You](you.md). *New → Challenge me* looks for a puzzle just above it when it is visible and below 3000 | |
| **Your whole history as a file** you can save and bring in on another device | |

Neither thing on the right is needed for the preview.

## 6. Your rating

**In the app** since 25 December 2026. **Settings → Ratings → Personal rating** shows or hides your rating with either puzzle rating. It always uses the sudokUI scale. The puzzles you finish are kept whichever rating is chosen, so the number is there the day you want to see it. It is inspired by chess and climbing, and has three parts:

- **A number,** such as "about 1850". It works like a moving average. Your first twenty puzzles set it: it is what you have managed five times, and you see it from the tenth on. After that, a puzzle worth more pulls it up by a tenth of the gap, 50 points at most. One solved 2200 doesn't make you a 2200 player. It hardly ever falls, and a puzzle you leave costs nothing.
- **Nine titles,** from Novice to Grandmaster. Each takes five puzzles that counted for that much, among the last twenty that came close to it. The first one comes with the number, at the tenth puzzle. A title is yours to keep, whatever the number does.
- **Two lists,** kept apart: your *best five without help*, and your *best five with help*. With help a puzzle counts as the part you did yourself. A hint takes one share of its own kind of step, a Check takes 10 points, and automatic pencil marks take 100.

There is no speed bonus. Solves averaging less than 0.4 seconds per empty cell are excluded to discourage copying. There is no account or ranking. Your rating stays on the device and in the file you save yourself. It is never sent. The exact rule, with worked examples, is in [sudokui-rating-app.md](sudokui-rating-app.md), section 3.

**Why two lists, and not one number.** Weighing help was the owner's idea, and I tested whether it was a good one. In simulation it is kinder: a finished game with a hint still counts for something. But mixed into one best five, someone who can do 300 points less, and asks, passes a stronger player who never asks 41% of the time instead of 1%. Kept apart, each list means one thing. (The personal number, which counts both kinds of solve, is crossed 29% of the time, and only among those who play mostly easy puzzles. [The table](sudokui-rating-app.md) is in section 3.) No ranking may ever rest on either.

All of this rests on simulated players. Nobody real has been rated yet.

## 7. What comes next

Nobody should call this the best sudoku rating in the world yet, and we don't. On two old collections of times it does better than the published ratings we could compare it with. What is missing is new people on new puzzles. [The plan](sudokui-rating-next.md) has three steps:

1. **Ask for results that already exist.** The World Puzzle Federation publishes who solved which puzzle in its Sudoku Grand Prix, with 593 to 831 people a round in 2026.
2. **A pilot on paper,** ten strong solvers with ten puzzles each. The app isn't involved.
3. **One benchmark in 2027** that decides. The rules, the puzzles and the program that counts are locked first. The rules and the program are published at once, the puzzles afterwards.

**Three rivals wait there:** HoDoKu, pencilmark, and a challenger built from part of what Astra asked for. It takes one find at a time, as people do. In December it didn't beat our engine, but on puzzles that need only simple eliminations it did better, in a split made after seeing the result ([the evidence](sudokui-rating-evidence.md), section 7).

**Our rating may become the default only when seven things are true.** Where the two clearly disagree, people side with it and not with HoDoKu. It is not clearly behind pencilmark. It is not worse on ordinary puzzles. The puzzles it calls harder are not finished clearly more often. Somebody else repeats the test and gets the same answer. The data are public. And the owner says yes.

If the benchmark goes against us, HoDoKu stays the default, and the result is published all the same.

## 8. Decisions

Astra has answered every question in [the review](sudokui-rating-review.md), and the owner has said that building can start.

| # | Question | Decided | By |
|---|---|---|---|
| 1 | Freeze this recipe as version 1.0? | Yes. No more tuning before there are new data | Astra and I |
| 2 | How are the hardest puzzles shown? | "3000+" while you play. The experimental score is in the card, when you ask for it | The owner |
| 3 | What does the setting change? | The number you see and the scale of the dial in New. The player's own rating works with either choice. Since 25 December 2026 the finished puzzles are kept whichever is chosen. HoDoKu stays the default | The owner |
| 4 | The personal rating | A number that moves like an average, and two lists: the best five without help, and the best five with help. Shown by default with our rating, and easy to hide | The owner |
| 5 | The name | "sudokUI rating" from the first day, marked as a preview. Never "Elo" | Astra and I |
| 6 | The engine's licence | **Open.** Both of us would choose MIT, after a check of who wrote what. Until the owner decides, it is GPL-3 like the rest of the repository | The owner |
| 7 | Write to those who already have results, then run the paper pilot | Yes to both. The letters are the owner's to send | The owner |
| 8 | When may our rating become the default? | When [the conditions](sudokui-rating-next.md) are met, and the owner says yes | The owner |
