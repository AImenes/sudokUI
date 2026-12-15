# Candidates and pencil marks, November 2026: the hunt, the fixes and Gather

## The owner's report

On 3 November 2026 the owner reported that the pencil marks went wrong around auto candidates, on the phone and
at the desk: with auto candidates on, Swap did nothing; switching auto off into centre marks left old corner
marks in the cells, drawn round their edge; in Centre mode a digit the list had ruled out could not be taken
away; and a slow tap on a number key put a corner mark in. Commit 308d543 fixed the three causes found then (a
held key entered a corner mark in any mode; auto off left the other layer's stale marks; Swap swapped hidden
marks), and a wider hunt followed.

He also asked for one feature, agreed with him afterwards: a way to gather every mark into one layer, by holding
Swap, and one rule for where the app writes a list of candidates.

## What the hunt found

Three explorers hunted from three angles (the store, the board in a browser, the features), and an independent
checker reproduced each finding with scripts of its own: 24 confirmed, none rejected, and 10 lows. 23 of the 24
confirmed findings fall into the clusters A to K below and are fixed; the 24th, a medium (Share's Position as text
and board picture under "unknown"), was left for the owner's decision, and is built as he chose it (see Share as the
board shows it, below). Clustered:

- **A. Undo and Redo forgot how the board read the marks.** History held the cells alone, so Ctrl+Z after Auto
  on, Auto off, a jump to a step or a Check proof left auto candidates in the wrong state, and the next Auto off
  could write over the player's own marks. The marks' contract was not kept either: undoing a whole-board Fill
  or an auto-off write left the marks "complete", so Snyder notes were judged as full lists.
- **B. Hidden strikes.** A candidate struck while auto was on stayed in the cell's exclusions after auto went
  off. Hint, Scan and Fill still reasoned from it, Check never saw it, and writing the digit back by hand did not
  help: Hint and Check contradicted each other ("Run Check" / "Everything checks out").
- **C. A number key held longer than a second with a mouse entered twice.** The click guard ran from the
  pointer going down, so the click after a long press got through: Digit mode placed the digit over the corner
  mark, the other modes took the mark straight out again.
- **D. A keyboard digit held down toggled on and off** with the keyboard's auto-repeat; S, Space, H and the mode
  keys repeated too.
- **E. Erasing a placed digit did not give back the marks its placement took** from its cell and its peers, so
  Check reported cells the player never touched and Hint was blocked.
- **F. Turning auto on ignored corner-mark lists,** even ones the app had written itself (Auto off into corner
  marks, Fill in Corner mode): the player's eliminations came back, and were lost at the next Auto off.
- **G. Fill with auto on wrote into the hidden layer:** nothing changed on the board, yet the notice said
  "Filled", a step went into the history and the hidden notes were overwritten.
- **H. Fill or Auto pressed while typing a custom puzzle,** then Cancel: the game came back assisted and with its
  marks declared complete.
- **I. The chain trainer** switched auto on without the Auto button's handover (the player's centre-mark
  eliminations ignored, no undo step), left it on after Done, and stayed open across a new game, Next practice
  puzzle and Restart, with the old puzzle's goal.
- **J. Check ignored corner-mark candidate lists** while the mark question had not been asked, and said
  "Everything checks out so far".
- **K. Erase in Digit mode with auto on** first cleared the hidden manual marks (no visible change), and never
  gave back struck candidates.
- **Lows (10):** five are fixed: Ctrl/Cmd+C, X and V changed the entry mode; the Touch help still said a held
  number key enters a corner mark in any mode; with auto on, a cell with every candidate struck showed the hidden
  manual marks; Swap with only empty, unmarked cells selected said nothing; and Backspace in Digit mode with auto
  on erased the hidden marks (fixed with K). Five are left (below): Shift- and Ctrl-click with a digit armed, nine
  corner marks beside a centre mark, a centre list of five or more digits, the mark contract in a position link,
  and Hint and Scan under "notes".

## What was fixed, and how

All in src/state/gameStore.ts unless named.

