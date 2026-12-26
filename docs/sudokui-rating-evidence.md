# The sudokUI rating: the evidence

24 December 2026. The overview is [sudokui-rating.md](sudokui-rating.md), the exact recipe is [sudokui-rating-definition.md](sudokui-rating-definition.md).

Everything here is about version 1.0 of the model, the one in the definition. Two things have changed since the exam. The price of a trial within a trial went from 8 to 32, and no puzzle that people have been timed on needs one. And the imaginary solvers get their luck in a new way. The exam was scored once with the older rule, 100 solvers and a random generator. The new rule was chosen for other reasons, on open data. All figures about people's times in sections 1 to 6 and 8 were run again with it. No rank correlation moved by more than about 0.005, and no share of pairs in sections 2 and 5 by more than 0.3 points. On the exam puzzles that is a second look. "I" is Claude, an AI. Astra is an AI from another company that reviewed this proposal twice and repeated most of the tests with its own code.

**Words**

| Word | Meaning |
|---|---|
| Version 1 and version 1.0 | *Version 1* is the first text of this proposal. *Version 1.0* is the rating itself, as it stands in the definition |
| Open puzzles | 3,488 UK puzzles that the model was built on |
| Exam puzzles | 1,588 UK puzzles, set aside before any of the rating's numbers were fitted, and scored once for version 1 |
| Second look | A test on the exam puzzles after that. It is real evidence, but not a fresh exam |
| Hard and above | HoDoKu calls the puzzle Hard, Unfair or Extreme |
| Rank correlation | How well two orderings agree: 1 is perfect, 0 is chance |
| [a, b] | A 95% interval: how far chance could move the figure |

## 1. The data

| | sudoku.org.uk | Cloud Sudoku (Chinese app) |
|---|---|---|
| Puzzles | 5,076 dailies, 2006 to January 2020 | 1,533 |
| People per puzzle | median 563 | 10 to 43 |
| Beyond singles | 2,265 | 138 |
| Hard and above | 1,492 | 79 |
| Time | reported by the solver in bands, averaged by the site | measured by the app |
| Source | collected by a student project on GitHub | published by the researchers, CC0 |

The UK figures belong to the site, so the table isn't published here, nor any of its puzzles.

## 2. The clearest test: same grade, same weekday, close in time

Take two exam puzzles that the site printed with the same grade, on the same weekday, at most 91 days apart. Which one took people longer? Astra proposed this test and wrote it down before seeing the results. It needs no adjustment of the times. With the older random luck my own code gave Astra's figures for this rating, 80.9% and 80.2%. The table shows version 1.0.

| Share of pairs put in the right order | All grades | Both Hard or above |
|---|---|---|
| **This rating** | **81.0%** [79.3, 82.7] | **80.3%** [76.1, 84.0] |
| **This rating, its numbers learned from the Chinese app only** | **79.9%** [78.1, 81.6] | **79.8%** [75.6, 83.6] |
| pencilmark 1.4.0 (reported by Astra, not run by me) | 77.6% | 70.8% |
| Sudoku Explainer's rating | 64.9% [62.8, 66.9] | 53.7% [48.9, 58.3] |
| HoDoKu's score | 64.1% [61.9, 66.4] | 65.3% [60.5, 69.9] |
| Pairs | 6,403 | 1,440 |

A coin gets 50%. A tie counts as half right. Many pairs took the same number of minutes, so nobody can score above 93.5% and 95.8%. This is a second look.

**The second row matters most.** The rating was built partly on puzzles from this same site, so it could have a home advantage. To take that away I threw out its three fitted numbers and learned them again from the Chinese app alone, with no UK puzzle involved. The home advantage of those numbers turns out to be 1.1 percentage points [0.2, 2.1]. It isn't small everywhere: on the Tough grade the rank correlation falls from 0.75 to 0.69. And the Chinese app chooses other numbers than ours: 8 to 1, 23.6 and 11.2, where we have 3 to 1, 80 and 7.5. With 3 to 1 held fixed it gives 69 and 4.8, which is closer.

