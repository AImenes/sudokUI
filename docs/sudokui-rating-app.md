# The sudokUI rating in the app

25 December 2026. The overview is [sudokui-rating.md](sudokui-rating.md).

| Section | Status |
|---|---|
| 1. The setting and the card, and 2. The answers | **In the app,** except what section 1 lists as not built |
| 3. Your rating | **In the app** since 25 December 2026, except what the end of the section lists |
| 4. New game keeps the puzzle you are in | **In the app** |
| 5. A copy of your history | The rating's own copy is **in the app** (section 3). The rest is **not built** |
| 6. What the app sends | **In the app.** The change to dailies is made |
| 8. An article, and all three ratings in the public checker | **Not built.** After the personal rating |

"In simulation" means made-up players. Nobody real has been rated yet.

## 1. The setting changes the number you see

Settings, Playing, has one choice, **Puzzle rating**: *HoDoKu* (the default) or *sudokUI*. The name says "puzzle", because the player's own rating is another thing (section 3). Ours is marked as a preview until the gate in [the testing plan](sudokui-rating-next.md), section 4, is passed. With sudokUI chosen, our number takes HoDoKu's place in the header, in the title of the browser tab and in the line you see when you win. Where the header has no room for the name, HoDoKu's number carries a hand-drawn H and ours stands plain, as the header already begins with our logo. The owner chose both on 24 December 2026. The H is drawn from scratch after the lettering of HoDoKu's logo (`src/ui/HodokuMark.tsx`). Every rating is written as one number, without a comma, dot or space, in all languages. In Import it stands under HoDoKu's.

**The card** is at the top of the last tab in Learn, where a tap on the header's number leads. With HoDoKu chosen it shows HoDoKu's rating alone, as it always has, and nothing of ours is worked out. With sudokUI chosen our number leads, with what it is made of, and the same puzzle's numbers in two other systems stand small under it: the SE rating and HoDoKu's. The owner decided this on 24 December 2026: only our number while you play, and the others for reference when you tap it, for players who know those scales. HoDoKu's dial and its picture to save are in the card only when HoDoKu is chosen.

| Never changes with the setting |
|---|
| The level names Easy, Medium, Hard, Unfair and Extreme. They stay HoDoKu's |
| New game's levels, Surprise me and Aim for a rating |
| The numbers and the order of the S puzzles |
| Best times and records per level, streaks, technique records |
| Links, share texts, pictures, and what the app sends. They keep HoDoKu's number. HoDoKu's name now stands beside it under a shared picture, on the Advent doors and in the line you share for a daily or a door |
| Saved games, and the public page that rates any sudoku. Its checker gives only HoDoKu's rating until ours has passed its test. The separate [illustration](https://sudokui.app/sudoku-difficulty-rating/#sudokui) below it uses two fixed examples and leaves the reader's input alone |
| Which steps Hints and Steps show |
| Notices, and the question which game to keep. Where they have to tell two games of one level apart, they do it by HoDoKu's number, under its name |

**Why the names stay.** If they followed our number, 99 of the 250 S puzzles and 239 of the 451 dailies would get another name, and sorting S by our number would move 242 of its 250 puzzles. A preference must not rearrange what someone has already played.

So the header can say "1730 · Hard", and the two say different things: the level says mostly what kind of steps the puzzle needs, and the number says how much work it is. They agree on the whole and differ on single puzzles:

| HoDoKu's level (50 S puzzles each) | Our number: lowest | Middle | Highest |
|---|---|---|---|
| Easy | 730 | 960 | 1660 |
| Medium | 1270 | 1500 | 2010 |
| Hard | 1520 | 1850 | 2420 |
| Unfair | 1510 | 2030 | 2660 |
| Extreme | 1940 | 2280 | 2640 |

- The small gauge in the header belongs to HoDoKu's score, so it is hidden while our number is shown.
- "Hide difficulty while playing" hides every rating and the level, and none of ours is even worked out. Once the puzzle is solved, the number and the card are there. The doors of the Advent calendar keep theirs to themselves too, until each is solved.
- "Aim for a rating" works on HoDoKu's scale whatever you choose. While our number is shown, it says so. So does the list of levels in New game, where "Nightmare, above 3000" would otherwise seem to promise 3000 of ours.
- Developer mode used to show an older sudokUI figure and subtract HoDoKu's score from it. That figure is a sum of step prices, not this rating. It is now called "path cost", and the subtraction is gone.

**The worked example** on the public page shows two puzzles that differ by one given: 1730 with it missing, 780 with it there. Their numbers and shares are fixed text, held to the engine by `tests/ratingGuide.test.ts`. The first bar compares all the work of the two, and the others divide up the work of one. No text says any more that 500 points is twice the work. The formula is 500 x log2(1 + work / 100), so 500 points is about 2.5 times the work at 780, 2.1 times at 1730, and close to twice only near the top.

### What the header and the card show

| | Header | Card |
|---|---|---|
| Ordinary puzzle | 1730 | 1730 |
| Estimate below 3000 | ~1990 | about 1990 |
| 3000 or more | 3000+ | 3000+, and "Show the experimental score", which gives about 3900 |
| Beyond this rating | — | Beyond this rating, with the reason |
| A full grid | — | Every cell is filled, so there is nothing to rate |
| Being worked out | … | Working it out… |
| Didn't finish in 20 seconds, or failed | — | Not worked out this time. Try again |

