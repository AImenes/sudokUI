# Per-player technique stats

What a player has actually done, technique by technique, so the guide can
say "learn this next" from their own play rather than from averages, a
finished game can be summed up ("45 moves of your own: 31 × Naked Single,
12 × Hidden Single, 1 × X-Wing. From hints: 1 × XY-Wing. 2 wrong digits."), a
practice puzzle can say "you found it", and a wrong digit can be proved
wrong. Road items 1 and 3 of [goals.md](goals.md), built.

## Why it is possible

The app never needs to know what the player was thinking, or whether their
pencil marks are complete. It needs the position, and it has it:

- the board before every move is in hand when the move is made;
- every applied hint is a known technique (`applyHint`);
- `contractGrid` already turns the player's own marks into the grid the
  solver reasons from (the marks-aware hints).

## Attributing an unaided move

`justify(grid, move)` in `src/engine/justify.ts` answers, for a placement
or a candidate removal in a position: what is the easiest technique that
justifies it?

1. The grid is the player's position: placed digits, and the candidates
   as the solver would see them (auto candidates minus the player's
   strikes, or the marks under the exhaustive contract).
2. A placement that is a full house, a naked single or a hidden single in
   that grid is credited directly, and the step is built for that very
   cell (`singleAt`), so it can be shown as a hint.
3. Otherwise the player made eliminations in their head first. The solver
   plays on from the grid, cheapest technique first, until the placement
   becomes a single or the candidate is gone; the hardest technique on
   that short path is the credit, and the path is the proof.
4. Past the budget (60 steps or 300 ms), the move is "beyond the
   catalogue": credited to no technique, but counted. A practice game
   that has not found its technique yet gives the worker longer, 60 steps
   or 4 seconds (`PRACTICE_BUDGET`), and asks again with the board turned
   where the credit names a harder technique than the practised one, or
   none: see "Practice: what found means".

The credit is the easiest known justification, not the player's reasoning:
a player who saw an XY-Wing where a hidden pair would also do is credited
with the hidden pair. A lucky guess is credited with whatever justifies
it. A wrong digit, or a true candidate struck out, counts as an error, not
a technique. A player who does not use uniqueness
(`settings.useUniqueness` off) is never credited with a uniqueness
technique, except in a practice of one, which is about the technique
(`followsPlain`). The work happens in the background worker
(`justifyMove` in `src/state/pools.ts`), so a placement never waits for
the solver.

A credit can come back long after its move: the worker also rates the
puzzles it tops the pools up with, and one rating of a hard puzzle can
take seconds on a slow device, so the last moves of a solve are often
credited after the win. Until every credit asked for is in, the tally
counts them as due (`pending`, kept in memory only), and the win screen
leaves its summary out rather than show part of it: once shown, the line
is the solve's whole tally, the same on every win screen of that solve
(a Steps jump or an Undo off the solved board, played on to the end, adds
nothing to it). Each credit carries the tally it was asked for (a ticket):
one that comes back after its game left the board (a new game, a kept
game back in its place) still counts in the technique's record, but never
in the tally of the game now on the board. A credit still on its way when
the page goes (a reload, the tab closed) is not kept: the tally counts
what came in.

What is a move: a digit placed; a candidate struck out with auto
candidates on; a mark taken away under the exhaustive contract (when the
marks are declared to be the candidates). Marks that are notes (the open
contract, or undeclared) are not moves. Nor is anything done on a board
solved before (an Undo or a Steps jump off it, then solved again): that
is the same solve, already credited, so its moves, slips and hints go
into neither the game's tally nor the record.

## Storage

`useStats` in `src/state/stats.ts`, persisted as `sudokui-stats-v1`:

- per technique: `{ unaided, hinted, lastUsed }`;
- the running game's tally: unaided and hinted per technique, errors,
  moves beyond the catalogue;
- per band: solves (every finished game), unassisted solves, and the
  timed games apart (`timed`: solves, best, total), since 2.0.0. A game's
  time counts unless the solution was handed over during play (Steps
  opened or jumped, or a Check proof that played steps) or it started
  part-way through (`src/state/timing.ts`). The best and total kept
  before 2.0.0 had no such rule and no per-solve history, so they are
  left as they were, shown as "Best before 2.0.0", and never compared
  with;
- the days the daily puzzle was solved, for the streak.

Nothing leaves the device.

## Surfaces

- **The win dialog**: the game summed up in a sentence; the player's
  record in the band ("Your 5th Hard solve, a new best", from timed games
  only); an untimed finish says why, and shares the puzzle alone; the daily
  streak; for practice, whether the technique was found, hinted or
  bypassed.
- **Practice**: the bar says "found", and a toast says so, when a move
  of the player's own needed the technique ("Practice: what found means",
  below).