- With those numbers the rating still beats HoDoKu's score by 15.8 points [13.1, 18.4] and Sudoku Explainer's rating by 15.0 [12.7, 17.4].
- None of the site's 5,076 puzzles was used for them, so all can serve as a test: 79.8% [79.1, 80.5] of 65,325 pairs, and 80.4% [78.9, 81.8] on Hard and above.
- Against pencilmark, the lead on hard puzzles is large, and over all grades it is small but clear of zero. Astra has worked out the paired intervals. They are in the table below.
- It works in the other direction too. Numbers learned from the site's 1,038 open puzzles up to April 2010 come out almost exactly as ours (3 to 1, 76 and 7.6), and score 0.68 on the Chinese app. Learned from all 3,488 open puzzles they come out as 2 to 1, 114 and 5.5, and score 0.66. Astra reports 0.63 for pencilmark there.

**Our lead over pencilmark, by Astra's count.** The same test, with both ratings scored on the same pairs. "Learned elsewhere" is our second row above. Astra ran pencilmark 1.4.0, and I have not.

| Pairs | Number | Learned elsewhere: ours, pencilmark | Lead | Version 1.0: lead |
|---|---|---|---|---|
| All grades | 6,403 | 79.9%, 77.6% | 2.3 [0.5, 4.1] | 3.4 [1.7, 5.2] |
| Both Hard or above | 1,440 | 79.8%, 70.8% | 9.0 [4.7, 13.6] | 9.6 [5.2, 14.1] |
| All other pairs | 4,963 | | 0.3 [-1.6, 2.2] | |

- **The whole lead comes from the hard pairs,** and 1,400 of the 1,440 have the printed grade Diabolical. On everything else the two are level.
- pencilmark shows its rating rounded. Against its unrounded number the lead over all grades is 1.8 [0.0, 3.7], and on hard pairs 8.8 [4.4, 13.4].
- Version 1.0 leads the strongest *fitted* rival by 3.7 [1.9, 5.5] over all grades, and by 0.6 [-2.6, 3.9] on hard pairs. The second is no demonstrated lead.
- Both websites influenced the design of our model. These figures are from one of them.

**What this doesn't remove.** The *shape* of the model (digits in view, crowding, the first wall) was chosen with both sites in view. I tried ten shapes on the Chinese app alone. The proposed one came out best there too, but only just. That matters, because the shape is worth a lot. With numbers from the Chinese app, the ten shapes put from 71% to 80% of the hard UK pairs in the right order. The one without crowding and without the wall gets 71%, the same as pencilmark. So on hard puzzles the lead comes from the shape. **We have no test on a site the model has never seen.**

### Two puzzles with the same hardest step

Added on 25 December 2026, for the public article. The owner likes HoDoKu's score for how well it tells a long, tedious puzzle from a short one. Is that so? A rating of the hardest step alone can't see it, so this is the place to look. The rule was written before the result: pairs as above, but both puzzles have the same SE rating. HoDoKu's score was never fitted to these times, so all 5,076 puzzles can be used. Our row uses the numbers learned from the Chinese app.

| Share of pairs put in the right order | All with the same SE rating | Beyond singles | Both Hard or above |
|---|---|---|---|
| HoDoKu's score | 62.4% [60.9, 63.8] | 62.2% [59.5, 65.2] | 64.8% [61.5, 68.4] |
| The number of steps in HoDoKu's solution | 61.8% [60.5, 63.1] | 66.9% [64.4, 69.5] | 69.3% [66.2, 72.2] |
| This rating | 75.6% [74.3, 76.8] | 76.2% [73.8, 78.7] | 79.3% [76.6, 82.2] |
| SE's rating | 50%, by the rule | 50% | 50% |
| Pairs | 19,473 | 3,995 | 2,624 |

So yes, it sees something real that the hardest step alone doesn't tell. But "really good" would be too much to say. Just counting the steps does as well, and on hard puzzles better. The test is about time. Nobody has asked people whether a puzzle felt tedious.

## 3. The exam

The rules were written before anything was fitted to the UK times. The exam puzzles were locked away by a fixed rule. Three agents each built a model on the rest, and a judge built a fourth, simpler one from what the three had in common. It was locked, and rated the exam once. This table shows that one look, with the older random luck:

| Test on the exam puzzles | This rating | Rival | Lead |
|---|---|---|---|
| Hard and above, against HoDoKu's score | 0.819 | 0.533 | +0.285 [0.225, 0.351] |
| Hard and above, against SE's rating | 0.819 | 0.281 | +0.537 [0.452, 0.622] |
| Average of the four grades, against HoDoKu's score | 0.793 | 0.409 | +0.384 [0.336, 0.433] |
| Average of the four grades, against SE's rating | 0.793 | 0.475 | +0.318 [0.278, 0.358] |

All four had to pass before we could say "better", and all four did. Version 1.0, as a second look, gets the same 0.819 and 0.793, with leads of 0.285 [0.225, 0.350], 0.537 [0.452, 0.622], 0.384 [0.335, 0.433] and 0.318 [0.277, 0.357]. These are rank correlations with average solving time, adjusted because the site's crowd got faster in 2006 and 2007. Astra asked us to show what the adjustment does. On the raw minutes, Hard and above gives 0.67 for this rating, 0.45 for HoDoKu's score and 0.24 for SE's rating. All three are lower, and the order is the same.

Astra didn't have our program for the adjustment. It tried recipes until our published figures came out, and then got every figure.

| Grade printed by the site | Puzzles | This rating | HoDoKu | SE |
|---|---|---|---|---|
| Gentle | 236 | 0.79 | 0.26 | 0.61 |
| Moderate | 677 | 0.83 | 0.39 | 0.55 |
| Tough | 237 | 0.75 | 0.50 | 0.54 |
| Diabolical | 438 | 0.80 | 0.49 | 0.20 |
| All together (the grade label alone gets 0.90) | 1,588 | 0.95 | 0.86 | 0.87 |

**Are these cuts unfair to the rivals?** Partly. "Hard and above" is picked by HoDoKu's level, which narrows HoDoKu's own range. Here are cuts that don't lean that way, made after the exam. The last two are picked by SE's rating instead:

| Exam puzzles | Number | This rating | HoDoKu's score | SE's rating |
|---|---|---|---|---|
| Need more than singles | 704 | 0.87 | 0.73 | 0.66 |
| SE 4.2 and up | 439 | 0.82 | 0.54 | 0.29 |
| SE 6.6 and up | 273 | 0.80 | 0.47 | 0.17 |

**Extreme puzzles.** The exam has only 30, too few to settle anything. With the numbers from the Chinese app, all 85 on the UK site can be used, though 55 of them were open puzzles when the form of the model was chosen: 0.64, against 0.07 for HoDoKu's score and 0.34 for SE's rating. The lead over HoDoKu is 0.57 [0.32, 0.81].

**The Chinese app** helped to build the model, so this is not a clean test:

| Cloud Sudoku | Puzzles | This rating | HoDoKu | SE |
|---|---|---|---|---|
| All | 1,533 | 0.68 | 0.33 | 0.57 |
| Beyond singles | 138 | 0.57 | 0.36 | 0.29 |
| Hard and above | 79 | 0.64 | 0.51 | 0.35 |

It isn't best everywhere. On the app's 59 Medium puzzles pencilmark orders people's times better (0.67 against 0.50, Astra reports). On its 16 Unfair and Extreme puzzles HoDoKu's score does better than ours, though that is within chance.

## 4. What attackers found

- **The result holds.** A second agent recomputed everything from the raw files. It holds in all 14 time periods, for every size of crowd and on every weekday, and no exam puzzle is a turned or relabelled copy of an open one.
- **It is a win over published numbers, not over what the programs know.** The strongest rival we could build uses HoDoKu's and SE's full step lists, the order of the steps and flexible fitting to the same UK times. Against it the lead on hard puzzles is 0.036 [0.010, 0.064]. On the pairs of section 2 this rival gets 77.4% of all and 79.7% of the hard ones. Our lead there is 3.7 points [1.8, 5.4] over all grades, but only 0.6 [-2.7, 4.0] on hard pairs, which is a tie. In rank correlation there is no lead on Tough, nor on Unfair and Extreme.
- Most of the lead on hard puzzles comes from two ideas: crowding, and the first wall. Give HoDoKu's own steps those two and they reach 0.70, or 0.74 when their prices are fitted on hard puzzles alone.
- **Three disclosures.** After the exam puzzles were set aside, an agent working on the personal rating used the times of 350 puzzles, 94 of them exam puzzles, to study an earlier prototype. The builders had read a report with HoDoKu's and SE's correlations on all 5,076 puzzles. And an agent on another topic printed two rows of the full table, one of them an exam puzzle. No path from any of these into the model was found.

