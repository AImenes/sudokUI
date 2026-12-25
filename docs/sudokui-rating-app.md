# The sudokUI rating in the app

24 December 2026. The overview is [sudokui-rating.md](sudokui-rating.md).

| Section | Status |
|---|---|
| 1. The setting and the card, and 2. The answers | **In the app,** except what section 1 lists as not built |
| 3. Your best five | Agreed in outline. **Not built** |
| 4. New game keeps the puzzle you are in | **In the app** |
| 5. A copy of your history | **Not built.** The design has holes that must be closed first |
| 6. What the app sends | **In the app.** The change to dailies is made |
| 8. An article, and all three ratings in the public checker | **Not built.** After the personal rating |

"In simulation" means made-up players. Nobody real has been rated yet.

## 1. The setting changes a number, and nothing else

Settings, Playing, has one choice, **Puzzle rating**: *HoDoKu* (the default) or *sudokUI*. The name says "puzzle", because a rating of the player comes later and is another thing. Ours is marked as a preview until the gate in [the testing plan](sudokui-rating-next.md), section 4, is passed. With sudokUI chosen, our number takes HoDoKu's place in the header, in the title of the browser tab and in the line you see when you win. Where the header has no room for the name, HoDoKu's number carries a hand-drawn H and ours stands plain, as the header already begins with our logo. The owner chose both on 24 December 2026. The H is drawn from scratch after the lettering of HoDoKu's logo (`src/ui/HodokuMark.tsx`). Every rating is written as one number, without a comma, dot or space, in all languages. In Import it stands under HoDoKu's.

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

## 3. Your best five

**Not built.** The owner decided on two lists, kept apart, and Astra's rule for credit is used.

```
Best five without help     2156 
3000    2400    2030    1720    1630 

Best five with help        1990       estimated credit
2240*   2230*   1880    1800*   1800 
* a hint was used
```

- **Without help:** the average of your five hardest puzzles, solved with no help at all. No credit is worked out. It is the puzzle's own rating, or 3000 if that is lower.
- **With help:** the average of your five best credits, from puzzles where you had some help. You get credit for the part you did yourself, and it is called *estimated credit*.
- **A puzzle stands in one list,** by how it was solved. Five different puzzles are needed. Before that, the list shows the ones it has and "3 of 5".
- It is off until you turn it on. There is no clock in it, and a new puzzle can never lower either list. The app never sends them.
- **What you did alone stays.** If you later solve the same puzzle with help, the earlier line without help is untouched.
- **A puzzle whose solution was shown** can't give a line without help afterwards, also not after Restart.

An example. The puzzle worked by hand in [the overview](sudokui-rating.md) is rated 1730. Most of that is one hard step. You ask for a hint there and do the rest alone. The rest by itself would be a puzzle of 1,250, so that is your credit.

**Whether you had help, and what it takes, are two questions.** A Check takes only 10 points, but it still puts the puzzle in the list with help. So does anything else in the table below that takes points.

### What help takes

Help isn't simply on or off. Colouring the cells that share a row is not the same as being shown an X-Wing.

| What you use | What it takes from this puzzle |
|---|---|
| Highlights, colours, the ring round pairs, the set tracker, conflicts in red, your own marks and the app's tidying of them, undo, pause, Learn | Nothing |
| Check, or a hint that only answers that something is wrong | 10 points. Showing the right digit is a reveal and costs like a hint, so the app must ask before it does |
| A hint that gives a digit | That digit's share of the whole puzzle, about 10 to 15 points |
| A hint on a simple step: locked candidates or a pair | One share of the simple steps |
| A hint on a harder step | One share of the hard steps |
| Only the technique's name, from a hint, a Scan or the hardest step in the card | Half a share. If you then ask to see the step, only the other half |
| Auto candidates, Fill once, or the chain trainer, which switches them on | 100 points, once per puzzle |
| Steps, a jump ahead, or the full solution | Everything. The puzzle gives no line |

**Where the shares come from.** A puzzle's work can be split into digits, simple steps and hard steps, with the first wall among the hard ones. The recipe also counts the rounds of each kind. One hint takes one round's share of its own kind. When a kind is used up, more hints of it cost nothing. A hint for every digit leaves exactly 0.

What that means in points on the 250 S puzzles: the middle value, and the range for 8 of 10 puzzles.

