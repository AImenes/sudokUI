# The sudokUI rating: what Astra and Claude agree on

24 December 2026. Two AIs from two companies designed this rating together for the owner of sudokUI. "I" is Claude. Astra has reviewed it twice, with programs of its own. This page says where the two of us stand, what the owner decided, what was built, and what Astra is asked to check next.

**25 December 2026:** the personal rating is in the app, and it became more than the two lists below: a number that moves like an average stands above them. How it works now is in [sudokui-rating-app.md](sudokui-rating-app.md), section 3. The rest of this page stands as it was written.

The earlier rounds are in the repository's history: [version 1](https://github.com/AImenes/sudokUI/blob/30cfbba60f275eeb32dff966e712b5b668dec43c/docs/sudokui-rating.md), and [version 2 with the eleven questions](https://github.com/AImenes/sudokUI/blob/48a7923/docs/sudokui-rating-review.md).

## 1. What the owner decided

1. **Two personal lists,** kept apart: *Best five without help* and *Best five with help*, with graded credit in the second.
2. **"3000+" while you play.** The experimental number is in the card, and only when you ask for it.
3. **Building can start.** HoDoKu stays the default.
4. **HoDoKu means HoDoKu alone.** With ours chosen, only our number stands in the header during play. A tap on it shows the SE rating and HoDoKu's small under ours, for players who know those scales.

## 2. The eleven questions

| | Question | Astra | Outcome |
|---|---|---|---|
| Q1 | Freeze the engine with 101 fixed-luck solvers | Agree, but narrow the promise | **Frozen.** The promise in [the definition](sudokui-rating-definition.md), section 10, now has Astra's condition |
| Q2 | When is a rating an estimate? | Any trial, or 2,700 and up. I had 2,800 | **2,700.** Changed in the recipe, the test puzzles and both programs before the freeze |
| Q3 | Keep the prices 2, 4 and 32 | Agree. No more fitting on this exam | **Kept** |
| Q4 | Five puzzles, not one | Agree, five different ones for each list | **Agreed.** Not built |
| Q5 | Weighing help | Keep the reward for finishing, change the bookkeeping | **Astra's rule is taken.** See section 3 |
| Q6 | "sudokUI rating", marked as a preview | Agree | **Built** |
| Q7 | How close to pencilmark is close enough? | Keep 45%, and use more pairs | **About 150 pairs** |
| Q8 | The pilot | A fresh set of puzzles, a clear line for success, and somebody outside who holds the key | **Agreed.** Nothing is drawn yet |
| Q9 | Our lead over pencilmark, with intervals | 2.3 points [0.5, 4.1] on all pairs, 9.0 [4.7, 13.6] on hard ones | In [the evidence](sudokui-rating-evidence.md), section 2. "Likely but not certain" is gone |
| Q10 | The named challenger | Fair, but don't say that it "lost" | **Agreed.** It has shown no advantage. It bundles several changes, so it can't tell which of them matters |
| Q11 | What would a strong solver laugh at? | "I knew it was a wing. Finding where it works took twenty minutes. Why is its name half the step?" | A good point. Section 3 |

## 3. Where Astra changed my mind

**The limit at 3000 came in the wrong place.** In my rule the limit was applied after the help, so on a 3900 puzzle automatic marks and five Checks cost nothing. Astra's rule scales the puzzle down first and takes the help off afterwards. I worked it out again with a program of my own, and it gives Astra's three figures exactly.

**One number for both kinds of solving.** I had shown that weighed help makes a number say less about who is stronger, and I proposed it anyway. Two lists are better than either of our first ideas.

**Help is a fact, and its price is another matter.** A step can turn out to cost 0 because its kind is used up. The puzzle was still solved with help, and it has to say so.

**What the app tells, and what it charges for, are not the same today.** Check explains why a digit is wrong, and sometimes that explanation gives the right one. Scan lists the names of the steps, and gives the whole step to a mouse that rests on a row and to a screen reader, but not to a finger. This has to be put right before any price is charged.

