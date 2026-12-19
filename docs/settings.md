# Settings in parts

The owner's decision of December 2026: "Now the settings are just a
random list of stuff. Sort them into more logical parts." The dialog
(`SettingsDialog`, `src/ui/SettingsInfo.tsx`) had the language choice, one
long "Appearance" list of unrelated rows, and then Assist, Practice,
Candidates, Daily puzzle and Counting plays. It now has eight parts, in
the owner's order, with the rows in the owner's order:

| Part | Rows |
| --- | --- |
| Language | the language choice |
| Look | Theme, Doors wear the Christmas look (in its season, or with a door on the board), Board typeface, Nutella the poodle, Celebrate a solved puzzle |
| Highlights | Highlight row, column and box; Highlight matching digits, and under it, indented as a part of it, Frame highlighted pencil marks (which a long press on a digit uses too, highlighting.md); Highlight cells with two candidates; Tint digits by value, and Tint strength while it is on; Show conflicts |
| Pencil marks | Corner marks (3×3, Corners first or Two rows; until 19 December 2026 the switch Corner marks keep their place, pencil-marks.md); Candidates go in; Keep candidates when Auto is switched off |
| Playing | Show timer; Hide difficulty while playing; Scroll by swiping over the board; Track two sets of cells, and The two colours while it is on |
| Hints & practice | Ask before the first assist; Use uniqueness in hints; Jump to the technique |
| Daily puzzle | Send my daily times automatically |
| Privacy | Help count plays, including offline ones; Leave this device out of the counts; the link "What is sent, exactly" |

Nothing about a setting changed with the move: what it does, the key it is
stored under, its label, its hint and when it shows. (Since the New game
menu's change, new-game.md: "Hide difficulty while playing" also shows as
on while the game on the board keeps its level secret by its own mark, a
Surprise me game; switching it off there shows that game's level and
rating and leaves the stored setting off. Its hint says so.) Privacy is what was
"Counting plays". The headings are Språk, Utseende, Fremheving, Notater,
Under spillet, Hint og øving, Dagens oppgave, Personvern and Idioma,
Aspecto, Resaltado, Anotaciones, Durante la partida, Pistas y práctica,
Sudoku del día, Privacidad.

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

## Tests

- `tests/settingsGroups.test.ts`: the parts, their order and each part's
  rows by label; every row the dialog had on main before the sorting
  (c8e9513) still there exactly once, and no other; the rows that show on
  a condition showing on it, right after the row they belong to; every row
  and heading inside a card, each card a group named by its own heading;
  the privacy link last in Privacy; the headings in Norwegian and Spanish,
  and the old ones gone from the tables.
- `tests/e2e/settingsGroups.spec.ts`: each card holds its heading and its
  rows, the cards one under another in order, 10 px or more apart; in the
  five looks and in Match device on a light and a dark device, the card's
  ground and edge told from the dialog's and every word on it at 4.5:1 or
  more; on a 360 px phone a heading on one line, the first row's words
  within 40 px of the card's top, and rows under a heading scrolled to the
  top; at 320 px and at 160 px, in the three languages and with every row
  showing, no control, box or word past its card, nothing scrolling
  sideways, the title beside the close button.