Every estimate has this line under it: "Experimental score. Few puzzles this hard have human timing data."

```
sudokUI 1730                     Preview

Placing digits                      40%
Locked candidates and pairs          6%
Harder steps                        54%

About the sudokUI rating
----------------------------------------
Other ratings, for reference

SE 4.2
Rates the hardest step alone, from 1.0 to about 12.

Hard · HoDoKu 862
Adds up a price for every step of a solution.
The levels come from this rating.
```

- **None of these numbers goes into another.** They answer different questions, and the card says in a line what each one measures.
- **SE** is Sudoku Explainer's rating, which many players know from forums. It is worked out while the card is open, in a worker of its own. Most puzzles take a few milliseconds. The hardest known ones take most of a minute, so after 6 seconds it stops and says "at least 11.3". It says "SE" and not the program's full name, because of the owner's rule of 9 December that the app names no other service. The credits are in the repository's README. More in [se-rating.md](se-rating.md).
- **The three shares** say what the work is made of. The first wall is among the harder steps. They stay hidden with the experimental score until you ask for it.
- **The rating is worked out on the device,** in a background worker of its own, and only while something on the screen needs it. With HoDoKu chosen, no rating of ours is worked out and no worker is started.

**Not built yet:**

- **"Harder than 38% of our puzzles",** against a fixed set of 2,500 puzzles from New game, 500 at each of HoDoKu's five levels. Puzzles with the same rating count half. The line has to say that it is about our puzzles, not about people. The set must first be made, dated and published.
- **The hardest step by name.** It would come from the app's own solution, never from the recipe. It would be hidden until you ask, and asking counts as help during a game.

## 2. Every answer the rating can give

An answer has a status and a version number. Only "rated" carries a number.

| Status | Meaning | What the player sees | Kept for this visit? |
|---|---|---|---|
| Rated | One solution, and the recipe finished | The number | Yes |
| Already solved | The grid is full and correct | "—" in the header. The card says that there is nothing to rate | Yes |
| Not valid | Not 81 cells, a strange sign, or the same digit twice in a row, column or box | The app never asks. Import says what is wrong | Yes |
| No solution | Breaks no rule so far, but can't be finished | The app never asks. Import says so | Yes |
| Several solutions | More than one way to finish | The app never asks. Import says so | Yes |
| Beyond this rating | One solution, but the recipe can't finish it | "Beyond this rating" in the card, "—" in the header | Yes |
| Cancelled | The player moved on | Nothing | No |
| Timed out, or failed | The device didn't finish within 20 seconds | "Not worked out this time. Try again" | No |

- The checks run in this order: signs, clashes, full grid, number of solutions, rating.
- The last two say something about this attempt, not about the puzzle. A timeout must never turn into "beyond this rating".
- The work runs in a background worker that can be cancelled. If the player opens another puzzle, only the newest request may answer.
- While we wait, the header shows "…". HoDoKu's number is never shown under our name.
- An attempt that failed because the app was offline is tried again by itself when the net is back.

This also rules out two faults in our older lab programs. They give a finished grid the rating 0 and the name Easy, and they call a grid with two equal digits in a row "no solution".

## 3. Your rating

**In the app.** It is called *Your rating*. It belongs to sudokUI's rating, and it is inspired by chess and climbing: a number that follows what you do, and lists of your best.

```
Your rating
Strategist                          about 1850
=======------------------------
150 points to Expert
Roughly how hard a puzzle you can manage.

The nine titles
1 Novice      2 Apprentice   3 Scout
4 Knight      5 Tactician    6 STRATEGIST
7 Expert      8 Master       9 Grandmaster

Your best five
Without help   Average 2156    3000 · 2400 · 2030 · 1720 · 1630
With help      3 of 5          1880 · 1800 · 1250
```

- **One setting, Personal rating,** in Settings, Playing, right under Puzzle rating. It is on by default. With HoDoKu's rating chosen it rests, greyed out, because it is made of our numbers. The owner decided both on 25 December 2026: a player must also be free to do without it, if it starts to feel like a contest.
- **Off means off.** Nothing is shown and nothing new is kept. What was kept before stays, and is there again when it is switched on. Only *Start over* and *Erase play history* delete it.
- **It is shown in two places,** under the puzzle's card in Learn and at the top of Your record, and as one quiet line when you win: "It counts as 1730 for your rating." If that solve reached a title, the win screen says so too, once. It is never in the header, never beside another player's, and never with an arrow up or down.
- **It is never sent.** There is no account, no ranking and no prize, and there may never be one that rests on it.

### The number

One hard puzzle doesn't make you a player at that level. So the number works like a moving average.

1. **Every puzzle you finish counts once,** the first time you finish it. Solved alone it counts as its sudokUI rating, 3000 at most. With help it counts as the part you did yourself (*What help takes*, below). We call that its credit.
2. **The first ten puzzles set the number.** It is the third best credit so far, and it is shown from the fifth puzzle on.
3. **After that, a puzzle worth more than the number pulls it up by a tenth of the gap,** at most 50 points.
4. **A puzzle worth less changes nothing,** with one exception. If a simple or harder step was *shown* to you on a puzzle rated under your number, but by less than 300 points, the number goes down by a tenth of the points that the steps took, those only named too. At most 20 points, and never below the rating of that puzzle. A puzzle where you only had the name of a step, a digit, a Check or Auto candidates never lowers it.
5. **It is told to the nearest 50,** as "about 1850". It is no more exact than that.

