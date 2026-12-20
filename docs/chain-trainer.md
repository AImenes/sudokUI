# The chain trainer

Road item 2 of [goals.md](goals.md): the skill that generalises. Every
named chain technique, X-Wing to AIC, is strong and weak links in a row;
a player who can build one from scratch solves puzzles that need any of
them. The hints draw chains for the player to read; the trainer has the
player write them.

## How it plays

⛓ Chain in the Assist box (it counts as assistance: the engine checks
every link). Auto candidates come on, because the player taps
candidates, not cells: through the Auto button's own handover (the
eliminations in the player's candidate lists kept, one step for Ctrl+Z),
and Close switches them off again, when the trainer switched them on, with
the player's own marks less what an applied chain or a strike removed
meanwhile, and with what the player restored meanwhile; a reload while it
is open does the same. A new game, the next practice puzzle and Restart
close the trainer ([candidates-2026-11.md](candidates-2026-11.md), I and
rounds 2 and 3).

- The first tap starts the chain. Each next tap must link to the last
  candidate: a **strong link** (the other candidate of a bivalue cell, or
  the digit's only other place in a row, column or box: one of the two is
  true) where the chain needs one, a **weak link** (two candidates of one
  cell, or the same digit in two cells that see each other: not both
  true) elsewhere. A strong link may serve as a weak one. Strong first,
  then alternating.
- The panel says what each link is in the technique's words ("r1c1 holds
  only 4 and 5, so one of them is true"; "r3c4 and r7c4 are the only
  places for 5 in column 4"), refuses what is not a link or is weak where
  a strong link is needed, and reads the chain back from its first
  candidate: "If the 4 in r1c1 is false, then the 5 in r1c1 is true, so
  the 5 in r3c1 is false, ...".
- A chain that ends on a strong link proves that one of its two ends is
  true, so every candidate that sees both ends is false. The panel lists
  them and **Apply** removes them; each removal is credited like any
  unaided move (docs/technique-stats.md). The board draws the chain
  exactly as a hint would: solid arrows for strong links, dashed for
  weak, red for what goes.
- **Show links** marks every candidate that links to the last one (amber),
  for a learner who does not yet see the conjugate pairs; **Walk through
  it** reads the chain back one link at a time.
- Tapping the first candidate again closes a **loop** (an even number of
  links, alternating all the way round): every weak link is then a strong
  link too, so the other candidates of a cell the link runs inside, or the
  digit in every cell that sees both ends of a link between cells, are
  false. That is the X-Cycle and the Nice Loop.
- In practice of a chain technique, **Build it yourself** in the practice
  bar opens the trainer with the technique's removal as the goal (purple);
  a chain that removes it counts as found, like the move itself would.
- Backspace takes the last candidate off, Clear starts over, Escape or
  Close leaves the trainer. Apply makes the removal on the board.
  While the trainer is open, number pad digits and typed digits both
  extend the chain at the selected cell. Scan and ordinary hints are
  unavailable until the trainer closes. Choosing a proof from Check
  closes the trainer before showing the proof.
- When a board edit restores candidates, both endpoints can remain
  visible while the link between them loses its strength. The trainer
  checks each link again, keeps a valid chain and clears a broken one.
  An elimination that removes a solution digit can never earn a find.
- From the keyboard (November 2026): focus moves into the panel when the
  trainer opens, and back to the button that opened it when it closes
  from the panel: Chain, or on a practice puzzle the practice bar's first
  button (Build it yourself is hidden while the trainer is open, so the
  one that comes back takes focus; Next puzzle once the technique is
  found). The arrow keys select a cell, and a digit typed while the
  trainer is open is that cell's candidate, as a tap on it would be
  (`chainKey`); it never goes onto the board. With no cell or several
  selected, the note says to select one. While the game is paused, typed
  digits and Backspace leave the chain as it is, as the covered board
  takes no taps.

A chain built from the player's own candidates is sound only if those
candidates are right; a true candidate struck out earlier could mislead
it. Apply therefore checks the chain's removals against the solution and,
rather than damage the board, says that a candidate on the board is wrong
and points to Check.

## Code

`src/engine/chainTrainer.ts`: `classifyLink` (the vocabulary), `extend`
(alternation enforced, the message), `statement` (the chain read back),
`conclusions` (what sees both ends), `chainStep` (the step the board
draws). The game store holds the chain (`chain`, `chainNote`) and draws
it through `hint`; the board's pointer handler picks the candidate glyph
under a tap while a chain is being built; `ChainPanel` in HintPanel.tsx
is the panel. Tests: `tests/chainTrainer.test.ts` (the engine's own
X-Chain, XY-Chain and AIC examples are accepted link by link and reach
their eliminations; refusals), and a browser test.
