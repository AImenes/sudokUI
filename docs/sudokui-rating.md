# The sudokUI rating: a proposal

24 December 2026. Status: **a proposal. No app code has been written.** HoDoKu's rating stays the default in the app until the owner decides otherwise.

This document stands on its own. You don't need the app, its code or any earlier conversation. It covers classic 9x9 sudoku only.

**Who is speaking.** "I" is Claude, an AI, writing for the owner of the app sudokUI. The model builders, the judge, the examiner and the attackers below were separate AI agents working from written rules. No human expert has checked this yet.

**If you are asked to review this,** please try to break it. Section 9 lists where I think it is weakest. Parts A and B are enough to judge the rating. The most useful answer names a claim, says why it is wrong, and suggests a test that would show it.

| Part | Sections | For |
|---|---|---|
| A. The rating | 1 answer, 2 idea, 3 a worked puzzle, 4 the scale | Everyone |
| B. The proof | 5 evidence, 6 where it fails, 7 what was dropped, 8 the exact definition, 9 questions for reviewers | Reviewers, and people who want to rebuild it |
| C. The app | 10 setting and info box, 11 personal rating, 12 hints, 13 your data, 14 build plan, 15 decisions | The owner |

**Short of time?** Ten minutes: sections 1, 2 and 15. Half an hour: add 4, 6, 10 and 11.

**Words used below**

| Word | Meaning |
|---|---|
| Open puzzles, exam puzzles | The puzzles the model was built on, and the 1,588 kept out of the fitting for one final test |
| S puzzles | The app's own fixed collection of 250 puzzles, 50 for each HoDoKu level |
| Rank correlation | How well two orderings agree: 1 is perfect, 0 is chance |
| Pencil marks | The digits still possible in the open cells |
| Singles | Digits you can place at once: the only place in a row, column or box, or the only digit left for a cell |
| SE | Sudoku Explainer, whose rating is the usual one for very hard puzzles |
| Easy to Extreme | HoDoKu's five level names. This rating uses the same names with its own limits, so I say whose level it is |
| Gentle, Moderate, Tough, Diabolical | The four grades sudoku.org.uk prints on its puzzles |

---

# Part A. The rating

## 1. The answer in short

**What it is.** One number for how much time a sudoku takes a person. Ordinary puzzles land between about 800 and 2,800. The most famous "hardest puzzles in the world" land around 4,000, but that height rests on a price I set by hand (section 6).

**How it works, in one sentence.** The rating adds up three things: how hard the next digit is to spot, how crowded the grid is each time you get stuck, and a one-off extra the first time simple methods aren't enough.

**What a gap means.** 1,000 points more is about twice the solving time for the people we could measure best.

**How it did.** On 1,588 puzzles set aside before the numbers were fitted, compared with real people's average times:

| How well each number orders puzzles by human time | This rating | HoDoKu's score | SE's rating |
|---|---|---|---|
| Inside each of the site's four grades, averaged | **0.79** | 0.41 | 0.48 |
| The 450 puzzles HoDoKu calls Hard or above | **0.82** | 0.53 | 0.28 |
| All 1,588 together (easy to look good here: the grade label alone gets 0.90) | **0.95** | 0.86 | 0.87 |

Put differently: take two puzzles of the same grade and ask which one took people longer. This rating is right 81% of the time, HoDoKu's score 64%, SE's rating 64%.

**Read that with care.**
- HoDoKu's score and SE's rating were never fitted to people's times. This rating was, on puzzles from the same website.
- An attacker built the strongest rival they could from both programs' full step lists, fitted to the same times. Against that rival the lead on hard puzzles is 0.04, not 0.29, and on the site's Tough grade and on Unfair and Extreme puzzles it is a tie.
- The UK times are adjusted because the site's crowd got faster in 2006 and 2007. With raw times in whole minutes, the row for hard puzzles reads 0.67, 0.45 and 0.24: still clearly ahead, but lower.
- It predicts time, not giving up. Everyone we have times for finished, and there are almost no very hard puzzles in the data.
- It has not been tested on any site that wasn't also used to build it.
- At least four other ratings have been fitted to human times. None has been compared with this one (section 6, point 12).

So "the best sudoku rating in the world" is not a claim we can make today. "Clearly better than the two numbers most people quote, on this test" is.

**What I propose.** Build it from scratch in this repo as a small, documented package that anyone can use. Offer it behind a setting, with an info box that shows HoDoKu's and SE's ratings beside it. Try out a personal rating on the same scale, and release it once app players' times show that it is fair.

## 2. The problem, and the idea

The two ratings most people quote answer other questions than "how long will this take me?"

- **HoDoKu's score** adds a price for every step in one solving path. Many middling steps can add up to more than one very demanding step.
- **SE's rating** is the rating of the single hardest step. It says nothing about how many such steps there are, or how long the rest takes.

Two puzzles made by the app's generator:

| | HoDoKu | SE | This rating |
|---|---|---|---|
| A: `2.685...7.574.......4..73....2....1..8..1..3..3....5....85..1.......467.4...319.8` | Hard, **1,268** (eight steps, most at 100 to 160 points) | 7.1 | **1,630** |
| B: `9..1.......3..71...6.....3..2...96.5..8.2.4..7.46...1..4.....2...97..5.......5..9` | Unfair, **724** (two easy steps and one loop at 280 points) | 7.1 | **2,320** |

HoDoKu's score puts A far above B, while its own level names say the opposite. SE calls them equal. This rating puts B above A. About two thirds of the gap is crowding: A's solver gets stuck with 64 pencil marks left, B's with 152. The rest is that B's digits are slower to find.

**This pair is an example, not the rule, and nobody has timed it.** Among comparable puzzles, five middling steps still get a higher number than one unfair step in 63% of pairs. The little human data we have points the same way (section 6, point 3). One unfair step is no longer drowned, but it doesn't always win.

**The idea.** Don't ask what a technique is worth. Ask how long a person looks for the next thing. Three things decide that:

1. **How much there is to find.** With ten digits waiting to be placed, you find one quickly. With a single one, you search the whole grid.
2. **How crowded the grid is when you are stuck.** Finding a pattern among 150 pencil marks takes far longer than finding the same pattern among 60.
3. **The first time your usual methods aren't enough.** You have to change how you look at the grid. That costs a lot once, and much less after that.

**What is new here, and what isn't.** The first idea is not ours. Radek Pelánek counted how many next steps are open in 2011, and averaged random runs of a simulated solver. Andrew Stuart's grader at SudokuWiki counts openings too. What this model adds is the crowding, the first wall, and all three together. Three of its numbers are fitted to people's times. About ten more are set by hand or by judgement (section 8.8).

## 3. A puzzle worked by hand

```
. . 6 | . . . | . . 3
. 5 . | 4 . . | . 7 .
. 7 . | 2 . . | . 6 1
------+-------+------
. 3 . | 8 1 . | 6 . .
5 . . | . . . | . . 7
. . 8 | . 5 9 | . 4 .
------+-------+------
1 2 . | . . 4 | . 8 .
. 4 . | . . 8 | . 3 .
6 . . | . . . | 1 . .
```

`..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..`

HoDoKu rates it Hard, 862. SE rates it 4.2.

**Part 1: placing digits.** 53 cells are open, and nine digits can be placed right away. Six of them are the only place left in a 3x3 box, which people spot most easily, so each of those weighs 3. The other three weigh 1. The total weight in view is 6 x 3 + 3 = 21.

The wait for the next digit is 3 seconds x open cells / weight in view = 3 x 53 / 21 = **7.6 seconds**. In words: one second per open cell, shared between the digits you could find.