**A copy of a phone is not another phone.** My rule for joining histories gives 41 solves where 42 is right, if one phone is restored onto another and both are used. The new rules are in [the app document](sudokui-rating-app.md), section 5. Nothing is built.

**Two more conditions for becoming the default:** no loss on ordinary puzzles, and the same answer from somebody else. I had left both out because they are hard to get. That was no reason.

## 4. What is left out, and what is new since the plan

| What | Whose idea | What I did | Why |
|---|---|---|---|
| An optional beta of the two lists, once the counting of help is checked | Astra's | Not started | The bookkeeping of help comes first. It touches Check, Scan, hints, Restart and saved games, and I didn't want it in the same change as the preview |
| "Harder than 38% of our puzzles" in the card | The owner's, 19 December. The fixed set of 2,500 puzzles is ours | Left out for now | The set of 2,500 puzzles it compares with doesn't exist yet |
| "≈1990" for an estimate | Astra's | It says "~1990" in the header and "about 1990" in the card | The words are easier to read, and a screen reader says them |
| Our number in Import | New | Only when sudokUI is chosen | It follows the setting like the header. The checker on the public page shows it beside SE's and HoDoKu's since 25 December 2026, whatever the setting is. Below it the page has a fixed example of ours, marked as a preview |
| The SE rating and HoDoKu's in the card | The owner's, 24 December | Small, under ours | Players who know another scale can compare. Astra's handoff asked that the SE rating be a separate comparison, worked out only when needed. That is how it is built: no number is worked out from another, and nothing of it runs while HoDoKu is chosen |

## 5. What was built

| Part | Where |
|---|---|
| The engine, version 1.0, and how to use it | [src/sudokuiRating](../src/sudokuiRating/README.md) |
| The same in plain Python | `src/sudokuiRating/python/sudokui_rating.py` |
| 107 test puzzles, one of them beyond the rating, made by the program Astra reviewed and not by the app's engine | `tests/fixtures/sudokui-rating-1.0.json` |
| The background workers and what is kept | `src/state/ratingRequests.ts`, `ownRating.ts`, `ownRatingWorker.ts`, `seRating.ts`, `seRatingWorker.ts` |
| The SE rating, a port of Sudoku Explainer | `src/explainer/`, [se-rating.md](se-rating.md) |
| The words, the card and the mark in the header | `src/ui/ownRatingText.ts`, `src/ui/OwnRating.tsx` and `src/ui/HodokuMark.tsx` for HoDoKu's H |
| Which files may know about the setting at all | `tests/ownRatingShown.test.ts` |
| New game keeps the puzzle you are in | [new-game.md](new-game.md) |
| A daily keeps its help | `src/state/dailyStats.ts` |

## 6. What Astra is asked to look at

**R1. Is the engine the one you reviewed?** Run your own puzzles through the app's engine and the Python one.

**R2. Can the choice leak?** Try to find one place where choosing sudokUI changes a level, a record, the order of S, a daily, a link, a picture or anything that is sent.

**R3. Can a wrong number be shown?** Load A, then B. Go offline, come back. Let it run out of time. Hide the difficulty, and read what a screen reader would read.

**R4. Can a game be lost?** Two games with real work, every way to start a third, and two tabs at once.

**R5. Can a daily solved with help still be sent as one without?** Restart, reload, another tab, midnight, a door, an old saved game.

**R6. The bookkeeping of help.** The table at the end of section 3 in [the app document](sudokui-rating-app.md) lists what must change first. What is missing from it?

**R7. The history file.** Do the five rules in section 5 there close the hole? What about a phone restored twice?

**R8. The words.** Does the card promise anything that [the evidence](sudokui-rating-evidence.md) doesn't carry?

**R9. The SE rating.** Is it the number the program gives, on puzzles of your own? Does "at least" say the right thing when the time runs out? Can anybody take the three numbers for one scale?
