# The sudokUI rating in the app

25 December 2026. The overview is [sudokui-rating.md](sudokui-rating.md). The place where the player meets their own rating is [You](you.md).

| Section | Status |
|---|---|
| 1. The setting and the card, and 2. The answers | **In the app,** except what section 1 lists as not built |
| 3. Your rating | **In the app** since 25 December 2026, except what the end of the section lists |
| 4. New game keeps the puzzle you are in | **In the app** |
| 5. A copy of your history | **In the app** since 25 December 2026: the whole history in one file |
| 6. What the app sends | **In the app.** The change to dailies is made |
| 8. An article, and all three ratings in the public checker | Built, on 25 December 2026 |

"In simulation" means made-up players. Nobody real has been rated yet.

## 1. The setting changes the number you see

In **Settings → Ratings → Puzzle rating**, choose *HoDoKu* (the default) or *sudokUI*. The name says "puzzle", because the player's own rating is another thing (section 3). Ours is marked as a preview until the gate in [the testing plan](sudokui-rating-next.md), section 4, is passed. With sudokUI chosen, our number takes HoDoKu's place in the header, in the title of the browser tab and in the line you see when you win. Where the header has no room for the name, HoDoKu's number carries a hand-drawn H and ours stands plain, as the header already begins with our logo. The owner chose both on 24 December 2026. The H is drawn from scratch after the lettering of HoDoKu's logo (`src/ui/HodokuMark.tsx`). Both scores are written without thousands separators in all languages. Import shows HoDoKu and adds sudokUI when selected.

**Tap the number above the board** to compare all three ratings of this puzzle. Under *Show on board*, choose HoDoKu or sudokUI. This changes the same setting as in Settings and You. Sudoku Explainer (SE) is for reference only. *Why the ratings differ* explains what each measures. SE's number and ours come a moment after the card opens. A screen reader hears both once, with their names, when both are there: "sudokUI 1730, Sudoku Explainer 4.2".

**Rating guide** opens the last tab in Learn. Its card shows the selected rating. With sudokUI selected it adds SE and HoDoKu for reference. HoDoKu's gauge and its picture to save are available with HoDoKu selected.

