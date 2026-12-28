# The edit row, Hide marks, the one help, the Multi switch and deselecting

The owner's decisions of 14 December 2026, built in `src/ui/Controls.tsx`,
`src/ui/buttonHelp.tsx`, `src/ui/SettingsInfo.tsx`, `src/ui/Grid.tsx`,
`src/ui/emptySpace.ts` and `src/ui/App.tsx`.
The pencil marks' own layout, the two rows of "Corner marks keep their
place" among it, is in [pencil-marks.md](pencil-marks.md).

## Button styles

Regular gives each key an edge and uses the coloured drawings in
`src/ui/controlArt.tsx`, from the grid with a plus for New to the red Erase
key and the blue eye. Smoothened uses grouped buttons and line drawings.
The keyboard, touch targets, Help copies and two-cell Swap are shared.
Hide crosses out the eye and fills the key in both styles. A press still
changes the accessible pressed state. In forced colours, the text
symbols stand in for the coloured drawings.

## Contrast themes

In a contrast theme (Windows calls it that, CSS `forced-colors`) the
browser puts its own colours in place of ours, and every background and
shadow goes. What was chosen was told by those alone. Since 2.2.3 the end
of `src/ui/styles.css` gives it a ring in the system's `Highlight`:

- **What is pressed, current or chosen** has a ring of 2 px inside its
  edge: the mode, the armed number, Hide, a level and an aim in New game,
  Share's ways, the choices and the sections in Settings, Learn's two
  parts and those of Why sudokUI?. The keyboard's focus on it is a ring
  of 4 px.
- **Theory's tabs** keep the line under the chosen one, as in our own
  themes.
- **The nine Colour keys** keep their colours, since a colour is all they
  say. So do the discs under *The two colours* in Settings (*Track two
  sets of cells*), and the chosen ones have their ring outside the disc.
- **Multi** has an edge round its switch and a frame of dashes when it is
  on, and the switch is then filled, as those in Settings are.

## Assist in 2.0

Smoothened keeps a single warning, “Each tool counts as help”. A divider
separates Check, Hint, Scan, Steps and Chain from Auto candidates and
Fill once. The two captions remain available to screen readers. Regular
keeps the visible captions. Both styles keep the first-use confirmation,
the folded Hint shortcut and the solved-board exception.

On a new phone installation the app measures whether the open box leaves
the full menu row visible. If space runs out, Assist starts folded with
Hint still available. Opening or folding the box saves the choice either
way. Turning the phone sideways into the wide layout keeps that choice for
portrait. Existing installations without a fold preference stay open
because earlier versions cleared the preference on opening the box.

Smoothened uses closer spacing on short phones and can reduce the board
width while keeping full-height keys. The footer and extra content such
as practice instructions may still require scrolling. The measurements
below describe the older Regular layout.

## Desktop selection

Shift switches to corner marks, with the number pad's digits too:
Windows takes Shift away from those while NumLock is on, so the key is
told by what it became, End for 1 (`shiftHeld`, `src/ui/shortcutKeys.ts`).
Shift and the arrow keys extend the
selection, including through cells already selected. Four small corners
mark the keyboard cursor. Each move announces its row and column and the
selected count. Releasing Shift keeps the cells selected. A plain arrow
starts over from the cursor.

With a pointer, Ctrl (Command on Mac) and click adds or removes a cell.
Use the same modifier with a drag to extend, or M to latch Multi.
Alt and drag still selects a rectangle. Tab to the board to see its
focus ring. After a click, using a modifier leaves the board edge alone.
The mouse's other buttons do nothing on the board: a right click opens
the browser's menu, and enters no armed digit.

A letter with Ctrl, Command or Alt is the browser's or the system's, but
for Undo, Redo and Select all: Alt+W wipes nothing.

## The edit row: five equal buttons

Undo, Redo, Erase, Swap and Hide marks, on a phone and at a desk. Each
button is its icon over one short word, as the menu row's (New, Learn,
Import, Share, Restart) and the Assist box's (Check, Hint, Scan, Steps,
Chain) buttons are, and the row is a grid of equal columns with the gap
those rows have, so the three rows of five stand in line, and on a touch
screen the five modes above them too.

