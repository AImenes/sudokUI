# The edit row, Hide marks, the one help, the Multi switch and deselecting

The owner's decisions of 14 December 2026, built in `src/ui/Controls.tsx`,
`src/ui/buttonHelp.tsx`, `src/ui/SettingsInfo.tsx`, `src/ui/Grid.tsx`,
`src/ui/emptySpace.ts` and `src/ui/App.tsx`.
The pencil marks' own layout, the two rows of "Corner marks keep their
place" among it, is in [pencil-marks.md](pencil-marks.md).

## The edit row: five equal buttons

Undo, Redo, Erase, Swap and Hide marks, on a phone and at a desk. Each
button is its icon over one short word, as the menu row's (New, Learn,
Import, Share, Restart) and the Assist box's (Hint, Check, Steps, Scan,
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
  switch in small (24 by 12 px, the knob 8). No box of its own, and a
  thin line in the gap between it and the four modes.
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