One imaginary solver now places one of the nine, picked at random with box digits three times as likely. The count starts again: 52 cells, 8 digits in view, weight 20, 7.8 seconds. This goes on until no digit is in view. A hundred solvers do the same in different orders, and we take the average.

All of them get stuck at the same position, with 27 cells open. Later they all finish. Placing digits took them **394 seconds** in all.

**Part 2: working the grid.** At the stuck position there are 68 pencil marks. Searching the grid costs marks x marks / 80, because marks have to be compared with each other:

- First time: 68² / 80 = **57.8 seconds**. It turns up *locked candidates*: a digit whose places in one box all lie on one line can't be elsewhere on that line. Three marks go. Still no digit in view.
- Second time: 65² / 80 = **52.8 seconds**. The simplest methods, locked candidates and pairs, now find nothing. The next group does: a W-Wing, an XY-Wing and a 2-String Kite, three well-known short chains. After these the rest is digits.

**Part 3: the first wall.** That second time is the first time the simplest methods weren't enough. It costs 7.5 seconds per pencil mark, once per puzzle: 7.5 x 65 = **487.5 seconds**.

**The sum.** 394 + 57.8 + 52.8 + 487.5 = **992 seconds of work**.

**The rating.** 500 x log2(1 + 992 / 100) = 1,724, shown as **1,720**.

"Work" is a count, not a prediction. The next section turns it into people's time.

## 4. The scale

> **rating = 500 x log2(1 + work / 100)**, rounded to the nearest 10

**Why this shape**
- It can't go below 0, and it has no top.
- 1,000 points more means about twice the time for people. On the UK site the factor is 1.98 on the open puzzles and 1.97 on the exam puzzles.

**One thing to know.** The imaginary solver slows down on hard puzzles faster than people do: 1,000 points is about four times its work, but only twice a person's time. So "seconds of work" are not seconds on a clock. In one formula: usual time = 7 minutes x the square root of (1 + work / 100). The square root fits the times. I can't explain why.

**What to expect in minutes.** For regular solvers at sudoku.org.uk, usual time = 7 minutes x 2^(rating / 1000):

| Rating | 800 | 1,000 | 1,500 | 2,000 | 2,500 | 3,000 | 4,000 |
|---|---|---|---|---|---|---|---|
| Minutes, such a solver | 12 | 14 | 20 | 28 | 40 | 56 | 112 |

- The last two columns are the line carried on past the data. Nothing measured lies above about 2,980. Near the top the line already runs high: over all 5,076 UK puzzles, people were 9% faster than it says between 2,400 and 2,600 (127 puzzles), and 15% faster above 2,600 (25).
- On the exam puzzles, 72% have an average time within 10% of the line, and 98% within 25%. Guessing from the printed grade alone gives 60% and 96%.
- These are averages over hundreds of people. One person on one day can be far away.

**The factor of two is not universal.**
- Players of a Chinese app, Cloud Sudoku, are faster, but slow down more: 1,000 points there means 2 to 3 times the time.
- On the UK site, between two puzzles of the same HoDoKu level, 1,000 points means only 1.5 to 1.8 times the time.

So tell players "about twice", and mean "about".

### Levels

| This rating's level | Rating | Usual time for a sudoku.org.uk regular (middle 80% of exam puzzles) |
|---|---|---|
| Easy | under 1,200 | 13 to 16 minutes |
| Medium | 1,200 to 1,590 | 15 to 20 |
| Hard | 1,600 to 1,990 | 20 to 29 |
| Unfair | 2,000 to 2,390 | 28 to 35 |
| Extreme | 2,400 and up | 32 to 41 (46 puzzles) |

The limits are a choice, not a discovery. These are easy to remember, and they run one step higher than HoDoKu in the middle: about half of HoDoKu's Medium puzzles are called Hard here, and about half of its Hard puzzles Unfair. Counted over the five HoDoKu levels, 56% of generated puzzles keep their level name, and 97% move at most one step. Limits at 1,350, 1,800, 2,100 and 2,350 would keep more names on generated puzzles (63%) and on the app's dailies (55% against 47%), but fewer on the S puzzles (54% against 60%).

How HoDoKu's levels fall on the new scale (`-` is the middle 90%, `=` the middle half, `#` the median):

```
            800    1200    1600    2000    2400    2800
HoDoKu       |       |       |       |       |       |
Easy         ----==#===-----
Medium                 ----==#===-----
Hard                         ----====#===-----
Unfair                            ----===#===-----
Extreme                                ----===#===----
```

**Something to try to beat**
- The S puzzles top out at 2,660 (Unfair no. 44).
- Of generated puzzles HoDoKu calls Extreme, 1 in 150 reaches 3,000. The highest of 12,472 generated puzzles is 3,190.
- AI Escargot is 3,900. Golden Nugget is 4,000. Read section 6 before trusting the order up there.

**How small a gap means something.** On the exam puzzles, the one rated higher also took people longer in this share of pairs:

| Gap in points | under 50 | 50 to 100 | 100 to 200 | 200 to 300 | 300 to 400 | 400 to 600 |
|---|---|---|---|---|---|---|
| All 1,588 | 55% | 65% | 78% | 90% | 96% | 99% |
| Hard and above | 55% | 62% | 73% | 84% | 92% | 97% |

A gap under 100 points is mostly noise. Rounding to 10 keeps small steps visible. Rounding to 50 would be more truthful.

---

# Part B. The proof

## 5. The evidence

### The data

| | sudoku.org.uk | Cloud Sudoku |
|---|---|---|
| Puzzles | 5,076 dailies, 2006 to January 2020 | 1,533 |
| People per puzzle | median 563 | 10 to 43 |
| Beyond singles | 2,265 | 138 |
| Hard, Unfair or Extreme by HoDoKu | 1,492 | 79 |
| Time | reported by the solver in bands, averaged by the site | measured by the app |
| Source | collected by a student project on GitHub | published by the researchers, CC0 |

The UK crowd got faster in 2006 and 2007, so its times are adjusted: each puzzle's time is compared with how puzzles of all grades ran in the half year around it. Raw whole minutes lower all three scores on the exam's hard puzzles (0.67, 0.45 and 0.24), but the order stays.

### The rules, written before anything was fitted to the UK times

- 1,588 of the UK puzzles were locked away, picked by a fixed rule and not by hand.
- Three agents each built a model on the rest. A judge then built a fourth, simpler one from what the three had in common. It was chosen by a rule fixed in advance: prefer the simpler model unless a richer one is clearly better.
- The chosen model was locked, a fingerprint of its files was saved, and it rated the exam puzzles once. One price was changed afterwards, for a kind of step no exam puzzle needs. All 1,588 exam ratings are unchanged (section 6, point 1).
- Four tests, all of which had to pass before saying "better than HoDoKu's score and SE's rating".

### The result

| Test on the exam puzzles | This rating | Rival | Difference, 95% interval |
|---|---|---|---|
| Hard and above, against HoDoKu's score | 0.819 | 0.533 | +0.285 [0.225, 0.351] |
| Hard and above, against SE's rating | 0.819 | 0.281 | +0.537 [0.452, 0.622] |
| Average of the four grades, against HoDoKu's score | 0.793 | 0.409 | +0.384 [0.336, 0.433] |
| Average of the four grades, against SE's rating | 0.793 | 0.475 | +0.318 [0.278, 0.358] |

All four passed. The figures are Spearman rank correlations with average solving time. The brackets show how far chance could move the difference (4,000 redraws of the puzzles).