A button is never narrower than its word (`minmax(min-content, 1fr)`), so
a longer word takes a few pixels from the others, as it does in the menu
row. Where the five words cannot all fit the column, the row shows the
icons alone and each word stays its button's name (`editWordsFit`, read
in the font the device really has, and again when the column or the
fonts change). That was a phone's rule; it now holds wherever the column
is that narrow, since the desk's column is 300 px, as a 320 px phone's.

Measured in Chromium on 14 December 2026, in both font sets (the default,
Inter, and the CI's, DejaVu Sans, which is wider), each button's width in
CSS pixels. Nothing was clipped or overflowed anywhere, in a button, in
the row or in the page:

| window | column | English | Norwegian | Spanish |
| --- | --- | --- | --- | --- |
| 320 px | 300 | 5 × 53.6 | 5 × 53.6 (DejaVu: Gjør om 55.3, the rest 53.2) | Deshacer 57.6, the rest 52.6 (DejaVu: icons, 5 × 53.6) |
| 360 px | 340 | 5 × 61.6 | 5 × 61.6 | 5 × 61.6 (DejaVu: Deshacer 64.6, the rest 60.8) |
| 412 px | 392 | 5 × 72 | 5 × 72 | 5 × 72 |
| 160 px (a 320 px screen zoomed to 200%) | 140 | icons, 5 × 24.8 | icons, 5 × 24.8 | icons, 5 × 24.8 |
| 1280 × 800 | 300 | 5 × 53.6 | 5 × 53.6 (DejaVu: Gjør om 55.3, the rest 53.2) | Deshacer 57.6, the rest 52.6 (DejaVu: icons, 5 × 53.6) |

The row is 51 to 53 px tall with its words (34 or 40 with icons alone),
where the old row of icon and word side by side was 36: the row is 17
px taller at a desk, and the number keys give that height where the
column would otherwise pass the board's foot (`src/ui/keysGive.ts`;
`tests/e2e/align.spec.ts` holds the column to the board as before). At
160 px the gaps and the buttons' side padding give way (4 px and none),
so five icons fit the column and stay equal.

## The column on a phone

The words under the edit row's icons made it 13 px taller (10 in
Norwegian and Spanish), and everything under it went down by as much: in
a Pixel 7's browser window (412 by 839) the Assist box's foot lay 13 px
under the fold when the game was first drawn, and on a Pixel 7's and an
iPhone Pro Max's whole screen the fold cut the menu row's foot.

The column got that height back from its spaces, and from nothing else:
the board is as wide as it was, and no key, button or word is smaller.
In one column (860 px and under, `src/ui/styles.css`) the spaces are the
New game menu's ([new-game.md](new-game.md), One hand):

| Between | Was | Is |
| --- | --- | --- |
| The top bar and the board | 10 | 8, as a phone on its side has |
| The board and the modes | 14 | 14: "Marks hidden" stands there, a line of 12 px two under the board |
| The modes, the number keys, the edit row and the Assist box | 10 | 8 |
| The Assist box's edge and what it holds | 10 over its head and under its last row | 8 all round |
| A caption in the box ("Reveals logic") and the row over it | 10 | 8, and 4 from the caption to its own row as before |
| The Assist box and the menu row, the menu row and the footer | 14 | 16 |

So the Assist box ends 16 px higher and the menu row 14. Where each part
starts and ends, in CSS pixels from the top of the screen, a fresh game
not scrolled, in English (Norwegian and Spanish in brackets where they
differ; Inter; DejaVu Sans, the CI's face, draws the Assist box 2 px
shorter):

