# The New game menu

The owner's decision of December 2026: "The New menu is not so pretty now.
Just a random list. Can this get a natural facelift that is easier to
read?" The dialog (`NewGameDialog`, `src/ui/Dialogs.tsx`) was one flat
list: the game kept aside, Daily, Advent, Surprise me, seven level rows,
Custom, and a heading over the scan's two buttons. It is now five parts
under small headings, read from top to bottom, each a region named by its
heading (an `h4`; the dialog's title is the `h3`):

| Part | What it holds |
| --- | --- |
| Today | Back to your game in progress when one is kept aside, the daily, the Advent calendar in season and Challenge me when a personal rating is available below 3000 |
| Pick a level | Surprise me, a small button in the heading's row; HoDoKu's five levels in one list, Beginner under Easy and Nightmare under Extreme, each row tagged with whose it is, "HoDoKu" or "sudokUI"; under the list the part's foot, one line on where sudokUI's two lie and one on what Surprise me does |
| sudokUI puzzles | The S drawn by the starting digits. Expand to pick one of five levels, each with 50 different puzzles |
| Aim for a rating | Set a target on the selected scale and tap Find a puzzle. HoDoKu also offers a level filter and a chart of ratings by level |
| Your own puzzle | Four tiles, each an icon and a name: Type it in, Paste, Photo or file, Camera; one line on what becomes of a puzzle brought in |

The owner looked at the first screenshots (December 2026) and asked for
four things, which the sections below answer where they apply: "You can
make the buttons a little less tall, and it is OK for some of the text to
go over the icon underneath. Its just background"; "Similarily to the
"sudokUI" marking on Beginner and nightmare, You can add "HoDoKu" to the
others"; "you dont need all the text in the boxes either"; and, above the
rest, "A beatufiul layout in the New section where a UX Designer would get
a resting heart rate lookng at it" ([One hand](#one-hand)).

A review of the finished menu found eight things, and the sections below
hold what was done about each: the drawing of a narrow card, which stood
among the words ([A card and its drawing](#a-card-and-its-drawing)); aims
a minute's search did not reach ([What a search reaches](#what-a-search-reaches));
a double press on Find a puzzle; the dial's figures; Surprise me's line;
the chart's place and the search's row; the chips; and the camera's two
buttons.

## Today

`calendarOffer(date)` (`src/content/season.ts`) says what the calendar is
on a day, and the menu asks nothing else: `soon` from 1 to 30 November
(the calendar is there, every door locked), `open` from 1 to 31 December,
and closed from 1 January to 31 October. During those ten months the
sudokUI puzzle collection sits next to the daily. Its button shows the S
formed by the starting digits and the number of puzzles. The five levels
expand directly below both cards. Closing them leaves no extra row.
In November and December Advent takes that spot and the same collection
appears below Pick a level. The change follows the player's local day.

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

(Measured in the phone's own typeface. 72 px is a name and one line,
86 px a line of two rows, 106 px a name of two rows as well: "Advent
calendar" at 360 px, "Calendario de adviento" everywhere.) The whole menu
is 1594 px high at 360 px in English, where it was 1820, and 1484 px on a
412 px phone, where it was 1659.

There are two compositions, and the width of the card chooses:

- **A narrow card** (the two side by side on a phone, 144 px wide at
  360 px and 179 px at 430 px): the words at the top left, across the
  card, fill it, so the drawing has no place of its own and is a
  watermark and no more. It is far larger than the words (the daily's
  calendar 176 px, the door 128 by 160 px, on a card 86 or 106 px high)
  and bleeds off the lower right corner; the day's number stands on the
  card's lower edge and is some three lines high (the calendar's 65 px,
  the door's 54 to 60 px, beside words of 13 px), so it is on no line of
  the words and can be no figure of their sentence. It is faint (the
  calendar at 0.14 of the accent, 0.12 on the light grounds; the door at
  0.26 and 0.24 of its own faded inks) and fainter still the nearer it
  comes to where the lines begin (a mask, `--art-fade`, from three tenths
  of its strength at the upper left to the whole at the lower right).
  The motif is a texture under the words too (`--motif-fade`): the
  snowflakes and the snow in the air at a fifth of their strength all
  over, so none reads as a mark among the words; the string of lights
  whole along the card's upper edge, over the name, and gone under it;
  the firs whole at the card's lower edge, their tops lost in the air.
  The words wear a soft edge of the card's own ground (`text-shadow`).
  Under every line of the words the drawing stands out from the bare
  card by 1.3:1 at the most (a drawing to be seen as one needs 3:1),
  measured in the dark, the light and the rosé look for the round of
  drawings at 360, 375, 393 and 412 px in three languages. Before, the
  calendar was 80 px and the door 48 by 60 px at the lower right, their
  numbers a little larger than the words and beside the last of them
  ("Christmas Eve 15"), and the motif's dots and flakes stood between
  the words at full strength.
- **A wide card** (either card from 600 px, where the
  two are 246 px each; either card under 340 px, where they stand one
  under the other): the words at the left, in the middle of the card's
  height, and the drawing whole at the right, 64 px (the door 48 by
  60 px and the S 52 by 52 px), clear of the text.

On a wide card the motif is whole around the door, at the right, and a
texture under the words, at the left (the lights hang over both, on the
card's upper edge). The drawings' inks are faded in themselves (the motif
at 0.3, the door's parts at 0.38 on the dark grounds and 0.5 on the
light), and the words
are the look's `--text`: on every point of a card and its drawing they
stand at 4.5:1 or better, in every look and for every drawing of the
round, measured on the drawn card without its words by
`tests/e2e/newGame.spec.ts` (the soft edge is not counted: it only adds).
The door stands on a ground of its own, so the motif never shows through
it.

## Pick a level

Beginner and Nightmare are narrower choices within Easy and Extreme.
Each row names the level that will appear on the board, then gives the
technique note from Learn.

One list (`ul.level-rows`), a row a level: a dot in the level's colour
(the top bar's badge colours; in the light looks the gauge's mid tones),
the name, the range at the right, and under the name the one line the
rows always had (`levelDescription`: what the level asks, then the
techniques behind it, the same for every player: Hard names unique
rectangles, which a player who does not use uniqueness meets too, solved
another way by their hints).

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
same way. Under 360 px the range breaks in two before it runs into the
name.

**With sudokUI's own rating in the top bar** (Settings → Ratings → Puzzle rating),
the level names and their origins stay. The menu hides the numeric ranges
and explains that HoDoKu sets the level and the sudokUI score varies by puzzle.
The dial in Aim for a rating uses sudokUI's scale.
An S collection sorted by rating also names HoDoKu.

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
setting is on already notices nothing new.

The button's line says what it does and no more, "Surprise me: any level,
kept secret", one line at 360 px in each language. It stands under the
list, the second of the part's two quiet notes (the heading is followed
by its list, not by a paragraph about the other button), and is the
button's description for a screen reader. How to see the level after all
is told where the secret is met:

- the 🎲 in the top bar opens this menu, and while the game on the board
  keeps its level secret by its mark (and not by the player's own
  setting) the menu says, first of all, over Today: "This game's level is
  secret. Switch off "Hide difficulty while playing" in Settings to see
  it" (`secret`, from `App.tsx`);
- in Settings the switch itself shows as on, and its line says that
  Surprise me hides the difficulty for that one game and that switching
  it off shows it;
- the help's legend, under Level and rating: "Difficulty is hidden until
  you solve the puzzle. Change this in Settings".

A marked game is counted as any new game is: `kindOf` reads nothing of
the mark. Since 2.2.3 a new game's lines say how its puzzle was chosen,
Surprise me among the ways ([online-goals.md](online-goals.md), "Two more
words on a game's line").

## The game you were in

The owner's decision of December 2026: a new game keeps the puzzle you are
in. Whatever is chosen here (a level, Surprise me, the daily, a door, a
sudokUI puzzle, a rating aimed for), and Practice and Learn's examples
beside it, a game under way goes aside first, and the note beside the
board, and the top of this menu, offer it back. Before, New replaced the
board without a word. The rule is the app's one rule for every way in, and
is told whole in [architecture.md](architecture.md), "A game is never
lost"; what the menu adds to it:

- **One practice after another.** Next puzzle, and another practice chosen
  while a practice puzzle is on the board, takes its place as before and
  leaves the kept game alone.
- **Two games already.** One game can wait. When one waits, another is on
  the board, and both hold real work (a minute's play, or five digits of
  the player's own), the menu does not choose for the player: it asks,
  "Which game do you want to keep?" (`KeepGameDialog`), before anything
  else happens. The two answers are two equal buttons, as neither is the
  app's to recommend: "Keep your Medium game", under it "On the board now
  · 12:40 played"; "Keep your Hard game", "Set aside earlier · 3:05
  played". Under them Cancel, a button of its own, and the line that says
  what it does.
- **The menu waits under it.** The question stands over the menu, and the
  menu closes only once it is answered. Cancel, Escape, the ✕ and a press
  beside the dialog come back to the menu as it was, with the focus on the
  button that was pressed, nothing drawn, generated or taken from a pool.
  A puzzle a search for a rating found meanwhile goes back to the pools,
  and the closest so far stays on offer, so the same press finds it again.
- **When at most one holds real work** nothing is asked: that one stays,
  and the toast says which game went.
- **A hidden difficulty stays hidden.** The question names a game as every
  note does: with "Hide difficulty while playing" on, and for Surprise
  me's game, no level and no rating, in its words or its toast. Two such
  games are told apart by the cells filled, where they are and the time.
- **The second half of a double press** on a level lands on the question
  as it comes up, and does nothing, wherever it lands: it answers nothing,
  and beside the dialog or on Cancel it does not take the question away
  before it was seen.

Why a minute and five digits, and why not the marks: one tap on Fill once
writes candidates in some fifty cells, and a game somebody opened, looked
at and left should not raise a question. Either sign alone is enough: two
digits found in ten minutes on a hard board count, and so does a quick
start on an easy one. A board nothing has been written on is not under way,
however long it was open, and is replaced as it always was.

## Aim for a rating

Tap the rating above the board or open Settings → Ratings → Puzzle rating
to choose the dial's scale. Each scale remembers its own target for the
current visit. The puzzle's level always comes from HoDoKu.

**sudokUI (preview)** offers a single target from 500 to 3000+ in steps
of 10. *Find a puzzle* looks across levels. A puzzle in the range shown
starts directly. The last tick asks for 3000 or more. A search takes up to
20 seconds, or a minute at the last tick, where such puzzles are rare.
When the time is up, or you press *Stop*, the closest one so far is
offered with its rating, and *Play this one* lets you decide. Where no
puzzle of 3000 or more is left, that is the highest one below. The rating
is told also while the difficulty is hidden, as on the HoDoKu dial: you
asked for a number. The search ends when the menu closes, when another
game starts, when the tab is hidden and when another window takes the
play, so it uses no battery where nobody sees it. (Until 2.2.3 it gave up
after 1.5 seconds.)

**Challenge me** near the top of New uses the personal sudokUI rating,
even when the dial uses HoDoKu. It appears when that rating is visible,
calculated and below 3000. It aims 150 points higher, bounded to the 500–3000 dial, and
only accepts a puzzle above the player's rating (`src/ui/AimEffort.tsx`,
`src/state/effortSearch.ts`). It starts a game by itself, so it searches
for 1.5 seconds at the most. Where HoDoKu calls the puzzle Easy or Medium,
the notice says that HoDoKu counts differently.

### HoDoKu targets and levels

The level filter, chart and measurements below apply to the HoDoKu dial.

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
the highest rating and eleven percentiles. The sample of 19 December
2026, 100,000 puzzles rated as the app rates them since that day
(HoDoKu's level and score, src/engine/published.ts), none the catalogue
does not solve:

| Level | Puzzles | Share | Not fit | Lowest | 0.5% | 10% | Median | 90% | 99.5% | Highest | Allowed stretch |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 59167 | 59.2% | 108 | 188 | 204 | 222 | 320 | 408 | 492 | 572 | 200 to 500 |
| Medium | 12573 | 12.6% | 43 | 244 | 300 | 370 | 480 | 662 | 888 | 1000 | 300 to 890 |
| Hard | 13293 | 13.3% | 1662 | 318 | 428 | 576 | 832 | 1246 | 1568 | 1600 | 420 to 1570 |
| Unfair | 6263 | 6.3% | 42 | 492 | 620 | 920 | 1360 | 1710 | 1796 | 1800 | 700 to 1800 |
| Extreme | 6849 | 6.8% | 0 | 1758 | 1806 | 1912 | 2578 | 4882 | 9534 | 17254 | 1800 to 4000+ |

HoDoKu rates more puzzles Unfair than sudokUI's engine did (6.3% of all
rather than 4.7%) and fewer Hard, so Unfair's stretch opens at 700 rather
than 760; Medium's opens at 300 rather than 290. The sample of 15
December 2026, by sudokUI's engine:

| Level | Puzzles | Share | Not fit | Lowest | 0.5% | 10% | Median | 90% | 99.5% | Highest | Allowed stretch |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 58856 | 58.9% | 103 | 184 | 200 | 222 | 322 | 412 | 498 | 592 | 200 to 500 |
| Medium | 12487 | 12.5% | 26 | 262 | 296 | 372 | 482 | 666 | 888 | 996 | 290 to 890 |
| Hard | 15127 | 15.1% | 1830 | 356 | 420 | 580 | 850 | 1278 | 1570 | 1600 | 420 to 1570 |
| Unfair | 4675 | 4.7% | 23 | 470 | 616 | 948 | 1424 | 1732 | 1798 | 1800 | 760 to 1800 |
| Extreme | 6871 | 6.9% | 2 | 1136 | 1806 | 1910 | 2644 | 4830 | 8234 | 10540 | 1800 to 4000+ |

A level's allowed stretch (`stretchOf`, `src/content/ratingSpread.ts`)
starts from its 0.5th to its 99.5th percentile (`percentileStretch`), what
three standard deviations either way is for a bell curve but true to
these skewed curves, rounded outward to tens, never past what the level's
definition allows (`LEVEL_MAX_SCORE`) nor past the scale's end. It is then
drawn in at an end, and only there, where a search would not reach
([What a search reaches](#what-a-search-reaches)): as measured, at the low
end of Unfair alone. So a Hard puzzle rated 700 can be asked for, and a
Medium one up to 890; a Medium rated 900 exists (the highest met was
1000), but is rarer than one in three hundred Medium puzzles and is not
offered. `tests/ratingSpread.test.ts` pins the file's shape, that the
stretches derive from it, the rule, and these figures: a new measurement
changes the file, that test's last part and this table.

### What a search reaches

The owner: "make sure impossible combos are not allowed". An aim a
minute's search does not find is one too, to the player who waits for it.
The first build asked for a rating within 10 of the aim everywhere, and
the review found aims the menu allowed that a real minute did not reach:
Unfair 610 ended 58 off after some 3,900 puzzles, Any 180 at 196. Three
rules now keep every aim within reach, all derived from the measured
file:

- **The window grows with the aim** (`aimWithin`, `src/engine/aim.ts`): a
  puzzle is the answer when it is rated within 10 of the aim, or within
  2% of it above 500 (the two meet at 500: 14 at 700, 20 at 1000, 36 at
  1800, 60 at 3000, 79 at 3990). The ratings thin out as they rise, and
  the dial is logarithmic, so the window is as wide on the dial
  everywhere above 500. Two per cent is the smallest round share at which
  every level's upper end and all of Extreme has better than an even
  chance: within 10 of 3000 lay one generated puzzle in 2,300, within 60
  lies one in 400.
- **A level's stretch ends where a search reaches** (`reachOf`,
  `stretchOf`): a search is reckoned to make and rate 2,400 puzzles in
  its minute (`REACH_CANDIDATES`: forty a second; a laptop's core made 40
  to 65, a phone makes fewer), each as likely to answer an aim as the
  sample's were, the answers counted off the histogram (`answersTo`). An
  end of the percentile stretch is drawn in to the first aim from which
  every aim on to the level's median has an even chance or better. One
  rule for all five levels; it moves one end, Unfair's low one, from 620
  to 700, since Unfair's rare easy puzzles are one in some six thousand
  of what the generator makes (1.5% of Unfair's own are rated under 700;
  by sudokUI's engine, 15 December, it moved it from 610 to 760).
- **With Any the scale opens where the lowest level's stretch opens**
  (`scaleStart`), at 200, not at the one lowest puzzle met (184): within
  10 of 180 lay one puzzle in 1,500.

The chance of a hit in the minute, at each stretch's ends, as reckoned
from the sample of 19 December 2026:

| Aim | Window | One generated puzzle in | A hit in the minute |
| --- | --- | --- | --- |
| Easy 200, 500 | 10 | 36, 455 | 100%, 99% |
| Medium 300, 890 | 10, 17 | 1,036, 2,439 | 90%, 63% |
| Hard 420, 1570 | 10, 31 | 2,759, 885 | 58%, 93% |
| Unfair 700, 1800 | 14, 36 | 3,257, 416 | 52%, 100% |
| Unfair 620 (not offered) | 12 | 5,865 | 34% |
| Extreme 1800, 3990, 4000+ | 36, 79, 80 | 426, 806, 79 | 100%, 95%, 100% |
| Any, the worst (3990) | 79 | 806 | 95% |

An even chance at an end is not a promise: a search there still ends with
the closest about every second time, a few points off, and says so. The
words on the page say the true window: the line after a minute ("Nothing
within 79 of 3990 after a minute. The closest: ..."), and the chart's
note ("Find a puzzle" takes a puzzle rated within 10 of the aim; above
500, within 2% of it).

### The scale

One rating scale for the dial and the chart (`src/ui/aim.ts`), from 200,
where the lowest level's stretch opens (`scaleStart`), to 4000, whose end
means "4000 or above" (`AIM_TOP`, `src/engine/aim.ts`): about one Extreme
puzzle in six is rated past it, up to 10,000 and more, and they are asked
for together.

It is logarithmic, decided from the spread. Half the generated puzzles
are rated 382 or less and three quarters 668 or less: on a linear scale
those are the first 5% and 12% of the dial and Easy's whole stretch 8% of
it; on a square-root scale 11% and 24%, Easy 17%. On the logarithmic
scale half the puzzles have the first fifth of the dial, and every
level's stretch between a quarter and nine twentieths of it (Easy 31%,
Medium 37%, Hard 44%, Unfair 29%, Extreme 27%), so a level chosen always
lights a stretch wide enough to drag in. The price is the far end: ten
points are 2.9 degrees at 200 and a sixth of a degree at 3500, where the
number field and the keys set the tens, and where the search's window is
wider.

### The controls

- **Level**: chips in a radio group, Any first, then the five levels.
  Every chip is a dot and a name, at its left, alike in each: a level's
  dot in the level's colour, Any's in the neutral ink the dial lights the
  whole scale with. The chosen chip has a heavier edge in the text's ink,
  not a colour alone. They stand on a grid of equal columns that reach
  both edges of the part (`useChipColumns`): three where the longest name
  fits a column, two where it does not, one under the other on a phone
  zoomed far in; and on a desk, where the six fit side by side, one row,
  each chip as wide as its name and its share of what is left over. The
  names are measured, since a name is as wide as the language and the
  phone's own typeface make it, before the first paint. In the phone's
  own typeface that is three and three in English and Spanish at every
  main phone's width and in Norwegian from 393 px, two, two and two in
  Norwegian under it ("Urettferdig"), and one row of six on a laptop in
  English and Spanish. Before, the chips stood in lines as words do, each
  as wide as its name, ragged at the right.
- **Rating**: a half-circle dial in the family of the top bar's gauge,
  three times its size. Its track is the whole scale in a neutral ink,
  with ticks at round ratings and the figures 200, 300, 500, 1000, 2000
  and "4000+". Every figure stands one distance from the track, 14 units,
  clear of the ticks, whatever the typeface (`figurePlace`): a figure
  beside the track is held by the corner nearest the hub (its baseline's
  end, or its middle at the top of the dial), and the two ends' figures,
  200 and 4000+, hang under the ends of the track, the same way both, as
  mirror images; the track's ends are their own marks. All of them are
  inside the drawing, so the ring the keyboard's focus draws around it
  goes around them (it cut through "4000+", which hung under the
  drawing, and the ticks of 200, 300 and 2000 struck through their
  figures). With a level chosen the dial lights that level's allowed
  stretch in the level's colour; with Any the whole scale is lit,
  neutral. The needle ends in a knob on the track.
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
  nearest end, and the line under the field, which always says what an
  aim at the level runs from and to ("Hard: an aim from 420 to 1570"),
  says why: "1900 is outside Hard: an aim there runs from 420 to 1570".
  (The line speaks of the aim, not of how the level's puzzles are rated:
  Unfair puzzles are rated from 492, and an aim at them starts at 700.)
  At the scale's end the field shows 4000 with a + beside it.

No impossible combination can be asked for: every way to set the rating
goes through one clamp (`clampAim`), and a change of level keeps the
rating where the new level allows it and moves it to the nearest allowed
rating where it does not. The menu opens on the aim as it was last left,
for as long as the page lives; the first time, Any and 500.

### The chart behind the ⓘ

The ⓘ in the part's heading opens, in place (a figure, no second dialog),
a chart of where each level's ratings lie (`src/ui/AimChart.tsx`): a row
a level on the dial's own scale, each the measured spread as a filled
curve in the level's colour under the level's name, with its median as a
tick and in figures, the allowed stretch as a bar on the row's line, and
the rating now aimed at as one line through every row, behind the rows'
words. Each curve is as high as its own level's peak: the rows compare
where the ratings lie, not how many puzzles a level has. Extreme's curve
runs out at the right edge, its ratings above 4000 not drawn.

It opens under the part's controls, the last of the part, so nothing
above it moves (between the heading and the chips, where it first stood,
it pushed the dial down a phone's whole screen). It is brought into view
as it opens, only as far as that takes (`scrollIntoView`, `nearest`: its
top to the top where it is higher than the screen), gliding, or at once
where the player asked for reduced motion. Its own button, a ✕ at its
upper right named "Close the chart", closes it and gives the view and the
focus back to the ⓘ; the ⓘ closes it too.

Under it four short notes: why the levels overlap; that the dial lights
where a level's puzzles are rated, short of the rare ends a search seldom
reaches; how near the aim a puzzle found is; that the figures are
measured on sudokUI's own generator. The drawing is inline SVG and HTML
drawn from the data file, hidden from a screen reader, which is given the
same figures as a sentence a level: most puzzles between the 10th and the
90th percentile, the median, and the allowed stretch.

The level colours are the app's own (the top bar's badges, the gauge's
mid tones in the light looks) and Easy's and Medium's greens are close:
the chart never asks them to be told apart, since every row is named.

### Find a puzzle

`src/ui/AimFind.tsx`, `src/state/aimSearch.ts`. The answer is a puzzle of
the level chosen, fit for it as a level's game must be (`fitForLevel`), or
of any level with Any (fit for its own), rated within 10 of the aim, or
within 2% of it above 500 (`hitsAim`, `aimWithin`, `src/engine/aim.ts`;
[What a search reaches](#what-a-search-reaches)); at the scale's end,
rated 3920 or anything above. Every player is served by the puzzle's one
rating, whatever their uniqueness setting (docs/architecture.md, "The
rating is the puzzle's; the uniqueness setting changes the hints").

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

Find a puzzle and Stop are one button in one place, so the second half of
a double click or a double tap on Find a puzzle lands on Stop: it does
nothing (`secondHalf`, `src/ui/send.ts`, as the Import dialog's Reveal
has it), and Stop counts once that press has settled; by the keyboard
each press is its own. The row under the button is as high as its button
(44 px) from the first frame of a search, so nothing under it moves when
the first closest brings "Play this one". A level and its rating never
part at a line's end ("Stopped. The closest: Unfair ·" over "1034"): the
spaces around the dot between them do not break.

The game that starts is an ordinary game with its level and rating on
show, counted as any new game is. Since 2.2.3 its lines say that a rating
was aimed for, never which ([online-goals.md](online-goals.md), "Two more
words on a game's line").

How long it takes (`npx vite-node scripts/bench-aim.ts`; one core each on
a laptop-class machine, three benches side by side; a phone is slower).
With HoDoKu's rating (19 December 2026; docs/hodoku-rater.md, "3.3 and
3.5"), four searches an aim:

| Aim | Found in a minute | Time to a hit, median | Longest | Closest when none |
| --- | --- | --- | --- | --- |
| Any 200 | 4 of 4 | 2.2 s | 4.1 s | |
| Medium 890 | 4 of 4 | 15.0 s | 22.0 s | |
| Hard 1570 | 3 of 4 | 7.1 s | 8.7 s | 46 off |
| Unfair 760 | 3 of 4 | 32.7 s | 43.9 s | 20 off |
| Extreme 3000 | 4 of 4 | 4.3 s | 24.2 s | |
| Extreme 3990 | 4 of 4 | 9.3 s | 24.1 s | |

These earlier measurements used sudokUI's original solver points, before
the switch to HoDoKu. The current sudokUI dial uses estimated effort.

| Aim | Window | Found in a minute | Time to a hit, median | Longest | Closest when none |
| --- | --- | --- | --- | --- | --- |
| Any 200 | 10 | 3 of 3 | 0.3 s | 1.1 s | |
| Medium 890 | 17 | 3 of 4 | 20.2 s | 47.3 s | 50 off |
| Hard 1570 | 31 | 4 of 4 | 12.2 s | 22.0 s | |
| Unfair 760 | 15 | 3 of 6 | 21.3 s | 48.9 s | 16, 18 and 24 off |
| Extreme 3000 | 60 | 4 of 4 | 7.3 s | 12.8 s | |
| Extreme 3500 | 70 | 4 of 4 | 11.2 s | 12.7 s | |
| Extreme 3990 | 79 | 4 of 4 | 12.6 s | 29.7 s | |
| Any 3000 | 60 | 4 of 4 | 11.5 s | 24.5 s | |

The first build's measurement, seven searches an aim, each asking for a
rating within 10 everywhere, is what the three rules answer (under 500
nothing has changed since):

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

Where the puzzles are, a hit comes in seconds. The low ends of Medium,
Hard and Unfair, under or near 500 on the scale, are the slow places
left: there the window is 10 to 15 points and a level's puzzles few, so a
search takes a third of the minute at the median and ends with the
closest once in two to four tries. Candidates are still rated in full,
as the brief asked; rating them only as far as the level asked for would
shorten those waits, and is the owner's to ask for.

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
| Type it in | What "Custom" was: an empty board to type the digits on, checked for exactly one solution and rated before play. A puzzle being typed in already goes on where it was |
| Paste | Opens the Import dialog and reads the clipboard into its box on that press ([import.md](import.md)): a puzzle string, a pencil-mark grid or a link |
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
| Paste: "A puzzle string, a pencil-mark grid or a link" | The Import dialog that opens, under its text box, while the box is empty: four chips, "81 characters", "Pencil-mark grid", "sudokUI link", "Another site's link", and the line "Dots or zeros for empty cells. A grid comes with its candidates" |
| Photo or file: "A printed puzzle, read from a picture"; Camera: "Aim it at a printed puzzle" | The line under the tiles ("A photo must show a printed puzzle"); for the camera, the note over its picture; a picture that could not be read says "Printed puzzles only; fill the frame with the grid, in good light, and try again" |
| "From a newspaper, a book or a screen"; "the digits of a photo land on the board first, the scanner's doubts in red, for you to check" | The note over the camera's picture, as in the Import dialog: "Printed puzzles: a newspaper, a book, a screen. Fill the frame with the grid; … The digits land on the board with the scanner's doubts in red, for you to check before playing."; and the board the digits land on, beside the photo: "Compare it with the board; the red cells are the scanner's doubts" |

The tiles are one component, `OwnDoors` (`src/ui/Dialogs.tsx`), which the
Import dialog has too ([import.md](import.md)): the same tiles, drawn the
same, and the same reading of a photo, `useScan`: one reader, one busy
state ("Reading…" on the tile), the same errors, shown under the tiles
and scrolled into view, as the camera's picture is. Where there is no
camera to offer (`navigator.mediaDevices.getUserMedia`), both leave the
tile out: the three that remain are two side by side and the third across
the row under them on a phone, three alike in a row from 600 px.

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
| Lines of words | No last line of one word where the browser knows how (`text-wrap: pretty` on notes and rows, `balance` on a card's line, a tile's name and the aim's line); a level and its rating in the search's lines never part |
| Notes | A part's notes stand under its boxes, 8 px under them and 4 px from each other: the two under the list of levels read as one foot |

Three things stand outside the three sizes, on purpose: the dialog's
title (the app's own, as on every dialog); the number in the stepper,
16 px, since a phone's browser zooms the page for a field under 16 px;
and the figures drawn inside the drawings and the dial, which are parts
of a picture and scale with it.

Aim for a rating is drawn by the same hand. The chips stand on a grid of
equal columns from the part's left edge to its right
([The controls](#the-controls)). The dial's figures all stand one
distance from its track and inside the drawing, 8 px over the number.
The number is 16 px (it was 20). Zoomed to 200% (160 px) the number has
a row to itself over its two buttons: beside them it had 28 px and
showed one digit of three.

Nothing moves when the menu opens or a part changes state: the drawings
are inline and sized by the stylesheet, the tables of a language are
loaded before the menu can be drawn in it, the chips' columns are counted
before the first paint, no control changes its size when chosen (a chip's
heavier edge is drawn inside it), the chart opens under everything it
could push, the search's row has its height from its first frame, and
the dial's hand is the one thing that turns.



### The way into Import

What opens Import says which way in through one door, `openImport(via)`
in `src/ui/App.tsx`, with `ImportWay`: New's Paste tile says `paste`, and
the clipboard is read on that press into the dialog's box; the menu row's
button says none. `ImportWay` is `'paste'` alone since the Import dialog
was redrawn: a photo, a file and the camera never cross, since the menu
and the dialog read them where their own tiles stand, with one component
([import.md](import.md), "One seam").

## The level in the top bar opens the menu

On a phone New is under the board, a scroll away. The level's badge in
the top bar, and the 🎲 of a hidden level, is a button that opens New game
(`.level-chip`, `src/ui/App.tsx`): the badge keeps its look (the button
around it is bare and gives it a finger's height, 40 px as the rating's
button has), and it is named "Easy: opens New game", "Difficulty hidden:
opens New game". Tap the number beside the badge to compare all three
ratings and switch the scale used on the board and in New. The help's
legend explains both buttons and describes the dial for the chosen scale.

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
a wide card. Under 280 px (a phone zoomed to 150%
or more, as Settings does) the dialog takes the screen less 16 px, a tile
takes a row, a level's range goes under its name, and a word wider than
its button breaks rather than leave it. Nothing scrolls sideways at 320 px
or at 160 px, in any of the three languages.

Aim for a rating on a phone: the chips stand in two rows of three equal
columns (in Norwegian, under 393 px, three rows of two), the dial takes
the part's width up to 300 px, and the number, the line and Find a puzzle
stand under it, across the part; from 600 px they stand beside the dial.
Under 360 px the chart's axis leaves 300 and 2000 out (in a wide typeface
they would touch 200 and 4000+). Under 280 px the dial keeps three of its
figures, larger (the two ends and 1000), the chart's axis its two ends,
and the chips stand one under the other. Snap and Cancel under the
camera's picture are 44 px high, here and in the Import dialog (they
were 40), one row from edge to edge of the picture in the hand's radius,
edge and name's size, Snap the filled one and Cancel the quiet one
(`.scan-acts`, the row the Share dialog draws its acts in). Under 360 px
a tile of "Your own puzzle" gives its sides to its name (8 px, a 20 px
icon 4 px before the name), so the longest name of one word
("Escribirlo") stays inside the tile's padding, in a wide typeface too. In Norwegian the heading's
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
  the line under them; the level part's foot and Surprise me's one line
  in it; the menu's line on a secret level, there for a game that keeps
  one and for no other; the six chips, a dot and a name each; Surprise
  me's mark (kept, saved, revealed, not on the next game, counted as
  new).
- `tests/e2e/newGame.spec.ts`: the same days in the browser, with the
  daily's full width out of season; a card as high as its words and no
  higher, its drawing a watermark off the corner or whole beside the
  words; on a narrow card the day's number some three lines high on the
  card's lower edge, and the drawing under every line of the words a
  texture (1.35:1 at the most against the bare card) for the round of
  drawings at 360, 375, 393 and 412 px in three languages and three
  looks; every main phone and a laptop, and 320 and 160 px, in three
  languages, with every tag beside its name or under it, the range on
  the name's line, a tile no higher than its name needs, one left and
  one right edge and 24 px between the parts; the words over the
  drawings in every look for every drawing; the heading of the levels
  followed by its list and the foot under it; the keyboard's order;
  Surprise me from the press to the reload and to Settings, and the menu
  the hidden level opens saying how to see it; the level in the bar; the
  four tiles, the camera's picture, its two buttons a finger's size, and
  its refusal, and three tiles without a camera.
- `tests/keepGame.test.ts`: what real work is, and which game stays where
  nobody is asked; every way in the app putting the game under way aside,
  one practice after another leaving the slot alone, an S that waits
  brought back; the question from each way in, Cancel changing nothing
  (the games, the clock, the pools, the draw), each answer, a reload while
  it stands, another game coming in under it, a page that does not hold
  the play, a puzzle still being made; a puzzle typed in, with and without
  a game behind it; links, Import, Back and Forward asking nothing; its
  words, in five languages and with the difficulty hidden.
- `tests/e2e/keepGame.spec.ts`: the same in the browser from the menu: the
  focus, the keys, Escape, Cancel and the ✕ back to the menu, the clock
  standing still, the reload, both answers and their toast; the question
  in front of whatever it was asked in, the calendar and Learn among them;
  a double press doing nothing wherever it lands; 320 px in five languages
  and both button styles, nothing cut off or out of sight.
- `tests/ratingSpread.test.ts`: the measured file; the percentile
  stretches; what a minute's search reaches (the answers off the
  histogram, the chance, on made-up spreads and the measured one); the
  one rule that draws an end in, and the figures as measured.
- `tests/aim.test.ts`: the scale, where its figures stand, what a level
  allows, the clamp (no impossible combination by a typed number, an
  angle or the keys), the dial's geometry, the chart's curves.
- `tests/aimSearch.test.ts`: what hits an aim, within ten and, above 500,
  within 2%, and which puzzle is the closest; the worker's loop with a
  generator of the test's own, and with the real one; the pools looked in
  first; the search as the menu runs it, on a clock of the test's own:
  stopped, timed out after a minute, cancelled, failed.
- `tests/e2e/aim.spec.ts`: the chips on their grid (the columns the rule
  asks for, every row from edge to edge, the dot and the name alike in
  each); the dial's figures clear of the ticks, one distance from the
  track, the ends' as mirror images, all inside the keyboard's ring; the
  needle dragged with a mouse and with a finger, a tap on the track, a
  touch beside the track scrolling the dialog; the keyboard; the number
  field; every main phone, a laptop, 320 and 160 px, in three languages.
- `tests/e2e/aimChart.spec.ts`: the chart under the controls, nothing
  above it moved, brought into view as far as that takes and at once
  under reduced motion, closed by its own button with the focus back on
  the ⓘ; its rows where the measurement puts them, the aim's line, the
  sentences for a screen reader, every look, every size.
- `tests/e2e/aimSearch.spec.ts`: a hit from the pool, hits the worker
  finds under and above 500, a search stopped and played from the
  closest, one ended by the minute (the page's clock is moved on: the
  product's minute is not made shorter) with the window in its line, a
  double click, a double tap and a triple click on Find a puzzle, the
  part holding still as the closest comes, another aim and the dialog
  closing ending it, a player without uniqueness served from the same
  pools, the words in Norwegian
  and Spanish. The searches that must go on without a hit are a search of
  the test's own in the worker's place (`standInSearch`,
  `tests/e2e/aimMenu.ts`): no aim the menu allows is rare enough any more
  to keep the worker's own search from hitting while a test looks on.

## sudokUI puzzles

A plain first visit draws a random Easy puzzle from the collection.
The opening draw skips S28 (sudokUI 1660, next highest 1340). It is
still available by number and in subsequent random draws.
Opening a saved game, a shared position, a daily puzzle or a practice
link takes precedence. The first visit from 1 to 24 December still opens
the day’s Advent door. The standard level list still uses the generator.

All 250 puzzles use the same 30 clue positions. Easy 234 from the artwork
is one of them. The boards were selected from unique puzzles generated
with that fixed pattern. The tests in `tests/logoPuzzles.test.ts` check
for duplicate patterns under digit renaming or a half-turn, a unique
solution, the published rating and the generator’s quality checks.

The app stores just the clue digits and score per board in
`src/content/logoPuzzles.json`. Starting one works offline and needs no
generation or rating request. Each level has an independent random order.
The browser remembers the indices already drawn in local storage under
`sudokui-logo-v1-<level>` (the space after the list is a mark of the
history's, `src/state/logoPuzzles.ts`). Once all 50 have appeared a new round starts.
If storage is unavailable the order lasts until the page closes. Changing
the order of the source data requires a new storage key.

The collection opens one level at a time, with two pages of 25 puzzles.
Numbers 1–50 follow the original HoDoKu scores from low to high, with ties
in source order. The fixed order in `src/content/logoPuzzles.ts` keeps
each number attached to its givens. Random uses the original draw history.
Picking a number or Next unsolved leaves that history alone. Picking the
current puzzle resumes it, and so does picking one that waits as the game
kept aside: it comes back where it was left, and the two change places. A
random draw passes over both while the round has another.

The local stats save keeps one record per eligible solve under
`logoRecords`, keyed by edition, level and number (for example
`s1-Easy-9`). Missing means unsolved. A null value means solved only
with help. A number is the fastest unaided time in milliseconds. Later
help never overrides a best. The same givens on a plain first visit or a
full puzzle link count too. Walkthroughs, part-way starts, practice,
Daily and Advent games do not earn collection progress. There is no
backfill from random draws and no per-puzzle reporting to the server.

A copy of the player's history from another device ([you.md](you.md))
brings its results on these puzzles too. The grid shows the better of the
two: a time without help beats a solve with help, and a faster time beats
a slower one (`joinS` in `src/state/history.ts`). While **Show my
progress** is off in You, a solved puzzle has a ✓ and nothing more. The
times, the word Aided, the counts and the line under the grid are away.
The numbers, Next unsolved and Random work as ever.