- **A.** Each history step is a `Snapshot`: the cells, whether auto candidates were on, and the marks' contract.
  Undo, Redo and Check's "Back to the last correct position" put all three back. Every action that pushes history
  records it; opening the chain trainer with auto off (which switches it on) is a step of its own. The player's answer to the mark question is a fact
  about the whole puzzle, not a move, so answering rewrites "unknown" in the steps already taken: Undo past them
  does not ask again, while Undo of a Fill or an auto-off write gives back the contract from before it.
- **B.** Switching auto off clears the exclusions of every cell but the givens, a cell holding a digit too
  (round 3), after writing the list (with any of the three choices: centre marks, corner marks, nothing; Ctrl+Z
  brings them back through A). With auto off the only exclusions left are in empty cells: eliminations the app
  applied and checked against the solution (an applied hint, an applied chain), and the strikes the chain
  trainer's Done keeps from while it was open (round 2: an applied chain still applied, a candidate struck by
  hand, also in a cell without marks). None of them is ever the cell's solution digit, so none hides a true
  digit; Hint moves on past them and Fill does not write them back. A digit written into a mark by hand clears
  its exclusion, and with auto off a digit typed into a cell or taken off it (Backspace, the digit again, a Check
  proof) clears the cell's exclusions, so what the board shows is what the solver reads. A save or a position
  link from before the fix, with auto off, loses any struck solution digit when it is opened, and a saved cell
  holding a digit its exclusions (`dropHiddenSlips`). Check reads only what the board shows; Hint and Scan (contractGrid) and Fill read the marks
  and, beside them, those applied eliminations, which the board does not draw with auto off but which never hide
  a true digit; Steps reads the puzzle alone.
- **C.** src/ui/Controls.tsx: a number key pressed by a pointer is handled by its pointer events however long
  the press; the click after it is ignored (`detail` not 0 after a pointer press), while the keyboard and
  assistive technology still click it.
- **D.** src/ui/App.tsx: a repeated keydown (`KeyboardEvent.repeat`) is ignored for every key except the arrows,
  Backspace, Delete and Ctrl/Cmd+Z and Y; the repeats of Space and the digits are still kept from the page.
- **E.** Placing a digit (`placeDigit`) records on the cell, in an optional `took` field saved with the game, the
  cell's own marks and the peers whose corner or centre marks held the digit. Taking the digit off (Backspace,
  the digit again, another digit typed over it, a Check proof taking a wrong digit off, W for the peers) gives
  them back (`giveBack`), only to cells still empty and only where no digit the peer sees is the same; a peer
  whose marks have since moved to the other layer alone takes it there. Older saves have no `took` and lose
  nothing. Undo works as before.
- **F.** Turning auto on (`autoOn`, shared with the chain trainer) reads each cell's candidate list
  (`candidateList`): its centre marks, or in a cell with no centre marks its corner marks when the contract is
  exhaustive. The digits the list leaves out become the cell's exclusions, replacing older ones, so a digit
  written back by hand is a candidate again and is never reported as "dropped". Corner notes under "open" adopt
  nothing, as before. Under "unknown", a cell with corner marks and no centre marks could be either, so Auto on
  asks the mark question first (round 2, below).
- **G.** Fill with auto on changes nothing, adds no step and says why, as Swap does; its button says the same.
- **H.** Fill and Auto do nothing without a game (`!info`, which is the custom-entry board), the Assist box is not
  shown while a puzzle is typed in, and the game's backup keeps `assisted` and `markContract`, which Cancel puts
  back (a backup saved before this keeps the values it had).
- **I.** Opening the trainer with auto off goes through the Auto button's handover (adoption, notice, one step).
  Done puts auto back off, as one more step, with nothing written over the marks; what it gives back is read from
  the board as it is then (round 2, below). If the player switches auto themselves while the trainer is open, Done
  leaves it. A new game, Next practice puzzle, Restart and custom entry close the trainer.
- **J.** Check reads a cell's centre marks as its list, and its corner marks too under "exhaustive". With the
  contract unknown it asks the mark question first only when that changes what it checks (round 2, below), and
  the answer runs Check; closing the question runs nothing.
