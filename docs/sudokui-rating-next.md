# The sudokUI rating: how we find out whether it is right

24 December 2026. Nobody has been asked anything yet. Sections 2 to 4 follow what Astra and I agreed in the last review. The exact protocol is still to be written and locked. The overview is [sudokui-rating.md](sudokui-rating.md).

The tests so far use old times from two websites, and both helped to build the rating. What is missing is new people on new puzzles, and people who give up. There are three steps: ask for results that already exist, run a small pilot on paper, then one benchmark that decides.

The chances below come from simulations with made-up players. Three figures in a row mean that hard puzzles differ from each other **a little, a fair amount, or a lot** in how long they take. We don't know yet which is true. The sizes were planned with the UK exam puzzles, which had already been used. No part of the rating was changed by that.

## 1. Results that already exist

We searched for human results on classic 9x9 sudoku. **The websites could not be opened from where we work.** Unless it says "counted", the facts come from search extracts and must be checked by eye.

| Rank | Source | What it holds | Classic puzzles | Can we use it now? | How sure |
|---|---|---|---|---|---|
| 1 | **mitpuzzles.com** (MIT research lab) | Every attempt: start, finish, solved or not, each move. Abandoned puzzles are logged. Puzzles are dealt at random | Unknown | No. Ask. Their policy says anonymous data may be released | High on what is logged, low on how much is 9x9 sudoku |
| 2 | **WPF Sudoku Grand Prix**, gp.worldpuzzle.org | For each player and puzzle: solved, wrong or not sent. One 90 minute round | About 40 in 2026. Perhaps 400 to 500 since 2014 (our estimate) | Results and booklets are public. Copyright WPF, no reuse terms found. Ask | High for 2026 (counted), medium for older years |
| 3 | **Logic Masters India**, logicmastersindia.com | For each puzzle: answers sent, answers correct | Not counted. Perhaps 100 to 200 | Public pages, no terms found. Ask | Medium |
| 4 | **sudoku.coach** | Solve times by player, up to very hard classics | Another project reports 2,961 puzzles and 3,886 players, classics and variants mixed | No. Ask the author | Medium |
| 5 | **sudoku.com** | A line saying "Only …% of players were able to solve this puzzle" | One a day, if the number is real | No. The number was blank in every extract | Low |

For solving **time**, the newer dailies of sudoku.org.uk are still the best known source, if that site can be reached.

**What the owner could open, in this order**

1. **gp.worldpuzzle.org/content/sudoku-archive.** Open one Sudoku booklet from 2026. Are the first four to six puzzles headed "Classic Sudoku"? Does the results page for the same round have one column per puzzle? Repeat for a year around 2018. Look for terms of use.
2. **mitpuzzles.com.** Is there a 9x9 sudoku, and at which levels? Then ask them for one table: grid, times shown, times started, times solved, median active time.
3. **logicmastersindia.com/lmitests/?test=SM202001.** Find the table with "Submissions" and "Correct".
4. **sudoku.coach.** Terms of use and a contact address. Ask for starts as well as solves.
5. **sudoku.com/challenges/daily-sudoku.** Finish one daily and note the percentage. Do it again on another day. If it changes, it may be a real finish rate.

**The Grand Prix is the most promising that is already public.** We counted the eight result pages for 2026 in a public copy on GitHub, totals only and never names. Between 593 and 831 people took part in each round. The first four to six puzzles in each look like the classics, because their points rise in order and then start again. Between 37% and 76% of entrants solved each of them, and these shares are very steady: split the players into two random halves and the halves agree almost perfectly (0.99).

It has four limits. "Not sent" can mean out of time, skipped or stuck. The players are used to contests. The puzzles are made for speed, so few will be extreme. And one season is too small: eight rounds leave a margin of about 10 percentage points between two ratings, 40 rounds about 4 or 5.

**Rules to fix before we rate a single grid from there:** classics only, checked against the booklet. Compared only inside the same round. At least five seasons. Whole rounds resampled for the margin. The printed points shown as a rival, because they already follow the share solved closely (-0.95). No names stored, and no tuning on the result.

**Has anyone tested a sudoku rating against finish rates?** We found no peer-reviewed study that did. That doesn't prove there is none.

## 2. The pilot, on paper

