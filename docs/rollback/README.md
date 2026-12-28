# Going back to the release before

If the release with the personal rating has to be taken back, plain 2.1.1 is
the wrong build to go back to. It knows nothing of the saves the newer one
has left on the player's device, and gets three things wrong (Astra's
review, 25 December 2026):

- *Erase play history* leaves the rating, the history, the help on dailies
  and the undo note behind.
- A daily that came solved with a copy is offered for everyone's times, and
  sent.
- A daily that had help before the release was taken back, and is started
  over, is sent as solved without help.

[2.1.1.patch](2.1.1.patch) puts that right, and nothing else: about 60 lines
of app code, and tests. The patched build reads those saves, writes to none
of them, and shows nothing of them. When the newer release comes back, all of
it is there again.

## To use it

```bash
git worktree add ../sudokui-rollback v2.1.1
cd ../sudokui-rollback
git apply ../sudokUI/docs/rollback/2.1.1.patch
npm ci && npm test && npm run build
```

Then the saves lab from this branch, with that build as the old one:

```bash
PW_CHROMIUM=/path/to/chromium node scripts/saves-lab/run.mjs --new dist --old ../sudokui-rollback/dist
```

It goes to `main` as a commit on top of the release, as any rollback does
([deployment.md](../deployment.md)). Only the owner decides that.

## What it still gets wrong

- **Records last written before 23 October 2026,** when there were eight
  levels. 2.1.1 reads them as damaged and empties them at its next write. Players have this fault today, and the
  newer release mends it (`1f8c4c2`). The part of that commit in
  `src/state/stats.ts` applies on top of this patch. It isn't in it, as that
  is a decision of its own.
- Help used while 2.1.1 is back isn't noted. Hint, start over, solve: the
  time goes in as without help, as it does today.
- A puzzle solved there gets no line in the rating when the newer release
  returns.
- What came in with a copy isn't shown there, so sums and dates can look
  smaller for as long as it lasts.
- The pages about our rating (`/sudokui-rating/` in five languages) are gone
  while it lasts, and links to them break.

A tab that is still open on the newer release goes on with it until it is
loaded again.

## The counts, from 2.2.3 on

Since 2.2.3 a game's line says two things more
([online-goals.md](../online-goals.md), "Two more words on a game's line").
The Worker refuses a line with a field it does not know, and the whole
request with it. So don't roll the Worker back alone: one from before 2.2.3
refuses every start from a 2.2.3 app, and every solve of a new puzzle.
App and Worker go back together. An app still open or cached from 2.2.3 is
not counted until it has updated, and what it kept to send while offline
(only where the player turned that on) is lost if it is sent before then.
The games themselves go on as before: neither word is in a saved game.
