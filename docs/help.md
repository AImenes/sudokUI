# The help: the controls drawn, and the rest in parts that open

The owner's decision of December 2026: "improve the information circle
content such that human eye is more intrigued on entry. Not met by wall of
text but rather controls and explanations, and should be easily found also
on phones." The help the ⓘ in the top bar opens ("How to play sudokUI",
`InfoDialog` in `src/ui/SettingsInfo.tsx`) was a list of thirteen buttons
and then eight sections of paragraphs, all open. It now opens on the
controls, drawn as they look, and the eight sections wait under them as
rows that open on a tap, each with a chip under the title that goes to
it. Every sentence it had is still in it.

## The chips

The eight parts stand under some thirty controls, several screens down
on a phone, and the owner asked that the explanations be "easily found
also on phones". So under the title, before the legend, stands a row of
chips, one to a part: the part's own heading, no new wording, in a
`<nav>` named "The parts of this page" (`PARTS` in `SettingsInfo.tsx` is
the one list the chips and the parts are drawn from). A tap, Enter or
Space on a chip opens its part, brings it to the top of the dialog (8 px
under its edge; the last parts as near it as the dialog scrolls) and puts
the focus on the heading's button, so a keyboard and a screen reader go
on from there. A chip only opens: the chip of an open part goes to it and
leaves it open.

From 700 px wide, the shortcuts form two rows of four. Their line
drawings are the same as those on the topic headings. Narrower screens
keep the labels alone and let them wrap according to the language.

Measured, with the system's typeface and with the wider one the CI
runner has (`tests/e2e/ci-fonts.conf`):

| Width | English | Norwegian | Spanish |
| --- | --- | --- | --- |
| A Pixel 7 (412 px) | 2 lines | 3 | 3 |
| 360 px | 3 | 3 | 3 |
| 320 px | 3 | 3 | 3 |
| 160 px (320 zoomed 200%) | 7 | 8 | 8 |
| A tablet, a desk (from 700 px) | 2, with the parts' icons | 2 | 2 |