There is no clock in it. Nothing falls while you are away, and a puzzle you leave costs nothing.

**What it means.** Roughly how hard a puzzle you can manage. It promises nothing about your next puzzle. It also says little about this week: for someone who is never shown a step it can only rise, and slowly.

### Nine titles

One for each digit. They were proposed and drawn by Astra, and the owner asked for them on 25 December 2026.

| | Title | Your rating | Its drawing |
|---|---|---|---|
| 1 | Novice | under 1000 | a sprout |
| 2 | Apprentice | from 1000 | a pencil |
| 3 | Scout | from 1200 | a compass |
| 4 | Knight | from 1400 | the chess knight |
| 5 | Tactician | from 1600 | a target |
| 6 | Strategist | from 1800 | a branching plan |
| 7 | Expert | from 2000 | a cut gem |
| 8 | Master | from 2250 | a star |
| 9 | Grandmaster | from 2500 | a crown |

- **A title goes by your rating as it is told,** so "about 1800" and Strategist always come together. No puzzle, time or list gives one by itself.
- **It comes with the first number,** at the fifth puzzle.
- **You keep it.** If your rating goes down a little, the title stays, and the way to the next one is counted from where you stand.
- **It is celebrated once,** on the win screen of the puzzle that reached it, with the highest title if there were two. The drawing draws itself. It is still with *Celebrate a solved puzzle* off, or when your device asks for less motion. A reload, or a copy brought in, celebrates nothing.
- **It marks how far you have come in sudokUI,** and says nothing about anyone else. There is no list of who has which.
- **It goes with the rating.** With *Personal rating* off, or with HoDoKu's rating chosen, there are no titles either.

It is worked out from the finished puzzles each time, so nothing more is stored and the copy has no title in it. Only joining a copy, or a new version of the scale, can take one away.

### Your best five

- **Without help:** the average of your five best puzzles solved with no help at all.
- **With help:** the average of your five best credits from puzzles where you had some.
- A puzzle stands in one list, by how it was solved the first time. Until there are five, the list shows the ones it has and "3 of 5".
- No puzzle you finish can lower either list. Only joining a copy, or a new version of the scale, can.

An example. The puzzle worked by hand in [the overview](sudokui-rating.md) is rated 1730. Most of that is one hard step. You ask for a hint there and do the rest alone. The rest by itself would be a puzzle of 1250, so that is your credit.

**Whether you had help, and what it takes, are two questions.** Some help is free, such as the name of a digit step. The puzzle still had help, so it stands in the list with help.

### What help takes

Help isn't simply on or off. Colouring the cells that share a row is not the same as being shown an X-Wing.

| What you use | What it takes from this puzzle |
|---|---|
| Highlights, colours, the ring round pairs, the set tracker, conflicts in red, your own marks and the app's tidying of them, undo, pause, Learn | Nothing |
| Check, or a hint that only answers that something is wrong | 10 points |
| A hint that gives a digit | That digit's share of the whole puzzle, about 10 to 15 points. Its name alone is free |
| A hint on a simple step: locked candidates or a pair | One share of the simple steps |
| A hint on a harder step | One share of the hard steps |
| Only the technique's name, from a hint or a Scan | Half a share. If you then ask to see the step, only the other half |
| Auto candidates, Fill once, or the chain trainer, which switches them on | 100 points, once per puzzle. A chain you build there is your own work, also when you read it back |
| Steps, a jump ahead, or the full solution | Everything. The puzzle doesn't count |

**Where the shares come from.** A puzzle's work can be split into digits, simple steps and hard steps, with the first wall among the hard ones. The recipe also counts the rounds of each kind. One hint takes one round's share of its own kind. When a kind is used up, more hints of it cost nothing. A hint for every digit leaves exactly 0, and then the puzzle doesn't count: it is the solution shown one digit at a time.

What that means in points on the 250 S puzzles: the middle value, and the range for 8 of 10 puzzles.

| Puzzles | Typical rating | A digit | A simple step | The first hard step |
|---|---|---|---|---|
| Digits only | 960 | 11 (9 to 12) | | |
| Simple steps | 1500 | 12 (12 to 13) | 126 (78 to 232) | |
| One hard round | 1860 | 13 (13 to 14) | 43 (0 to 68) | 448 (360 to 565) |
| Two or three hard rounds | 2180 | 14 (13 to 14) | 47 (29 to 64) | 196 (135 to 266) |
| Four or more | 2320 | 14 | 38 (31 to 48) | 100 (60 to 113) |

**The 100, the 10 and the half are judgements, not measurements.** Writing all the pencil marks of a new puzzle takes perhaps 3 to 6 minutes. Up to a rating of about 1900, 100 points stands for less than that. At 2400 it stands for about 6 minutes.

**The prices are no secret.** *How your rating works* lists what the *next* help would take from the puzzle on the board, after the help it has had. A second hard step costs more points than the first, because points are not work: the less there is left, the more of it each share is. It always gives all of them at once, never which kind comes next, because that would be a hint in itself. While the difficulty is hidden they are not told, because they would give it away.

### The exact rule

The code is in `src/personalRating`, without anything of the app in it, and reads in this order: `credit.ts`, `help.ts`, `history.ts`, `number.ts`, `titles.ts`, `copy.ts`.