Astra built a complete trial: ten people, twenty puzzles, ten printed booklets, a summary program and a private answer key. We checked it. All twenty puzzles have one solution, and all 100 printed grids match the key. Our rating, HoDoKu's and Sudoku Explainer's agree with our lab on every puzzle. We could not check pencilmark's. **It will be run in a changed form.** The table shows it. The puzzles must be new, and somebody who takes no part, and is not one of us, has to hold the key.

| | The plan |
|---|---|
| People | Ten strong solvers, ten puzzles each. The app isn't involved and sends nothing |
| Puzzles | Ones that none of the ten people has seen, and one easy warm-up that doesn't count |
| Pairs | 25 pairs, two people on each. The same person solves both puzzles of a pair, several puzzles apart |
| What makes the pilot a success | At least 32 of the 40 answers on the 20 pairs can be used, they cover at least 16 of those pairs, and at least 8 of the 10 answers on the five control pairs can be used |
| Which pairs | 20 where our rating and HoDoKu's score clearly disagree about which is harder. Five where all agree and the gap is large, to check that the method works |
| Time limit | 30 minutes for each puzzle: 5 hours at most, 3 to 4 expected. Astra's trial had 45. In simulation the shorter limit costs one or two points of accuracy |
| Written down | Solved, time ran out, used help, chose to stop, recognised the puzzle, or never started. The time. How hard it felt, from 1 to 5. If they wish, one letter for what took the most effort |
| A wrong solution | A time sheet can't show whether a grid is right, so someone checks the finished grids. A wrong one counts as not solved. Mistakes are part of what makes a puzzle hard |
| Not on the sheet | Names, moves, notes, date or time of day. Names stand only on a separate list with the codes, which is deleted on a set date |

**One rule decides each pair, and it is fixed before anyone starts.** The harder puzzle is the one that took the person longer. A puzzle they didn't finish counts as longer than one they did. Not finished means that time ran out, that they used help or chose to stop, or that the solution was wrong. If a puzzle was recognised or never started, its pair is left out for that person. Equal times or equal marks count half to each side. If they finished neither, the pair counts half to each side. The mark from 1 to 5 is reported beside it, but doesn't decide.

The rule matters more than the number of people. With five people on a pair and a limit of 45 minutes, as in Astra's trial, this is how often the verdict would be right. With 30 minutes the first row rises to 53%, 62% and 70%, and the last row is 71%, 78% and 84%:

| Rule | Hard puzzles differ a little | A fair amount | A lot |
|---|---|---|---|
| Count only who finished | 46% | 53% | 61% |
| Who took longer, unfinished counts as longer | 70% | 77% | 83% |
| The same, and the 1 to 5 mark when neither was finished | 72% | 79% | 85% |

**What the pilot can't do.** It can't say which rating is best. If the UK result holds, the 20 pairs would point our way in 77%, 91% or 98% of cases, but they would be proof in only 6%, 20% or 44%. Its job is to show whether the method works, how many finish, and how large the real test must be. If it falls short of the line in the table above, the method is changed before anything larger starts.

**The notice each solver gets first**

> This study measures how hard sudoku puzzles are. It does not measure you. You must be 18 or over. Taking part is voluntary, and you can stop at any time without giving a reason.
>
> You get a booklet with a code. You send back one sheet: how each puzzle ended, your time, and how hard it felt. Don't write your name on it.
>
> [Name] is responsible for the study. The list that links your code to you is kept apart from the results and deleted on [date]. Until then you can ask to see, correct or delete your results. After that we can't tell which are yours.
>
> The pilot is published only as totals. Please don't show the puzzles to others before [date]. Questions go to [address]. You can complain to Datatilsynet, the Norwegian Data Protection Authority.

Someone who knows the law should read this once before it is used.

## 3. The 2027 benchmark

**The question:** when two ratings clearly disagree about which of two hard puzzles is harder, which one do people agree with?

Picking such pairs is fair to both sides, because the choice uses only the ratings and never a result. It also saves work: on most random pairs the ratings agree, and those solves tell us little.

