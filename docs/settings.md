# Settings in parts

The owner's decision of December 2026: "Now the settings are just a
random list of stuff. Sort them into more logical parts." The dialog
(`SettingsDialog`, `src/ui/SettingsInfo.tsx`) had the language choice, one
long "Appearance" list of unrelated rows, and then Assist, Practice,
Candidates, Daily puzzle and Counting plays. It now has eight parts, in
the owner's order, with the rows in the owner's order (as regrouped on 19
December 2026, below):

| Part | Rows |
| --- | --- |
| Language | the language choice |
| Look | Theme, Doors wear the Christmas look (in its season, or with a door on the board), Board typeface, App typeface, Nutella the poodle, Celebrate a solved puzzle |
| Highlights | Highlight row, column and box; Highlight matching digits, and under it, indented as a part of it, Frame highlighted pencil marks (which a long press on a digit uses too, highlighting.md); Highlight cells with two candidates; Tint digits by value, and Tint strength while it is on; Show conflicts |
| Pencil marks | Corner marks (3×3, Corners first or Two rows; until 19 December 2026 the switch Corner marks keep their place, pencil-marks.md); Candidates go in; Keep candidates when Auto is switched off |
| Playing | Show timer; Hide difficulty while playing; Scroll by swiping over the board; Track two sets of cells, and The two colours while it is on |
| Engine and Hints | Hints and Steps use (HoDoKu's techniques first, or All of sudokUI's techniques); Use uniqueness in hints; Ask before the first assist |
| Practice | Jump to the technique |
| Data and Privacy | Send my daily times automatically; Help count plays, including offline ones; Leave this device out of the counts; the link "What is sent, exactly" |

Nothing about a setting changed with the move: what it does, the key it is
stored under, its label, its hint and when it shows. (Since the New game
menu's change, new-game.md: "Hide difficulty while playing" also shows as
on while the game on the board keeps its level secret by its own mark, a
Surprise me game; switching it off there shows that game's level and
rating and leaves the stored setting off. Its hint says so.)

## Independent typefaces and project links

The board keeps its existing `font` preference. DM Sans and Bitter are
available alongside the five system choices. The separate `appFont` key
controls the interface, with Classic as the fallback on old saves. Both
[local typefaces](../src/ui/fonts/) work offline. The logo uses its own
lettering regardless of the player's choices.

Settings opens with Send feedback, GitHub Issues (public), Privacy and
Why sudokUI. The Android tester invitation still follows its existing
eligibility and expiry rules. Find it near the end of Settings.

The release and the short commit are together in Settings and at the
left below the playing controls. Each points to its own source on GitHub.
An offline install keeps the revision it was built from. A build without
Git or CI metadata shows only the version. The dedication stays at the
right. The Learn button and its keyboard shortcut still open the guides.

## Engine and Hints, Practice, Data and Privacy (19 December 2026)

The owner, on the evening of 19 December 2026: "We should make a section
in settings called Engine and Hints, and put all of that stuff there. Let
practice be its own section. Also remove the daily puzzle section and move
the automatic sending of times into Privacy section and rename it to Data
and Privacy."

- **Engine and Hints** holds what decides the hints and Steps: the new
  choice "Hints and Steps use" (docs/engines.md; docs/hodoku-rater.md,
  part 3.76), the uniqueness setting beside it, since the two work
  together, and "Ask before the first assist". The choice is a row of two
  buttons stacked one under the other (`.segmented.choices`), since the
  two labels do not fit side by side on a phone in German or French. It
  is stored as `hintTechniques`, `'hodoku'` (the default) or `'all'`; a
  player who never opens Settings gets HoDoKu's techniques first. Neither
  row here changes the rating: the hints say so.
- **Practice** keeps its one row, "Jump to the technique". Practice
  always uses every technique sudokUI knows, whatever the choice above:
  a practice puzzle is about a technique that may be sudokUI's own.
- **Data and Privacy** is what was Privacy (and before that "Counting
  plays"), with the daily's one row, "Send my daily times automatically",
  moved in at the top. The "Daily puzzle" part is gone. What the row does
  is unchanged: it sends the daily's time only. Sending the time of every
  unassisted solve waits on the owner's approval of what is sent (docs/
  hodoku-rater.md, "Later the same evening").

The headings, in the dialog's order:

