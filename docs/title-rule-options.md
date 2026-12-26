# The title rule: how it was chosen

**Decided on 26 December 2026 by the owner and Astra: C for the title, D for the number.** Both are built. The rule as it stands is in [sudokui-rating-app.md](sudokui-rating-app.md#nine-titles).

- A title is a permanent personal achievement. Nobody should stay away from a puzzle for fear of losing it, so the title may say something else than the number.
- The number is first shown after ten puzzles that count.
- Help that is weighed counts towards every title, Grandmaster too.
- Opening the solution stays free.
- The titles that testers had already earned are kept. The scale of the puzzles is unchanged.

Below is the proposal of 25 December 2026, as the two of them read it. "Today" in it is the first rule, which was never in a release. One figure in it was wrong, and is corrected where it stands.

All players in the study are made up. They can compare two rules. They can't prove one.

## What is wrong today

Astra found four things. All four are right.

1. **The order matters too much.** Three puzzles that count 2500 and then ten around 900 make a Grandmaster with a rating of 2500. The same thirteen the other way round make an Apprentice with 1100.
2. **More help could leave a higher number.** This one is repaired ([point 11 of the exact rule](sudokui-rating-app.md#the-exact-rule)), as long as the puzzle still counts. What is left of it is question 4 below.
3. **The number is told to the nearest 50,** so 2475 is told as 2500 and gives the title.
4. **Many puzzles alone lift the title.** A player who solves all of 398 Hard puzzles becomes a Grandmaster in 95 of 100 orders, though only ten of them are worth 2500.

The study adds one: about a third of the titles come with only three or four puzzles worth that much.

## Five rules for the title, side by side

- **Today.** The number is the third best of the first ten, then moves slowly. The title follows the number.
- **A. Five of the last ten,** every puzzle counted.
- **B. The number, and five.** Today's number told *down* to a whole 50, and five puzzles worth as much.
- **C. Five of the last twenty challenges.** A challenge is a puzzle rated no more than 400 under the title's limit. Easier ones take no place among the twenty, so a warm-up pushes nothing out. This is Astra's idea with a fixed meaning of the word.
- **D. A steadier number.** The number is the *fifth* best of the first *twenty*, and is told *down*. The title follows the number, as today.

| | Today | A | B | C | D |
|---|---|---|---|---|---|
| Ten easy and three of 2500, hard first / easy first | Grandmaster / Apprentice | Novice / Novice | Novice / Novice | Novice / Novice | Novice / Novice |
| Twenty easy and five of 2500, hard first / easy first | Grandmaster / Scout | Grandmaster / Grandmaster | Grandmaster / Scout | Grandmaster / Grandmaster | Grandmaster / Scout |
| Title too high after 100 puzzles, after 1000 | 12%, 22% | 7%, 10% | 10%, 19% | 10%, 16% | 10%, 19% |
| Title too low after 100 puzzles, after 1000 | 11%, 0% | 17%, 10% | 12%, 0% | 4%, 1% | 12%, 0% |
| Grandmaster by 398 Hard puzzles and nothing else, all solved alone | 86% | 0% | 56% | 17% | 52% |
| Grandmaster by 100 Unfair ones solved alone, with no, one or three Easy before each | 99, 97, 80% | 23, 1, 0% | 96, 88, 52% | 94, 94, 94% | 95, 86, 69% |
| A weaker player who asks stands above a stronger one who doesn't | 15% | 16% | 20% | 15% | 20% |

*Too high* and *too low* mean more than one title away from the level where the made-up player solves half of the puzzles alone. The Hard row uses a larger set of 2544 puzzles. With Astra's own 398 it is 95, 0, 20, 7 and 15%.

## What I recommend: C for the title, D for the number

> **Your rating.** Your first twenty puzzles set it: it is what you have managed five times. After that it moves slowly.
>
> **Your title.** A title takes five puzzles worth it among your last twenty at that level or close to it. You keep it.

- **Up to the twentieth puzzle the two always agree,** in whatever order the puzzles come. Both are then "what you have managed five times".
- **After that the title can keep up with you.** Many people solve easy puzzles for a while and then dare the hard ones. In the study a player who solves thirty Easy and then only Hard, all alone, is an Expert after ten of the Hard ones with C. With D or today's rule they are still a Tactician there.
- **It is the most exact of the five** from about the thirtieth puzzle on, and the best at Astra's fourth point of those that let you warm up.
- **It can say something you can act on:** "3 of 5 on the way to Expert".
- **No title by rounding up.** 2475 is told as 2450, and the title goes by what each puzzle really counted.

**The first number has to wait until the tenth puzzle** (today the fifth). After five puzzles the fifth best is simply the worst of them, about 550 points too low on average. Until then the page would say "4 of 10".

**What it costs, said plainly**

- **Title and number can say different things.** After a hundred puzzles they do for 29 of 100 made-up players, and after a thousand for 40. The title is then usually the higher one: after a hundred puzzles 24 of 100 have a title above their number and 5 have one below. After a thousand it is 26 and 14. (This said one in four. That count set the title beside the highest title the number had ever reached, not beside the number the player sees. Astra found it. The app's own script, with other made-up players, gives 30 and 42 of 100.) Someone will ask why "about 1900" is an Expert. The answer is that the title says what you have done, and the number moves slowly.
- **The first number is less exact.** After ten puzzles it is about 290 points too low on average, today about 150. From the twentieth puzzle on the two are about equally exact. What D buys is that the order of the first twenty doesn't matter.
- **It can jump** between the tenth and the twentieth puzzle. For 43% of the made-up players it rises 100 or more at once.
- **The first titles take longer:** 13 puzzles to the title of one's own level in the middle case, today 7.
- **Many puzzles still lift both,** only more slowly. A perfect player of Hard only does become Grandmaster in the end. Someone at 1800 who takes only Hard is told 2250 after 1000 puzzles, today 2300.
- **It is more to build** than D alone: four short changes in `number.ts`, a new rule in `titles.ts`, the page's own lines in five languages, the simulation and about twenty tests.

**If title and number must be one thing, take D alone.** It is the smallest change, and "about 1800" and Strategist always come together. But after the twentieth puzzle the order matters as it does today, and it doesn't make titles more exact than telling today's number down would.

**If the first number must stay at five puzzles, take B.** The number is then nearly as good early on as today. The titles aren't: after five puzzles 58% are more than one title too low, today 29%.

## Four questions, and the answers

1. **May the title and the number say different things (C and D), or must they be one (D alone)?** I say they may. **They may.**
2. **May the first number wait until the tenth puzzle?** I say yes. **Yes.**
3. **Can a puzzle with hints help you to a title?** I say yes, for the part you did yourself. Today someone who has a hint in every puzzle can become Grandmaster, and that would stay so. Where the study asked for five without a hint, a weaker player hardly ever stood above a stronger one. But someone who takes a hint in every puzzle would then stay Novice for good. **Yes, for all nine titles.**
4. **Should it cost something to open the full solution, or to be given every digit?** Today it costs nothing: the puzzle doesn't count, like one you leave. So a player who had a step shown can lose up to 20 points, and one who goes on to the solution loses none. I would keep it so. Otherwise it would be cheaper to leave a puzzle than to look at how it is solved. **It stays free.**

**About the testers.** With the first number at the tenth puzzle, a tester with five to nine puzzles has no number and no title until then. Of the made-up players with ten puzzles about half would lose a title, and with twenty or more between one in ten and one in five. A title once reached is kept, so the app should first store the old one, or the testers must be told. **It stores the old one.** A tester with five to nine puzzles keeps the title, and waits for the number.

## Where the figures come from

Two studies, one of 27 rules and one that checked it with code of its own for today's rule, B, C and D. They agree on the figures. The check corrected how the first one read them, and those corrections are in the text above. Both use the made-up players of `scripts/personal-rating-simulation.py` and puzzles from the app's own generator, with fixed seeds. With another seed most percentages move by about 3 points. The Hard row depends much more on which puzzles are in the set.