- **K.** Erase in Digit mode with auto on: the digit, then the struck candidates, then the colours. The hidden
  manual marks are never touched.
- **Lows fixed.** Ctrl/Cmd+C, X and V (and Alt with the mode keys) leave the entry mode alone, and Ctrl/Cmd+S
  swaps nothing. The Touch help says the hold works in Digit mode. With auto on, a cell whose candidates are all
  struck draws nothing (src/ui/Grid.tsx). Swap with nothing to swap says so ("No marks to swap in the selected
  cells").

## The feature as built

- **M. One rule for where a list goes** (`listLayer`): the layer of Corner or Centre mode when one is active;
  in Digit or Colour mode the setting **Candidates go in** (the old materializeLayer, which the first auto-off
  prompt sets). Settings shows it under Pencil marks, next to "Keep candidates when Auto is switched off", with its
  own words, and it no longer greys out when that switch is off. Fill candidates, switching auto off (when it
  writes) and Gather follow it, and the Fill button's title names the layer. The auto-off prompt still asks once,
  and the layer chosen there is used for that switch-off whichever mode is active; its notices are unchanged, and
  its text says what the choice sets (Keep candidates, and the layer as Candidates go in, which Digit and Colour
  mode use).
- **N. Gather** (`gatherMarks`): the marks into one layer. Scope as Swap's: the selected empty cells, else every
  empty cell, and the notices say which ("in 2 selected cells", "Nothing to gather into centre marks in the
  selected cells"). A cell with marks in only the other layer moves them across; a cell with marks in both is left
  as it is, and counted: "Gathered into centre marks in 23 cells; 2 cells have marks in both and were left as they
  are". Nothing to gather, or auto on, says so and changes nothing. One history step; pure notation (never help);
  the contract does not change.
  - On the Swap button: held for 500 ms in Corner or Centre mode it arms (a short vibration), and the button reads
    "→ Corner" or "→ Centre"; lifting on the button gathers, sliding off cancels. A tap is Swap, and in Digit or
    Colour mode a hold is a tap.
  - Shift+S gathers into the layer Fill uses: that of Corner or Centre mode, else the "Candidates go in" layer.
    The base mode decides, since Shift itself makes the mode Corner while held.
  - The Swap button's title, "What the buttons do", the Candidates and Touch help and the keyboard list say so,
    each with the scope (the selected cells, or the whole board).
- **The layout of corner marks** in the help: in a cell that also has centre marks they move round the edge.

## The review of the fixes (round 2)

A review of the fixes above found eight standing findings, three on which the skeptics split, and eight lows.
All are fixed here except one low, listed under Left as they are.

- **The chain trainer's handover** (three standing mediums and a split one). Undoing an applied chain did not
  undo it in the handover, so Done turned the undone elimination into a hidden strike with auto off (Fill then
  "corrected" the player's restored marks from it); pressing Chain again while the trainer was open dropped the
  handover, so Done left auto on; and an Undo past the trainer's opening turned auto off and left the trainer
  open, taking taps on candidates the board did not draw. Now (`startChain`, `endChain`, `trainerAfter`):
  - The handover keeps each cell's exclusions from before the trainer opened and right after (`before`,
    `opened`), not a list of what was applied. Done reads the board as it is then: each empty cell keeps the
    player's marks less each digit struck now that was not struck when the trainer opened (an applied chain still
    applied, a candidate struck by hand meanwhile), and, since round 3, with each digit struck then and restored
    meanwhile back in its list. The marks are the hidden ones on the board, which are the
    marks as the trainer found them, changed only by the player's own steps since (an applied chain takes its
    digits out and Undo puts them back; a digit placed meanwhile takes itself from its peers, which keep that). Its exclusions are those struck now, less the handover's own
    (the player's lists, which live on as the marks) and less the cell's solution digit (a slip struck by hand,
    which shows as a digit gone from the marks where there are any). So a chain applied and undone leaves nothing,
    one still applied stays out of the marks and struck (also where the cell has no marks), and no strike with
    auto off hides a true digit.
  - Chain pressed again while the trainer is open on the candidates it switched on keeps the handover, with no
    new step; Done still switches auto off.
  - An Undo, a Redo or Check's jump back that leaves auto off closes the trainer cleanly: no handover left, the
    board as the step says. One that keeps auto on keeps it open, with the step's own handover (round 3).
- **Untrue words** (three standing mediums and a low). Fill's and Gather's notices under auto, and Fill's title,
  told the player to turn auto off to keep the candidates as marks, which with Keep candidates off writes
  nothing. They now say only what is true whatever that setting: "Auto candidates are on: every empty cell already
  shows its candidates, so there is nothing to fill.", "...no marks of yours to gather while they are on." Swap's
  notice from main had the same sentence and says the same now. Gather's notices name the selection when the scope
  is the selection, and no help or title says "every mark" without the rule (the selected cells, or the whole
  board). Erase's title in Digit mode with auto on says what it now does ("Erase value, then restore struck
  candidates, then colours"), and so does the Erase line of "What the buttons do".
- **Check's mark question** (a standing medium and a split one). Check asked on any board with manual marks,
  although its answer changes what Check checks only where a corner mark counts under "exhaustive" and not under
  the other answers: an empty cell whose corner marks hold a digit its centre marks do not (`cornerMarksCount`; a
  cell with corner marks and no centre marks is the usual case). Elsewhere Check runs at once, as on main
  (a37c744), so a board of centre marks meets no new question. Check itself reads as on main: the centre marks as
  each cell's list under every contract, and the corner marks too under "exhaustive". When Check asks, the
  question names Check and each answer says what Check then does: "Check reads the corner and centre marks of a
  cell together as its list, and flags a list that has lost the true digit", or "Check passes over your corner
  marks, and reads only your centre marks as a cell's list" (no answer says a missing digit means nothing, since
  Check still flags a centre list that lost its digit).
