# The Import dialog

The dialog the menu row's Import opens, and the New game menu's Paste
tile (`ImportDialog` in `src/ui/Dialogs.tsx`, its block in
`src/ui/styles.css`). The owner, December 2026, of Import and Share: "The
next big job is to make these two menus prettier and more logical", "Like
you now do with New", and "i trust your gut. make it nice." So it is drawn
by the New game menu's hand
([new-game.md](new-game.md), "One hand"), whose custom properties it
takes (`.modal.new-dialog, .modal.import-dialog`), and it says little in
its boxes: what it left unsaid is told where the player meets it next
([below](#what-it-no-longer-says-and-where-that-is-told)).

Import stays in the menu row (decided: a one-tap way in for people who
paste puzzles often).

## Top to bottom

| Part | What it holds |
| --- | --- |
| The doors | The four tiles of the menu's "Your own puzzle", the same component (`OwnDoors`): Paste, Photo or file, Camera, Type it in |
| Text or link | The box; under it one place of one height that says what the box holds; under that Load puzzle, the one filled button |

The title has 22 px of space above the four buttons. The text field
section follows the buttons after 16 px, or 10 px on a short phone.
The rating gauge sits alongside the preview, with the export controls
on a separate row. Space for the result is reserved before typing.

### The doors

`OwnDoors` is the one component for the tiles, used by the menu and by
this dialog, so the two draw them alike (the same classes, `.own-tiles`
and `.own-tile`) and answer them alike: a photo, a file and the camera
are read where the tiles stand (`useScan`), the camera's picture with
Snap and Cancel, or why a photo could not be read, coming under the tiles
and into view. Under 360 px a tile gives its sides to its name (8 px,
a 20 px icon 4 px before the name), so "Escribirlo" stays inside its
tile's padding. Snap and Cancel are one row from edge to edge of the
picture, drawn as the Share dialog draws its acts (`.scan-acts`): Snap
the filled one, the camera's one act while it is open, and Cancel the
quiet one beside it, each 44 px high in the hand's radius, edge and
name's size. The menu has Type it in first; here Paste is first, this
dialog's own way, and Type it in last. Without a camera to ask for
(`navigator.mediaDevices.getUserMedia`) there are three, the last across
the row under the other two on a phone.

| Tile | Here |
| --- | --- |
| Paste | Reads the clipboard into the box, in place of what it held; the focus stays on the tile |
| Photo or file | The scan, from a file ([scan.md](scan.md)) |
| Camera | The scan, from the camera: its picture opens under the tiles |
| Type it in | Closes the dialog and opens the empty board to type on, as the menu's tile does (`typeItIn` in `src/ui/App.tsx`) |

### Paste

`readClipboard` (`src/ui/send.ts`) calls `navigator.clipboard.readText`
on the press itself: a browser hands the clipboard over only while it
still counts the tap, and some ask the player first (Safari's and
Firefox's "Paste" bubble, Chrome's permission). The menu's Paste tile
reads it on its own press too, in `openImport` (`src/ui/App.tsx`), and
hands the dialog the answer still on its way (`pasted`).

Where the browser hands nothing over (it has no way to read the
clipboard, the player or the browser said no, or the clipboard holds no
text), the caret goes into the box and one line says so, true in all
three cases, until the box changes:

- **The box is empty:** its own line, in place of the instructions,
  says "Nothing came from the clipboard. Paste here".
- **The box holds text,** which hides that line: what it holds is
  selected, so the paste by hand replaces what the button would have
  replaced, and the place under the box says "Nothing came from the
  clipboard. Paste in the box" in the quiet ink, where Load's refusal
  would stand (beside the board when the text read as one). As a refusal
  does, it stands in the rating's place, so the place keeps its height
  and Load does not move; an edit brings the rating back. Pressed again,
  it is said again.

Typing or pasting into the box by hand works as it always did.

Nothing is sent. The text is read on the device and goes into the box, as
a paste by hand does. The privacy page says so in a part of its own
("Paste: the clipboard", `src/content/privacy.ts`, in the three
languages).

### One seam

What opens Import says which way in through one door, `openImport(via)`
in `src/ui/App.tsx`, with `ImportWay`. It was `'paste' | 'file' |
'camera'`, the last two named for this redesign to answer; the answer is
that they never cross. The doors are one component that reads a photo, a
file and the camera where it stands, in the menu as in the dialog, so
`ImportWay` is `'paste'` alone: the menu's Paste tile says it, and the
menu row's Import says none.

### The place under the box

The preview area (`.import-read`) starts 8 px below the field. Load
sits 12 px below the preview. At a fixed viewport, switching from
instructions to a board and then to a rating keeps Load in place.

From 320 px wide, touch screens reserve the board height plus 74 px.
The export action and website checkbox share a row below the board.
A long translation can use two lines inside the action. The checkbox
keeps its own space, leaving at least 32 px above Load. With a mouse
at 600 px or wider, a 134 px preview area puts the gauge and export
controls next to a 112 px board.

| The box holds | The place shows |
| --- | --- |
| Nothing | What the box reads: four chips, two by two, and one line |
| A text that reads | The board it gives, and beside it the rating's Reveal and then its line |
| A text that reads as no puzzle | Why, in Load's own words, in the quiet ink |
| The address of a daily or a door | A line: it names a day's puzzle, which shows once loaded |
| What Load refused | Load's refusal in the danger ink: across the place, or beside the board when the text read as one |
| Text, after a Paste that got nothing | "Nothing came from the clipboard. Paste in the box" in the quiet ink, in the same place |

**The chips** are the kinds of text the paragraph over the box used to
name: "81 characters", "Pencil-mark grid", "sudokUI link", "Another
site's link". They are labels, not buttons (no fill, the label's size,
the quiet ink, 24 px high): a chip that showed an example when pressed
would have had none to show for another site's link, since the app names
no other puzzle site. The empty field describes what the player can do with a puzzle.
The line under the chips says "Dots
or zeros for empty cells. A grid comes with its candidates". The chips'
two columns are as wide as their names need and share what is left, so
they reach both edges and stand under each other in every language.

**The board** (`PreviewBoard`, `src/ui/ImportPreview.tsx`) is the board
the text gives, read as Load reads it (`previewOf` in
`src/content/importRead.ts`, which reads and does not solve): the givens;
the digits a position has placed, in the entries' ink; and the marks
where the text carries them (a pencil-mark grid's candidates, which Load
makes centre marks; a position link's marks, or its candidates where it
was shared with auto candidates on). It is drawn in the board's own
colours and proportions, so it follows the look, with lines made for its
size. Every mark stands at its digit's place in the cell. It is a
picture, named for a screen reader, and nothing in it can be pressed.

What it cannot foresee: a position whose givens Load then refuses opens
the puzzle under it instead, and the preview drew the position. A grid
with nothing left to fill in is drawn too, and Load then refuses it
("This grid is already solved."), whether all its digits are givens or a
HoDoKu library string has placed the rest: opened, it could never be won.
Of the library string the rating shows all the same, as it is its givens'.
A link to a finished game (`#s=`) opens as it was shared. A
daily's or a door's address names a day, whose board comes with the day's
list (which may have to be fetched), so none is drawn; a day still to
come says when it opens (`linkLock`), where the board would stand.

**Why a text is no puzzle** is said as soon as the text is there, in the
words Load uses (`readRefusalText` in `src/content/importWords.ts`, the
words the rating page says under its own box), quietly: the danger ink comes only once Load is
pressed. The words stand in a live region, and come afresh for each
press refused, so the same refusal again is said again. A refusal that
lies outside what the dialog shows (a short screen) is brought into view,
Load still in view.

**The rating** is as it was (`src/ui/importRating.ts`, `RatingStack`):
nothing shows until "Reveal rating" is pressed, and then, until the
dialog closes, each puzzle pasted shows its level and rating, the link
that hands on the gauge's picture and the sudokui.app tick. It stands
beside the board, hanging from the place's top, the stack where the
button was. On a phone Reveal, the link and the tick are each 44 px high
(the link and the tick were 24), and the tick stands under the link
wherever the two do not fit side by side, which is most phones and every
phone in Norwegian and Spanish. So the tick is what lies nearest Load,
and the place's height is set by it: the figure's line, the link and the
tick take 106 px of the 128, and whichever of the link and the tick
stands lowest ends 32 px and more over Load. A tap that just misses Load
turns nothing and saves nothing.

**A short phone.** The dialog may grow to 16 px from the window's edges,
further than a dialog's 80% (`--modal-most`, as the Share dialog has), so
Load shows whole as the dialog opens on a 375x548, a 360x560 and a
320x568 window, with a puzzle pasted and its rating revealed too.

What Load replaces is said as before, after the load: a game under way
goes aside and its note says so.

### Load and the worker (1.2.1)

Load rates its puzzle in a worker, never on the main thread
(`validatePuzzleOff` in `src/state/gameStore.ts`). Until 1.2.1 it rated
there, HoDoKu's way, in the press itself: AI Escargot froze the page for
about a second on a desktop (1.2 s with the difficulty hidden; an outside
review measured up to 2.6 s, and a phone takes longer), with nothing
painted and every tap waiting, and the preview's answer, worked out in
the worker a moment before, was thrown away.

- **One answer per puzzle.** The worker's answers are kept for the page's
  life, by the puzzle's givens with a dot for every empty cell, whatever
  the text had there (`src/state/rateOff.ts`, up to 64 puzzles, the
  oldest going first). The preview and Load ask through it: Load after
  the preview has its answer opens at once; Load while the preview waits
  joins that request; Load with no preview asked (pressed at once, or the
  difficulty hidden, which asks none) asks the worker at once, without
  the preview's 300 ms wait. A worker that could not answer leaves
  nothing kept: it is asked once more, a fresh one, and where none can
  answer (no Worker, or it failed again) the main thread rates as before.
  Ratings have a worker of their own (`getWorker('rate')` in
  `src/state/pools.ts`), which does nothing else: on the background one a
  rating queued behind the credit checks of the moves just played,
  seconds in a practice on a busy machine; on the urgent one, New game and
  an aim queued behind a preview nobody waited for any more (a rating once
  begun cannot be stopped: the worker rates in one call).
- **What is checked here.** The checks before the rating (one solution,
  no clash, enough givens, a cell left to fill: `src/engine/validity.ts`) run on the main
  thread, under a millisecond, so a refusal is said in the player's own
  words as before; the worker's "no rating" is only ever "no rating".
- **The game already on the board** goes on where it was left before
  anything is rated (until 1.2.1 it was rated first, a second and more for
  nothing), and again after, as the wait may have changed what is kept.
- **The wait.** Load shows it is busy (it breathes, fading and back,
  still where reduced motion is asked, and `aria-busy`; nothing about it
  takes room, so its words keep their lines) and a second press does nothing. The page paints and takes
  touches meanwhile. A new text in the box, the dialog closed, another
  game on the board, another address or the play gone drop the press:
  nothing opens and nothing is said, late answers and refusals included.
  The newest load asked wins, whatever asked it: each takes a turn
  (`takeLoadTurn` in `src/state/gameStore.ts`) as it starts to wait, and
  an older one is dropped before it can open, though its rating (asked
  first, of the same worker) comes first. So an address opened while Load
  waits opens, and Load's puzzle never does; Load pressed while a link's
  puzzle is still being rated opens, and the link does not open over it;
  a day's daily or a door by its address (which waits on the day's list)
  takes its turn the same way. Back and Forward drop only what the address
  they leave had asked for, never Load (docs/architecture.md, "A game is
  never lost").
  The worker is left to finish what it does (one call, a second or two),
  its answer kept for the puzzle.
- **What it opens** is decided at once when the rating comes, as before:
  the resume checks, the game set aside (`openOver`), the notice.
- **A rating hidden** stays hidden: the game holds the figure, as it
  always did, and shows or counts it only by the player's setting; the
  worker's working it out shows and counts nothing.
- **The same way** go a link the app opens (`#p=`, a position `#s=`:
  `src/ui/links.ts`; its puzzle is asked of the worker as the page starts,
  `rateAhead` from `src/main.tsx`, while the app waits for the play and its
  language, so the worker's own start costs the link little; the board is
  drawn first and the game comes when its rating does, tens of
  milliseconds for an easy puzzle, where before it came in the same
  frame), a grid as text, a puzzle typed in (Check & play, busy
  as Load is) and a Learn example. A saved game, a published daily and a
  door keep the figure they have and rate nothing. A daily made on the
  device, for a day before the published list, is still rated where it is
  made: a Medium or Hard puzzle, rated in under 15 ms.
- **Left on the main thread:** a Learn example opens as a practice, which
  walks sudokUI's own solver to the technique before play (`startGame`);
  for the hardest examples that walk is the long part (Aligned Pair
  Exclusion about 2.5 s in Node, Nishio about 3.6 s), and it is not a
  rating. Moving it off the main thread is for a later version.

### On a phone zoomed in

Under 320 px (a 320 px phone at 150% or more) the board and its rating
have no room beside each other, and a refusal needs more lines than the
place has. There Load stands 8 px under the box, where nothing can move
it, and the place 12 px under Load, taking the room it needs: a chip to a
row, the board as wide as the dialog, the button and the stack under it.
The tab order stays the box, what the place holds, Load.

Under 280 px the dialog takes more of the screen and a tile stands to a
row, as in the menu; under 180 px the button and the stack take the
label's size, so "vanskelighetsgrad" stays whole.

## One hand

| What | Here |
| --- | --- |
| Spaces | 16 between the two parts (10 at heights up to 620). The heading is 24 high with 8 below it. Gaps are 8 above the preview, 12 above Load, 8 between tiles or labels and 12 beside the board. |
| Text | The label, 11 px (the heading, the chips); the line, 13 px (the chips' line, why a text is no puzzle, Reveal, the rating); the name, 15 px (a tile, Load) |
| Boxes | One radius, 12 px, and one edge, 1 px: the tiles, the box, Reveal, Load. Each format label has a check mark |
| Edges | The tiles, the heading, the box, the place and Load start at one left edge and end at one right edge |
| Colour | The look's accent on Load, the one filled button; the danger ink on a refusal; the board in its own colours |
| Outside the three sizes | The dialog's title; the box, 16 px, since a phone's browser zooms the page for a field under 16 px, and Paste may put the caret there |

On a phone 800 px high the whole dialog fits without scrolling. At
360 × 640, compact tile padding and a four-line field keep Load visible
even when the title and both rows of buttons each use two lines.

The menu row's icon for Import is unchanged ([Open](#open)).

## What it no longer says, and where that is told

| No longer in the dialog | Told |
| --- | --- |
| The paragraph over the box: "Paste an 81-character puzzle string (dots or zeros for empty cells), a pencil-mark grid with its candidates, a sudokUI link, or a puzzle's link from another sudoku site." | The four chips and the line under them, while the box is empty; and, for a text that reads as none of them, Load's words where the board would stand: "A puzzle needs exactly 81 characters (digits and dots), a sudokUI link, or a puzzle's link from another sudoku site that sudokUI can read." |
| The heading "Scan a photo" | The tiles' own names, Photo or file and Camera |
| The note under it, always shown: "Printed puzzles: a newspaper, a book, a screen. Fill the frame with the grid; a tilt, a turn or a mirror image is read anyway. The digits land on the board with the scanner's doubts in red, for you to check before playing." | Over the camera's picture, once Camera is pressed, in the same words; for a picture that could not be read, under the tiles: "Printed puzzles only; fill the frame with the grid, in good light, and try again."; on the board the digits land on, beside the photo: "Compare it with the board; the red cells are the scanner's doubts"; and in the New game menu, under the same tiles: "A photo must show a printed puzzle" |
| "Use the camera" | The tile's name, Camera, as in the menu. The privacy page names the one button for both |

## Tests

- `tests/e2e/importDialog.spec.ts`: the doors (the menu's own, drawn the
  same; three without a camera; each tile's act); Paste allowed (from the
  dialog and from the menu's tile, nothing sent) and Paste with nothing
  handed over (refused, no clipboard to read, an empty one; in the three
  languages; the box empty, holding a puzzle with and without its rating
  revealed, and holding words that are no puzzle); the board for a puzzle string, a pencil-mark grid, a
  sudokUI link with a position, another site's link; why a text is no
  puzzle; a day's address; the hand at 320, 360, 375, 390, 393, 412, 430
  and 1280 px in the three languages, the link and the tick a finger's
  reach over Load at each; Load whole as the dialog opens on a short
  phone (320x568, 360x560, 375x548, in the three languages); the three
  looks; a phone zoomed to 160 and 240 px.
- `tests/e2e/importRating.spec.ts`: the rating beside the board, Load's
  refusals coming and going, Load never moving and nothing growing, at
  320, 360, 412 and 1280 px and zoomed to 160, 180 and 240 px, in the
  three languages; a tap that just misses Load, under the link and under
  the tick, at 360, 390 and 412 px and a click on a computer.
- `tests/rateOff.test.ts`: the cache (an answer kept, a request joined,
  the givens as the key, a failure not kept) and every load through it:
  resumed with nothing rated, a refusal in the player's words, the main
  thread where no worker answers, a press dropped, a hidden rating.
- `tests/e2e/loadWorker.spec.ts`: AI Escargot at 390x844 loaded at once,
  with the preview done and under way, with the difficulty hidden, from a
  `#p=` link, typed in and from Learn: Extreme 24894, no task over 200 ms
  on the main thread, and a tap taken during the wait; a new paste, Close
  and a second press while it waits.
- `tests/e2e/newGame.spec.ts`: the menu's own tiles.
- `tests/importRead.test.ts`: `previewOf`, text by text.
- `tests/telemetry.test.ts`: the privacy page's words on the camera and
  on the clipboard.

## Open

- The menu row's Import keeps its icon, ⇅. An arrow into a tray would say
  "bring in" more plainly, but the one at hand is an emoji whose drawing
  differs from phone to phone, and the row's other plain glyphs are not
  emoji: not plainly clearer, so it stays.


## Checking a puzzle from Learn

Learn’s HoDoKu rating page also opens the local rating preview. This route
has no Load action. Closing it returns to the rating explanation. Only the Import route counts a revealed rating. Learn uses the rating already on the
board for the current game's picture. Both pictures use the same footer
choice, shared with Import and Share. Hidden and surprise games omit the
checker and the current rating. The general HoDoKu explanation remains
available.
