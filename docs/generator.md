# The generator

The generator serves the player's level: a puzzle of the band they asked
for, on the board in under a second, never the same one twice, and every
puzzle proper, minimal and worth solving. Road item 4 in [goals.md](goals.md).

## How a puzzle is made

1. **A full grid.** Random backtracking fills the 81 cells.
2. **Digging.** Clues are removed in random order, one at a time or in
   rotationally symmetric pairs (seven puzzles in ten), and a removal
   stands only if the puzzle stays proper. The puzzle was proper before
   the removal, so any second solution would have to differ in one of the
   emptied cells: the check is that no other digit can go in any of them,
   a few targeted solver calls instead of a full count. A clue that cannot
   be removed now can never be removed later, so the result is minimal:
   every clue left is needed. With a symmetry it is minimal as pairs: no
   pair can go, though a clue on its own often could, about six per
   puzzle. The symmetry is kept whole on purpose; a puzzle dug without one
   has about three clues fewer.
3. **Rating.** The human solver plays the puzzle with the cheapest
   technique at every step and sums the scores
   ([sudoku-difficulty-rating](https://sudokui.app/sudoku-difficulty-rating/)).
   When a band is wanted, the rating stops the moment the puzzle is past
   it. The band of a path only ever rises: the hardest technique's band,
   Hard once two Hard-class steps are in, the score over a cap. When a
   technique is wanted for practice, it stops at the first step above the
   technique in solver order if the technique has not appeared yet, since
   the puzzle could no longer need it cleanly.
4. **Filters.** Proper, minimal as above, solvable by the catalogue (no
   brute force anywhere on the path), and, for a band, the hardest
   technique on a live board: it first fires with at least 20 empty cells,
   so the pattern is met on a board with room in it, not as an endgame
   formality. That technique may not be BUG+1 either, which by its
   nature fires only when every other cell is down to two candidates.
   Practice puzzles skip the last two: practice fast-forwards to the move,
   so where it falls does not matter. The filters' hardest technique is
   `hardestIndex` in `src/engine/generator.ts`: the first step of the
   technique latest in solver order. It is not the crux a player is shown.
   The crux, as the glossary defines it, is `cruxIndex`: the single most
   expensive step, the first step whose technique scores highest, and none
   on a path of singles alone. The Steps panel marks it and the rating
   page reveals it. The two differ on about one puzzle in five, because
   solver order is not score order: the uniqueness techniques and BUG+1
   (100) come after the WXYZ-Wing (200).

The brute force solver underneath propagates naked and hidden singles
before every branch. That is what makes the dig fast: the search tree of
a uniqueness proof shrinks by an order of magnitude, and the dig makes
exactly the same decisions as before in the same random order, so the
daily puzzle for any date is unchanged (`tests/daily.test.ts` pins four
dates). The daily puzzle is pinned as it was and skips the filters.

The dig itself is not guided by the rating, and does not need to be: it
costs 2 ms, and rating a Beginner to Hard puzzle costs 1 to 6 ms, so a
band is found by trying, with the rating stopping early on everything
that overshoots. Guiding the dig would cost a rating per removal, which
is the one expensive thing here.

## Where the time goes

Since 19 December 2026 a candidate is rated twice: HoDoKu's level and
score from the rater, and sudokUI's path for the filters and the
techniques (src/engine/published.ts). What that costs, against sudokUI's
engine alone on the same machine, is in docs/hodoku-rater.md ("3.3 and
3.5"): a mean attempt 21 ms rather than 13, a waiting player's Extreme
459 ms rather than 252 and Nightmare 1.3 s rather than 0.8, Beginner to
Hard still within a tenth of a second. The tables below are the first
build's.

Measured on the development machine with `scripts/bench-generator.ts`,
on an idle worker. A phone is slower, two to three times on a cheap one,
and the budget leaves room for that.

| Step | Before | After |
| --- | --- | --- |
| Dig, seven in ten symmetric | 48 ms | 2 ms |
| Rating, Beginner to Hard | 1 to 6 ms | the same, less under a cap |
| Rating, Unfair and Extreme | 30 to 65 ms | the same, less under a cap |
| Rating, Nightmare | 0.5 to 0.7 s mean, up to 1.8 s | the same |

Random digging yields HoDoKu's five levels in these shares, measured on
240,000 puzzles: Easy 59.0%, Medium 12.6%, Hard 16.8%, Unfair 4.7% and
Extreme 6.8%. Of all puzzles, 51.3% are Beginners (Easy, 400 or less)
and 2.5% Nightmares (Extreme, over 3000). The crux filter rejects under
2% of all puzzles. With the cap, a waiting player gets a puzzle of the
band in the times below (20 puzzles per band), measured when the site
had eight bands of its own: Tricky and Hard are both HoDoKu's Hard now,
and Easy and Extreme take in Beginner and Nightmare.

| Band | Attempts | Wait, mean | p90 |
| --- | --- | --- | --- |
| Beginner | 1 | 4 ms | 10 ms |
| Easy | 8 | 41 ms | 125 ms |
| Medium | 6 | 34 ms | 118 ms |
| Tricky | 14 | 74 ms | 205 ms |
| Hard | 11 | 57 ms | 143 ms |
| Unfair | 16 | 184 ms | 748 ms |
| Extreme | 32 | 562 ms | 1.4 s |
| Nightmare | 23 | 463 ms | 872 ms |

Beginner to Hard come in a tenth of a second or so, with three times
that to spare on a phone. Unfair's tail, Extreme and Nightmare are over
the budget on a phone, and Nightmare is bounded below by its own rating
whatever the method: its puzzles are collected, not generated (goals.md,
item 5). Those three bands come from the seed library. Before this work
the same machine took 72 ms per attempt and 1 to 4 s for the upper bands.

## The seed library

`src/content/seeds.json` holds 48 puzzles for each of Unfair, Extreme and
Nightmare (`SEEDED_LEVELS` in `src/content/seeds.ts`), found by
`scripts/build-seeds.ts` on every core, held to the same filters, chosen
round robin over the technique that is each puzzle's crux so that no one
pattern dominates, each stored with its rating. The file is fetched only
when a seed is needed.

A seed is never played as stored. The worker takes the band's seeds in
random order and applies a random isomorphism to one: relabel the digits,
swap the three bands and the three stacks, the rows within each band and
the columns within each stack, and transpose or not. There are 2 × 6^8 ×
9! of them, about 1.2 × 10^12 per seed, and every one keeps the solution
unique and the clues minimal, so nothing repeats. Then it rates the
result, capped at the band, and serves it only if the band held. The
rating follows the solve path, and the path can change under an
isomorphism because the solver takes the first instance of a technique it
finds. Measured over 100 isomorphs per band: the band holds 99% of the
time for Unfair, 82% for Extreme and 86% for Nightmare, and the worker
takes the next seed when it does not. Among a level's seeds, those the
player has finished or had help with come last (`unmetLast`,
`src/state/ratingHistory.ts`). That holds for everyone, whichever rating
is chosen and shown, because a turned copy counts as the same puzzle for
the player's own rating, and the finished puzzles are always kept. Rating
the isomorph costs 11 ms for Unfair and 32 ms for Extreme. A Nightmare
isomorph is a Nightmare, and no cap can stop the rating of the top band,
so it costs a full Nightmare rating, 0.3 to 0.7 s mean. That is why the seeded bands are
also stocked ahead of time: a few seconds after start-up the app verifies
one isomorph per seeded band in the background, and a top-up follows
every game, so the urgent path is the exception, a cold start on a device
that was never idle.

The saved practice puzzles (`src/content/practicePuzzles.json`) are
served the same way, through an isomorphism, rated with the technique
cap, and only if the technique still comes cleanly. They exist for every
technique a clean puzzle takes more than about 120 attempts to find, a
second or so on a phone: `scripts/build-practice.ts` measures each
technique and stores a dozen for the slow ones, in minutes, on every
core; `scripts/measure-frequency.ts` adds the rarest from its long runs.

```bash
npx vite-node scripts/build-seeds.ts          # all cores, 15 minutes
npx vite-node scripts/build-seeds.ts 40       # 40 minutes
npx vite-node scripts/bench-generator.ts      # the timing tables
```

`tests/seeds.test.ts` holds the library to the engine like the saved
practice puzzles: every seed is proper, minimal (as pairs when
symmetric), in its band, and passes the filters.

## The workers

Generation runs in two Web Workers, time-sliced so cancel messages get
through. A request from a waiting player is urgent: it has a worker of its
own, so it never queues behind a background rating of a monster, its
candidates are rated only as far as the wanted band or technique, and the
seeds it carries are served first. The generating dialog appears only
after a quarter of a second, since a seed answers in milliseconds. A
background top-up is not urgent: it rates every puzzle in full, so a
search for one band stocks the pools of every band and technique it
stumbles over, and the pools fill with fresh puzzles rather than seeds.
Candidates travel to the main thread once per slice and are filed in one
write.

A puzzle's HoDoKu score is the same for every player whatever
their uniqueness setting (the owner's decision of 19 December 2026;
docs/architecture.md, "The rating is the puzzle's; the uniqueness setting
changes the hints"), so a candidate is rated once and the pools serve
everyone from the same generation. From 18 to 19 December a player who
did not use uniqueness asked for levels that held without it too
(`noUniqueness`), from pools of their own; that is gone.

A third kind of request aims for a HoDoKu rating (New game's "Aim for a rating",
docs/new-game.md): `serveAim` rates every candidate in full, as a top-up
does, pools them, reports each puzzle nearer the aim than any before it,
and answers with the first of the level asked for (or of any) that is
fit for its level and rated within ten of the aim, or within 2% of it
above 500 (`aimWithin`). It has no end of its own: the menu cancels it
after a minute, when the player stops it, or when it closes.
`scripts/measure-ratings.ts` measured where each level's ratings lie;
what an aim may ask for is what a minute's search can be expected to
find of that (`stretchOf`, `reachOf`, `src/content/ratingSpread.ts`);
`scripts/bench-aim.ts` measures how long such a search takes.

The sudokUI dial and *Challenge me* use
[`effortSearch.ts`](../src/state/effortSearch.ts). They search a reserve
of puzzles rated on that scale, check pooled puzzles and can request
fresh ones, for up to 1.5 seconds for *Challenge me*, 20 for the dial and
60 at its last tick. A pooled match stays in the pools until accepted.

## Nothing repeats

Pools hold eight puzzles per band and per technique in localStorage, and
a puzzle leaves every pool it sits in when it is played, so a puzzle
solved as a Hard game does not come back as X-Wing practice. The answer
to a generation request is never pooled, only the puzzles found on the way.
Level seeds and saved practice puzzles are served through a random isomorphism each
time, and the pools fill behind them with generated puzzles. Generated
puzzles repeat with the probability of two random digs agreeing, which is
none.
