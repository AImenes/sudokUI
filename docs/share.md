# The Share dialog

The dialog the menu row's Share opens, and "Share this hint" in the hint
panel (`ShareDialog` in `src/ui/Dialogs.tsx`, its picture in
`src/ui/ShareImage.tsx`, its block in `src/ui/styles.css`). The owner,
December 2026, of Import and Share: "The next big job is to make these two
menus prettier and more logical", "Like you now do with New", and "i trust
your gut. make it nice." So it is drawn
by the New game menu's hand ([new-game.md](new-game.md), "One hand"),
whose custom properties it takes (`.modal.new-dialog, .modal.import-dialog,
.modal.share-dialog`), as the Import dialog is ([import.md](import.md)),
and it says little in its boxes: what it left unsaid is told where the
player meets it next
([below](#what-it-no-longer-says-and-where-that-is-told)).

Before, it opened with a paragraph, then four buttons that were two
choices times two (Puzzle link, Position link, Puzzle string, Position as
text), a tick over them that changed two of the four, and under them a
picture with ticks and buttons of its own. Now it asks the two questions
one after the other.

## Top to bottom

| Part | What it holds |
| --- | --- |
| A result | Where a daily or a door was solved on this device: its result line, in one tile |
| What | A two-way switch, The puzzle or My position, and one line for the half chosen |
| How | Three tiles, Link, Text and Picture; under them what belongs to the tile chosen, and only that; then its buttons |

Two parts, 24 px apart, each under a small heading row, "What" and "How".

### What

Two radio buttons in one box (`.share-what`): **The puzzle**, "A fresh
copy, from the start", and **My position**, "As it stands: your entries,
marks and colours". The line under the box is the chosen half's; the
other's stands in the same place, unseen, so the place is as high as the
higher of the two and nothing moves with the switch. The switch is
described by its line for a screen reader, and the arrow keys move it, as
in any group of radio buttons. A position with nothing put on it yet, and
without auto candidates, is the puzzle from its start, and its link is read as the address without it
(`readAppLink`).

**A solved board** (or one that was solved until an Undo) has no position
to share: it is the solution. My position is there and cannot be chosen,
and the line says "A fresh copy, from the start. A solved board has no
position to share: it would give the solution away".

The dialog opens on The puzzle. Opened from the hint panel it opens on My
position, since a hint is drawn on the board as it stands.

### How

Three tiles, the menu's own (`.own-tile`), each a drawn icon and a name,
on an even grid from edge to edge: **Link**, **Text**, **Picture**. They
are radio buttons too. The dialog opens on Link; from the hint panel, on
Picture.

What belongs to a way stands under its tile and only there:

| Tile | Under it |
| --- | --- |
| Link | "Say what it needs", where the link can name techniques (a puzzle the app knows that is no daily and no door). It holds for both links, the puzzle's and the position's, is off each time the dialog opens and is never remembered |
| Text | What kind of text it is: "Puzzle string: 81 characters, a dot for each empty cell", or "Position as text: a pencil-mark grid, the text solvers paste on the forums". And, where the player's marks are partial notes, "You said your pencil marks are partial notes, so the text leaves them out and lists every candidate still open in each empty cell" |
| Picture | The preview, and beside it its ticks: Candidates or Your pencil marks (where the picture has some to draw), Your colours (where it has some), Footer with the line it adds. From the hint panel, over the preview: "A picture of your board with the hint drawn as you see it, without the step numbers on its arrows or the name of the technique." |

The line about partial notes stood under the buttons only after the text
was copied. It now stands under Text as soon as it is known: at once
where the player has already said so, else when the mark question is
answered (it is asked on the first press, as before:
`positionText` in `src/state/gameStore.ts`).

The picture is of what the switch says: the board as it stands, or the
puzzle from its start, its givens alone. Before, a board not yet solved
had the first only; the second is new, and comes of the switch. A hint is
drawn on the board it was given on, never on the puzzle from its start,
and the file is then `sudokui-hint.png`; any other is `sudokui-board.png`.
The PNG is made when the dialog opens and when the switch or a tick
changes, whichever tile is chosen, so it is at hand when a button is
pressed. The frame the preview stands in is as high as the picture with
its footer, so unticking Footer moves nothing under it.

### The buttons

Under what belongs to the way, 12 px under it:

| The device | Link | Text | Picture |
| --- | --- | --- | --- |
| A phone or a tablet with a share sheet | **Share**, Copy link | **Share**, Copy text | **Share**, Save image (where the sheet takes files) |
| Anything else | **Copy link** | **Copy text** | **Copy image**, Save image (Save image alone where the clipboard takes no pictures) |

The first is the one filled button; the other, where there is one, is
quiet and as wide as its words. A button's name never breaks: a button is
as wide as its name on one line needs, and as what it says for a moment
in the name's place ("✓ Copied"), so it is 44 px high and no higher, and
where two do not fit side by side so, the second takes a line of its own.
Share takes the room Copy leaves, and never less than 40% of the row.
Copy image and Save image, with no Share to lead them, are of equal
standing and stand in equal halves (on a phone a button gives its sides
to its name, 12 px, so "Copiar imagen" and "Guardar imagen" fit the
halves of a 360 px phone; under that they stand one under the other in
Spanish). "A share sheet" is what it was: a touch-first
device (`pointer: coarse`) whose browser has `navigator.share`, and whose
`navigator.canShare`, where it has one, takes a link, a text, or a file
(`canShareText` and `canShareFile` in `src/ui/send.ts`). A computer whose
browser can share is offered Copy, as before.

What is new: Share and Copy stand side by side where there is a sheet
(before, a link went to the sheet and could not be copied there, and the
text could only be copied); text may go to the sheet; and a phone with a
sheet can save the picture as a file too, which Android's sheet does not
offer. A sheet that refuses (the tap no longer counts) falls back on the
clipboard for a link or a text, and on a saved file for the picture, and
says so; a sheet the player closes is their answer, and nothing is copied
or saved behind their back.

### Copied

A button says "✓ Copied" or "✓ Saved" in its own place for two seconds,
as before. Its words and the tick's stand in one spot, the one not shown
unseen (`Said` in `ShareImage.tsx`), so the button is as wide and as high
as the larger of the two and nothing moves when one gives way to the
other. Another choice of What or How ends it at once. The unseen words
are no part of the button's name.

### A result

A daily solved on this device (the one on the board, else today's) or the
door on the board offers its share line again, as the win screen did: one
tile over both steps, a flag and "Your result in Daily #71" or "Your
result in door 5", as the menu's kept game stands over its parts. Pressed,
the line goes as it did: to a phone's share sheet, else to the clipboard,
and the tile says "✓ Copied".

## Nothing moves

The dialog keeps its top where it opened (`Modal`, `keepTop`), and its
three ways are not one height: the picture's is the highest. So it is
placed as if it showed the picture (the class `placing`, for that one
measurement: the picture's frame, or on a phone its three ticks, 168 px,
where they are higher than the frame), which leaves each way its room
under the tiles, and it may grow to 16 px from the window's edges
(`--modal-most`), further than a dialog's 80%. The switch, its line and the tiles then hold still whatever
is chosen; only what stands under the tiles changes, and the buttons with
it. On every main phone (360x640, 360x800, 375x667, 390x844, 393x852,
412x915, 430x932) the whole dialog shows without a scroll under every
way, in the three languages, in the typeface the tests have by default
(Inter), and so do the buttons of every way on a short phone (360x560,
375x548). At 320x568 Link, Text and the puzzle's picture show whole; the
picture of a position with all three ticks shows whole in Norwegian and
is higher than the window in English (its buttons 12 px under the fold)
and in Spanish (where the two buttons take a line each): a short scroll
there. In the wider typeface of GitHub's runner the link, the way the
dialog opens on, shows whole on every phone from 360 px, and everything
from 800 px high; a tick's words wrap there and the longest pair of
buttons takes a line each, so a picture may be a few px higher than a
short window.

## One hand

| What | Here |
| --- | --- |
| Spaces | 24 between the two parts; a heading's row 32 high, 8 under it; 8 from the switch to its line; under the tiles 8 to the text's line and to the picture, 12 to the tick's words; 12 to the buttons; 8 between tiles and between buttons; 12 between the preview and its ticks |
| Text | The label, 11 px (the headings); the line, 13 px (the switch's line, a tick and its line, the text's line); the name, 15 px (a half, a tile, a button, the result) |
| Boxes | One radius, 12 px, and one edge, 1 px: the switch, the tiles, the buttons, the result's tile. The preview is a picture, with the Import board's 6 px |
| Edges | The headings, the switch, its line, the tiles, what stands under them and the buttons start at one left edge and end at one right edge |
| Chosen | The chosen half and the chosen tile wear the menu's chip's mark: a heavier edge in the text's own ink, drawn inside, so neither changes its size |
| Colour | The look's accent on the one filled button; the picture in its own colours, always light |
| Targets | The halves and the tiles 48 px high (the switch 50 where a half's name takes two lines: "Stillingen min" at 320 px in a wide typeface), the buttons 44, a tick a row of 44 |
| Outside the three sizes | The dialog's title |

On a phone a tile gives its sides to its name and its icon is 20 px (24
on a computer), so the longest name ("Imagen") fits a third of the row in
a wide typeface too. Under 360 px the preview is 112 px wide, as the
Import dialog's board is there (144 on a phone, 200 from 600 px), so the
ticks beside it have room for their words; under 340 px a tile is its
name alone. Under 280 px (a
phone zoomed to 150% or more) the dialog takes the screen less 16 px, a
half and a tile take a row each, and the preview stands over its ticks,
as wide as the dialog; under 180 px the title is 14 px, as the New game
menu's is, so its longest word ("oppgaven", "Compartir") stands whole
beside the close button in a wide typeface too.

## What is counted

Nothing new is sent. A link or a picture that goes counts as a share, by
kind and way only ([online-goals.md](online-goals.md), "A share is a
line"; `countShare`):

| What went | Kind | Way |
| --- | --- | --- |
| The puzzle's link | `puzzle` | `sheet` from Share, `copy` from Copy link (and from Share where the sheet refused) |
| The position's link | `position` | the same |
| The picture, of either | `image` | `sheet` from Share, `copy` from Copy image, `save` from Save image (and from Share where the sheet refused) |
| A result's line | `daily` or `door` | `sheet` or `copy` |
| The text, of either | none: nothing is sent | |

Text was never counted when it could only be copied, and is not counted
now that it may go to the sheet: it is no kind of share
(`SHARE_KINDS` in `worker/telemetry.ts`). The privacy page says so in the
three languages, in the same commit: "Copying the puzzle string, or the
position as text (the pencil-mark grid), or passing either to your
device's share menu, sends nothing." The worker and the admin page are
unchanged: a share is still "a link … or a picture", and "copying the
puzzle as text is not one".

## What it no longer says, and where that is told

| No longer in the dialog | Told |
| --- | --- |
| The paragraph: "**Puzzle** shares a fresh copy from the start. **Position** shares it exactly as it stands, with your entries, pencil marks and colours, for a second opinion or a race from the same spot." | The switch's two names and the line of the half chosen: "A fresh copy, from the start", "As it stands: your entries, marks and colours". What a position is for is in the ⓘ help, under Share: "From the start, or exactly as it stands, for a second opinion or a race from the same spot." |
| "A solved board has no position to share: it would give the solution away." | Kept, in the switch's line on a solved board, My position greyed over it |
| The buttons' names "Puzzle link" and "Position link" | The half chosen, the Link tile, and "Copy link" or "Share" |
| The buttons' names "Puzzle string" and "Position as text" | Kept, as the names the Text tile's line begins with; the mark question still asks "How should Position as text read your pencil marks?", and the help still names it |
| The tooltip on Position as text, which a phone never showed: "Copy the board as a pencil-mark grid, the text solvers paste on the forums" | The Text tile's line under My position, in sight on every device |
| "A picture of the board as you see it, for a post or a chat." and "A picture of the puzzle from the start, for a post or a chat." | The Picture tile, the switch's line and the preview itself, named "The picture as it will be shared" for a screen reader. What it is for is in the ⓘ help, under Share: "The picture is for a post or a chat." |
| "Share image" | "Share", under the Picture tile |

The help's line for Share was "A link to this puzzle, from the start or
exactly as it stands." It is now "This puzzle as a link, as text or as a
picture.", with the two sentences above a tap away (`MENU` in
`src/ui/buttonHelp.tsx`).

## Tests

- `tests/e2e/shareDialog.spec.ts`: the two steps (the switch, its line,
  the tiles, what stands under each); each way under each choice on a
  computer, on a phone with a share sheet (a link as a link, text as
  text, the picture as a file; the counts), with a sheet the player
  closes, one that refuses and one that takes no files, and on a phone
  without one; "✓ Copied" in place, and what holds still; the states kept
  (a solved board, a hint, a daily's result and a door's); the hand at
  320, 360, 375, 390, 393, 412, 430 and 1280 px in the three languages;
  the buttons on narrow and short phones (320x568, 340x600, 360x560,
  375x548) with a share sheet and without, in the three languages: each
  name on one line in a button 44 px high, side by side (Copy image and
  Save image in equal halves) or one under the other, and in view without
  a scroll; the three looks; a phone zoomed to 160 and 240 px.
- `tests/e2e/smoke.spec.ts`: the links' addresses and "Say what it
  needs"; a daily's link and its result after the win screen; the mark
  question Position as text asks; the picture's marks, its PNG and its
  ticks; the hint's picture; a link to a phone's sheet.
- `tests/e2e/advent.spec.ts`, `guard.spec.ts`, `season.spec.ts`,
  `importRating.spec.ts`: a door's link and picture, a position link made
  on another device, the picture under the Christmas look, the Footer
  tick shared with the rating gauge's picture.
- `tests/send.test.ts`: `canShareText`, with `sendText`, `sendFile` and
  the rest.
- `tests/telemetry.test.ts`: the privacy page's words on text.
- `tests/help.test.ts`: the help's lines for Share.
