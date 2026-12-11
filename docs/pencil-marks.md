# Pencil marks: how a cell's marks are laid out

One rule lays out a cell's own pencil marks, on the board
(`src/ui/Grid.tsx`, renderMarks) and in the picture of it a player shares
(`src/content/boardSvg.ts`, given the marks by `src/content/boardImage.ts`):
`src/content/pencilLayout.ts`. The hint geometry reads the same rule to
keep its heads and dots off what a cell shows (`digitShown`). All sizes
and places here are in the board's units: a cell is 100.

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
spot of its own, by digit, so no mark moves when another is added or
taken out:

```
 1   2   3      row 1, baseline 22.9
 4   5   6      row 2, baseline 42.5
   centre       the line, its digits' middle at 59.4
 7   8   9      row 3, baseline 90
```

The columns are the edge layout's, 21, 50 and 79. The corner marks are
17.5 (the edge's 21, the grid's 23), weight 600, 700 when lit.

**Why 4 and 6 are not beside the line.** In the edge layout the middle
corner marks stand either side of the line. A kept 4 or 6 is there in any
cell that has one, and the room between them, a lit one's frame and all,
is about 40 units: a line of four centre marks would have to be set at
about 13, and one of nine at about 6, to fit. So 4, 5 and 6 make a row of their own above
the line. The 5 sits between them, directly above the line, at their size:
the owner's choice was a small spot of its own above the line, with the
line giving way only in a cell that has a corner 5, but with 4 and 6 in
that row the line has the same room in every cell, and a 5 the size of its
neighbours reads as one of the row. Nothing moves when a corner 5 comes or
goes either.

**The line.** Up to five digits, 22 (a line of up to four is 26 alone
or in the edge layout).
From six, the size at which its widest digits (0.66 em each) and a lit
digit's room (3 either side, when frames are on) span no more than 88: 20.7
for six, 17.7 for seven, 15.5 for eight, 13.8 for nine. Its baseline is
59.4 + 0.37 × its size, so its digits' middle stays where it is at every
size.

**Frames.** A lit corner mark's frame has the house proportions, 0.95 em
across and 1.05 em tall from 0.81 em above the baseline (the edge's 20 by
22 at 21), rx 4.5, stroke 1.6 (`markFrame`). A lit centre mark is framed in
the line as everywhere (CentreLine).

**Measured**, on the real board in Chromium, for every centre line of
consecutive digits (one to nine) beside all nine corner marks and the
cells of fewer, each digit lit in turn, frames on, in the five board
typefaces, at 320 px, a Pixel 7 (412 px) and 1280 by 800, with the
default fonts (Inter for the sans faces) and with the CI's
(`tests/e2e/ci-fonts.conf`: DejaVu Sans, the widest digits of any face
the board draws here). The ink of each digit is measured on a canvas in
the same font; a frame counts with its stroke. The closest any two
things come, in board units:

| | default fonts | CI fonts |
| --- | --- | --- |
| a digit's ink and another's | 6.47 | 6.30 |
| a frame and another digit's ink | 1.65 | 1.56 |
| a lit digit's two frames (corner mark and line) | 1.40 | 1.40 |
| a digit and the ring of a cell with two candidates (8.75 in from the edge) | 0.99 | 0.99 |
| a line's ink and the cell's edge | 8.0 | 7.7 |

Serif, Mono and Hand come out wider apart (a frame and a digit 2.9 or
more). 1.40 units is 0.47 CSS px at 320 px, 0.61 on a Pixel 7 and 0.99 at
1280 px; a frame's 1.6 is drawn whole either side. The line's own frame
beside the line's own digits, 0.38 to 0.83, is the line's design and the
same in every layout.

**Tests.** `tests/keepCorners.test.ts`: the rule; each digit's spot and
the line's place the same whatever else the cell holds (the board drawn
with every cell holding a different pair of sets); every box apart from
every other by at least 1 for every centre set (all 511), every lit digit,
frames on and off, bivalue weight, in DejaVu Sans's metrics (a cell with
fewer corner marks draws a subset of the same boxes, each at its own
spot); the picture likewise; the board's markup and the picture with the
setting off byte for byte what main drew before it (80bf07c); a report
and a position link the same either way; the setting off by default,
off for settings stored before it, and kept.
`tests/boardImage.test.ts`: the picture lays a kept cell out as the board
does. `tests/e2e/keepCorners.spec.ts`: the switch in Settings, corner
marks added and taken out beside centre marks without the others moving,
off again drawn as before, and a full cell's ink and frames measured in
the browser's own fonts.

**Off, pixel for pixel.** Before it was committed, the board with the
setting off was screenshotted in main's build (80bf07c) and in this one,
the setting unset (every player until they touch it) and stored as off,
and every pixel compared: three boards of both layers (every combination
of a spread of masks; all nine corner marks beside every centre line; a
cell of each layout, a pair among them), at 320 px, a Pixel 7 and 1280 by
800, light and dark, Classic and Serif, nothing lit and 5 or 8 lit,
frames on and off, the two-candidate rings on, in both font sets: 1,152
pairs, none differing by a pixel. A control run on a Pixel 7 with the
setting on in this build's shots differed in every one of its 48, so
the comparison sees a change.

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
