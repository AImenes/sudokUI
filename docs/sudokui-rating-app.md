# The sudokUI rating in the app

Version 2 of the design, 24 December 2026. A proposal: nothing here is in the app yet. The overview is [sudokui-rating.md](sudokui-rating.md).

"Tested" below means that the app's own code was run in a lab copy, at commit `5e17c78`. No browser or phone was used.

## 1. The setting changes a number, and nothing else

Settings gets one choice, **Rating**: *HoDoKu* (the default) or *sudokUI*, which is marked as a preview, here and in the info box, until the gate in [the testing plan](sudokui-rating-next.md), section 4, is passed. With sudokUI chosen, our number takes HoDoKu's place in four spots, always under its own name: the header, the title of the browser tab, the line you see when you win, and the top of the info box.

| Never changes with the setting |
|---|
| The level names Easy, Medium, Hard, Unfair and Extreme. They stay HoDoKu's |
| New game's levels, Surprise me and Aim for a rating |
| The numbers and the order of the S puzzles |
| Best times and records per level, streaks, technique records |
| Links, share texts, pictures, and what the app sends. They keep HoDoKu's number. Where it stands without a name today, under a shared picture, on the Advent doors and in the line you share for a daily or a door, HoDoKu's name is added |
| Saved games. Import and the public rating page, which show both numbers with HoDoKu's first |
| Which steps Hints and Steps show |

**Why the names stay.** If they followed our number, 99 of the 250 S puzzles and 239 of the 451 dailies would get another name, and sorting S by our number would move 242 of its 250 puzzles. A preference must not rearrange what someone has already played.

So the header can say "1,730 · Hard", and the two say different things: the level says mostly what kind of steps the puzzle needs, and the number says how much work it is. They agree on the whole and differ on single puzzles:

| HoDoKu's level (50 S puzzles each) | Our number: lowest | Middle | Highest |
|---|---|---|---|
| Easy | 730 | 960 | 1,660 |
| Medium | 1,270 | 1,500 | 2,010 |
| Hard | 1,520 | 1,850 | 2,420 |
| Unfair | 1,510 | 2,030 | 2,660 |
| Extreme | 1,940 | 2,280 | 2,640 |

- The small gauge in the header belongs to HoDoKu's score, so it is hidden while our number is shown.
- "Hide difficulty while playing" hides all three ratings, the level, the "Harder than 38%" line, the breakdown and every mark such as "beyond this rating". It also hides the prices of hints and the "it still counts as" message in section 3, because they give the difficulty away. The app then only says that a hint costs points.
- Developer mode shows an older sudokUI figure and subtracts HoDoKu's score from it. That figure is a sum of step prices, not this rating. It is renamed "path cost", and the subtraction goes.

### What the header and the info box show

| | Header | Info box |
|---|---|---|
| Ordinary puzzle | 1,730 | 1,730 |
| Estimate below 3,000 | ~1,990 | about 1,990, Estimate |
| 3,000 or more | 3,000+ | 3,000+, Estimate: 3,900 |
| Beyond this rating | no number | Beyond this rating |

```
sudokUI rating   1,730           preview
Harder than 38% of our puzzles

Placing digits                 40%
Working the grid               11%
When pairs weren't enough      49%

HoDoKu             862, Hard    adds up a price for every step
Sudoku Explainer   4.2          rates the hardest step

Hardest step   Show             counts as help while you play
```

- **None of these numbers goes into another.** They are shown side by side because they answer different questions.
- **"Harder than 38%"** compares with a fixed set of 2,500 puzzles from New game, 500 at each of HoDoKu's five levels. The set gets a date and is published with the definition, so the line never drifts. Puzzles with the same rating count half. In our lab set of 12,472 generated puzzles, with each level counted equally, 1,000 is harder than 6%, 1,500 than 25%, 2,000 than 53% and 2,400 than 83%.
- **The hardest step's name** comes from the app's own solution, never from the recipe. It is hidden until you ask. During a game, asking counts as help (section 3).
- Sudoku Explainer's rating is worked out only when the box is open, in the background and with a time limit.

## 2. Every answer the rating can give

An answer has a status and a version number. Only "rated" carries a number.

| Status | Meaning | What the player sees | Kept? |
|---|---|---|---|
| Rated | One solution, and the recipe finished | The number | Yes |
| Already solved | The grid is full and correct | "Already solved" | Yes |
| Not valid | Not 81 cells, a strange sign, or the same digit twice in a row, column or box | "Not a valid sudoku", and where the fault is | Yes |
| No solution | Breaks no rule so far, but can't be finished | "No solution" | Yes |
| Several solutions | More than one way to finish | "More than one solution" | Yes |
| Beyond this rating | One solution, but the recipe can't finish it | "Beyond this rating", and HoDoKu's number under HoDoKu's name | Yes |
| Cancelled | The player moved on | Nothing | No |
| Timed out | The device didn't finish in time | "Not worked out. Try again" | No |

