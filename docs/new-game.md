# The New game menu

The owner's decision of December 2026: "The New menu is not so pretty now.
Just a random list. Can this get a natural facelift that is easier to
read?" The dialog (`NewGameDialog`, `src/ui/Dialogs.tsx`) was one flat
list: the game kept aside, Daily, Advent, Surprise me, seven level rows,
Custom, and a heading over the scan's two buttons. It is now four parts
under small headings, read from top to bottom, each a region named by its
heading (an `h4`; the dialog's title is the `h3`):

| Part | What it holds |
| --- | --- |
| Today | "Back to your game in progress", first, when a game is kept aside; the daily and, in its season, the advent calendar: two cards side by side, each its name and one short line over its drawing |
| Pick a level | Surprise me, a small button in the heading's row, and its line; HoDoKu's five levels in one list, Beginner under Easy and Nightmare under Extreme, each row tagged with whose it is, "HoDoKu" or "sudokUI"; one line on where sudokUI's two lie |
| Aim for a rating | A level, a rating on a dial, and Find a puzzle; the ⓘ in its heading opens a chart of where each level's ratings lie |
| Your own puzzle | Four tiles, each an icon and a name: Type it in, Paste, Photo or file, Camera; one line on what becomes of a puzzle brought in |

The owner looked at the first screenshots (December 2026) and asked for
four things, which the sections below answer where they apply: "You can
make the buttons a little less tall, and it is OK for some of the text to
go over the icon underneath. Its just background"; "Similarily to the
"sudokUI" marking on Beginner and nightmare, You can add "HoDoKu" to the
others"; "you dont need all the text in the boxes either"; and, above the
rest, "A beatufiul layout in the New section where a UX Designer would get
a resting heart rate lookng at it" ([One hand](#one-hand)).

## Today

`calendarOffer(date)` (`src/content/season.ts`) says what the calendar is
on a day, and the menu asks nothing else: `soon` from 1 to 30 November
(the calendar is there, every door locked), `open` from 1 to 31 December,
nothing from 1 January to 31 October. Out of season the daily's button
has the row to itself (`.today-cards.alone`), a wide button with its
words at the left and its calendar whole at the right.

A card says its name and one short line: "Daily puzzle", "The same board
for everyone today"; "Advent calendar", "A door a day until Christmas
Eve", and in November "Its doors open on 1 December". What the cards said
before and no longer say is told where the player meets it next:

| No longer on the card | Told |
| --- | --- |
| One shared puzzle a day | The daily's own dialog, at its head: "Daily puzzle for 15 December 2026. Everyone gets this same board today" |
| The doors run from 1 to 24 December, each a little harder, the same for everyone | The calendar's dialog, its first lines: "A door a day from 1 to 24 December, the same puzzle for everyone. Door 1 is very easy, and each door is a little harder than the one before; the last ones are a good Medium." |
| In November, that there is a door a day until Christmas Eve | The calendar's dialog, the same lines, over its 24 locked doors, each with the day it opens |

### The drawings

Each button lies over a drawing of the app's own (`src/ui/TodayArt.tsx`:
inline SVG in the button's inks, no image from outside, `aria-hidden`):

- The daily: a calendar with the day on it, the month in its band in the
  player's language (DEC, DES, DIC), in the look's accent. Three ways: a
  tear-off `leaf` with a lifted corner, a `wall` calendar on its nail with
  the week's seven days under the date and today's filled, a `pad` with
  the leaves to come behind it.
- The calendar: a Christmas motif across the whole button, three ways
  (`firs` in falling snow, a string of `lights`, `flakes` of snow), and in
  front of it the day's door: door n with its number on n December; in
  November the first door with a padlock and the day it opens, 1 and the
  month; from 25 to 31 December, when every door is open and none is the
  day's, a door with a star. The button wears pine, holly berry, candle
  gold and snow in every look, deeper on the light grounds.

The day chooses the drawing, never chance: `artOf(arts, date, shift)`
counts the whole days since 1 January 1970 through the round of three, so
each day draws the one after yesterday's, a day always looks the same, two
openings on a day are the same picture, and a test names the day it means
(15 December 2026 is the leaf and the lights, 16 the wall and the flakes,
17 the pad and the firs). The calendar's round starts one step on
(`shift` 1), so the two buttons do not turn in step.

### A card and its drawing

A card is as high as its words and no higher (12 px of padding, a name of
15 px and a line of 13 px; 72 px at the least): the drawing is its
background, and no band is kept empty for it. Before, a card kept 58 px
at its foot for the drawing and was 140 px at the least:

| Width | Before (en, nb, es) | After (en, nb, es) |
| --- | --- | --- |
| 360 px | 204, 187, 222 | 106, 106, 106 |
| 375 px | 187, 187, 204 | 86, 86, 106 |
| 390 and 393 px | 187, 169, 204 | 86, 86, 106 |
| 412 px | 167, 167, 204 | 86, 86, 106 |
| 430 px | 167, 167, 187 | 86, 86, 106 |
| 1280 px | 140, 140, 160 | 86, 86, 106 |
| the daily alone, 360 px | 106, 106, 106 | 86, 72, 86 |
| the daily alone, 390 px and wider | 104, 104, 104 | 72, 72, 72 |

(Measured in the phone's own typeface. 72 px is a name and one line,
86 px a line of two rows, 106 px a name of two rows as well: "Advent
calendar" at 360 px, "Calendario de adviento" everywhere.) The whole menu
is 1594 px high at 360 px in English, where it was 1820, and 1484 px on a
412 px phone, where it was 1659.

There are two compositions, and the width of the card chooses:

- **A narrow card** (the two side by side on a phone, 144 px wide at
  360 px and 179 px at 430 px): the words at the top left, across the
  card, and the drawing off
  the lower right corner, cut by the card's edge. The words may lie over
  it, so there it is a watermark: fainter as a whole (the daily's
  calendar at 0.34, the door at 0.65 of its own faded inks) and fainter
  still the nearer it comes to the words (a mask, `--art-fade`, from an
  eighth of its strength at its upper left to the whole at its lower
  right). The words wear a soft edge of the card's own ground
  (`text-shadow`), so a stroke of the drawing never touches a letter.
- **A wide card** (the daily alone; either card from 600 px, where the
  two are 246 px each; either card under 340 px, where they stand one
  under the other): the words at the left, in the middle of the card's
  height, and the drawing whole at the right, 64 px (the door 48 by
  60 px), clear of them and unmasked. Alone on a laptop the card is one
  row of 72 px across the dialog, its words at one end and its calendar
  at the other, with the card's wash of colour between them.

The drawings' inks are faded in themselves (the motif at 0.3, the door's
parts at 0.38 on the dark grounds and 0.5 on the light), and the words
are the look's `--text`: on every point of a card and its drawing they
stand at 4.5:1 or better, in every look and for every drawing of the
round, measured on the drawn card without its words by
`tests/e2e/newGame.spec.ts` (the soft edge is not counted: it only adds).
The door stands on a ground of its own, so the motif never shows through
it.

## Pick a level

One list (`ul.level-rows`), a row a level: a dot in the level's colour
(the top bar's badge colours; in the light looks the gauge's mid tones),
the name, the range at the right, and under the name the one line the
rows always had (`levelDescription`: what the level asks, then the
techniques behind it; a player without uniqueness is not promised unique
rectangles).

Beginner and Nightmare are sudokUI's own ranges inside HoDoKu's Easy and
Extreme, and are drawn so: each in a list inside its level's item, drawn
in from it (its dot under its level's name), joined to its level's dot by
a line that comes down and turns in. Their ranges are said alone there
("up to 400", "above 3000"), since the row above says the level.

### Whose a level is

Every row wears a tag after its name (`.level-tag`): "HoDoKu" on Easy,
Medium, Hard, Unfair and Extreme, "sudokUI" on Beginner and Nightmare.
One shape for both, a quiet pill in the muted ink at the label's size,
told apart by the word alone and never by a colour. The word is a name
and is not translated; a screen reader is not read the bare word but what
it means there (`.tag-said`, spoken and not seen: "HoDoKu's level",
"sudokUI's own range"; "HoDoKus nivå", "sudokUIs eget område"; "nivel de
HoDoKu", "rango propio de sudokUI"), so a row reads "Easy, HoDoKu's
level, up to 800, Relaxed: singles only". The line under the list says
only what the tags leave unsaid, where sudokUI's two lie: "Beginner and
Nightmare are sudokUI's own ranges inside HoDoKu's Easy and Extreme"
(it said "The five levels are HoDoKu's" first, which the tags now say).

Where the tag stands was decided by measuring the name, the tag and the
range of every row in the three languages (the tag is 56 px; the longest
names are Nybegynner, 91 px, and Principiante, 88 px; the longest range
"más de 3000", 90 px):

| Width | The five levels' rows | Beginner and Nightmare, drawn in |
| --- | --- | --- |
| 360 px | beside the name in every language (the least room left over: 30 px, Urettferdig) | beside the name, with 6 px (Nybegynner) to 38 px to spare |
| 390 px and wider | beside the name | beside the name |
| 320 px | beside the name, but under it for Vanskelig and Urettferdig | under the name |

A tag that has no room beside its name goes under it, at the name's left
edge, on a line of its own over the row's line of description; the range
and the dot stay on the name's line (`align-self: start`), so a crowded
row is a row with one line more and nothing in it moves sideways. A
wider typeface than the phone's own can crowd Beginner's and Nightmare's
rows at 360 px too (the test runner's is 10% wider): they fall back the
same way.

### Surprise me keeps the level secret

Surprise me picks any of the seven, as before, and now hides the
difficulty for that game alone. The game carries a mark of its own,
`GameInfo.secret` (`src/state/gameStore.ts`), put on it as it lands
(`keepSecret`), saved with the game (it is part of `info`), so a reload
keeps it, and kept by Restart, as a challenger's time is.

Everything that hides the difficulty asks one question,
`ratingHidden(hideRating, info)`: the player's setting, or the game's
mark (`useRatingHidden` in a component, `ratingHiddenNow` outside one). So
a marked game behaves exactly as one played with "Hide difficulty while
playing" on: the 🎲 in the top bar and in the help's legend, no rating
and no gauge, the address without the level and the score, no rating in
the Import dialog; solved, all is told. The dialog that shows while a
puzzle is being made names no level either ("Generating a surprise
puzzle"), nor does the notice when none was found.

In Settings the switch shows as on while the mark is. Switching it off
there clears the mark (`revealRating`) and writes the setting off: this
game's level and rating show, and the player's setting is as it was, off.
The next game, started in any other way, has no mark and shows its rating,
unless the player switched the setting on themselves; a player whose
setting is on already notices nothing new. The button's line says it:
"Surprise me: any level, kept secret. Switch off "Hide difficulty while
playing" in Settings to see it" (the same line is the button's
description for a screen reader, whole; for the eye its long Norwegian
word may break at a syllable on a narrow phone, `softHyphens`).

A marked game is counted as any new game is: `kindOf` reads nothing of
the mark, and nothing new is sent.

## Aim for a rating

The owner, December 2026: "a desired rating function that lets you set a
difficulty wish and rating (within say +-10 in rating or something to get
some generation buffer)", "an interactive way on the speedometer ... a
drag and drop function", and then: "Today you can have 700 rated HARD
game, and a 900 rated MEDIUM game", "make sure impossible combos are not
allowed", "We should not allow combinations outside 3 [standard
deviations] or something like that of ratings mapped to the difficulty.
but this is not a strict rule from me".

A level comes from the hardest technique a puzzle needs and the rating
from all the work in it, so the levels' ratings overlap, and level and
rating are two controls (`src/ui/AimForRating.tsx`).

### The measurement

Which pairs of level and rating exist was measured, not assumed.
`npx vite-node scripts/measure-ratings.ts` generates puzzles as the app's
generator makes them, rates each in full on every core, and writes
`src/content/ratingSpread.json`: for each level the puzzles fit to be
served for it (`fitForLevel`), a histogram in bins of 20, the lowest and
the highest rating and eleven percentiles. The sample of 15 December
2026, 100,000 puzzles, none the catalogue does not solve:

| Level | Puzzles | Share | Not fit | Lowest | 0.5% | 10% | Median | 90% | 99.5% | Highest | Allowed stretch |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 58856 | 58.9% | 103 | 184 | 200 | 222 | 322 | 412 | 498 | 592 | 200 to 500 |
| Medium | 12487 | 12.5% | 26 | 262 | 296 | 372 | 482 | 666 | 888 | 996 | 290 to 890 |
| Hard | 15127 | 15.1% | 1830 | 356 | 420 | 580 | 850 | 1278 | 1570 | 1600 | 420 to 1570 |
| Unfair | 4675 | 4.7% | 23 | 470 | 616 | 948 | 1424 | 1732 | 1798 | 1800 | 610 to 1800 |
| Extreme | 6871 | 6.9% | 2 | 1136 | 1806 | 1910 | 2644 | 4830 | 8234 | 10540 | 1800 to 4000+ |

A level's allowed stretch (`stretchOf`, `src/content/ratingSpread.ts`) is
its 0.5th to its 99.5th percentile, what three standard deviations either
way is for a bell curve but true to these skewed curves, rounded outward
to tens, never past what the level's definition allows (`LEVEL_MAX_SCORE`)
nor past the scale's end. So a Hard puzzle rated 700 can be asked for, and
a Medium one up to 890; a Medium rated 900 exists (the highest met was
996), but is rarer than one in two hundred Medium puzzles and is not
offered. `tests/ratingSpread.test.ts` pins the file's shape, that the
stretches derive from it, and these figures: a new measurement changes
the file, that test's last part and this table.

### The scale

One rating scale for the dial and the chart (`src/ui/aim.ts`), from the
lowest rating measured, 180, to 4000, whose end means "4000 or above"
(`AIM_TOP`, `src/engine/aim.ts`): about one Extreme puzzle in six is rated
past it, up to 10,000 and more, and they are asked for together.

It is logarithmic, decided from the spread. Half the generated puzzles
are rated 382 or less and three quarters 668 or less: on a linear scale
those are the first 5% and 13% of the dial and Easy's whole stretch 8% of
it; on a square-root scale 12% and 25%, Easy 16%. On the logarithmic
scale half the puzzles have the first quarter of the dial, and every
level's stretch between a quarter and two fifths of it (Easy 30%, Medium
36%, Hard 43%, Unfair 35%, Extreme 26%), so a level chosen always lights
a stretch wide enough to drag in. The price is the far end: ten points
are 2.8 degrees at 200 and a sixth of a degree at 3500, where the number
field and the keys set the tens.

### The controls

- **Level**: chips in a radio group, Any first, then the five levels with
  their dots. The chosen chip has a heavier edge in the text's ink, not a
  colour alone.
- **Rating**: a half-circle dial in the family of the top bar's gauge,
  three times its size. Its track is the whole scale in a neutral ink,
  with ticks at round ratings and the figures 200, 300, 500, 1000, 2000
  and "4000+". With a level chosen the dial lights that level's allowed
  stretch in the level's colour; with Any the whole scale is lit, neutral.
  The needle ends in a knob on the track.
- **By a pointer**: the knob is dragged (pointer events, the pointer
  captured), and a tap on the track moves the needle there. What takes
  hold of a pointer is a ring around the track, 52 units wide (44 px or
  more on every main phone), cut out by a clip path (`gripPath`): it
  alone has `touch-action: none`, so a drag on it never scrolls the
  dialog, and a touch inside or outside the ring scrolls as anywhere else
  in the menu.
- **By the keyboard and a screen reader**: the slider is a native range
  input laid over the dial, unseen and out of the pointer's way, named
  "Rating to aim for", its value text "Hard, 700", "Any level, 4000 or
  above". Arrows step 10, PageUp and PageDown 100, Home and End go to the
  ends of what the level allows. A native range is also what a touch
  screen reader moves with its own gesture.
- **The number**: a field with − and + (10 each) beside the dial, under
  it on a phone. A typed number is taken on Enter or on leaving the
  field, in tens. One outside what the level allows is brought to the
  nearest end, and the line under the field, which always says what the
  level's ratings run from and to, says why: "1900 is outside Hard: its
  puzzles are rated from 420 to 1570". At the scale's end the field shows
  4000 with a + beside it.

No impossible combination can be asked for: every way to set the rating
goes through one clamp (`clampAim`), and a change of level keeps the
rating where the new level allows it and moves it to the nearest allowed
rating where it does not. The menu opens on the aim as it was last left,
for as long as the page lives; the first time, Any and 500.

### The chart behind the ⓘ

The ⓘ in the part's heading opens, in place (a figure between the heading
and the chips, no second dialog), a chart of where each level's ratings
lie (`src/ui/AimChart.tsx`): a row a level on the dial's own scale, each
the measured spread as a filled curve in the level's colour under the
level's name, with its median as a tick and in figures, the allowed
stretch as a bar on the row's line, and the rating now aimed at as one
line through every row, behind the rows' words. Each curve is as high as
its own level's peak: the rows compare where the ratings lie, not how
many puzzles a level has. Extreme's curve runs out at the right edge, its
ratings above 4000 not drawn.

Under it three sentences: why the levels overlap; that the dial lights
the stretch where 99 in 100 of a level's puzzles are rated; that the
figures are measured on sudokUI's own generator. The drawing is inline
SVG and HTML drawn from the data file, hidden from a screen reader, which
is given the same figures as a sentence a level: most puzzles between the
10th and the 90th percentile, the median, and the allowed stretch.

The level colours are the app's own (the top bar's badges, the gauge's
mid tones in the light looks) and Easy's and Medium's greens are close:
the chart never asks them to be told apart, since every row is named.

### Find a puzzle

`src/ui/AimFind.tsx`, `src/state/aimSearch.ts`. The answer is a puzzle of
the level chosen, fit for it as a level's game must be (`fitForLevel`), or
of any level with Any (fit for its own), rated within 10 of the aim
(`hitsAim`, `src/engine/aim.ts`); at the scale's end, rated 3990 or
anything above. A player who does not use uniqueness is served by the
level and the rating without it, as a level's game is
(docs/architecture.md, "The rating follows the uniqueness setting").

1. The pools of ready puzzles are looked in first (`nearestPooled`,
   `src/state/pools.ts`): a hit starts at once, and the nearest of them
   is the closest so far.
2. The generator's worker then searches (`serveAim`,
   `src/engine/worker.ts`, a request of kind `aim` on the worker a
   waiting player has to themselves): candidates one after another, each
   rated in full and pooled as a background top-up's are, the count
   reported once a slice, and each puzzle nearer the aim than any before
   it reported as the closest.
3. While it runs the part says "Closest so far: Hard · 730" with "Play
   this one", how many puzzles it has tried, and the button is "Stop". A
   hit starts the game at once. After 60 seconds without one
   (`AIM_SEARCH_MS`) the search stops by itself and offers the closest.
   Another aim, and the dialog closing, end it.

The game that starts is an ordinary game with its level and rating on
show, counted as any new game is; nothing new is sent.

How long it takes (`npx vite-node scripts/bench-aim.ts`, seven searches
an aim, one core each on a laptop-class machine; a phone is slower):

| Aim | Found in a minute | Time to a hit, median | Longest | Closest when none |
| --- | --- | --- | --- | --- |
| Easy 200 | 7 of 7 | 0.7 s | 11.1 s | |
| Easy 320 | 7 of 7 | 0.1 s | 5.0 s | |
| Easy 500 | 7 of 7 | 4.4 s | 12.9 s | |
| Medium 290 | 6 of 7 | 22.9 s | 56.5 s | 18 off |
| Medium 480 | 7 of 7 | 3.3 s | 4.3 s | |
| Medium 890 | 5 of 7 | 21.6 s | 33.4 s | 12 and 18 off |
| Hard 420 | 5 of 7 | 29.9 s | 48.5 s | 16 and 36 off |
| Hard 850 | 7 of 7 | 5.4 s | 11.9 s | |
| Hard 1570 | 6 of 7 | 29.5 s | 58.2 s | 16 off |
| Unfair 610 | 0 of 7 | | | 14 to 112 off |
| Unfair 1420 | 6 of 7 | 18.9 s | 46.2 s | 28 off |
| Unfair 1800 | 6 of 7 | 28.6 s | 41.5 s | 20 off |
| Extreme 1800 | 6 of 7 | 32.9 s | 41.6 s | 12 off |
| Extreme 2640 | 5 of 7 | 24.5 s | 55.6 s | 14 and 14 off |
| Extreme 3500 | 5 of 7 | 42.6 s | 56.0 s | 14 and 38 off |
| Extreme 4000+ | 7 of 7 | 1.5 s | 3.2 s | |
| Any 300 | 7 of 7 | 0.1 s | 0.6 s | |
| Any 1000 | 7 of 7 | 4.3 s | 15.7 s | |
| Any 2000 | 7 of 7 | 24.4 s | 54.9 s | |
| Any 3000 | 4 of 7 | 42.9 s | 58.4 s | 26 to 50 off |

Where the puzzles are, a hit comes in seconds. At a level's ends, and
anywhere in Unfair and Extreme under 4000 (a twentieth of the puzzles
each, spread over a thousand points and more, so a window of 20 holds one
puzzle in a thousand), a search takes most of the minute and one in four
or so ends with the closest, 12 to 50 points off; Unfair's lowest end,
its rarest hundredth, was not found in a minute at all. That is what
"within 10" and "rated in full" cost together, and both are the owner's
to change: a wider window above 1000, or candidates rated only as far as
the level asked for, would each shorten these waits.

## Your own puzzle

Four tiles, each a drawn icon in the text's colour (in the family of the
edit row's, `ownIcon`) and, beside it, its name: the icon and the name
say it. They stand two by two at every width, in Today's two columns, all
one width and one height: a finger high (48 px) where every name fits a
line, 58 px where one takes two ("Photo or file" at 360 px), and never
higher than the longest name needs. Before, a tile was its icon over its
name over a line of words, 115 to 150 px high on a phone (133 px at
360 px in English).

| Tile | What it does |
| --- | --- |
| Type it in | What "Custom" was: an empty board to type the digits on, checked for exactly one solution and rated before play |
| Paste | Opens the Import dialog with its text box focused: a puzzle string, a pencil-mark grid or a link |
| Photo or file | The scan, from a file: the tile is the file box's button |
| Camera | The scan, from the camera: its picture opens under the tiles, with Snap and Cancel |

One line under the tiles says what becomes of a puzzle brought in, and
what a photo must show: "sudokUI checks that your puzzle has exactly one
solution and rates it before you play. A photo must show a printed
puzzle". What the tiles and that line said before and no longer say is
told where the player meets it next:

| No longer in the menu | Told |
| --- | --- |
| Type it in: "On an empty board" | The board that opens: "Type the givens onto the board (0 so far). When you are done, sudokUI verifies the puzzle has exactly one solution and rates it before play begins." |
| Paste: "A puzzle string, a pencil-mark grid or a link" | The Import dialog that opens, over its text box: "Paste an 81-character puzzle string (dots or zeros for empty cells), a pencil-mark grid with its candidates, a sudokUI link, or a puzzle's link from another sudoku site." |
| Photo or file: "A printed puzzle, read from a picture"; Camera: "Aim it at a printed puzzle" | The line under the tiles ("A photo must show a printed puzzle"); for the camera, the note over its picture; a picture that could not be read says "Printed puzzles only; fill the frame with the grid, in good light, and try again" |
| "From a newspaper, a book or a screen"; "the digits of a photo land on the board first, the scanner's doubts in red, for you to check" | The note over the camera's picture, as in the Import dialog: "Printed puzzles: a newspaper, a book, a screen. Fill the frame with the grid; … The digits land on the board with the scanner's doubts in red, for you to check before playing."; and the board the digits land on, beside the photo: "Compare it with the board; the red cells are the scanner's doubts" |

The reading of a photo is one thing, `useScan` (`src/ui/Dialogs.tsx`),
worn by the Import dialog's two buttons (`ScanControls`, unchanged) and
by these two tiles: the same reader, the same busy state ("Reading…" on
the tile), the same errors, shown under the tiles and scrolled into view,
as the camera's picture is. Where there is no camera to offer
(`navigator.mediaDevices.getUserMedia`), the Import dialog leaves its
button out and the menu its tile: the three that remain are two side by
side and the third across the row under them on a phone, three alike in a
row from 600 px.

## One hand

The owner's bar for the whole menu: "A beatufiul layout in the New
section where a UX Designer would get a resting heart rate lookng at it."
So the four parts are drawn by one hand, and the stylesheet names what it
holds to (custom properties on `.modal.new-dialog`, used by every rule of
the menu, the aim's and its chart's included):

| What | The rule |
| --- | --- |
| Spaces | 4, 8, 12, 16 and 24 px (`--gap-1` to `--gap-5`) and no other: 24 between two parts, 8 under a heading, between two boxes and between a box and its note, 12 inside a box |
| Text | Three sizes: the label, 11 px (a heading, in capitals; a tag; the chart's figures), the line, 13 px (a card's and a row's line, a note, a chip, Surprise me), and the name, 15 px bold (a card, a level, a tile, Find a puzzle) |
| Boxes | One radius, 12 px, and one edge, 1 px of `--edge`, for every box and control: the cards, the list, the tiles, the chart, the stepper, Find a puzzle. A pill (Surprise me, a chip, a tag) is round |
| Edges | Every part starts at one left edge and ends at one right edge; Today's two columns are the tiles' two columns |
| Headings | Each a row 32 px high, with a button at its right (Surprise me, the ⓘ) or without one, so the parts stand one distance apart |
| Colour | For meaning only: a level's dot and its stretch on the dial, the look's accent on the one filled button (Find a puzzle) and under a pointer, Christmas on the calendar's card. The cards' edges are the menu's one edge now (the daily's was the accent, the calendar's berry red) |
| Lines of words | No last line of one word where the browser knows how (`text-wrap: pretty` on notes and rows, `balance` on a card's line, a tile's name and the aim's line) |

Three things stand outside the three sizes, on purpose: the dialog's
title (the app's own, as on every dialog); the number in the stepper,
16 px, since a phone's browser zooms the page for a field under 16 px;
and the figures drawn inside the drawings and the dial, which are parts
of a picture and scale with it.

What changed in Aim for a rating is spacing, sizes and alignment only;
it works as before. The chips stand in lines as words do, and where the
browser knows how (`text-wrap: balance`) the lines are of a like length:
three and three in English and Spanish on every main phone and on a laptop,
two, two and two in Norwegian up to 390 px, whose names are longer, and
never a chip alone on the last line (it was three, two and one). The
scale's last figure, 4000+, hangs a little under the dial, and there are
12 px between the dial and the number now, so it no longer touches the +
button. The number is 16 px (it was 20). Zoomed to 200% (160 px) the
number has a row to itself over its two buttons: beside them it had
28 px and showed one digit of three.

Nothing moves when the menu opens or a part changes state: the drawings
are inline and sized by the stylesheet, the tables of a language are
loaded before the menu can be drawn in it, no control changes its size
when chosen (a chip's heavier edge is drawn inside it), and the dial's
hand is the one thing that turns.

### The way into Import

The Import dialog and the menu row's Import button are as they were; a
later change redesigns Import. What opens Import says which way in
through one door, `openImport(via)` in `src/ui/App.tsx`, with `ImportWay`
(`'paste' | 'file' | 'camera'`): New's Paste tile says `paste`, and the
dialog opens with its text box focused; the menu row's button says none.
`file` and `camera` are named for the redesign to answer: today the
menu's own tiles read a photo, a file and the camera where they stand.

## The level in the top bar opens the menu

On a phone New is under the board, a scroll away. The level's badge in
the top bar, and the 🎲 of a hidden level, is a button that opens New game
(`.level-chip`, `src/ui/App.tsx`): the badge keeps its look (the button
around it is bare and gives it a finger's height, 40 px as the rating's
button has), and it is named "Easy: opens New game", "Difficulty hidden:
opens New game". The rating beside it opens the rating's explanation as
before. The help's legend says so at both ends: "Tap the level to open New
game." under Level and rating, "The level at the top of the screen opens
it too." under New, which also says of the aim: "There, "Aim for a rating"
finds a puzzle of the level and the rating you set."

## On a phone

Every control is 44 px or more, high and wide, and none looks lit after a
touch: the menu opens under the finger that asked for it, so the hover
looks are for a pointer that can rest (`@media (hover: hover)`). A level's
line of description holds two lines at the most on a main phone. The
dialog is 540 px wide
on a desk and the screen less 32 px on a phone, with 16 px of padding up
to 480 px. The first view shows Today and the start of the levels on every
main phone (360x640, 360x800, 375x667, 390x844, 393x852, 412x915,
430x932). Under 340 px the two cards go one under the other, each
a wide card as the daily alone is. Under 280 px (a phone zoomed to 150%
or more, as Settings does) the dialog takes the screen less 16 px, a tile
takes a row, a level's range goes under its name, and a word wider than
its button breaks rather than leave it. Nothing scrolls sideways at 320 px
or at 160 px, in any of the three languages.

Aim for a rating on a phone: the chips stand in two lines of three (in
Norwegian, up to 390 px, three lines of two), the dial takes the
part's width up to 300 px, and the number, the line and Find a puzzle
stand under it, across the part; from 600 px they stand beside the dial.
Under 360 px the chart's axis leaves 2000 out (in a wide typeface it
would touch 4000+). Under 280 px the dial keeps two of its figures,
larger (1000 and 4000+), and the chart's axis three (200, 500, 4000+). In Norwegian the heading's
long word may break at its syllables under 360 px (`softHyphens`), and
the part is then named, for a screen reader, by its plain words. The
dial's slider and ring are placed by `top` and `left`, not `inset`, which
a Safari before 14.1 does not know.

## Tests

- `tests/newGameMenu.test.ts`: the parts and their order, every control in
  the screen's order; the season through the menu on 31 October, 1 and
  30 November, 1, 24 and 31 December and 1 January; the drawings by day;
  the levels' list and its nesting, every row's tag and what a screen
  reader is told for it, in three languages; a card's name and one short
  line; the tiles, four and three, each an icon and a name and no more;
  the line under them; Surprise me's mark (kept, saved, revealed, not on
  the next game, counted as new).
- `tests/e2e/newGame.spec.ts`: the same days in the browser, with the
  daily's full width out of season; a card as high as its words and no
  higher, its drawing a watermark off the corner or whole beside the
  words; every main phone and a laptop, and 320 and 160 px, in three
  languages, with every tag beside its name or under it, the range on
  the name's line, a tile no higher than its name needs, one left and
  one right edge and 24 px between the parts; the words over the
  drawings in every look for every drawing; the keyboard's order; Surprise me from
  the press to the reload and to Settings; the level in the bar; the
  four tiles, the camera's picture and refusal, and three tiles without
  a camera.
- `tests/ratingSpread.test.ts`: the measured file and the stretches.
- `tests/aim.test.ts`: the scale, what a level allows, the clamp (no
  impossible combination by a typed number, an angle or the keys), the
  dial's geometry, the chart's curves.
- `tests/aimSearch.test.ts`: what hits an aim and which puzzle is the
  closest; the worker's loop with a generator of the test's own, and with
  the real one; the pools looked in first; the search as the menu runs
  it, on a clock of the test's own: stopped, timed out after a minute,
  cancelled, failed.
- `tests/e2e/aim.spec.ts`: the chips; the needle dragged with a mouse and
  with a finger, a tap on the track, a touch beside the track scrolling
  the dialog; the keyboard; the number field; every main phone, a laptop,
  320 and 160 px, in three languages.
- `tests/e2e/aimChart.spec.ts`: the chart in place, its rows where the
  measurement puts them, the aim's line, the sentences for a screen
  reader, every look, every size.
- `tests/e2e/aimSearch.spec.ts`: a hit from the pool, a hit the worker
  finds, a search stopped and played from the closest, one ended by the
  minute (the page's clock is moved on: the product's minute is not made
  shorter), another aim and the dialog closing ending it, a player
  without uniqueness, the words in Norwegian and Spanish.