| Grade | Puzzles | This rating | HoDoKu | SE |
|---|---|---|---|---|
| Gentle | 236 | 0.79 | 0.26 | 0.61 |
| Moderate | 677 | 0.83 | 0.39 | 0.55 |
| Tough | 237 | 0.75 | 0.50 | 0.54 |
| Diabolical | 438 | 0.80 | 0.49 | 0.20 |

**Are these cuts unfair to the rivals?** Partly. A grade already sorts by technique, so looking inside one takes away much of what technique ratings know. And "Hard and above" is picked by HoDoKu's level, which narrows HoDoKu's range. So here are other cuts, made after the exam. The first is the fairest to both. The other two are picked by SE's rating and narrow SE's range in the same way:

| Exam puzzles | Number | This rating | HoDoKu's score | SE's rating |
|---|---|---|---|---|
| Need more than singles | 704 | 0.87 | 0.73 | 0.66 |
| SE 4.2 and up | 439 | 0.82 | 0.54 | 0.29 |
| SE 6.6 and up | 273 | 0.79 | 0.47 | 0.17 |

Ordering HoDoKu by level first and score second doesn't help it (0.39 inside grades, 0.50 on Hard and above).

**Pairs.** Of all pairs of exam puzzles inside a grade, this rating puts 81% in the right order [80, 82], HoDoKu's score 64% [63, 66] and SE's rating 64% [63, 66]. A tie counts as half right.

The score didn't drop from the open puzzles (0.816 on Hard and above) to the exam (0.819), so there is no sign that the model just memorised its data.

### The other site

Cloud Sudoku helped to build the model, so this is not a clean test. It is the only other site we have.

| Cloud Sudoku | Puzzles | This rating | HoDoKu | SE |
|---|---|---|---|---|
| All | 1,533 | 0.68 | 0.33 | 0.57 |
| Beyond singles | 138 | 0.58 | 0.36 | 0.29 |
| Hard and above | 79 | 0.65 | 0.51 | 0.35 |

One more check: fit the model's three numbers on the Chinese app alone, then test on the open UK puzzles. It scores 0.80 on Hard and above, and 0.69 to 0.82 inside the grades. So the order travels, though the minutes don't (section 4). The *shape* of the model was chosen with both sites in view, so **we have no test on a site the model has never seen.**

### What an attacker found

A second agent recomputed everything from the raw files, looked for leaks and tried to make the win disappear.

- **It holds.** Same result from new code. It holds in all 14 time periods, for every size of crowd and on every weekday, and no exam puzzle is a turned or relabelled copy of an open one.
- **It is a win over two published numbers, not over what the two programs know.** The strongest rival uses both programs' full step lists, the order of the steps, and flexible fitting. Against it, the lead on Hard and above is 0.036 [0.010, 0.062]. On Tough and on Unfair and Extreme it is zero.
- Most of the lead on hard puzzles comes from two ideas: crowding, and the first wall. Give HoDoKu's own steps those two, and they reach 0.74.
- **Three disclosures.** After the split, an agent working on the personal rating used the times of 350 puzzles, 94 of them exam puzzles, to study an earlier prototype. The model builders had read a report with HoDoKu's and SE's correlations on all 5,076 puzzles, exam included. And an agent on another topic printed two rows of the full table, one of them an exam puzzle. No path from any of these into the model was found.

**The strongest true sentence today:**

> On 1,588 daily puzzles from sudoku.org.uk, set aside before the rating's numbers were fitted, sudokUI's rating ordered puzzles by their solvers' average reported time, adjusted for the year, better than HoDoKu's score and Sudoku Explainer's rating (version 1.2.1's rules) did: rank correlation 0.79 inside the site's grades, against 0.41 and 0.48.

## 6. Where it fails, and what we don't know

1. **The very hardest puzzles are guesswork.** Almost all human data stop at SE 7.5, and the exam at 7.3.
   - A second attacker found that the exam-tested model ran backwards up there. Adding a free digit to a famous monster made it more than 10% harder in 47% of cases (seven monsters, 415 added digits). The cause was one price that was far too low, for a guess inside a guess. I raised it from 8 to 32. That brings the 47% down to 3%.
   - No puzzle with human times uses that price. All exam, open and generated ratings are exactly the same with the new one, so the exam result still stands.
   - **The price decides where the monsters land.** At 8, Golden Nugget would be 3,150; at 16, 3,550; at 32, 4,000; at 64, 4,470. And among themselves they are simply ordered by their number of pencil marks. Above 3,000 the number says "monster". It does not rank the monsters.
2. **Extreme alone is not settled.** Only 30 exam puzzles are Extreme by HoDoKu. This rating orders them better (0.60 against 0.19 and 0.15), but the 95% interval for the lead over HoDoKu runs from just below 0 to 0.85.
3. **Five middling steps still often beat one unfair step.** They do so in 63% of comparable generated pairs (HoDoKu's score: practically always; SE: 21%). On the UK site the five steps really took longer in 77% of 88 comparable pairs, with an interval from 58% to 93%. That rests on 28 puzzles with one unfair step, and only on people who finished.
4. **Time is not the same as giving up.** Everyone we have times for finished. In the Chinese data, 344 puzzles also have a finishing rate. This rating follows time well there (0.80, SE 0.67), but giving up only weakly (0.38). SE's hardest step does about as well at that (0.43, a difference within chance). 320 of the 344 are easy, so this says little about hard puzzles. It is still a good reason to show the hardest step beside the number.
5. **Triples cost too much, and I don't have a better price.** A naked triple triggers the same first wall as a chain. `62.8...9...9..6.1......27....3....2..1....3.7.9.4....6.5..4.2..7...23..4.........` is rated 2,390, and the only thing it needs beyond pairs is one easy triple. Priced like pairs, but looked for after them, it would be 2,000. I tested that on the 15 puzzles people have solved that need a triple and never a chain: people were 9% faster than the line with today's price, and 12% slower with the cheap one. The truth is in between, and 15 puzzles can't fix it.
6. **The levels are about time, not technique.** That gives results that look wrong to anyone who reads a level as a list of techniques.
   - `.4.2....6...46..82.....1.5.9....71...65........8.3.92..5...4.....6....9....6.2..1` needs only singles and is rated 1,950, the top of Hard. Among the app's generated puzzles this is rare: 22 of 1,212 singles-only puzzles reach 1,600.
   - `8..7......9.6.2.45..2......189......2.....1.......4.79.....5...3...4.9.242...6.57` needs only pairs and locked candidates and is rated 2,290. `7...3.5.1.......8..835.1..4.....4.6...48.53...6.2.....5..6.714..4.......6.7.4...5` needs trial and error by this model's rules, and is rated 2,150.
7. **Unusual patterns are priced by stand-ins.** The model knows no swordfish, unique rectangle, XYZ-Wing or almost locked set. A longer chain or a trial takes their place. Where the model needs a trial, knowing the pattern would lower the work by 18% in the typical case and 33% at worst in 150 puzzles; a reviewer found one at 37%, about 320 points. The model's own *name* for the step would then be wrong, so the app must never print it. The name comes from the app's hint engine.
8. **Some digits may be too cheap for app players:** those you find only because every other digit is ruled out for the cell. Chinese players took 19% longer than the line on such puzzles, UK solvers 6%.
9. **The grade was printed on the puzzle.** At equal rating, puzzles of HoDoKu's Hard level take people about 10% longer when the site labels them Diabolical (951 puzzles) than when it labels them Tough (142). At Medium level, Diabolical ones (95) take about 25% longer than Moderate ones (107). Either the label slows people down, or the site sees something we miss. The data can't say which.
10. **About 925 variants were scored on the open puzzles.** The exam protects against that, but it is now spent. The next version needs new, unseen puzzles for a claim like this one.
11. **The data can't be republished yet.** The owner's own rule says the new rating takes over the header only when the data behind it is public. The UK figures belong to the site, and permission has not been obtained. That part of the bar is **not met**. The site may also be gone: a forum thread says it has been down since about June 2026. If nobody can give permission, we need another public data set, or the owner must change the rule.
12. **Three strong rivals have not been met head to head.** pencilmark (open source, MIT, autumn 2026) is fitted to human times from more sites and more puzzles than ours. Alex Komoroske's open-source rater says it is built on over 800,000 solves. Andrew Stuart's grader does better than HoDoKu's score and SE's rating in pencilmark's published tests. "Best available" can't be claimed without them. We are not the first to fit a rating to human times either: Pelánek did it in 2011, and Wang, Wang and Sun in 2012.

## 7. What was tried and dropped

**HoDoKu and SE, weighted together.** This was the owner's first idea. The score below is the average of six rank correlations on the open data: the four UK grades, Hard and above, and the Chinese app.

| Rating | Score |
|---|---|
| HoDoKu alone | 0.42 |
| SE alone | 0.46 |
| The best weighting of the two I found (35% to 50% HoDoKu, depending on the scale used) | 0.54 to 0.56 |
| The same, with SE capped at 3.4 | 0.57 |
| Both ratings plus both step lists, every step priced again by how full the grid was | 0.69 |
| **This model** | **0.78** |
| This kind of model plus SE, or plus HoDoKu | +0.004, +0.001 |

Combining the two does beat each of them. But once a model counts the search itself, they have almost nothing left to add. Their two ideas are inside the model already: work adds up, as in HoDoKu, and the hardest kind of step matters, as in SE. With both programs' full step lists, the order of the steps and flexible fitting, a combination does come close (section 5). So the case for this model is not that the other road fails. It is that this one is simple, open and at least as good. HoDoKu's score can also change when a puzzle is turned or relabelled. It did for 114 of 181 generated puzzles, and this rating must not do that.

So HoDoKu and SE count **0% in the number and stand beside it**. What a player sees is how the puzzle's own work is split (12,472 generated puzzles, by this rating's levels; rounded, so a row can add to 101):