- **Corner-mark lists at Auto on** (split). Under "unknown", corner marks adopted nothing at Auto on, so a list
  Gather moved into the corner layer, or a Fill of the selection with Candidates go in set to Corner, lost its
  eliminations at Auto on and then at the next Auto off. Now Auto on with the contract unknown and some empty cell
  with corner marks and no centre marks asks the mark question first (`contractFor: 'auto'`, "How should Auto
  candidates read your corner marks?"), and the answer switches auto on: "my remaining candidates" keeps the
  corner lists' eliminations, "partial notes" keeps only the centre marks'. Closing it leaves auto off. No
  question when no cell has corner marks alone, as on main. The help says Check and Auto ask too when the corner
  marks would change what they do.
- **Lows.** Enter held on a focused number key (or any button) toggled the digit on every repeat; its repeats are
  now kept from the page, so one press is one entry (src/ui/App.tsx). The first auto-off prompt said "Your choice
  becomes the default"; it now says what it sets. The words say Corner or Centre mode, never "tab". Spanish (and
  Norwegian) put button names in «» in the new and changed strings, as the rest of each file does. The Gather
  words are shorter where a phone wrapped them: the Shift+S row of the keyboard list (three lines at 390 px) and
  the Candidates go in text. This document says which findings were fixed and which were left.

## The review of round 2 (round 3)

A review of round 2 found four standing findings (one of them reported twice), one on which the skeptics split,
and four lows. All are fixed here.

- **Back to correct while the chain trainer is open** (a standing medium, reported twice) dropped the handover,
  so Done left auto on and the next Auto off could write over the player's marks; Auto switched off inside the
  trainer and then Ctrl+Z did the same. Each history step now carries the handover (`Snapshot.handover`), and
  Undo, Redo and the jump back put it back with the step while the trainer is open (`trainerAfter`): a step taken
  since the trainer opened has it, so Done switches auto off; a step from before it opened, when auto was on
  already, has none, so Done leaves auto as the player had it then; with the trainer closed there is none.
  Keeping the opening step's place in the history and comparing it was the other design; the step's own handover
  is simpler and covers Undo and Redo as well as the jump.
