# Pencil marks: how a cell's marks are laid out

One rule lays out a cell's own pencil marks, on the board
(`src/ui/Grid.tsx`, renderMarks) and in the picture of it a player shares
(`src/content/boardSvg.ts`, given the marks by `src/content/boardImage.ts`):
`src/content/pencilLayout.ts`, whose `pencilLayout` both switch on. The
hint geometry reads the same rule to keep its heads and dots off what a
cell shows (`digitShown`). All sizes and places here are in the board's
units: a cell is 100.

Where corner marks stand is the player's choice, **Corner marks** in
Settings under Pencil marks (`cornerStyle` in `src/state/settings.ts`;
[Corner marks: a choice of three](#corner-marks-a-choice-of-three)). With
3×3, the default:

| The cell holds | Drawn |
| --- | --- |
| corner marks alone | each digit at its place on the 3×3 grid (23, a little bold) |
| up to four centre marks alone | a line in the middle (26) |
| five to nine centre marks alone | one smaller line in the middle, just as beside corner marks |
| both | the corner marks round the edge in digit order, the centre marks a line in the middle (26 up to four digits, smaller from five): up to six at the cell's corners and the middle of its top and its bottom (21), seven or more in two rows along the top and the bottom (19; [Seven or more](#seven-or-more-corner-marks-beside-centre-marks)) |
| a hint marks the cell | both layers and the hint's digits on the 3×3 grid |

With Corners first, corner marks alone stand as they do beside centre
marks: round the edge, the corners first. With Two rows, corner marks,
alone or beside centre marks, stand in two rows, each at its digit's own
spot (19), above and below the line if there is one.

Centre marks stay on one line in all three. Adding a fifth digit or
removing the last corner mark keeps them together. This also applies to
Fill once and to candidates kept as centre marks when Auto is turned off.
While a hint marks the cell, both layers and the hint's digits stand on the 3×3 grid,
whatever the choice, so the hint's circles sit on the digits.

With auto candidates on, the board draws the engine's candidates on the
3×3 grid instead, and none of this applies. With "Hide marks" on, the
board draws no mark or candidate at all but the digits a hint marks
([controls.md](controls.md)).

## Corner marks: a choice of three

The owner's decision of 19 December 2026, on a player's ask ("Could you
make an option, where I can have the corner marks always in the position,
where they are at when center marks are present? Sometimes I find myself
wondering if the 5 is a corner mark or center mark"): "Build both fixes.
But remember that I prefer 3×3 as corner marks and another friend prefers
the standard corner marks filling the four corners first". So one setting
with three choices, for every cell with corner marks
(`pencilLayout(corner, center, style)`):

| Choice | Corner marks alone | Beside centre marks |
| --- | --- | --- |
| **3×3** (the default, the owner's) | each at its digit's place on the 3×3 grid: a 5 in the middle | round the edge in digit order ('edge', seven or more 'rows'), as before |
| **Corners first** (the usual convention) | the same slots as beside centre marks: the four corners in digit order, then the middle of the top and of the bottom (`PERIMETER`), seven or more in two rows in order (`rowSpot`) | the same |
| **Two rows** (the player's) | 1 2 3 4 5 along the top, 6 7 8 9 along the bottom, each digit at its own spot (`keptSpot`) | the same, the line between the rows |

With Corners first and Two rows a corner mark is never in the middle of
its cell, where the 5 stands on the 3×3 and the centre marks go, and no
corner mark moves when a centre mark comes or goes. With 3×3 the board is
drawn exactly as before the choice came (`tests/keepCorners.test.ts` pins
its markup and its picture to main's). The hint geometry keeps its heads
and dots off every place of a cell whose corner marks stand round the edge
or in rows (`digitShown`), as it did beside centre marks. The frame and
the light of a held digit's pencil marks are drawn in all three
(`markFrame` in the rows, the edge's own frame round the edge).

The choice took the place of the switch **Corner marks keep their place**
(`keepCorners`, below, which drew the two rows only beside centre marks):
the stored settings' version 3 reads a player who had it on as Two rows,
and anyone else as 3×3, so no board changes on the day but a Two rows
player's cells of corner marks alone, which now stand in their rows as
the player asked.

In Settings the choice is a row of three equal buttons in the Pencil
marks card, by the New game menu's hand ([new-game.md](new-game.md#one-hand)):
each holds a small cell drawn by the board's own `renderMarks`, with the
corner marks 1, 3, 5 and 8 alone (where the three differ; beside a centre
line 3×3 and Corners first look alike), and its name, "3×3", "Corners
first", "Two rows". Each is 44 px or more under a finger, one radius and
one edge; the chosen one wears a heavier edge in the text's own ink, never
a colour alone and never a size of its own, and says so with
`aria-pressed`, as the theme's choice does; Tab reaches each, Enter and
Space choose. One quiet line under the name says what the three do. The
picture a player shares draws by the same choice (`cornerStyle` in
`positionSvg`).

**Tests.** `tests/cornerStyle.test.ts`: the rule for the three choices;
every set of corner marks (511) drawn by the board alone and beside four
centre sets in each choice, at its places, with Corners first and Two
rows never in the middle and the same with the centre marks gone (3×3
puts the 5 in the middle in 256 of them, as it did); the places a hint's
heads keep off; a cell a hint marks on the 3×3 grid in every choice, on
the board and in its picture; the choice in Settings, its three options
and their drawings. `tests/keepCorners.test.ts`: Two rows in detail, the
stored switch read as the choice, the words in five languages.
`tests/boardImage.test.ts`: the picture in each choice as the board draws
it. `tests/e2e/cornerStyle.spec.ts`: the choice in a browser, by keys,
kept across a reload; the board in each choice, a hint over a cell in
each drawing the 3×3, and the shared picture following the choice.

## Two rows (until 19 December 2026, "Corner marks keep their place")

The owner's decision of 10 December 2026, from a player's request: a
setting, off by default, in Settings under Pencil marks (`keepCorners`
in `src/state/settings.ts`, now the choice Two rows). Off, nothing changed.
On, a cell with both corner and centre marks drew its corner marks in two
rows, each at one spot of its own, by digit: 1 2 3 4 5 along the top and
6 7 8 9 along the bottom, with the centre marks between them, the line
exactly as it is with the setting off. While the cell holds both kinds of
marks, no corner mark moves when a corner or centre mark comes or goes;
the line centres itself on what it holds. Until 19 December 2026, when a
cell with corner marks alone got its first centre mark, or lost its last,
its corner marks moved once, between the 3×3 grid and these spots; with
Two rows they now stand there alone too. Below, "the setting on" is Two
rows, and "off" 3×3.

```
 1  2  3  4  5     top row, baseline 27, at 14, 32, 50, 68 and 86
    centre         the line as with the setting off: 26 at 58 up to four digits, from five smaller at 57
 6   7   8   9     bottom row, baseline 93, at 15, 38.5, 61.5 and 85
```

**Two rows (14 December 2026).** The first layout, live from 10 to 14
December, was a small 3×3 keypad: the corner marks at 15 in three rows and
the line shrunk to 20 under the middle row. A player found the marks too
small, and hard to tell from centre marks. The owner chose this one from a
mock-up of four (the edge layout, the keypad, two rows, and a ring with
the 5 beside the 4): the corner marks at 19, close to the edge's 21 (the
grid's are 23), weight 600, 700 when lit, and the centre line untouched,
`LINE_SIZE` 26 at `LINE_Y` up to four digits and `longLineSize` at
`LONG_LINE_Y` from five (22 for five and six, then 20.9, 18.8 and 17.1),
as it stands between the edge's marks. A short line is 1.37 times the
corner marks, so a corner mark above or below it still reads as a corner
mark. The rows stand above and below the line, which has the cell's whole
width whatever corner marks the cell holds.

**Why 19.** Five digits across stand 18 apart. In the widest digits the
board's typefaces draw (DejaVu Sans bold, the 4's ink 0.62 em across) that
leaves 7.0 between one digit's ink and the next at 19, and a lit digit's
frame 3.2 from the next digit. A board unit is 0.31 device pixels on the
smallest board the app draws, so 3.2 is one pixel: at 19 no mark or frame
shares a pixel with another on any board, in either font set (measured,
below). At 20, measured the same way on 14 December, a lit digit's frame
and the next digit shared a pixel on both of the smallest boards in DejaVu
Sans; at the edge's 21 the frame would stand 1.7 from the next digit.

**Frames.** A lit corner mark's frame is 0.86 em across (the edge's is
0.95) and 0.93 em tall from 0.83 em above the baseline (`markFrame`), rx
4.5, stroke 1.6: 16.3 by 17.7 round a digit whose ink is at most 11.7 by
14.2. Digits have no descenders, so it keeps 0.10 em below the baseline
where the edge's keep 0.24, and the digit stands in the middle of its
frame: 0.8 clear above and below it inside the stroke, 1.5 at its sides,
and twice that to the next digit. A lit centre mark is framed in the line
as everywhere (CentreLine, 1.05 em tall).

**Measured.** The unit test's model, in DejaVu Sans's metrics (0.636 em
across, 0.696 bold, a digit's ink taken as 0.634 em across and 0.75 tall,
a little over the widest drawn), for every centre set (all 511) beside
all nine corner marks, every lit digit, frames on and off: a lit digit's
frame 3.0 from the next digit, the rows and the line 6.4 apart at their
closest (two frames), every corner mark 6.7 inside the cell and a lit
one's frame 4.3. In the browser, on the real board in Chromium (14
December 2026): every run of consecutive centre digits (45 lines, one to
nine digits) beside all nine corner marks, nothing lit and each digit lit
in turn, frames on, in the five board typefaces at 320 px, a 320 px
screen zoomed to 200% (160 px at two device pixels to the pixel), a Pixel
7 and 1280 by 800: 9,800 cell states in each font set, the default (Inter
for the sans faces) and the CI's (`tests/e2e/ci-fonts.conf`: DejaVu
Sans). The ink of each digit measured on a canvas in its own font, and a
frame with its stroke, the closest any two things come, in board units:

| | default fonts | CI fonts |
| --- | --- | --- |
| a corner digit's ink and the next one's | 7.26 | 6.98 |
| a lit corner digit's frame and the next digit's ink | 3.53 | 3.17 |
| a lit corner digit's frame, inside its stroke, and its own digit | 0.81 | 0.81 |
| the rows and the line, frames and all (closest: a corner mark's frame and the line's) | 6.44 | 6.44 |
| a corner digit's ink and the cell's edge | 6.71 | 6.71 |
| a lit corner digit's frame and the cell's edge | 4.30 | 4.30 |

A board unit is 0.33 device pixels on a 320 px phone at one device pixel
to the CSS pixel, 0.31 on a 320 px screen zoomed to 200%, 0.70 at 1280 px
and 1.13 on a Pixel 7. Drawn alone and compared pixel by pixel (each mark
and frame's own ink, a channel off by more than 24), two marks or frames
of seven full cells, every digit lit in turn, are at least this many
device pixels apart (2: one clean pixel between them; 1: side by side, no
pixel shared), the same in both font sets but where two figures are given
(default, CI):

| | 320 px, 1x | 160 px, 2x | 360 px, 3x | Pixel 7 | 1280 px |
| --- | --- | --- | --- | --- | --- |
| two corner digits | 3 | 2 | 6 or more | 6 or more | 5 |
| a lit corner digit's frame and another corner digit | 1 | 1 | 4 | 4 | 3, 2 |
| a corner digit or its frame and the line or its frame | 2 | 2 | 6 or more | 6 or more | 5 |

Known, and left:

- On the two smallest boards (a 320 px screen at one device pixel to the
  pixel, zoomed to 200% or not) a lit corner digit's frame and the next
  digit of a full row stand side by side with no clean pixel between
  them: five across leave 3.2 units there, one pixel. Every phone in use
  draws two device pixels or more to the pixel, and has clean pixels
  between them all.
- A line of nine with a digit lit is wider than its cell in the widest
  fonts (below), so in DejaVu Sans it comes within 1.5 units, one device
  pixel on the smallest boards, of the ring's side in the next cell: the
  whole ring's side and a kept cell's stand on the same line, so with the
  setting on as off.
- The line is the setting-off line, so its known reach is unchanged: a
  line of nine with a digit lit and its room either side is wider than
  the cell in the widest fonts (measured: 3.8 past the cell's edge in
  DejaVu Sans, 0.6 in Inter), with the setting on as off.
- A lit digit's frame at the 1, the 5 or along the bottom row comes under
  the border of a selected cell (drawn 0.5 to 5.5 in from the cell's
  edge) by 0.5 at the sides and 1.2 at the bottom; the edge layout's
  bottom frames by 3.3.

**The ring of a cell with two candidates.** The rows are the edge
layout's kind, close to the cell's edge, so they cannot stand inside the
dashed ring "Highlight cells with two candidates" draws (its line 7 in
from the cell's sides, its stroke 3.5): drawn whole, the 1, the 5 and
the 6 stood on its corners, the bottom row's ink reached 2 into its
stroke, and a lit 6's or 9's frame crossed it by 6. A centre pair with
Snyder corner marks is exactly the cell that is ringed, so since 15
December 2026 a kept cell wears the ring's two sides alone
(`keptRingSide`, `src/content/pencilLayout.ts`): each a bracket round
the centre line, down the ring's own line from 36 to 70 with its ends
turned in by 6, in the pair's two colours as ever, the same stroke and
dashes, three dashes to a side. Its stroke is 4.5 units or more from a
lit corner mark's frame in either row, 6.9 from the rows' ink and 14
from the line and its frame. In the browser, both font sets, each side
drawn alone and compared with every mark and frame of its cell, every
digit lit in turn: a clean device pixel or more between them on the two
smallest boards, 6 pixels on a phone at three to the pixel and 4 at a
desk. A cell that is not kept (the pair alone, corner marks alone, auto
candidates) wears the whole ring as before, and with the setting off
every ring is drawn as it was, to the byte.

**Tests.** `tests/keepCorners.test.ts`: the rule; each digit's spot the
same whatever else the cell holds (the board drawn with every cell
holding a different pair of sets), the nine spots as the owner approved
them, each row centred and evenly spread; the line in every cell the very
text the cell draws with the setting off; every box apart from every
other for every centre set (all 511), every lit digit, frames on and off,
bivalue weight, in DejaVu Sans's metrics (a cell with fewer corner marks
draws a subset of the same boxes, each at its own spot): a frame 3 from
the next digit, the rows 6.4 from the line, every corner mark and frame
inside the cell, and a ringed cell's two sides clear of both rows, their
frames and the line (the whole ring would be crossed); the board's
markup of a ringed kept cell, its two sides, beside a cell that keeps
the whole ring;
the size the most that fits (a size up, under 2.5 from the next digit),
the frame closer to its own digit than to the next and centred on it; a
short line at least 1.36 times the corner marks; the picture likewise; a
cell a hint marks drawn the same with the setting on and off, on the
board and in its picture; the board's markup and the picture with the
setting off byte for byte what main drew before the setting came
(80bf07c); a report and a position link the same either way; the
glossary, the help and the switch's own hint saying two rows in each
language; the setting off by default, off for settings stored before it,
and kept. `tests/boardImage.test.ts`: the picture lays a kept cell out as
the board does, its line the setting-off picture's. `tests/e2e/keepCorners.spec.ts`:
the switch in Settings, corner marks added and taken out beside centre
marks without the others moving, 1 to 5 along the top and 6 to 9 along
the bottom, the line where and as large as with the setting off, off
again drawn as before; two full cells' ink and frames measured in the
browser's own fonts, every digit lit in turn, at least 3.1 apart; on a
320 px board at one device pixel to the pixel, the same screen zoomed to
200%, a 360 px phone at three and a desk at 1280 by 800, each mark and
frame of seven full cells drawn alone, every digit lit in turn, the
two-candidate rings on and three of the cells ringed: no pixel
shared anywhere, a clean pixel between any two but a frame and the next
digit on the two smallest, the ring's sides included, and two clean
pixels or more on the phone; and
a corner 5 above a line of 37, and a 5 and an 8 by a line of 2, as the
screen draws them at four device pixels to the pixel: each one's ink,
over its digits' height in its own font, at least 1.3 times under the
line's (1.33 to 1.36 measured), and clear of the line by 26 device pixels
or more.

**Off, pixel for pixel.** With every change to the kept layout, the
board with the setting off is screenshotted in main's build and in the
new one and every pixel compared. For the keypad (10 and 11 December,
against 80bf07c): the setting unset (every player until they touch it)
and stored as off, one board of every layout (both layers in 21
combinations, corner marks alone, centre marks alone, a line and a list,
colours), at 320 px, 160 px zoomed to 200%, a Pixel 7, 1280 by 800 and
2560 by 1440, light, dark and Christmas, Classic and Serif, frames on and
off, nothing lit and 5 or 8 lit, the two-candidate rings on, in both font
sets: 480 pairs on 11 December 2026, none differing by a pixel (and 1,152
of three boards on 10 December). A control with the setting on differed
in all of its 120, so the comparison sees a change. For the two rows, and
the edit row and Hide marks built with them (14 December, against
f4e4314): three boards (both layers in a spread of sets, every run of
centre digits beside all nine corner marks, and one of every layout, with
colours), the settings unset, stored as off, and with frames off and the
two-candidate rings on, dark and light, nothing lit and 5 lit, at 320
px, 160 px zoomed to 200%, a Pixel 7 and 1280 by 800, in both font sets:
288 pairs, none differing by a pixel (a toast, which stands over a small
screen's board for a moment, kept out of the picture), and the control
with the setting on differing in all 16. The server-rendered markup of
three boards, and their pictures, are pinned to main's in
`tests/keepCorners.test.ts`, and held through the change to two rows.

**What is sent.** Nothing more. The setting is kept with the other
settings on the device. A report from "Looks wrong?" carries the hint's
uniqueness and marks settings it was found under (how the marks are
read), not how they are drawn, and nothing else from it goes into the
e-mail (worker/feedback.ts); the play and share lines say nothing of how the
board is drawn; a position link carries the marks, which the recipient sees in
their own layout; the picture is made on the device and never sent. The
privacy page (src/content/privacy.ts) says all this already, so it is
unchanged; `tests/keepCorners.test.ts` holds a report's board and hint and
a position link the same with the setting on and off.

## Seven or more corner marks beside centre marks

With the setting off, the edge had eight places: the four corners, the
middle of the top and of the bottom, and the middle of the left and of
the right side. The last two are where the centre line runs. A cell with
seven or more corner marks put the seventh and eighth either side of the
line, and a line of four digits or more ran into them: measured in the
browser, in the board's units, 5 to 10 of ink over ink in Inter (4.3 px
on a Pixel 7) and 6 to 10.6 in DejaVu Sans, for every count from four
centre marks to nine; a line of three stood 1.3 clear in Inter and
touched in DejaVu Sans (0.1 over, with eight corner marks). A ninth
corner mark was not drawn at all. Up to six corner marks never met the
line (8.3 clear at the least).

Now (the owner's Job 6, 16 December 2026) the edge has six places, and
seven, eight or nine corner marks stand in two rows along the top and
the bottom, `'rows'` in `pencilLayout`: round the edge in digit order
still, as the Settings line and the glossary say, read along the top and
then along the bottom. They are a kept cell's two rows (`KEPT_TOP_Y`,
`KEPT_BOTTOM_Y`), its size (19) and its frames, so the line has the
cell's whole width whatever its length, and a ring for two candidates is
its two sides, as in a kept cell:

| Corner marks | Top row | Bottom row |
| --- | --- | --- |
| seven | four, at 15, 38.5, 61.5 and 85 | three, at 15, 50 and 85 |
| eight | four, the same | four, the same as the top |
| nine | five, at 14, 32, 50, 68 and 86 | four: a kept cell's nine spots exactly |

Nothing else changes: a cell of up to six corner marks is drawn, on the
board and in the picture, as it was before the setting came, and with the
setting on every cell is as it was.

Measured after, the closest two things of a cell come, for every count
of corner marks with every count of centre marks (ink to ink, in the
board's units; Inter, DejaVu Sans):

| Corner marks | Closest | What |
| --- | --- | --- |
| one to four | 8.8, 8.6 | a mark of the top row over a line of up to four |
| five and six | 8.6, 8.3 | the top's middle over the line |
| seven and eight | 11.6, 11.3 | a row over a line of up to four (12.9, 12.0 to 12.5 over a longer one) |
| nine | 7.5, 7.0 | two digits of the row of five |

With a digit lit and framed the least is 2.6 (the frame of the edge's
top middle over the frame of the same digit in a line of six); in the
rows, 3.6 and 3.2 from a frame to the next digit of a row of five, as in
a kept cell.

`tests/pencilLayout.test.ts` holds the rule for every cell and, in the
widest digits, nothing over anything else for every count with every
count, frames and all; `tests/keepCorners.test.ts` the rows as the board
and the picture draw them, and a cell of up to six as main drew it;
`tests/e2e/edgeMarks.spec.ts` measures the boxes in the browser, at a
360 px phone's cell and at a desk's.

Still as it was: the bottom row of the edge's six, at 92, reaches 1 unit
into the ring of a cell with two candidates.