| English | Norsk | Español | Deutsch | Français |
| --- | --- | --- | --- | --- |
| Language | Språk | Idioma | Sprache | Langue |
| Look | Utseende | Aspecto | Aussehen | Apparence |
| Highlights | Fremheving | Resaltado | Hervorhebungen | Surbrillance |
| Pencil marks | Notater | Anotaciones | Notizen | Notes |
| Playing | Under spillet | Durante la partida | Beim Spielen | En jeu |
| Engine and Hints | Motor og hint | Motor y pistas | Engine und Hinweise | Moteur et indices |
| Practice | Øving | Práctica | Üben | Entraînement |
| Data and Privacy | Data og personvern | Datos y privacidad | Daten und Datenschutz | Données et confidentialité |

The two choices read "HoDoKus teknikker først" and "Alle sudokUIs
teknikker", "Primero las técnicas de HoDoKu" and "Todas las técnicas de
sudokUI", "Zuerst die Techniken von HoDoKu" and "Alle Techniken von
sudokUI", "D’abord les techniques de HoDoKu" and "Toutes les techniques de
sudokUI". "Practice" carries a context (`Practice||a part of Settings`),
since the same English word is a tab elsewhere.

## A part is a card

Each part is a card of its own (`Group`, `.setting-card`): its heading at
the top, its rows under it, a 1 px edge, 12 px corners and the page's soft
ground (`--bg-soft`) inside the dialog's panel, as a level in New game
has, so a card is told from the dialog in every theme. A card is a
`role="group"` named by its heading, so a screen reader announces the part
on the way in. The language choice is the whole of its card: the heading
is its label, shown once.

On a phone the dialog gives up the room the cards' edges take (14 px of
padding up to 480 px wide, the card 10 px), so on a 320 px phone a row has
238 px where it had 248. Under 280 px (a phone zoomed to 150% or more) the
dialog takes all but 16 px of the screen with 12 px of padding and the
card 7 px, so on a 320 px phone at 200% a row has 104 px where it had 88;
there a switch takes a line of its own under its words, since beside them
the words had a column no word fits and the switch was pushed past the
edge; a word wider than the card breaks rather than leave it; and under
180 px the title is 14 px, so "Innstillinger" and the close button fit
side by side. The nine swatches of a set's colour (318 px of them on a
phone) go on to a second line where the card is narrower.

## Choices under their words (19 December 2026)

A row whose choices are many or long puts them under its words at every
width: the theme, the language, the board's typeface and "Hints and Steps
use" (`.choice-row`, as the theme row already did), and Corner marks with
its three drawings (`.corner-row`). On a wide screen these
rows used to set their choices beside their words, so the words were
squeezed to a word a line, the five languages ran past the card's edge,
and the two long choices of "Hints and Steps use" were squeezed to a
letter a line. The owner saw the language row; screenshots for the merge
showed the rest. The two short choices of "Candidates go in" still sit
beside their words. The long choices are one to a line, at most 260 px
wide on a wide screen and the card's width on a phone.

## Tests

- `tests/settingsGroups.test.ts`: the parts, their order and each part's
  rows by label; every row the dialog had on main before the sorting
  (c8e9513) still there exactly once (Corner marks keep their place as its
  successor, Corner marks), with the added Hints and Steps use, and no
  other; the rows that show on
  a condition showing on it, right after the row they belong to; every row
  and heading inside a card, each card a group named by its own heading;
  the privacy link last in Data and Privacy, and that card last; the
  headings in Norwegian and Spanish, and the old ones gone from the tables.
- `tests/e2e/settingsGroups.spec.ts`, also: on a desktop (1366 px) and a
  phone (360 px), in the five languages, every row's words take half its
  card or more, no control reaches past the card, a row of three choices
  or more or of long choices has them under its words, and each long
  choice is 200 px or wider with its label on one line.
- `tests/hintTechniques.test.ts`: the choice's default, and what each
  choice gives the hints and Steps (docs/engines.md).
- `tests/e2e/settingsGroups.spec.ts`: each card holds its heading and its
  rows, the cards one under another in order, 10 px or more apart; in the
  five looks and in Match device on a light and a dark device, the card's
  ground and edge told from the dialog's and every word on it at 4.5:1 or
  more; on a 360 px phone a heading on one line, the first row's words
  within 40 px of the card's top, and rows under a heading scrolled to the
  top; at 320 px and at 160 px, in the three languages and with every row
  showing, no control, box or word past its card, nothing scrolling
  sideways, the title beside the close button.
