# The title rule: what to choose before the release

25 December 2026, for the owner and Astra. **Nothing here is built.** The app still has the rule in [sudokui-rating-app.md](sudokui-rating-app.md#nine-titles). It should be settled before the release: nobody outside the testers has a title yet, and a changed rule can take one away.

All players in the study are made up. They can compare two rules. They can't prove one.

## What is wrong today

Astra found three things. All three are right.

1. **The order matters too much.** Three puzzles that count 2500 and then ten around 900 make a Grandmaster with a rating of 2500. The same thirteen the other way round make an Apprentice with 1100.
2. **More help could leave a higher number.** This one is repaired ([point 11 of the exact rule](sudokui-rating-app.md#the-exact-rule)). More help on a puzzle that counts never leaves more now. It didn't touch how exact the number is.
3. **The number is told to the nearest 50,** so 2475 is told as 2500 and gives the title.

The study adds one: about a third of the titles come with only three or four puzzles worth that much.

## Five rules, side by side

- **Today.** The number is the third best of the first ten, then moves slowly. The title follows the number.
- **A. Five of the last ten.** Astra's idea, tried here with every puzzle that counts.
- **B. The number, and five.** Today's number told *down* to a whole 50, and five puzzles worth as much.
- **C. Five of the last twenty near it.** Astra's idea with a fixed meaning of "a challenge": only puzzles rated no more than 400 under the title's limit take a place among the twenty, so a warm-up pushes nothing out.
- **D. A steadier number.** The number is the *fifth* best of the first *twenty*, and is told *down*. The title follows the number, as today.

| | Today | A | B | C | D |
|---|---|---|---|---|---|
| Astra's thirteen, hard first / easy first | Grandmaster / Apprentice | Novice / Novice | Novice / Novice | Novice / Novice | Novice / Novice |
| Title too high after 100 puzzles, after 1000 | 12%, 22% | 7%, 10% | 10%, 19% | 10%, 16% | 10%, 19% |
| Title too low after 100 puzzles, after 1000 | 11%, 0% | 17%, 10% | 12%, 0% | 4%, 1% | 12%, 0% |
| Grandmaster by 398 Hard puzzles and nothing else, all solved alone | 95% | 0% | 20% | 7% | 15% |
| Grandmaster by 100 Unfair ones solved alone, with no, one or three Easy before each | 99, 97, 80% | 23, 1, 0% | 96, 88, 52% | 94, 94, 94% | 95, 86, 69% |
| A weaker player who asks stands above a stronger one who doesn't | 15% | 16% | 20% | 15% | 20% |

*Too high* and *too low* mean more than one title away from the level where the made-up player solves half of the puzzles alone.

**A punishes warming up.** One Easy puzzle before each hard one all but removes the title. Astra says the same in their own test.

## What I recommend: D, with the first number at the tenth puzzle

> Your first twenty puzzles set your rating: it is what you have managed five times. After that it moves slowly. A title comes when your rating reaches it, and you keep it.

- **It mends the number, where the fault is.** The title needs no rule of its own, and "about 1800" and Strategist still come together.
- **The first twenty puzzles can come in any order.** The number after them is the same. Today two random orders give two titles in 22% of the cases.
- **No title by rounding up.** 2475 is told as 2450. This step alone gives all of the better figures for "too high".
- **It is small:** three constants in `number.ts`, and nothing in `titles.ts`.

**The first number has to wait until the tenth puzzle** (today the fifth). After five puzzles the fifth best is simply the worst of them, about 550 points too low on average. After ten it is as good as today's is after five. Until then the page would say "4 of 10".

**What D doesn't do, said plainly**

- After the twentieth puzzle the order matters again. After 100, two orders give two titles in about 12% of the cases, today 13%. That gain is too small to be sure of.
- The number still climbs slowly with many puzzles. A perfect player of Hard only becomes Grandmaster after about 390 puzzles, today 290. Someone at 2200 who sometimes fails doesn't get there in 1000, today or with D.
- Between the tenth and the twentieth puzzle the number can jump. For 43% of the made-up players it rises 100 or more at once.
- A weaker player who asks for hints is above a stronger one a little more often. Nearly all of that is among players who only solve Easy.
- Players who always have Auto candidates on wait longer for the title of their level.

**If a title should be a thing of its own, take C.** It is the most exact of the five, it lets you warm up, and it can say "3 of 5 on the way to Expert". The price is that title and number part ways: "about 1750" and Expert can stand side by side, and someone will ask why.

**If the first number must stay at five puzzles, take B.** It is as good early on as today. The line "120 points to Expert" then needs a second form, for those who have the number and not yet the five.

## Four questions to settle

1. **Do title and number belong together (D), or is the title a count of its own (C)?** I say together.
2. **May the first number wait until the tenth puzzle?** I say yes, with D.
3. **Can a puzzle with hints help you to a title?** I say yes, for the part you did yourself. If five without a hint are asked for, "weaker above stronger" falls from 20% to 0.3%, but someone who takes a hint in every puzzle stays Novice for good.
4. **Should it cost something to open the full solution, or to be given every digit?** Today it costs nothing: the puzzle doesn't count, like one you leave. I would keep it so. Otherwise it would be cheaper to leave a puzzle than to look at how it is solved.

**About the testers.** With D about one in five testers with twenty puzzles would lose a title, and about one in seven with a hundred. A title once reached is kept, so the app would first have to store the old one, or they must be told.

## Where the figures come from

Two studies, written apart: one of 27 rules, and a check that wrote the credit, the number and the titles anew from the document. They agree, and the check corrected the first on three points. Those corrections are in the text above. Both use the made-up players of `scripts/personal-rating-simulation.py`, puzzles from the app's own generator, and fixed seeds. The percentages move by about 3 points with another seed.