## 5. What a gap in points means

> For the UK solvers we can measure best, 1,000 points more means about twice the time from an easy puzzle to a hard one, but only about one and a half times between two hard puzzles, or two puzzles of the same printed grade.

Version 1 said "about twice" in its short answer. That was too simple, and Astra was right to object.

| Time factor for 1,000 points more, UK site | Open puzzles | Exam puzzles |
|---|---|---|
| All puzzles together | 1.98 [1.96, 1.99] | 1.97 [1.95, 1.99] |
| Two puzzles of the same printed grade | 1.56 [1.54, 1.58] | 1.55 [1.52, 1.58] |
| Hard and above | 1.55 [1.52, 1.58] | 1.52 [1.48, 1.57] |

**Why two numbers?** Inside a grade the factor stays between 1.45 and 1.7 all the way up. On top of that comes a step from grade to grade: at the same rating, a puzzle printed as Diabolical takes people about 26% longer than one printed as Moderate. Take the steps away, and the factor for all puzzles falls to about 1.6. Either the rating misses something in the puzzle, or the printed grade itself slows people down. Both probably play a part. A blind trial, where people don't see the grade, would settle it.

**What people actually took**

| Rating, give or take 100 | UK solvers: median (middle 80% of puzzles) | Chinese app |
|---|---|---|
| 1,000 | 14 minutes (13 to 16) | 5.4 (4 to 8) |
| 1,500 | 19 (17 to 23) | 9 (6 to 15) |
| 2,000 | 29 (26 to 32) | 14 (10 to 24), only 13 puzzles |
| 2,500 | 35 (32 to 40) | too few |
| 2,700 | 37 (35 to 44), only 24 puzzles | none |

These are averages over many people who finished. One person can be far away. Above about 2,700 there is almost no human time behind the number.

**How small a gap means something.** Of two exam puzzles, both Hard or above, the one rated higher also took people longer in this share of pairs:

| Gap in points | under 50 | 50 to 99 | 100 to 199 | 200 to 299 | 300 to 399 | 400 to 599 |
|---|---|---|---|---|---|---|
| Right order | 54% | 61% | 73% | 84% | 92% | 97% |

## 6. What each part is worth

The score is the average of six rank correlations on the open data: the four grades, Hard and above, and the Chinese app. The rest of the model was fitted again each time. All in: 0.777.

| Taken out | Score | Where it hurts |
|---|---|---|
| Working the grid and the wall, so digits only | 0.600 | everything beyond singles |
| The first wall | 0.732 | Tough drops from 0.75 to 0.54 |
| Crowding, in the price of working the grid | 0.754 | Diabolical |
| Open cells, in the price of a digit | 0.760 | the easiest puzzles |
| Box digits easier than others | 0.759 | Chinese app data |

**Is the first wall real?** As a predictor, yes, mostly in one place. Without it Tough falls from 0.75 to 0.57 on the exam puzzles, but Hard and above only from 0.82 to 0.81, and on the Chinese app's 79 hard puzzles it makes no clear difference. So the charge separates puzzles that hit a wall from those that don't. It says little about which of two walls is worse.

## 7. What was tried and dropped

**HoDoKu and SE, weighted together.** This was the owner's first idea.

| Rating | Score |
|---|---|
| HoDoKu alone | 0.42 |
| SE alone | 0.46 |
| The best weighting of the two | 0.54 to 0.57 |
| Both ratings plus both step lists, every step priced again by how full the grid was | 0.69 |
| **This model** | **0.78** |
| This kind of model plus SE, or plus HoDoKu | +0.004, +0.001 |

Combining the two does beat each of them. But once a model counts the search itself, the two ratings have almost nothing left to add. Their full step lists do know something more. Averaged with the strongest fitted rival of section 4, this rating goes from 0.793 to 0.807 on the four grades of the exam, a gain of 0.014 [0.003, 0.026]. Most of it is on Tough, from 0.75 to 0.79. A recipe that includes two whole programs can't be printed on a few pages, so I left it at that. HoDoKu's score can also change when a puzzle is turned or relabelled (114 of 181 generated puzzles). This rating must not do that. So both stand **beside** the number and count nothing in it.

