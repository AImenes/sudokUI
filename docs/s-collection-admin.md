# S collection · private statistics proposal

The offline prototype uses the 250 published S1 boards and invented observations. It runs outside the app and Worker. It adds no collection, endpoints, storage, migration or player-facing ranking. The example January dates and sample sizes illustrate the design.

## Try the example

With dependencies installed and Chromium available to Playwright, pick a fresh local output filename outside `dist` and `public`. The example refuses to overwrite files.

```sh
npx vite-node scripts/s-collection/preview.ts /tmp/s-admin.html
node scripts/s-collection/check.mjs /tmp/s-admin.html
npm test -- tests/logoAdmin.test.ts
```

Open the HTML offline. Select a difficulty by touch or with the arrow keys. Collapse the whole collection for the rest of the dashboard. The check script exercises five filters at four sizes, from 320 × 568 to desktop, in light and dark themes with page scripts and networking disabled. Pass a screenshot directory after the HTML filename to save captures.

## What the numbers mean

- `s1-Easy-9` always identifies Easy 09. Use the frozen numbering in `src/content/logoPuzzles.ts`. The server must validate the ID against the whole catalogue, deriving level and published HoDoKu score. Several boards have identical scores. A future catalogue needs its own version. Keep the S1 mapping intact.
- Starts require actual play on fresh matching givens. Include the random first-visit board, explicit selection and shared full puzzles. Exclude Daily, Advent, practice, position links, grids with placed entries and pasted pencil marks. Matching the S silhouette is insufficient.
- Count one finish per completed game, including assisted solves and replays. Track the first move and first finish once through reloads, Undo, Redo, tab changes and setting aside. Check the pre-win state in `recordWin`. A restart of an unfinished game keeps the original start. A replay after a finish is a new game.
- Only the first observed attempt on that browser qualifies for timing. Require full starting givens, `isTimed`, no help, no restart, a positive clock and known eligibility. Using any assist, opening Steps, jumping or having a proof place digits consumes that attempt even before the first move. Retain this decision through Undo. A missing personal record cannot prove the puzzle is new. Exclude old saves and unknown histories from timing. The prototype takes this decision as input. It does not implement persistence or queueing.
- Count observations. A repeat on another device or after erasure is possible. These contributions can overlap ordinary play counts. Never add the totals together or infer an abandonment rate from unlinked events. Random first visits favour Easy, and choosing a harder puzzle is self-selection. Expect many rows without a median. There is no historical backfill because 2.0 play counts have no S ID.

## Consent and data minimisation

Before connecting this to production, the owner must approve the fields, retention and privacy wording. Use a separate voluntary setting, initially off. The device-wide exclusion takes precedence. Require permission when the game starts and again before every send. An opt-out invalidates the current contribution and clears queued events across tabs. A late reply cannot recreate a queue. Local progress and bests work offline regardless of participation.

Proposed payload per event, with no other fields, on a fixed path over HTTPS

| Field | Purpose |
| --- | --- |
| `id` | Permanent S1 board number |
| `event` | Start or finish |
| `bucket` | Eligible finishes only. Floor elapsed play time into 15-second intervals. Reserve 5760 for 24 hours and above. A five-hour solve uses 1200. |
| One-event receipt | Random value generated once per event to deduplicate retries. The start and finish use independent receipts. |

Send no grid, solution, precise time, score, personal best, stable player key or challenge target. Use `referrerPolicy: 'no-referrer'` and `credentials: 'omit'` to avoid sending puzzle URLs or cookies. Avoid logging payloads, network identifiers and request headers. A hosting provider still processes network traffic. Review its retention before launch. A receipt prevents accidental duplicates. It cannot certify a human solve.

Allow offline retry only with explicit offline permission. Keep the original receipt for at most seven days. Store a digest for deduplication only, atomically with an aggregate increment, for eight days after receipt. Delete expired receipts. Disallow reporting when storage or ownership is uncertain. Check `play.mayWrite()` before enqueueing or retrying. Erasing history also removes local pending events and first-attempt flags. Already aggregated counts cannot be separated out later.

### Draft setting text for review

| Language | Setting | Short explanation |
| --- | --- | --- |
| English | Share S puzzle statistics | Send the puzzle number when you start and finish. For an unaided first attempt, include your time in 15-second intervals. |
| Norsk | Del statistikk for S-oppgaver | Send oppgavenummeret når du starter og fullfører. Ved første forsøk uten hjelp sendes også tiden i intervaller på 15 sekunder. |
| Español | Compartir estadísticas de sudokus en S | Envía el número del sudoku al empezar y al terminar. Si lo resuelves al primer intento sin ayuda, se incluye el tiempo en intervalos de 15 segundos. |
| Deutsch | Statistik für S-Rätsel teilen | Sende die Rätselnummer beim Start und beim Abschluss. Löst du das Rätsel beim ersten Versuch ohne Hilfe, wird auch die Zeit in 15-Sekunden-Schritten gesendet. |
| Français | Partager les statistiques des grilles en S | Envoyez le numéro de la grille au début et à la fin. Si vous la résolvez du premier coup sans aide, le temps est aussi transmis par tranches de 15 secondes. |

Localise the full privacy details before enabling, including one-event receipts, consent changes, the offline queue, aggregation, deletion limits and retention.

## Private summaries

Use one fixed pilot period with whole UTC days and a visible reporting start date. A 90-day pilot would show how many puzzles reach ten eligible results. Accept events by receipt day within that period. Keep a sparse aggregate histogram for each board. Snapshot the upper middle bucket at ten eligible finishes, then after each additional ten. If the first available sample has thirteen finishes, the next snapshot requires twenty-three. Display the rounded midpoint estimate with the snapshot sample size. The current eligible count can be higher. The overflow bucket reads **24h+**. A dash means too few results. An unavailable query has its own message.

Avoid arbitrary date filters, overlapping windows and partial batches at close. These safeguards reduce disclosure through successive comparisons. They do not prevent someone injecting fabricated contributions. Keep this owner-only and out of public stats, leaderboards, share messages, caches and search. Exclude the table from the admin copy/export with `no-text` and keep raw buckets out of all HTML and diagnostics. The app only needs an acknowledgement. Purge the working histograms within 30 days of pilot close. Agree explicitly on retention of the final per-board counts and protected snapshots before launch.

## Release and rollback

1. Review the design and fields first. Validate translated disclosures and the off state. No production migration is part of this branch.
2. If approved, use the next available migration for separate aggregate, snapshot and expiring receipt storage. Stage it before the Worker. Test atomicity under duplicate concurrent sends and an absent table. Keep existing play reports, Daily and Advent routes unchanged.
3. Test opted-out and older clients, local storage denial, imports with marks, first-move help, restart, Undo, two tabs, handoff, late replies, repeated offline retries, erasure, five-hour solves, the overflow bucket and 9/10/19/20 plus 13/23. Verify no raw data reaches the admin export, `/admin?check` or service-worker caches. Verify private access and no-store.
4. Enable the private report and then the optional setting only after those checks. On rollback disable sends and retries, make the endpoint discard pending events with an explicit terminal response, hide the report, clear queues and honour deletion schedules. Local games and personal records remain independent.
