# sudokUI architecture

One codebase, three layers, strict dependency direction:

```
ui  →  state  →  engine        (engine imports nothing above it)
```

## The engine (`src/engine/`) — pure TypeScript, no DOM

The engine knows nothing about React, browsers or storage. It runs
identically in the page, in a Web Worker, and under Node in tests.

**Board model** ([board.ts](../src/engine/board.ts)). A `Grid` is three typed
arrays of length 81: `values` (0 = empty), `cands` (9-bit candidate masks,
bit 0 = digit 1) and `given` (original clues — needed by uniqueness-based
techniques that must distinguish clues from deduced digits). Units (rows 0–8,
columns 9–17, boxes 18–26) and the 20 peers of every cell are precomputed
constants. `setValue` places a digit and strips it from all peers' masks.

**Brute force** ([bruteForce.ts](../src/engine/bruteForce.ts)). Bitmask
backtracking with minimum-remaining-values cell choice, propagating naked
and hidden singles before every branch. Used for: solving, counting
solutions (uniqueness checks), and as ground truth in tests.

**Technique catalogue** ([ratings.ts](../src/engine/ratings.ts)). Every
strategy — implemented or not — with its HoDoKu-compatible score, difficulty
band, category, and solver-order index. `SOLVE_ORDER` is the implemented +
enabled subset sorted by index; `PRACTICE_TECHS` and `ALL_TECHS` feed the UI.
This is the single source of truth the app's "N of M techniques" view reads.

**Technique finders** ([techniques/](../src/engine/techniques/)). One module
per family. Every finder has the same shape: `(g: Grid) => Step | null`,
returning the *first* instance found. A `Step` carries placements,
eliminations, highlight data (primary/secondary/fin candidates, chain cells)
and a human-readable description — everything the hint renderer needs.

**Human solver** ([humanSolver.ts](../src/engine/humanSolver.ts)).
`findNextStep` tries finders in `SOLVE_ORDER` and returns the first hit —
i.e. always the cheapest applicable technique, which is how HoDoKu rates.
`ratePuzzle` plays a puzzle to completion this way, summing technique scores
into the final score and difficulty band (brute-force placements as last
resort mark the puzzle "not human-solvable").

**The published rating** ([published.ts](../src/engine/published.ts), from
19 December 2026). The level and default score are HoDoKu's, from the
HoDoKu-compatible rater
([src/rater/](../src/rater/), [hodoku-rater.md](hodoku-rater.md)), which is
frozen: a better engine does not move them. `publishedRating` puts them on
sudokUI's own path (`ratePuzzle`), which still gives the techniques, the
filters a level's game must pass and the crux; `hodokuFigure` is the
figure alone (Load, Import, the rating page). It is the one module of the
app that reads the rater.

**Hints and Steps: which techniques** ([hintOrders.ts](../src/engine/hintOrders.ts),
from 19 December 2026; [engines.md](engines.md) explains it in full). The
setting "Hints and Steps use" (`settings.hintTechniques`) is HoDoKu's
techniques first (`'hodoku'`, the default) or all of sudokUI's (`'all'`).
`stepsOrder(techniques, useUniqueness, practice)` gives the order: with
HoDoKu's first, the techniques HoDoKu's rating uses (`HODOKU_TECHS`,
published.ts), then sudokUI's own, each in the solver's order
(`HODOKU_FIRST_ORDER`); with all, or in a practice puzzle, `hintOrder`,
the solver's own. Both run the same finders in the same relative order,
so they part only where one of sudokUI's own techniques would come first.
What follows the setting: the Hint button (`requestHint`), the Steps
panel, a jump to a step (`jumpToStep`). Where a hint from HoDoKu's
techniques passes over one of sudokUI's own that sees a step earlier in
the solver's order, the hint offers it ("sudokUI also sees a step with
{name} here", `hintAlso`, `showAlso`), asking only the own finders before
the hint's. What does not: practice, Scan, why-not proofs and the credit
of a move (`justify`), generation, the pools, the stored puzzles and
Learn's frequencies, all on `hintOrder`, so a player's valid Medusa move
still counts. The techniques named beside the rating (the share and
challenge texts, the dailies) come from HoDoKu's own path
(`hodokuTechs`), like the rating. A hint report records the setting and
where the step came from (online-goals.md, Feedback).
`tests/hintTechniques.test.ts` holds the wiring, and
`tests/hintCrux.test.ts` floors how often the default path's crux is
HoDoKu's, so a change to the engine that pulls it away fails.

**Generator** ([generator.ts](../src/engine/generator.ts)). Random full grid
→ dig holes (optionally symmetrically) while the solution stays unique, so
the result is minimal (as pairs, with symmetry) → rate (the published rating). `generateFor` retries until a puzzle hits a
`Target`: a band (in the band, and its hardest technique on a live board) or a technique
(needed before anything harder). The rating is capped at the target, so a
puzzle past it costs nothing more. [transform.ts](../src/engine/transform.ts)
holds the grid isomorphisms that serve the seed library. The design and
the numbers are in [generator.md](generator.md).

**Worker** ([worker.ts](../src/engine/worker.ts)). Generation is CPU-heavy,
so it runs in Web Workers, in time slices per macrotask (so cancel
messages get through). Every rated puzzle but the answer is reported back
and pooled — a background search for an X-Wing puzzle, rated in full, also
stocks the Easy pool it stumbled over. An urgent request, from a waiting
player, has a worker of its own, rates only as far as its target and
serves seeds first. The HoDoKu dial in New uses this worker to rate
candidates in full. The sudokUI dial and *Challenge me* use a separate
search ([effortSearch.ts](../src/state/effortSearch.ts)) with its own
rating and generation workers, which end with the search: at a hit, at
its time limit, at Stop, as the menu closes, and, for the dial, as the
tab is hidden or another window takes the play.
A puzzle to be rated (Import's preview and every load that needs a fresh
rating: docs/import.md, Load and the worker) has a separate worker, which
does nothing else, so New game never waits behind a rating.

**The sudokUI rating** ([src/sudokuiRating/](../src/sudokuiRating/README.md)).
Our own rating of a puzzle, for how much work it is for a person: a folder
that imports nothing from the rest of the app, defined in
[sudokui-rating-definition.md](sudokui-rating-definition.md) and checked
against tests/fixtures/sudokui-rating-1.0.json. It never decides a level.
The board asks for it through [ownRating.ts](../src/state/ownRating.ts),
and the SE rating beside it in the card ([se-rating.md](se-rating.md))
through [seRating.ts](../src/state/seRating.ts). Both ask in the same way
([ratingRequests.ts](../src/state/ratingRequests.ts)): one short-lived worker
for each puzzle something on screen wants rated, stopped when nothing wants
it any more, or after 20 seconds. Answers are kept for the visit under the
formula's version and the givens, so a late one can never be shown for
another puzzle. An attempt that failed is not an answer and is not kept.
The board comparison, Settings and You share `ratingShown`. It sets the
score on the board, in the browser tab and on the win screen, and the
scale of the dial in New. The comparison includes SE for reference.
Players can enable personal ratings with either score. Levels, records,
links and pictures stay on HoDoKu's scale.
`tests/ownRatingShown.test.ts` lists the files that may read the choice.

**The player's own rating** ([src/personalRating/](../src/personalRating/)).
The rule is in [sudokui-rating-app.md](sudokui-rating-app.md), section 3,
and the folder holds that rule alone: what help takes, the lines a rating is
worked out from, how they are joined, the number and the titles. It
takes only the scale and the steps' types from the rest of the app.
[ratingHistory.ts](../src/state/ratingHistory.ts) keeps the lines
(`sudokui-rating-v1`): the game store tells it of every act of help
(`noteHelp`) and of a solve (`noteSolved`). Both are kept whichever rating
is chosen and whether the player's own is shown or not. The number is never
stored: `ratingFrom` works it out from the lines. The highest title is
stored only when the lines alone may no longer tell of it: when a copy came
in, when the scale or the rule for the titles has a new version, or when a
hidden rating is shown again. `showsYourRating` (settings.ts) says
whether any of it is shown. While it says no, the engine works nothing out
for it (`workOut`). [YourRating.tsx](../src/ui/YourRating.tsx) draws it, in
You.

**The player's history** ([src/progress/](../src/progress/)). Two files
without state: [counts.ts](../src/progress/counts.ts), the figures under
random names and how two sets are joined, and
[copy.ts](../src/progress/copy.ts), the file a player saves and brings in.
The store is [history.ts](../src/state/history.ts) (below). The rules, the
file's format and the known limits are in
[sudokui-rating-app.md](sudokui-rating-app.md), section 5, and the page
that shows it all is in [you.md](you.md).

## State (`src/state/`) — zustand stores