**A version without imaginary solvers,** which works with averages only, loses 0.015 to 0.028. **A price per technique,** 36 of them fitted, gives 0.785 on the data it was fitted to. A simpler price list with five fitted numbers gives 0.784, also on the data it was fitted to.

**The rematch: one find at a time.** Real people don't clear a whole round of eliminations at once. They find one thing, use it, and look again. With ten ways forward a stop is short, and with one it is long. Astra called an engine built that way the most valuable challenger, so I built the core of it and gave it a fair fight. I did not build the rest: how fast familiar patterns are noticed, the slowest routes, the hardest stop nobody can avoid, and a separate chance of finishing. The rule was written down first. A challenger replaces the engine only if it leads on the exam's hard puzzles with an interval above 0, gains at least 0.01 on average, loses more than 0.01 nowhere, gives turned copies the same number, and can be defined on a page or two.

- **The rich one** knows 36 named techniques and takes one find at a time.
- **The light one** uses this engine's own five rungs, one find at a time. Finds that remove the same pencil marks count as one way forward, and the price of a stop is divided by the number of ways.

| Second look at the exam puzzles | Puzzles | This engine | Rich minus this | Light minus this |
|---|---|---|---|---|
| Gentle | 236 | 0.79 | +0.012 [0.002, 0.024] | 0 |
| Moderate | 677 | 0.83 | +0.007 [0.001, 0.013] | +0.001 [0.000, 0.003] |
| Tough | 237 | 0.75 | +0.001 [-0.032, 0.032] | +0.031 [0.005, 0.058] |
| Diabolical | 438 | 0.80 | +0.005 [-0.014, 0.024] | +0.021 [0.004, 0.038] |
| **Hard and above** | 450 | **0.82** | -0.005 [-0.021, 0.011] | -0.002 [-0.017, 0.013] |
| Chinese app (open data) | 1,533 | 0.68 | -0.001 [-0.006, 0.003] | 0.000 [-0.001, 0.000] |
| **Mean of the six** | | 0.778 | +0.003 [-0.005, 0.011] | +0.009 [0.002, 0.016] |

**Neither passes, so the engine stays.** That is not proof that they are no better. The protocol said beforehand that a true lead of 0.012 on hard puzzles would pass only about one time in three. The light one also came close on the average, with 0.009 where 0.01 was needed. The table uses this engine as it took the exam, with the older random luck. Against version 1.0 the verdict is the same. On the open data the rich one had looked 0.011 better on hard puzzles. That lead did not repeat. Version 1 of this proposal said: "If the last hundredth matters more than simplicity, that is the one to choose." That sentence was wrong.

What we learned:

- **Astra is right that ways forward matter, where simple eliminations are enough.** On those 249 puzzles the light one goes from 0.70 to 0.75, a gain of 0.049 [0.018, 0.083]. That split was made after seeing the result.
- Where harder patterns are needed, counting ways adds nothing we can measure.
- It takes both changes. One find at a time without counting ways is worse than this engine, and counting ways on whole rounds hardly helps.
- It doesn't repair the very top. It doesn't settle "one unfair step against five middling ones" either. Over all such generated pairs it puts the one unfair step on top in 29%, and this engine does so in 30%. (Section 8 counts only comparable pairs, so its figure is another one.)

