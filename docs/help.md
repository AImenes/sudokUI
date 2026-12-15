# The help: the controls drawn, and the rest in parts that open

The owner's decision of December 2026: "improve the information circle
content such that human eye is more intrigued on entry. Not met by wall of
text but rather controls and explanations, and should be easily found also
on phones." The help the ⓘ in the top bar opens ("How to play sudokUI",
`InfoDialog` in `src/ui/SettingsInfo.tsx`) was a list of thirteen buttons
and then eight sections of paragraphs, all open. It now opens on the
controls, drawn as they look, and the eight sections wait under them as
rows that open on a tap. Every sentence it had is still in it.

## The legend

"What the buttons do" is a legend of the game screen's controls
(`ButtonHelp`, `src/ui/buttonHelp.tsx`), in the screen's own order from
top to bottom, in groups whose captions say where the controls sit, so a
button is found by its place:

| Caption | Entries |
| --- | --- |
| At the top of the screen | Level and rating; Timer and pause; Theme; How to play (the ⓘ); Settings |
| Entry modes, over the number keys | Digit, Corner, Centre, Colour; Multi |
| Number keys | Number keys: a key, and one with the all-placed dot |
| Under the number keys | Undo, Redo, Erase, Swap, Hide marks |
| The Assist box ("everything in this box counts as help") | Hint, Check, Steps, Scan, Chain, Auto candidates, Fill candidates, each marked "counts as help" |
| The last row, under the Assist box | New, Learn, Import, Share, Restart |

The legend follows the screen it is opened over, by the stylesheet's own
media queries (`useMedia`):

- Beside the board (wider than 860 px) the menu row is the first row of
  the column, so its group comes second and is captioned "The first row
  beside the board".
- The theme button is listed where the bar has one (wider than 560 px),
  Multi where there is a touch screen, the clock where "Show timer" is on
  (off, the entry is "Pause").
- While "Hide difficulty while playing" hides the level, the legend draws
  the 🎲 chip and tells no level or rating.
- The mode in use is the filled one, and the theme button shows the look
  a press goes to, as the bar's does (`themeIcon`, which `App.tsx` wears
  too).

### An entry

On the left the control as the screen draws it, small (`.key-copy`); on
the right its name and one short line. The copy is a picture: `<span>`s,
never a button, `aria-hidden`, with no pointer events. It wears the real
control's own class where the stylesheet knows that control by a class
alone (`.icon-btn`, `.mode-btn`, `.num-btn` with its dot, `.level-badge`,
`.timer`, the Multi switch's track and knob), so a theme's changes to it
come with it; the rows' buttons, which the stylesheet knows as buttons,
are drawn by `.copy-btn` from the same variables (`--panel`, `--edge`,
`--text`). Icons are the buttons' own (`SwapIcon`, `EyeIcon`, the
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
| 📝 Candidates | What Fill, Auto, Swap and Check do with your pencil marks. |
| 📊 HoDoKu rating | How a puzzle gets its number, and the levels from Easy to Extreme. |
| 🎯 Hints & practice | What a hint shows, why it asks about your marks, and what counts as help. |
| 👆 Touch | Tap, drag and hold: selecting and writing with a finger. |
| ⌨️ Keyboard | Every key and what it does, in one table. |
| 📲 Offline and install | Play without a connection, install the app, send feedback. |

The heading stays a level-4 heading and holds the button
(`aria-expanded`, `aria-controls`, described by the line); the button's
target is the whole row. A tap, Enter or Space opens a part, and several
may be open at once. Inside, the text is a point to a sentence (`<ul
class="help-points">`), the keys are the table they were, the rating has
its summary, its link and the levels' table, and the links and buttons go
where they went: Learn's techniques, glossary and rating, the repository,
the report dialog. The version and "what's new" stay in sight at the foot.

The long paragraphs were split at their sentences into keys of their own,
in English and, at the same places, in the Norwegian and Spanish that were
reviewed; no wording changed.

## Found while closed

A closed part and a closed entry's rest are hidden "until found"
(`useUntilFound`: `hidden="until-found"`, set on the element since React
writes `hidden` as yes or no). Where the browser knows it (Chromium, and
the others as they come to it), find-in-page reads the closed text, shows
it, and the `beforematch` event opens the part for good. Elsewhere it is
plainly hidden.

## On a phone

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

## Tests

`tests/help.test.ts`: the groups, captions and entries; each entry's line
and its rest; each copy's markup; what follows the settings and the
season; the parts with their teasers, closed; every point of every part,
the keys' table and the levels' table; and the question before the first
assist. `tests/e2e/help.spec.ts`: a Pixel 7's first view; the legend
against the page behind it, on a phone and at a desk; a copy's colours,
shape, icon and word against the real control's; that a copy cannot be
pressed and is not read out; tap, Enter and Space, several open at once;
`beforematch`; the links; the seven looks, closed and open; and 412, 320
and 160 px in the three languages. The ledger of what the dialog said
before, numbered, with where each sentence now stands, was kept while it
was rebuilt; `tests/help.test.ts` holds every one of them.