- **A strike in a cell holding a digit** (a standing medium): a candidate struck under auto in a cell that then
  got a digit survived Auto off, and came back hidden when the digit was erased: Hint said "Run Check", Check said
  "Everything checks out", and Fill wrote a list without the true digit. Now Auto off clears the exclusions of
  every cell but the givens, and so does Done in a cell holding a digit; with auto off a digit typed into a cell or
  taken off it clears the cell's exclusions; and a save opened with auto off drops a digit cell's exclusions (B).
- **The mark question's note and the help** (a standing low, a false statement) said Auto answers the question
  automatically, while Auto on asks it when a cell has corner marks alone. They now name what does: "a
  whole-board Fill, or Auto switched off with its candidates kept as your marks" (src/ui/Dialogs.tsx, the help in
  src/ui/SettingsInfo.tsx).
- **The Auto button's title with auto on** (a standing low, a false statement) said where the candidates go is
  set in Settings, while in Corner or Centre mode they go into that mode's layer. It now says what a press does,
  naming the layer as Fill's title does (`listLayer`): "Turn off. The candidates are written into your corner
  marks" (or centre marks); with Keep candidates off, "Nothing is written into your marks, since Settings is set
  not to keep the candidates"; and before the first auto-off prompt has been answered, that the player chooses
  then.