| Phone | Fold | | Board | Modes | Keys | Edit row | Assist box | Menu row | Footer from |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 360 × 640 | 640 | before | 61-401 | 415-455 | 465-510 | 520-573 (520-570) | 583-793 (580-787) | 807-859 (801-851) | 873 (865) |
|  |  | after | 59-399 | 413-453 | 461-506 | 514-567 (514-564) | 575-777 (572-771) | 793-845 (787-837) | 861 (853) |
| 360 × 800 | 800 | before | 61-401 | 415-455 | 465-510 | 520-573 (520-570) | 583-793 (580-787) | 807-859 (801-851) | 873 (865) |
|  |  | after | 59-399 | 413-453 | 461-506 | 514-567 (514-564) | 575-777 (572-771) | 793-845 (787-837) | 861 (853) |
| 375 × 667 | 667 | before | 61-416 | 430-470 | 480-527 | 537-590 (537-587) | 600-810 (597-804) | 824-876 (818-868) | 890 (882) |
|  |  | after | 59-414 | 428-468 | 476-523 | 531-584 (531-581) | 592-794 (589-788) | 810-862 (804-854) | 878 (870) |
| 390 × 844 | 844 | before | 61-431 | 445-485 | 495-544 | 554-607 (554-604) | 617-827 (614-821) | 841-894 (835-885) | 908 (899) |
|  |  | after | 59-429 | 443-483 | 491-540 | 548-601 (548-598) | 609-811 (606-805) | 827-880 (821-871) | 896 (887) |
| 393 × 852 | 852 | before | 61-434 | 448-488 | 498-548 | 558-610 (558-608) | 620-830 (618-824) | 844-897 (838-888) | 911 (902) |
|  |  | after | 59-432 | 446-486 | 494-544 | 552-604 (552-602) | 612-814 (610-808) | 830-883 (824-874) | 899 (890) |
| 412 × 839 | 839 | before | 61-453 | 467-507 | 517-569 | 579-632 (579-630) | 642-852 (640-846) | 866-919 (860-910) | 933 (924) |
|  |  | after | 59-451 | 465-505 | 513-565 | 573-626 (573-624) | 634-836 (632-830) | 852-905 (846-896) | 921 (912) |
| 412 × 915 | 915 | before | 61-453 | 467-507 | 517-569 | 579-632 (579-630) | 642-852 (640-846) | 866-919 (860-910) | 933 (924) |
|  |  | after | 59-451 | 465-505 | 513-565 | 573-626 (573-624) | 634-836 (632-830) | 852-905 (846-896) | 921 (912) |
| 430 × 932 | 932 | before | 61-471 | 485-525 | 535-590 | 600-653 (600-650) | 663-873 (660-866) | 887-939 (880-931) | 953 (945) |
|  |  | after | 59-469 | 483-523 | 531-586 | 594-647 (594-644) | 655-857 (652-850) | 873-925 (866-917) | 941 (933) |

Where the fold falls:

| Phone | Before | Now |
| --- | --- | --- |
| 360 × 640 | Through the caption "Reveals logic" | Under that caption and over its row, at most a pixel into the row's edge |
| 375 × 667 | Under "Reveals logic", over its row | 8 to 11 px into that row: its edge and the top of its icons, over every word |
| 360 × 800 | Under the Assist box, at the menu row's edge | Under the Assist box, 7 to 13 px into the menu row, over its words (where it fell before the edit row grew) |
| 390 × 844, 393 × 852 | Under the Assist box, 3 to 14 px into the menu row | Under the Assist box, 17 to 28 px into the menu row: through its icons or under them, over its words |
| 412 × 839 | Through the Assist box's last row, 13 px over its foot (7 in Norwegian and Spanish) | Under the Assist box, 3 px clear (9) |
| 412 × 915 | Through the menu row's foot in English, 4 px over it | Under the menu row, 10 px clear (19) |
| 430 × 932 | Through the menu row's foot in English, 7 px over it | Under the menu row, 7 px clear (15) |

On the two short phones the Assist box cannot fit, and on the three in
the middle the menu row cannot (it would take 23 to 45 px more): there
the fold goes through no line of words. A wider gap over the menu row,
24, was weighed: it lifts the fold to the menu row's edge at 360 × 800,
and puts the row's foot under the fold again at 430 × 932 in English.

`tests/e2e/phoneColumn.spec.ts` holds each of these in the three
languages: the spaces, the board's width, every key and button as tall as
it was, the Assist box over the fold on the six phones it fits, the menu
row over it on the two tallest, and on the two short ones the fold under
"Reveals logic" and over the words of its row, through no line of words.

A practice puzzle has one row more: its bar stands right under the
board, over the modes, 8 px from them, so what there is to do and
whether it is done are in sight
([technique-stats.md](technique-stats.md), The practice bar). It is 60 px
tall (64 in Spanish), found or not, and everything under it stands that
much and its 8 px lower than in the table above: the keys and the edit
row still end over the fold of a 360 × 640 phone, the Assist box still
ends over it on the two tallest (412 × 915 and 430 × 932), and on the
three in the middle its foot goes under it. That is the bar of a
technique whose name fits its line. A long name takes a line more (64 px,
the edit row's foot still over the fold at 639 and 636 px; 80 in Spanish
at 360 px, the foot at 652), and a technique the chain trainer can build
has a row of two buttons under its words: 96 px, and the edit row's foot
28 to 31 px under the fold of that smallest phone.