| Design | Solving attempts | Chance of showing a lead over HoDoKu's score |
|---|---|---|
| 200 random hard puzzles, five people each | 1,000 | 52%, 95%, 100% |
| 100 pairs with clear disagreement, two people each | 400 | 41%, 89%, 100% |
| 150 such pairs | 600 | 56%, 98%, 100% |

If hard puzzles differ only a little, even 150 pairs may not be enough. The test against pencilmark in section 4 is a second hurdle, with its own table there. That is why the pilot sets the final size.

**Measured, in this order**

1. Who took longer, by the rule above. This decides.
2. The share solved without help within 30 minutes.
3. The time among those who solved both.
4. Why people stopped, and how hard it felt.

**The size to plan for:** 100 pairs against HoDoKu and 150 against pencilmark, two people on each. That is 1,000 attempts, or 100 people with ten puzzles each. The pilot settles the final size. If so many strong solvers can't be found, the test against HoDoKu comes first, with 40 people. Condition 2 in section 4 then has to wait, and HoDoKu stays the default until it is met.

**One rival is left out on purpose.** The strongest we know is a research model fitted to the same UK times. Our lead over it on hard puzzles is 0.04, on a scale where 1 is a perfect order. Even 16,000 solves would show a lead that small in only 43%, 64% or 81% of cases. So we will not claim to beat it.

**The named challenger** (section 7) is scored on the same puzzles, but no pairs are chosen for it.

## 4. When our rating may become the default

HoDoKu stays the default until all seven are met:

1. **It beats HoDoKu.** On pairs where the two clearly disagree, people side with ours more than half the time, and the whole 95% interval is above 50%.
2. **It is not clearly behind the best public rival.** Against a named version of pencilmark, the interval stays above 45%. That allows us to be a little behind: the limit accepts a true share close to 45%. So passing doesn't allow the words "better than pencilmark". For those, the interval must be above 50%.
3. **It is not worse on ordinary puzzles.** A fair sample of Easy to Hard puzzles goes into the benchmark too. The limit is still to be set, and Astra suggests 2 percentage points.
4. **It doesn't mislead about finishing.** The share who finish the puzzles it calls harder may not be clearly higher than the share who finish their partners: the upper end of the 95% interval stays below 5 points.
5. **Somebody else gets the same answer,** with new puzzles and new solvers.
6. **The data are public.** Puzzles, coded results and the analysis can be downloaded. Everyone in the benchmark agrees to this before they start.
7. **The owner says yes.**

If it fails, or if nothing can be concluded, HoDoKu stays, our rating remains a choice in Settings, and the result is published all the same.