1. **Parts.** From [the definition](sudokui-rating-definition.md), sections 5 to 7, in milliseconds: D = digits. S = the rounds on rung 0. H = the rounds on rung 1 and up, plus the wall. nD = open cells at the start. nS and nH = the number of rounds in S and in H. The engine's `report` gives them with the rating.
2. **Kinds,** by the app's name for the step. *Digit:* Full House, Naked Single, Hidden Single. *Simple:* Locked Candidates (Pointing and Claiming), Locked Pair, Naked Pair, Hidden Pair. *Hard:* everything else.
3. **Counts,** kept for each puzzle. d = digits the app gave. s and h = half shares of simple and hard steps: a step's name is 1, and a step shown is 2 in all. m = 1 if Auto candidates, Fill once or the chain trainer was used. c = Checks, and hints that only answer that something is wrong. Also whether any simple or harder step was shown.
   - *Name:* Hint's first press. A Scan counts as one name too: of the steps it lists, the one that comes first in Hint's order. If it only answers that a pencil mark is wrong, it is a Check. The name of a digit step is free.
   - *Shown:* a hint in full, a row opened in Scan, "Show me" under Check, and each easier step it plays. If these also give digits, they go into d.
   - A step you have been shown is free to see again on that puzzle, however much the board has changed. It is the same step if it has the same technique, and everything one of the two removes or places is also in the other. A step is free under any name if it only removes and places what you have been shown before. Asking again after its name was told costs only the other half. So a digit is paid for once, whether it comes back as a Hidden Single, a Full House or a part of a longer step. Now and then two different patterns fall together this way, and then the second is free. So is a Check of a board that hasn't changed since the last one. A question you cancel, or a hint that finds nothing, costs nothing.