**The light one is the named challenger.** It is frozen now ([its definition](sudokui-rating-next.md#7-the-named-challenger)) and will be scored beside this engine on the first new data. A true lead of 0.01 on hard puzzles needs about 2,100 new timed hard puzzles to show with 80% certainty.

## 8. Where it fails, and what we don't know

1. **The very hardest puzzles are guesswork.** See "How far the number can be trusted" in the [overview](sudokui-rating.md). The price of a trial may also be too low. The 7 UK puzzles that need one fit a price of about 9 best [3.7, 16], where we have 4. Seven puzzles are too few to settle it.
2. **Time is not the same as giving up.** Everyone we have times for finished. See [the testing plan](sudokui-rating-next.md), section 5.
3. **Five middling steps still often beat one unfair step.** They do in 63% of comparable generated pairs (HoDoKu's score: practically always; SE: 21%). On the UK site the five steps really took longer in 78% of 92 comparable pairs [59, 94]. That rests on 23 puzzles with one unfair step, and only on people who finished.
4. **Triples cost too much, and I don't have a better price.** A naked triple triggers the same first wall as a chain. `62.8...9...9..6.1......27....3....2..1....3.7.9.4....6.5..4.2..7...23..4.........` is rated 2,390, and the only thing it needs beyond pairs is one easy triple. Priced like pairs, but looked for after them, it would be 2,000. On the 15 puzzles people have solved that need a triple and never a chain, people were 9% faster than the line with today's price and 12% slower with the cheap one. The truth is in between, and 15 puzzles can't fix it.
5. **The number is about time, not technique.** `.4.2....6...46..82.....1.5.9....71...65........8.3.92..5...4.....6....9....6.2..1` needs only singles and is rated 1,940. Among generated puzzles this is rare: 22 of 1,212 singles-only puzzles reach 1,600.
6. **Unusual patterns are priced by stand-ins.** The model knows no swordfish, unique rectangle, XYZ-Wing or almost locked set. A longer chain or a trial takes their place. Knowing the pattern would lower the work by 18% in the typical case and 33% at worst in 150 such puzzles; a reviewer found one at 37%, about 320 points. So the app must never print the model's own name for a step. The name comes from the app's hint engine.
7. **Some digits may be too cheap for app players:** those you find only because every other digit is ruled out for the cell. Chinese players took 19% longer than the line on such puzzles, UK solvers 6%.
8. **About 925 variants were scored on the open puzzles** before version 1, and 41 more for the rematch. The exam protects against that, but it is now spent.
9. **The UK data can't be republished.** They belong to the site, and permission has not been obtained. The site may also be gone: a forum thread says it has been down since about June 2026.
10. **Not yet met head to head:** Alex Komoroske's open-source rater, which says it is built on over 800,000 solves, and Andrew Stuart's grader, which does better than HoDoKu's score and SE's rating in pencilmark's published tests. We are not the first to fit a rating to human times either: Pelánek did it in 2011, and Wang, Wang and Sun in 2012.

## 9. The strongest true sentence today

> On 1,588 daily puzzles from sudoku.org.uk, set aside before the rating's numbers were fitted, sudokUI's rating ordered puzzles by their solvers' average reported time better than HoDoKu's score and Sudoku Explainer's rating (version 1.2.1's rules) did. With its three fitted numbers learned from another site, it still did. The form of the model was chosen with other puzzles from both sites in view.

Not allowed yet: "best in the world", "better than pencilmark" without "in Astra's test on one website", and anything about giving up.

## 10. Sources

| What | Where |
|---|---|
| UK times | sudoku.org.uk, from the GitHub project `BloomTech-Labs/omega2020-ds`. This document holds results only, and none of the site's puzzles |
| Chinese times | Wang and others, *A Dataset of Sudoku Puzzles with Difficulty Metrics Experienced by Human Players*, IEEE Access 2024. Data in `synnwang/sudoku_dataset_difficulty`, CC0 |
| Earlier work | Pelánek, *Difficulty Rating of Sudoku Puzzles by a Computational Model*, 2011, and arXiv 1403.7373. Known from search extracts, not read in full. His measures "refutation" (how many simple steps prove the wrong digits wrong) and "dependency" (how many next steps are open) were tested on average solving time, not on giving up |
| A "Richter scale" for sudoku | Ercsey-Ravasz and Toroczkai, 2012. It measures how hard a puzzle is for one computer search method. It was compared with printed difficulty labels, not with people's times |
| HoDoKu | Version 2.2, through this repo's exact port (`src/rater/`) |
| Sudoku Explainer | 1.2.1's rules, run through SukakuExplainer 1.18.1. The original 1.2.1 program was not run |
| pencilmark 1.4.0 | `silly-puppyy/pencilmark`, MIT. Run by Astra in its "standard human" mode |
| Not yet tested | `jkomoros/sudoku`, Andrew Stuart's grader at sudokuwiki.org. Astra also names Denis Berthier's classes and gsf's rating |