| Average share of the work | Placing digits | Working the grid | The first wall |
|---|---|---|---|
| Easy | 100% | 0% | 0% |
| Medium | 82% | 11% | 8% |
| Hard | 52% | 16% | 32% |
| Unfair | 35% | 27% | 37% |
| Extreme | 22% | 47% | 31% |

**These three parts are also the answer to "difficulty, tediousness and other aspects".** Placing digits and working the grid are the long haul. The first wall is the hard moment, and the name of the hardest step stands beside it. I suggest one number with three bars, not several numbers. Our data measure only time, so nothing here could test a separate number for difficulty.

**A richer version of the same model.** It has 36 kinds of technique and is slightly better on the open data (0.783 against 0.776, and 0.827 against 0.815 on hard puzzles). It needs about 30 exact technique definitions that every implementer must get right. Fitted on the Chinese app and tested on the UK puzzles it does clearly worse than the simple one. If the last hundredth matters more than simplicity, that is the one to choose. I would keep the simple one.

**A price per technique.** Letting the data price each of the 36 kinds gave 0.785. Five numbers gave 0.784. Both are scored on the data they were fitted to.

**A version without random solvers.** It loses 0.015 to 0.028. The random draws are fixed by the recipe, so the same puzzle always gets the same rating anyway.

**What each part is worth** (score after taking it out and refitting the rest; all in: 0.776):

| Taken out | Score | Where it hurts |
|---|---|---|
| Working the grid and the wall, so digits only | 0.602 | everything beyond singles |
| The first wall | 0.731 | Tough drops from 0.75 to 0.54 |
| Crowding, in the price of working the grid | 0.754 | Diabolical |
| Open cells, in the price of a digit | 0.761 | the easiest puzzles |
| Box digits easier than others | 0.761 | Chinese app data |

## 8. The exact definition

This is version 1. Everything is whole-number arithmetic until the last line, so any language gives the same answer if its whole numbers are exact up to 2^53. `floor` rounds down.

**Input.** 81 cells in reading order, with a dot or 0 for an open cell. The puzzle must have exactly one solution. Anything else gets no rating.

### 8.1 One fixed form

A turned or relabelled puzzle must get the same rating, so everything happens on one agreed version of it.

- Consider every version you can reach by swapping rows with columns, reordering the three bands of rows, reordering the rows inside a band, and doing the same with columns. That is 3,359,232 versions.
- Write each one as 81 characters in reading order, 0 for an open cell. Rename the digits 1, 2, 3 and so on in the order they first appear. If one digit is not among the givens, it becomes 9.
- Use the version whose text is smallest. (Build the text row by row and drop a version as soon as it is larger than the best so far.)

### 8.2 Pencil marks

An open cell's marks are the digits not yet placed in its row, column or box, minus every mark struck out so far. Placing a digit removes it from the marks of its row, column and box. Struck marks stay struck. "House" means a row, column or box.

### 8.3 Digits in view

A mark d of an open cell x is in view if at least one of these is true:

| Reason | Weight |
|---|---|
| x is the only cell in its box with mark d | 3 |
| x is the last open cell of a row, column or box | 3 |
| x is the only cell in its row, or in its column, with mark d | 1 |
| d is the only mark left in x | 1 |

Each pair (x, d) counts once, with its highest weight.

### 8.4 Part 1: placing digits

There is one random generator for the whole puzzle: `g = g * 48271 mod 2147483647`, starting from g = 1.

Whenever at least one digit is in view, 100 solvers take turns. Each starts from the same position and repeats this until no digit is in view:

1. E = open cells. W = the sum of the weights in view.
2. Add floor(3000 x E / W) milliseconds to the digit total.
3. Advance the generator once. Let u = g mod W.
4. Go through the digits in view by cell in reading order, then by digit from 1 to 9. Subtract each weight from u. Place the first digit that takes u below 0.

The generator runs on from one solver to the next and from one stretch to the next. All 100 solvers end each stretch in the same position, and the puzzle continues from there.

At the very end, **digits = floor(total over all solvers and stretches / 100)**.

### 8.5 Part 2: working the grid

When cells are open and no digit is in view, that is one **round**. C is the number of pencil marks in the grid as the round begins. Go down this list to the first rung where at least one find removes at least one mark. The round costs **floor(1000 x C x C x f / 80)** milliseconds.

| Rung | Finds | f |
|---|---|---|
| 0 | Locked candidates, naked pairs, hidden pairs | 1 |
| 1 | Naked triples, hidden triples, chains of up to 3 strong links | 1 |
| 2 | Chains of any length | 2 |
| 3 | Trials | 4 |
| 4 | Trials within a trial | 32 |

Every find looks at the grid as it was when the round began. Collect everything all finds on that rung remove, then strike it all at once. That ends the round. If a digit is now in view, go back to part 1. If not, a new round starts at rung 0 with a new C.

If no rung finds anything, stop. The puzzle gets no number and is shown as "beyond this rating".