**How likely we are to pass condition 2** with about 150 pairs, two people on each (Astra's calculation):

| If people really side with us in | We pass |
|---|---|
| 50% of the answers: exactly as good as pencilmark | 34 times in 100 |
| 55% | 88 |
| 60% | 99.7 |

A rating exactly as good as pencilmark would need about 500 pairs to pass 82 times in 100. That is the price of a strict limit, and we would rather pay it than loosen it.

**Still to be settled before the lock:** how the interval is worked out when the same people meet several pairs, and the chance of meeting all the conditions at once.

**Locked and published before the first solver starts:** the version of our rating and of each rival, with settings. A fingerprint of the puzzle list, and the list itself afterwards. How pairs are chosen and dealt out. The verdict rule, the time limit and what is left out. The number of attempts, the closing date and the program that counts. The seven conditions above. The results are opened once. Puzzles and people are both redrawn for the interval, because the same people meet several pairs.

| When | What |
|---|---|
| January | Write to those who already have results. Finish the notice. Choose and lock the pilot's puzzles |
| February and March | The pilot |
| April | Set the size and publish the lock |
| May to September | The benchmark |
| October | Open the results once, publish, decide |

The hardest part is finding 100 strong solvers, or 40 for the test against HoDoKu alone. If they aren't found, the rating stays an option. That is a fine outcome too.

## 5. Getting stuck is a separate question

Time and giving up are different things. The Chinese app has finishing figures for 344 puzzles:

| Puzzles | Number | Finished |
|---|---|---|
| Singles are enough | 320 | 64% |
| Something more is needed | 24 | 34% |

The gap is 29 points [24, 34], from 63.6% and 34.3% before rounding. Even among the easy ones more than a third were left, so much of the leaving has nothing to do with difficulty. Over all 344, SE's hardest step follows giving up about as well as our rating does (0.43 and 0.38, a difference within chance). Among the 24 harder ones ours follows it at 0.53 and SE at 0.29, but the interval for ours runs from 0.13 to 0.80. Nothing is settled.

Neither challenger engine follows giving up any better. Two signs are worth testing first on new data: whether the solver has to stop and eliminate at all, and the longest single wait for a digit. Those who do finish a puzzle with such a stop are not slower than the rating says, so getting stuck and being slow may really be two things.

**So the app will not show a chance of finishing.** Before it may, all of this must be in place:

- **A clear meaning,** such as "of people who started this puzzle, the share who solved it without help within 30 minutes".
- **Everyone who started is counted,** also those who left.
- **Enough starts.** One puzzle needs about 100 to be known within 10 points, and about 400 to be known within 5.
- **Tested on new hard puzzles.** When it says 40%, close to 40% must finish, and it must do better than the level name alone.
- **Honest about people.** On a puzzle that half of all players finish, a fairly fast player may have a 73% chance and a fairly slow one 27% (simulated). One number for everyone would mislead both.

Until then, the app shows the rating alone. The name of the hardest step is not built. It would be hidden in the card until you ask for it, and during a game asking would count as help.

## 6. What we can learn without asking players for anything new

| Source | What it can tell us | What to remember |
|---|---|---|
| The pilot and the benchmark | The most by far | The app sends nothing. People take part because they said yes |
| Results that already exist | Perhaps thousands of solves | Needs permission. Costs a few letters |
| Daily times that players choose to send | Everyone gets the same puzzle and the calendar picks it, so nobody chooses an easy one | Only people who finished, and only one to two a day in November. A full year at that rate has a 17% to 54% chance of showing our lead over HoDoKu |
| Games begun and finished at each level | At which levels games are left. They can't show which step somebody gave up on | These counts exist today and are kept for three months. Keeping or publishing more needs a change to the privacy page first |

One thing comes before the daily times are used this way: the privacy page must say that the times are also used to check the rating. Since 26 December 2026 it does. The owner's private page compares our rating, SE and HoDoKu's with the median times of the closed dailies and doors ([how to read it](connect-the-analytics.md#reading-the-rating-comparison)). It is about Medium and Hard, because hardly any harder puzzle is published there. Section 8 says which times may judge which version.

**No study switch in the app in 2027.** Version 1 proposed one, off by default. On 17 December the project noted about 50 finished games a day. If 3 in 10 are hard puzzles and 1 in 10 players says yes, a switch would bring roughly 550 useful games a year. Both shares are guesses, and December has the Advent calendar. That is more than the 400 games that forty invited solvers can give us in one summer. But the solvers' puzzles are chosen to settle the question, everyone who gives up is counted, and the app doesn't have to ask anybody for anything. So I would still start with them, and look at a switch again after the benchmark. Times for puzzles that players picked themselves are not used as evidence either: strong players choose hard puzzles, and that hides how hard the puzzles are.

## 7. The named challenger

This is the engine that takes one find at a time (results in [the evidence](sudokui-rating-evidence.md), section 7). It is frozen here so that nobody can improve it after seeing new data. It is not used in the app.

It replaces our engine only if, on new data, its order of the hard puzzles fits people's times better, with a 95% interval above 0, and its rank correlation over all the new puzzles is at least 0.01 higher. The benchmark in section 3 is too small to decide this. It has up to 500 puzzles, and a true lead of 0.01 needs about 2,100 to show. Both engines are scored there and both results are published, but the decision waits for a larger set of times.

**What it takes from the first proposal** ([section 8 at commit 30cfbba](https://github.com/AImenes/sudokUI/blob/30cfbba60f275eeb32dff966e712b5b668dec43c/docs/sudokui-rating.md#8-the-exact-definition)), repeated here so that this page is enough:

- **The fixed form of the puzzle,** not of the solution. Consider the same 3,359,232 versions. Write each as 81 characters, with 0 for an open cell. Rename the digits 1, 2, 3 and so on in the order they first appear. If one digit is not among the givens, it becomes 9. Use the version whose text is smallest.
- **The random generator.** To advance it: g = g x 48271 mod 2147483647. Set g to 1 at the start of each puzzle, not between solvers. It advances once for every digit placed and once for every stop, also when there is only one choice.
- **Placing a digit.** E = open cells, and V = the sum of the speeds of all digits in view. Add floor(3000 x E / V) milliseconds to the digit total. Advance the generator once and let u = g mod V. Go through the digits in view by cell in reading order, then by digit from 1 to 9, and subtract each speed from u. Place the first digit that takes u below 0.

The statuses, pencil marks, digits in view, the finds on each rung and the formula for the rating are those of [the definition](sudokui-rating-definition.md), sections 1, 3, 4, 6 and 8. Everything in this section happens on the fixed form, also placing a digit: its cells in reading order, and its renamed digits.

**Definition of the challenger:**

1. There are 100 solvers. Each starts from the givens and walks its own way to the end. One random generator serves them all in turn.
2. **One find** is one of these, and only if it removes at least one mark:
   - Locked candidates: one digit, with one first house and one second house.
   - A pair or triple: one set of cells or digits in one house. Only that house is cleared. The same pair seen in a row and in a box is two finds.
   - A chain: one pair of marks a and b, or b = a. The number of strong links is the distance in section 6 of the definition.
   - A trial: one mark shown to be wrong.
3. When no digit is in view, list every find on rung 0. If there is none, list rungs 1 and 2 together. If there is none, list the trials of rung 3. If there is none, rung 4. If that finds nothing either, the puzzle gets no number.
4. A *way* is the set of pencil marks a find removes. Equal sets are one way. A way weighs 2. It weighs 1 if nothing but chains of four or more strong links gives it. W is the sum of the weights.
5. The stop costs floor(2000 x C x C x f / (45 x W)) milliseconds. C is the number of pencil marks as the stop begins, here and in the next line. f is 4 for a trial, 8 for a trial within a trial, otherwise 1.
6. The first time a solver stops with nothing on rung 0, it pays 8000 x C milliseconds more, once.
7. Marks go by cell in reading order, then by digit from 1 to 9. Write each way in that order. Sort the ways by their marks, compared one by one from the first. If one list is the start of another, the shorter comes first. Advance the generator. Take the remainder after dividing by W, and walk the ways, subtracting weights, until the value is below 0. Remove that way's marks only. Look for digits again.
8. Sum digits, stops and walls over all solvers. Divide each sum by 100 and round down. Add the three.

**Test puzzles,** in milliseconds. The grids are in [the definition](sudokui-rating-definition.md), section 12.

| Puzzle there | Digits | Stops | Walls | Total | Highest rung |
|---|---|---|---|---|---|
| 2nd | 599227 | 69463 | 0 | 668690 | 0 |
| 3rd | 471073 | 152911 | 520000 | 1143984 | 1 or 2 |
| 7th | 1067519 | 1712233 | 1248000 | 4027752 | 1 or 2 |
| 8th | 890356 | 950027 | 752000 | 2592383 | 1 or 2 |
| 9th | 915342 | 3554067 | 1064000 | 5533409 | 3 |
| 10th, AI Escargot | 1389742 | 29938907 | 1728000 | 33056649 | 4 |

A C++ and a JavaScript version agree to the millisecond on 200 of 200 puzzles, and all 940 turned copies we tried gave the same number. A third program was written from this page and the definition alone. It gave the right total for 93 of 93 other puzzles on its first run, and for the six above. After that we wrote out the places it had asked about.

## 8. Which times may judge which version

A rating tuned on some times will look good on the same times. So:

1. **Version 1.0 was frozen on 24 December 2026 and has never been tuned on the times players send from sudokUI.** All of them may judge it.
2. **A later version may be judged only on puzzles that closed after it was frozen.** A puzzle closes when its last time can be sent, about nine days after its day.
3. **The other way out is to say so.** If a later version is shown on older times, the page or the paper must say which times were used to tune it. If none were, it may be judged on all, like 1.0.
4. **Two versions are compared on the same puzzles,** and only on those that may judge both.

The owner's private page holds the rule by itself. `worker/calendarRatings.json` keeps the scores and the frozen day of every version, and whether the times may have been used to tune it (`sawTimes`). A new version starts with yes. Someone who knows that no such time was used changes it by hand, and says so here.