| Puzzles | Typical rating | A digit | A simple step | The first hard step |
|---|---|---|---|---|
| Digits only | 960 | 11 (9 to 12) | | |
| Simple steps | 1500 | 12 (12 to 13) | 126 (78 to 232) | |
| One hard round | 1860 | 13 (13 to 14) | 43 (0 to 68) | 448 (360 to 565) |
| Two or three hard rounds | 2180 | 14 (13 to 14) | 47 (29 to 64) | 196 (135 to 266) |
| Four or more | 2320 | 14 | 38 (31 to 48) | 100 (60 to 113) |

**The 100, the 10 and the half are judgements, not measurements.** Writing all the pencil marks of a new puzzle takes perhaps 3 to 6 minutes. 100 points stands for less than that, so it is at the gentle end.

**The app tells you the price first.** Before the first hint: "On this puzzle a hint costs about 10 points for a digit, 40 for a simple step and 480 for a hard one. The name alone costs about half or less." It always shows all the prices, never which kind comes next, because that would be a hint in itself. After a hint: "Finish it and it still counts as 1250."

### The exact rule

1. **Parts.** From [the definition](sudokui-rating-definition.md), sections 5 to 7, in milliseconds: D = digits. S = the rounds on rung 0. H = the rounds on rung 1 and up, plus the wall. nD = open cells at the start. nS and nH = the number of rounds in S and in H. The answer in section 1 of the definition gives only the sum of all rounds, so the engine must also hand out this split, and the fixed form for rule 8.
2. **Kinds,** by the app's name for the step. *Digit:* Full House, Naked Single, Hidden Single. *Simple:* Locked Candidates (Pointing and Claiming), Locked Pair, Naked Pair, Hidden Pair. *Hard:* everything else.
3. **Counts,** kept for each puzzle. d = digits the app gave. s and h = half shares of simple and hard steps: a step's name is 1, and a step shown is 2 in all. m = 1 if Auto candidates, Fill once or the chain trainer was used. c = Checks, and hints that only answer that a digit or a pencil mark is wrong.
   - *Name:* Hint's first press. A Scan, for the step that Hint would name at that moment. The hardest step in the info box, when it is shown during a game. The name of a digit step is free.
   - *Shown:* a hint in full, a row opened in Scan, "Show me" under Check, and each easier step it plays. If these also give digits, they go into d.
   - Asking for the same step or the same Check again while nothing on the board has changed is free, also if you asked for something else in between. Otherwise every hint counts, also one you have had before. A question you cancel, or a hint that finds nothing, costs nothing.
