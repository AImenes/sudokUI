# Highlighting: how a technique is shown

What the board draws for a hint, what the words beside it say, and the
rules every technique follows, so that a player can read the logic of any
of the 77 techniques off the board. This is the standard set out in
[review.md](review.md), as built. The rendering lives in
`src/ui/Grid.tsx` (the app) and `src/content/boardSvg.ts` (the Learn
pages), the walk in `src/engine/hintFrames.ts`, and each technique's
drawing in its finder under `src/engine/techniques/`.

## The vocabulary

A step (`Step` in `src/engine/steps.ts`) carries everything the board
needs:

- **Colours, with one grammar.** Blue (`primary`) is the pattern itself:
  the base cells, the chain, the locked set, the stem. Amber
  (`secondary`) is what the pattern acts through: cover lines, pincers,
  the petals. Purple (`fins`) is the exception: a fin, the extra
  candidate, where a forcing chain breaks. Red is removed, green is
  placed. A technique that has had its colours chosen with care keeps
  them; the grammar names what they mean. A colouring has none of these
  roles: it draws each cluster in two shades of one hue, dark and light
  purple, and a second cluster dark and light orange (Colouring, below,
  and [hint-drawing-colouring.md](hint-drawing-colouring.md)).
- **A legend that always speaks.** `labels` says in words what each colour
  means in this step, in the technique's own terms ("base rows", "the
  roof's extra candidate", "pincers"). Every technique carries them; the
  generic "the pattern" is a fallback nothing uses. A colouring carries
  none: its legend names its shades ("dark purple, light purple: either
  every dark purple 6 is true, or every light purple one is").
- **Bands.** `units` shades whole houses under the marks: a fish's base
  and cover lines, a locked set's house, the box and the line of a Locked
  Candidates step, the house a single was found in, the lines a hidden
  single is crosshatched along.
- **Solved cells.** A solved cell listed in a colour shows that colour on
  its digit, never a candidate circle: the digits that exclude a naked
  single, the solved corners of an Avoidable Rectangle.
- **Arrows and ties.** `links` are drawn between candidates. An inference
  is an arrow, solid for a strong link and dashed for a weak one, with a
  halo in the board colour so it stays legible over pencil marks, and a
  dot on the first node, where reading starts. An arrow swings out near
  its start, to keep off the digits that lie straight between its ends,
  and arrives straight along the line to its target, so the head points
  where the eye expects. A tie (`undirected`, strong) is a quiet line
  without an arrowhead or a dot: a conjugate pair, or the two candidates
  of a bivalue cell, exactly one of them true. It is straight unless it
  would pass over another mark its frame draws, or another candidate of
  its digit the board shows, when it bends round it as an arrow does;
  where two ties share a candidate, each leaves it well apart from the
  other and crosses it nowhere further on, in two bends or an S where
  ties stand at both ends (G13 in [hint-drawing.md](hint-drawing.md)). A
  weak tie (`undirected`, not strong, a colouring only) is a dashed line
  with no head, bent like an arrow. Every link can carry its own sentence
  (`text`); the colouring witnesses do.
- **Red over a colour.** A coloured candidate that the step removes is
  drawn red with a ring in its colour, so a colour that is removed
  entirely is still there to be read. A colouring is the exception: a
  shade inside a removal would hide it, so the legend names the colour
  it removes instead ("remove: dark purple, proven false"). A cell
  keeps the tint of the colour it holds; red tints only a cell with
  nothing else to say.
- **The walk.** Every hint with more than one idea can be walked: "Walk
  through it" in the hint panel, then ← and →. A chain reveals one link
  per frame, numbered on the board, with its sentence; a run of ties is
  one frame, the cluster; a pattern reveals one colour per frame, in the
  order the legend introduces them; the last frame is the conclusion. H
  still applies the step from any stage.

## Family by family

- **Singles.** A Full House shades its house. A Naked Single marks the
  cell and the eight digits that exclude every other candidate, one peer
  per digit. A Hidden Single shades its house and crosshatches it: the
  placed digits that rule out the other cells are marked, and the line
  (or box) each one shades across the house is drawn, the way crosshatching
  is taught.
- **Locked Candidates.** The box is blue, the line is amber (pointing), or
  the other way round (claiming); the confined candidates are circled and
  the removals are red.
- **Subsets.** The house is shaded and the set is circled; a locked set in
  an intersection shades both houses it clears.
- **Fish.** Base lines are blue bands, cover lines amber bands, the base
  candidates are circled, fins are purple. Complex fish name their base and
  cover sets.
- **Single-digit patterns and wings.** As before: the chain's arrows, the
  pivot and the pincers. An Empty Rectangle shades its box.
- **Uniqueness.** The rectangle is the pattern; the legend names floor,
  roof and extras. Avoidable Rectangles show their solved corners. BUG+1
  shades the three houses that hold the digit three times.
- **Chains and loops.** Arrows, solid and dashed, from the first node to
  the last; the walk reads each link as the inference it is.
- **Colouring.** Simple Colors, Multi Colors, 3D Medusa and Remote Pair
  draw their parity (docs/hint-drawing-colouring.md): a cluster's two
  colours are dark and light purple, Multi Colors' second cluster dark
  and light orange, and dark is the colour the argument tries first. A
  cluster's ties are quiet lines along its shortest tree (bent round
  another mark of the frame, or a candidate of their digit, where a
  straight one would cross it, and apart from a tie that shares their
  end), drawn only in that cluster's frame of the walk. The argument is
  one to three dashed lines with no head (a witness, a clash, a bridge),
  or corner brackets round one cell, each with its sentence ("If dark
  purple is true, the 6 in r3c3 is true, and the 6 in r3c7 goes."), drawn
  from its frame on and in the full view. A colour the step proves false is
  drawn as the removals it is, and its partner as green true discs.
- **ALS.** Each set in its colour; the restricted common digits are drawn
  as links between the sets; a Death Blossom links each stem candidate to
  its petal; an ALS-XY-Wing links its hinge to both sets.
- **Forcing chains.** Nishio, Digit, Cell and Unit forcing draw one line of
  their reasoning: the assumption, each forced single pointing at the next
  with a sentence saying why it was forced, and at the end either the
  cells where the board would break (purple) or the conclusion the
  branches agree on. In a position that still has singles of its own (in
  Scan, or Check's "why not"), a line may start at such a single: its
  first sentence then states the assumption, and the single as a fact
  the position already has ("Assume r1c1 = 7. In row 2, 7 already fits
  only in r2c7, so ..."). A net can have several such lines; one sound one is
  shown. The Forcing Net itself is not drawn: it reasons with
  intersections as well as singles and is search, not a pattern.
- **Everything else** (Exocet, Fireworks, APE, Pattern Overlay,
  Extended Rectangle) keeps its drawing and names its colours. Chute
  Remote Pair and Sue de Coq also band the houses their argument uses
  and colour the digits by what each does there (hint-drawing.md G15).

## The player's own highlights

Beside what a hint draws, the board tints and rings things for the
player, and none of it counts as help: it looks at the board and at the
player's own marks, never at the solution. The row, column and box of the
selected cell; every cell holding the selected digit, and its pencil
occurrences (framed with "Frame highlighted pencil marks" on); a digit
that repeats within a house, in red; and, on request
(Settings, or B), a dashed ring around every unsolved cell left with
exactly two candidates, where XY-Wings, chains, remote pairs and unique
rectangles begin and what a stuck player scans for. The ring wears the
two digits' own colours, the ones Digit tints uses, half each with the
smaller digit on the left: every cell holding the same pair wears the
same two colours, so a remote pair, a W-Wing or a unique rectangle shows
from across the board. A thin dashed stroke is never read as the
player's own colouring or a hint's colour, which fill cells and ring
candidates. It shows only where the hints would read the marks
(`src/state/bivalue.ts`): under auto candidates, or marks declared
complete, and then the marks as the player wrote them; and it steps aside
while a hint is drawn.

**A long press lights the digit's pencil marks (19 December 2026).** A
player wrote: "When 'Highlight matching digits' is off, then 'Frame
highlighted pencil marks' does not have any effect. And when I long press
a digit, it only highlights the solved digits, not the pencil marks."
The pencil marks of a digit lit only while "Highlight matching digits" was
on or a digit was armed. A long press on a placed digit, and the double
click that does the same, now asks for that digit as plainly as arming it
does: its pencil marks light up, framed with "Frame highlighted pencil
marks" on, whatever "Highlight matching digits" says, until the selection
changes. The board remembers the ask with the selection the gesture made
(`askedDigit` in `src/ui/Grid.tsx`, a state of the board alone, never
stored or sent): any change of the selection is a new one, and the light
goes. With the setting on nothing changed. In Settings the frame's switch
stands indented under "Highlight matching digits", as a part of it, and
its line says a long press lights and frames too; it is never disabled.
The double click had not reached the board with a mouse since the
selection drew its highlight under the pointer: the second press took the
selection, and with it the element it had landed on, away, and the
browser sends no click then, so no double click. The highlights that come
and go with the selection now take no pointer (`styles.css`, `.board
rect[fill=...]`), so the press lands on the cell's own background.
`tests/e2e/longPressMarks.spec.ts` holds the long press and the double
click, with the setting off and on.

## The rules

1. A technique's colours are never changed for taste. They change only
   when the drawing contradicts the technique's own words (Multi Colours,
   before it drew its clusters in shades, named purple candidates the old
   renderer drew blue, because a chain node took its colour before the
   fins were read; now a named colour wins over the chain default).
2. Every step names its colours. `tests/examples.test.ts` holds every
   worked example to the engine; a drawing change means
   `npx vite-node scripts/hunt-examples.ts refresh` and a look at the
   diagrams.
3. Everything drawn is on the board: every marked candidate exists in the
   position, a solved cell is marked only with its own digit, every band
   is a real house, every forcing link is a placement the trail really
   makes (`tests/forcingTrail.test.ts`).
4. The app board and the Learn diagrams draw the same thing from the same
   step.
5. Fewer marks that mean more beat many that mean little: a tie is a thin
   line, an inference an arrow, and only what the explanation names gets
   an arrow.