- **Why not?**: when Check finds a wrong digit, it says why: a peer that
  already holds it, or the easiest technique that removes it from the
  cell (or, failing that, places the right digit), found by `justify`
  from the position with the wrong digits taken off. "Show me" removes
  the wrong digits, plays any easier steps on the way, and shows the
  proving step as a hint; Ctrl+Z goes back. Easier steps played for the
  player leave the game untimed; a proof that plays nothing stays Check's
  help.
- **The guide**: each technique's row carries "Your play: n unaided, h
  from hints", and a fifth order, "Learn next": worth (frequency weighted
  by cost) divided by one plus the unaided uses, so a technique the
  player has shown they can do moves down the list.

- **The practice list** (Learn → Practice; the Learn button in the menu
  row opens it, `src/ui/Practice.tsx`, `src/content/practiceList.ts`):
  every technique that can be practised (the 61 of `PRACTICE_TECHS`), by
  level under the level's dot, name and lead, each level's techniques in
  the order the solver needs them, drawn by the New game menu's hand
  ([learn.md](learn.md)). A row is the technique's name (a link to its
  Theory page), how often puzzles need it, the player's own record of it
  as a tag ("2 unaided · 1 hinted", "2 · 1" on a phone; none for a
  technique never met) and Practice; a green dot on Practice says a
  puzzle is ready and starts at once; a screen reader hears "Practice
  X-Wing", not 61 times "Practice". A technique fewer
  than 1 puzzle in 100 needs carries a small "rare" label (`RARE_BELOW`):
  said, never hidden. The label goes by the figure the row shows, so
  "1 in 100 puzzles" (Unique Rectangle Type 4, 1 in 101 rounded to two
  digits) has none and "1 in 110" has it. A quiet ✓ marks one used
  unaided three times (`LEARNED_AT`): information, not a grade. The 19
  the catalogue has but practice cannot serve sit in one closed fold at
  the end, "Not practisable, and why", one line each with its reason.
  Below it, the record: solves, unassisted solves, best and average time
  per level, and the daily streak, the part that brings a player back,
  under a heading of its own. It is 61 rows down, so a line under the
  switch leads to it ("🔥 Daily streak: 5 days · Your record ↓", or just "Your
  record ↓"; shown once there is a record), and the win screen's "Your
  record" opens the list there. Back from a technique's Theory page by
  the Practice tab, the list opens where it was left; from the menu, at
  the top.

  It is not a course (the owner, 1 December 2026: "We are making the
  world's best app where people play at their own pace and practise what
  they want. We are not a structured course"). It replaced two tabs that
  said much the same: Your path, the 33 techniques at least 1 puzzle in
  100 needs, with a "n of 33 learned" counter, a "next" prompt and marks
  for learned, started, next and ahead; and Practice, a grid of buttons
  for all 80 catalogue techniques by family, with cost numbers and 19
  disabled buttons. The owner: "I don't understand why only 30-something
  techniques are in your path when we have more techniques in the app
  under practice." The costs live on Theory and the rating page.

## Practice: what found means

A practice puzzle says "found" when a move of the player's own needed the
practised technique. Any instance of it counts, not only the one the
puzzle was prepared for: a board often holds several hidden singles, and
a player who places another one than the app's has found a hidden single
(the owner, 14 December 2026). A move that an easier technique also
explains does not count, or practising one technique would lose its
point (the owner, the same day).

Two things say it:

- **The prepared step, at once.** The puzzle knows the step it was
  prepared for (`practiceTarget`, the one Hint shows). A move that does
  what that step does (its placement, one of its removals, or a digit
  placed where its removals leave only it) is found with the move
  (`matchesTarget`), with no worker asked.
- **Any other instance, by the move's credit.** Every correct move of
  the player's own is credited anyway with the easiest technique that
  justifies it (above). When that credit comes back and names the
  practised technique, the game is found (`practised` in
  `src/state/gameStore.ts`): the easiest way to justify the move needs
  the technique, whichever instance the player saw. A credit that names
  an easier technique (a naked single in a Hidden Single practice, a
  candidate Locked Candidates removes in an X-Wing practice), a harder
  one, or none, finds nothing. The engine is not asked to list a
  technique's instances; the finders still return one.

**A single is found only as the board's own single.** The credit is the
hardest technique on the solver's way to the move, so a digit placed six
singles ahead of the board is credited Hidden Single, and so is a
candidate struck out of a cell that a later single fills. That is not
using the method: "we should only get found if we use the practising
method; it might just appear in several places on the board" (the owner,
14 December 2026). In a practice of Full House, Naked Single or Hidden
Single the credit finds the technique only when the move was itself that
single on the board as it stood (`justify`'s `direct`; `uses` in
`src/state/gameStore.ts`). The record credits the move as ever. A cell
that is a naked single and a hidden single at once is the easier one's,
as in the solver.

Every other technique keeps the path. Its removals are never a single on
the board, and a digit that follows from them needed the technique: in a
Unique Rectangle practice the digit placed where the rectangle's
removals leave one place for it is found. The credit is the easiest
known justification, not the player's reasoning, here as in the record:
a move the player made with the technique in mind does not count once
something easier explains it (a candidate that Pointing removed a moment
ago and a hidden single now removes too).

**Chains and almost locked sets: the board is asked turned as well.** A
finder returns the instance it comes to first, and for most techniques
the solver comes to every instance in turn. A chain's or an almost
locked set's finder does not: after its first instances it can return
none on a board that still holds one, the solver then takes the
candidate out by a harder technique, and the credit names that. Measured
in review (14 December 2026) by solving each practice position in 10 to
12 turned copies and asking each copy's first instance at the real
position: of about 250 such moves, 6 were credited past the technique
(AIC 1 of 28, AIC with ALS 4 of 12, ALS-XY-Chain 1 of 12, to a grouped
AIC or a digit forcing chain); in every other family, from Hidden Single
to the unique rectangles, each was credited the technique. So in a
practice of a technique that is no single, a credit that
names a harder technique than the practised one, or none, is asked
twice more with the board turned, rows and columns changed places and
the rows read from the bottom up (`turnedToo`, `TURNS`), and the easiest
of the three answers is the move's credit, for "found" and for the
record alike. A turned board is the same position
(`src/engine/transform.ts`), and the finder walks it in another order.
Of the 6, five are then credited the practised technique and found; the
sixth (8 out of r8c9 in an ALS-XY-Chain practice) is an AIC's with the
rows from the bottom up, an easier technique, and is no find. The
easiest it must be for that reason. On a desktop the three questions
took 0.6 to 2.3 seconds together for these six, the first alone up to a
second; on a phone the first can run out of its time, which is why a
credit of none is asked again as well. What this leaves:

- An instance the solver comes to on none of the three boards is still
  not found. None was seen, and two turns are not every turn.
- Only a harder credit, or none, is asked again. A move the board as it
  stands credits with the practised technique is found, though a turned
  board might name an easier one: seen once in review, an ALS-XZ
  practice whose prepared step is an AIC's after a half turn.
- An easier credit and the practised one are not asked again, nor is
  anything in a practice of a single. A move of a practice that nothing
  as easy explains costs the worker three questions instead of one, each
  with the practice's time: up to 12 seconds of the background worker
  for a move the solver cannot justify at all. The board never waits for
  it; the next move's credit does. This holds for the whole game, found
  or not (it stopped at the first find before the finds were counted,
  below): a second find is counted by the rule that made the first.

The credit comes back a moment after the move, and can come back after
anything. It lands only in the game it was asked for: it carries the
tally's ticket, so not after Restart, a new game or a kept game back in
its place; not behind a puzzle being typed in; not on a page that no
longer holds the play. An Undo of the move changes nothing: the move was the
player's own, and a find made at once stays found after Undo too. A
move made before the solve counts in it though its credit comes after:
the win screen's practice line waits, as its summary does, until no
credit is due. A board solved before asks for no credits, so nothing is
found on it. Where no worker can be started only the prepared step's own
move is found, as before. `practiceFound` is saved with the game.

### Every find is counted

After the first find a practice said nothing more, however many more
instances the player played, and a player could not tell whether one was
enough or every one was wanted (the owner, 16 December 2026: "found
several naked singles on the board whilst still only one of them
reported found"; "we need to make sure that the user is not confused on
whether he found the practising technique or not"). One is enough, and
the game is found at the first, as before; each further find is kept
and counted (`practiceFinds`), by the very rule that makes the first,
without a notice.

A find is an instance of the technique, not a move, so that the count
says what a player reads it as. `practiceFinds` holds what each found
instance does, its placements and its removals (`Find`), and a move adds
a find only when it belongs to none of them (`newFind`):

- The prepared step is one find, whichever of its moves is played and
  however many: the three candidates one X-Wing removes, struck out one
  by one, count once. The chain built in the trainer is that step too.
- A credit that names the technique comes with what each step of that
  technique on the solver's way to the move does (`did`, from
  `serveJustify`; a turned board's answer is turned back). The find is
  the step that makes the move, or the last of them where the move only
  follows from one (a digit placed after the removals); the move alone
  where no step was told. So another instance's second candidate is
  known with its first, and adds nothing.
- An instance whose removals are all a found one's is that one, met
  again with fewer left. One that is the prepared step's is kept as the
  prepared step, whole.
- The same move made again after an Undo belongs to its own find, and
  the prepared step's move, found at once, to the find it made: the
  credit that follows adds nothing.
- A move a hint made is not the player's own and is never asked about.
  A move an easier technique explains is no find, before the first or
  after.

The count is right where one move is one instance, which is every
single, and for the prepared step. For another instance of a technique
that removes candidates it is as good as the solver's path: a digit
placed several steps past two instances is given to the later one.

The finds live wherever `practiceFound` does: the save, the backup of
the game behind a puzzle being typed in, a game kept aside, the error
screen's slot. A save from before they were kept says only found or
not; found, it reads as one find, the prepared step's (`findsOf`).
Restart and a new puzzle start from none. `practiceFound` means what it
did for everything that reads it: the win screen's line and the bar.
The count is shown on the bar (and after the top bar's label, beside
the board) and nowhere else, and nothing of it is
sent: a solved practice is counted as before, by its level, its time,
its kind and whether it was assisted (`recordWin`).

### The practice bar

Two questions are answered on the screen at every moment of a practice
puzzle, without opening anything: what there is to do, and whether it is
done (`PracticeState` and `usePracticeStanding` in `src/ui/App.tsx`,
`.practice-bar` in `src/ui/styles.css`). The bar reads "Practicing" and
the technique's name, which opens its guide, then its state:

| When | English | Norsk | Español | Next puzzle |
| --- | --- | --- | --- | --- |
| Not found | find any one | finn én, uansett hvilken | basta uno cualquiera | quiet |
| Not found, a hint has played the technique | a hint played it | et hint spilte den | lo jugó una pista | filled |
| Not found, the board solved | not found | ikke funnet | no encontrado | filled |
| Found | found 🎯 | funnet 🎯 | encontrado 🎯 | filled |
| Found more than once | found 🎯 ×2, ×3 ... | funnet 🎯 ×2 | encontrado 🎯 ×2 | filled |

- **The goal** says that one is enough and that any one on the board
  counts, in words nobody reads as "find them all" or "find the one we
  chose": "one" with "any" in English, "én" (the numeral, with its
  accent) and "uansett hvilken" in Norwegian, "basta uno cualquiera" in
  Spanish, which answers the question as it was asked ("one, or all of
  them?": one is enough, whichever). The Spanish is the short form on
  purpose: "encuentra uno cualquiera" took two lines beside the button on
  a 360 px phone and made the bar taller before the find than after.
- **At the find** the bar turns to the mark in the look's colour, the
  one notice is said as before, and Next puzzle becomes the bar's filled
  button: the next thing to do. Until then it is a skip, and quiet, and
  so is Build it yourself. The button keeps its place and its size: its
  edge is drawn in both states.
- **Further finds** are counted beside the mark. No notice and no
  pop-up: the number changes, with one pulse of 0.45 s drawn over its
  place, and none under `prefers-reduced-motion`, nor when the bar is
  first drawn with a count on it (a reload, a game brought back). A
  count of one shows no "×1".
- **A hint.** While Hint shows the technique the goal stands: the move
  is still the player's to make, and made by hand it is found, by the
  rule above. Once Apply has played the technique (the game's tally of
  hinted steps holds it) and before a find of the player's own, the bar
  says "a hint played it" and asks for nothing more: Next puzzle is
  filled. It read "find one yourself" at first, which most practices
  cannot grant: once the prepared step is played the board seldom holds
  another instance a credit would name (of 11 served X-Wing and X-Chain
  puzzles, 9 had none on the solver's path, and none had a second at the
  prepared step: review, 16 December 2026). A find of the player's own,
  where the board does hold one (a practice of a single does), still
  turns the bar to found. The win screen's line says the same after the
  solve ("The ... came from a hint"), or that the technique was found.
  It does not say how often: the tally under it counts moves by their
  credit, the bar counts instances, and the two numbers one over the
  other read as a contradiction ("12 times" over "16 × Naked Single").
- **A solved board.** Nothing can be found on a board solved before (no
  credit is asked on one), so a practice solved without its technique
  says "not found" under the full board, in place of a goal nobody can
  meet, with Next puzzle filled: where a hint played the technique, the
  hint's words stay. The words wait, as the win screen's line does,
  until every move of the solve is credited: the last credit may be the
  find.
- **A screen reader** reads the state in words, from text of its own
  beside the drawn mark, which is hidden from it: the goal; "found";
  "found, 3 times". The bar is no live region, so a tick interrupts
  nothing; the first find is said by the toast, as every notice is.
- **The name** is a button to a screen reader and the keyboard (Enter,
  and Space when Tab brought the focus) and words to the eye: it runs
  on after "Practicing" and wraps as text does, each line from the left.
  As a `<button>` it was a box of its own, so a long name took a line to
  itself beside the button, its lines centred, and the bar was 80 px
  with "Practicing" alone on the first.

Where it stands, and how tall:

- **In one column** (a phone, 860 px and under) the bar stands right
  under the board, over the modes, 8 px from the row under it. Under the
  whole column, where it was, it lay below the fold of every phone but
  the tallest (793 to 849 px down on a 360 by 640 screen), so "found" was
  said by a toast and then by nothing in sight. The name and under it the
  state stand left, the button beside them at its own width, 44 px under
  a finger: 60 px in English and Norwegian and 64 in Spanish (the name
  takes two lines beside the longer button), in every state, and the
  keys and the edit row still end over the fold of a 360 by 640 phone
  (the edit row's foot at 635, 632 and 636 px). That is with a name that
  fits its line beside the button (Naked Single, X-Wing); a longer one
  takes a line more: with the longest (Locked Candidates (Pointing), Låste
  kandidater (hevdende), Candidatos bloqueados (reclamante)) the bar is
  64 px in English and Norwegian, the edit row's foot at 639 and 636,
  and 80 in Spanish, three lines beside its button, the foot at 652
  (64 again from 375 px). A wider typeface than the phone's own (the
  DejaVu Sans of a Linux desktop, which the tests on GitHub draw with)
  breaks sooner: 64, 80 and 96 px. Under 360 px the name has the bar's
  width and the state stands beside the button under it, 80 px; zoomed
  to 200% (160 px) the name, the state and the buttons each take a row.
- **Beside the board** it stays at the foot of the 300 px column, under
  the block that ends where the board does, and is 68 px tall as it was:
  the name on a line, then the state beside the button in a row two
  lines of words high, which the Norwegian and the Spanish state need
  there. Nothing is taken from the room the page has left there (2 px in
  a window that fits the board).
- **A technique the chain trainer can build** has two buttons until it
  is found, and they need the bar's width: the name on a line, the state
  on its own under it, the buttons under both. 96 px on a phone, 80
  beside the board, in every state. The state shared the name's line at
  first, where the two fitted: but the goal's words are longer than
  "found", so with a long name, a wide typeface or a narrow bar the bar
  lost a line as the technique was found (104 to 84 px at 320 px in
  Norwegian with the wide typeface), and Next puzzle moved up with it.
  Build it yourself goes when the technique is found and while the
  trainer is open, and keeps its place: not drawn, not reached by Tab,
  not read out. So Next puzzle stays where it was and the bar as tall,
  also where the two buttons stand one over the other (zoomed, and in
  Spanish with the wide typeface in the 300 px column and at 320 px),
  where the row under Next puzzle is then empty. The price is 16 px on a
  phone and 12 beside the board over the bar that shared its first line.

**Beside the board the top bar says it too.** There the bar is at the
foot of the column, and under the fold more often than in sight: in a
short window in any language (a laptop 768 px tall shows about 657 of
them, and the bar starts at 708; at 900 by 700 the same), in Norwegian
and Spanish in taller ones (at 1280 by 720 it starts at 716), where the
controls are longer than the board and the keys cannot give enough
(`src/ui/keysGive.ts`), and in any window while a hint leads the column
and pushes the rest down. So from 861 px the state stands after the top
bar's practice label, in the same words and by the same component
("Practice: Naked Single · found 🎯 ×2"; `.practice-top`): the one place
that is always in sight, at no cost to the column. Leading the column
with the bar was the other way, and was not taken: it pushes the Assist
box off the board's foot, which the column is built to meet, and Hint
under the fold of the very windows it is for. The state is never cut
short there: the label before it gives way first, after the gauge and
the rating's words (`useRatingFit`). In one column the bar stands under
the board, in sight, and the top bar (which has no room for the label
on a phone) says nothing of it.

Left as it was: beside the board Next puzzle is where the bar is, so in
those windows it is reached by scrolling the column, by N, or from the
win screen.

Two settings of the credit matter here:

- **Uniqueness.** A player who does not use uniqueness is credited
  without it, so in a practice of a uniqueness technique no credit could
  ever name the technique. There the credit is asked with uniqueness
  (`followsPlain`, as the game's rating is HoDoKu's there), and the
  move goes into the record under the technique the player chose to
  practise.
- **Time.** The solver is slow to come to a chain or an almost locked
  set, and it comes to another instance only after it has played the
  prepared one, so the usual 300 ms is too short where it matters most.
  Measured on the saved practice puzzles of X-Chain, AIC, Grouped Nice
  Loop, Grouped AIC and AIC with ALS (12 each) and Death Blossom (9): 70
  moves the technique is credited with that are not the prepared step's
  own (the first removal of each later instance on the solver's path,
  and the first digit placed after the prepared step). On a desktop the
  slowest took 549 ms and 4 were past 300 ms; the median was 102 ms for
  AIC and 286 ms for Death Blossom. A phone is several times slower and
  would lose many more of them (not measured on one). A practice game
  therefore asks with
  `PRACTICE_BUDGET`, 60 steps or 4 seconds, and so does each of the two
  questions with the board turned; in every other game the budget is the
  usual one. The longer time is spent only on a move
  the solver is slow to justify, in the background worker, and the board
  never waits for it.

The marks' meaning is as for every credit: the position before the move
is `contractGrid`'s, so with marks that are notes the candidates are the
board's own, and under the exhaustive contract the player's marks.

## The practice ceiling

A practice puzzle needs nothing harder than its technique before the
target move, and now nothing much harder after it either. Singles are
practised in an Easy puzzle, one of singles only; a technique of Medium
or Hard class in a puzzle at most one of HoDoKu's levels above its class
(`practiceCeiling` in `src/engine/ratings.ts`), so an X-Wing drill is
never an Extreme puzzle after the move. Unfair-class techniques and
above have no ceiling: a puzzle whose solve path has an AIC is Unfair or
Extreme by the level rule. (Before HoDoKu's five were the site's levels, a Medium-class
drill stopped at the band then called Tricky, the gentlest Hard puzzles;
it may now be any Hard puzzle.) The stored practice puzzles were
refiltered and rebuilt under the rule (`scripts/build-practice.ts`), the
worker rates practice candidates no further than the ceiling, and the
pools file a puzzle under a technique only when it is within it.

## Tests

`tests/justify.test.ts` (direct singles, removals credited to their
technique, a placement that needs the XY-Wing first, wrong moves, the
budget), `tests/stats.test.ts` (the counts, the streak, the order, the
sentence), `tests/learner.test.ts` (the practice target found, the error
counted, Check's proof and "show me", the hint counted),
`tests/practiceFound.test.ts` and `tests/e2e/practiceFound.spec.ts`
(practice: another instance found by its credit, a move an easier
technique explains not found, a single found only as the board's own, a
harder credit asked again with the board turned, the credit landing
only in its game, every find counted, each instance once, and the chain
built in the trainer as the prepared step's find; in the
browser, the bar on a phone in the three languages: the goal's words,
the first find's mark, notice and filled Next puzzle, the count at the
second and third, the bar's place and its height in both states on every
phone, the name's lines from one left edge, a naked single played in a
Hidden Single practice, the words after a hint has played the technique
and on a board solved without it, each with Next puzzle filled; a chain
technique's bar as tall before the find, with the trainer open, found
and closed again, the chain built there being the find; and beside the
board, the state after the top bar's label, whole at every width),
`tests/pools.test.ts` and `tests/generator.test.ts` (the ceiling), and
the browser smoke test (`tests/e2e/smoke.spec.ts`, "why not").