4. **No hard part?** If nH = 0, add h to s. A part the puzzle doesn't have costs nothing.
5. **What is left.** S' = floor(S x (2nS - min(s, 2nS)) / 2nS), and H' in the same way. A part without rounds is 0. W = floor((D + S' + H') x (nD - min(d, nD)) / nD).
6. **Credit (Astra's rule).** Let r(x) = 500 x log2(1 + x / 100). B is the work of the whole puzzle and W' = floor((W + 500) / 1000), both in seconds. If B is 0, the credit is 0. Otherwise credit = r(W') x min(1, 3000 / r(B)) - 100m - 10c, never below 0, rounded to the nearest 10. The middle factor brings a puzzle above 3000 down to 3000 *before* help is taken off. In my first rule the limit came last, and help on the hardest puzzles was free. Three examples: a 3900 with Auto candidates and five Checks gives 2850. The same puzzle with half its work left gives 2620. A 1730 with Auto candidates and five Checks gives 1580. "Beyond this rating" gives no credit. It gets a mark for having been solved, with the help shown beside it.
7. **The help stays with the puzzle,** finished or not, through Restart, leaving, and playing it again later. So the app also keeps the counts of the puzzles you started that have no line. My first text kept the last 200, but then the help on an older puzzle is forgotten. How long to keep them is open. They stay on the device and are not in the history file. If Steps, a jump ahead or the full solution was used, that stays too, and the puzzle gives no new line. A line it already has stays.
8. **A line** is one finished puzzle, also one with credit 0, which stays in the list of finished puzzles and never among the five: its 81 characters in the definition's fixed form, the day, d, s, h, m and c. No points and no time. The day may be missing.
9. **Order.** Higher credit first. Then the 81 characters, smallest text first, then less help (h, s, d, m, c in that order), then the earlier day. No day comes last.
10. **Keeping and joining.** Put all lines in this order and keep the first line of each puzzle. Do this for each year, and once for lines without a day. No line is dropped. An earlier text kept the first 50, and Astra asked what happens when a player removes puzzles. The answer: from the 46th removed puzzle on, the five were wrong or missing in 200 of 200 made-up lists. A line is about 100 bytes, so a thousand finished puzzles take about 100 kB. The lifetime list is all of these, joined by the same rule.
11. **Each list's number** is the sum of its first five credits divided by 5. Before that, show "3 of 5". The one to beat is the fifth. Puzzles the player has removed are a set that only grows. They are skipped when the five are picked.
12. **A new version of the scale** starts new lists. The old ones are kept as they were, with their version.

More help never raises the credit, and the order of the help doesn't matter.

**Two additions from Astra's third review, before any code:**

- **Having had help is one thing, and its price is another.** Some help is free: the name of a digit step, or a kind that is already used up. The puzzle still had help. So a line also says yes or no to help, and that alone decides whether it may stand in the list without help. The counts only decide the price.
- **What has been paid for is saved with the game.** Rule 3 says that asking for the same step again on an unchanged board is free. That has to hold after a reload too, or the same hint is paid for twice. So the saved game also keeps what was shown, and on which board.

### What counts

| What happens | |
|---|---|
| Finished, however slowly, over several evenings if you like | Counts |
| Left, and finished another day | Counts then. Leaving never costs anything |
| Opened from a link that holds only the puzzle | Counts. A shared link is marked as one today, a bare address with only the givens isn't yet |
| Opened with digits or marks already on the board | Doesn't count |
| Typed, pasted or scanned puzzle | Doesn't count for now. The app can't see what you did on paper |
| Practice, or less than 0.4 seconds per empty cell | Doesn't count |

**Cheating.** Solve it, take a picture, start over and type it in fast: that gains nothing, because there is no clock and the help stays. Someone who solves it elsewhere can't be stopped, and it hurts nobody. There is no list, no ranking and no prize. This is not an app to beat.

### Worked examples, which are also the test cases

A star marks a line in the list with help.

| Game | Puzzle | What happened | Line | Without help | With help |
|---|---|---|---|---|---|
| 1 | 1050 | alone | 1050 | 1 of 5 | 0 of 5 |
| 2 | 1430 | alone | 1430 | 2 of 5 | |
| 3 | 1210 | alone | 1210 | 3 of 5 | |
| 4 | 1730 | a hint on a hard step (W-Wing) | 1250* | | 1 of 5 |
| 5 | 1630 | alone | 1630 | 4 of 5 | |
| 6 | 1380 | alone | 1380 | 1340 | |
| 7 | 1840 | a hint on a simple step (Naked Pair) | 1800* | | 2 of 5 |
| 8 | 1720 | alone | 1720 | 1474 | |
| 9 | 2030 | alone | 2030 | 1638 | |
| 10 | 1500 | alone, 40 minutes | 1500 | 1662 | |
| 11 | 2400 | alone | 2400 | 1856 | |
| 12 | 1200 | a hint for one digit | 1190* | | 3 of 5 |
| 13 | 3220 | alone, counts as 3000 | 3000 | 2156 | |
| 14 | 2030 | puzzle 9 again, turned and relabelled | none new | 2156 | |
| 15 | 1900 | with Auto candidates | 1800* | | 4 of 5 |
| 16 | 1730 | puzzle 4 again, now without a hint | 1250* as before | | 4 of 5 |
| 17 | 1900 | two Checks, then left | none | | |
| 18 | 1900 | puzzle 17 again, started over and finished alone | 1880* | | 1584 |
| 19 | 2600 | alone, typed in by the player | none | | |
| 20 | 2380 | a hint on one of its three hard steps | 2240* | | 1794 |
| 21 | 2350 | a hard step named, not shown, asked twice on the same board | 2230* | | 1990 |
| 22 | 1950 | a hint for every digit | 0, never among the five | | 1990 |
| 23 | | the player removes puzzle 11 | | 1976 | 1990 |

The puzzles with hints have these parts. Number 4 is real. The others are made up.

| Game | D | S | H | nD | nS | nH |
|---|---|---|---|---|---|---|
| 4 | 404216 | 57800 | 540312 | 53 | 1 | 1 |
| 7 | 480000 | 210000 | 492000 | 51 | 3 | 1 |
| 12 | 428000 | 0 | 0 | 51 | 0 | 0 |
| 20 | 640000 | 480000 | 1500000 | 54 | 3 | 3 |
| 21 | 520000 | 400000 | 1590000 | 53 | 2 | 2 |

### This year, and your usual time

**This year** is the same rule for each list, counting only this calendar year. It appears from your second year, beside your rating. A lifetime best goes quiet: in simulation 19 of every 100 games raise it in games 11 to 50, 4 in games 51 to 200, one or two in games 201 to 500, and fewer than one after that.

**Your usual time** is Astra's idea. One line for each of HoDoKu's levels, from your last 20 solves there without hints. Sort the times, drop a quarter of them from each end, rounded down, and show the shortest and longest of the rest to the nearest minute. Show it from 8 solves. Solves with Auto candidates have a line of their own, for each level. A puzzle you started over or had solved before is left out.

Example: 31, 18, 22, 25, 19, 24, 45, 17, 21, 23, 20, 28, 16, 22, 26, 19, 24, 33, 20 and 21 minutes give "20 to 25 minutes".

The minutes never become points, and the app never calls a change progress. In simulation both ends of the range come out lower from one set of 20 to the next in 32% of cases for a player who hasn't changed.

### Why this rule

**Version 1 had two faults, and Astra found both.** One hard solve could move the number from 1050 to 2400, and a Check in the last second of twenty games cost 410 points. Now a new puzzle moves it by a fifth of the gap between that puzzle and the one it pushes out, and a Check costs 10 points on one puzzle.

**How the simulated players work.** There are five kinds, from "easy only" to expert. Each player has a level they can reach. The further a puzzle lies above it, the smaller the chance of solving it alone. Each puzzle can also be easier or harder for a player than its number says, typically by up to 180 points. How often they ask for help is made up. So these figures take our rating to be right apart from random error. They can compare rules. They can't show that a rule is good.

**Is weighing help a good idea?** The owner asked, and I looked for a reason to say no. There is one, and it is why there are two lists. These figures are for one number with both kinds of solve in it:

| Simulated players, 200 games | A hint ends it | **One share per hint** |
|---|---|---|
| A finished game with a hint raises the number, games 11 to 50 | never | 23 in 100 |
| Equal players with different habits (never ask, ask when stuck, ask a little more): how far apart the middle 80% end up | 297 points | 194 |
| Someone who can do 300 points less, but asks, passes a stronger player who never asks | 6% | 43% |
| How well the number orders players by what they can do alone, when some never ask and some ask often (1 is perfect) | 0.86 | 0.79 |

So weighing help is kinder and gives a reason to finish, but it says less about who is stronger. Astra wanted the first help to end it, and I wanted one weighed number. Two lists give both: the list without help keeps its meaning, and help still counts for something in the other. **No ranking or prize may ever rest on either number.**

What else was tried:

| Rule | Why not |
|---|---|
| Fixed points for each hint, such as 10, 50 and 300 | Too kind when one step is the whole puzzle, far too hard on long puzzles |
| A hint takes its whole part | The simplest rule, and it orders players just as well. But someone who does every hard step except the last, and asks once, gets about 500 points too little |
| Half a share for each hint | Someone who can do 300 points less then passes the stronger player 7 times in 10 |
| A note of every single step, so that the same step never costs twice, and a button "I had this one" | Fairer in small ways, but the exact rule grows from 12 points to 16, and every puzzle needs a list of the steps you had. It can be added later without changing the scale |

**Why five puzzles, and not one or ten?** For a player who asks when stuck and always finishes, 200 games, with help weighed as above. (Astra proposed the best one without any help. When only solves without help count, two equal players differ by 278 points with the best one and by 161 with the best five.)

| | First number after | Two equal players differ by (middle 80%) | Biggest single rise, 1 player in 10 |
|---|---|---|---|
| Best one | 1 puzzle | 242 | 302 |
| Best three | 3 | 175 | 146 |
| **Best five** | **5** | **153** | **104** |
| Best ten | 10 | 123 | 65 |

Ten is steadier. Five gives the first number in half the time and fits on one line.

### What it can't say

- **How good you are.** It says what you have done. In simulation a player who never changed gained 130 to 225 points between game 50 and game 200.
- **What you usually manage.** It is a peak. In simulation, players get through a new puzzle at their own number alone only 10 to 50% of the time.
- **How you solved it.** Guessing counts, and the app can't see it. A computer player that knows only the simple methods needs about four guesses for a puzzle rated 2600 to 2790.
- **Exactly what a hint was worth.** A player who needs help with every hard step gets the rating of the rest, exactly, on 98.6% of 904 puzzles. One who can do triples and short chains, and asks only for the longer ones, usually gets about 245 points too little.
- **What you had already found.** If you keep only partial notes, the app can't see what you have crossed out, and a hint may name a step you have done. It still counts. On 152 puzzles a player who had done the first hard step alone was typically named three old steps first, which costs 190 points.
- **Anything proven on real players.** Every player figure here is simulated. Astra suggests a small study of its own on how far a hint reveals the rest of a puzzle, before the prices are called more than judgements.

### Keeping it, and moving it to another device

The lists are saved in the history file (section 5). If a puzzle is in two copies, the better line in each list counts.

**The lists have their own switch.** It is off until you press Start, and only games you begin after that count. Turning it off deletes the lists, and bringing in an old copy must not switch it on again. They always use sudokUI's scale and say so, whichever number the header shows. Your usual time belongs to the same switch.

**What the app must change first**

| Today | Needed |
|---|---|
| Restart clears the help of any puzzle that isn't a daily or a door | The help stays, and so does the mark that the solution was shown |
| A shared link, a position, a practice, a daily and a door are marked. New game, typed, pasted and scanned can't be told apart | A note on every game, kept through Restart |
| Check explains why a digit is wrong, and sometimes that explanation gives the right one | Asking before the right digit is shown |
| Scan lists the names of many steps at once, and gives a whole step to a mouse that rests on a row and to a screen reader, but not to a finger | The same act shows the same thing, and costs the same, for everyone |
| "Everything in this box counts as help" | What each thing in the box costs |

## 4. New game keeps the puzzle you are in

**In the app.** New game, Surprise me, the S puzzles, Aim for a rating, Practice and the examples in Learn used to throw the current game away without a word. The app already had one place for a game set aside, for links, imports and the daily. Now every game chosen in the app uses it, except that one practice still replaces another.

If a game already waits there, and both hold real work, the app asks which one to keep. Real work is a minute on the clock or five digits of your own. An untouched game is never asked about. A link from outside, Import and a Learn page's Practice link never ask. They keep the game that holds real work, or of two alike the one played longer, and say which one went. The old rule kept the game with the most filled cells, so one tap on "Fill once" could push out a 45 minute game. The details are in [new-game.md](new-game.md).

## 5. A copy of your history

**Not built.** Settings would get *Save a copy*, *Copy as text* and *Bring in a copy*. No account. We never hold the file.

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
| Later: the two lists of best five | Names, e-mail, time of day, moves |
| The version, and the day the copy was made | |

**How bringing in works.** The history in the file is a set of blocks, each under a random name that is never sent (rules 1 and 2). The blocks you bring in are kept beside your own and never mixed into them. What you see is worked out from all the blocks: counts are added, the best time wins, days are joined.

- 40 solves on the phone and 25 on the laptop make 65.
- The same file twice changes nothing. Of two blocks with one name, the larger wins.
- The order doesn't matter. In 4,000 made-up histories on three devices, no order gave another answer and no solve was counted twice.
- It is all or nothing: one write in one place. If storage is full, nothing changes.
- You see a preview first and can cancel. A file that is damaged, over 1 MB or from a newer version is refused, with the reason.
- You can take a brought-in copy out again at any time. Your own history was never touched, so there is no undo that runs out. "Erase play history" must delete the brought-in copies too, and later the rating's lists, the help counts among them.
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
| Done | New game keeps your puzzle. A daily keeps its help. The engine, with a Python version. The setting and the card, with the SE rating | |
| 1 | "Harder than 38% of our puzzles" | The fixed set of 2,500 puzzles |
| 2 | The bookkeeping of help: the table at the end of section 3 | |
| 3 | Your best five, first as an option for those who want to try it | Step 2 |
| 4 | A copy of your history | The five rules in section 5, worked out in full. The privacy page must describe the file first |

HoDoKu stays the default until the owner is happy, and the gate in [sudokui-rating-next.md](sudokui-rating-next.md) is passed.

## 8. After the personal rating: the article and the checker

**Not built.** The owner asked for both on 24 December 2026, and for the article to wait until the personal rating is in the app.

- **An article, "Why the sudokUI rating?",** on the public pages. It says how the rating works, where the code is and how others can use it, and invites them to. It explains that a level's name and a number are two different things, and what HoDoKu's score is good at: it counts every step, so it says a lot about how long and tedious a puzzle is. The idea comes from chess and climbing.
- **Every claim in it needs data behind it.** Before it is written, the claim about HoDoKu and tedious puzzles is checked against solving times as our own is.
- **The personal rating** moves with many solves, somewhat like a moving average. One solved 2200 doesn't make anyone a 2200 player. Section 3's average of five is one way to do that, and the owner's wish is weighed there before anything is built.
- **The public checker** shows our rating first, then the SE rating, then HoDoKu's, each with its own picture to save. Today it shows HoDoKu's alone. Ours keeps the word Preview there until it has passed its test.
