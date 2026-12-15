# The New game menu

The owner's decision of December 2026: "The New menu is not so pretty now.
Just a random list. Can this get a natural facelift that is easier to
read?" The dialog (`NewGameDialog`, `src/ui/Dialogs.tsx`) was one flat
list: the game kept aside, Daily, Advent, Surprise me, seven level rows,
Custom, and a heading over the scan's two buttons. It is now three parts
under small headings, read from top to bottom, each a region named by its
heading (an `h4`; the dialog's title is the `h3`):

| Part | What it holds |
| --- | --- |
| Today | "Back to your game in progress", first, when a game is kept aside; the daily and, in its season, the advent calendar: two large buttons side by side |
| Pick a level | Surprise me, a small button in the heading's row, and its line; HoDoKu's five levels in one list, Beginner under Easy and Nightmare under Extreme; one line on whose the levels are |
| Your own puzzle | Four tiles: Type it in, Paste, Photo or file, Camera; one line on what becomes of a puzzle brought in |

A fourth part, "Aim for a rating", comes between the levels and Your own
puzzle in a later change; nothing of it is in the menu until then.

## Today

`calendarOffer(date)` (`src/content/season.ts`) says what the calendar is
on a day, and the menu asks nothing else: `soon` from 1 to 30 November
(the calendar is there, every door locked), `open` from 1 to 31 December,
nothing from 1 January to 31 October. Out of season the daily's button
has the row to itself (`.today-cards.alone`), a wide button with its
words at the left and its calendar whole at the right.

Both buttons keep the facts they stated as rows, in fewer words: "One
shared puzzle a day, the same board for everyone"; "A door a day, 1 to 24
December: each a little harder, the same for everyone"; in November "Its
doors open from 1 December: a door a day until Christmas Eve".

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

The drawings are faded (the daily's at 0.4, the motif at 0.3, the door at
0.38 on the dark grounds and 0.5 on the light), and the words are the
look's `--text`: wherever a word crosses a drawing it stands at 4.5:1 or
better (on a 360 px phone the worst point of either button in any look
is 5.1:1, measured on the drawn button by `tests/e2e/newGame.spec.ts`).
The door stands on a
ground of its own, so the motif never shows through it. On a phone the
foot of each button is the drawing's (58 px), so the day's figures stand
clear of the words; from 600 px the words are at the left and the drawing
at the right.

## Pick a level

One list (`ul.level-rows`), a row a level: a dot in the level's colour
(the top bar's badge colours; in the light looks the gauge's mid tones),
the name, the range at the right, and under the name the one line the
rows always had (`levelDescription`: what the level asks, then the
techniques behind it; a player without uniqueness is not promised unique
rectangles).

Beginner and Nightmare are sudokUI's own ranges inside HoDoKu's Easy and
Extreme, and are drawn so: each in a list inside its level's item, drawn
in from it, joined to its level's dot by a line that comes down and turns
in, and tagged "sudokUI". Their ranges are said alone there ("up to 400",
"above 3000"), since the row above says the level. One line under the
list says it in words: "The five levels are HoDoKu's. Beginner and
Nightmare are sudokUI's own ranges inside Easy and Extreme."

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

## Your own puzzle

Four tiles, each a drawn icon in the text's colour (in the family of the
edit row's, `ownIcon`), a name and one short line, two by two on a phone
and four across from 600 px, all one width and one height whatever each
has to say:

| Tile | What it does |
| --- | --- |
| Type it in | What "Custom" was: an empty board to type the digits on, checked for exactly one solution and rated before play |
| Paste | Opens the Import dialog with its text box focused: a puzzle string, a pencil-mark grid or a link |
| Photo or file | The scan, from a file: the tile is the file box's button |
| Camera | The scan, from the camera: its picture opens under the tiles, with Snap and Cancel |

The reading of a photo is one thing, `useScan` (`src/ui/Dialogs.tsx`),
worn by the Import dialog's two buttons (`ScanControls`, unchanged) and
by these two tiles: the same reader, the same busy state ("Reading…" on
the tile), the same errors, shown under the tiles and scrolled into view,
as the camera's picture is. Where there is no camera to offer
(`navigator.mediaDevices.getUserMedia`), the Import dialog leaves its
button out and the menu its tile: the three that remain are two side by
side and the third across the row under them on a phone, three alike in a
row from 600 px.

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
it too." under New.

## On a phone

Every control is 44 px or more, high and wide, and none looks lit after a
touch: the menu opens under the finger that asked for it, so the hover
looks are for a pointer that can rest (`@media (hover: hover)`). A level's
line of description holds two lines at the most on a main phone. The
dialog is 540 px wide
on a desk and the screen less 32 px on a phone, with 16 px of padding up
to 480 px. The first view shows Today and the start of the levels on every
main phone (360x640, 360x800, 375x667, 390x844, 393x852, 412x915,
430x932). Under 340 px the two large buttons go one under the other, each
a wide button as the daily alone is. Under 280 px (a phone zoomed to 150%
or more, as Settings does) the dialog takes the screen less 16 px, a tile
takes a row, a level's range goes under its name, and a word wider than
its button breaks rather than leave it. Nothing scrolls sideways at 320 px
or at 160 px, in any of the three languages.

## Tests

- `tests/newGameMenu.test.ts`: the parts and their order, every control in
  the screen's order; the season through the menu on 31 October, 1 and
  30 November, 1, 24 and 31 December and 1 January; the drawings by day;
  the levels' list and its nesting; the tiles, four and three; Surprise
  me's mark (kept, saved, revealed, not on the next game, counted as
  new).
- `tests/e2e/newGame.spec.ts`: the same days in the browser, with the
  daily's full width out of season; every main phone and a laptop, and
  320 and 160 px, in three languages; the words over the drawings in
  every look for every drawing; the keyboard's order; Surprise me from
  the press to the reload and to Settings; the level in the bar; the
  four tiles, the camera's picture and refusal, and three tiles without
  a camera.