- The checks run in this order: signs, clashes, full grid, number of solutions, rating.
- The last two say something about this attempt, not about the puzzle. A timeout must never turn into "beyond this rating".
- The work runs in a background worker that can be cancelled. If the player opens another puzzle, only the newest request may answer.
- While we wait, the header shows "…". HoDoKu's number is never shown under our name.
- A puzzle without a number never enters a personal record. There is one exception: "Beyond this rating", solved without a hint, counts as 3,000 (section 3, rule 6).

This also rules out two faults in our older lab programs. They give a finished grid the rating 0 and the name Easy, and they call a grid with two equal digits in a row "no solution".

## 3. Your rating

**You get credit for the part of a puzzle you did yourself. Your rating is the average credit of your five best puzzles.**

```
Your rating   1,916
The average of your five best puzzles

2,400    2,030    1,800*    1,720    1,630
* with a hint. The puzzle is 1,840. The other four: no hints
Any new puzzle that gives you more than 1,630 raises it.

Your usual time, Hard: 20 to 25 minutes
Half of your last 20 solves without hints took this long.
```

It uses the same scale as the puzzles. There is no clock in it, and a new puzzle can never lower it. The app never sends it. It leaves the device only if you save a copy of your history yourself (section 5).

An example. The puzzle worked by hand in [the overview](sudokui-rating.md) is rated 1,730. Most of that is one hard step. You ask for a hint there and do the rest alone. The rest by itself would be a puzzle of 1,250, so that is your credit.

### What help takes

Help isn't simply on or off. Colouring the cells that share a row is not the same as being shown an X-Wing.

| What you use | What it takes from this puzzle |
|---|---|
| Highlights, colours, the ring round pairs, the set tracker, conflicts in red, your own marks and the app's tidying of them, undo, pause, Learn | Nothing |
| Check, or a hint that only answers that something is wrong | 10 points |
| A hint that gives a digit | That digit's share of the whole puzzle, about 10 to 15 points |
| A hint on a simple step: locked candidates or a pair | One share of the simple steps |
| A hint on a harder step | One share of the hard steps |
| Only the technique's name, from a hint, a Scan or the hardest step in the info box | Half a share |
| Auto candidates, Fill once, or the chain trainer, which switches them on | 100 points, once per puzzle |
| Steps, a jump ahead, or the full solution | Everything. The puzzle doesn't count |

**Where the shares come from.** A puzzle's work can be split into digits, simple steps and hard steps, with the first wall among the hard ones. The recipe also counts the rounds of each kind. One hint takes one round's share of its own kind. When a kind is used up, more hints of it cost nothing. A hint for every digit leaves exactly 0.

What that means in points on the 250 S puzzles: the middle value, and the range for 8 of 10 puzzles.

| Puzzles | Typical rating | A digit | A simple step | The first hard step |
|---|---|---|---|---|
| Digits only | 960 | 11 (9 to 12) | | |
| Simple steps | 1,500 | 12 (12 to 13) | 126 (78 to 232) | |
| One hard round | 1,860 | 13 (13 to 14) | 43 (0 to 68) | 448 (360 to 565) |
| Two or three hard rounds | 2,180 | 14 (13 to 14) | 47 (29 to 64) | 196 (135 to 266) |
| Four or more | 2,320 | 14 | 38 (31 to 48) | 100 (60 to 113) |

**The 100, the 10 and the half are judgements, not measurements.** Writing all the pencil marks of a new puzzle takes perhaps 3 to 6 minutes. 100 points stands for less than that, so it is at the gentle end.

**The app tells you the price first.** Before the first hint: "On this puzzle a hint costs about 10 points for a digit, 40 for a simple step and 480 for a hard one. The name alone costs about half or less." It always shows all the prices, never which kind comes next, because that would be a hint in itself. After a hint: "Finish it and it still counts as 1,250."

### The exact rule