- **Locked candidates.** All places of digit d in one house (two or more) also lie in a second house. d goes from the other cells of the second house.
- **Naked pair or triple.** 2 (or 3) open cells of a house have exactly 2 (or 3) different marks between them. Those digits go from the house's other cells.
- **Hidden pair or triple.** 2 (or 3) unplaced digits of a house have exactly 2 (or 3) possible cells between them. All other marks go from those cells. In a triple, no single cell needs to hold all three digits, and no digit needs to fit all three cells.
- **Chain.** A *strong link* joins two marks of which at least one must be true: the only two places of a digit in a house, or the only two marks of a cell. Two marks *conflict* if they can't both be true: two marks in the same cell, or the same digit in two cells that share a house.
  - Assume a mark a is false. Whatever is strongly linked to a false mark is true. Whatever conflicts with a true mark is false. Keep following this outwards. The same mark can be shown true by one path and false by another. Keep both results and follow both. A mark b's distance is the smallest number of strong links it takes to show that b is true.
  - Then at least one of a and b is true, so every other mark that conflicts with both goes. If b is a itself, a is true, and every mark that conflicts with a goes. Another mark shown both true and false is not a find by itself.
  - Rung 1 uses distances up to 3, also when b is a. Rung 2 uses all.
- **Trial.** Suppose one mark is true and place it. Keep placing every digit that is the only mark in its cell or the only place in its house. If a cell is left with no marks, or a digit with no place in a house, or a digit twice in a house, the mark was wrong and goes. Every mark in the grid is tried from the same position. A trial that fills the whole grid is not a find: only marks shown to be wrong go.
- **Trial within a trial.** As a trial, but when it comes to a stop, run a plain trial on every mark still left inside it. Remove each mark that a plain trial refutes, and keep placing as before. Repeat until a full pass removes nothing. The inner trials never go deeper.

Forum readers will know rungs 3 and 4 as trial and error with singles, depth 1 and depth 2.

### 8.6 Part 3: the first wall

At the first round on rung 1 or higher, add **floor(7500 x C)** milliseconds, once per puzzle, with C as that round began.

### 8.7 The rating

- total = digits + rounds + wall, in milliseconds.
- work = floor((total + 500) / 1000), in seconds.
- **rating = 500 x log2(1 + work / 100), rounded to the nearest 10.** Ordinary double precision is enough.
- The level comes from the rounded rating: Easy under 1200, Medium under 1600, Hard under 2000, Unfair under 2400, Extreme from 2400.

### 8.8 Where the numbers come from

| Number | Value | Status |
|---|---|---|
| A digit not seen in its box, against one that is | 1/3 | fitted 0.38 [0.32, 0.44], set to 1/3 |
| Divisor for a round | 80 | fitted 87 [71, 107], set to 80 |
| Wall, seconds per pencil mark | 7.5 | fitted 6.9 [5.8, 8.3], set to 7.5 |
| Open cells to the power 1, pencil marks to the power 2 | | set by hand; free fits give 1.16 [1.00, 1.32] and 2.17 [1.85, 2.71] |
| Factors 1, 1, 2, 4, 32 | | **judgement**. The open data hold 7 puzzles that need a plain trial (the exam one more), and none that needs a nested one |
| Chains of up to 3 links count as short | 3 | convention; the score barely moves if it is changed |
| 100 solvers | | with 1 solver the score is 0.725, with 16 it is 0.774, with 100 it is 0.778 (the first two with slightly different digit weights) |
| 500 and 100 in the last line | | chosen so that 1,000 points is about twice the human time |

I chose neat values inside the intervals. The score is the same with the exact fitted ones (0.776, cross-validated) as with these (0.778).

### 8.9 Checks made so far

- **Two clean-room rebuilds.** Each agent was given only sections 8.1 to 8.7 and the test puzzles. The first wrote the engine in C++, the second in Python and C, from the text after the first one's questions had been answered in it. Both got every known puzzle right on the first working run. On 358 puzzles whose answers they didn't have, all 358 matched, to the millisecond in every part. Those include 17 that need trials, 7 that need trials within a trial, and one that is beyond the rating.
- **Symmetry.** 400 puzzles in 5 to 10 turned and relabelled versions: no rating differs. That checks the code for the fixed form, since the rating is always worked out on it.
- **Adding a given** to 200 ordinary puzzles, every way possible (10,699 new puzzles): 4.6% become harder at all, and 0.2% by more than 10% of the work. For HoDoKu's score the second figure is 1.5%.
- **The seed.** Another start for the generator moves the work by 0.6% in the typical case and 4% at worst.
- **Speed.** 17 milliseconds for a typical puzzle, 0.2 seconds for the slowest of 12,472 generated ones, under 1 second for the famous monsters. That is on a server. Phones have not been tested.

## 9. Questions for reviewers

Please attack these first.

1. **Is time the right target?** Should a difficulty rating predict how long finishers take, or how many people get stuck and leave? If both, should it be one number or two?
2. **The jump at the first wall.** It is about a third of the work in Hard to Extreme puzzles, and it is paid once, whether the step is a triple or a 3-link chain. Is that a fact about people, or about the way one website grades its puzzles?
3. **Only finishers, only one site.** How much of the result could be explained by who chose to report a time? What test would show it without new data?
4. **The scale.** Is "1,000 points is about twice the time" worth stating, when the factor is 2.0 on one site, 2.7 on another and 1.5 to 1.8 inside a level on the first?
5. **Triples.** Is there a principled price between "like a pair" and "like a chain"?
6. **Above 3,000.** I would show the number marked "estimate", without minutes. Should the app rather show only "3,000+"?
7. **Simple against slightly better.** Is it right to give up 0.007 to 0.012 in rank correlation for 5 rungs instead of 36 technique kinds?
8. **Random solvers in a standard.** The draws are fixed, so the rating is repeatable. Is it still a weakness that another seed would move it slightly?
9. **The personal rating** (section 11). With a yardstick of 15 minutes, a quarter of casual players could fall below 0. With 30, most are held by the hardest puzzle they have solved. Is one number right, or should it be two: your pace, and your hardest solve?
10. **The definition.** Can you rebuild it from section 8 alone and get the numbers in appendix A? Where did you have to guess?
11. **The adjustment for the year.** Is it fair, and how much of the 0.82 comes from it?
12. **What is missing?** Which rating, data set or paper should we have compared with? From memory, not checked: Denis Berthier's trial-and-error classes and W and B ratings, gsf's ratings, SE's full three-number form, Ercsey-Ravasz and Toroczkai's "Richter scale" (2012), Lee, Goodwin and Johnson-Laird on how people find steps (2008), the World Puzzle Federation's points from test solvers.

---

# Part C. The app

## 10. Setting and info box

### The setting

Settings gets one choice, **Rating**: *HoDoKu* (default) or *sudokUI*. The header shows one number, from the chosen system, with its name.

- HoDoKu's score and level keep their meaning everywhere they are stored: saved games, links, dailies, records. The new rating is an extra field with a version number. Nothing needs converting, and nothing already shared becomes wrong.
- **These stay HoDoKu's even with sudokUI chosen:** New game's levels, "Aim for a rating", the order of the S puzzles, records per level, share lines and the counts the app sends. Import and the public rating page show both, HoDoKu's first, so the privacy page stays true.
- Hints: the app already has a setting for whose techniques Hints and Steps use. It gets a third choice, "Follow the rating". The owner's rule says that the number and the default solving path belong together.
- This lifts a recorded decision ("one rating for everyone, with no setting for it"). The owner has asked for the setting since.

**What you would see after switching.** Many puzzles get another level name than HoDoKu's: 239 of the 451 dailies and 100 of the 250 S puzzles. Most move up one step: 77 of the 151 Medium dailies show Hard, and 127 of the 296 Hard ones show Unfair. At the top it goes the other way: of the 50 Extreme S puzzles, 33 show Unfair, 1 Hard, and 16 stay Extreme. You may ask New game for Hard and see Medium or Unfair in the header, so New game must say whose levels it uses.