| Never changes with the setting |
|---|
| The level names Easy, Medium, Hard, Unfair and Extreme. They stay HoDoKu's |
| New game's level choices and Surprise me |
| The numbers and the order of the S puzzles |
| Best times and records per level, streaks, technique records |
| Links, share texts, pictures, and what the app sends. They keep HoDoKu's number. HoDoKu's name now stands beside it under a shared picture, on the Advent doors and in the line you share for a daily or a door |
| Saved games, and the public page that rates any sudoku. Its checker shows all three ratings whatever you have chosen, ours marked as a preview (section 8). The separate [illustration](https://sudokui.app/sudoku-difficulty-rating/#sudokui) below it uses two fixed examples and leaves the reader's input alone |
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
- "Hide difficulty while playing" hides the puzzle ratings and level, including the comparison. Once the puzzle is solved, the number and the card are there. The doors of the Advent calendar keep theirs to themselves too, until each is solved.
- [New → Aim for a rating](new-game.md#aim-for-a-rating) uses the selected scale. HoDoKu offers a level filter. The sudokUI dial searches across levels. *Challenge me* looks just above your personal sudokUI rating with either display.
- Developer mode used to show an older sudokUI figure and subtract HoDoKu's score from it. That figure is a sum of step prices, not this rating. It is now called "path cost", and the subtraction is gone.

**The worked example** on the public page shows two puzzles that differ by one given: 1730 with it missing, 780 with it there. Their numbers and shares are fixed text, held to the engine by `tests/ratingGuide.test.ts`. The first bar compares all the work of the two, and the others divide up the work of one. No text says any more that 500 points is twice the work. The formula is 500 x log2(1 + work / 100), so 500 points is about 2.5 times the work at 780, 2.1 times at 1730, and close to twice only near the top.

### What the header and the card show

The board comparison uses the short form from the header. The example card below is from Learn with sudokUI selected.

| | Header | Card |
|---|---|---|
| Ordinary puzzle | 1730 | 1730 |
| Estimate below 3000 | ~1990 | about 1990 |
| 3000 or more | 3000+ | 3000+, and "Show the experimental score", which gives about 3900 |
| Beyond this rating | — | Beyond this rating, with the reason |
| A full grid | — | Every cell is filled, so there is nothing to rate |
| Being worked out | … | Working it out… |
| Didn't finish in 20 seconds, or failed | — | Not worked out this time. Try again |

Every estimate from 2700 up has this line under it: "Experimental score. Few puzzles this hard have human timing data." One below 2700 is an estimate for another reason, so it says: "Experimental score. The rating's own short list of methods was not enough for this puzzle."

```
sudokUI 1730                     Preview

Puzzle breakdown
May reveal how to solve it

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
- **SE** is Sudoku Explainer's rating, which many players know from forums. It is worked out while the card is open, in a worker of its own. Most puzzles take a few milliseconds. The hardest known ones take most of a minute, so after 6 seconds it stops and says "at least 11.3". The board comparison uses the full name, and Learn uses “SE”. The credits are in the repository's README. More in [se-rating.md](se-rating.md).
- **The three shares** say what the work is made of: placing digits, locked candidates and pairs, and harder steps. The first wall is among the harder steps. They are under *Puzzle breakdown*, closed until you open it, because they can give away how the puzzle is solved. An experimental score hides them until you ask for the score.
- **The rating is worked out on the device,** in a background worker of its own, and only while something on the screen needs it. Even with HoDoKu on the board, the comparison, personal rating and *Challenge me* can use the sudokUI rating.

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
Strategist                          about 1800
==================------------
3 of 5 puzzles worth 2000 or more. Next title: Expert
Your rating reflects the puzzles you've finished and the help you used.
Solving faster earns no extra credit. You lose nothing by taking a break or leaving a puzzle.

The nine titles
1 Novice      2 Apprentice   3 Scout
4 Knight      5 Tactician    6 STRATEGIST
7 Expert      8 Master       9 Grandmaster

Your best five
Without help   Average 2156    3000 · 2400 · 2030 · 1720 · 1630
With help      Average 1584    1880 · 1800 · 1800 · 1250 · 1190
```

- **Settings → Ratings → Personal rating** works with either puzzle rating and always uses sudokUI's scale. It starts hidden with HoDoKu and visible with sudokUI. Once enabled it stays on when you switch scales. Turning it off hides it on both scales. The switch is disabled while *Show my progress* is off.
- **The switch only hides.** The puzzles you finish, and the help you had, are kept whichever rating is chosen and whether the number is shown or not. So the number is there the day you want to see it. *Show my progress* in [You](you.md) hides it too, with the rest of your progress. The engine rests while the number is hidden, and catches up when it is shown again. Only *Start over* and *Erase play history* delete what is kept, and *Start over* leaves the help on puzzles that are not finished, or one could ask for a hint, start over and have the puzzle count as solved alone. Until this version, off meant that nothing new was kept. That was the plan too, but someone who played for a year with HoDoKu's rating would then have started from nothing.
- **Where it is shown.** In You it has a page with the titles and how it works, and your best five have one beside it. When you win, one quiet line says "It counts as 1730 for your rating", and a new title is told there once. The optional badge in the top bar opens You. It shows your title too when there is room on a wide screen, and your number with it while sudokUI's score is on the board. The line under *Your sudokUI rating* in Learn and in the board comparison opens that page. It is never beside another player's, and never with the points gained. Which way the last puzzle that counted moved it is told on its page in You, and nowhere else.
- **It is never sent.** Nor is the title. From 2.2.3 the count of a game begun says whether *Personal rating* is on, yes or no, and which puzzle rating is shown ([online-goals.md](online-goals.md), "Two more words on a game's line"). There is no account, no ranking and no prize, and there may never be one that rests on it.

### The number

One hard puzzle doesn't make you a player at that level. So the number works like a moving average.

1. **Each qualifying puzzle counts once,** the first time you finish it. Solved alone it counts as its sudokUI rating, 3000 at most. With help it counts as the part you did yourself (*What help takes*, below). We call that its credit.
2. **The first twenty puzzles set the number.** It is the fifth best credit so far: what you have managed five times, in whatever order they came. It is shown from the tenth puzzle on.
3. **After that, a puzzle worth more than the number pulls it up by a tenth of the gap,** at most 50 points.
4. **A puzzle worth less changes nothing,** with one exception. If a simple or harder step was *shown* to you on a puzzle rated under your number, but by less than 300 points, the number goes down by a tenth of the points that the steps take from the whole puzzle, those only named too. At most 20 points, and never below the rating of that puzzle. A puzzle where you only had the name of a step, a digit, a Check or Auto candidates never lowers it.
5. **It is told down to a whole 50,** as "about 1850" for anything from 1850 to 1899. It is no more exact than that, and it never says more than you have reached.

For a qualifying solve, time never changes the credit. To discourage copying, a solve averaging less than 0.4 seconds per empty cell is excluded. Nothing falls while you are away, and a puzzle you leave costs nothing.

**What it means.** Roughly how hard a puzzle you can manage. It promises nothing about your next puzzle. It also says little about this week: for someone who is never shown a step it can only rise, and slowly.

### Nine titles

One for each digit. They were proposed and drawn by Astra, and the owner asked for them on 25 December 2026. The day after, the owner and Astra settled how they are earned: a title is a permanent personal achievement, and nobody should stay away from a puzzle for fear of losing one. So a title and the number may say different things. [title-rule-options.md](title-rule-options.md) has the five rules that were compared.

| | Title | Five puzzles that count | Its drawing |
|---|---|---|---|
| 1 | Novice | under 1000 | one chevron |
| 2 | Apprentice | from 1000 | two chevrons |
| 3 | Scout | from 1200 | three chevrons |
| 4 | Knight | from 1400 | three chevrons and one curved bar |
| 5 | Tactician | from 1600 | three chevrons and two curved bars |
| 6 | Strategist | from 1800 | three chevrons and three curved bars |
| 7 | Expert | from 2000 | Strategist with a diamond |
| 8 | Master | from 2250 | Strategist with a star |
| 9 | Grandmaster | from 2500 | Strategist with a crown |

- **A title takes five puzzles that counted for that much, among your last twenty challenges.** A challenge for a title is a puzzle rated no more than 400 under its limit. For Expert, that is 1600 and up. Easier puzzles take no place among the twenty, so a warm-up pushes nothing out.
- **Help is fine, for all nine.** A puzzle counts as the part you did yourself (*What help takes*, below). So a puzzle of 2600 with a hint that takes 80 points still counts for Grandmaster. A puzzle that doesn't count for the rating, such as one whose solution you opened, takes no place among the twenty.
- **The first one comes with the number,** at the tenth puzzle.
- **You keep it.** Nothing you do afterwards takes a title away.
- **It can say something else than the number.** The title says what you have done. The number says roughly what you manage now, and moves slowly. Until the twentieth puzzle that counts the two always agree, unless an older title is kept (*What is stored* and *The first rule*, below). How often they differ later is under *Why this rule*.
- **The way to the next one is told in puzzles:** "3 of 5 puzzles worth 2000 or more. Next title: Expert". It names the nearest title above yours: the one with the most puzzles done, and the lowest of those. That is mostly the title right above. But each title has challenges of its own, so someone who solves a few very hard puzzles among many easier ones can be closer to Master than to Strategist, and is told so. It counts the last twenty challenges as they stand now, so it can go down again when the oldest falls out. In the code that is `nextTitle` (`title`, `done` and `takes`) of `YourRating`, in `src/state/ratingHistory.ts`.
- **It is celebrated once,** on the win screen of the puzzle that reached it, with the highest title if there were two. The drawing draws itself. It is still with *Celebrate a solved puzzle* off, or when your device asks for less motion. A reload, or a copy brought in, celebrates nothing.
- **It marks how far you have come in sudokUI,** and says nothing about anyone else. There is no list of who has which.
- **It goes with the rating.** Turning off *Personal rating* or *Show my progress* hides the title too.

**What is stored.** The title is worked out from the finished puzzles. But four things can make them tell of a lower one than you have reached, or of none for a while: a copy from another device, whose puzzles come in between yours, a new version of the scale, a new rule for the titles, and a rating that was hidden, since the puzzles you finished meanwhile wait for the engine when it is shown again. So the title reached so far is stored just before any of them. The higher of the two is shown, and it is in the file as well (section 5). Only *Start over* and *Erase play history* take a title away. If the browser refuses to write that you started over, nothing changes, on the page or in the save, and You says so. After it every puzzle on your lists counts anew, also when it is still on the board. But help stays with the puzzles that aren't on them: those not finished yet, and those whose solution was shown. And a game under way with help is out where its puzzle was on the lists already, from here or from a copy: how much that help was, nothing tells. Two such games get by: practice, and small help on a board from a link that came with auto candidates.

**The first rule.** On 25 December 2026, for one day and for the testers alone, the title followed the number, which was then the third best of the first ten puzzles, told from the fifth on and to the nearest 50. A title reached that way is kept. A save says which rule it was written under (`rule`, now 2). Where it says none, `src/personalRating/firstRule.ts` works out the highest title of the first rule once, and it is stored like any other. So a tester with five to nine puzzles keeps the title, and sees the number again at the tenth.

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

**The prices are no secret.** *What help takes from this puzzle*, in Learn and in the board comparison, lists what the *next* help would take from the puzzle on the board, after the help it has had. A second hard step costs more points than the first, because points are not work: the less there is left, the more of it each share is. It always gives all of them at once, never which kind comes next, because that would be a hint in itself. While the difficulty is hidden they are not told, because they would give it away.

### The exact rule

The code is in `src/personalRating` and reads in this order: `credit.ts`, `help.ts`, `history.ts`, `number.ts`, `titles.ts`. To use it elsewhere, copy `src/sudokuiRating` beside it. `help.ts` also takes two types, `Tech` and `Step`, from `ratings.ts` and `steps.ts` in `src/engine`, and `steps.ts` needs `board.ts`. What the app keeps of it is in `src/state/ratingHistory.ts`, and the file is written and read in `src/progress/copy.ts`.

1. **Parts.** From [the definition](sudokui-rating-definition.md), sections 5 to 7, in milliseconds: D = digits. S = the rounds on rung 0. H = the rounds on rung 1 and up, plus the wall. nD = open cells at the start. nS and nH = the number of rounds in S and in H. The engine's `report` gives them with the rating.
2. **Kinds,** by the app's name for the step. *Digit:* Full House, Naked Single, Hidden Single. *Simple:* Locked Candidates (Pointing and Claiming), Locked Pair, Naked Pair, Hidden Pair. *Hard:* everything else.
3. **Counts,** kept for each puzzle. d = digits the app gave. s and h = half shares of simple and hard steps: a step's name is 1, and a step shown is 2 in all. m = 1 if Auto candidates, Fill once or the chain trainer was used. c = Checks, and hints that only answer that something is wrong. Also whether any simple or harder step was shown.
   - *Name:* Hint's first press. A Scan counts as one name too: of the steps it lists, the one that comes first in Hint's order. If it only answers that a pencil mark is wrong, it is a Check. The name of a digit step is free.
   - *Shown:* a hint in full, a row opened in Scan, "Show me" under Check, and each easier step it plays. If these also give digits, they go into d.
   - A step you have been shown is free to see again on that puzzle, however much the board has changed. It is the same step if it has the same technique, and everything one of the two removes or places is also in the other. A step is free under any name if it only removes and places what you have been shown before. Asking again after its name was told costs only the other half. So a digit is paid for once, whether it comes back as a Hidden Single, a Full House or a part of a longer step. Such a step has then been shown too, also when you only asked for its name, and stays free when it grows. Now and then two different patterns fall together this way, and then the second is free. So is a Check of a board that hasn't changed since the last one. A question you cancel, or a hint that finds nothing, costs nothing.
4. **No hard part?** If nH = 0, add h to s. A part the puzzle doesn't have costs nothing.
5. **What is left.** S' = floor(S x (2nS - min(s, 2nS)) / 2nS), and H' in the same way. A part without rounds is 0. W = floor((D + S' + H') x (nD - min(d, nD)) / nD).
6. **Credit (Astra's rule).** Let r(x) = 500 x log2(1 + x / 100). B is the work of the whole puzzle and W' = floor((W + 500) / 1000), both in seconds. If B is 0, the credit is 0. Otherwise credit = r(W') x min(1, 3000 / r(B)) - 100m - 10c, never below 0, rounded to the nearest 10, a half upwards. The middle factor brings a puzzle above 3000 down to 3000 *before* help is taken off. If the limit came last, help on the hardest puzzles would be free. Three examples: a 3900 with Auto candidates and five Checks gives 2850. The same puzzle with half its work left gives 2620. A 1730 with Auto candidates and five Checks gives 1580. A puzzle "beyond this rating" has no credit, so it doesn't count. Nor does one whose credit is 0.
7. **The help stays with the puzzle** until it is finished: through Restart, leaving, and playing it again later. If its solution was shown, that stays too, and the puzzle can't count. The same goes for a game under way that had help before the app began to keep an account of it: that is put on its account when its save is read. A puzzle finished before then counts anew. Only a daily or a door that had help doesn't, since the app has kept that all along. The account is the puzzle's and not the game's. So it is kept also where the game on the board can't count, because it opened with more than its givens: started again, or opened afresh, that puzzle can. (Astra found that Steps on a grid pasted from HoDoKu, and then Restart, gave the whole credit.) There it also takes note when you look at the solution after you have solved it. What a link to a position came with, its auto candidates too, is not help you asked for, and isn't on the account. Of practice, which is help from the first move, only that Steps showed the solution is kept. Its hints and its jump to the technique are left out knowingly. Help on a puzzle you have finished before is study, and isn't kept. The counts are kept for the 2000 unfinished puzzles that had help last, and what exactly was shown for the last 20 of them. The puzzle on the board, and the one set aside, are never among those forgotten. A step is kept as it stands in the puzzle's fixed form (point 8), so what you were shown is free on a turned, mirrored or relabelled copy of the puzzle too, and nothing else is. A puzzle that is symmetric in itself has more than one way to its fixed form. Then the first is used, so a cell and its mirror image are two cells, and on a turned copy of such a puzzle a step can count once more. No puzzle made by the app is like that.
8. **A line** is one finished puzzle: a random name, its 81 characters in the definition's fixed form, the day, its place in the order, alone or the counts, and its parts. No points, no time of day, no moves and no solving time. The fixed form is the same for every turned, mirrored and relabelled copy, so those are one puzzle.
9. **Order.** By day, then by place, then by name. A new line always comes after all the others, whatever the clock says.
10. **Joining** two lists of lines: put them in this order and keep the first line of each puzzle. The result is the same whichever list comes first. If you finished one puzzle on two devices on the same day, the app can't know which came first, and keeps the one with the smaller place. The number and both lists are always worked out afresh from the lines.
11. **What the steps took** in point 4 of the number is the puzzle's rating, 3000 at most, minus the credit it would have with s and h as the only help. So other help on the same puzzle doesn't make it smaller, and more help on a puzzle that counts never leaves a higher number. (It was once measured from what the other help left. Then a player who asked for a step *and* a digit could end a point higher than one who asked for the step alone. Astra found that.) A puzzle that doesn't count, because its solution was shown or its credit is 0, moves nothing, just like a puzzle you leave. So a player who has a step shown can lose up to 20 points, and one who goes on to have the whole solution shown loses none. We know that, and the owner and Astra decided on 26 December 2026 that it stays so: looking at the solution is free. If it cost points, leaving the puzzle would be the way round it.
12. **A new version of the scale** works the parts of every line out again on the device, and the number with them. A line whose parts are not worked out yet waits, and the number and the title stay as they were before the first line that waits. While more than five wait, no number is told, and no title but a stored one, so that a long history doesn't run up through the titles as it is worked out. The two lists count every line whose parts are known, also those after one that waits. An attempt that fails says nothing about the puzzle, so it is never kept as an answer. The puzzle is tried again when the engine has given another answer since (the header's too), when you finish a puzzle (whatever it counts for), when you open You, when the rating is shown again, and when the connection is back. The one tried longest ago comes first, so a few that always fail don't shut out the others. One that took all its 20 seconds waits until you open You or show the rating again, so a slow phone doesn't work at it after every solve. But the puzzle just solved is asked for as the header asks for it. So one worker does for both, and *Try again* on the puzzle's card closes its line too. After three failures in a row the engine rests until the next of these. You then says "no number", or the number as it stood, and "Not worked out this time. Try again". If the engine then answers for nothing at all, a new version of the app may have taken its file away, so the bar that offers a reload comes too. (Astra found that one failure could leave "Working it out…" there for the whole visit.)
13. **The number.** Take the lines in order, and only those that count. c is the credit of a line, and R its rating, 3000 at most. After each line up to the twentieth the number is the fifth highest credit so far, and there is none to tell before the tenth. After each later line: if c is over the number, add the smaller of 50 and a tenth of the difference. If not, if a simple or harder step was shown, and if R is under the number by less than 300, take away the smallest of 20, a tenth of what the steps took (point 11) and the number minus R. It is kept as it is and told as 50 x floor(number / 50).
14. **The title.** For a title with the limit T, take the lines that count and have R of T - 400 or more, in order. The title is reached if five lines with c of T or more stand within some twenty of them in a row, or within all of them while there are fewer than twenty. The title told is the highest one reached, Novice if there is none, and nothing before the tenth line that counts. A title that was stored earlier (section 5) counts too, and the higher one stands. The way to a title is the number of lines with c of T or more among the last twenty that have R of T - 400 or more, five at most. The next title is the one above the title told with the longest way done, the lowest if there are several. The code is in `titles.ts`.

More help never raises the credit. The order of the counts doesn't matter either. What is free to see again can depend on what you saw first.

### What counts

| What happens | |
|---|---|
| Finished, however slowly, over several evenings if you like | Counts |
| Left, and finished another day | Counts then. Leaving never costs anything |
| New game, a daily, a door, an S puzzle, a link (one to a position too, if nothing was put on the board before it was made), or a puzzle you typed, pasted or scanned | Counts |
| Finished before, as it is or turned round | Doesn't count again, and the win screen says so. New game has 48 stored puzzles for each of the three hardest levels, and turns them before it deals them. It passes over those you have finished or had help with, as long as it has others |
| Opened with more on the board than its givens, pencil marks and colours included | Doesn't count, and the win screen says so. Started again from its givens it does, less the help you had on it |
| Beyond the rating: the engine has no number for it | Doesn't count, and the win screen says so |
| Practice, or less than 0.4 seconds per empty cell | Doesn't count. Met again outside practice the puzzle does, unless you had opened its solution |
| Help on the game under way that the app has no account of. It is from before this version while the rating was off, from before there was a rating at all, or from a tab that still runs an older version. The same goes for a daily or a door that had help before you pressed *Start over* | Doesn't count. The app sees that there was help, but not how much |
| Help that left nothing of the puzzle to you | Doesn't count |

My first text left out typed, pasted and scanned puzzles, because the app can't see what you did on paper. But a player with a newspaper is just the one this is for, and nothing is won by cheating.

**Not counted as help,** though they could be: the crux that the public checker shows when you ask for it, *Position as text*, the box that lists a puzzle's techniques in Import, the full text of a step that a mouse shows when it rests on a row in Scan, the reason a Check gives for a wrong digit, and the name of the step that sudokUI also sees beside a hint.

**Cheating.** Solve it, take a picture, start over and type it in fast: that gains nothing, because speed earns no bonus and the help stays. Someone who solves it elsewhere can't be stopped, and it hurts nobody. This is not an app to beat.

### Worked examples, which are also the test cases

A star marks a puzzle in the list with help. The number is shown as it is kept, and in brackets as it is told. The title is the highest reached.

| Game | Puzzle | What happened | Counts as | Your rating | Title | Without help | With help |
|---|---|---|---|---|---|---|---|
| 1 | 1050 | alone | 1050 | | | 1 of 5 | 0 of 5 |
| 2 | 1430 | alone | 1430 | | | 2 of 5 | 0 of 5 |
| 3 | 1210 | alone | 1210 | | | 3 of 5 | 0 of 5 |
| 4 | 1730 | a hint on a hard step (W-Wing) | 1250* | | | 3 of 5 | 1 of 5 |
| 5 | 1630 | alone | 1630 | | | 4 of 5 | 1 of 5 |
| 6 | 1380 | alone | 1380 | | | 1340 | 1 of 5 |
| 7 | 1840 | a hint on a simple step (Naked Pair) | 1800* | | | 1340 | 2 of 5 |
| 8 | 1720 | alone | 1720 | | | 1474 | 2 of 5 |
| 9 | 2030 | alone | 2030 | | | 1638 | 2 of 5 |
| 10 | 1500 | alone, 40 minutes | 1500 | 1500 (1500) | Knight | 1662 | 2 of 5 |
| 11 | 2400 | alone | 2400 | 1630 (1600) | Tactician | 1856 | 2 of 5 |
| 12 | 1200 | a hint for one digit | 1190* | 1630 (1600) | Tactician | 1856 | 3 of 5 |
| 13 | 3220 | alone, counts as 3000 | 3000 | 1720 (1700) | Tactician | 2156 | 3 of 5 |
| 14 | 2030 | puzzle 9 again, turned and relabelled | nothing | 1720 (1700) | Tactician | 2156 | 3 of 5 |
| 15 | 1900 | with Auto candidates | 1800* | 1800 (1800) | Strategist | 2156 | 4 of 5 |
| 16 | 1730 | puzzle 4 again, now without a hint | nothing | 1800 (1800) | Strategist | 2156 | 4 of 5 |
| 17 | 1900 | two Checks, then left | nothing | 1800 (1800) | Strategist | 2156 | 4 of 5 |
| 18 | 1900 | puzzle 17 again, started over and finished alone | 1880* | 1800 (1800) | Strategist | 2156 | 1584 |
| 19 | 2600 | alone, typed in by the player | 2600 | 1880 (1850) | Strategist | 2350 | 1584 |
| 20 | 2380 | a hint on one of its three hard steps | 2240* | 2030 (2000) | Expert | 2350 | 1794 |
| 21 | 2350 | a hard step named, not shown, asked twice | 2230* | 2230 (2200) | Expert | 2350 | 1990 |
| 22 | 1950 | a hint for every digit | nothing | 2230 (2200) | Expert | 2350 | 1990 |
| 23 | 1910 | a hint on a simple step (Naked Pair) | 1830* | 2230 (2200) | Expert | 2350 | 1996 |
| 24 | 1930 | a hint on its one hard step | 1500* | 2230 (2200) | Expert | 2350 | 1996 |
| 25 | 2630 | alone | 2630 | 2270 (2250) | Expert | 2532 | 1996 |
| 26 | 2100 | a hint on a simple step (Naked Pair) | 2030* | 2263 (2250) | Expert | 2532 | 2042 |
| 27 | 2250 | a hint on its one hard step | 1790* | 2250 (2250) | Expert | 2532 | 2042 |
| 28 | 2310 | alone | 2310 | 2256 (2250) | Master | 2588 | 2042 |
| 29 | 2100 | a hint on a simple step (Naked Pair) | 2030* | 2249 (2200) | Master | 2588 | 2082 |

Until game 24, the twentieth that counts, the number is the fifth best so far. So the hint in game 23 costs nothing but its own points. After that the number moves by tenths. Game 26 lowers it by 7, a tenth of what the step took. Game 27 would have lowered it by 20, but it stops at the puzzle's own rating. Game 25 lifts the number to 2250 and gives no title, because only four of the puzzles count that much. The fifth is game 28. Game 29 takes the number down under 2250 again, and the title stays.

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
| 26 | 640000 | 320000 | 778000 | 54 | 2 | 2 |
| 27 | 700000 | 400000 | 1063000 | 54 | 2 | 1 |
| 29 | 660000 | 320000 | 758000 | 54 | 2 | 2 |

### Why this rule

**How the simulated players work.** Each player has a level they can reach. The further a puzzle lies above it, the smaller the chance of solving it alone. Each puzzle can also be easier or harder for a player than its number says, typically by up to 180 points. For the number and the titles they choose puzzles in five ways: easy ones only, about their own level, harder ones, the daily, or the highest of the app's levels that they manage. For the help there are five kinds of players, from "easy only" to expert, each with a mix of the app's levels. How often they ask for help, and which puzzles they choose, is made up. So these figures can compare rules. They can't show that a rule is good, and nobody real has been rated yet.

**You can repeat every figure** from here to *What it can't say*. They come from one script with a fixed seed, `scripts/personal-rating-simulation.py`, which needs Python and numpy and takes about a minute. The puzzles are 1159 that the app has stored, as ratings and parts in a file beside it. A test plays random histories with the script and with the app, and both must give the same numbers, lists and titles. With another seed the figures move a little.

**The number, compared with Elo.** Elo treats every puzzle as an opponent and needs to know who lost. Here the app never knows: a puzzle that was left may have been too hard, or dinner was ready.

| Simulated players | This rule | Elo with the same data |
|---|---|---|
| How far the number lies from the player's level after 10, 30, 100 and 300 puzzles, on average | -264, -105, -14, +65 | -179, -92, -21, +48 |
| The same, whether it is over or under | 308, 224, 178, 141 | 260, 240, 227, 210 |
| Two equal players with different habits after 300 puzzles: how far apart the middle 80% end up | 384 | 653 |
| What it adds if hard puzzles are always left in silence | +67 | +259 |
| Finished puzzles that lower the number, after the 30th | 5%, by 20 at most | 31%, by up to 35 |
| Biggest rise from one puzzle after the 30th | 50 | 40 |
| Biggest rise from one puzzle after the twentieth | 50 | 54 |

The first row says two things. The number starts low: after ten puzzles the fifth best is still under what the player can do. Much of that comes from the players who choose easy puzzles only, and have not shown more yet. The rest is the price of not calling three lucky puzzles a level. And it creeps up a little for someone who plays a lot and never improves. That is the price of a number that hardly ever falls. On average the two creep about as much. What speaks for this rule is the rows below: from the thirtieth puzzle on it lies closer to each player's level (at the tenth Elo is closer), equal players end up closer together, and leaving in silence adds less. The creep goes on, but ever more slowly. These players are 1800 others:

| After | 30 | 100 | 300 | 1000 | 1500 puzzles |
|---|---|---|---|---|---|
| This rule, all players | -100 | -11 | +66 | +109 | +116 |
| Those who always leave a hard puzzle in silence | -98 | +2 | +109 | +182 | +197 |
| Those who never leave one | -98 | -17 | +42 | +66 | +68 |
| Elo, all players | -90 | -19 | +49 | +103 | +111 |

After a real change of 300 points, 38% of it shows after 40 puzzles and 69% after 100 when the player got better, and 25% and 44% when they got worse. It is slow to tell bad news.

**What else was tried for the number.**

| Rule | Why not |
|---|---|
| The highest puzzle solved, or the average of the best five as the only number | It can only rise. It says what you once did, and one lucky evening stays for ever |
| No fall at all | A step you had to be shown is the one honest sign that a puzzle was too hard, and without it the number only creeps up |
| A fall when a puzzle is left | The app can't know why it was left |
| A fall for every hint | Asking is allowed. On a puzzle above your number, or far below it, a hint says nothing about your level |
| A rise without a limit | One puzzle then moved the number by up to 152 points |
| A chance in percent of solving the next puzzle | We don't know it. No real player has been measured |

The same players as in the first table:

| Rule | From the player's level after 100 and 300 puzzles | Two equal players after 300 (middle 80%) | Biggest rise after the twentieth | Puzzles that lower it |
|---|---|---|---|---|
| **This rule** | -14, +65 | 384 | 50 | 5% |
| The highest puzzle solved | +283, +352 | 484 | 1080 | never |
| The average of the best five | +188, +274 | 446 | 304 | never |
| No fall at all | +19, +141 | 486 | 50 | never |
| A fall for every hint | -92, -29 | 409 | 50 | 18% |
| A rise without a limit | -5, +68 | 378 | 152 | 5% |

**The titles.** Astra asked for their limits to be tried against the final rule. These are 3240 simulated players over 1000 puzzles each. The table says which titles they have, in percent, by the level they can reach.

| Level | After 10 puzzles | After 100 | After 1000 |
|---|---|---|---|
| 1000 | None yet 7, Novice 51, Apprentice 24, Scout 9, Knight 9 | Novice 13, Apprentice 43, Scout 24, Knight 5, Tactician 15 | Novice 3, Apprentice 38, Scout 34, Knight 3, Tactician 19, Strategist 3 |
| 1400 | Novice 12, Apprentice 10, Scout 35, Knight 40, Tactician 3 | Apprentice 2, Scout 24, Knight 36, Tactician 32, Strategist 5 | Scout 11, Knight 39, Tactician 37, Strategist 13 |
| 1800 | Novice 11, Apprentice 8, Scout 1, Knight 26, Tactician 43, Strategist 10 | Scout 1, Knight 3, Tactician 26, Strategist 55, Expert 16 | Tactician 10, Strategist 54, Expert 35 |
| 2200 | Novice 11, Apprentice 8, Knight 2, Tactician 12, Strategist 26, Expert 32, Master 9 | Strategist 4, Expert 58, Master 34, Grandmaster 2 | Expert 34, Master 58, Grandmaster 8 |
| 2600 | Novice 12, Apprentice 6, Scout 1, Tactician 6, Strategist 11, Expert 8, Master 32, Grandmaster 23 | Expert 12, Master 25, Grandmaster 62 | Expert 3, Master 17, Grandmaster 80 |

| Title changes a player | A title follows the last twenty | **A title is kept** |
|---|---|---|
| Titles reached after the first | 23.2 | 1.7 |
| Times a title is lost | 22.3 | none |
| Players who ever lose one | 95% | none |

So a title has to be kept. One that followed the last twenty challenges would be lost and won again about 22 times.

After the tenth puzzle a new title comes about 0.8 times in the next 20 puzzles, 0.5 in the 70 after that and 0.2 in the 200 after those. The app has puzzles for all nine: of the 146 Extreme ones among the S puzzles and those that New game has stored, 56 are rated 2500 or more.

**How often the title and the number differ.** This is the highest title reached, beside the title that the number told at that moment would be:

| After | The same | The title is higher | By two or more | The title is lower | By two or more |
|---|---|---|---|---|---|
| 20 | 100% | 0% | 0% | 0% | 0% |
| 50 | 76% | 21% | 5% | 3% | 0% |
| 100 | 70% | 25% | 7% | 4% | 0% |
| 300 | 65% | 27% | 1% | 8% | 0% |
| 1000 | 58% | 29% | 0% | 13% | 1% |

So after a hundred puzzles three players in ten see two different things, and after a thousand four in ten. Most often the title is the higher one, because the number has gone down a little since, or hasn't caught up yet. It can also be the lower one: after a thousand puzzles, now and then a hard one has pulled the number up without five of them coming close together. (My first count said one in four after a hundred. It set the title beside the highest title that the number had ever reached, not beside the number the player sees. Astra found it.)

**Is weighing help a good idea?** The owner asked, and I looked for a reason to say no. There is one, and it is why there are two lists. These figures are for a best five with both kinds of solve in one list:

| Simulated players, 200 games | A hint ends it | **One share per hint** |
|---|---|---|
| A finished game with a hint raises the number, games 11 to 50 | never | 28 in 100 |
| Equal players with different habits (never ask, ask when stuck, ask a little more): how far apart the middle 80% end up | 258 points | 207 |
| The same, when the last of them ask only half as much more | 171 | 206 |
| Someone who can do 300 points less, but asks, passes a stronger player who never asks | 1% | 41% |
| How well the number orders players by what they can do alone, when some never ask and some ask often (1 is perfect) | 0.92 | 0.84 |

So weighing help is kinder and gives a reason to finish, but it says less about who is stronger. Astra wanted the first help to end it, and I wanted one weighed number. Two lists give both: the list without help keeps its meaning, and help still counts for something in the other.

**Is 41% what the app has, then?** Astra asked, and no. It belongs to the one list we did not make. This is the same question put to what the app shows:

| How often someone who can do 300 points less, but asks, stands above a stronger player who never asks | All | easy only | casual | daily | all-round | expert | Order (1 is perfect) | Have one, of those the order counts |
|---|---|---|---|---|---|---|---|---|
| One best five for both kinds of solve (not in the app) | 41% | 99% | 56% | 7% | 35% | 10% | 0.76 | 99 in 100 |
| **Your rating**, the number in the app | 29% | 100% | 46% | 0% | 0% | 0% | 0.77 | 99 in 100 |
| **Your best five without help** | 1% | 1% | 1% | 0% | 1% | 2% | 0.92 | 87 in 100 |

(The order in the table before is 0.84, since it counts only the players who have a number under both rules. Here each row counts all who have one.)

Why? This is what help takes from the one who asks, in the middle case of the puzzles finished with help:

| | easy only | casual | daily | all-round | expert |
|---|---|---|---|---|---|
| The puzzle is worth, without help | 1010 | 1500 | 1800 | 1980 | 2350 |
| All its hints together take | 30 | 150 | 440 | 470 | 410 |
| Where there was one hint alone, it takes | 10 | 10 | 180 | 180 | 190 |

Your rating is crossed by those who play easy puzzles. There the hints are a small thing: all the hints in a puzzle together take 30 points of 1010 for those who play only easy ones, and 150 of 1500 for the casual ones. So the one who asks finishes the hardest of them too, which the other leaves. From the dailies up the hints in a puzzle take over 400 together, and the crossing is gone. So the rule stays, and a hint stays cheap where people are learning. The separation Astra asks for is there already, and it is the list without help: a puzzle with any help that the app counts (*What help takes*, above) never stands in it. Whoever wants to know who solves the harder puzzles alone should read that list, not the number, and the pages for the two say what each is.

What else was tried for help:

| Rule | Why not |
|---|---|
| Fixed points for each hint, such as 10, 50 and 300 | Too kind when one step is the whole puzzle, far too hard on long puzzles |
| A hint takes its whole part | The simplest rule, and it orders players just as well. But someone who does every hard step except the last, and asks once, gets about 400 points too little |
| Half a share for each hint | Someone who can do 300 points less then passes the stronger player 7 times in 10 |

| Rule | Equal players apart (middle 80%) | 300 points weaker, but asks, and passes | Order (1 is perfect) | A hint on a hard step takes, where there is one hard round | Where there are four or more |
|---|---|---|---|---|---|
| **One share per hint** | 207 | 41% | 0.84 | 430 | 100 |
| A hint takes its whole part | 199 | 31% | 0.84 | 430 | 615 |
| Half a share for each hint | 249 | 68% | 0.80 | 185 | 50 |
| Fixed points: 10, 50 and 300 | 204 | 31% | 0.84 | 300 | 300 |

**The simulation doesn't choose the share.** With fixed points, or with the whole part, a weaker player passes a little less often. What speaks for the share is each single puzzle: fixed points take 300 where the only hard step is worth 430, and 300 again where it is one of many and worth 100. That a hint is weighed at all also gains less than it may seem. Equal players end up closer together with it when some of them ask a little more than they need. That gain rests on a habit I made up. With the habit half as strong it turns round, 171 points apart when a hint ends it and 206 with the share. (Until 25 December 2026 this said that the two then came out the same. A review ran it again, and they don't.)

**Why five puzzles in a list, and not one or ten?** For a player who asks when stuck and always finishes, 200 games, with help weighed as above.

| | First number after | Two equal players differ by (middle 80%) | Biggest single rise, 1 player in 10 |
|---|---|---|---|
| Best one | 1 puzzle | 196 | 290 |
| Best three | 3 | 169 | 135 |
| **Best five** | **5** | **153** | **96** |
| Best ten | 10 | 113 | 62 |

Ten is steadier. Five gives the first number in half the time and fits on one line.

### What it can't say

- **How good you are.** It says what you have managed. How far to trust it we don't know until real players have tried it.
- **How you solved it.** Guessing counts, and the app can't see it. A computer player that knows only the simple methods needs about four guesses for a puzzle rated 2600 to 2790.
- **Exactly what a hint was worth.** A player who needs help with every hard step gets the rating of the rest, exactly, on 98.6% of 904 puzzles. One who can do triples and short chains, and asks only for the longer ones, usually gets about 245 points too little.
- **What you had already found.** If you keep only partial notes, the app can't see what you have crossed out, and a hint may name a step you have done. It still counts. On 152 puzzles a player who had done the first hard step alone was typically named three old steps first, which costs 190 points.
- **Anything proven on real players.** Astra suggests a small study of its own on how far a hint reveals the rest of a puzzle, before the prices are called more than judgements.

### A copy of it

The finished puzzles, the help on unfinished ones and the title are part of the file with your whole history (section 5). The first version of the rating had a file of its own, `sudokui-rating-2026-12-25.json`, with these alone. It was never in a release, and the app doesn't read it.

### Not built

**This year** is the same rule for each list, counting only this calendar year. It would appear from your second year, beside your rating.

**Your usual time** is Astra's idea. One line for each of HoDoKu's levels, from your last 20 solves there without hints. Sort the times, drop a quarter of them from each end, rounded down, and show the shortest and longest of the rest to the nearest minute. Show it from 8 solves. Solves with Auto candidates have a line of their own, for each level. A puzzle you started over or had solved before is left out. Example: 31, 18, 22, 25, 19, 24, 45, 17, 21, 23, 20, 28, 16, 22, 26, 19, 24, 33, 20 and 21 minutes give "20 to 25 minutes". The minutes never become points.

**The price before the first hint,** in the question the app asks before it helps: "On this puzzle a hint costs about 10 points for a digit, 40 for a simple step and 480 for a hard one." The questions before Check, Chain, Fill once and Auto candidates now say the most that help can cost, which is the same for every puzzle: 10 points for a check, 100 for the pencil marks. The one before Hint and Scan says only that it can cost credit. The prices on this puzzle are in Learn and in the board comparison.

## 4. New game keeps the puzzle you are in

**In the app.** New game, Surprise me, the S puzzles, Aim for a rating, Practice and the examples in Learn used to throw the current game away without a word. The app already had one place for a game set aside, for links, imports and the daily. Now every game chosen in the app uses it, except that one practice still replaces another.

If a game already waits there, and both hold real work, the app asks which one to keep. Real work is a minute on the clock or five digits of your own. An untouched game is never asked about. A link from outside, Import and a Learn page's Practice link never ask. They keep the game that holds real work, or of two alike the one played longer, and say which one went. The old rule kept the game with the most filled cells, so one tap on "Fill once" could push out a 45 minute game. The details are in [new-game.md](new-game.md).

## 5. A copy of your history

**In the app** since 25 December 2026. [You](you.md) has *Back up and restore*: *Save a copy*, *Send a copy* on a phone or a tablet that can share a file, and *Bring in a copy*. There is no account and no sync, and we never hold the file. It is the player's own, to keep or to take to another device. The code is in `src/state/history.ts` (what the device keeps), `src/progress/counts.ts` (how figures are joined) and `src/progress/copy.ts` (the file).

### How it works

**Every figure stands under a random name.** A device counts its solves and techniques under a name of 12 letters and digits, which says nothing about anyone. After a week it takes a new name, and the old one is closed: it never grows again. What you see is the sum over all the names. The figures of this device and those that came in with a copy are kept side by side and never mixed. The game also keeps its own running record. Where that has less than the names come to, because it was damaged or an old tab wrote over it, the names are believed.

- 40 solves on the phone and 25 on the laptop make 65.
- The same file twice changes nothing. Where one name comes from two places, the larger figures win.
- Your own file, brought in where it was made, changes nothing.
- The order doesn't matter, with one small exception (*What it can't do*, below).
- A shared start is counted once. Say that a phone with 40 solves gives its copy to a tablet. Then the phone goes on to 146 and the tablet to 65. The tablet's file makes the phone say 171: 146 and the 25 that are new.
- You see what a file would do before anything changes, and can cancel. Once it is in, you can take it out again until you close You or solve something.

**Two devices restored from the same file, both played on in the same week.** This is the case Astra asked us to test, and nothing is lost in it. A name in a file never becomes the device's own, so each of the two counts under a new name of its own from the first solve. The phone the file came from keeps its name. Say that the file has 40 puzzles, and that 4, 11 and 8 more are solved on the three. Then all three end at 63, whatever order their files go round in, and the first file brought in again changes nothing (`tests/history.test.ts`).

**A device copied whole is the harder case.** A phone moved by the system's own transfer, or a browser profile copied by hand, takes the storage with it, name and all. Until the name ends, both then count under it. When they are joined, the larger of the two lots is kept for each level and technique, and the smaller is not counted. So at the most, one of the devices loses what it solved in the rest of that week. The best times, the puzzles for the rating, the dailies, the doors and the S puzzles are never at stake, as they are not counted under a name. Nothing is ever counted twice.

We looked at a new name each day, which would cut that week to a day. We kept the week. A name takes about 120 bytes, in the browser and in every file, so names for a day would fill about 44 kB a year against 6 kB, for a case that is rare and costs little. If it turns out to be common, it is one number to change (`NAME_DAYS`), and old names go on working.

**Before this version the counts had no names.** The first time this version runs, everything counted until then gets one *base name*, worked out from the figures themselves. So two devices with the same old figures give them the same name, and they are counted once.

### The rules, and what became of them

This was a plan before it was built. Astra found the hole in the first design. A phone is backed up, and the copy is restored on a new phone. Both now write as the same device. Play one puzzle on each, starting from 40, and "the newest block wins" gives 41 where 42 is right. Five rules were written to close it. A block in them is what the text above calls the figures under a name. This is what was built:

| The rule | As built | Why it differs |
|---|---|---|
| 1. Every time the app is opened, its first solve starts a new block under a new random name. A block only grows, and only the page that started it writes to it. If the same name comes from two places, the larger wins. What you see is the sum | A name lasts a week. It also ends on the next day if nothing was counted under it, and at once if a copy shows that another device has counted more under the same name. The rest is as planned | A name for each opening would be thousands of names after some years, in the browser and in every file. The gain is small. Only a phone or a browser profile copied whole can count under a name twice, and then only the rest of that week is at stake |
| 2. So a restored backup needs no question | As planned. A name in a file never becomes the device's own. The app asks one thing the plan didn't have: it warns when both sides have figures from before this version that it can't tell apart | Figures from before the names can't be split into those shared and those not |
| 3. Separate lists for each kind of record, each year and each version of the rating. An old version is frozen, not converted | Under each name there is one figure for each level and technique. There are no years. Only the rating has versions: the parts of its lines are worked out again, and the title is kept | Nothing in the app is told by the year except the dailies and the doors, which carry their own dates. A list frozen for each version would leave the player with several numbers |
| 4. Everything read is checked: real dates, whole numbers, legal puzzles with one solution, and their fixed form worked out again on the device | All but the last two. A finished puzzle must have 17 givens or more, an open cell and no digit twice in a row, column or box. That it has one solution, and that it is in its fixed form, is not checked | The app writes only such puzzles. To check them again takes time for a long history, and a file changed by hand fools nobody but the player who changed it. Nothing rests on it: there is no ranking |
| 5. One write replaces everything, or nothing changes | A browser writes one save at a time, and a copy changes four: the history, the rating, the dailies, and the note of helped dailies. They are written as one, and the page itself changes only when all four are in place (*All of it or nothing*, below). *Take it out again* works the same way: if the browser refuses, the copy stays and the page says so | The four are read by different parts of the app, and by older versions of it |

**All of it or nothing.** Any write can fail: the browser is full, its storage is closed, another window takes the game over, or the phone dies. Astra found three ways in which the first version could be left with half a copy, or say that a copy was in when the browser had kept nothing. So this is how it is done now (`src/state/savesTogether.ts`):

1. The four texts are made first. Nothing on the page has changed yet.
2. A note is written beside them, `sudokui-undo-v1`, with the four texts as they are without the copy and a check sum of each of the other four.
3. The saves that get smaller are written before those that grow, so there is never less room on the way than at one of the two ends. Each is read back, and must be there to the letter.
4. If one isn't, the old texts go back in the same way, nothing has changed, and the page says that there was no room. If they can't go back either, because another window took the game over in the middle, the note stays and settles it: a copy on its way in is not in, and a copy on its way out is out. This page goes by it too, and puts the saves in place before it writes anything else.
5. The note is removed, and the page shows the new history.

If the phone dies between two of the writes, the next page that takes the game finds the note, puts its texts in place and reads them again before it goes on. So a phone that died while a copy came in has nothing of it, and one that died while it was taken out is without it too. A save that an older version has written since is left as it is. If none of the four is as the note has it, all of the copy is in, and only the note goes.

The note never holds the copy itself, which can be large. So taking it out needs about the room that bringing it in did, and not twice as much. Otherwise a copy could come in on a nearly full phone and then not be taken out again.

**What comes in can go out again.** The way out can need a little more room than the way in: on a new phone there was no save of the rating before, and there is an empty one after. The puzzles of a copy made with the personal rating hidden also take more room once the engine has worked them out here. Astra found a gap of 96 characters in which a copy came in and could not be taken out. So the note is made as much longer, with blanks, as the way out will need. The player may have switched on the personal rating by then. Where it doesn't fit, the copy doesn't come in, and the page says that there was no room. What fills the browser afterwards can still stand in the way. Then the copy stays, and the page says so.

**Nothing is written without the note.** It takes room too, about as much as the four saves had. When there is no room for it, or an older note can't be put back yet, the app writes nothing and says so. The first version tried once more without a note. Astra then showed that a phone which died in the middle could be left with a part of the copy, so since 26 December 2026 the answer is no. `tests/history.test.ts` tries 40 amounts of room, from none to more than enough, each with a death after every single write, and every amount near the edge, on a new phone and on a used one. The saves lab (below) tries the exact edges in a real browser.

If the browser keeps nothing for the site, because the player has blocked site data, the page says so when it has read the file and doesn't offer to bring it in. The game goes on as before, until the page closes.

The figures behind the rules come from models, not from the app. With one lasting name for each device, 3630 of 4,000 made-up histories with unnoticed restores showed a wrong count. With a new name for each opening, none did, in any order. The rules as they were built were tried on 5,000 made-up histories of ordinary use, joined in every order, and all came out right.

Version 1 of this design kept the last 200 rated games and said the order of merging didn't matter. **That was wrong, and Astra found it.** With 150 games on each of three devices, 299 of 300 random cases gave different answers in different orders. So the list of finished puzzles has no upper limit.

**The rest of the plan:**

| Planned | As built |
|---|---|
| Solves, solves without help, best and total time per level. Technique counts. Results on the S puzzles | The same, and how many of the solves were timed. What was kept before 2.0.0, when a time could include a walk through the solution, stands apart, as it does in the app |
| Which days the daily was solved, and which Advent doors. Dates only, no times | The same. Note that times are added up for each level. If a name has a single timed solve at a level, its time can be read there |
| Finished practice rounds, once the app counts them | It still doesn't. The techniques found in practice are in the technique counts |
| | Also the finished puzzles for the rating, the title, the help on unfinished puzzles, and which dailies and doors have had help |
| Never: codes of sent times or the times sent, anything waiting to be sent, privacy choices and other settings, the game on the board or the one set aside, names, e-mail, time of day, moves | The same |
| A limit of 1 MB | 6 MB, a little more than a browser gives one site. A thousand finished puzzles take about 120 kB, so 1 MB would have stopped the player who has played for years |
| *Copy as text* | Not built. A file does the same and can't be cut off on the way |
| In Settings | In You, with a way there from *Data and Privacy* in Settings |
| A copy can be taken out again at any time | Until You closes, or until something else changes: a solve, *Start over*, or a copy brought in from another window. The finished puzzles and the help are joined into one list, so later nobody can tell what came from where |
| *Erase play history* deletes the brought-in copies too | It does. Files you have saved are yours, and no button in the app can reach them |
| The preview reminds you that settings don't come along | It says "Your board and settings stay", and the page above it says that the file has no settings |

### What the file holds

The file is JSON with a line of text for each thing, so that it can be read by eye. Its name is `sudokui-history-2026-12-25.json`, with the day it was made. This is a small made-up one, written by the app's own code. It has two finished puzzles, one started and helped, and what was counted before and after the names began:

```json
{
 "kind": "sudokUI history",
 "format": 1,
 "app": "https://sudokui.app",
 "made": "2026-12-25",
 "engine": "1.0",
 "title": null,
 "finished": [
  "p0c4r7t1z8qe 12a45e571b6b6a8c1a5d67c8745d2c32k76569a4a2h5a8 2026-12-24 1 alone 51.191112.0.0.0.0",
  "k3v9x0q2m7ab 1b45a7d6d3b8b32b4a159b6d7e1a6a8b3c7c48b5f1b4c895a 2026-12-25 2 0.0.2.0.0.1 53.404216.57800.1.540312.1"
 ],
 "helped": [
  "020406009050089003080370001004000000706005004890607000060020510000000020000510306 0 2 0 0 0 1 0 | 2 LOCKED_CANDIDATES_1 -544 -634 -724"
 ],
 "counts": [
  "9gflty1vh18ks Easy.alone=9 Easy.before=9000000 Easy.solved=12 Medium.ms=1260000 Medium.solved=1 Medium.timed=1 X_WING.own=2",
  "q7w2e9r4t1y6 Easy.alone=1 Easy.ms=431000 Easy.solved=1 Easy.timed=1 Hard.ms=1519000 Hard.solved=1 Hard.timed=1 W_WING.hint=1"
 ],
 "bests": {
  "Easy": [
   431000,
   402000
  ],
  "Medium": [
   1260000,
   0
  ],
  "Hard": [
   1519000,
   0
  ]
 },
 "s": {
  "s1-Medium-3": null,
  "s1-Easy-9": 431000
 },
 "daily": [
  "2026-12-20",
  "2026-12-25"
 ],
 "doors": [
  "2026-5"
 ],
 "helpedDaily": [
  80
 ]
}
```

| Field | What it is |
|---|---|
| `kind` | Always `sudokUI history` |
| `format` | 1. A larger number is from a newer version, and the file is refused with that reason |
| `app`, `made` | Where it is from, and the day it was made where the player was. For people to read. The app doesn't use them |
| `engine` | The version of the rating engine that the parts in `finished` are from |
| `title` | The highest title reached: 0 for Novice up to 8 for Grandmaster, or `null` |
| `finished` | One text for each finished puzzle that counts for the rating (below) |
| `helped` | One text for each unfinished puzzle that had help (below) |
| `counts` | One text for each name: the name, then its figures (below) |
| `bests` | For each level the best timed solve, and the best from before 2.0.0. In milliseconds. 0 is none |
| `s` | Each solved S puzzle: the best time without help in milliseconds, or `null` if it was solved with help alone. A solve whose time doesn't count is not here |
| `daily` | The dates of the dailies solved |
| `doors` | The doors of the Advent calendar solved: the year, a hyphen and the door, with no zero before it |
| `helpedDaily` | The dailies and doors that have had help, solved or not, by number. Daily 1 is 7 October 2026. A door is 100000 + 100 times the year + the door, so 302605 is door 5 of 2026 |

**A finished puzzle** is one text with a single space between its fields:

```
k3v9x0q2m7ab 1b45a7d6d3b8b32b4a159b6d7e1a6a8b3c7c48b5f1b4c895a 2026-12-25 4 0.0.2.0.0.1 53.404216.57800.1.540312.1
```

- **A random name,** and the puzzle in its fixed form. A letter stands for a run of open cells: `a` is one, `b` is two, up to `z` for 26.
- **The day,** and the place in the order.
- **The help:** `alone`, or d, s, h, m, c and whether a step was shown (section 3, rule 3), with dots between them. The app writes `0.0.0.0.0.0` for help that cost nothing. `help` alone is read as the same.
- **The parts:** nD, D, S, nS, H and nH (rule 1), with dots between them. Empty if they are not worked out yet, and `-` if the puzzle is beyond the rating.

**An unfinished puzzle that had help** has its fixed form in 81 digits, 0 for an open cell. Then come the same six figures for the help, and 1 if it can no longer count, else 0, with one space between them. After that comes ` | ` and one step for each that was shown or named: 2 for shown or 1 for named only, the technique, then what the step does. `+` places a digit and `-` removes a candidate. The number is ten times the cell, counted from 0 to 80 in reading order, plus the digit. The cell and the digit are those of the fixed form, not of the puzzle as you saw it. So `-544` takes the 4 out of cell 54. The app keeps 2000 of these puzzles, and what was shown for the last 20.

**Figures.** A name has 12 or 13 small letters and digits. A name with 13 is a base name, for what was counted before the names began. After it come figures as `Level.figure=number` or `TECHNIQUE.figure=number`. A figure that is 0 is left out.

| Figure | What it counts |
|---|---|
| `solved`, `alone` | Finished games at the level, and those of them without help |
| `timed`, `ms` | The solves whose time counts, and their time added up, in milliseconds |
| `before` | The time added up before 2.0.0, which never grows |
| `own`, `hint` | How often the technique was used on one's own, and from a hint |

The levels are Easy, Medium, Hard, Unfair and Extreme. The techniques have the names they have in `src/engine/ratings.ts`.

### How two histories are joined

Another program that follows these rules gets the same answer as the app:

1. **Figures.** Put the names of both side by side. Where both have a name, take the larger of each figure. One exception: `ms` goes with the larger `timed` of the level, so that the average stays true. The total is the sum over all the names.
2. **Bests.** The faster of the two, where 0 is none.
3. **S puzzles.** A time beats `null`, and a faster time beats a slower one.
4. **Dates and doors.** All that are in either.
5. **Finished puzzles.** All lines in the order of section 3, rules 9 and 10. The first line of each puzzle stays.
6. **Help on unfinished puzzles.** The larger of each figure, and every step shown in either. A puzzle that is among the finished ones drops out. The device keeps 2000. If there are more, the copy's oldest are left out first, but never the puzzle on the board or the one set aside. Where such a puzzle comes with the copy and the device is full of its own, the device's own oldest makes room. The preview says how many are left out, from either side, as a puzzle whose help is forgotten would count as solved without any.
7. **Title.** The higher one, where each side counts both the title it has stored and the one its lines come to.
8. **Helped dailies.** All that are in either. On the device that takes the copy in, a daily it has not solved itself then has had help.

**What is refused.** The file is taken whole or not at all. The app says that it isn't a copy, that it is from a newer version, or that it is damaged. One wrong date or figure makes it damaged. Three things are passed over instead: figures, levels and S puzzles that this version doesn't know, dates later than tomorrow among the dailies and doors, and the parts of another version of the rating engine, which are worked out again.

### A brought-in daily can stop a time from being sent. It can never start one

Without this rule, a copy could send old results. A test on the first design brought in a 300 second record and played the same daily again in 12 minutes, and the app would have sent 300 seconds by itself. With automatic sending off, it offered the old time on a button. This can happen on the day itself and for seven days after.

So a daily in a copy is a date and nothing more. If it was not solved on this device before the copy came, this device neither sends nor offers a time for it. That is asked at the last moment before anything is sent, of what the browser has stored. So it also stops a time that an older version of the app has put in the queue meanwhile, and the time is dropped. The app says so when the daily is opened and when it is solved, as long as a time could have gone in. The solve still counts in the player's own record. Advent doors follow the same rule. A daily that this device had solved itself keeps its result and the right to send it, and what was already waiting goes out as before. *Take it out again* lifts the stop.

If the daily had help on the other device, it has had help here as well (section 6).

**Test before a release:** bring in a copy, then replay its dailies, press every button, go offline and online, and reload. No time may be sent for a daily or a door that is in the copy and was not solved on this device before. A time that was already waiting must go out exactly once. Then the same with the version before this one in between: bring the copy in, open the older version on the same browser, solve the daily there with the network off, and come back.

`scripts/saves-lab/run.mjs` plays this through by itself, and the rest that Astra's review asked for: 23 cases in real Chromium profiles that go from one build to the other and back. A copy that finds too little room, a phone that dies after each single write, both of these at once, a browser that keeps nothing, an erase in the older version, and help on more puzzles than the app remembers. Every case must say PASS. On the build from before these repairs 14 of the first 22 failed.

### What it can't do

- **A phone or a browser profile copied whole.** Until the name changes, both count under the same one, and the larger figures win. So what the less used of the two did under that name is lost from the sum. That is a week of solves at most. The finished puzzles, the dates and the S results are never lost this way.
- **Devices that were copied from each other before this version.** The app can't tell which of the old solves they share. If the records go back to before 2.0.0, both devices usually get the same base name, and what they did apart until this version is counted for one of them only. If they don't, the shared solves are counted twice. The preview warns of that: "If you set up one of these devices from the other, some solves may be counted twice."
- **A copy knows nothing of what came after it.** If you save a copy, take a hint on today's daily and then bring the copy in on another device, that device doesn't know of the hint.
- **A copy can lower your number.** The first twenty puzzles set it, and then harder ones pull it up slowly. A copy with many easier puzzles, finished before yours, gives a lower start. The title never falls. The preview shows the number before and after.
- **The order can matter for a title.** A title is kept once it is reached. With three devices, two of them put together may reach one that all three together don't. So in rare cases the title depends on which copy came first. The figures and the number never do.
- **A tab with an older version of the app** knows nothing of this. It can still offer a time for a daily that came with a copy. Help that it gives is not on the account. A puzzle with no other help then doesn't count, and one that had help before counts as if that were all. It can also write its own, older record over the newer one. What is shown is then told from the names, so only solves since the last new name can be missing, a week of them at most. *Erase play history* there leaves the history and the rating behind. This version removes them when it hears of it, or the next time it starts. It knows by what such an erase takes away. From the first start on, the save of the dailies is always there beside the history, also for a player who never plays a daily. It carries a mark that an older version never makes (`history` among its codes), and so does each of the five lists of S puzzles dealt (a space after `sudokui-logo-v1-…`). As long as one of the lists has its mark, nothing was erased, and the others are made again. When none has, and the save of the dailies is gone or is there without its mark, it was erased. What was played in the older version after the erase stays. In a browser without Web Locks (from before 2022) two open pages write over each other, and a mark can go that way with nobody erasing anything. There only a save of the dailies that is gone counts. So an erase in the older version goes unseen there if a daily was played after it, and *Erase play history* in this version has to be pressed as well.
- **Room.** The list of finished puzzles has no upper limit, and shares the room the browser gives a site, about 5 million characters, with the saved game and everything else. A thousand puzzles take about 120,000. If there is no room for a new one, the game goes on, and the puzzle is written the next time the board is saved and there is room. If there is none before the page closes, the puzzle is lost from the rating. The same goes for the game and the records: a move that finds no room stands on the page, and the last digit is still a win. (Until 26 December 2026 a full browser stopped each move half way, and the last digit brought no win screen.) What finds no room is gone when the page closes, and the app says so: a notice at the first move that was not saved, and a line on the win screen. A daily's time is then not sent either, and the win screen says that it was not accepted: nothing could note that it went, so it could go in twice.
- **It is not proof of anything.** The file is not signed, and anyone who has it can read it and change it.

## 6. What the app sends today, said plainly

When online, the app reports by default that a game was started and finished, without an ID. From 2.2.3 the start also says which puzzle rating is shown and whether *Personal rating* is on, and both reports of a new puzzle say how it was chosen, one word of a fixed list. "Leave this device out of the counts" stops those reports. Three things to know about it:

- The server can't see this setting, so it still counts a visit when a shared link, a daily's link, the home page or the calendar's page is opened from outside sudokui.app.
- A daily time still goes if you tap Send, or if you turned on automatic sending.
- Turning the counts on again in the middle of a game reports that game as started. The privacy page says all three.

The rating sends nothing new. A study that promises to send nothing must run on paper, or in a build of its own.

**What has changed:** a daily solved with a hint, then started over and solved again, could be sent as a time without help. The app did this on purpose, and its win screen suggested it. Now a daily or an Advent door keeps its help on that device. The win screen and the privacy page say so in all five languages.

## 7. What comes next

| Step | What | Waits for |
|---|---|---|
| Done | New game keeps your puzzle. A daily keeps its help. The engine, with a Python version. The setting and the card, with the SE rating. Your rating. [You](you.md), the page with your progress, and a copy of your whole history. The article and the checker with three ratings | |
| 1 | "Harder than 38% of our puzzles" | The fixed set of 2,500 puzzles |
| 2 | The prices on this puzzle, before the first hint. The most that a check or the pencil marks can cost is told already, in the questions before them | |

HoDoKu stays the default until the owner is happy, and the gate in [sudokui-rating-next.md](sudokui-rating-next.md) is passed.

## 8. The article and the checker

**Built on 25 December 2026.** The owner asked for both, and for the article to wait until the personal rating was in the app.

- **The article** is at `/sudokui-rating/`, "Why the sudokUI rating?", in five languages (`src/content/landing.ts`, its address is `OUR_RATING_URL` in `src/content/staticRoutes.ts`). It says what the number stands for, how it is worked out, how it did against solving times, where it goes wrong, where the code is and how others can use it. A level's name and a number are two different things there. It ends with your rating, which the idea of chess and climbing gave: many solves move it, and one solved 2200 doesn't make anyone a 2200 player.
- **The way to it.** In the app, "How the sudokUI rating works" opens the article in a new tab from the board comparison, Learn's rating guide, Ratings in Settings or You, and the help. Hiding the puzzle's difficulty hides the board comparison until the puzzle is solved. On the pages: a button on `/learn/`, and a link on `/hodoku/` and in our part of the checker. Until 26 December 2026 the app had no way to it at all, only a worked example on the checker.
- **What it doesn't leave out.** A gap under 100 points tells little. A name and a number can disagree. SE and HoDoKu are level over all puzzles, and HoDoKu is ahead of SE on the hard ones. Three prices in our rating were set from people's times, and the other two were never adjusted to any.
- **Every figure in it has a source.** `tests/ourRating.test.ts` compares each one with [the evidence](sudokui-rating-evidence.md) and with the code. The weak points stand in the article itself, not only here.
- **HoDoKu gets what it is good at.** The owner thought its score says a lot about how long and tedious a puzzle is, since it adds up every step. That was tested before it was written. Given two puzzles with the same printed grade, the same weekday and the same SE rating, so that their hardest steps are alike, HoDoKu's score picks the one that took people longer 62% of the time (evidence, section 2). That is real, and the article says so. Just counting the steps does about as well, which stands in the evidence and not in the article.
- **The checker** at `/sudoku-difficulty-rating/` shows our rating first, then SE, then HoDoKu's with its level, each with its own picture to save, whose file is named after its rating (`sudokui-rating-…`, `se-rating-…`, `hodoku-rating-…`). The three can be copied as text: one line with the ratings, then the puzzle, then a link to it. Ours keeps the word Preview until it has passed its test.
- **They come one by one.** HoDoKu's is there at once, and ours and SE's when their engines are done. The room for them is kept meanwhile, and a rating that needs less keeps it all, so nothing moves up under a press on its way. An experimental score has one line more and moves what is under it down by that line, so in the half second after it a tap that was aimed at one button and meets another does nothing. If one fails, the others stand, and Try again asks for that one alone. Another puzzle ends the work on the first, HoDoKu's too, and Rate pressed again for the same puzzle asks nothing new.
- **3000+ is 3000+** there too: the figure behind it is on the page only after somebody asks for it, and never in the picture.
- **What it sends** is what it sent before: one line per puzzle, with HoDoKu's level, and one when a picture is saved or shared. The line doesn't say which of the three pictures. Copying the text sends nothing.
- **The simulation behind your rating** is published with it: `scripts/personal-rating-simulation.py`, one script with a fixed seed and made-up players, which prints the tables of section 3.