- **A reload with the trainer open** (split: medium, or low as main's behaviour) left auto on, the trainer gone,
  and the player's marks hidden under the auto view. The handover is now saved with the game, and a reload whose
  save has a handover with auto on closes the trainer as Done does (`handBack`, shared with Done), with no step,
  since history is not saved. Whether the game was begun is read from the board as saved, before that. A save
  from before has no handover and loads as it did. Saving the trainer itself (its chain, goal and drawing) was
  the other design.
- **Lows.** A candidate restored inside the trainer (Erase, or a struck digit pressed again) was taken out of the
  marks again at Done; now each digit struck when the trainer opened and not struck at Done goes back into the
  cell's list (its centre marks, or its corner marks once complete), in a cell that has one. The Norwegian Fill
  notice and title said "hver tomme rute", now "hver tom rute"; the other new Norwegian strings were read for the
  same slip and have none. The first auto-off prompt names its settings in quotes: "Your choice is saved in
  Settings as “Keep candidates when Auto is switched off” and, for a layer, as “Candidates go in”, the layer Digit
  and Colour mode use (Corner and Centre mode use their own). You can change both there anytime." B above says
  which exclusions are left with auto off, the trainer's Done included, and docs/chain-trainer.md says what Done
  gives back.

The confirmation review of round 3 found one medium, of the same kind as round 2's: Check's "Show me" while the
trainer is open dropped the handover, so Done left auto on. A proof shown with auto already on now keeps it, and a
test holds it. Nothing else stood.

## Share as the board shows it (the owner's choice)

The one confirmed finding left to the owner: the Share dialog's picture and Position as text took their candidates
from one rule (`shownCandidates`), which with auto candidates off and the contract "unknown" or "open" ignored the
player's marks and wrote the engine's candidates for every empty cell, so a player who worked by hand shared a
position behind the one on screen. Of the three ways out (ask the mark question for both, draw the marks as written,
or both by what each is for), he chose the third:

- **The picture draws the board as the player sees it** (src/content/boardImage.ts, src/content/boardSvg.ts). With
  auto candidates off, the player's own corner and centre marks, whatever the contract, laid out by the board's own
  rule, now one module (src/content/pencilLayout.ts) that Grid.tsx renderMarks, the hint geometry's `digitShown` and
  the picture all read: corner marks alone on the 3×3 grid, centre marks a line up to four digits and on the grid
  from five, corner marks round the edge beside a centre line, and a cell the hint marks on the grid with the hint's
  digits. With auto candidates on, the auto candidates, as before. The tick is "Your pencil marks" or "Candidates"
  by what it draws, and shows only when the empty cells draw something; a solved board's picture is its givens
  alone. The dialog says "A picture of the board as you see it". Sizes are the board's, scaled as the picture's
  candidates are. The Learn diagrams are never given marks and are byte for byte as before.
- **Position as text writes complete lists, and asks when only the player knows them**
  (src/content/textGrid.ts `candidateLists`, the store's `positionText`). HoDoKu and SudokuWiki read every list in
  the grid as complete, so each cell's list is the one the solver reads (contractGrid). With auto candidates off,
  manual marks and the contract "unknown", choosing it asks the mark question first, as Hint and Check do
  (`contractFor: 'text'`, "How should Position as text read your pencil marks?"), shown over the Share dialog; the
  answer's own tap copies the text, and the answer holds for the puzzle (and its history) as Hint's does. "They are
  my remaining candidates" says the text lists a marked cell's corner and centre marks together, and every candidate
  still open in a cell not marked; "They are partial notes" says it lists every candidate still open instead, and a
  line under the buttons says so once copied. Closing the question copies nothing. With no manual marks, auto
  candidates on or the answer known, there is no question. Two consequences of reading the lists as the solver
  does: a list never holds a digit the placed digits rule out (a pasted single, which the forums read as a placed
  digit, takes its digit from the lists beside it when the grid is copied back), and with auto candidates off the
  candidates still open leave out the eliminations the app applied and checked, as Hint and Fill do.
- The help's paragraph on the mark question names Position as text too.

## Tests

- tests/candidateLayers.test.ts: the store, one scenario per cluster from the reports (A, B, E, F, G, H, I, J, K,
  M for the rule of where a list goes, N for Gather, and Swap's notice); 33 of its first 43 tests fail on
  a37c744, the rest pin behaviour kept on purpose. Round 2 added 16 (the handover and Undo in I, Check's question
  in J, Auto on's question in F2, the words under auto in G, the selection in N) and changed one notice in N: 15
  of them fail on 20b799d; "a chain still applied at Done stays" and "with no cell of corner marks alone it asks
  nothing" pin behaviour kept. Tests whose corner marks alone now raise Auto's question answer it. Round 3 added
  11 (in B, a strike under a digit, wrong or true, and a digit taken off with auto off; in I, Back to correct and
  Auto off then Ctrl+Z inside the trainer, a candidate restored there, a strike under a digit at Done; and a
  reload, with the store's save kept in the test) and one check in I (no handover after a Redo with the trainer
  closed): 9 of them fail on f576c2e; "a jump back to a step from before it opened" and "a save without a
  handover" pin behaviour kept.
- tests/firstMove.test.ts: opening the trainer still counts the game as begun, across a reload too, which since
  round 3 closes the trainer as Done does (the count is read from the board as saved, before that).
- tests/e2e/smoke.spec.ts: a mouse hold of 1.5 s on a number key enters once (Digit and Centre mode), the focused
  key still answers Enter; a digit key held with two repeats enters once, and S swaps once; Ctrl/Cmd with C, X and
  V keep the mode, and a cell with every candidate struck under auto draws nothing; on a phone, Swap held in
  Centre mode shows "→ Centre" and gathers, sliding off cancels, and a tap still swaps. Round 2: Enter held on a
  focused number key enters once; with auto on and Keep candidates off, the Erase and Fill titles and Fill's notice
  say what a press does; Check on a board of centre marks checks at once, and with a corner list asks in its own
  words; Auto on with a corner list asks, and keeps its eliminations once they are complete. The four fail on a
  build of 20b799d. Round 3: a reload with the trainer open closes it, auto off and the corner marks back; Auto's
  title with auto on says the first time that it asks, and then the layer (centre in Digit mode, corner in Corner
  mode), and with Keep candidates off that nothing is written; the first auto-off prompt names its settings in
  quotes; Hint's mark question names what answers it, and Auto then asks it. The four (three new, one with a line
  added) fail on a build of f576c2e.
- Each fix was undone once and its tests seen to fail, then restored (the browser ones on a build of each); in
  round 2 the new tests were run against 20b799d (the store's in the suite, the browser's on its build), and in
  round 3 against f576c2e the same way.
- The checks of round 1: tsc; the whole unit suite (1567 passed); the path digest with its menus, unchanged; the
  build (270 pages); and the browser tests, 100 of 100 in both font setups.
- The checks of round 2: tsc; the whole unit suite (1583 passed); the path digest with its menus, unchanged; the
  build (270 pages); and the browser tests, 104 of 104 in both font setups.
- The checks of round 3: tsc; the whole unit suite (1594 passed); the path digest with its menus, unchanged; the
  build (270 pages); and the browser tests, 107 of 107 in both font setups.
- Share as the board shows it: tests/boardImage.test.ts pins the picture to the new rule (the auto candidates with
  auto on, the player's marks with it off, whatever the contract, nothing with the tick off), and holds every place,
  size and weight of each layout, with and without a hint, to the app board's own drawing, rendered beside it; the
  examples' diagrams still equal the picture of their position under auto candidates. tests/textGrid.test.ts and
  tests/shareText.test.ts: the text's lists are contractGrid's in every state, and its question flow at the store
  (asked in its own name, each answer and what it writes, closed unanswered, remembered across Undo, no question
  without manual marks, with auto on or with the answer known). tests/e2e/smoke.spec.ts: the picture draws the
  marks as laid out and the tick says what it draws, in both auto states; Position as text asks, Escape closes the
  question alone, each answer copies what it said, the line says what was left out, and Hint asks no more.
- The checks of Share as the board shows it: tsc; the whole unit suite (1605 passed); the path digest with its
  menus, unchanged; the build (270 pages, its 80 Learn diagrams byte for byte as before); and the browser tests, 110
  of 110 in both font setups. The pictures were looked at as 1140 px PNGs and in the Share dialog on a phone, in a
  light and a dark app theme.

## Left as they are

- **The board picture and Position as text under "unknown"** (a confirmed medium of the hunt): no longer left. Done
  as the owner chose (Share as the board shows it, above).
- **A wrong digit on the board when Auto goes off or Fill runs** (a low of round 2): the list written for each of
  its peers lacks the digit, and erasing the wrong digit later does not give it back (its placement recorded only
  the marks there were then), so Check flags a peer the player never touched. Main does the same; recording the
  written lists in the placed digit's `took` would fix it, and is left for a later round.
- **The chain trainer's own switch to auto candidates does not ask the mark question.** Under "unknown", corner
  marks alone adopt nothing in the trainer's view, as on main, but Done, or a reload while it is open (round 3),
  gives them back untouched, so nothing is lost.
- **A position link does not carry the mark contract** (a low), so the recipient reads the same marks as "unknown" (and
  colours come back in palette order). It needs a new payload version.
- **Hint and Scan under "notes" ignore centre lists** (a low) that Check and the ring read as candidates, so a hint can
  repeat an elimination already made in the centre marks.
- **A cell with nine corner marks and a centre mark draws eight corner marks** (a low) (eight places round the edge).
  With "Corner marks keep their place" on (10 December 2026, docs/pencil-marks.md) it draws all nine, each in
  its own spot; off, the default, as before.
- **A centre list of five or more digits looks like a corner list** (a low) (same places, a lighter weight), so Swap on
  such a cell seems to do nothing.
- **Shift-click and Ctrl-click with a digit armed** (a low of the hunt) add the cell to the selection instead of entering the digit
  in the corner or centre layer. Shift- and Ctrl-click are documented as selection keys ("Add a cell to the
  selection", "Add cells to the selection"), and the code keeps that meaning deliberately (`armed && !add` in
  Grid.tsx), while Alt, which selects nothing, gives its temporary mode. Which should win is not clear from the
  code, so it is left, for the owner.
- **Both layers under "exhaustive"** (a decision of round 1, not a finding): Check, Hint and the ring read a cell's corner and centre marks together as
  its list, while turning auto on keeps a cell's centre list when it has one (F, as decided). In a cell with
  corner notes beside a centre list, the corner digits count for Check and not for the auto view.

Nothing sent from the device changed, so the privacy page is unchanged.

## The armed digit that would not let go (4 November 2026)

**The report.** On 4 November the owner reported, with a screenshot from his iPhone, that a number key's highlight
"gets stuck activated and there is no way to deselect": 1 was armed (number-first entry) and r8c1 was selected,
with a corner mark 1 in it from a held key.

**The cause.** Confirmed in the store and on a phone in the browser. A tap on a cell with a digit armed selects the
cell as it enters the digit (Grid.tsx), so from the first tap there is a selection, and the number keys entered into
it: a tap on the armed key toggled the digit in that cell instead of putting it down, and a hold put a corner mark
in. A tap on the selected cell enters the digit again (taking it out, the second time) rather than letting go of the
cell, and a phone has no Escape. The one way out left was a tap on the bare space beside the board, which a phone
held upright hardly has.

**The rule now.** While a digit is armed, the number keys choose the armed digit: a tap on the armed key always puts
it down, whatever is selected, and enters nothing; a tap on another key arms that one instead, and enters nothing
either. Cells take the armed digit as before. The store's `numberKey` holds the rule, for the keys on screen and the
keyboard's digits alike (so on a keyboard, too, a digit typed while one is armed chooses rather than enters); `input`
is what a cell's tap calls, unchanged. With nothing armed, a key enters into the selection, or with nothing selected
arms its digit, as before. A held key enters a corner mark only in Digit mode with cells selected and nothing armed:
while a digit is armed a hold is a tap, so the armed key is always the way out, and it is always on screen. After
putting it down the cell stays selected, now as a plain selection that a tap lets go. The armed key's title says
"Tap 1 again to put it down, whatever is selected"; the others' "Arm 4 instead of 1"; the shortcuts in How to play
say the same (en, nb, es). An armed colour key, whose own colour hides the armed fill, wears a ring. A key's hover
outline is now kept to devices that hover: a touch screen keeps :hover on the key last tapped (iOS Safari until the
next tap elsewhere), and that outline read as a digit still armed.

**The taps themselves.** The keys handle a pointer's press in its own events (so a hold can be a corner mark) and
must not count the click the browser sends after it. The guard read the click's `detail` (0 for a keyboard's click),
which iOS Safari does not promise for a tap: a click there may carry 0 and would have counted the tap twice, may
come late or not at all, and a pointerleave may come before the pointerup, which would have counted it not at all.
src/ui/keyTap.ts (TapGate) now matches the click to the press it follows by time, never by `detail`, and whichever
of the lift and the click first says the press was a tap makes it one; a hold that acted is neither. Swap uses the
same gate.

**Tests.** tests/armedDigit.test.ts: the store (arm, tap a cell: the digit in and the cell selected; the armed key:
put down and nothing entered, with a filled or an empty cell selected and in every mode; another key arms instead;
no digit armed: the key enters as ever; an emptied selection puts down; a paused game takes no key) and the gate in
every order of events (Chromium's; the leave before the lift; the click before it; no click; a hold; a scroll; the
keyboard; quick taps; a second finger). tests/e2e/smoke.spec.ts, on a phone: arm, tap a cell, tap the armed key (put
down, nothing entered, and a tap on the cell then lets go); the armed key held (a tap, no corner mark); another key
arms instead; a tap counts once, by a real touch and by the events dispatched in each of iOS Safari's orders with a
click of detail 0. On a build with the old key handling all four fail: the held armed key leaves 1 armed, and the
first iOS order (pointerdown, pointerup, pointerleave, a click of detail 0) counts the tap twice.

**The checks.** tsc; the whole unit suite (1655 passed, 17 skipped); the path digest with its menus, unchanged; the
build (270 pages); and the browser tests, 121 of 121 in both font setups. The phone was looked at in light and dark:
the armed key with its cell, the key put down, an armed colour key.

**Left.** The low of the hunt above, Shift- and Ctrl-click with a digit armed, now reads differently: those clicks
still add to the selection, and a key then chooses the armed digit rather than entering into it.