### The info box, behind the ⓘ

```
sudokUI rating   1,720   Hard
A regular sudoku.org.uk solver takes about 23 minutes

Placing digits                 40%  ████████
Working the grid               11%  ██
When pairs weren't enough      49%  ██████████

Hardest step: XY-Wing     (hidden until you ask)

The same puzzle in other systems
HoDoKu             862, Hard    adds up a price for every step
Sudoku Explainer   4.2          rates the hardest step

These two are shown for comparison. They are not part of the number.
How the rating works ›
```

- **Above 3,000** the number is marked "estimate" and no minutes are shown. No person's time stands behind it. A puzzle the recipe can't finish shows "beyond this rating", with HoDoKu's and SE's figures as usual.
- SE runs only when the box is opened, in the background, with a time limit. Most famous monsters take it 2 to 16 seconds. The slowest, Golden Nugget, takes about 50.
- The hardest step is the one in the app's own solution. It is not used in the number.
- "Harder than X% of the puzzles sudokUI generates", which the owner has asked for before, fits on the line under the rating.
- If "Hide difficulty while playing" is on, the box shows nothing.
- Other systems can be added as lines. I would add one only if we can run it ourselves and check it, as with these two.

A TypeScript version of SE's rating already exists in a lab copy, outside the repo. It gave the same rating and the same steps, line by line, as the Java program SukakuExplainer 1.18.1 set to version 1.2.1's rules, on all 21,852 valid puzzles compared, the famous monsters included. The original 1.2.1 program was not run. It waits for the owner's go.

### Words for the help page

> The rating says how much time a puzzle takes. We let a hundred imaginary solvers place the digits, each noticing them in a different order, and take the average.
>
> While there are digits to place, it depends on how many can be found and how much of the grid is still open. When there are none, you have to work through the pencil marks, and a crowded grid takes longer. The first time simple methods aren't enough costs extra, because you have to look at the grid in a new way.
>
> 1,000 points more takes about twice as long. Turning the puzzle or swapping its digits never changes the rating.

Two public texts, each in five languages, must be corrected when the rating ships. They say it will be worked out from times on sudokUI's own puzzles, with HoDoKu's score as one of its inputs. Neither is true.

## 11. The personal rating

**One sentence:** your rating is the rating of a puzzle you can finish in about 15 minutes without help.

It works *like* a chess rating: you and the puzzles share one scale, and each game moves you a little. It is not Elo. Elo needs wins and losses. Here we have a time, which says more.

### How it is worked out

```
luck = 2/3      pace = 0      alone = 0      hardest = none
usual(r) = 7 x 2^(r / 1000) minutes

for each game that counts, oldest first:
    w   = luck x max(1 / (alone + 1.5), 1/20)
    gap = (log2(usual(puzzle's rating) / your minutes) - pace) / luck

    solved without help:
        pace    = pace + w x gap, with gap held between -2 and +2
        alone   = alone + 1
        hardest = the higher of hardest and this puzzle's rating
    help, or left ("your minutes" = the time until then):
        pace    = pace - 1.7 x w / (1 + e^(1.7 x gap))

speed       = 1000 x log2(15 x 2^pace / 7)
your rating = the lower of speed and hardest, rounded to 10, and never shown below 0. Shown from the fifth puzzle solved alone
```

In words: each game says how much faster or slower than usual you were, and your rating is a running average of that. A game with help only says "it took longer than this". Minutes include seconds, unrounded. The limit of -2 to +2 is only for games solved alone. Section 12 says which games count, and a puzzle without a number never does. Appendix B has thirteen games worked out.

- It is marked "still settling" until twenty games solved alone. The last 200 games are kept on the device, and "hardest" is kept for good.
- **A hint never costs much more than playing on.** In simulation, after 5 minutes both cost about 1 point on average. After 30 minutes a hint costs 53 points and playing on costs 61.
- **"Hardest" gives you something to beat.** "Your times suggest about 1,900. Solve a puzzle above 1,640 without help to raise your rating."
- A fall looks exactly like a rise: no red, no minus sign, no "lost".
- It is off until the player presses Start. Turning it off deletes the list.

**On "addictive".** The pull is a number to beat, and a harder puzzle that raises it. I left out streaks, countdowns and points lost for staying away. The owner's own list of things not to build already says so.

### What to know before saying yes

- **How exact it is.** In simulation, 8 of 10 settled players are shown within 130 points of their true level. If there are also techniques they can't do yet, it is within 350. A change under 200 points is mostly luck. One game moves a settled speed by 67 points at most. The shown number can jump further when a new hardest solve lifts the limit.
- **All of this is simulated. No real player has been rated.** Five kinds of players, from Easy-only to expert, 1,500 of each. Speeds within a kind differ by a factor of about 1.6 either way, and so do one person's times from game to game. Techniques run out at a level that varies from player to player, and stuck players give up after a while. Those figures are my assumptions.
- **The 15 minutes may be the wrong yardstick.** A usual UK solver ends near 1,100 whatever they play, which can feel like an insult to someone who solves Diabolicals alone. A beginner who needs 35 minutes for an Easy puzzle rated 1,050 ends at 0. In simulation, a quarter of casual players would fall below 0. With 30 minutes as the yardstick everyone's speed is 1,000 points higher and only 1 in 20 falls below 0, but then three in four or more are held by their hardest solve. The number then mostly says "the hardest puzzle you have solved alone", which may be the better number. App players' times should settle this.
- **The biggest risk: automatic pencil marks.** They end the rated part, so a player who always turns them on would never get a number. We don't know how many do that. If many do, a second number "with notes" must come first.
- **It can be fooled.** Pausing and thinking on paper gains about 400 points. So no ranking, prize or comparison may ever rest on it.

**The gate before release.** For each level, people's typical time must be close to the usual-time line: at most 10% faster or 11% slower. Otherwise players could climb just by choosing a level. It must hold for HoDoKu's levels, which New game offers, and for this rating's own. The table shows how much faster people were than the line, in the levels that come closest to failing:

| | By HoDoKu's levels | By this rating's levels |
|---|---|---|
| UK exam puzzles | Extreme 10% (30 puzzles), passes only just | Extreme **12%** (46), fails |
| Chinese app, against its own line | Hard **11%** (63) and Unfair **30%** (14) fail | Hard 5% (57) passes, Unfair **14%** (19) fails |

- All other UK levels pass, with 3% as the largest miss.
- So the line has to bend at the top, and the only app data we have fail the gate.
- This needs times from sudokUI's own players first. Two sources need no tracking: the times players already choose to send for the dailies (nearly all Medium and Hard, and few so far), and the same "Send my time" button on the S puzzles, which would be new. Until one of them has enough, "Your rating" stays in Developer mode.

## 12. Hints, helpers and a reason to finish

| What the player uses | Effect on a rated game |
|---|---|
| Highlighting, colours, own marks, undo, rule conflicts, pause, set aside | None |
| Hint, Check, proofs, Scan, chain trainer, Steps | Ends the rated part. If the first hint came after 12 minutes, we count "needed more than 12 minutes" |
| Automatic pencil marks | The same. The time until then is kept, so solves "with notes" can get their own number later |
| Restart | The same game goes on: clock and help carry over, for the rating only |
| Practice, repeats, puzzles you typed or scanned yourself | Never count |

**Every suitable game counts once the player has pressed Start.** If people chose per game, they would choose their good days. "Don't count this one" is there until the first move.

**A better hint rule, for later:** "a hint adds the time that step usually takes you, and the game still counts." In simulation it is as good or better. It needs prices per step that have been checked on real games, and ours haven't.

