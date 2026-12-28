# Learn

The place the menu row's Learn opens: two parts, each a dialog of its
own, joined by a switch (`HubTabs` in `src/ui/HubTabs.tsx`). **Practice**
(`src/ui/Practice.tsx`) is every technique that can be practised, by
level, then the ones that cannot and why. The player's record stood last
in it until 25 December 2026, and is now a page of [You](you.md).
**Theory** (`LearnDialog` in `src/ui/Learn.tsx`) is the guide: Techniques,
Intuition, How to solve, Glossary and HoDoKu rating. What the list holds
and what its figures mean is [technique-stats.md](technique-stats.md); the
texts and their languages are [translations.md](translations.md); the
pages built from the same texts are [search.md](search.md) and are not
drawn here.

The owner, 17 December 2026: "do a facelift (UX) for the Learn button as
well! Now New, Import Share are really beautiful. Dont get me wrong.
Learn is not that bad! But can you get it more in the style of New,
Import and Share?" So Learn is drawn by the New game menu's hand
([new-game.md](new-game.md), "One hand"), whose custom properties its
two dialogs take (`.modal.new-dialog, .modal.import-dialog,
.modal.share-dialog, .modal.learn-dialog`), as the Import and the Share
dialog are ([import.md](import.md), [share.md](share.md)). The look and
the layout changed; every text of the learning content, what every
control does, every way in (`LearnTarget`), the term's popover, the way
back, the remembered scroll, the search and the orders, the keys of the
tab rows (`src/ui/tabRow.ts`), the roles and the names are as they were.

## What was wrong, and what each part became