1. **Parts.** From [the definition](sudokui-rating-definition.md), sections 5 to 7, in milliseconds: D = digits. S = the rounds on rung 0. H = the rounds on rung 1 and up, plus the wall. nD = open cells at the start. nS and nH = the number of rounds in S and in H. The answer in section 1 of the definition gives only the sum of all rounds, so the engine must also hand out this split, and the fixed form for rule 8.
2. **Kinds,** by the app's name for the step. *Digit:* Full House, Naked Single, Hidden Single. *Simple:* Locked Candidates (Pointing and Claiming), Locked Pair, Naked Pair, Hidden Pair. *Hard:* everything else.
3. **Counts,** kept for each puzzle. d = digits the app gave. s and h = half shares of simple and hard steps: a step's name is 1, and a step shown is 2 in all. m = 1 if Auto candidates, Fill once or the chain trainer was used. c = Checks, and hints that only answer that a digit or a pencil mark is wrong.
   - *Name:* Hint's first press. A Scan, for the step that Hint would name at that moment. The hardest step in the info box, when it is shown during a game. The name of a digit step is free.
   - *Shown:* a hint in full, a row opened in Scan, "Show me" under Check, and each easier step it plays. If these also give digits, they go into d.
   - Asking for the same step or the same Check again while nothing on the board has changed is free, also if you asked for something else in between. Otherwise every hint counts, also one you have had before. A question you cancel, or a hint that finds nothing, costs nothing.
4. **No hard part?** If nH = 0, add h to s. A part the puzzle doesn't have costs nothing.
5. **What is left.** S' = floor(S x (2nS - min(s, 2nS)) / 2nS), and H' in the same way. A part without rounds is 0. W = floor((D + S' + H') x (nD - min(d, nD)) / nD).
6. **Credit.** work = floor((W + 500) / 1000). Credit = 500 x log2(1 + work / 100) - 100m - 10c, rounded to the nearest 10, never below 0 or above 3,000. Without help this is the puzzle's own rating, or 3,000 if that is lower. "Beyond this rating" gives 3,000 if d = s = h = 0, also with Checks or Auto candidates, and nothing with a hint.
7. **The help stays with the puzzle,** finished or not, through Restart, leaving, and playing it again later. So the app also keeps the counts of the last 200 puzzles you started that have no line. They stay on the device and are not in the history file. If Steps, a jump ahead or the full solution was used, that stays too, and the puzzle gives no new line. A line it already has stays.
8. **A line** is one finished puzzle with credit above 0: its 81 characters in the definition's fixed form, the day, d, s, h, m and c. No points and no time. The day may be missing.
9. **Order.** Higher credit first. Then the 81 characters, smallest text first, then less help (h, s, d, m, c in that order), then the earlier day. No day comes last.
10. **Keeping and joining.** Put all lines in this order, keep the first line of each puzzle, then the first 50. Do this for each year, and once for lines without a day. The lifetime list is all of these, joined by the same rule.
11. **Your rating** is the sum of the first five credits divided by 5. Before that, show "3 of 5". The one to beat is the fifth. Puzzles the player has removed are a set that only grows. They keep their place among the 50 and are skipped when the five are picked.
12. **A new version of the scale.** In every file, work out each line again from its counts and the puzzle's new parts. Then join.

More help never raises the credit, and the order of the help doesn't matter.

### What counts

| What happens | |
|---|---|
| Finished, however slowly, over several evenings if you like | Counts |
| Left, and finished another day | Counts then. Leaving never costs anything |
| Opened from a link that holds only the puzzle | Counts |
| Opened with digits or marks already on the board | Doesn't count |
| Typed, pasted or scanned puzzle | Doesn't count for now. The app can't see what you did on paper |
| Practice, or less than 0.4 seconds per empty cell | Doesn't count |

**Cheating.** Solve it, take a picture, start over and type it in fast: that gains nothing, because there is no clock and the help stays. Someone who solves it elsewhere can't be stopped, and it hurts nobody. There is no list, no ranking and no prize. This is not an app to beat.

### Worked examples, which are also the test cases