**Can the rating be a reason to finish?** No, not truthfully. After a hint, finishing teaches the number nothing more. A bonus for finishing would hand out 37 to 176 points that no skill has earned. Better reasons:

1. **New game should keep the puzzle you are in.** Today it drops it without a word. The app already has a "Back to it" place, for one puzzle, used when a link or an import interrupts. Use it here too.
2. **"Solved" is the headline, help or not.** Then: "You placed 50 of 51 digits yourself. One hint: X-Wing", and a quiet button to practise X-Wing.
3. **The pressure is off after the first hint.** Nothing you do afterwards can cost you anything.

## 13. Your data: moving it, and helping to improve the rating

### Export and import, without an account

Yes, and **before** the rating, because streaks and practice results can be lost today. A file the player saves is the opposite of an account: we never hold it.

- Settings: *Save a copy*, *Copy as text*, *Bring in a copy*. One readable text file with solves, best times, dailies, S puzzles, technique counts and, later, rated games.
- Bringing it in adds to what is there. A preview comes first, then undo until the next finished puzzle.
- **Nothing is counted twice.** 40 solves on the phone and 25 on the laptop make 65, even if you bring the phone's file in twice. Each device's counts stand under a random name in the file. That name is never sent anywhere.
- **Practice:** the file also counts how many practice rounds you finished for each technique. That count is new.
- **Lessons:** the app doesn't record what you have read. Opening a page doesn't show that you learned it, and a list of pages read feels like being watched. If the owner wants lessons in the file, I would add a "Read" tick that the player sets.
- Anyone can edit the file. That is fine, because nothing rests on it.

**The line to an account** is crossed when sudokui.app can tell that two devices are the same person. This never does.

### Training data

The rating needs no new data to start. New data could help with its three blind spots: people who give up, puzzles above SE 7.5 (only five have human times today), and app players. The obstacle is volume. At today's number of players, a switch in Settings would bring perhaps a few hundred useful games in its first year (assumed, not measured). That would teach us little.

**Step 1, a pilot where the app itself sends nothing.** About ten strong solvers play about ten games each, drawn from the app's 150 Hard, Unfair and Extreme S puzzles and some fifteen harder ones. Developer mode gets a button that copies their results as text. They read it and send it to us themselves. We will know who they are, so they first get a short text: what we keep, for how long, and how to have it deleted. In simulation, that teaches us as much about which techniques cost more than others as a hundred strangers would. It can't tell us how fast ordinary people are.

**At the same time:** write to the sites and researchers that already have thousands of times. And let the S puzzles have the "Send my time" button that dailies have. It sends one time, only when the player taps it. For the S puzzles that is new, so the privacy page must name it first.

**Step 2, only if the pilot delivers 100 games and ten people who want to go on:** a switch, **off by default**, called "Help measure hard puzzles".

- It covers numbered study puzzles only, never the player's own. A freshly made puzzle is unique, so sending it would work like a name tag.
- It sends two short messages per study puzzle. **The first:** the puzzle's number, and whether this is the device's first study puzzle this month. **The second:** the number; whether the player or chance chose the level; solved alone, helped or left; whether the app filled in notes; the time in 14 steps; and up to five moments when the player was stuck. If the player has a personal rating, the times are first adjusted on the device for their usual speed, and the message says so.
- No name, no ID, nothing that links two games. A list on the device shows every message word for word. What is sent can't be taken back, because nothing shows whose it was.
- The app asks once, after a hard puzzle. "Not now" means never again.
- The privacy page says plainly that while few have played a puzzle, one line in the figures is one person's game. One present promise there must be reworded: "The kind of help stays private."
- Results are published. A person makes any new version, at most one a year, and the rule for accepting it is published first.

**This replaces the owner's plan of 19 December,** where every solve without help would send the puzzle, the time, the input mode and the version, once approved. The daily's own sending stays as it is.

**Never:** accounts, tracking across games, data on without a yes, a rating that changes by itself.

Whether a yes stored only on the device is well enough documented, and what age limit applies, are questions for a lawyer or Datatilsynet. The pilot needs a simple answer first, step 2 a full one.

## 14. How it would be built

The engine is meant to be used by others, so it is a package first and a feature second.

**What "documented and easy to copy" means here**
- `src/rating/`: small files with no dependencies, importing nothing from the rest of the app. No code from HoDoKu, SE or any other grader.
- One parameter file with a version number. A new version is a new number, and old ratings keep theirs.
- The definition in section 8 as a public page, with test puzzles and every figure in between.
- A second implementation in Python, kept in the repo and compared on every change.
- The clean-room test from section 8.9, repeated whenever the definition changes.

| Step | What | Size | Waits for |
|---|---|---|---|
| 0 | The owner reads this, spars with other AIs, and decides section 15 | | |
| 1 | A correct record: in full games a hint you follow by hand counts as a hint, practice is counted apart, New game keeps the game you are in | S to M | Decisions 6 and 7 |
| 2 | Copy file: save, bring in, preview, undo, privacy page, five languages | M | Step 1 |
| 3 | The rating engine from scratch, with definition, tests, Python version and clean-room test | M | Decisions 1 to 5 |
| 4 | The SE module, already working in the lab copy, into the repo | S | Decision 10 |
| 5 | Ratings for all stored puzzles in a side file, and the info box | M | Steps 3 and 4 |
| 6 | The setting. HoDoKu stays the default | M | Step 5 |
| 7 | The letters to the data owners | S | Can go now |
| 8 | The pilot button in Developer mode, and "Send my time" on the S puzzles | S to M | Decisions 8 and 11, and the privacy text for the button |
| 9 | "Your rating", marked as a trial | M | Step 6, decisions 9 and 12, and the gate in section 11 |
| 10 | The study switch | L | The pilot, and the owner's approval of every word |
| 11 | sudokUI's rating as the default | L | The owner's bar: better than HoDoKu's score and SE's rating on unseen puzzles, **with the data published** |

S, M and L are relative sizes, not days.

Steps 1 to 6 change no stored score and no link, and they send nothing new. Step 2 adds a paragraph about the copy file to the privacy page.

## 15. Decisions for the owner

| # | Question | My recommendation |
|---|---|---|
| 1 | The model: the simple one, or the richer one with 36 technique kinds? | The simple one. The richer one orders hard puzzles 0.012 better on the open data, but needs about 30 exact technique definitions |
| 2 | The scale: 1,000 points for about twice the time, levels at 1,200, 1,600, 2,000 and 2,400? | Yes. The cost: 239 of the 451 dailies and 100 of the 250 S puzzles show another level name than today. Limits at 1,350, 1,800, 2,100 and 2,350 change fewer dailies and more S puzzles |
| 3 | HoDoKu and SE beside the number, not inside it? | Yes. Inside, they add 0.001 and 0.004. Beside it, they show what the number can't |
| 4 | The name: "sudokUI rating", or "sudokUI Elo"? | "sudokUI rating". The personal one can be explained as "works like a chess rating". Elo is a particular method, and experts will say this isn't it |
| 5 | The licence: MIT for our own engine, while the app stays GPL-3? | MIT. A standard spreads when anyone may use it, closed apps included. The HoDoKu port and the SE module keep their own licences and are not in the package |
| 6 | In a full game, a player reads a hint and then makes the move by hand. Should the record say they had help? | Yes. Practice doesn't change. Games already saved can't be corrected |
| 7 | New game keeps the puzzle you are in, and the copy file comes before the rating? | Yes to both. The first is the best reason to finish we have found. The second protects streaks that can be lost today |
| 8 | A pilot with ten strong solvers first, and later numbered study puzzles only, instead of the 19 December plan? | Yes. With today's few players a switch would teach us little, and a freshly made puzzle works like a name tag |
| 9 | First version: does the first hint end the rated part? | Yes. "A hint adds time" comes when step prices are checked |
| 10 | May the SE module go into the repo? It is LGPL code from the start, used under GPL-3 as LGPL allows | Yes. The info box needs it, and it matched the Java program on every valid puzzle |
| 11 | May the S puzzles get the dailies' "Send my time" button? | Yes. The gate for the personal rating needs times from our own players |
| 12 | Do you want the personal rating at all, knowing section 11's list of problems? | Yes, in Developer mode only, until the gate is passed and the yardstick is chosen |
| 13 | Compare with pencilmark and the other rivals first, or build this as an option now? | Build it as an option. Claim nothing beyond the sentence in section 5 until they are compared |
| 14 | The data can't be published yet, so your rule for making this the default is not met. Keep the rule? | Keep it. HoDoKu stays the default while we ask the data owners |