| Before | Now |
| --- | --- |
| Two segmented rows stacked at the top of Theory, the second wrapping two of its five names onto two lines; nothing drew which row chose the part and which the page | Two kinds of row: the Share dialog's switch (one box, two halves) chooses the part, and under it a line of words on a rule chooses the page ([The top](#the-top)) |
| Practice opened with a paragraph of four sentences before the first thing to press | Practice opens with its first level; what the paragraph said stands under the list, shorter ([What was cut or moved](#what-was-cut-or-moved)) |
| A row of the list was three loose lines (name, how often, "not yet") beside an outlined button; a level's heading was a badge and capitals; nothing was boxed | A level is one of the menu's headings, with the level's dot, over one box of rows by the menu's measures ([Practice](#practice)) |
| Techniques opened with a search field, a select of full width and a cloud of fourteen family chips: a third of a phone's screen before the first technique | The search and the order share one row, and the families are one row of chips that scrolls sideways ([Techniques](#techniques)) |
| The reading pages and the record's table each had sizes and spaces of their own (12, 12.5, 13.5, 14, 14.5 and 16 px; 2, 6, 10, 14, 22 and 28 px) | One rhythm and the hand's sizes ([The reading pages](#the-reading-pages)) |
| The dialog was as high as what it held, so its top moved when a page was short (a search that found nothing) | Both dialogs are one size, and a scrollbar that takes room keeps it: the top keeps its place |
| A glossary entry's "See" list could end a line before a comma or leave its full stop alone on the next | A term and the comma or the full stop after it never part, as in running text |

## The top

Two levels, drawn as two different things, so a glance tells which part
and which page:

- **Which part**: the Share dialog's switch (`.hub-tabs`): one box with
  the hand's edge and radius, two halves from edge to edge, 44 px high,
  each a name in the name's size. The chosen half wears the chip's mark,
  a heavier edge in the text's own ink drawn inside, and neither changes
  its size. The halves had an emoji each (🎯, 📖); they have their names
  alone now, as the Share dialog's halves do.
- **Which page** (Theory only, `.learn-tabs` in its frame
  `.learn-tabs-rule`): a line of words in the line's size, 12 px apart,
  on a rule from edge to edge; the chosen word is in the text's ink over
  a heavier stretch of the rule (2 px), the others muted. Every tab has
  the same weight and the same 2 px under it, chosen or not, so none
  changes its size. A tab is 44 px high.

No tab's name takes two lines. On a wide window the five stand side by
side; on a phone they do not fit (296 px at 360 px, and
"HoDoKu-vanskelighetsgrad" alone is 165), so the row scrolls sideways
without a bar of its own, fades at an end where more tabs wait
(`data-more`, set by `sideways()` in `Learn.tsx`), and the chosen tab is
brought into sight with room for its neighbour to show (`useTabsInSight`:
by the row's own scroll, since `scrollIntoView` would move the dialog
too). The arrow keys, Home and End choose as before, and the tab chosen
scrolls into sight. On a phone zoomed to 150% or more (under 280 px) a
tab is at most as wide as the row and its long word breaks at a syllable,
the one place a tab's name takes two lines.

Practice and Theory share one frame 88% of the window high
(`.modal.learn-dialog`). It grows to 656 px wide in English and Norwegian
and 736 px in French, Spanish and German. The switch stays in place when the
player changes tabs or a translation arrives. The extra desktop width
leaves room for the player's figures and both engine labels beside a
technique.

## Practice

The search below the Practice and Theory tabs filters both practice rows and the explanations
for techniques that cannot be practised. A localized name or its English
equivalent works, ignoring accents, spaces and punctuation. Escape clears a
query first. A second Escape closes the dialog. Opening Theory from a
result and going back to Practice restores the query and the position in
the list. The unfiltered view has one line above the first level, once
there is a record: "Your record", which opens it in You, with the daily
streak before it from two days on.

A level is a part as the menu's are: one of its headings (a row 32 px
high: the level's dot in the level's colour as the menu's levels have
it, the level in the text's ink, what it asks after it in the heading's
own) and, 8 px under it, one box of rows, the menu's list of levels
(`.practice-rows` shares `.level-rows`' rules). Parts are 24 px apart.

A row, by the menu's measures (10 px over and under, 12 at the sides,
58 px high):

- the technique's **name**, 15 px bold: still the way into its theory,
  and the row around it is too, as a row of the menu is its level's
  button (the link's reach is the whole row; its look, a hair's line
  under the name, is the name's alone);
- one **line** under it, 13 px, showing how often sudokUI used the
  technique in [the sample](frequency.md). A small “rare” tag appears
  below a displayed frequency of one in 100.
- the player's **standing**, centred alongside the name and frequency,
  the engine labels and Practice. A ✓ marks a learned technique
  (`LEARNED_AT`). At 584 px and above the tag reads “3 unaided · 1 hinted”.
  On narrower screens it shows “3 · 1” with the full text available to
  screen readers. Very long counts can move below the name. No tag
  appears until the player has a record for this technique, or while
  "Show my progress" is off (in You).
- the **act** at the right, over both lines: the menu's quiet pill
  (Surprise me's), 32 px high in a target of 44 px, the same in every
  row, since the list has no single main act. Its green dot still says
  that a puzzle is ready.

The techniques that cannot be practised are one box that opens, its name
a row of the list's height with a small arrow at its end.

The record was the last part here, where the owner had placed it on 1
December 2026. On 25 December it moved to You, where all the player's
progress is ([you.md](you.md)), with the look it had: a table on a wide
window, and on a phone a block per level, its dot and name on a line and
the four figures under it, two by two, each with its column's name. The
list is still no course.

On the first screen of a small phone (360 by 640) Practice showed four
whole rows; it shows five.

## Techniques

- **The search and the order**, one row: the field takes the room (44 px
  high, 16 px, since a phone's browser zooms the page for a field under
  that), the order stands at its right, the browser's own list in the
  hand's box with an icon before its words. On a phone the order is the
  icon alone in a square of 44 px, the list lying over it unseen, and the
  heading of the list says which order is chosen ("Easiest first", or the
  families' own names).
- **The families**, one row of chips that scrolls sideways and fades
  where more wait (`ChipRow`): fourteen chips never make a cloud. A chip
  is the menu's pill, 32 px high in a target of 44. A mouse's wheel, which
  only turns up and down, moves the row sideways while it has somewhere
  to go. The Intuition guide's chips are the same row.
- **A family** is a part under the menu's heading, with its line under
  it, and its cards 8 px apart.
- **A card**, closed: the menu's box and a row of its measures. A small
  arrow, the name in the name's size, and at one right edge in every
  card the level's tag (the top bar's badge in the label's size) and the
  score (the menu's tag, 40 px wide, so the level's tag ends at one edge
  too); under the name, from its left edge, the kin line, what the
  technique is, and the player's play with it, all in the line's size.
  The play is left out while "Show my progress" is off (in You), and the
  order "Learn next first", which is made of it, is then not in the list.
- **A card**, open: under the row, from the name's left edge, the labels
  in the label's capitals ("Why it works", "How to spot it", "Worked
  example"), the words in the line's size, the worked example a picture
  with the Import board's 6 px, and the acts ("Practice this technique",
  "Is it on my board?", "Open as a page ↗", and "Open this position on
  the board" under the example) in one look: the hand's box, 44 px high,
  the line's words. On a wide window they are one row; on a phone they
  fill their rows from edge to edge. "Is it on my board?" is help, and asks
  the same question as the Scan button; Cancel comes back to the card, still
  open. On a paused game the question, or Scan, waits behind the pause card.

## The reading pages

Intuition, How to solve, Glossary and HoDoKu rating keep one rhythm:

| What | The rule |
| --- | --- |
| Parts | 24 px from what stands before (`.learn-group`, a section of the Intuition guide, a point of the rating) |
| Headings | 8 px over what they head. An idea, a family and a group of the glossary have the menu's heading (the label, in capitals, a row 32 px high); a section of prose has a heading in the name's size |
| Prose | The name's size at the regular weight, 15 px on 24: the leads, the guides' paragraphs, the rating's points, "like I'm 12". Paragraphs are 12 px apart |
| Lines | 13 px on 20: a definition, a caption, a note, a card's words, the tables |
| Boxes | The hand's radius and edge wherever a thing is boxed: a group of the glossary (one box, an entry a row: its word in the name's size, what it means in the line's), "like I'm 12", the dates of the history, the levels' table |
| Measure | Prose and definitions stay within 34 em, about 75 characters per line. |
| Pictures | 6 px, the Import board's: the worked examples and the Intuition guide's diagrams |

The last page's text is about HoDoKu's rating and stands under a button
about sudokUI's own, so it always has its own heading, HoDoKu rating,
whichever of the two the player shows (28 December 2026). The glossary has
an entry for each of the three ratings and one for the player's own.

## One hand

| What | Here |
| --- | --- |
| Spaces | 4, 8, 12, 16 and 24 px: 24 between parts, 8 under a heading and between cards, 12 between paragraphs and inside a box, 16 from the top to the page |
| Text | The label, 11 px (a heading, a label in a card, a tag, a level's badge); the line, 13 px (a row's and a card's line, a tab, a chip, an act, a note, a definition); the name, 15 px (a half of the switch, a technique, a glossary word, a section's heading, and the prose at the regular weight) |
| Boxes | One radius, 12 px, and one edge, 1 px: the switch, a level's rows, the fold, the record (now in You), the field, the order, a card, an act, a group of the glossary, the tables, the term's popover. A pill (the act of a row, a chip, a tag) is round |
| Edges | Every part starts at one left edge and ends at one right edge; the rows that scroll sideways end at it too, fading |
| Chosen | The chosen half of the switch: the chip's heavier edge in the text's ink, drawn inside. The chosen tab: the text's ink over 2 px of it. Neither changes its size |
| Colour | For meaning only: a level's dot and badge, the quiet ✓, the green dot of a puzzle that is ready, the look's accent under a pointer, on the card or the entry a link asked for, and under a term |
| Targets | 44 px or more, high and wide: a half, a tab, a chip, a row's act (and the row itself, for its name), the field, the order, a card's row, an act |
| Lines of words | No last line of one word where the browser knows how (`text-wrap: pretty` on notes, lines and prose, `balance` on a name) |
| Nothing moves | Both dialogs one size; no control changes its size when chosen; the texts of a language arrive into the same boxes |
| Outside the three sizes | The dialog's title; the search field, 16 px (and the order's unseen list on a phone), for a phone's zoom; the figures inside the drawings |

On a phone zoomed to 200% (160 px) every page keeps inside the dialog:
headings break at syllables as everywhere (`src/ui/headingWords.tsx`), a
tab is at most as wide as its row, and the tables' cells wrap.

## What was cut or moved

| No longer there | Told |
| --- | --- |
| Practice's opening paragraph: "Pick any technique to practise: sudokUI builds a puzzle that needs it and takes you to the move. One find is enough, and any example on the board counts. They are in the order puzzles need them; ✓ marks the ones you have used on your own at least 3 times." | Its first two sentences, in the same words, as a note under the list of levels; and where the player meets it next, the practice bar on the board, which says the goal and when it is found |
| "They are in the order puzzles need them" | The levels' headings, from Easy to Extreme |
| "✓ marks the ones you have used on your own at least 3 times" | The second note under the list, with what the tag's figures are: "The figures by a name are your finds of it, on your own · from a hint; ✓ marks the ones you have used on your own at least 3 times." |
| "not yet", on each of the rows of a technique never met (61 for a new player) | A row without a tag |
| "unaided" and "hinted" in a row's tag, on a phone | The note under the list; a screen reader hears the words in the tag itself; a wide window shows them |
| The emoji of the two halves, 🎯 and 📖 | Nothing: the halves are named |
| The rule over the record | The record was a part under a heading, 24 px from the fold. Since 25 December 2026 it is a page of [You](you.md) |
| The order's words in the closed select, on a phone | The heading of the list |

Nothing of the learning content was cut: every technique's texts, the
guides, the glossary and the rating read as before.

## Tests

- `tests/e2e/learnLook.spec.ts`: the top (no name on two lines and the
  chosen tab in sight at 360 by 640 and 412 by 839 in the three
  languages; no tab changing size; the top's place from tab to tab, from
  part to part, under a search that finds nothing and as the Norwegian
  arrives); the measures of a heading, a box, a row and a card against
  the menu's own, read from the menu, with the spaces and the three
  sizes, at 412 and 1280 px; five whole rows on the first screen of
  Practice at 360 by 640 (four before); the families in one row at 360,
  412 and 1280 px; targets; nothing sideways at 320 and 160 px on every
  page in the three languages; the reading pages' rhythm and measure at
  1280 px; the inks in the five looks.
- `tests/e2e/practiceList.spec.ts`: what the list holds, its ways in, the
  way to the record, and that every row is whole at 320, 390 and 1280 px.
- `tests/e2e/tabRows.spec.ts`: the keys of the two rows.
- `tests/e2e/glossaryPeek.spec.ts`, `headings.spec.ts`,
  `longWords.spec.ts`, `help.spec.ts`, `smoke.spec.ts`: the popover, the
  headings on a zoomed phone, the long words, the ways in.