4. **No hard part?** If nH = 0, add h to s. A part the puzzle doesn't have costs nothing.
5. **What is left.** S' = floor(S x (2nS - min(s, 2nS)) / 2nS), and H' in the same way. A part without rounds is 0. W = floor((D + S' + H') x (nD - min(d, nD)) / nD).
6. **Credit (Astra's rule).** Let r(x) = 500 x log2(1 + x / 100). B is the work of the whole puzzle and W' = floor((W + 500) / 1000), both in seconds. If B is 0, the credit is 0. Otherwise credit = r(W') x min(1, 3000 / r(B)) - 100m - 10c, never below 0, rounded to the nearest 10, a half upwards. The middle factor brings a puzzle above 3000 down to 3000 *before* help is taken off. If the limit came last, help on the hardest puzzles would be free. Three examples: a 3900 with Auto candidates and five Checks gives 2850. The same puzzle with half its work left gives 2620. A 1730 with Auto candidates and five Checks gives 1580. A puzzle "beyond this rating" has no credit, so it doesn't count. Nor does one whose credit is 0.
7. **The help stays with the puzzle** until it is finished: through Restart, leaving, and playing it again later. If its solution was shown, that stays too, and the puzzle can't count. The same goes for a puzzle that had help before the app began to keep an account of it. Help on a puzzle you have finished before is study, and isn't kept. The counts are kept for the 500 unfinished puzzles that had help last, and what exactly was shown for the last 20 of them.
8. **A line** is one finished puzzle: a random name, its 81 characters in the definition's fixed form, the day, its place in the order, alone or the counts, and its parts. No points, no time of day, no moves and no solving time. The fixed form is the same for every turned, mirrored and relabelled copy, so those are one puzzle.
9. **Order.** By day, then by place, then by name. A new line always comes after all the others, whatever the clock says.
10. **Joining** two lists of lines: put them in this order and keep the first line of each puzzle. The result is the same whichever list comes first. If you finished one puzzle on two devices on the same day, the app can't know which came first, and keeps the one with the smaller place. The number and both lists are always worked out afresh from the lines.
11. **What the steps took** in point 4 of the number is the credit with s and h left out, minus the credit.
12. **A new version of the scale** works the parts of every line out again on the device, and the number with them. A line whose parts are not worked out yet waits, and the number stays as it was before the first line that waits.

13. **The title** is the highest one the number has reached after any of the finished puzzles from the fifth on, each time rounded to the nearest 50, a half upwards. The code is in `titles.ts`.

More help never raises the credit. The order of the counts doesn't matter either. What is free to see again can depend on what you saw first.

### What counts

| What happens | |
|---|---|
| Finished, however slowly, over several evenings if you like | Counts |
| Left, and finished another day | Counts then. Leaving never costs anything |
| New game, a daily, a door, an S puzzle, a link, or a puzzle you typed, pasted or scanned | Counts |
| Finished before, as it is or turned round | Doesn't count again, and the win screen says so. New game has 48 stored puzzles for each of the three hardest levels, and turns them before it deals them. It passes over those you have finished or had help with, as long as it has others |
| Opened with more on the board than its givens, pencil marks included | Doesn't count |
| Practice, or less than 0.4 seconds per empty cell | Doesn't count |
| Help from a time when the rating was off | Doesn't count, as far as the app knows. Nothing is stored while it is off, so a reload can make it forget |
| Help that left nothing of the puzzle to you | Doesn't count |

My first text left out typed, pasted and scanned puzzles, because the app can't see what you did on paper. But a player with a newspaper is just the one this is for, and nothing is won by cheating.

**Not counted as help,** though they could be: *Position as text*, the box that lists a puzzle's techniques in Import, the full text of a step that a mouse shows when it rests on a row in Scan, the reason a Check gives for a wrong digit, and the name of the step that sudokUI also sees beside a hint.

**Cheating.** Solve it, take a picture, start over and type it in fast: that gains nothing, because there is no clock and the help stays. Someone who solves it elsewhere can't be stopped, and it hurts nobody. This is not an app to beat.

### Worked examples, which are also the test cases

A star marks a puzzle in the list with help. The number is shown as it is kept, and in brackets as it is told.

| Game | Puzzle | What happened | Counts as | Your rating | Without help | With help |
|---|---|---|---|---|---|---|
| 1 | 1050 | alone | 1050 | | 1 of 5 | 0 of 5 |
| 2 | 1430 | alone | 1430 | | 2 of 5 | 0 of 5 |
| 3 | 1210 | alone | 1210 | | 3 of 5 | 0 of 5 |
| 4 | 1730 | a hint on a hard step (W-Wing) | 1250* | | 3 of 5 | 1 of 5 |
| 5 | 1630 | alone | 1630 | 1250 (1250) | 4 of 5 | 1 of 5 |
| 6 | 1380 | alone | 1380 | 1380 (1400) | 1340 | 1 of 5 |
| 7 | 1840 | a hint on a simple step (Naked Pair) | 1800* | 1430 (1450) | 1340 | 2 of 5 |
| 8 | 1720 | alone | 1720 | 1630 (1650) | 1474 | 2 of 5 |
| 9 | 2030 | alone | 2030 | 1720 (1700) | 1638 | 2 of 5 |
| 10 | 1500 | alone, 40 minutes | 1500 | 1720 (1700) | 1662 | 2 of 5 |
| 11 | 2400 | alone | 2400 | 1770 (1750) | 1856 | 2 of 5 |
| 12 | 1200 | a hint for one digit | 1190* | 1770 (1750) | 1856 | 3 of 5 |
| 13 | 3220 | alone, counts as 3000 | 3000 | 1820 (1800) | 2156 | 3 of 5 |
| 14 | 2030 | puzzle 9 again, turned and relabelled | nothing | 1820 (1800) | 2156 | 3 of 5 |
| 15 | 1900 | with Auto candidates | 1800* | 1820 (1800) | 2156 | 4 of 5 |
| 16 | 1730 | puzzle 4 again, now without a hint | nothing | 1820 (1800) | 2156 | 4 of 5 |
| 17 | 1900 | two Checks, then left | nothing | 1820 (1800) | 2156 | 4 of 5 |
| 18 | 1900 | puzzle 17 again, started over and finished alone | 1880* | 1826 (1850) | 2156 | 1584 |
| 19 | 2600 | alone, typed in by the player | 2600 | 1876 (1900) | 2350 | 1584 |
| 20 | 2380 | a hint on one of its three hard steps | 2240* | 1912 (1900) | 2350 | 1794 |
| 21 | 2350 | a hard step named, not shown, asked twice | 2230* | 1944 (1950) | 2350 | 1990 |
| 22 | 1950 | a hint for every digit | nothing | 1944 (1950) | 2350 | 1990 |
| 23 | 1910 | a hint on a simple step (Naked Pair) | 1830* | 1936 (1950) | 2350 | 1996 |
| 24 | 1930 | a hint on its one hard step | 1500* | 1930 (1950) | 2350 | 1996 |

Game 23 lowers the number by 8, a tenth of what the step took. Game 24 would have lowered it by 20, but it stops at the puzzle's own rating.

The puzzles with hints have these parts. Number 4 is real. The others are made up. (`tests/personalRating.test.ts` reads both tables and plays them.)

| Game | D | S | H | nD | nS | nH |
|---|---|---|---|---|---|---|
| 4 | 404216 | 57800 | 540312 | 53 | 1 | 1 |
| 7 | 480000 | 210000 | 492000 | 51 | 3 | 1 |
| 12 | 428000 | 0 | 0 | 51 | 0 | 0 |
| 20 | 640000 | 480000 | 1500000 | 54 | 3 | 3 |
| 21 | 520000 | 400000 | 1590000 | 53 | 2 | 2 |
| 23 | 600000 | 300000 | 420000 | 54 | 2 | 1 |
| 24 | 540000 | 160000 | 652000 | 53 | 2 | 1 |

### Why this rule

**How the simulated players work.** There are five kinds, from "easy only" to expert. Each player has a level they can reach. The further a puzzle lies above it, the smaller the chance of solving it alone. Each puzzle can also be easier or harder for a player than its number says, typically by up to 180 points. How often they ask for help, and which puzzles they choose, is made up. So these figures can compare rules. They can't show that a rule is good, and nobody real has been rated yet. The simulation isn't published yet, so for now nobody else can repeat the figures. It will be before the article in section 8 is written.

**The number, compared with Elo.** Elo treats every puzzle as an opponent and needs to know who lost. Here the app never knows: a puzzle that was left may have been too hard, or dinner was ready.

| Simulated players | This rule | Elo with the same data |
|---|---|---|
| How far the number lies from the player's level after 10, 30, 100 and 300 puzzles, on average | -113, -63, +13, +74 | -139, -48, +31, +97 |
| Two equal players with different habits after 300 puzzles: how far apart the middle 80% end up | 340 | 593 |
| What it adds if hard puzzles are always left in silence | +52 | +199 |
| Finished puzzles that lower the number | 10%, by 20 at most | 27%, by up to 35 |
| Biggest rise from one puzzle after the tenth | 50 | 39 |

The first row says that the number creeps up a little for someone who plays a lot and never improves. That is the price of a number that hardly ever falls. It goes on, but ever more slowly. These players are 900 others:

| After | 30 | 100 | 300 | 1000 | 1500 puzzles |
|---|---|---|---|---|---|
| This rule, all players | -61 | +14 | +72 | +107 | +112 |
| Those who always leave a hard puzzle in silence | -62 | +22 | +108 | +174 | +190 |
| Those who never leave one | -60 | +8 | +50 | +64 | +64 |
| Elo, all players | -46 | +30 | +91 | +142 | +151 |

 After a real change of 300 points, 43% of it shows after 40 puzzles and 68% after 100 when the player got better, and 22% and 36% when they got worse. It is slow to tell bad news.

**What else was tried for the number.**

| Rule | Why not |
|---|---|
| The highest puzzle solved, or the average of the best five as the only number | It can only rise. It says what you once did, and one lucky evening stays for ever |
| No fall at all | A step you had to be shown is the one honest sign that a puzzle was too hard, and without it the number only creeps up |
| A fall when a puzzle is left | The app can't know why it was left |
| A fall for every hint | Asking is allowed. On a puzzle above your number, or far below it, a hint says nothing about your level |
| A rise without a limit | One puzzle then moved the number by up to 126 points |
| A chance in percent of solving the next puzzle | We don't know it. No real player has been measured |

**The titles.** Astra asked for their limits to be tried against the final rule. These are 1,620 simulated players over 1,000 puzzles each. The table says which titles they have, in percent, by the level they can reach.

| Level | After 10 puzzles | After 100 | After 1000 |
|---|---|---|---|
| 1000 | None yet 3, Novice 13, Apprentice 36, Scout 29, Knight 12, Tactician 7 | Apprentice 25, Scout 40, Knight 20, Tactician 14 | Apprentice 11, Scout 26, Knight 42, Tactician 19, Strategist 2 |
| 1400 | Apprentice 11, Scout 35, Knight 33, Tactician 20, Strategist 1 | Scout 17, Knight 44, Tactician 36, Strategist 3 | Knight 40, Tactician 47, Strategist 11, Expert 2 |
| 1800 | Scout 10, Knight 10, Tactician 49, Strategist 24, Expert 7 | Knight 8, Tactician 26, Strategist 52, Expert 14 | Tactician 6, Strategist 63, Expert 30, Master 1 |
| 2200 | Apprentice 2, Scout 9, Knight 3, Tactician 4, Strategist 15, Expert 44, Master 21, Grandmaster 2 | Knight 1, Tactician 9, Strategist 8, Expert 41, Master 37, Grandmaster 3 | Expert 35, Master 58, Grandmaster 7 |
| 2600 | Apprentice 2, Scout 8, Knight 6, Tactician 3, Strategist 8, Expert 13, Master 14, Grandmaster 47 | Knight 2, Tactician 2, Strategist 7, Expert 22, Master 7, Grandmaster 61 | Master 20, Grandmaster 80 |

| Title changes a player | A title follows the number down | **A title is kept** |
|---|---|---|
| Titles reached after the first number | 4.8 | 1.8 |
| Of these, reached once before | 3.0 | none |
| Times a title is lost | 3.2 | none |
| Players who ever lose one | 46% | none |

So the limits stay as Astra set them, and only one thing changed: a title is kept. Following the number down, it would be lost and won again just at a limit, and most of the celebrations would be for a title the player had already had. The price is that the title is above the number in 13% of the games, most often by 50 points.

After the tenth puzzle a new title comes about 0.3 times in the next 20 puzzles, 0.4 in the 70 after that and 0.3 in the 200 after those. New game has puzzles for all nine: of 206 Extreme puzzles from it, 117 are rated 2500 or more.

**Is weighing help a good idea?** The owner asked, and I looked for a reason to say no. There is one, and it is why there are two lists. These figures are for a best five with both kinds of solve in one list:

| Simulated players, 200 games | A hint ends it | **One share per hint** |
|---|---|---|
| A finished game with a hint raises the number, games 11 to 50 | never | 23 in 100 |
| Equal players with different habits (never ask, ask when stuck, ask a little more): how far apart the middle 80% end up | 297 points | 194 |
| Someone who can do 300 points less, but asks, passes a stronger player who never asks | 6% | 43% |
| How well the number orders players by what they can do alone, when some never ask and some ask often (1 is perfect) | 0.86 | 0.79 |

So weighing help is kinder and gives a reason to finish, but it says less about who is stronger. Astra wanted the first help to end it, and I wanted one weighed number. Two lists give both: the list without help keeps its meaning, and help still counts for something in the other.

What else was tried for help:

| Rule | Why not |
|---|---|
| Fixed points for each hint, such as 10, 50 and 300 | Too kind when one step is the whole puzzle, far too hard on long puzzles |
| A hint takes its whole part | The simplest rule, and it orders players just as well. But someone who does every hard step except the last, and asks once, gets about 500 points too little |
| Half a share for each hint | Someone who can do 300 points less then passes the stronger player 7 times in 10 |

**Why five puzzles in a list, and not one or ten?** For a player who asks when stuck and always finishes, 200 games, with help weighed as above.

| | First number after | Two equal players differ by (middle 80%) | Biggest single rise, 1 player in 10 |
|---|---|---|---|
| Best one | 1 puzzle | 242 | 302 |
| Best three | 3 | 175 | 146 |
| **Best five** | **5** | **153** | **104** |
| Best ten | 10 | 123 | 65 |

Ten is steadier. Five gives the first number in half the time and fits on one line.

### What it can't say

- **How good you are.** It says what you have managed. How far to trust it we don't know until real players have tried it.
- **How you solved it.** Guessing counts, and the app can't see it. A computer player that knows only the simple methods needs about four guesses for a puzzle rated 2600 to 2790.
- **Exactly what a hint was worth.** A player who needs help with every hard step gets the rating of the rest, exactly, on 98.6% of 904 puzzles. One who can do triples and short chains, and asks only for the longer ones, usually gets about 245 points too little.
- **What you had already found.** If you keep only partial notes, the app can't see what you have crossed out, and a hint may name a step you have done. It still counts. On 152 puzzles a player who had done the first hard step alone was typically named three old steps first, which costs 190 points.
- **Anything proven on real players.** Astra suggests a small study of its own on how far a hint reveals the rest of a puzzle, before the prices are called more than judgements.

### A copy of it

*Save a copy* writes the history to a file, `sudokui-rating-2026-12-25.json`, and *Bring in a copy* joins a file with what is here, by rule 10. The same file twice changes nothing, and the order doesn't matter, so a phone and a laptop can be kept alike by hand. The app says how many puzzles are new before anything is changed. A file that is damaged, from a newer version or something else is refused whole, with the reason.

The file holds the lines, the help on unfinished puzzles, and the version of the scale. It has no name, no time of day, no moves and nothing about the device. For most puzzles it takes about 100 bytes, so a thousand finished ones take about 100 kB.

The help on unfinished puzzles is joined by taking the larger of each count. It then costs too little if you asked for different hints on two devices. What exactly you were shown stays on the first device, so a step you ask to see again on the second is paid for again.

**The file** is JSON with five fields: `kind` (always `sudokUI rating history`), `format` (1), `engine` (the version of the scale), `finished` and `helped`. `finished` is a list of lines. A line is text with one space between its fields:

```
k3v9x0q2m7ab 1b45a7d6d3b8b32b4a159b6d7e1a6a8b3c7c48b5f1b4c895a 2026-12-25 4 0.0.2.0.0.1 53.404216.57800.1.540312.1
```

- **A random name,** and the puzzle in its fixed form. A letter stands for a run of open cells: `a` is one, `b` is two, up to `z` for 26.
- **The day,** and the place in the order.
- **The help:** `alone`, or d, s, h, m, c and whether a step was shown (rule 3), with dots between them. The app writes `0.0.0.0.0.0` for help that cost nothing. `help` alone is read as the same.
- **The parts:** nD, D, S, nS, H and nH (rule 1), with dots between them. Empty if they are not worked out yet, and `-` if the puzzle is beyond the rating.

`helped` is a list too, one text for each unfinished puzzle that had help: its fixed form in 81 digits, the same six figures for the help, and 1 if it can no longer count, else 0, all with one space between them. The app always writes fixed forms. It doesn't work them out again for a file.

### Not built

**This year** is the same rule for each list, counting only this calendar year. It would appear from your second year, beside your rating.

**Your usual time** is Astra's idea. One line for each of HoDoKu's levels, from your last 20 solves there without hints. Sort the times, drop a quarter of them from each end, rounded down, and show the shortest and longest of the rest to the nearest minute. Show it from 8 solves. Solves with Auto candidates have a line of their own, for each level. A puzzle you started over or had solved before is left out. Example: 31, 18, 22, 25, 19, 24, 45, 17, 21, 23, 20, 28, 16, 22, 26, 19, 24, 33, 20 and 21 minutes give "20 to 25 minutes". The minutes never become points.

**The price before the first hint,** in the question the app asks before it helps: "On this puzzle a hint costs about 10 points for a digit, 40 for a simple step and 480 for a hard one." Today the prices are in *How your rating works*.

## 4. New game keeps the puzzle you are in

**In the app.** New game, Surprise me, the S puzzles, Aim for a rating, Practice and the examples in Learn used to throw the current game away without a word. The app already had one place for a game set aside, for links, imports and the daily. Now every game chosen in the app uses it, except that one practice still replaces another.

If a game already waits there, and both hold real work, the app asks which one to keep. Real work is a minute on the clock or five digits of your own. An untouched game is never asked about. A link from outside, Import and a Learn page's Practice link never ask. They keep the game that holds real work, or of two alike the one played longer, and say which one went. The old rule kept the game with the most filled cells, so one tap on "Fill once" could push out a 45 minute game. The details are in [new-game.md](new-game.md).

## 5. A copy of your history

**Not built,** except for the rating, whose lines can be joined without any of this (section 3, *A copy of it*). For the rest of the history Settings would get *Save a copy*, *Copy as text* and *Bring in a copy*. No account. We never hold the file.

**Why it has to wait.** The design below has a hole that Astra found. A phone is backed up and the copy is restored on a new phone. Both now write as the same device. Play one puzzle on each, starting from 40, and "the newest block wins" gives 41 where 42 is right. These rules close it, and they come before any code:

1. **Every time the app is opened, its first solve starts a new block under a new random name.** A block only grows, and only the page that started it writes to it. If the same name comes from two places, the larger block wins. What you see is the sum of all the blocks.
2. **So a restored backup needs no question.** The app can't know that it has been restored, but opening it gives it a new name anyway. The blocks it brought along stay a common base.
3. **Separate lists** for each kind of record, each year and each version of the rating. An old version is frozen, not converted.
4. **Everything read is checked:** real dates, whole numbers, legal puzzles with one solution, and their fixed form worked out again on the device.
5. **One write replaces everything, or nothing changes.**

The first two rules are newer than the rest. Before, only a restored copy got a new name, and the app would have had to ask when two blocks had the same origin. Astra suggested giving every new revision an identity of its own and joining the revisions against their common ancestor. Rule 1 follows the first half of that, and then no ancestor is needed. We tried it on 4,000 made-up histories with solves, reloads, unnoticed restores and copies brought in. With one lasting name for each device, 3630 of them showed a wrong count. With a new name for each opening, none did, in any order. Astra's own example comes out right too: 42 in all six orders, and 43 when a joined copy plays one more and both parents are brought in again. The cost is one small block for each opening of the app with a solve in it.

The rest of this section is the design as it stood before that.

| In the file | Never in the file |
|---|---|
| Solves, solves without help, best and total time per level | Any code that has gone with a sent time, or the times sent |
| Technique counts. Finished practice rounds too, once the app counts them. It doesn't today | Anything waiting to be sent |
| Results on the S puzzles | Consent, privacy choices and other settings |
| Which days the daily was solved, and which Advent doors. Dates only, no times | The game on the board, or the one set aside |
| | Names, e-mail, time of day, moves |
| The version, and the day the copy was made | |

**How bringing in works.** The history in the file is a set of blocks, each under a random name that is never sent (rules 1 and 2). The blocks you bring in are kept beside your own and never mixed into them. What you see is worked out from all the blocks: counts are added, the best time wins, days are joined.

- 40 solves on the phone and 25 on the laptop make 65.
- The same file twice changes nothing. Of two blocks with one name, the larger wins.
- The order doesn't matter. In 4,000 made-up histories on three devices, no order gave another answer and no solve was counted twice.
- It is all or nothing: one write in one place. If storage is full, nothing changes.
- You see a preview first and can cancel. A file that is damaged, over 1 MB or from a newer version is refused, with the reason.
- You can take a brought-in copy out again at any time. Your own history was never touched, so there is no undo that runs out. "Erase play history" must delete the brought-in copies too.
- The preview reminds you that settings don't come along, "Leave this device out of the counts" among them.

Version 1 kept the last 200 rated games and said the order of merging didn't matter. **That was wrong, and Astra found it.** With 150 games on each of three devices, 299 of 300 random cases gave different answers in different orders.

### A brought-in daily can stop a time from being sent. It can never start one

Without this rule, an import could send old results. In a test we brought in a 300 second record and played the same daily again in 12 minutes, and the app would have sent 300 seconds by itself. With automatic sending off, it offered the old time on a button. This can happen on the day itself and for seven days after.

So a brought-in daily is a date and nothing more. If the date is there, this device neither sends nor offers a time for that daily. What was already waiting on this device goes out as before. Advent doors follow the same rule.

**Test before release:** bring in a copy, then replay, press every button, go offline and online, and reload. The number of times sent must be zero.

## 6. What the app sends today, said plainly

When online, the app reports by default that a game was started and finished, without an ID. "Leave this device out of the counts" stops those reports. Three things to know about it:

- The server can't see this setting, so it still counts a visit when a shared link, a daily's link, the home page or the calendar's page is opened from outside sudokui.app.
- A daily time still goes if you tap Send, or if you turned on automatic sending.
- Turning the counts on again in the middle of a game reports that game as started. The privacy page says all three.

The rating sends nothing new. A study that promises to send nothing must run on paper, or in a build of its own.

**What has changed:** a daily solved with a hint, then started over and solved again, could be sent as a time without help. The app did this on purpose, and its win screen suggested it. Now a daily or an Advent door keeps its help on that device. The win screen and the privacy page say so in all five languages.

## 7. What comes next

| Step | What | Waits for |
|---|---|---|
| Done | New game keeps your puzzle. A daily keeps its help. The engine, with a Python version. The setting and the card, with the SE rating. Your rating, with a copy of it | |
| 1 | "Harder than 38% of our puzzles" | The fixed set of 2,500 puzzles |
| 2 | The price before the first hint | |
| 3 | A copy of the rest of your history | The five rules in section 5, worked out in full. The privacy page must describe the file first |

HoDoKu stays the default until the owner is happy, and the gate in [sudokui-rating-next.md](sudokui-rating-next.md) is passed.

## 8. After the personal rating: the article and the checker

**Not built.** The owner asked for both on 24 December 2026, and for the article to wait until the personal rating is in the app.

- **An article, "Why the sudokUI rating?",** on the public pages. It says how the rating works, where the code is and how others can use it, and invites them to. It explains that a level's name and a number are two different things, and what HoDoKu's score is good at: it counts every step, so it says a lot about how long and tedious a puzzle is. The idea comes from chess and climbing.
- **Every claim in it needs data behind it.** Before it is written, the claim about HoDoKu and tedious puzzles is checked against solving times as our own is.
- **The personal rating** moves with many solves, somewhat like a moving average. One solved 2200 doesn't make anyone a 2200 player. The article says so with section 3's rule, and the simulation behind it is published first, as one script with a fixed seed.
- **The public checker** shows our rating first, then the SE rating, then HoDoKu's, each with its own picture to save. Today it shows HoDoKu's alone. Ours keeps the word Preview there until it has passed its test.