---

## Appendix A: test puzzles

Milliseconds for each part, then rounds, highest rung, work and rating. The app's generator made the first nine. The last three are famous and written down from memory.

| Puzzle | Digits | Rounds | Wall | Number of rounds | Highest rung | Work | Rating |
|---|---|---|---|---|---|---|---|
| `.9..2.8...1....2..5..781.....86...2..2.574.3..3...26.....937..1..9....7...1.5..9.` | 331138 | 0 | 0 | 0 | none | 331 | 1,050 |
| `.31.......6.8...79....1..2.2..361..8..4.2.6..3..548..2.2..7....49...3.6.......28.` | 441392 | 171112 | 0 | 1 | 0 | 613 | 1,420 |
| `..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..` | 393978 | 110612 | 487500 | 2 | 1 | 992 | 1,720 |
| `2.685...7.574.......4..73....2....1..8..1..3..3....5....85..1.......467.4...319.8` | 300107 | 99250 | 465000 | 2 | 1 | 864 | 1,630 |
| `9..1.......3..71...6.....3..2...96.5..8.2.4..7.46...1..4.....2...97..5.......5..9` | 869524 | 516612 | 1012500 | 2 | 1 | 2399 | 2,320 |
| `.....5.139...8...4...2..7..65.3.7...83.....97...6.8.35..4..9...1...4...876.8.....` | 759587 | 587362 | 922500 | 4 | 1 | 2269 | 2,280 |
| `.32..7...4..5..8....5.14.....7.4..1...3...5...8..6.9.....45.6....9..2..8...1..32.` | 1170659 | 2697898 | 1170000 | 11 | 1 | 5039 | 2,840 |
| `978...6.....2....8..6.7..3.1....8....59...84....5....9.8..1.2..4....2.....2...364` | 565320 | 639750 | 705000 | 3 | 2 | 1910 | 2,160 |
| `57..........4.3...2.3.951.86....13...9.....2...58....71.234.7.9...5.9..........13` | 484703 | 1727524 | 997500 | 5 | 3 | 3210 | 2,520 |
| AI Escargot, `1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..` | 115843 | 20310400 | 1620000 | 2 | 4 | 22046 | 3,900 |
| Golden Nugget, `.......39.....1..5..3.5.8....8.9...6.7...2...1..4.......9.8..5..2....6..4..7.....` | 134121 | 23425600 | 1815000 | 1 | 4 | 25375 | 4,000 |
| Probably Loki (mith, 2022), `57....9..........8.1.........168..4......28.9..2.9416.....2.....6.9.82.4...41.6..` | | | | | | | beyond this rating |

**The first steps of the worked puzzle (the third in the table).** Fixed form: `000000012000034005035000060000700050043018009720000100000902800059087030200000007`. r7c5 means row 7, column 5 of the fixed form, and digits are the renamed ones.

| Solver 1 | Open cells | Digits in view | Weight | Milliseconds | Generator | u | Places |
|---|---|---|---|---|---|---|---|
| | 53 | 9 | 21 | 7571 | 48271 | 13 | r7c5 = 5 |
| | 52 | 8 | 20 | 7800 | 182605794 | 14 | r8c7 = 2 |
| | 51 | 8 | 20 | 7650 | 1291394886 | 6 | r4c5 = 2 |
| | 50 | 8 | 20 | 7500 | 1914720637 | 17 | r9c7 = 5 |

After the first stretch (53 to 27 open cells) all 100 solvers have used 34532615 milliseconds, and the generator stands at 268660963. The rounds then begin with 68 and 65 marks.

**Famous puzzles** (grids and names from memory; the ratings above 3,000 are estimates, see section 6)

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

## Appendix B: thirteen games, for checking the personal rating

| Game | Puzzle | Minutes | How | Pace after | Speed | Hardest alone | Shown |
|---|---|---|---|---|---|---|---|
| 1 | 1,050 | 15 | alone | -0.0330 | 1,070 | 1,050 | |
| 2 | 1,430 | 22 | alone | -0.1086 | 990 | 1,430 | |
| 3 | 1,210 | 13 | alone | 0.0129 | 1,110 | 1,430 | |
| 4 | 1,720 | 12 | hint | -0.0086 | 1,090 | 1,430 | |
| 5 | 1,630 | 24 | alone | -0.0395 | 1,060 | 1,630 | |
| 6 | 1,380 | 16 | alone | 0.0018 | 1,100 | 1,630 | 1,100 |
| 7 | 1,840 | 31 | hint | -0.1181 | 980 | 1,630 | 980 |
| 8 | 1,720 | 21 | alone | -0.0791 | 1,020 | 1,720 | 1,020 |
| 9 | 2,030 | 26 | alone | -0.0503 | 1,050 | 2,030 | 1,050 |
| 10 | 1,500 | 40 | alone | -0.1638 | 940 | 2,030 | 940 |
| 11 | 1,050 | 120 | alone | -0.3041 | 800 | 2,030 | 800 |
| 12 | 2,400 | 3 | alone | -0.1771 | 920 | 2,400 | 920 |
| 13 | 1,200 | 240 | hint | -0.2757 | 820 | 2,400 | 820 |

The first ten games played three times in a row end at a pace of -0.1769, shown as 920. That tests the floor of 1/20.

## Appendix C: sources

| What | Where |
|---|---|
| UK times | sudoku.org.uk, from the GitHub project `BloomTech-Labs/omega2020-ds`. The figures belong to the site, so **the table isn't published here**. This document holds results only, and none of the site's puzzles |
| Chinese times | Wang and others, *A Dataset of Sudoku Puzzles with Difficulty Metrics Experienced by Human Players*, IEEE Access 2024. Data in `synnwang/sudoku_dataset_difficulty`, CC0 |
| Earlier work | Pelánek, *Difficulty Rating of Sudoku Puzzles by a Computational Model*, 2011, and arXiv 1403.7373. I know them from search extracts and have not read them in full |
| HoDoKu | Version 2.2, through this repo's exact port (`src/rater/`) |
| Sudoku Explainer | 1.2.1's rules, run through SukakuExplainer 1.18.1. The original 1.2.1 program was not run |
| Rivals, not yet tested | `silly-puppyy/pencilmark` (MIT), `jkomoros/sudoku`, Andrew Stuart's grader at sudokuwiki.org |
| Data worth asking for | sudoku.org.uk (puzzles from 2020 to 2026 would make a fresh exam), Radek Pelánek (move-by-move records), fed-sudoku.eu (2.6 million solves, by pencilmark's count) |