**Game store** ([gameStore.ts](../src/state/gameStore.ts)). The active game:
81 `CellState`s (`value`, `given`, `corner`/`center` mark masks, `excluded`
mask, `colors`, and `took`: the marks a placed digit cleared, given back when
it goes), selection, entry mode, undo/redo history (snapshots of the cells,
the auto-candidates flag and the marks' contract), timer, hint state,
transient toast. The candidate model:

- *corner marks* = notation (Snyder-style, partial by design),
- *centre marks* = exhaustive candidate list (absence = eliminated),
- *auto candidates* = engine-computed list minus `excluded` (strike-throughs),
  which live only while auto is on: switching it off clears them
  ([candidates-2026-11.md](candidates-2026-11.md)).

`engineGrid(cells)` converts UI cell state into an engine `Grid` (values +
canonical candidates minus exclusions); it's the bridge used by hints, fill,
auto-view and check. All mutating actions snapshot into `history` first.
`listLayer(mode)` says where the app writes a candidate list (the Corner or
Centre tab's layer, else the "Candidates go in" setting).

The clock is `elapsedBefore` plus the time since `startedAt` while it runs;
the save writes `elapsedMs()` on every store write. A pause is saved and
comes back after a reload. While the page is hidden (`visibilitychange`,
`pagehide`, a reload among them) `setAway` stops the clock and so saves it
as it stood. A game under way (`underWay`: played on by the player since
it opened, not won; not a custom entry) is paused then, as the Pause
button pauses it, and saved paused: the player comes back to the pause
card, after a reload or a reopen too (the owner's choice, 11 November
2026). A game not yet played on only stands still while away and runs on
when the page is shown again: a friend's position or a fast-forwarded
practice nobody touched among them, and a board whose only change is the
auto candidates the chain trainer switched on, which Done and a reload
take off again. Such a game's clock may run in another tab or window
that shows it; a page that takes the play back with nothing else of the
game changed takes that clock on, its time and whether it is paused, as
it stands in the save, rather than reload ([main.tsx](../src/main.tsx),
`clockOnly`, `inPlace`); and the kept game's note put away there (✕) is
put away here too. It compares its own last write with the save as
a page reading them takes them in (`asRead`, the steps the save's read
makes: the chain trainer closed as Done closes it, among them): a page
that read the save with the trainer open closed it as it read it, so
what it wrote back has the trainer's auto candidates off with nothing
played, and the page that comes back keeps its trainer, its undo steps
and its auto candidates, which its next write puts back in the save. The
game in its memory must still be the one it last wrote: one that is not
(an opening that landed while it was a view) has no clock of the save's,
and the page reloads into the saves instead. While the pause card covers the board, keys act on
nothing behind it (no Undo, hint, mode or Escape; only P resumes), a key
meant for the board says why in the toast, and the board's status line,
which a screen reader hears, says the game is paused instead of reading
the hidden cells; it says so again when the page is shown, and a page
that comes up behind the card (a reload, the app opened again) has the
line empty for a moment first, so the words arrive as a change and are
read out. The controls the card dims beside it rest too (`useResting`):
they are inert, out of the Tab order and a screen reader's reach, so Tab
reaches the top bar, the board (whose keys act on nothing, above), the
card's Resume, the notes and the menu row; their questions (Use Hint?,
Keep your candidates?, and how hints should read the pencil marks) wait
until the game resumes and then come back, so a hint the player asked for
still goes on. Scan waits the same way, with what was typed in its search,
and goes with its game: should another game take the board from behind the
pause card (Back to it, Today's daily, a link, a friend's position of the
same puzzle), Scan closes rather than open on that game and count as help on
it, and so does a question that waits, which Restart ends too. And the store's actions behind them (the mode, Hint, Check,
Auto and Fill candidates, the mark question's answer, the chain trainer,
Steps and its jumps, Back to correct) change nothing while paused, as
input and Undo do not. Resumed from the
keyboard, the focus goes back to the board. A win pauses the clock for
good: nothing can resume it, and Undo or a Steps jump off the solved board
(or Redo of the jump) starts it again from the winning time. Solved again,
it is the same solve, so the clock stops at the time the solve was recorded
with (`solvedMs`, `winClock`) and the game takes back the help flag it was
recorded with (`solvedAssisted`): a Steps jump or a hint used since does
not make an unassisted solve one with help, so its win screen still calls
it unassisted and a daily's still offers Send, which sends it with no
hint (`dailyResultOf`: an unassisted solve took none). Its verdict judges
the time with the candidates the solve was made with (`solvedAuto`), not
the auto candidates a Steps jump switched on, and moves, slips and hints
on a board solved before are no new work: they go into neither the
game's tally nor the record, so the win screen shows the solve's; nor
is a practice's technique found on it (`practiceFound`; what found means
is in docs/technique-stats.md, "Practice: what found means"), so the win
screen keeps the verdict the solve was made with. The win screen tells a
daily's own solve from an earlier one by the game's `dailyKept`, not by
its time. A game put back in play and set aside keeps these with it.

**One page plays at a time** ([play.ts](../src/state/play.ts)). The
game, the record (`stats.ts`), the dailies (`dailyStats.ts`), the
finished puzzles for the player's own rating (`ratingHistory.ts`) and the
history with what copies brought in (`history.ts`) are each
one save shared by every tab and window of the app, and one page plays
at a time (the rule of 12 November 2026, after three review rounds of
two windows that both wrote one save and took in each other's games).
The page that holds the play, a Web Lock
(`navigator.locks`, `sudokui-play`), is the only one that writes them,
and every write goes through it: the persist storages of the five
stores (`SAVES` in play.ts, `STORES` in main.tsx), `setAway`'s save on
hide and on `pagehide`, the update bar's
Reload and the error screen's Clear. A page that closes or crashes lets
go of the lock by itself. The holder keeps a random name for itself in
the browser's storage (`sudokui-play`; never sent, and the privacy page
says so), and a page checks it before every write, so a page that was
frozen and wakes up writes nothing before it hears that its lock was
taken. A holder that finds no name there had the site's data cleared
under it: it still holds the lock, so it writes its name again, plays on
and saves its game from its memory at the next write (`nameAgain`). Not
where a save stands that it never wrote or read: another page has written
since, and the page finds out as a frozen one does. Every other open
page of the app is a view that writes nothing.
A page acts on no key before it holds the play, and it draws its board,
empty, a moment before it opens its game (the start waits for the play):
a browser test whose first act is a key waits for the game, not the
board ([tests/e2e/ready.ts](../tests/e2e/ready.ts)).

A browser with no room left refuses a write, and the refusal comes in the
middle of the action that wrote. The game and the record are written
during a move, so their storage (`play.storageInPlay()`) swallows it: the
move stands on the page, and the next write that finds room has it all.
So does the settings' storage: some are written as marks are shown again
or as the win screen is drawn. The other saves pass the refusal on
(`play.storage()`), because Start over, Erase and a copy need to know that
nothing was written. A finished puzzle the rating history had no room for
is written again after the next save of the board that finds room
(`ratingAgain`), from its store as it is by then: never the text that was
refused, which could be half of a copy, or an erase, that was taken back.
What a move or a win changes in the dailies' save goes through its own
`keep` (dailyStats.ts), which catches it and says so: a time that could
not be noted as sent is not sent.