| Game | Puzzle | What happened | Credit | Your rating | To beat |
|---|---|---|---|---|---|
| 1 | 1,050 | alone | 1,050 | 1 of 5 | |
| 2 | 1,430 | alone | 1,430 | 2 of 5 | |
| 3 | 1,210 | alone | 1,210 | 3 of 5 | |
| 4 | 1,730 | a hint on a hard step (W-Wing) | 1,250 | 4 of 5 | |
| 5 | 1,630 | alone | 1,630 | 1,314 | 1,050 |
| 6 | 1,380 | alone | 1,380 | 1,380 | 1,210 |
| 7 | 1,840 | a hint on a simple step (Naked Pair) | 1,800 | 1,498 | 1,250 |
| 8 | 1,720 | alone | 1,720 | 1,592 | 1,380 |
| 9 | 2,030 | alone | 2,030 | 1,722 | 1,430 |
| 10 | 1,500 | alone, 40 minutes | 1,500 | 1,736 | 1,500 |
| 11 | 2,400 | alone | 2,400 | 1,916 | 1,630 |
| 12 | 1,200 | a hint for one digit | 1,190 | 1,916 | 1,630 |
| 13 | 3,220 | alone, counts as 3,000 | 3,000 | 2,190 | 1,720 |
| 14 | 2,030 | puzzle 9 again, turned and relabelled | 2,030 | 2,190 | 1,720 |
| 15 | 1,900 | with Auto candidates | 1,800 | 2,206 | 1,800 |
| 16 | 1,730 | puzzle 4 again, now without a hint | 1,250 | 2,206 | 1,800 |
| 17 | 1,900 | two Checks, then left | none | 2,206 | 1,800 |
| 18 | 1,900 | puzzle 17 again, started over and finished alone | 1,880 | 2,222 | 1,800 |
| 19 | 2,600 | alone, typed in by the player | none | 2,222 | 1,800 |
| 20 | 2,380 | a hint on one of its three hard steps | 2,240 | 2,310 | 1,880 |
| 21 | 2,350 | a hard step named, not shown, asked twice on the same board | 2,230 | 2,380 | 2,030 |
| 22 | 1,950 | a hint for every digit | none | 2,380 | 2,030 |
| 23 | | the player removes puzzle 11 | | 2,276 | 1,880 |

The puzzles with hints have these parts. Number 4 is real. The others are made up.

| Game | D | S | H | nD | nS | nH |
|---|---|---|---|---|---|---|
| 4 | 404216 | 57800 | 540312 | 53 | 1 | 1 |
| 7 | 480000 | 210000 | 492000 | 51 | 3 | 1 |
| 12 | 428000 | 0 | 0 | 51 | 0 | 0 |
| 20 | 640000 | 480000 | 1500000 | 54 | 3 | 3 |
| 21 | 520000 | 400000 | 1590000 | 53 | 2 | 2 |

### This year, and your usual time

**This year** is the same rule, counting only this calendar year. It appears from your second year, beside your rating. A lifetime best goes quiet: in simulation 19 of every 100 games raise it in games 11 to 50, 4 in games 51 to 200, one or two in games 201 to 500, and fewer than one after that.

**Your usual time** is Astra's idea. One line for each of HoDoKu's levels, from your last 20 solves there without hints. Sort the times, drop a quarter of them from each end, rounded down, and show the shortest and longest of the rest to the nearest minute. Show it from 8 solves. Solves with Auto candidates have a line of their own. A puzzle you started over or had solved before is left out.

Example: 31, 18, 22, 25, 19, 24, 45, 17, 21, 23, 20, 28, 16, 22, 26, 19, 24, 33, 20 and 21 minutes give "20 to 25 minutes".

The minutes never become points, and the app never calls a change progress. In simulation both ends of the range come out lower from one set of 20 to the next in 32% of cases for a player who hasn't changed.

### Why this rule

**Version 1 had two faults, and Astra found both.** One hard solve could move the number from 1,050 to 2,400, and a Check in the last second of twenty games cost 410 points. Now a new puzzle moves it by a fifth of the gap between that puzzle and the one it pushes out, and a Check costs 10 points on one puzzle.

**How the simulated players work.** There are five kinds, from "easy only" to expert. Each player has a level they can reach. The further a puzzle lies above it, the smaller the chance of solving it alone. Each puzzle can also be easier or harder for a player than its number says, typically by up to 180 points. How often they ask for help is made up. So these figures take our rating to be right apart from random error. They can compare rules. They can't show that a rule is good.

**Is weighing help a good idea?** The owner asked, and I looked for a reason to say no. There is one:

| Simulated players, 200 games | A hint ends it | **One share per hint** |
|---|---|---|
| A finished game with a hint raises the number, games 11 to 50 | never | 23 in 100 |
| Equal players with different habits (never ask, ask when stuck, ask a little more): how far apart the middle 80% end up | 297 points | 194 |
| Someone who can do 300 points less, but asks, passes a stronger player who never asks | 6% | 43% |
| How well the number orders players by what they can do alone, when some never ask and some ask often (1 is perfect) | 0.86 | 0.79 |

So weighing help is kinder and gives a reason to finish, but it says less about who is stronger. **For a personal record that is the right trade. For a ranking it would be the wrong one, and no ranking or prize may ever rest on this number.** Astra wanted the first help to end it. Question 5 in [the review](sudokui-rating-review.md) asks whether these figures change that.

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
- **How you solved it.** Guessing counts, and the app can't see it. A computer player that knows only the simple methods needs about four guesses for a puzzle rated 2,600 to 2,790.
- **Exactly what a hint was worth.** A player who needs help with every hard step gets the rating of the rest, exactly, on 98.6% of 904 puzzles. One who can do triples and short chains, and asks only for the longer ones, usually gets about 245 points too little.
- **What you had already found.** If you keep only partial notes, the app can't see what you have crossed out, and a hint may name a step you have done. It still counts. On 152 puzzles a player who had done the first hard step alone was typically named three old steps first, which costs 190 points.
- **Anything proven on real players.** Every player figure here is simulated. Astra would keep a combined number in Developer mode until real players have tested it. I propose to show it, last in the order of work, because it only counts what a player has done.

