# Pencil marks: how a cell's marks are laid out

One rule lays out a cell's own pencil marks, on the board
(`src/ui/Grid.tsx`, renderMarks) and in the picture of it a player shares
(`src/content/boardSvg.ts`, given the marks by `src/content/boardImage.ts`):
`src/content/pencilLayout.ts`, whose `pencilLayout` both switch on. The
hint geometry reads the same rule to keep its heads and dots off what a
cell shows (`digitShown`). All sizes and places here are in the board's
units: a cell is 100.

| The cell holds | Drawn |
| --- | --- |
| corner marks alone | each digit at its place on the 3×3 grid (23, a little bold) |
| up to four centre marks alone | a line in the middle (26) |
| five or more centre marks alone | each digit at its place on the 3×3 grid, at a candidate's weight |
| both | the corner marks round the edge in digit order (21), the centre marks a line in the middle; or, with **Corner marks keep their place** on, each corner mark at its digit's own spot and the line under the middle row (below) |
| a hint marks the cell | both layers and the hint's digits on the 3×3 grid |

With auto candidates on, the board draws the engine's candidates on the
3×3 grid instead, and none of this applies.

## Corner marks keep their place

The owner's decision of 10 December 2026, from a player's request: a
setting, off by default, in Settings beside "Frame highlighted pencil
marks" (`keepCorners` in `src/state/settings.ts`). Off, nothing changes.
On, a cell with both corner and centre marks keeps each corner mark at one
spot of its own, by digit. While the cell holds both kinds of marks, no
corner mark moves when a corner or centre mark comes or goes; the line
centres itself on what it holds, and is set smaller from seven digits.
When a cell with corner marks alone gets its first centre mark, or loses
its last, its corner marks move once, between the 3×3 grid (23, rows at
30, 58 and 86) and these spots: the switch's help says so.

```
 1   2   3      row 1, baseline 22.7
 4   5   6      row 2, baseline 41.2
   centre       the line, its digits' middle at 58.7
 7   8   9      row 3, baseline 87.7
```

The columns are the 3×3 grid's, 22, 50 and 78, so a corner mark does not
move sideways when the first centre mark comes. The corner marks are 15
(the edge's 21, the grid's 23), weight 600, 700 when lit; the line is up
to 20. So the corner marks are drawn well under the line, 1 to 1.33: a
corner 5 above a short line, or a 2, 5 and 8 above and below it, reads as
corner marks and not as a second line of centre marks (the review of 11
December 2026; at 17.5 beside a line of 22 they did not).

**Why 4 and 6 are not beside the line.** In the edge layout the middle
corner marks stand either side of the line. A kept 4 or 6 is there in any
cell that has one, and the room between them, a lit one's frame and all,
is about 40 units: a line of four centre marks would have to be set at
about 13, and one of nine at about 6, to fit. So 4, 5 and 6 make a row of
their own above the line. The 5 sits between them, directly above the
line, at their size. The owner's choice was a small spot of its own for
the 5 above the line, with the line giving way only in a cell that has a
corner 5; with 4 and 6 in that row the line has the same room in every
cell, every kept corner mark is small beside the line, and nothing moves
when a corner 5 comes or goes either. This departs from the owner's
choice, and is his to confirm.

**The line.** Up to six digits, 20 (a line of up to four is 26 alone or
in the edge layout). From seven, the size at which its widest digits
(0.66 em each) and a lit digit's room (3 either side, when frames are
on) span no more than 88: 17.7 for seven, 15.5 for eight, 13.8 for nine.
Its baseline is 58.7 + 0.37 × its size, so its digits' middle stays where
it is at every size.

**Frames.** Digits have no descenders, so a kept cell's frames keep 0.12
em below the baseline where the edge's and the line's elsewhere keep
0.24: 0.95 em across and 0.93 em tall from 0.81 em above the baseline
(`KEPT_FRAME_EM`, `markFrame`), rx 4.5, stroke 1.6. A lit centre mark is
framed in the line as everywhere (CentreLine), with the same 0.93 em in a
kept cell, which passes it. The digit sits in the middle of its frame, and
the rows have the room to stand apart.

**Measured.** The unit test's model, in DejaVu Sans's metrics (the widest
digits the board draws here: 0.636 em across, 0.696 bold, 0.75 em tall),
for every centre set (all 511) beside all nine corner marks, every lit
digit, frames on and off: any two boxes at least 4.65 apart, two frames
5.30, every frame at least 0.99 inside a ringed cell's ring (its rounded
corners as drawn) and 3 inside the cell. In the browser, on the real
board in Chromium (11 December 2026): every run of consecutive centre
digits beside all nine corner marks in the five board typefaces at 320
px, a Pixel 7 and 1280 by 800; every pair, in ringed cells, at 320 px and
on a Pixel 7; every one of the 511 centre sets on a Pixel 7; each digit
lit in turn, frames on; 12,580 cell states in each font set, the default
(Inter for the sans faces) and the CI's (`tests/e2e/ci-fonts.conf`:
DejaVu Sans), with every corner mark at its spot, every frame round its
own digit and every lit digit lit. The ink of each digit measured on a
canvas in its own font, and a frame with its stroke, the closest any two
things come, in board units:

| | default fonts | CI fonts |
| --- | --- | --- |
| a digit's ink and another's | 7.25 | 7.10 |
| a frame and another digit's ink | 4.80 | 4.72 |
| a lit digit's two frames (corner mark and line) | 5.30 | 5.30 |
| anything and the ring of a cell with two candidates (8.75 in from the edge) | 0.95 | 0.95 |
| anything and the cell's edge (a lit digit's frame at the end of a line of nine) | 6.9 | 5.6 |

A board unit is 0.33 device pixels on a 320 px phone at one device pixel
to the CSS pixel, 0.31 on a 320 px screen zoomed to 200%, 0.70 at 1280 px
and 1.13 on a Pixel 7. Drawn alone and compared pixel by pixel (each mark
and frame's own ink, a channel off by more than 24), two marks or frames
of a kept cell are at least this many device pixels apart (2: one clean
pixel between them):

| | 320 px, 1x | Pixel 7 | 360 px, 3x | 1280 px |
| --- | --- | --- | --- | --- |
| two marks, or a mark and a frame | 2 | 5 | 5 | 3 |
| a mark or frame and the ring | 0 | 1 | 1 | 1 |

Known, and left: on a 320 px screen zoomed to 200% (the smallest board
there is, 0.31 device pixels to the unit) a lit top-row digit's frame and
the digit below it can touch (1 pixel apart); and at 320 px a lit top- or
bottom-row frame inside a ringed cell is drawn on the ring's own pixels,
though it stays a unit inside it. Clearing the ring by a pixel there would
take 6 more units of the cell's height, and every mark smaller. Off, the
3×3 grid's and the edge's frames cross the ring outright (the edge's
bottom frame reaches 97.8, the grid's 92.8, where the ring's inside is at
91.25).

**Tests.** `tests/keepCorners.test.ts`: the rule; each digit's spot and
the line's place the same whatever else the cell holds (the board drawn
with every cell holding a different pair of sets), the columns the 3×3
grid's; every box apart from every other by at least 4.5, two frames by
5, for every centre set (all 511), every lit digit, frames on and off,
bivalue weight, in DejaVu Sans's metrics (a cell with fewer corner marks
draws a subset of the same boxes, each at its own spot), and every box
and frame inside a ringed cell's ring; the line at least 1.3 times the
corner marks; the picture likewise; a cell a hint marks drawn the same
with the setting on and off, on the board and in its picture; the board's
markup and the picture with the setting off byte for byte what main drew
before it (80bf07c); a report and a position link the same either way;
the glossary and the help naming the switch by its label in each
language; the setting off by default, off for settings stored before it,
and kept. `tests/boardImage.test.ts`: the picture lays a kept cell out as
the board does. `tests/e2e/keepCorners.spec.ts`: the switch in Settings,
corner marks added and taken out beside centre marks without the others
moving, off again drawn as before; a full cell's ink and frames measured
in the browser's own fonts, at least 4 apart; and, on a 320 px board at
one device pixel to the pixel, each mark and frame of seven full cells
drawn alone, every digit lit in turn, with a clean pixel between any two;
and a corner 5 above a line of 37, and a 5 and an 8 by a line of 2, as
the screen draws them at four device pixels to the pixel: each one's ink,
over its digits' height in its own font, at least 1.28 times under the
line's (1.29 to 1.34 measured; 1.25 or 1.26 at the sizes before), and
clear of the line by more than a clean pixel.

**Off, pixel for pixel.** With every change to the kept layout, the
board with the setting off was screenshotted in main's build (80bf07c)
and in this one, the setting unset (every player until they touch it)
and stored as off, and every pixel compared: one board of every layout
(both layers in 21 combinations, corner marks alone, centre marks alone,
a line and a list, colours), at 320 px, 160 px zoomed to 200%, a Pixel 7,
1280 by 800 and 2560 by 1440, light, dark and Christmas, Classic and
Serif, frames on and off, nothing lit and 5 or 8 lit, the two-candidate
rings on, in both font sets: 480 pairs on 11 December 2026, none
differing by a pixel (and 1,152 of three boards on 10 December). A
control with the setting on differed in all of its 120, so the
comparison sees a change. The server-rendered markup of three boards,
and their pictures, are pinned to main's in `tests/keepCorners.test.ts`.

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

## Known: the edge layout with seven or eight corner marks

Off, a cell with seven or more corner marks puts the seventh and eighth
either side of the centre line, and a line of four or more digits runs
into them: measured in Inter, up to 10 units of ink over ink (4.3 px on a
Pixel 7), 11 with a digit lit, and a lit digit's frame up to 19 over
another digit. A ninth corner mark is not drawn (eight places round the edge;
docs/candidates-2026-11.md). The bottom row of the edge layout, at 92,
also reaches 1 unit into the ring of a cell with two candidates. The
setting has none of these; off, they stay as they were, by the owner's
rule that the default changes nothing.