- **Who takes it.** A page in view when it starts takes the play (the
  player opened it: a new tab, a link from a chat app, a Learn page's
  Practice link, a reload). It asks the holder over a `BroadcastChannel`
  (`sudokui-play`); the holder writes its game with its clock first (what
  `setAway(true)` writes for a hidden page: a game under way pauses),
  lets go and becomes a view. A holder that does not answer within a
  second and a half (a frozen tab: a discarded one has let go of it already) has the lock taken from it
  (`steal`), and writes nothing from then on. A page that starts hidden
  takes the play only when no page holds it; otherwise it is a view,
  writes nothing, and takes the play the first time it is shown. A view
  shown again takes the play back by itself when no page holds it, or
  when the holder is hidden (the player switched tabs in one window): it
  asks, and the hidden holder gives it. Beside a holder in view (two
  windows side by side) it stays a view, with Play here. A holder says so
  each time it is hidden (`free`): a view in view then takes the play
  after a second (`GONE_MS`), unless a page took it meanwhile (the tab
  the player turned to in the holder's window, which takes it at once as
  it is shown), so the window beside one that was minimised plays; only
  one the holder told no as it was shown again, a moment before
  (`SETTLE_MS`: the two tabs' events can come in either order), takes it
  at once, so a window beside told no by a click into it does not beat
  the tab the player turns to. The lock that comes once the hidden holder
  lets go is let go again when another page took the play from that
  holder first (its name in storage), and the view stays one; nor does
  it take the play from that page when its ask goes unanswered. A view in view that has played, whose
  window gets the focus (the player clicked into it), asks as one shown
  again does (never from a holder in view), and a
  view in view looks every three seconds whether any page holds the play
  (`check`, `navigator.locks.query`): a holder that crashed or was
  discarded says nothing as it goes, so once no page has held it for a
  second the view takes it, and no cover stays up for a game that
  carries on nowhere; it takes it only if it is still free then, so it
  never waits behind a page that took it meanwhile. An
  ask heard while a page is taking the play itself is answered once it
  holds it, as any ask is (by a page reloading as it took it too, below),
  so two views shown at once (the screen unlocked) end with
  one playing and the other told no, not one taking it from the other
  after the wait. A page going into the back-forward cache gives the play
  up as it goes, and one coming back from it takes the play as a page
  that starts does (the player went Back or Forward to it). A holder that
  closes, or leaves for a page that is not the app's, says so as it goes
  (`gone`): a page in view then takes the play by itself after a second
  (`GONE_MS`; two when it would reload into moves made there, so a holder
  slow to reload takes it back first), if no page took it back meanwhile
  (the one that went, reloading, or another view: the holder has let go,
  so a lock that is held is another's, and the view stays one), so the
  window beside it does not keep a cover for a game
  that carries on nowhere. A page in view reloading to start from the
  saves (Coming back, below) still holds the lock until it goes: asked
  meanwhile as a page shown again asks, it keeps the play, so of two
  views beside a holder that closed or was minimised, one takes it and reloads, and the
  other stays a view with its cover rather than take it from the
  reloading page and reload too. A holder whose name was replaced while
  it was frozen finds out when it is shown again, and asks as a view
  does.
- **Read after taking.** The stores read the saves as the page loads;
  the first render waits for the play (and for the language's tables),
  and once the page holds it a save whose text changed meanwhile is read
  again ([main.tsx](../src/main.tsx)). Only then does App's start-up read
  the address and open a link, so a link opened in a new tab puts the
  game under way into the slot exactly as one opened in the same tab
  does (`openOver`, the one slot and its told drop). A page that came up
  hidden (a link opened in a background tab) runs its start-up only once
  it is first shown, whether it is a view behind the page that plays or
  took the play itself because no page held it (`seen`): what its link
  does, a game the one slot lets go among it, happens in a page the
  player sees, and the toast says it there; until then it keeps the link
  it was opened with (the address bar follows the board only once the
  start-up has run). The start-up also waits for the language's tables
  (`useTablesReady`), so a /nb/ or /es/ link's first toast is in its
  language even when the page took that language only as it took the
  play.
- **Coming back.** A page that takes the play back goes on as it is when
  the game's save is exactly what it last wrote or read, or differs only
  in the clock of a game nobody played on (or in the kept game's note put
  away), both read as a page reading
  the save takes it in (above: the chain trainer open in this page, and
  another page that only looked, among them), and its own game is still
  the one it last wrote: its win screen and
  Send, its undo steps, its open panels and questions stay, and the focus
  goes back where it was in the app (a dialog left open keeps it, so Tab
  stays inside; with that gone, the top open dialog, then the board). The
  record and the dailies' save, which hold nothing of the page's own and
  which another page writes without playing (it shows the day's win
  screen and fetches the day's numbers from the server, or sends the
  time), are then read again in place (`inPlace`). When the game's save
  changed otherwise (another page played on it, or opened another game),
  it reloads, at the home address, so it starts from the saves the way
  every page starts: the
  board another page left, with what that page did (a game opened over
  this page's game, by a link, Import or any way in the app, keeps it in
  the slot, with Back to it). A page come back from
  the back-forward cache keeps its entry's address instead, and its start
  follows the rule of Back and Forward ("A game is never lost", below).
  The reload takes the play as a page shown again does, from no page or
  a hidden one, so it never takes it from the window the player is in;
  one that Play here brought takes it as a page that starts does, so a
  window beside it that took the play while it reloaded gives it back. A
  view wrote nothing of its own, so the reload loses nothing.
- **The view.** A page that does not hold the play shows a cover over the
  app, in the pause card's look: a line saying sudokUI is open in another
  tab or window and the game carries on there, and Play here, which takes
  the play as a page that starts does (then reloads only if another page
  played on the game or opened another, as Coming back says). The app
  behind it is inert: no key shortcut, no Tab stop, no
  click acts on the game; its clock stands still, as a hidden page's
  does, and it sends no daily time and no counts of its own (`countStart`
  and the telemetry store ask `play.acts()`). What was still on its way
  as the play went opens nothing there: the day's list the Daily button
  (or a daily's link) waits for (`startDaily`), a puzzle New or a
  practice is still making (`useNewGame`), a photo being read; so the
  page comes back to the game another page carried on, with its clock,
  and the player asks again. A page that comes up hidden
  at `/nb/` or `/es/` takes that language only once it holds the play
  (one that plays alone takes it at once).
  The cover is a dialog with its name, the focus on Play here. It is
  never drawn on a page nobody sees, nor while a page shown again is
  taking the play back, so it does not flash up in front of the player
  (told no by a holder still in view, a page shown again waits a moment,
  `SETTLE_MS`, before it draws the cover: the two tabs' events come in
  either order, and the hide of the tab the player left, which gives the
  play, may come just after);
  and a cover already up stays up while its page asks (its window got
  the focus, or Play here was pressed), so it does not blink away under
  the player's click and come back when the answer is no.
  A page that has played carries the home address while it is a view
  (not its old game's, which the address bar no longer follows), so a
  reload of it, or the browser bringing back a discarded tab, starts from
  the saves as coming back does; one going into the back-forward cache
  keeps its own. A link put into a view's address bar (a hash) waits for
  the play, and opens once the page holds it, unless Back or Forward has
  left it by then.
- **Limits.** Without Web Locks (an old browser) there is no cover and no
  hand-over: every page plays as one window does, and two of them write
  over each other's saves, the last write winning. (What a page does to the
  rating by itself, the engine's answers and a title, stays on that page
  when another has written the save since: `keepOwn` in ratingHistory.ts.)
  Where the browser refuses the lock (the site may keep no data: its storage cannot be
  read either) a page plays alone in the same way, with no cover, and
  keeps its game only while it is open. A daily time on its way as the play goes is in the
  dailies' save as one to send later until its answer comes, so if the
  page that sent it cannot write the answer (it is a view by then, or
  closed), the page that plays next sends it once more with the same
  token and records the server's answer, and Send is not offered again. And the browser's
  storage reaches another page a moment after it is written, not at the
  same instant: a page given the play reads the saves right after the
  holder's last write, and could in that instant read the write before
  it; what that last write carries is mostly the clock and the pause the
  hand-over itself writes. A tab still on an older build of the app (from
  before this rule, until it is reloaded) writes the saves outside the
  play: the page that plays finds a save it did not write when it is
  shown again, and reloads into it (or reads it again, before its start),
  but a write of its own while hidden can still go over that tab's.
  A tab from before the history store (25 December 2026) also erases less
  than it should: Erase play history there takes away the game, the record
  and the dailies, and leaves the rating and the history. Another open page
  of this version hears of the erasing and removes the two as well
  (`historyErasedElsewhere`). With no such page open, the next one does as
  it starts (`erasedByOlder` in history.ts): no list of the S puzzles dealt
  has this version's mark any more, and the save of the dailies is gone, or
  there without its own. What was played after the erase stays. Without
  Web Locks, where such a tab can write over every mark, only the save that
  is gone tells of an erase. Where the history's own save is gone as well,
  the site's data was cleared under the page that plays (above): that is no
  erase, and the next solve has the history, the rating and the record
  saved again from its memory (`cleared`). A copy brought in changes four
  saves as one ([savesTogether.ts](../src/state/savesTogether.ts)): a page that dies
  half-way leaves a note, `sudokui-undo-v1`, and the next page to take the
  play puts the saves as they are without the copy in place and reads them
  again (`mend`).

A game read from storage comes without the page's undo steps, hint,
chain trainer and Check marks, which belonged to the board it had
(`freshSession`).

**Settings** ([settings.ts](../src/state/settings.ts)). Persisted user
preferences (theme, highlights, timer, auto-off materialisation behaviour).
Separate store so settings changes never touch game history. The theme is a
choice of four looks or Match device, which shows Daylight or Dark as the
device is set, and in its season a fifth, Christmas; [theme.ts](../src/ui/theme.ts) puts the look shown on the
page and gives the browser's bar the top bar's colour (`--bar-bg`).
The dialog (`SettingsDialog`, [SettingsInfo.tsx](../src/ui/SettingsInfo.tsx))
shows them in eight parts, each a card with its heading and its rows:
Appearance, Playing, Ratings, Highlights, Pencil marks, Hints and Steps,
Practice, and Data and Privacy ([settings.md](settings.md)).

**The Christmas season** ([season.ts](../src/content/season.ts); the
owner's decisions of 12 November 2026). One module says what the season
allows on the player's local date, as a key (`lookAvailable`, `lookAuto`,
`calendarOpen`, `doorState`, `doorOpen`, `doorCounts`, `doorDate`,
`calendarEnd`, `doorOf`, `seasonYear`), and everything else asks it, the
advent calendar's module (src/content/advent.ts), its pages and the Worker
among them: the look can be chosen from 1 November to 31 December, goes on
by itself from 1 December, and the advent calendar is there from
1 November with door n opening on n December, its time counting up to a
week late, and every door closed from 1 January. A door whose day has not
come is locked by the daily's own rule (`dayToCome`, below). The settings keep four things for it
(`ThemeState`): `themePicked`, set whenever the player chooses a theme
(Settings, or the top bar's button: `pickedTheme`, through `set` and
`toggleTheme`), `themeBefore`, the theme the look took the place of,
`themeAutoYear`, the season it last went on by itself in, and
`themeSeason`, the season the look on now belongs to. `seasonTheme`
holds the rules: from 1 December a player who never picked a theme gets
the look, once a season (switching it off is a pick, so it stays off;
a player who picked any theme keeps it); outside the season, or in a
later season than its own (a player who did not come back between
1 January and 31 October), a player on it gets `themeBefore` back (the
default, dark, when none was kept), and outside the season the look is
offered nowhere (not in Settings, not after Forest on the top bar's
button). The rules are applied once before the first render
(src/main.tsx) and by App (`applySeason`) in a layout effect, and again
whenever its day changes with the page open
([useToday.ts](../src/ui/useToday.ts): a moment after midnight, and when
the page is shown again or its window gets the focus), so a page left open
across midnight into December or into January follows. "Never picked" is
known from settings version 2: a stored theme other than the default can
only have been picked, so the migration counts it as one; a stored dark
cannot be told from the default and counts as none (that player can switch
the look off, which is then a pick). A flag already written is kept. The
settings are on the device only; which theme a player uses is never sent,
and the privacy page says what these keep.

**A door wears the Christmas look, and the look is knitted** (the owner's
asking of 23 November 2026). A game that is a door of the advent calendar
is shown in the Christmas look, whatever theme is chosen and whatever the
day ([theme.ts](../src/ui/theme.ts), `useShownTheme`), while Settings'
switch "Doors wear the Christmas look" is on, as it is by default
(`doorChristmas`, src/state/settings.ts); off, a door shows the chosen
look, so a player who needs a light one can have it. The switch is in
Settings in the look's season, and while a door is on the board after it.
Either way the choice is left as it is and comes back with the next game
that is no door. A theme chosen on such a door (the top bar's button, or
Settings) shows nothing, so the toast says why (`tellDoorLook`): doors
are played in the Christmas look, the theme is kept for after the door,
and turning the switch off, named as Settings names it, shows it now;
nothing is said where the choice shows (the switch off, a game that is
no door, the Christmas look itself chosen). The look itself took on
the doors' pictures' knitting: the bar's pine and the page's night are
stocking stitch (a few hundredths of the ground, under no measured
contrast), a pattern band runs along the bar's foot where the lights
hung (in the same place and coming on the same way), across the win
screen under its ribbon and, on a board with room, at the pause card's
top and foot; the wide margins hold knitted eight-petalled roses where
the snowflakes were, as faint and in the same places; and the pause
card's button and the number keys are patches with a running stitch
inside their edge, as the doors' numbers are. Nothing lies on the board.

**The Christmas look** ([styles.css](../src/ui/styles.css), keyed by
`data-theme='christmas'`). A winter night since 15 November 2026. It went
live on 12 November as a light look (a white board on snow); three days
later the owner asked: "make a more readable layout for christmas mode. I
would like it darker." So it is one look still, under the same name and
the same season rules (a player already on it simply gets the darker one),
of the dark family, and reading the board comes before decoration:

- **The board.** A pine-black cell (#121c18) on a darker page (#0c1512),
  darker than Dark's and neither grey nor black. Givens in snow white
  (#f4f8f5, weight 700), the player's own digits in candle gold (#f5cb50,
  weight 500): 27.7 apart in CIEDE2000 (22.3 for the colour vision that
  parts them least), 14 apart in lightness, and 7.9:1 or better on every
  ground a cell can show. Pencil marks (#a7b9b0) are 5.9:1 or better on
  every ground, a highlighted one is the gold, bold, in its frame. A
  repeated digit is holly-berry red (#ff7285) with its underline bar: 17
  or more from both digits' colours for every colour vision, 4.6:1 or
  better. The selection is a frost-blue cell in an ice ring (so it never
  fights the gold digits), the same digits a low candle glow, the
  selection's row, column and box a lift of spruce: each ground 6 or more
  from the next, the selection the strongest. A wrong entry after Check
  sits on a deep red on which the gold stays 7:1 and the red 4.5:1. Box
  lines are 3.5:1, and the lines inside a box (`--line-thin`, which only
  this look sets; src/ui/Grid.tsx) as visible as Dark's and quieter than
  the box's.
- **Hints.** Dark's hint colours (the DARK palette of
  src/content/hintPalette.ts: the look sets none of the `--hint-*` tokens,
  so they are the root's), on its own cell and panel, where every contrast
  is above Dark's and every distance at or above the lower of Dark's and
  Forest's (tests/hintPalette.test.ts). Settings says "keeps Dark's hint
  colours".
- **Words and controls.** Every word is 4.5:1 or better on every screen,
  and every control wears an edge of 3:1 or better (`--edge`, which only
  this look sets: the other looks keep their faint borders), with
  cranberry for the filled buttons and the active mode, and gold for links
  and the accent. Chips and marked rows wear a wash of spruce
  (`--tint-bg`) where the other looks wear the selection's tint. The two
  words every look dims by their own opacity, the stopped clock and a
  technique's "not yet", are dimmed less here and stay 4.5:1; what is left
  dimmed is what every look dims: a button that cannot be used, and the
  controls behind the pause card.
- **Decorations**, all CSS and inline SVG, nothing fetched, each dim
  enough for the night: the deep pine top bar (#173d2e, which the
  browser's bar wears too) with its own words, badges and gauge, and a
  string of lights inside its padding (they come on once, in a second and
  a half; never under reduced motion), snow on the mark, a sprig of holly
  beside Paused, a cranberry ribbon on the win screen whose confetti falls
  as snow, gold and berries (twice, and never under reduced motion), and
  on a screen 1240 px wide or more three snowflakes in the page's margins,
  held still, at 1.4:1 on the page. None sits over the board, a digit or
  a control, on a 320 px or a 390 px phone held either way, an iPad on its
  side (1180 px, no snowflakes), a 1200 px screen, at 1240 px or on a
  laptop.

What "readable" means is measured, and held by tests: from the
stylesheet's tokens as the board layers them (tests/boardContrast.test.ts)
and from the colours the built app computes on a phone and a laptop
(tests/e2e/season.spec.ts: the board under way, the hint tokens, and every
word and control edge on the game, a hint, Settings, New, the advent
calendar with its open, solved, today's and locked doors, Learn, Import,
Share, Restart?, the pause card and the win screen). The shared picture of
the board stays light, as in every look. The static Learn pages and the
advent calendar's public page never follow the app's theme (they follow
the device's light or dark), so the look cannot break them.

**Pools** ([pools.ts](../src/state/pools.ts)). localStorage-backed puzzle
pools keyed per difficulty and per technique (written, as the saves
are, only by the page that plays: it is only a cache, so what a view's
workers find is not kept), plus the worker plumbing
(`requestPuzzle` with progress + cancel, `justifyMove`, `previewOff`).
A level's puzzles are filed by their level, one pool per level for every
player ("The rating is the puzzle's; the uniqueness setting changes the
hints" below). New games and
practice sessions usually start instantly from a pool; the worker restocks
in the background. A worker that dies settles every request waiting on it
with null and is replaced on the next request.

**Stats** ([stats.ts](../src/state/stats.ts)). The player's record, on the
device: unaided and hinted uses per technique (every unaided move credited
by `src/engine/justify.ts`), the running game's tally, band records and
the daily days ([technique-stats.md](technique-stats.md)). It holds what
was done on this device, and nothing that came in with a copy.

**History** ([history.ts](../src/state/history.ts), `sudokui-history-v1`).
What makes several devices' records one: the random name this device counts
under now, the figures under its earlier names, what copies brought in, and
the dailies and doors whose times may not go from here because a copy says
they were solved elsewhere. `countHere` gives this device's figures a name
as a page takes the play and around each solve. `useProgress` joins it all
with the record above, and is what every screen that tells of the past
reads. `historyCopy`, `openCopy`, `bringIn` and `takeOut` are the copy's
four steps. The last two write four saves as one
([savesTogether.ts](../src/state/savesTogether.ts)).

**You** ([you.ts](../src/state/you.ts)). Which page of You is open, or
none. In memory only.

**App status** ([appStatus.ts](../src/state/appStatus.ts)). The app's own
health: a new build waiting (the service worker registers in `prompt` mode
from `src/main.tsx`, so a deploy never replaces a running tab until the
player reloads), a lazily loaded file that cannot be fetched (Vite's
`vite:preloadError`: a deploy took it, or a first visit, which no service
worker controls yet, went offline), offline readiness. The update bar in
App shows the two that need an answer, a new build and a file that could
not load; offline readiness, which needs none, the toast says (below).
While the browser refuses to save the game (`boardSave`) a reload would
lose moves: the bar for a new build waits until the game is saved again
(and the records of a win: `statsUnsaved`, `ratingUnsaved`), and the one
for a file that could not load says so and has Later as its first choice.
The photo reader's line and the error screen do not promise a saved game
then either. The bar's Reload (`reloadIntoLatest`) saves the game, clock
included (from the page that plays; a view writes nothing), then asks a
waiting worker to take over and reloads once it has,
or reloads at once when none is waiting. Every page that offered the
update reloads as the new worker takes over; one where Reload was not
pressed (the window beside) marks its reload as a page reloading itself
to take the play does, so it starts as one shown again (from no page or
a hidden one) and the window where the player pressed Reload plays. The guide, the one part loaded
with `React.lazy`, has a stand-in for a file that cannot be had
([lazyPart.ts](../src/ui/lazyPart.ts)): the dialog closes and the bar
offers the reload, with the game still on the board. The photo reader
(`src/scan/`), fetched when Import first scans a photo, says the same in
the dialog's own words when its file cannot be had. The error boundary in
`src/ui/ErrorBoundary.tsx` catches a render error with a reload and a
clear-the-board recovery. Offline, the precache holds the app, its lazy
files, Nutella (`public/poodle.png`) and the privacy page in its three
languages ([search.md](search.md)).

### The rating is the puzzle's; the uniqueness setting changes the hints

The owner's decisions of 18 and 19 December 2026
(docs/hodoku-comparison-2026-12.md, docs/hodoku-rater.md), which reverse
that of 25 November 2026. A player who turns off "Use
uniqueness in hints" in Settings (`settings.useUniqueness`) gets hints,
Steps, Scan and the credit of a move that never use a uniqueness technique
(`hintOrder`, `withoutUniqueness`). The rating stays the puzzle's, worked
out with the uniqueness techniques, the same for every player: the one
on the share picture, in the published dailies and in HoDoKu. From 25
November to 18 December a player without uniqueness was shown a figure
worked out without them instead (the Washington Post puzzle of November
2026 as Extreme 2222 rather than Unfair 1322), worked out by the
background worker, faded until it came and marked with a note; all of
that is gone.

- **The figure shown.** `shownRating` (src/state/gameStore.ts) gives the
  puzzle's HoDoKu score and level (`info.score`, `info.level`). Selecting
  sudokUI replaces the score in the header and on the win screen and
  hides the gauge. The record times a solve under
  that level (`recordWin`), and the notices that name a game (`gameName`,
  `nameAmong`) name it by that level and score.
- **Before a puzzle is loaded.** The Import dialog works out, as soon as
  a puzzle is pasted, the level and HoDoKu's score
  (src/ui/importRating.ts; suggested by a
  player's video, who pasted
  puzzles only to read their rating): a game the page holds, which Load
  brings back, by its own figure (`keptGame`); any other puzzle by the
  rating worker's `preview` request (`previewOff`, `previewRating`),
  which checks it as Load does (src/engine/validity.ts, shared with
  `validatePuzzle`) and rates it HoDoKu's way.
  It answers with the figure alone, no technique and no step, and
  nothing is loaded or kept, and the puzzle is not sent. Nothing of it
  shows until the player asks: once the box holds a puzzle Load would
  take, a quiet "Reveal rating" (a ghost button) stands at the far end of
  Load's row, and pressing it puts in its place a small right-aligned
  stack (Dialogs.tsx, `RatingStack`): the HoDoKu figure, plus sudokUI if selected,
  under it a link that hands on the rating gauge as a PNG for a video's
  thumbnail, and beside the link, or under it where it does not fit, a
  tick for the picture's sudokui.app line, the board picture's footer
  tick (`readChoice().footer`, `keepFooter`). From then until the dialog
  closes, each puzzle pasted shows its figure at once in the stack. The
  stack stands beside Load where the figure's words and the link's fit
  there, centred on Load even when the tick takes a third line (it reaches
  up into the 12 px between the box and Load's row, at most 8 px and
  clear of the box, and the rest down), else on a line of its own under
  Load; Load's row is aligned to its top, and Load's refusal shows under
  the row, so Load never moves; only where the screen is too short to
  show the refusal there (a phone held sideways, a zoomed one) does the
  dialog scroll, just enough to bring it into view with Load's row. A
  press on the stack in the moment after
  Reveal, by the time the browser took it (Event.timeStamp, src/ui/send.ts
  `secondHalf`), is the second half of a double press on Reveal and does
  nothing, a click on the tick's words included, which the stack cancels
  before the browser hands it on to the tick. A
  figure shown counts as a rating checked: one `rated` line with the level
  shown, the run mode and the version, once per puzzle while the page is
  open (`countRatingCheck`, in memory only), live or not at all
  (src/state/telemetry.ts, `rated`); a figure worked out and never
  revealed counts nothing; it is no start and no game. The picture
  (src/ui/gaugeImage.ts: the top bar's dial with its needle standing at
  the puzzle's place, the figure's words under it, and a small
  sudokui.app unless the tick is off; transparent, outlined to read on
  any ground, made on the device by src/ui/boardPng.ts as soon as the
  figure shows, and again at once when the tick turns, so a tap hands it
  on at once) is saved as a file or, on a phone, goes through the share
  menu, as the board's picture goes, and is counted as a share of kind
  `gauge`. Counting a sparse grid's solutions can take seconds, so the
  whole check runs in the worker, a moment after the box is still, and
  the stack says "Rating…" only when the answer is slow to come. The
  rating belongs to the puzzle the text opens (`importTarget`), not to the
  text: an edit that leaves the same puzzle keeps it, and an answer for
  any other is dropped. A position shared on a day's address is rated as
  Load opens it, by its givens, unless the day has not come (`linkLock`) or
  nothing was put on the board yet (that is the day's own address);
  a position whose givens Load refuses, by the puzzle in its address.
  What Load refuses (its reason shows under Load's row), a daily's or a
  door's own address, and a game whose difficulty is hidden show nothing,
  and no Reveal rating.
- **The rating page rates on the page** (9 December 2026). The footer's
  "HoDoKu rating" page, `/sudoku-difficulty-rating/` (and `/nb/`, `/es/`),
  is static HTML (src/content/learnPages.ts, `ratingForm`), and its Rate
  this puzzle used to open the app with `#p=`. Now the page rates the
  puzzle itself. It carries no engine: on the first press its small
  inline script imports the build's second entry,
  src/ratePage/ratePage.ts (vite.config.ts, `rolldownOptions.input`;
  scripts/build-learn.ts finds its hashed name), which starts the app's
  own worker (src/engine/worker.ts, the same file the app precaches) and
  asks it `explain`: why Load would refuse the puzzle
  (src/engine/validity.ts; a grid already solved, which Load refuses, it
  still rates, as there is nothing to play here), or its rating HoDoKu's way, uniqueness on,
  and its crux (generator.ts, `cruxIndex`: the single most expensive
  step, the one the Steps panel marks). The text is read as Import reads it (src/content/importRead.ts,
  shared with importRating.ts) and refused in Import's words
  (src/content/importWords.ts, shared with Dialogs.tsx and the store), the
  words coming from the app's own tables, carried in the page by their
  place in `PAGE_KEYS` (src/ratePage/words.ts); a daily's or a door's
  address, whose lock depends on the games the app holds, is sent to the
  app. The result has three parts since 25 December 2026 (the owner: ours at
  the top, then SE, then HoDoKu's, each with a picture to save).
  sudokUI's own rating comes from src/state/ownRatingWorker.ts and the SE
  rating from src/state/seRatingWorker.ts, the app's own workers, each
  started for the puzzle and ended when another comes or the box is
  edited; both are drawn as a rule with a pointer (src/ui/scaleImage.ts),
  since neither has levels. HoDoKu's comes first in time, as its engine
  also says whether the puzzle is one at all, and shows the dial as the
  gauge's picture draws it (src/ui/gaugeImage.ts, `dialSvg`), the figure
  and Reveal the crux (nothing of it on the page before it is pressed).
  Each part has its picture's link; one sudokui.app tick rules the three
  (src/ui/imageChoice.ts, the same setting). Then the three as text, and
  Play this puzzle. A rating that failed says so in its own place, with
  another try. The rating sends one `rated` line whose source
  is `page`, once per puzzle while the page is open, live only, never from
  a device the app leaves out (read from the app's settings in the same
  browser, src/state/settings.ts); the Worker takes `page` on that line
  alone (worker/telemetry.ts, `RATED_SOURCES`). The modules the page
  uses are kept free of React and the store so its chunk stays small
  (src/ui/dial.ts, imageChoice.ts, src/state/positionCode.ts, beacon.ts,
  src/content/svgSize.ts); the page's script is left out of the app's
  precache. A load of the script that fails (offline) is asked for again
  on the next press by an address of its own (`?r=1`, `?r=2`…), since a
  browser may keep a failed module's address failed while the page is
  open (Chromium 141 did); the pieces it shares with the app keep their
  own addresses, so where the site answered for the script itself and
  the load failed all the same, twice, while online (the browser's own
  record of the fetch, Resource Timing, says whether it answered), the
  page says to reload it. A load that failed for want of a connection,
  even on a network the device takes for online, always says to check
  the connection and try again.
- **The daily and the doors stay as published.** They are the same
  puzzle for everyone. The files and shared results use HoDoKu. The board
  shows the chosen score.
- **New by level and by rating.** The uniqueness setting leaves the level
  and both scores unchanged. Under the owner's decision of 19 December
  2026, players who turn off uniqueness use the same level pools
  (`level:<pick>`) as everyone else. Their hints find another way
  where a uniqueness technique would have served. From 18 to 19 December
  such a player was given only puzzles whose level held without the
  uniqueness techniques too, from pools of their own (`plain:<pick>`),
  and their requests carried `noUniqueness`; that is gone, and the
  worker rates each candidate once. Practice is the same for everyone.

### A game is never lost

The rule (November 2026): a game under way is never lost silently. The
one slot (below) may have to let one go, and then the toast says which. *Under way* is `underWay`
in the game store: not won, and played on by the player since it opened
(a digit, a mark, a strike or a colour the board did not open with, or
auto candidates switched); or a puzzle being typed in that has a digit on
it or was opened over a game under way (an empty entry board over nothing
begun holds nothing to lose). A board that opens with more than its
givens, a shared position, a practice puzzle the app fast-forwarded, a
pasted pencil-mark grid, keeps how it opened (`GameInfo.opening`, packed
as a position link packs a board): what it opened with is someone else's
work, so a friend's position nobody touched is not under way, and holds
none of the player's work. Nor is a board on which only the chain trainer
was opened: the auto candidates it switched on go off as it closes
(`doneBoard`), so such a board neither takes the slot nor pushes a game
out of it.

- **Every way in sets it aside.** Until December 2026 only what came from
  outside did, and New, a level, a practice puzzle and Learn's examples
  replaced the board without a word: an hour's game went with one tap on
  Hard. A link of the app's own (a share or
  challenge link, a position link `#s=`, another day's daily), opened at
  start-up, in a new tab of the same browser (which takes the play and
  reads the saves first: "One page plays at a time", above) or in the same
  tab (a hash change), a Learn page's Practice link (`#practice=`, at start-up, where
  the game under way cannot be seen), anything Import opens, and every
  game chosen inside the app (a level, Surprise me, a sudokUI puzzle, a
  rating aimed for, a practice, an example from Learn, the daily, a door)
  go through `openOver`: the game under way is put into **one saved slot**,
  `setAside` (a `GameBackup` like a custom entry's, with its solved flag,
  practice target, the running game's tally and, for a puzzle being typed
  in, the game Cancel brings back), then the other game opens. The address
  is read one way everywhere, `readAppLink` (src/content/share.ts), and
  opened one way, `openAppLink` (src/ui/links.ts); the same-tab path no
  longer refuses. Import reads only the app's own addresses that way
  (sudokui.app, or the host the app is served from); another site's
  `/p/`, `/daily/` or `#s=` is not taken for one. `startGame` itself stays
  raw: it puts a game on the board and keeps nothing, which is Restart's
  need and the first visit's; a way in that calls it calls it inside
  `openOver`.
- **What opens by itself gives way.** On a first visit the app opens a game
  nobody asked for: today's door in December, else an easy puzzle. Anything
  the player asks for comes before it, from the moment it is asked and not
  only once it has opened: a level in New, Import, a link, the daily, a
  door, a Learn example (`whileChosen`, src/state/gameStore.ts). The
  automatic game waits until that has opened or come to nothing
  (`chosenSettled`), looks at the board once more, and only then opens. A
  request holds it back only while it is still wanted: with the dialog
  closed, Back pressed or a newer request made, a file that never comes
  holds nothing back. An easy puzzle made too late is filed for the next
  time. The door waits at most three seconds for its list (`DOOR_WAIT`,
  src/ui/links.ts); then the easy puzzle comes, and a list that arrives
  after that opens nothing by itself.
- **A first visit never ends with an empty board** (`firstGame`,
  src/ui/App.tsx). It comes after whatever the address asked for has come to
  nothing: a refused or dropped link, a practice cancelled or not to be
  made. Where no easy puzzle can be made either, a ready one opens. A page
  that lost the play to another before its first game opens one when it has
  the play back. What was said about the request that failed stays over the
  automatic game (`openUnderNotice`), "Loading…" stands from the first
  second for as long as the board is empty and nothing else is open, and the
  easy puzzle is made without a dialog, so nothing covers a guide or the
  text in Import. Tests: tests/e2e/landing.spec.ts.
- **One practice takes another's place.** Next puzzle, and any practice
  chosen while a practice puzzle is on the board (Practice, a Learn
  example), replaces it as it always did and leaves the slot alone
  (`practising`, src/ui/Dialogs.tsx): practices come one after another,
  and a kept game is not pushed out by one. A practice over any other
  game, and any other game over a practice under way, goes by the rule.
- **The note brings it back.** While the slot holds a game, a quiet line
  beside the board in the past-daily note's place says "Your game in
  progress is kept" with **Back to it**, which swaps: the kept game
  returns, and the game on the board takes the slot if it is under way,
  so neither is lost, and the note then offers that one, so either game
  is one tap away. The toast says which game is back, named as the notes
  name it ("Back to today's daily, where you left it"; with its HoDoKu
  rating when the game now in the slot has the same name, so two Hard
  games are told apart); pressed from the keyboard, the focus goes on
  from the board. While this note shows, the past-daily note does not
  (two notes would push the digit keys off a small phone's screen; New
  still has the daily). Put away (✕), the note goes but the game stays
  kept (from the keyboard, the focus stays on the board), and **New**
  offers it at the top of its list ("Back to your game in progress") for
  as long as the slot holds it.
- **Asking for it again brings it back.** A link to the puzzle on the board
  resumes it, as a reload does; a link to the puzzle in the slot, or Import
  of it, swaps it back where it was left (a challenger's time then goes on
  its moves); so does its number among the sudokUI puzzles (`startFound`,
  src/ui/Dialogs.tsx), whose random draw passes over the boards the player
  already has. So does a link to the game behind a puzzle being typed in,
  on the board or in the slot: that game comes back as Cancel would bring
  it, and the typed puzzle, once it has a digit, goes into the slot.
  Practice is another game: Import of its puzzle plays the puzzle. But
  the address bar names a practice by its puzzle (`/p/`), so that address
  at start-up or in the tab (a reload, Back, Forward) brings back a kept
  practice of the puzzle when no plain game of it is kept, with "Back to
  your X-Wing practice, where you left it". Back and Forward (`popstate`)
  bring back only a game the page holds (on the board, in the slot, or
  behind a puzzle being typed in: `holds`, src/ui/links.ts), as a link to
  it does, so the board is again the game the address bar names (a
  question or dialog asked of the game swapped away, Restart?, Use Hint?,
  Keep your candidates? or Steps, goes with it, as it does when a link
  opened in the tab brings another game, so its answer never acts on the
  other); an
  address that names no kept game (one let go, a friend's puzzle nobody
  played on and replaced) opens nothing over the board, and the address
  goes back to the board's game. Nor do they ever let a game go: the
  game behind a puzzle being typed in on the board stays behind it (it
  is the board's under the entry, and Cancel brings it), and a swap the
  one slot could not keep whole is not made (`backTo`, `resumeSetAside`'s
  `'both'`): the board stays, and the address goes back to it. Either
  press also ends what the address left was still waiting for, a link's
  puzzle being rated or the day's list, so a link left before it opened
  never opens (`leaveAddress`); Back or Forward to it later asks again,
  but not while a game is on the board and another kept, both under way,
  as one would go for it (`wasHere`, `noRoom`): then it brings back the kept
  game if it names that one, and else opens nothing. That is asked twice,
  at the press and again when the puzzle is rated or the day's list has
  come, the last thing before a game opens (`openLink`'s `wanted`): the
  board's game may have had its first move meanwhile, a digit or a pencil
  mark, and is then one to keep as well. The address goes back to the
  board's game. The entry keeps in mind that Back or Forward led there
  (`markEntry`), so the page loaded again while the link waits, or a view
  taking the play after another window has played on, asks the same way
  and never as a new link. (Two changes of the address in one go bring both their
  `popstate` events before either `hashchange`, so App keeps a list of the
  addresses it has followed, never only the last.) What the player
  chose in the app meanwhile (New's Daily, Import, Check & play) is not
  the address's, and goes on. With no game on the board at all, the
  address the press leads to opens. The same
  rule holds at start-up for a page of the app reached by Back or Forward
  from another document of the tab (`back_forward`, or a page come back
  from the back-forward cache and reloaded into the saves: `traversed`),
  so an address no game here answers to never opens a fresh copy over
  the game under way (with no game saved at all, it opens). It holds for
  every entry but one the app has not yet started on: a page that loads
  on an entry with no mark of the app's marks it as one not yet started
  on (`sudokuiLink`, src/ui/links.ts), and App's start-up replaces that
  with its own mark (`sudokuiStarted`, kept by every address the app
  writes); an entry an earlier build of the app wrote has neither, and
  follows the rule. They say only that, stay in the tab's history and are
  never sent, and the privacy page says so. A tab the browser restores (its last session, or
  Reopen closed tab) loads as Back and Forward do: where the app had
  started, it follows this rule; where it never started (a link opened in
  a background tab and never looked at, which kept its link and its mark)
  it opens its link as a link does once it is seen, the game under way
  set aside and any game the one slot lets go told. A link opened in the same tab by its hash (`#s=`,
  `#p=`, `#daily`) leaves the address once it has opened, which goes to
  the board's game, so a reload, or Back then Forward, never opens it
  again over the game played on since.
- **One slot, and the player says which stays.** When the slot already
  holds a game and another under way is replaced, one of the two goes.
  *Real work* (`realWork`, a pure function) is at least a minute of
  playing time or at least five digits of the player's own (`REAL_WORK`):
  not the givens, not what the board opened with, no mark and no candidate
  fill; for a puzzle being typed in its typed digits count, and the game
  behind it, whose playing time is the only one that does. If both games
  hold real work and the new one was chosen inside the app, the app asks
  **before anything opens** (`whichToKeep`, `KeepGameDialog`): "Which game
  do you want to keep?", a button for each game, named as the notes name
  it (a hidden level or rating is told nowhere) with where it is and how
  long it was played, and Cancel, which leaves both, and the dialog the
  new game was chosen in, exactly as they were. No puzzle has left its
  pool, no S has been drawn, nothing has been generated.
  While the question stands the clock stands still (`elapsedMs`), no key
  of the game acts, and a puzzle still being made that arrives meanwhile
  is dropped; when the board or the slot changes under it (a link followed
  in the tab, the saves read again as the play comes back) the question
  goes unanswered, and opens nothing. It is held in memory only (`keepAsk`,
  never saved): a reload while it stands finds both games where they were.
  A page that does not hold the play neither asks nor acts on an answer.
- **Where nobody is asked,** `staying` says which one stays: the one that
  holds real work when the other does not; of two alike, the one played
  longer (in whole seconds, as the clock shows it), then the one with more
  cells written in (`workOf`), then the one on the board, the newer. That
  is so in the app when at most one of them holds real work, and always
  for a link from outside, Import and a Learn page's Practice link, which
  open what was asked for without a question. Until December 2026 the most
  cells won, marks counted, so one tap on Fill once beat an hour's play. A
  kept game whose note was put away has it shown again when it stays over
  another.
- **Never silently.** The other game goes, and
  at that moment the toast says which, naming both games as the notes do
  (`gameName`: today's daily, the daily for a date, your game on a shared
  puzzle, your X-Wing practice, your Hard game, the puzzle you were typing
  in, and, for two of one name, each with its HoDoKu rating): "Only one
  game in progress is kept at a time: your game on a shared puzzle is
  gone, today's daily is kept" (the owner's lead, 11 November 2026: one
  slot, but never silent); several gone at once, in one sentence, listed
  the language's way. Two games of one name, the game on the board among
  them, are told apart by their rating (`nameAmong`; a rating that tells
  nothing apart, two copies of one daily, is left out). It takes two
  games under way, one in the slot and one on the board, and a third
  opened over them, by any way in. The line
  rides with the notice the opening brings (`letGo`, in memory), each
  ended as a sentence of its own, so a screen reader reads two. A game
  that opens, and a puzzle to type in (New, then Custom), clears the
  notice and the line standing over the game before; what opens it says
  its own after, so no toast stays over a different board. The toast is one live region, always in the page
  (`role="status"`), so a screen reader hears each notice as it comes:
  every notice and line the store sets has a number of its own
  (`noticeId`), which draws the toast's words anew and starts its fade
  again, so the same words said again (Back to it pressed twice) are
  heard again. A notice that came with a step of the undo history (Fill,
  auto candidates off, Back to correct, a jump in Steps) goes when Undo
  takes that step back, as it is no longer true; any other stays, a
  practice's find too. "Paused. Press P to resume." goes as the game
  resumes. It is empty while the page is hidden and fades only once
  it can be seen, so a notice that came while hidden is told when the
  page is shown. A first visit's "ready to play offline" (the service
  worker installed, `appStatus.offlineReady`) is said by the toast too,
  once, for a toast's time (`offlineUp` in App): play comes first, so it
  waits while a notice of the game is up (in December the door's, which
  a first visit opens with), a dialog is open, a new build asks for a
  reload or the page is hidden, and a notice or dialog that comes while
  it is up takes its place, the line coming back after for its full
  time. Until 1.2.1 it stood in the update bar, which takes touches: on
  a 320 x 568 phone it lay over the lower part of the digits 3 to 7 (in
  Spanish and French their centres) and over Redo, Erase and Swap, and a
  tap there was lost (an outside review found it;
  tests/e2e/offlineLine.spec.ts). While the update bar is up the toast
  stands above it, so neither covers the other; the bar is as wide as its
  words need, up to its cap, as the toast is. A toast that would cover a number key the
  player can see (on a short phone the keys stand at the foot of the
  screen, where the toast does) moves above the keys, or below them where
  only there is room, and keeps clear as the page scrolls
  ([toastPlace.ts](../src/ui/toastPlace.ts)); a screen too small for it on
  either side (160 px wide) leaves it at the foot. While Multi is on, its
  switch in the mode row, which shows the count and the ✕, is kept clear
  as a key is, and Multi's own notice goes at the first cell selected
  ([controls.md](controls.md)). With "Show conflicts" off, the digit that
  fills the last empty cell of a grid that is not the solution is
  answered by one: a digit repeats somewhere, and Check finds it. With it
  on the digits stand in red already.
- **The daily.** New, then Daily puzzle (and the past-daily note's link,
  and the daily's own address) go on with that day's daily when it is on
  the board, solved or not, in the slot, or behind a puzzle being typed
  in, on the board or in the slot; never a second copy of it (a second
  tab reads the saves once it takes the play, so it finds the daily
  where the first tab left it). A daily in none of those places starts
  fresh: one never started, and one that has
  gone, solved and then replaced by another game (a solved game is not
  kept), or let go by the one slot. Restart
  starts the one on the board again (`startDaily`, src/ui/links.ts). The
  buttons for it in the app, and the calendar's doors, ask which game to
  keep as every way in does (`playDaily`, `playDoor`); its address does
  not.
  However it starts, a daily helped before it was solved here has that
  help from its first move, and so does a door of the advent calendar
  (`keepHelp`, src/state/gameStore.ts;
  [online-goals.md](online-goals.md), "A daily keeps its help").
  Without the published list (`loadDailies` gives null: offline before
  the app could keep the file, a network error) a day the list should
  cover is not made up from the date: the board stays as it was and the
  player is told; a day before the list began is still derived from its
  date.
- **A day that has not come.** A daily after the player's local today,
  or a door of the advent calendar whose day is, opens nothing (the
  owner's decisions of 12 November 2026: before them, changing the address
  to `/daily/<tomorrow>` played tomorrow's daily and could send its time).
  One rule says so for both, `dayToCome` (src/content/dailies.ts; a
  daily's `dailyLocked`, a door's `doorState` in src/content/season.ts),
  and every way in asks it first: `startDaily` (the Daily button in New,
  the past-daily note's link), `startDoor` (the calendar), `openAppLink`
  (an address at start-up or on a reload, a `#daily` or share link in the
  tab, Import), before anything else, a position shared on that day's
  address (`/daily/<date>#s=…`) included, so no game goes aside for it,
  and `backTo` (Back and Forward). The board stays as it is, and the toast
  says when it opens, in one style (`lockedLine`): "Tomorrow's daily opens
  at midnight", "That daily opens on 20 November", "Door 2 of the advent
  calendar opens at midnight", "Door 5 of the advent calendar opens on
  5 December" (Import says it in its own dialog). A copy of that day the
  page already holds (an earlier build opened it, or the device's clock
  went back) is never lost and stays where it is: on the board its
  address changes nothing, quietly; in the slot its link, Back and
  Forward leave it there and say when it opens, and Back to it brings it
  as always. A new player's first game, which starts in the place of a
  refused link, keeps the line that says why. `#daily` is always the
  player's today, and today's and earlier dailies open as before. The
  server keeps its day of grace: it takes a result for a day up to
  `EARLY_DAYS` (one) ahead of UTC, a door's as a daily's, since it knows
  only UTC, and a player in UTC+14 reaches their own today a day before
  UTC does; the lock is the player's local date, which the app knows and
  the server does not. So the app itself never sends the time of a day
  still to come (`countedWhen` holds it as `soon`, src/state/gameStore.ts),
  nor a time the server would refuse as too late: the server keeps a day
  of grace behind as well (`BEHIND_DAYS`), and the app stops offering
  Send by the player's own date.
- **A door of the advent calendar** ([advent-calendar.md](advent-calendar.md))
  goes the daily's way, through `startDoor` (src/ui/links.ts): a door
  whose day has come opens over a game under way set aside (`openOver`),
  and the door on the board, in the slot or behind a puzzle being typed in
  comes back where it was left, never a second copy. From 1 January the
  calendar is closed until November (src/content/season.ts, `doorState`
  `closed`): a door game the player holds is still theirs and comes back
  where it was left, by its address too, and can be finished; any other
  door opens nothing, and the toast says the calendar is closed. Its info
  carries `adventYear` and `adventDoor` as a daily's carries `dailyKey`
  and `dailyNo`; its address is `/advent/<year>/<door>`; its time is kept
  and sent as the daily's, under its own number (`countedOf`,
  src/state/gameStore.ts), and only when the player taps Send, on its day
  and up to a week late (`doorCounts`), never from 1 January.
- **Custom entry.** Type it in, chosen again while digits are being typed,
  goes on with them. A photo read over them takes their place, and Undo
  brings them back. The backup stays the game the first entry was opened
  over, so Cancel always brings that back. The backup keeps
  that game's solve (a solved game put back in play by Undo or a Steps
  jump) and its practice target, so wherever it comes back from (Cancel,
  a link asking for it, the slot, the error screen) it is still the same
  solve, recorded once. Check & play puts that game, if under way, into
  the slot, by the one-slot rule, question and toast (Cancel there leaves
  the typed digits as they stood), then starts the typed puzzle. An entry
  board with no digit on it holds nothing itself, so when another game
  opens over it, the game it was opened over goes into the slot alone. The game's
  own puzzle typed in again brings it back where it was left instead,
  and the puzzle of the game in the slot swaps it back as Back to it
  does, the game behind the entry taking the slot, so none goes; the
  toast names the game back. Restart there asks
  "Clear the board?" (Clear, Keep typing), then clears the typed digits;
  Share says the puzzle has no link until Check & play.
- **The error screen.** Its Clear the board and reload
  (src/ui/ErrorBoundary.tsx, `boardCleared`) clears the game on the
  board, since what broke is most likely there; a page that does not
  hold the play takes it first, as Play here does, and reads what another
  page wrote meanwhile in place of reloading into it (`clearing`), so the
  board it clears is the one in the save. The slot's game stays: it
  is never drawn until it comes back, so it cannot be what broke, and the
  note (or New) still offers it back. With a puzzle being typed in, the
  game it was opened over is not drawn either: with the slot empty it
  takes the slot, with its solve, its practice target and its tally (the
  record's, which is still that game's while a puzzle is typed in), and
  the note offers it back (unless it was won, as a solved game is not
  kept); with a game in the slot already, that one stays and the game
  behind the typed puzzle goes with the board.
- **Undo is not saved.** The undo history stays in memory: a reload (and
  Cancel of a custom entry) keeps the board but not the steps back. Each
  step is a full copy of the 81 cells, about 6 KB as saved, so even a short
  history would multiply the save written at every move; a compact form
  needs an encoding of every cell field and is left for later.
- **Two tabs or windows** play one at a time ("One page plays at a
  time", above): the one that does not play is a view behind its cover,
  and nothing it holds in memory reaches the saves. A link opened in a
  new tab takes the play and keeps the first tab's game in the slot; back
  in the first tab, the play comes back with the saves, its own game one
  tap away. Without Web Locks, two pages write over each other's saves.

## UI (`src/ui/`) — React components

- [App.tsx](../src/ui/App.tsx): layout shell, global keyboard handling,
  dialog routing, toast display, first-visit bootstrap. The Learn dialog
  is loaded on demand (`React.lazy`), so the guide's prose and diagrams
  are their own chunk, precached for offline but never parsed to start a
  game. A tap on the page's empty space clears the selection
  ([emptySpace.ts](../src/ui/emptySpace.ts) says what is empty;
  [controls.md](controls.md)).
- [links.ts](../src/ui/links.ts): what opens from outside, a link of the
  app's own (at start-up, in the same tab, pasted into Import) or the
  day's daily, with a game under way set aside first ("A game is never
  lost", above).
- [shortcutKeys.ts](../src/ui/shortcutKeys.ts): which shortcut a key is
  (a letter by the character printed on it, so Ctrl+Z undoes on QWERTZ
  and AZERTY; anything else, and a letter of another script, by its
  place; punctuation on a letter's place is no shortcut on a Latin
  layout, but goes by its place once the last letter typed was of
  another script, so W still wipes on Hebrew. Until a letter is typed a
  layout counts as Latin, so a Hebrew W pressed first does nothing
  rather than a Dvorak comma wiping), and whether Space is a
  focused button's (the player reached it with Tab) or the board's mode
  cycle (a button the mouse pressed, even after Escape gives focus back
  to it), and whether Shift is held on the number pad, where Windows
  says it is not.
- [You.tsx](../src/ui/You.tsx): the player's own progress, a dialog that
  opens over any of the others, with a first page and one for each part
  ([you.md](you.md)). [YourRating.tsx](../src/ui/YourRating.tsx) draws the
  rating's parts and the line about it in Theory,
  [Records.tsx](../src/ui/Records.tsx) the record by level,
  [titles.tsx](../src/ui/titles.tsx) the nine titles, and
  [youChip.ts](../src/ui/youChip.ts) says what the title in the top bar
  reads. `useRatingFit` in [RatingGauge.tsx](../src/ui/RatingGauge.tsx)
  decides whether there is room for it.
- [ErrorBoundary.tsx](../src/ui/ErrorBoundary.tsx): the recovery panel.
- [Grid.tsx](../src/ui/Grid.tsx): the SVG board. Layered per cell:
  background → user colours → peer/same-digit tints → hint tint → selection →
  error tint, then content (value, corner marks at digit-bound 3×3 positions,
  centre marks, or the auto-candidate 3×3 view; a cell with both kinds of
  marks by the rule in [pencil-marks.md](pencil-marks.md)), then hint candidate circles,
  chain polyline, and grid lines. Pointer events implement drag
  multi-select; double-click selects all cells of a digit.
- [Controls.tsx](../src/ui/Controls.tsx): mode switcher, number pad (turns
  into the colour palette in colour mode), undo/redo/erase, hint/check/auto/
  fill/convert, and Multi, a switch beside the modes on touch screens
  that counts the selected cells and clears them
  ([controls.md](controls.md)). In Digit mode, with cells selected, a
  number key held 450 ms enters a corner mark. A press in Digit mode that would leave one digit in
  two selected cells sharing a row, column or box (a cell that holds it
  already counted, givens left out) places nothing: no digit, no mistake, no
  move credited, no Undo step, no mark touched (`input` in gameStore.ts).
  It is most likely a hold let go a moment too soon, so the toast says why,
  and how a corner mark is made from where the press came (`NumberPress`):
  on screen, hold the number; from the keyboard, where a held key makes
  none, Shift or Corner (X). A click on a key on screen is the keyboard's
  when Enter or Space on it brought it, a pointer's when a press did
  (keyTap.ts, `source`); a screen reader's, which comes with neither, goes
  by the device: the screen's words on a touch screen first, the
  keyboard's on a computer. With Auto candidates on, the hold, Shift and
  Corner mode strike the digit out of the cells' candidates instead, and
  the toast asks if that was meant. The press never turns into a corner
  mark itself, so Digit mode never comes to feel like Corner mode (the
  owner's choice of 11 December 2026). Cells that all hold the digit lose
  it as ever, whatever they share, and cells that share nothing (Multi)
  all take it.
- [HintPanel.tsx](../src/ui/HintPanel.tsx): progressive hint disclosure —
  technique name → full explanation (board highlights come from the `Step`) →
  apply. Under the explanation, when the step needs a cell to hold only
  the digits it names there, and the board shows the cell without a
  candidate the placed digits still allow, and that candidate was already
  gone when the game opened (`GameInfo.opening`: a position link, a Learn
  example opened on the board, a practice puzzle opened part-way, so
  someone else removed it), one line says so: "This step relies on candidates
  already removed from your board: 8 from r7c7." (three candidates named,
  the rest counted; `src/content/earlier.ts`, `reliedOn`). Such a cell is
  one whose every shown candidate the step names: a naked single's cell,
  a subset's or a wing's cells, a unique rectangle's corners, a chain's
  cell with a strong link inside it, an almost locked set's cells. A
  digit the step names anywhere is left out (a naked triple's cell may
  lack a digit its partners hold, and the step stands with it back), and
  so is every cell of a step that uses a cell for one digit only (a
  single, a fish, Pointing, a kite) or for where its digits go (a hidden
  subset, Fireworks): what those need gone lies in other cells of their
  houses, and the line does not name it. A player checking such a cell
  against its row, column and box alone would otherwise think the step
  wrong. In a game the player built up themselves (no opening) the line
  never shows: on a hard puzzle nearly every step relies on earlier
  removals, and a player who made them knows why (the owner's call of 1
  December 2026). For Check's proof the line reads the candidates the
  proof was found among (`hintWith.cands`: the digits alone, less what the
  steps played to it removed), so an older strike of the player's is not
  taken for one it needs. It is worked out in the panel from the game in
  memory; nothing is sent or stored.
- [Dialogs.tsx](../src/ui/Dialogs.tsx): new game, practice (full technique
  catalogue with ✗ for unimplemented), import/export, generation progress,
  victory; plus the `useNewGame` hook that ties pools + worker + store
  together.
- [SettingsInfo.tsx](../src/ui/SettingsInfo.tsx): settings and help dialogs.
  The help opens on a legend of the screen's controls, drawn as they look
  ([buttonHelp.tsx](../src/ui/buttonHelp.tsx)), and holds the rest in
  eight parts that open on a tap, a chip to each under the title
  ([help.md](help.md)).
- [tips.ts](../src/ui/tips.ts): the pause card's "Did you know?" tips, a
  bank of 55 at the owner's asking of 23 November 2026: what makes the
  app special, the tools (Hint, Scan, Steps, Share and the rest),
  installing, the shortcuts and the touch gestures. A tip shows only
  where it fits: a shortcut where there is a keyboard, a gesture where
  there is a touch screen, installing where the app is not installed, the
  advent calendar in its season. The first pause after the app opens
  shows one about what makes the app special; then every fitting tip
  comes round once, in a fresh order, before any comes again. The order
  lives in memory: nothing is stored or sent for it. Every tip is at most
  100 characters in en, nb and es, which fits the card inside the board
  on a 320 x 568 phone. A phone on its side with a short board still
  leaves the tip out, as before.
- [celebrate.ts](../src/ui/celebrate.ts) and
  [Fireworks.tsx](../src/ui/Fireworks.tsx): the win screen's show, at the
  owner's asking of 17 November 2026 ("make the celebration more crazy",
  with a setting to switch it off). One canvas over the victory dialog,
  drawn by hand with no library: confetti shot from both lower corners in
  three volleys, confetti raining from the top, and nine rockets that rise
  and burst, in the look's colours (snow, gold, berries and spruce at
  Christmas). The dialog springs in and its heading rocks; a phone that
  can buzz gives three short buzzes. It ends by itself after about six
  seconds and clears the canvas. The canvas takes no click, so every
  button under it works while the pieces fly. Settings' "Celebrate a
  solved puzzle" (`celebrate` in settings.ts, on by default) takes all of
  it away, the older falling squares included, and so does
  `prefers-reduced-motion`. Nothing is fetched, stored or sent for it.
  Left as it is: the show plays each time the win screen opens, so also
  when a solved game is opened again; and for its first seconds pieces
  cross the dialog's words.

### The web manifest

[src/content/manifest.ts](../src/content/manifest.ts) is what a browser reads to install sudokUI. vite.config.ts hands it to vite-plugin-pwa, which writes `dist/manifest.webmanifest`. Since 25 November 2026 it carries:

- **`id`, `start_url` and `scope`, all `/`.** The app is the whole site, and an installed copy keeps its identity if the start address ever changes. The app from Google Play ([android/](../android/README.md)) opens the same site at `/?from=play`, inside that scope; the browser's install keeps starting at `/`.
- **Three icons:** `icon-192.png` and `icon-512.png`, the rounded square with see-through corners, and `icon-maskable-512.png`, full bleed, with the mark shrunk into the middle 80% circle that every launcher's mask keeps (Android's launchers; Bubblewrap makes the Play app's launcher icon from it). scripts/make-icons.mjs draws all three, and the Play listing's full-square icon, `promo/play/icon-512.png`.
- **Two shortcuts,** offered by a long press on the installed icon (or a right click in a desktop dock):
  - "Today's daily", `/#daily`, which the app opens as today's daily, whatever the day (src/content/share.ts, `readAppLink`);
  - "Learn", `/#learn=techniques`, the technique guide.

  Both open inside the app, offline too. A game under way goes aside, as with any link.
- **Two screenshots for the install sheet:** a narrow one, 1080 x 1920 (a 360 x 640 phone at three device pixels to the CSS pixel), and a wide one, 1280 x 800. scripts/manifest-screenshots.ts takes them from the built app: a Medium daily with its first hint drawn, in English, dark, on a day outside the Christmas season, with no service worker, so no "ready to play offline" line shows. It writes them to public/screenshots/. Run it again after a visible change to the board or the hint panel:

  ```sh
  npm run build && npx vite-node scripts/manifest-screenshots.ts && npm run build
  ```

  The second build copies the new pictures into dist/. The service worker never precaches them (`SCREENSHOTS_GLOB` in `globIgnores`), because only the install sheet shows them.

**One language.** A manifest has one `lang`, and the browser shows the shortcuts' names and the screenshots' labels as written, whatever the page's language. So they are in English, for players of nb and es too. A manifest per language would need a different `<link rel="manifest">` on /nb/ and /es/, and an installed app keeps the manifest it was installed from.

tests/manifest.test.ts holds the source: the fields, the icons (the maskable one opaque, its mark inside the safe zone), that each shortcut's address opens what it names, that the pictures are files of their sizes, and that they stay out of the precache. tests/e2e/manifest.spec.ts holds the build: the served manifest, the pictures served at their sizes and missing from sw.js, and both shortcuts opened in the browser.

## Tests (`tests/`)

- `engine.test.ts` — solver/generator basics against known puzzles.
- `practice.test.ts` — technique-targeted generation really produces puzzles
  requiring the technique.
- `practiceFound.test.ts` — practice says "found" for any instance of the
  technique when the move's credit names it, not for a move an easier
  technique explains, for a single only when the move is that single on
  the board, and only in the game the move was made in; a credit that
  names a harder technique, or none, is asked again with the board turned;
  every find is counted, each instance once, and the count is kept with
  the game (docs/technique-stats.md, "Practice: what found means").
- `bruteForce.test.ts`, `generator.test.ts`, `worker.test.ts`,
  `seeds.test.ts` — the generator's promises (docs/generator.md): counts
  agree with plain backtracking, puzzles are proper and minimal, capped
  ratings agree with full ones, the worker reports the answer once, the
  seed library is what it says it is.
- `soundness.test.ts` — the core guarantee: solve batches of random puzzles;
  every step's placements must match the brute-force solution and no
  elimination may remove a solution digit.
- `hunt-new.test.ts` — probes rarer finders at *every* position of every
  solve path (not just when the solve order picks them) and validates hits.
- `synthetic.test.ts` — deterministic positions for patterns too rare to hit
  randomly.
- `hunt-sdc.test.ts` — Sue de Coq occurrence hunt.

CI (`.github/workflows/ci.yml`) runs typecheck + all tests + build on every
push and pull request; the browser smoke test runs on the production build.
Deployment is separate (docs/deployment.md): a push to `main` deploys whether
or not CI passed, so `main` should carry a required CI status check.

## Adding a technique (the whole loop)

1. Finder in `src/engine/techniques/`, returning a `Step`.
2. Register in `humanSolver.ts`; flip `implemented: true` in `ratings.ts`.
3. `npm test` — the harnesses validate it wherever it fires; add a synthetic
   test if it's rare. It automatically appears in practice mode, hints and
   ratings.