### Keeping it, and moving it to another device

The list is saved in the history file (section 5). If a puzzle is in both files, the better line counts. An example: a phone shows 1,530 and a laptop 1,586. One puzzle, rated 1,730, was solved on both: with a hint on the phone (1,250), with Auto candidates on the laptop (1,630). Together they show 1,736, whichever file comes first, and still 1,736 if one is brought in twice.

**Joining gives the same answer in any order.** A file drops a line for only two reasons: a better line for the same puzzle, or 50 better lines for other puzzles. Those better lines are in the file, so they come along, and the dropped line could never have come back. 8.4 million pairs of small files showed no difference either. When a file is brought in, a line is refused if its puzzle isn't 81 characters, its day isn't a date or empty, its counts aren't whole numbers from 0 up, or its m is above 1.

**Your rating has its own switch.** It is off until you press Start, and only games you begin after that count. Turning it off deletes its lists. It always uses sudokUI's scale and says so, whichever number the header shows. Your usual time belongs to the same switch. There is one exception: at the start the app can offer to count S puzzles and dailies it has noted as solved without help. A few of those may have had a hint before a restart (section 6).

**What the app must change:** Restart clears the help today, and "everything in this box counts as help" is no longer true.

## 4. New game keeps the puzzle you are in

Today New game, Surprise me, the S puzzles, Aim for a rating and Practice throw the current game away without a word. The app already has one place for a game set aside. Links, imports and the daily use it.

1. Every way to start a game sets the current one aside.
2. If a game already waits there, the one with more playing time stays. If the other has more than five minutes on the clock, the app asks which one to keep. (Five minutes is a guess.)

The time rule matters. Today the app keeps the game with the most filled cells, and one tap on "Fill once" counts as about 50. In a test, a 45 minute game lost to a 20 second one.

## 5. A copy of your history

Settings gets *Save a copy*, *Copy as text* and *Bring in a copy*. No account. We never hold the file.

| In the file | Never in the file |
|---|---|
| Solves, solves without help, best and total time per level | Any code that has gone with a sent time, or the times sent |
| Technique counts. Finished practice rounds too, once the app counts them. It doesn't today | Anything waiting to be sent |
| Results on the S puzzles | Consent, privacy choices and other settings |
| Which days the daily was solved, and which Advent doors. Dates only, no times | The game on the board, or the one set aside |
| Later: the personal rating's list | Names, e-mail, time of day, moves |
| The version, and the day the copy was made | |

**How bringing in works.** Each device's history is one block in the file, under a random name that is never sent. A block that you bring in is kept beside your own history and never mixed into it. What you see is worked out from all the blocks: counts are added, the best time wins, days are joined.

- 40 solves on the phone and 25 on the laptop make 65.
- The same file twice changes nothing. For each device the newest block wins.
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
- Turning the counts on again in the middle of a game reports that game as started. The privacy page says the first two today. We didn't find the third there, and it should be added.

The rating sends nothing new. A study that promises to send nothing must run on paper, or in a build of its own.

**One thing to change, whatever happens with the rating:** a daily solved with a hint, then restarted and solved again, can be sent as a time without help. The app does this on purpose today. Its win screen suggests the restart, and the privacy page describes it. So both texts must change with it, in all five languages.

## 7. Order of work, after the owner's go

| Step | What | Useful without the rating? |
|---|---|---|
| 1 | New game keeps your puzzle. A restarted daily keeps its help. The privacy page says what happens when the counts are turned on again | Yes |
| 2 | Save and bring in a copy. The privacy page must describe the file first, because it says today that your solves leave the device only in the ways it describes | Yes |
| 3 | The engine as a package of its own, with the definition, tests and a Python version | Yes, for others |
| 4 | The setting, the eight statuses and the info box | |
| 5 | Sudoku Explainer's rating as a module of its own, for the info box. It already works in a lab copy. Before it goes in, someone must check what its licence, the LGPL, asks of us | |
| 6 | The personal rating, with the count of help | |

HoDoKu stays the default until the owner is happy, and the gate in [sudokui-rating-next.md](sudokui-rating-next.md) is passed.