To get there the chips are set small (11 px, 6 px of padding) and a
heading longer than a chip may be (11.5 em) goes on to a second line
inside it; the narrowest phones set Norwegian and Spanish a size down
(10.5 px, as the copies' words are there), with a long heading in up to
three lines. The icons are drawn only where the row has room for eight of
them, from 700 px. A chip is 36 px tall and its target the 44 px a finger
needs: it reaches into the gap between the lines. Zoomed to 200% the
chips stand a line each, or nearly, and are lower (28 px: a px is two of
a finger's there); a word wider than the dialog breaks.

## The legend

"What the buttons do" is a legend of the game screen's controls
(`ButtonHelp`, `src/ui/buttonHelp.tsx`), in the screen's own order from
top to bottom, in groups whose captions say where the controls sit, so a
button is found by its place:

| Caption | Entries |
| --- | --- |
| At the top of the screen | Level and rating; You (the player's title and number, where they have one); Timer and pause; Theme; How to play (the ⓘ); Settings |
| Entry modes, over the number keys | Digit, Corner, Centre, Colour; Multi |
| Number keys | Number keys: a key, and one with the all-placed dot |
| Under the number keys | Undo, Redo, Erase, Swap, Hide marks |
| The Assist box ("everything in this box counts as help") | Check, Hint, Scan, Steps, Chain, Auto candidates, Fill once, each marked "counts as help" |
| The last row, under the Assist box | New, Learn, Import, Share, Restart |

The legend follows the screen it is opened over, by the stylesheet's own
media queries (`useMedia`):

- Beside the board (wider than 860 px) the menu row is the first row of
  the column, so its group comes second and is captioned "The first row
  beside the board".
- The theme button is listed where the bar has one (wider than 560 px),
  Multi where there is a touch screen, the clock where "Show timer" is on
  (off, the entry is "Pause").
- [You](you.md) appears once the player earns a title, if they have left
  the shortcut on and are outside practice (`useYouChip`). A narrow header
  shows just the badge. When space allows, the title and current rating sit
  beside it. The shortcut gives way to the puzzle when space runs out.
  The guide also tells players they can always open You from Settings.
- While "Hide difficulty while playing" hides the level, or the game
  keeps its level secret by its own mark (Surprise me: new-game.md), the
  legend draws the 🎲 chip and tells no level or rating.
- The level's badge is a button that opens New game (new-game.md), and
  the legend says so at both ends: "Tap the level to open New game."
  under Level and rating, hidden or told, and "The level at the top of
  the screen opens it too." under New. The legend explains that tapping
  the number compares all three ratings. The New entry describes the
  dial on the selected scale, with a level filter only for HoDoKu.
- The mode in use is the filled one, and the theme button shows the look
  a press goes to, as the bar's does (`themeIcon`, which `App.tsx` wears
  too).
- Over a paused game the pause button's copy shows ⏵, the sign to go on,
  as the bar's button does (`pauseIcon`, shared the same way).

### An entry

On the left the control as the screen draws it, small (`.key-copy`); on
the right its name and one short line. The copy is a picture: `<span>`s,
never a button, `aria-hidden`, with no pointer events. It wears the real
control's own class where the stylesheet knows that control by a class
alone (`.icon-btn`, `.mode-btn`, `.num-btn` with its dot, `.level-badge`,
`.timer`, the Multi switch's track and knob), so a theme's changes to it
come with it; the rows' buttons, which the stylesheet knows as buttons,
are drawn by `.copy-btn` from the same variables (`--panel`, `--edge`,
`--text`). A copy's words are never cut in the middle: Auto candidates'
sign stands over its words, not before them, so that "candidates" has the
copy's whole width. The top bar's copies are marked as the bar's (`.bar-copy`): the
Christmas look gives the bar inks of its own, on its deep pine (snow for
its words, a lighter ink for three of the levels' badges), and the
stylesheet gives those inks to `.topbar` and `.bar-copy` in one rule. Icons are the buttons' own (`SwapIcon`, `EyeIcon`, the
characters of `BUTTONS` and `MENU`), and the modes come from the one list
the mode row is drawn from (`MODES`).

Where there is more to say than a line holds, the rest opens on a tap of
the entry: the name is a `<button aria-expanded>` whose target is the
whole entry, and the rest is the entry's further sentences (`more`). What
a button said before is its line and its rest together, word for word but
for a full stop where a colon or semicolon stood (Erase, Hide marks,
Chain, Swap). `textOf(t, name)` joins them again for the question asked
before the first assist (`Controls.tsx`).

A closed entry shows two lines of its line at the most
(`-webkit-line-clamp`), whatever the width, the language and the typeface.
A line cut that way makes its entry one that opens too (measured in
`ButtonHelp`), and open, it is whole. An entry is a term and its
definition (`<dl>`, `<dt>`, `<dd>`); each group is a `role="group"` named
by its caption, a level-5 heading.

## The parts

The eight sections are rows under the legend (`Part`), each a card with a
small icon, its heading and one line on what is inside, closed at first:

| Part | Its line |
| --- | --- |
| 🔢 The basics | The one rule, and where every word is explained. |
| ✏️ Entry modes | Big digits, two kinds of pencil marks, and colours. |
| 📝 Candidates | Filling in, updating, swapping and checking pencil marks. |
| 📊 HoDoKu rating | How a puzzle gets its number, and the levels. |
| 🎯 Hints & practice | What a hint shows, and what counts as help. |
| 👆 Touch | Tap, drag and hold: selecting and writing with a finger. |
| ⌨️ Keyboard | Every key and what it does, in one table. |
| 📲 Offline and install | Play without a connection, install the app, send feedback. |

The heading stays a level-4 heading and holds the button
(`aria-expanded`, `aria-controls`, described by the line); the button's
target is the whole row. A tap, Enter or Space opens a part, and several
may be open at once. Inside, the text is a point to a sentence (`<ul
class="help-points">`), the keys are the table they were, the rating has
its summary, its link and the levels' table, with a point over the table
that says its ranges are HoDoKu's (the number on the board may be
sudokUI's own, on another scale), and the links and buttons go
where they went: Learn's techniques, glossary and rating, the repository,
the report dialog. The version and "what's new" stay in sight at the foot.

A part's line is short enough to stand whole in its two lines on a phone
of 360 px or more, in the three languages and both typefaces: three of
them first ran to a third line and ended in "…", and were shortened.

The long paragraphs were split at their sentences into keys of their own,
in English and, at the same places, in the Norwegian and Spanish that were
reviewed; no wording changed. The rating's summary comes whole, from the
guide's own file, and is split where the help draws it (`sentences`), by
a pattern without a lookbehind: Safari before 16.4 refuses one, the build
still serves those iPhones and iPads (`vite.config.ts`, `build.target`),
and the first split took the whole app down on a tap on the ⓘ there.
`tests/oldBrowsers.test.ts` holds that no pattern in `src` has one (two
of the hints' had).

## Found while closed

A closed part and a closed entry's rest are hidden "until found"
(`useUntilFound`: `hidden="until-found"`, set on the element since React
writes `hidden` as yes or no). Where the browser knows it (Chromium, and
the others as they come to it), find-in-page reads the closed text, shows
it, and the `beforematch` event opens the part for good. Elsewhere it is
plainly hidden.

## On a phone

- The chips to the parts are in the first view, in two lines on a Pixel 7
  in English and three at the most on any phone ("The chips", above).
- One column on a phone; two where the dialog has room for two (it is up
  to 860 px wide: a desk, a tablet).
- A row that opens is 60 px tall or more, well over a finger's 44.
- Before a tap no paragraph on show is longer than two lines: a line and
  a teaser are cut at two, and what is cut opens.
- Under 280 px (a phone zoomed to 150% or more) the dialog takes more of
  the screen, an entry stands its copy over its words, the Assist box's
  note steps aside (each of its entries says "counts as help"), the two
  tables stand a cell under a cell, and a word wider than the card breaks.
  Nothing scrolls sideways at 320 px or at 160 px.
- Under 180 px (a 320 px phone at 200%) a part's small icon steps aside:
  between it and the chevron the heading's column was 62 px, less than
  "HoDoKu" or "Keyboard" is wide in a wide typeface, so the heading and
  its line have the card to themselves beside the chevron. A heading's
  word still wider than its column ("grunnleggende", a caption's
  "Skrivemoduser") breaks at a syllable, with a hyphen, and only there
  (`src/ui/headingWords.tsx`, docs/translations.md "A heading's long
  words"; `tests/e2e/headings.spec.ts`).

## Tests

`tests/help.test.ts`: the chips, their row's name and their words in the
three languages; the groups, captions and entries; each entry's line
and its rest; each copy's markup, the bar's copies marked; what follows
the settings, the season and a paused game; the parts with their teasers,
closed; every point of every part, the keys' table and the levels' table;
and the question before the first assist. `tests/e2e/help.spec.ts`: a
Pixel 7's first view, the chips in it; a chip's target, and what a tap,
Enter and Space on one do; the legend against the page behind it, on a
phone and at a desk; a copy's colours, shape, icon and word against the
real control's, and the top bar's in the Christmas look; the pause
button's copy over a paused game; that a copy cannot be pressed and is
not read out; tap, Enter and Space, several open at once; `beforematch`;
the links; the seven looks, closed and open; the help opened on a browser
that refuses a lookbehind; and 412, 360, 320 and 160 px in the three
languages, with the chips' lines and no teaser cut at 360 px or more. The ledger of what the dialog said
before, numbered, with where each sentence now stands, was kept while it
was rebuilt; `tests/help.test.ts` holds every one of them.
