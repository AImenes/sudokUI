# sudokUI 2.0.0

## For players

- **Play the S.** On a first visit, the clues draw the sudokUI logo. The
  Advent door still opens first on December 1–24. Pick **New → sudokUI
  puzzles** to find all 250 boards. Each difficulty has 50 numbered
  puzzles. Replay a favourite or pick **Next unsolved**. Best unaided times
  and progress stay in this browser.
- **Make the board yours.** Start with Charcoal, try a preset or choose a
  palette, controls, logo and fonts separately. Switch back to Custom to
  recover your own mix. Choose the board font independently of the app
  font. Celebrations can be switched off.
- **Move and learn.** Hold Shift and use the arrow keys to extend a
  selection, including across cells you already selected. In Practice,
  look for a technique yourself or tap **Show me**. Open Learn to search
  examples, practise, or check the difficulty of a puzzle.
- **Keep your place.** The browser tab shows a short title with the
  rating or technique when appropriate. Hidden difficulty stays hidden.
  **Settings → Install app** has instructions for Android and iPhone.

## Records and privacy

A completed puzzle still counts as a completion. Opening the full solution
during play, using a proof that plays steps, or starting partway through
a puzzle excludes its time from records and challenges. Ordinary help
still allows a timed level record and is marked as assisted. Earlier
records remain separate. S puzzle bests require an unaided solve.

A Daily or Advent time goes to the server only after an unassisted solve
and with the player's consent. The public summary shows how many times
have been submitted. From ten, it adds a rounded typical time, refreshed
after ten more submissions. It shows no rank or individual time.
**Settings → Data and Privacy → Erase play history** clears this browser's
records and unsent results while keeping preferences and offline access.
Previously submitted results and anonymous counts remain on the server.

## Deployment

1. Apply [migration 0004](../migrations/0004_daily_snapshot.sql) before
   deploying the Worker. Check the [database steps](deployment.md#the-database-phase-2-the-dailys-global-times).
   The change adds one aggregate table. Earlier Workers can continue to
   use their existing tables.
2. Deploy the client and Worker together. The new daily endpoints are
   `GET /api/daily/<n>/summary` and `POST /api/daily/<n>/send`. The public
   `median` field holds the rounded trimmed mean in seconds. Older builds
   receive 410 on `GET /stats`. Their `POST /result` still records valid
   results once, without returning statistics. They may show a queued
   time until updated.
3. Check an existing saved game and an offline reload. Confirm the public
   summary has only `no`, `count` and `median`. Check `/admin?check` behind
   Cloudflare Access. Admin keeps total completions separate from estimated
   timing samples and shows raw bucket medians only from ten observations.
   There is no new per-board telemetry for the S collection.