## The top bar and the number keys on a zoomed phone

A phone's page zoomed to 200% is 195 px wide, or 160 on a small one. The
top bar's one row was cut there: at 195 px the level and the rating lay
under the clock, and at 160 px Settings was outside the screen. Since
2.2.3 (`src/ui/styles.css`):

- **Under 300 px** the bar has two rows: the mark, the clock and the
  buttons, then the level and the rating. The bar is 91 px high in place
  of 51. The title's badge is not shown, and the developer's button, if it
  is on, has a third row.
- **Under 220 px** the mark goes too, and the clock and the three buttons
  share the row. The buttons are 34 px wide, and beside a long time
  (300:00) they give way, to 24 px at the least.
- **The number keys** have no padding at their sides in one column, and
  their digit is at the most 11% of the width of the screen, so each digit
  is in the middle of its key down to 160 px.

Nothing changes from 300 px and up. Tests: `tests/e2e/zoomAndContrast.spec.ts`.

## Swap says what it swaps

"⇄ Swap" told nobody what is swapped. The icon is drawn (`SwapIcon`): a
cell with marks in its corners, a cell with marks in its middle, and the
two arrows between them. The word under it stays one short word (Swap,
Bytt, Cambiar), and the button's name says it whole: "Swap corner and
centre marks" (`aria-label`; the title says the rest, as before). Held in
Corner or Centre mode the button still reads "→ Corner" or "→ Centre",
the arrow over the word, inside the button's own width and height.
Where the row shows its icons alone (160 px) the button is 24.8 px wide
and the words need 41 to 50, so they ran under the Hide button: there
Gather is an icon too (`GatherIcon`), the arrow and the cell the marks
go into, with marks in its corners or in its middle as Swap's icon
draws them, and the words stay the button's name. The help's list shows
Swap's icon.

## Hide marks

The eye, last in the row, and the key E. On, every pencil mark and
candidate is out of sight: the player's corner and centre marks and the
auto candidates, the frames and lights of a held digit on them, and the
rings round cells with two candidates. Nothing is erased, and off again
the board is drawn as it was, to the byte.

- **Only the drawing follows it.** Hints, Steps, Scan, Check, Fill, the
  mark question and a position link read the marks as ever.
- **A hint still shows the digits it points at**, and those alone, at
  their places on the 3×3 grid, in the frame shown; its arrows keep off
  those digits, as the picture's do with its candidates off.
- **The picture a player shares follows the board**: with the marks
  hidden it draws none, and its marks tick is not offered
  (`src/content/boardImage.ts` `hideMarks`).
- **"Marks hidden"** stands under the board's left corner while it is on,
  so a board without a mark is never a puzzle to the player. It takes no
  room (a 12 px line in the gap under the board, with a negative margin
  as tall), so nothing moves as it comes and goes, and the button just
  pressed stays under the finger. Not on a solved board, or behind the
  pause card. A screen reader hears "Row 1, column 1: empty, marks
  hidden." in a cell that has something hidden.
- **Writing marks shows them again**: a corner or centre mark put in or
  taken out (the number key's hold too), a candidate struck or given
  back with auto candidates on, Fill, auto candidates switched on, or
  off where their candidates are written into the marks, Swap and its
  Gather (`showMarks`, `src/state/gameStore.ts`).
- **No mark is taken unseen.** Erase or W that clears a cell's marks, or
  gives its struck candidates back, does what it does with the marks
  shown, and shows them: the player sees what the press left, and one
  Ctrl+Z brings the rest back. (Until 15 December 2026 a Backspace on a
  cell that looked empty wiped both its layers with nothing said.) Erase
  of a digit or of a colour leaves them hidden.
- **A notice that says the candidates are on the board is true**: Fill,
  Swap or Gather pressed with auto candidates on change nothing and say
  that the app draws the candidates, so they are shown.
- **The chain trainer is played on the candidates**, tapped where they
  stand. Chain shows them, and while the trainer is open the eye and E
  hide nothing and the toast says why (`toggleHideMarks`): "The chain
  trainer is open: a chain is built on the candidates, so they stay on
  the board until you press Done."
- **Nothing else shows them**: a digit, a colour, Undo, a hint, Check,
  auto candidates switched off with nothing written, or a press that
  changes nothing leave them hidden.
- **Kept on the device** with the other settings (`hideMarks`,
  `src/state/settings.ts`), so it holds across a reload and for the next
  game, and off for settings stored before it. Nothing is sent: the
  privacy page already says that the settings are kept in the browser's
  storage, so it is unchanged.

The button's word is Hide (Skjul, Ocultar) and its name "Hide marks"
(Skjul notater, Ocultar notas); pressed, it is filled as Auto candidates
is while on, and the eye is struck through.

## One help

The list of every button and what it does stood behind a "?" of its own:
at the end of the edit row on a phone, in the Assist box's head at a desk
and on a tablet. It is now the first section of the help the ⓘ in the top
bar opens, "What the buttons do", with Hide marks after Swap and the two
drawn icons; the "?" is gone from both places. The question before the
first assist reads its words from the same list. Since December 2026 that
section is a legend of the whole screen's controls, each drawn as it
looks with one line beside it and the rest of its words a tap away, and
the help's other sections open on a tap: [help.md](help.md).

## Multi is a switch

Multi (multi-select: a tap adds a cell or takes it out, a drag paints)
stood in the mode row as a fifth button, filled like the mode in use
while it was on, and read as a fifth mode. It is a switch, on or off
beside whichever mode is in use, and now looks one. It keeps the fifth
place of the row, on touch screens only, as wide as each mode
(`.multi-switch`, styles.css):

- **Off**: its word (Multi, Flervalg, Multi) where the modes' words
  stand, and under it a track with its knob at the left, Settings'
  switch in small (24 by 12 px, the knob 8). The track distinguishes
  the switch from the four input modes.
- **On**: the knob across, the track in the accent, and round the place
  the dashed ring the board wears while Multi is on, so the two are seen
  to go together, in a pattern and not only a colour. Never filled: the
  one filled button of the row is the mode in use.
- `aria-pressed` as before, and the key M at a desk, where no switch is
  shown.
- With no box, the track is the switch's edge. In the Christmas look,
  whose contrasts the tests hold, it stands off the page at 3:1 off (the
  grey-green of Settings' switch there) and on (the red of the mode in
  use), and the white knob off the track; `tests/e2e/season.spec.ts`
  measures both, where it measured Multi's box before.

The row is as tall as it was (40 px on a phone, 52 on a tablet): the
track stands where a mode has its key's letter, or nothing.

### The count, and the ✕ that clears

On, with cells selected, the place is two buttons side by side inside the
ring: the switch, as its track alone (still named by its word), and the
number of cells selected over a ✕, named "Clear the selection: 3 cells".
A tap on it clears the selection and leaves Multi on. Each half is a
finger's target. Measured in Chromium on 15 December 2026, in CSS
pixels: on a 320 px phone 26.8 by 40 in English, 27.7 in Norwegian and
26.7 in Spanish (in the CI's wider font 26.8, 29 and 26.3); 30.8 at 360,
33.8 at 390, 36 at 412 and 62.8 by 52 on a tablet, in every language and
both font sets.

- **No mode moves** as the count comes and goes: the place keeps the
  width its word gave it (an unseen line of the word, `data-word`).
- **Not shown** with Multi off or nothing selected.
- **A double tap on the ✕** does not switch Multi off, though the ✕ is
  gone at the first tap and the switch has its place again: a second
  press on the same spot within half a second (or Enter held down) is
  taken as the ✕'s still. From the keyboard, the focus the ✕ held goes
  to the switch.
- Escape clears the selection and switches Multi off, as before.
- **No toast stands over it.** A short phone has no free place for a
  toast: at the foot it would hide the number keys, so it stands above
  them (`src/ui/toastPlace.ts`), and on a 320 by 568 screen that was the
  mode row: Multi's own notice lay over the switch just pressed, and
  over the count and the ✕ of the cells selected in its seven seconds.
  While Multi is on the switch is kept clear as the keys are, so a
  toast stands above the mode row there, over the board's foot (its
  last 73 px in English, 92 in Norwegian and Spanish, of 300); and
  Multi's notice, which says to tap cells, goes at the first cell
  selected (`select`, `src/state/gameStore.ts`), so it lies over the
  board no longer than that. From 360 by 640 the toast is at the foot,
  clear of them all.

## Deselecting

Only a tap on the margin round the board cleared the selection
(`.layout` and `.board-col`), and a phone has almost none. Now a tap on
any empty space outside the board does (`src/ui/emptySpace.ts`, read at
the app's root): the blank of the top bar, the gaps and backgrounds
between and around the controls and the Assist box, the margins, a label
or a line of words that does nothing. It also puts down an armed digit,
as Escape does.

**Never**:

- a control: a button, a link, a field, a switch (the control does its
  own work and no more);
- the board, the pause card over it, or Nutella;
- a dialog or its backdrop, the toast, the update bar;
- words that can be selected (a hint's explanation, `user-select:
  text`): a press there is to copy or look up a word;
- the page's own scrollbar;
- anything behind the pause card, where the controls rest;
- a scroll or a drag: the pointer must lift within 10 px of where it
  landed (`SLOP_PX`, the board's own slop), on empty space both times. A
  finger that scrolls the page ends in a pointercancel and never lifts
  here; the other mouse buttons and a second finger are not taps.

**On a phone, what a finger can reach.** Chrome on Android hands a touch
that lands just beside something pressable to that thing (within some
16 px, measured in Chromium's phone emulation). Between two buttons that
stand close a finger therefore presses one of them, and finds no empty
space: the gaps between the keys are a mouse's. The board is pressable
too, and takes the touches that land in the strip round it; a touch
there is no cell's and the board does nothing with it, so that strip is
judged by what really lies under the finger and counts. What a finger
has on a phone is then the top bar's blank, the strips round the board
(beside it, between it and the top bar, between it and the modes), words
that do nothing, and, in Multi, the ✕ on the switch.

## Tests

`tests/multiSwitch.test.ts`: the switch in the markup the controls give:
pressed or not, never with the look of the mode in use, its track and
knob, the count and the ✕ with its name in each language, and none with
Multi off or nothing selected. `tests/e2e/multiSwitch.spec.ts`: the
switch's look off and on beside the modes'; the count, the ✕, the
double tap and Enter held; at 320, 360 and 412 px and on a tablet, in
the three languages, no mode moving as the count comes and goes and
each half a target of 24 px or more; on a 320 by 568 phone, in the
three languages, Multi's notice clear of the switch and the number
keys and gone at the first cell selected, and another notice clear of
the count and the ✕; and no switch at a desk, where M works.
`tests/multiSwitch.test.ts` holds the notice's going to Multi's own
words while Multi is on, and `tests/toastPlace.test.ts` the place. `tests/e2e/deselect.spec.ts`: on a phone, a tap on each empty
place clears the selection and puts down an armed digit, a
multi-selection goes in one tap and Multi stays on, a control does its
own work and leaves the selection, a scroll and a drag leave it and a
tap that wobbles 6 px clears it, and a tap in a dialog or on its
backdrop leaves it; and at a desk, with a mouse, the gaps between the
controls, a drag, the other button, a hint's words and Escape.

`tests/hideMarks.test.ts`: no mark of any layout drawn while hidden, the
digits as they were and the board the same again when shown; auto
candidates hidden too; a hint's digits and those alone, on the board and
in its picture; the status line; shown again by each way of writing
marks, by Erase and W wherever they change what the board shows of a
cell (every mode, auto candidates on and off), and by the notices that
say the candidates are drawn, and by nothing else; the chain trainer
showing them and the eye refused, with its notice, while it is open;
hints and Check the same hidden or shown; the setting off by default,
off for settings stored before it, and kept; the button in the help's
list, with its line and the rest of its words, in each language.
`tests/e2e/hideMarks.spec.ts`: the eye at a desk and on a phone (marks
gone and back, the label, nothing on the page moving, a reload, a mark
written), E, auto candidates and a hint; Backspace on a cell whose marks
are hidden, Fill under auto candidates, and Chain with the eye and E
while it is open; and the row at 320, 360 and 412
px, 160 px at two device pixels to the pixel and 1280 by 800, in the
three languages: five buttons on one line, each named, equal (a longer
word may take up to 6 px), lined up with the Assist row's five and the
modes, nothing clipped or overflowing; and Swap held in Corner and in
Centre mode at each of those sizes and in each language, its words every
line inside the button, or its icon where the row shows icons, the row
under the finger unmoved. `tests/e2e/smoke.spec.ts`: no "?",
the help's first section and the lines of its list, Swap held.
