# Online goals: what a database opens, and what it must not change

Companion to [goals.md](goals.md). That document is the mission; this one
is what sudokUI may do once it has a server-side store (Cloudflare D1 next
to the Worker that renders the share pages), in what order, and the lines
it will not cross.
It is written to be pasted into a prompt as context, so it states the
current code, the decisions, the budgets and the open questions in one
place. It is not translated.

Status: phases 1, 2 and 3 are built, October 2026 (share links that
preview; the shared daily with global times; the plays counted, with the
opt-in and the private dashboard); each channel was made measurable on
2 November 2026 (landings on the home pages, more landing words, the
kind of game and the language on every start and solve, practice counted;
"Measured per channel" below); phase 4 is decided and not built.
Dates and limits were checked in October 2026 and must be re-checked
before each phase ships.

## The one-paragraph version

Build three things, in this order: path-based share URLs that unfurl with a
proper preview, a shared daily with anonymous global stats (a count, and
from ten times a rounded typical time; never a time) and a
spoiler-free share line, and ID-less telemetry to Workers Analytics Engine
so the first two can be measured. Most of the reach comes from the daily
plus share loop and from fixing link previews, and very little of it needs
the database. D1 holds product data only (daily results, one histogram).
Telemetry never goes to D1. There are no accounts, no banner, no third-party
script, and the board never waits for the network.

## Principles that hold online as well

The six principles in [goals.md](goals.md) stand. Principle 6, "offline,
free, private", is the one every online feature is measured against, so it
gets sharper here:

1. **The core never awaits the network.** Generation, rating, play, hints,
   practice and the local record work exactly as today. Every online
   feature is an island that renders "unavailable offline" and never blocks
   the board. If D1 is down or over its daily cap, play is unaffected.
2. **No account, ever.** No sign-in, OAuth, email capture or password. The
   roadmap line "optional accounts (Cloudflare D1) for sync across devices"
   in README.md is withdrawn. If sync is ever wanted it is a user-initiated
   encrypted blob under a random code with a TTL, not an identity.
3. **No identifier by default.** The server never stores an IP, a cookie, a
   fingerprint or an install ID. Anything that stores information on the
   player's device for analytics, or links one session to another, sits
   behind a single honest opt-in toggle. See "Norwegian law" below for why.
4. **The player asks, the server answers.** The default online flows are
   things the player explicitly requests: "submit my daily result and show
   me how I compare", "give me a link that previews". That is the legal
   footing as well as the product one.
5. **Measured, not asserted, applies to the product too.** Ship the daily
   and the share links together with the telemetry that can tell whether
   they worked. Decide v2 from four to eight weeks of data, not from hope.
6. **Stay on the free tier until the numbers force a decision.** Design so
   the first wall is the Worker request cap at roughly twenty thousand
   daily players, and the answer at that wall is the five-dollar plan, not
   a redesign.

## Where the code stands today

Facts a prompt can rely on, with the files that hold them:

- **Hosting is a Worker with code in front of static assets.**
  `wrangler.jsonc` names the script (`main: worker/index.ts`) and binds
  `dist/` as `ASSETS`; `npx wrangler deploy` ships both. A request that
  matches a file never runs code and is not counted. The Worker runs only
  for the paths that are no file: it renders the share addresses and hands
  everything else back to the assets, so unknown paths are still real 404s
  (`not_found_handling: "404-page"`). API routes go in the same script
  ([deployment.md](deployment.md)).
- **The daily is a published list.** `src/content/dailies.json` pins one
  puzzle per local calendar day from 2026-10-07 (#1) to the end of 2027,
  each with its band, score, the techniques worth naming and the SHA-256
  of its solution; `scripts/build-dailies.ts` extends the list and never
  changes a published day; `src/content/dailies.ts` keys the day (the
  player's local date), the number and the address, `/daily/<date>`. The
  app loads the list only when a daily starts; the Worker bundles it. For
  a day the list does not cover, the app falls back to the puzzle derived
  from the date (`src/engine/daily.ts`), which has no global statistics.
- **The streak is local.** `src/state/stats.ts` keeps `dailyDays`, a list of
  date keys, persisted with zustand `persist` in localStorage. The win
  dialog in `src/ui/Dialogs.tsx` computes the streak from it.
- **Share links are path URLs.** `/p/<81 chars>` under each language root
  (`/nb/p/`, `/es/p/`), with query hints the client adds when it builds the
  link: `b` the band, `s` the score, `t` up to three technique slugs (only
  when the sender ticks "Say what it needs" in the share dialog), `vs`
  a challenger's time in whole seconds (`src/content/share.ts`). An
  address with no query ends in a slash (`/p/<81 chars>/`): most puzzles
  end in an empty cell's dot, which Reddit, chat apps and Markdown leave
  out of a bare link. The share
  dialog and the win dialog build them with `shareUrl`, the app boots from
  them and keeps the address bar on one (`src/ui/App.tsx`), and the Worker
  renders a preview for them. `#p=` and `#s=` keep working, and a position
  link is a share address with `#s=` on the end, so it previews too. A
  position payload has the length its contents say; one cut short is
  refused, and the app opens the puzzle from the start and says the link
  looks cut off (`src/state/gameStore.ts`, `readPosition`). A solved
  board offers no position link, since it would be the solution. The
  learn pages still link to `#p=` for "play this puzzle from the start"
  (`src/content/learnPages.ts`), on purpose: fragments are never fetched,
  so a crawler following eighty pages of puzzle links costs no Worker
  invocations.
- **No estimated comparisons.** Until 2.0.0 a hand-set model
  (`src/content/solveTimes.ts`: a median per band, one log-normal spread)
  gave every solve a "faster than N%" and a word from Slow to World class,
  on the win screen, in the share text and as a table on Learn and
  `/sudoku-difficulty-rating/`. The owner retired all three in December
  2026: the estimates were too far off, and a Steps jump to the last step
  earned "World class, 99.9%". What a player is compared with now is
  measured: the daily's and the door's own results, from unassisted
  solves. Whether a time counts at all is one rule, `src/state/timing.ts`.
- **The service worker answers only the app's own addresses with the
  shell.** `vite.config.ts` allows navigation fallback for `APP_NAVIGATION`
  (`src/content/home.ts`: `/`, `/nb/`, `/es/` and the share addresses) and
  denies `STATIC_ROUTES` (`src/content/staticRoutes.ts`), so the learn
  pages, `/daily-sudoku/`, `/sudoku-solver/` and the rest are real
  documents. A player with the app installed gets the shell for a share
  address at once, offline too, and the app reads the puzzle from the path;
  crawlers and chat apps have no service worker and get the Worker's page.
  A new Worker-rendered route that is a document (`/daily/<date>`) must be
  added to the deny list, or an installed app will answer it with the game.
- **Static pages are built post-build.** `scripts/build-learn.ts` writes the
  learn pages and `sitemap.xml` into `dist/`, each address with the day its
  content last changed (`src/content/lastmod.json`, `npm run lastmod`). The home page's social card
  is `og-card.png` (and `.nb`, `.es`) made by `scripts/og-card.ts`; the
  share pages' cards are twenty-four static PNGs in `public/og/`, one per
  band and language, made by `scripts/og-share-cards.ts`.
- **Languages.** The site is published in Norwegian (`/nb/`) and Spanish
  (`/es/`) as well as English. Any new route or share text must go through
  the same `t()` templates and language roots as the rest of the app, and
  share pages carry the language of the sender.
- **The plays are counted, ID-less.** `src/state/telemetry.ts` sends a
  `started` and a `completed` line per game while online, by
  `sendBeacon` with `fetch` keepalive behind it, to `POST /api/t`
  (`worker/telemetry.ts`), which checks each line against a closed list
  and writes it to the Workers Analytics Engine dataset `sudokui_events`
  (`wrangler.jsonc`, binding `EVENTS`). The share route and the three
  home pages count a `landing` point for a person arriving from outside
  the site. The
  Settings switch `countPlays` (`src/state/settings.ts`) is the one
  opt-in: on, the app keeps offline lines and the day the switch went on
  in `localStorage` (`sudokui-telemetry-v1`) and sends them later; off,
  nothing is stored. `/privacy/` (`src/content/privacy.ts`, built like
  the landing pages) says exactly what is sent, in three languages.
  `/admin` (`worker/admin.ts`) renders the metrics from the SQL API with
  two Worker secrets, behind Cloudflare Access, whose token the Worker
  verifies with two more (`worker/access.ts`;
  [connect-the-analytics.md](connect-the-analytics.md)).

## Status against the research (8 October 2026)

The research note this document distils ranked eight candidates and
recommended a v1 of three. Where each one stands, in the research's order:

| Rank | Candidate | Status | Where |
|---|---|---|---|
| 1 | Daily + global stats + share card | **Built** (phase 2). One published puzzle per local day, D1 histogram of unassisted solves, the win screen's panel, the text share line; the tables were created by hand in October 2026 | `src/content/dailies.ts`, `worker/daily.ts`, `src/state/dailyStats.ts`, `migrations/` |
| 2 | Path-based share links with OG previews (`/p/…`, `/daily/…`) | **Built** (phase 1), with the "challenge a friend" time (`?vs=`) from the research's note h | `src/content/share.ts`, `worker/index.ts`, `public/og/` |
| 3 | ID-less telemetry to WAE, opt-in offline counter, private `/admin` | **Built** (phase 3). Two lines per game while online, nothing stored by default; the opt-in keeps offline lines; landings counted from the share route and, since November 2026, the home pages; the dashboard reads WAE; the secrets and Access are hand steps | `src/state/telemetry.ts`, `worker/telemetry.ts`, `worker/admin.ts`, `src/content/privacy.ts` |
| 4 | Daily archive pages | **Not built.** Phase 4, after data. `/daily/<date>` today is the app with a preview, `noindex`, not an indexable page | — |
| 5 | Crowd-calibrated solve times per band | **Not built.** Phase 4. The daily results that would feed it are being collected from the first accepted result on. The estimated model was retired in 2.0.0; see "Crowd-calibrated solve times" below before publishing anything | — |
| 6 | Anonymous daily leaderboard | **Not built**, by decision, and since December 2026 no place or percentile either: the times stay on the server, and the win screen and the share line say only the count and, from ten times, a rounded typical time ("Daily privacy" below) | — |
| 7 | Sync code | **Not built**, not planned | — |
| 8 | Indexable page per generated puzzle | **Will not be built** (scaled-content risk) | — |

The research's other notes: the roadmap line about accounts is struck;
the daily is pinned, never derived at run time (the derived puzzle
remains only as a fallback for a day outside the published list); the
share card is a text line, no emoji grid, and the optional technique
emoji row is still open; the RSS feed and the "daily per band" pick are
not built; no launch moment has been made yet, which the research tied
to rank 3 being in place, and rank 3 now is. Two things differ from the
research's sketch:
the histogram's last bucket takes two hours and up, so a day is at most
481 rows, and a result is accepted up to a week late so an offline retry
on the next open counts. Everything under "Do not build" still holds.

## The road, in order

### Phase 1: share links that preview (no database)

The smallest change with the largest reach effect. A Worker route
`/p/<81 chars>` returns HTML with a puzzle-specific `<title>`, description,
Open Graph and Twitter tags, `noindex`, and a static OG image chosen by
band, then boots the same app bundle. Optional query hints such as
`?b=tricky&s=1100&t=x-wing,skyscraper` come from the client and are
spoofable, which is harmless because the page is not indexed. `#p=` keeps
working.

- Do not rate the puzzle server-side on the free plan. The hardest puzzles
  take most of a second to rate, against a 10 ms CPU limit per invocation.
  The client already knows band, score and techniques when it builds the
  link, so it puts them in the query.
- Eight static OG images per language, one per band (twenty-four in all),
  not a rendered board per puzzle.
- "Challenge a friend" costs nothing extra: `/p/…?vs=552` puts the
  challenger's time in the URL, in whole seconds, and the win screen
  compares against it to the second.
- `/daily/<date>` gets the same treatment in phase 2.
- Schema.org markup only on indexable pages (daily archive, learn pages),
  never on `/p/`.

Built, October 2026: `worker/index.ts` (the script), `src/content/share.ts`
(the address, its hints and the page, in three languages), the share
addresses in `APP_NAVIGATION`, the twenty-four band cards in `public/og/`,
the share and win dialogs building the links, `tests/sharePage.test.ts`
(the address, the copy, the page and the Worker) and a browser smoke test
that lands on a share address. The cards show the band's name in the
language and a real board of that band, never the shared puzzle: the
image is fetched once per link and rendered once per band.

October 14, 2026: the links the app builds are spoiler-free by default.
The share dialog's links and the win screen's challenge link carry the
band and the score and no `t=`; the techniques go in only when the sender
ticks "Say what it needs" in the share dialog (off each time it opens,
never remembered), and the challenge link never names them, since a
challenge is about the time. Naming them tells the recipient what to look
for, which the app otherwise never does unasked, and the daily's share
line was made spoiler-free for the same reason. A link that carries `t=`
previews with the names as before, so links already shared keep working.

### Phase 2: the shared daily with global stats and a share line

**The puzzle itself needs no server.** Replace runtime date seeding with a
committed `daily/<year>.json` of puzzle strings with band, score and
technique list, generated by the engine at build time and precached by the
service worker so an installed app always holds thirty to sixty days
ahead. Static assets are free and unlimited. Key the puzzle number by the
player's local date, Wordle-style, so streaks feel fair. Publishing future
dailies in cleartext lets a determined player peek; for a no-prize daily
that is acceptable, and shipping only the next seven days is the fallback
if it bothers us.

**D1 holds results only.** Two tables, one upsert per solve, and the median
and percentile come from a sixty-row read:

```sql
-- One row per submitted daily result. token is a random per-day value the
-- client keeps next to its own local result, so a resubmit is a no-op.
CREATE TABLE daily_result (
  puzzle_no    INTEGER NOT NULL,
  token        TEXT    NOT NULL,
  seconds      INTEGER NOT NULL,
  unassisted   INTEGER NOT NULL DEFAULT 0,
  hints        INTEGER NOT NULL DEFAULT 0,
  source       TEXT,              -- 'pwa' | 'tab'
  created_at   INTEGER NOT NULL,
  PRIMARY KEY (puzzle_no, token)
) WITHOUT ROWID;

-- Pre-aggregated histogram in 15-second buckets.
CREATE TABLE daily_hist (
  puzzle_no    INTEGER NOT NULL,
  bucket       INTEGER NOT NULL,  -- floor(seconds / 15)
  n            INTEGER NOT NULL,
  n_unassisted INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (puzzle_no, bucket)
) WITHOUT ROWID;
```

Write path per solve, as one batch: the histogram bucket, `INSERT INTO
daily_hist … ON CONFLICT DO UPDATE SET n = n + 1`, guarded by `WHERE NOT
EXISTS` on the token's result row, then `INSERT OR IGNORE INTO
daily_result` (built that way round, so a repeat changes nothing). Never
scan all results per request. A median computed over ten thousand rows on
every page view would burn the whole daily read budget and, since
1 September 2026, take the feature offline until midnight UTC.

**Endpoints**, all JSON, all cacheable:

- `GET /api/daily/:n/summary`: `{no, count, median}`, the count of
  unassisted times and, from ten of them, the published rounded typical time
  (`null` below ten). Edge-cached 60 s through the Cache API.
- `POST /api/daily/:n/send`: validated, two D1 writes; answers
  `{ok, accepted, stats}` with the same summary, a repeat as much as a
  first send. A post another site's page made a browser send
  (Sec-Fetch-Site not same-origin) is answered as taken and counted
  nowhere, as `/api/t` does (from 2.2.3). The app waits ten seconds for
  either answer; a time not answered by then waits to be sent later, with
  the same token.
- `GET /api/daily/:n/stats` and `POST /api/daily/:n/result`, the routes of
  builds before December 2026: the first answers 410; the second checks
  and counts the time but answers `{ok, accepted}` without statistics
  (such a build keeps the time and sends it again, a repeat, until it is
  updated). See "Daily privacy" below.

**Daily privacy** (December 2026). The histogram and every time stay on
the server, at any count: no answer carries buckets, a place, a tie or a
share beaten. Below ten unassisted times an answer says the count alone.
From ten, the API field `median` carries the **typical time**, a trimmed
mean. `publishedMedian` removes the fastest and slowest 30% (rounded
down on each side) and averages the remaining 15-second bucket midpoints.
`coarseMedian` rounds that to five minutes for fewer than 30 submissions,
then to one minute under 20 minutes and to five minutes above that.
This limits the effect of a single time. It gives no fixed privacy
guarantee against fabricated submissions. The server reads the estimate
from the day's snapshot, one row of `daily_snapshot`
(migrations/0004_daily_snapshot.sql) with only the count it was taken at
and the rounded typical time it published. The snapshot is taken afresh when
the unassisted count reaches the published count plus ten (a new day at
10, 20, 30; a day that already had 13 takes its first at the next
request, once, and its next at 23), from the histogram as it then
stands, never from an order of arrival (the results keep none worth the
name: no rowid, and a day of arrival rounded to midnight). So two
answers either side of one new time differ by the count alone. No final
estimate at the day's close: it would publish fewer than ten new times
apart from the last snapshot. The app keeps the answers in its save under
`summaries` (src/state/dailyStats.ts, version 2) and drops the
statistics with histograms an older build kept: an older build still
open in another tab reads that save and finds no `stats` it would take
for its own. The one page that shows more is the owner's private admin
page (worker/admin.ts): it reads the histogram and shows each advent
door's count and, from ten times, its raw bucket median. The privacy
page explains both measures.

**Server checks**, all under a millisecond: the final grid equals the
published solution, elapsed time is at least a floor (for example 0.4 s per
empty cell), the hint count matches the unassisted flag, one submission
per token, rate limit per IP in memory without storing the IP. Full
logical replay is not worth it; a cheater can solve elsewhere and replay
plausible timings, and no cheap scheme stops that. The published figure is an estimate.

**The win screen** gains an optional, lazy-loaded panel: "Solved
unassisted by 4,212 so far, typical time about 9 min" (below ten times, the
count alone; no place or percentile since December 2026). Offline it says "available
when online" and the submission is retried on the next open.

**The share line** is text plus a path URL, never an emoji grid that leaks
the solution:

```
sudokUI Daily #142 · Hard (HoDoKu 1420) · 9:12 · unassisted · faster than 71% · sudokui.app/daily/2026-10-06
```

An optional emoji row may show the techniques used unaided (a fish glyph
for X-Wing), which gives the expert audience something to brag about
without spoiling the puzzle. `/daily/<date>` unfurls with a preview and
lands the newcomer on the puzzle, not the homepage.

Needs: the static daily file and its build step, the two tables and a
migration, the two routes, the panel, the share line in every language,
and a test that `meta.rows_read` of every query stays bounded.

Built, October 2026, with these decisions:

- **Local date.** The day is the player's local calendar date; the number
  counts days from 2026-10-07 (#1). Players on either side of the date
  line who both see "2026-10-08" share one puzzle and one set of
  statistics. The server accepts a result for a day from a week back to a
  day ahead of the UTC date, so an offline retry and a clock ahead of UTC
  both get through, with one more day behind (`BEHIND_DAYS`, November
  2026) for a clock behind UTC: the evening of the seventh late day west
  of UTC is the next day in UTC, and the app, which stops offering Send
  by the player's own date (`dailyClosed`), still offers it then. The streak counts local days too; the keys recorded
  before this were UTC dates, so one seam of a day is possible.
- **A long list, committed.** 451 days are published in
  `src/content/dailies.json` (125 KB), a lazy chunk in the app that the
  service worker precaches, and part of the Worker bundle (158 KB in
  all). Spoilers are accepted, as decided; `tests/dailies.test.ts` fails
  when fewer than thirty days are left and warns under sixty.
- **The solution travels as its hash.** The file holds the SHA-256 of each
  solution, never the solution; the Worker hashes a submitted grid.
- **Bounded reads by construction.** Buckets are 15 seconds, and two hours
  and up share the last one (480), so a day's histogram is at most 481
  rows whatever anyone submits. Every statement is on a primary key
  (`worker/daily.ts`, `d1Store`); `rows_read` on the real database is not
  asserted by a test, the shape of the queries is.
- **The player asks.** The win screen fetches the day's numbers on its own
  (no player data in that request) and sends the player's time only when
  the player taps "Send my time and compare", the screen's main button. A
  game that began part-way (a practice puzzle, a position link) sends
  nothing. Decided with the owner on 2 November 2026: one tap of consent,
  then automatic. Once a time has gone in, the result panel offers a
  switch, "Send my daily times automatically", off until the player turns
  it on; Settings has the same switch. On, each later unassisted daily
  solve sends the same request the button makes, by itself, and the win
  screen shows the place at once (`src/state/gameStore.ts`,
  `recordDaily`). It never sends an assisted solve, and the privacy page
  says so. The day's own solve is kept on the device (31 days at most) so
  the Share dialog can offer its share line again after the win screen
  has closed.
- **Public times.** Since 2.0 the results and Share panels show the
  count and, from ten submissions, the typical time described above.
- **Unassisted solves only.** A time counts only when nothing from the
  Assist box was used (hint, Check, Steps, Scan, chain trainer, auto
  candidates, Fill): an assisted time measures the help, not the player,
  and a run through Steps would sit in the median like an honest solve.
  After an assisted daily the win screen shows the day's numbers without
  the send button, the server refuses `unassisted: false`, and the
  statistics read `n_unassisted` only, so an assisted time sent before
  the rule counts for nothing. The app drops the statistics it kept from
  before (the store's version 1), since a kept count is never replaced
  by a smaller one. The share line of an assisted solve carries no
  percentile.
- **A solve is fixed once it is solved** (the hunt of 11 November 2026).
  Check, Steps and Scan on a solved board study it and ask nothing; they
  do not make the solve assisted, take the daily's Send button away or
  change the win screen's words, and Hint, Chain, Auto candidates, Fill
  and the pause button are greyed out on it. Undo of the winning digit, or
  a Steps jump off the solved board, puts the board back in play, the
  clock going on from the winning time; solved again, it is the same
  solve, recorded once, with the time it was recorded with, and its win
  screen, put away, stays away; Undo of a jump made on the solved board
  brings it back solved, its help flag and its time as they were. A
  daily solved again (Restart, or the day chosen anew) is a new game for
  the band record and shows its own win screen, but the day keeps its
  first solve as its result, as the server keeps the first time it takes:
  the replay is not kept, its own time is never sent, and its win screen
  (which knows the replay by the game's `dailyKept`, not by its time) says
  "You solved this daily before, in 6:12. That solve stays your result."
  If that first time never went in (unassisted, not sent, the day open),
  the replay's win screen says "That time is the one that goes in." and
  keeps Send, which sends the first solve (`keptResultOf`), and the
  switch sends it by itself after an unassisted replay; so a replay
  never shuts out a time that was never sent. "Challenge a friend" on
  the replay shares the first solve too, as the Share dialog does. A
  first solve with help stands as any other does, and nothing is sent
  for its day (the next point). The privacy page says so.
- **A daily keeps its help** (the owner's decision of 24 December 2026).
  Until then Restart cleared it, and an unassisted solve replaced a first
  one with help, so a hint, then Restart, then a clean solve went into
  everyone's times as a solve without help, and the win screen suggested
  it. Now the first help used on a published daily, or on a door of the
  advent calendar, before it is solved is noted on the device under its
  number (`helped` in `sudokui-daily-v1`, for the same 31 dailies and 48
  doors as the solves). The same bounded notes are also saved under
  `sudokui-daily-help-v1` in case an older tab replaces the main save or
  two tabs play without Web Locks. They contain only the puzzle number
  and whether the help notice has been shown. Both copies are erased by
  Erase play history, also when a tab of an older build does it while this
  one is open, or when a release is taken back to such a build and comes
  again later ([sudokui-rating-app.md](sudokui-rating-app.md), section 5).
  The new app checks these notes again before a send, including a retry
  queued by an older build, and so it does with the days that came solved
  with a copy (`src/state/dailyStats.ts`). The
  day has its help from then on, whatever starts it: Restart, a challenge
  link, New and then the daily again, the slot, a reload, the error
  screen's Clear (`keepHelp`, `src/state/gameStore.ts`). Its time is
  neither sent nor offered by any path, and the counts, the level's
  record and the share line say it had help; the solve still counts for
  the day, the streak and the calendar. A solve an earlier version kept
  as one with help is evidence enough, and a helped daily under way when
  the update comes is noted as it is read. Once the day is solved,
  nothing changes it: study of the solved board is no help, and a day
  first solved without help keeps that solve and its right to be sent,
  whatever help a replay takes. The player is told once, in Restart's
  question or by the notice as the day opens again, before playing it
  through for a time that cannot go in, and by the win screen. A jump in
  Steps still leaves a time out of the player's own record only until
  Restart, and an ordinary puzzle's Restart clears its help as before.
  This holds on one device, and on those the player brings a copy of
  their history to ([sudokui-rating-app.md](sudokui-rating-app.md),
  section 5). The server knows no player, so any other device, or erased
  play history, starts the day anew, and a daily's string pasted into
  Import is a plain puzzle that sends nothing. A copy made before the
  help or the solve cannot know of it. A tab
  still open on a build from before this follows the old rule until it
  is reloaded. In a browser without Web Locks two tabs can play the same
  daily. Help noted in one is told as the daily opens in the other, and a
  day this tab first solved without help keeps its right to be sent until
  the page is loaded anew.
- **A copy can stop a time. It can never start one** (25 December 2026).
  A copy of the player's history holds the dates of the dailies and doors
  they solved, and the numbers of those that had help, but no result and
  no time of one. A daily that a copy says was solved, and that this
  device had not solved itself, is a second solve here. Its time is
  neither sent nor offered (`stops` in `src/state/history.ts`,
  `recordDaily` in `src/state/gameStore.ts`). The notice says so as the
  daily opens, and the win screen after it. One that had help elsewhere
  has had help here too. A daily this device had solved itself keeps its
  result and its right to be sent, and a time that was already waiting
  goes out once, as before. A tab still open on an older build knows
  nothing of the copy and follows the old rule until it is reloaded.
- **The share line** is the one above, without the emoji row for now, with
  the place in place of the percentile below twenty times.
- **The daily's preview names no technique** (2 November 2026), in line
  with the spoiler-free links of 14 October: its description says what the
  daily is, "one board for everyone, the same day", and a challenge on a
  daily keeps "Daily #n" in its headline. `dailies.json` keeps the
  techniques for an archive.
- **The migration is a hand step.** The binding ships with the code
  ([deployment.md](deployment.md)); until the tables exist the routes
  answer 503 and the win screen says the global times are unavailable.
  It was applied to the production database in October 2026.
- Phase 3 (telemetry) did not ship with it, against this document's own
  advice; it followed a week later.

### Phase 3: counting plays, including offline ones

Ships together with phase 2, because without it we cannot tell whether
phases 1 and 2 worked.

**Where it goes: Workers Analytics Engine, not D1.** WAE has its own
allowance of 100,000 data points a day, is built for high write volume with
SQL on top, keeps three months, and does not compete with the D1 write
budget. One data point per event: index = event type, blobs = band,
source, version, country from `request.cf`, doubles = seconds and count.
Batched, up to 250 points per request, through `POST /api/t`. If permanent
history is wanted, roll one aggregate row per day from WAE into D1.

**What is sent by default** (live, ID-less, nothing stored on the device
for it): game started or completed while online, with band, time bucket,
whether `display-mode: standalone` matched, and app version. Never an IP.
Disclosed plainly on a privacy page.

**What needs opt-in**: a random install ID, an offline event queue flushed
later, or any self-computed retention bucket sent without an ID. Each of
these stores or reads information on the device for analytics.

**The UX.** No banner. One line in the win dialog the first time, and a
toggle in Settings: "Help count plays, including offline ones. Sends
anonymous totals, no ID by default." Opt-in rates will be low, so the
opted-in cohort is a sample: scale offline plays by the ratio of opted-in
offline to online completions and label the result an estimate.

**Transport.** `navigator.sendBeacon`, with `fetch` keepalive as the other
path (Firefox has a long-standing keepalive gap). Background Sync is
Chromium-only; the opted-in queue flushes on `visibilitychange` and app
open everywhere and uses Background Sync only as an enhancement.

**The dashboard** is a private `/admin` route in the same Worker behind
Cloudflare Access, calling the WAE SQL API with a token held as a Worker
secret, rendering a dozen numbers and a thirty-day sparkline.

**Metrics, in order of importance:**

1. Completed games per day, online plus estimated offline.
2. Daily participants and completion rate, starts against completes.
3. Installed-PWA share of completions.
4. Share-link landings per day: Worker hits on `/p/` and `/daily/` with
   no internal referrer.
5. New against returning, from the opted-in cohort only.
6. Search clicks from Search Console for archive and learn pages.

Built, October 2026, with these decisions:

- **Two lines per game, by default, while online.** `started` when a
  game begins (not a practice puzzle, which starts part-way through, and
  not a restart of the puzzle in play; practice is counted since
  November 2026, see "Measured per channel") and `completed` when it is solved,
  each with the band, the time in the daily's 15-second buckets (0 for a
  start), whether `display-mode: standalone` matched, the app's version
  and `pwa` or `tab` (or, from 8 December 2026, `play` for sudokUI's app
  from Google Play: "The app from Google Play" below). The Worker adds
  the country from `request.cf` and nothing else: no address, no header,
  no token. Offline with the switch off, a line is dropped and nothing is
  kept.
- **The opt-in adds three flags and stores two things.** With "Help
  count plays, including offline ones" on, a line carries `optin`, an
  offline line is kept and sent later with `offline`, and `returning`
  says whether the device had played on an earlier day than the day the
  switch went on; the queue and that day are the whole of what is stored
  (`localStorage`, `sudokui-telemetry-v1`), and both go the moment the
  switch goes off. No install ID, as decided. The win dialog points at
  the switch once, with a link to the privacy page; no banner.
- **One point per distinct line, with a count.** WAE takes at most 25
  `writeDataPoint` calls per invocation, so identical lines in a batch
  fold into one point with a count (`double2`), the app sends at most 25
  lines per request, and the route reads up to 250 and keeps a foreign
  batch to its first 25 points. Index: the event; blobs: band, source,
  version, country; doubles: bucket, count, standalone, offline, optin,
  returning. Every query multiplies by `_sample_interval`.
- **A landing is a person.** The share route writes a `landing` point
  (band, `p` or `daily` in the source slot) when the request is a GET
  navigation with no referrer from the site and a browser's user agent
  that is not a known crawler or a chat app's preview fetcher. A HEAD,
  an unfurl and a click from inside the app count nothing.
- **The dashboard is the plan's list.** Twelve numbers for the last
  seven full days (completed live, yesterday's, offline reported,
  offline estimated, the total estimate, starts, completion rate,
  installed share, landings yesterday and over the week, new and
  returning among opted-in starts), a thirty-day sparkline of completed
  games and a table of every day, in plain HTML without a script. The
  offline estimate is everyone else's live solves times the opted-in
  cohort's offline-to-online ratio, labelled an estimate and "—" until
  the cohort exists. The sixth metric stays in Search Console.
- **404 until it is yours.** `/admin` renders only with its four secrets
  set and a valid `Cf-Access-Jwt-Assertion` token, the one Cloudflare
  Access adds: the Worker checks its RS256 signature against the team's
  published keys (fetched from the team domain, kept an hour), its
  issuer, its audience (the application's AUD tag) and its expiry, with
  WebCrypto and no library (`worker/access.ts`). Anything less is the
  unknown path's 404, on any address; the Worker has no `workers.dev`
  address or preview URLs besides. A failing API answers 502 with what
  it said, never the secrets.
- **The privacy page** is `/privacy/`, `/nb/privacy/`, `/es/privacy/`,
  built with the landing pages, linked from the app's footer, from every
  static page's footer and from the Settings switch. It names the two
  lines, the bucket, the country, what the switch adds, the daily's
  token, what a share link carries, and what is never collected.
- **Hand steps**, in [connect-the-analytics.md](connect-the-analytics.md):
  the WAE billing status, the four secrets, Access on `/admin`, and that
  the `workers.dev` address is off.

Cleaned up on 21 October 2026, before any promotion, so later numbers
can be trusted:

- **A start is a game begun.** `started` goes the first time a game's
  board shows anything beyond its givens (a digit, a mark, a colour,
  candidates switched on by Auto, Steps or the chain trainer, an applied
  hint), not when the game opens: the app's own first game on a first
  visit, and a share link opened and never played, count nothing. A
  shared position (`#s=`) or a pasted grid that opens with any of these
  on it counts when it opens.
  Nothing is saved for it: the flag lives in memory, and a game resumed
  from storage counts as begun when its board shows anything beyond the
  givens, which is exactly when it was counted, so a reload does not
  count it twice. Two gaps, since nothing about counting is saved: a
  game whose moves were all undone or erased before a reload counts
  again at its next move, and a game counted, then left out of the
  counts across a reload, counts again when the switch goes off (which,
  in the middle of a game, reports it as started: the privacy page says
  so). Starting the
  puzzle still on the board again (Restart; the Daily button and a link
  to it now bring it back as it was instead) before it was ever solved
  is the same game; a puzzle played
  again after a solve, even one undone, is a new one (`countFirstMove`
  in `src/state/gameStore.ts`). A solve counts once per game, in the
  counts and in the player's own record: one undone and solved again by
  the same digit or by Redo is the same solve (`recordWin`). Whether a
  game was solved is saved with it, like whether it is won, for the
  player's own record, so this holds across a reload. The other gap: two
  windows open on one game can each count its start. Starts before this
  counted every game opened, and the change reaches each device as it
  updates (the service worker asks first), so the series has a seam from
  21 October spread over the following days: lines from the new builds
  carry a version with `+`, the old ones a bare `1.0.0`. A game opened
  but not yet played on an old build, and played after the update,
  counts once in each series.
- **"Leave this device out of the counts"** (Settings) sends no play
  lines at all from a device and deletes what the opt-in had kept. The
  owner's and testers' devices use it; anyone may. It holds in every
  ordinary window of the browser it is turned on in (not a private one),
  and an app added to a home screen may keep its own settings, so it is
  turned on there too. A game played on while left out is counted the
  moment the switch goes off, ahead of its solve. Two things it cannot
  touch: a landing, which the server counts from the request for a share
  page opened in a browser where the switch is not on (a browser that
  holds the app answers the link itself, and counts nothing), and a
  daily time, which goes only when its button is tapped.
- **No lines from crawlers, headless browsers or audit tools.** `/api/t`
  takes them and writes nothing (`isPersonAgent` in worker/telemetry.ts),
  as the landing count already did. The browsers inside apps such as X,
  LinkedIn, Pinterest and Telegram count as people; the apps' preview
  fetchers still do not.
- **The daily keeps no more than the privacy page says.** A sent time is
  stored in its 15-second step with the day it arrived, not to the
  second, and without where the app ran; the app no longer sends that.
  `migrations/0002_daily_steps.sql` rounds the rows sent before, once
  applied ([connect-the-database.md](connect-the-database.md)).
- **Every build names its commit.** The app's version is `1.0.0+abc1234`
  (vite.config.ts, from Workers Builds' `WORKERS_CI_COMMIT_SHA`), in the
  Info dialog and on every line the app sends, so a change in the
  numbers or a bug report can be tied to a deploy. (A landing is written
  by the Worker and carries package.json's plain version.) Since 2.2.3 the Info dialog's "what's new" links to
  the releases page, where each version is told in words; before that, to
  the commit history.
- **The dashboard says what it counts.** "Installed" is "Solved in
  installed app": games played from a home-screen or desktop icon added
  through the browser, not a count of installs. Every percentage shows
  the counts it comes from.

Feedback, version 1 (October 2026), so players can be heard without a
GitHub account:

- **"Send feedback"** in the footer and in Info, and **"Looks wrong?"**
  under a hint, open one dialog (src/ui/ReportDialog.tsx). It posts to
  `/api/feedback` (worker/feedback.ts), which checks every field against a
  closed format and e-mails the report through Cloudflare Email Routing
  from feedback@sudokui.app to the owner's inbox (the `FEEDBACK_TO`
  secret). Nothing is stored. A hint report carries the hint's line of
  notation, the uniqueness and marks settings, the techniques the hints
  use ("HoDoKu's techniques first" or "All of sudokUI's techniques",
  `techniques`: `hodoku` or `all`, from 19 December 2026) and where the
  step came from (`source`: the Hint button, a practice puzzle's hint,
  the offer of sudokUI's own technique, Scan or a why-not proof),
  whether the app found the step agrees with the solution, and, with the
  player's tick, the board as a position link: a wrong hint teaches
  something false, so these are the reports worth most. An app from
  before 19 December sends neither of the two new fields; the worker
  takes the report without them and the e-mail says so. Robots: a hidden field, a two-second floor, five per
  address in ten minutes and thirty an hour per isolate; no third-party
  script, no cookie.
- **feedback@sudokui.app** forwards to the same inbox, and the crash
  screen offers it as a letter with the error in it.
- **GitHub issue forms** for a wrong hint, a bug, an idea and a
  translation, for people who prefer public reports.
- **The privacy page** names the controller (Anders Imenes, Norway), the
  address, what a report carries, that it is kept until handled and at
  most 12 months, and the right to complain to Datatilsynet.
- **Hand steps**, in [connect-the-feedback.md](connect-the-feedback.md):
  Email Routing on, the address verified, the secret.

The share loop, counted (October 2026), so a launch's effect can be read
before the launch:

- **A share is a line.** When a link goes from the app to someone (the
  Share dialog's puzzle or position link, the win screen's challenge or
  daily line) and the share sheet took it or it was copied, the app sends
  a `shared` line: what (`puzzle`, `position`, `challenge`, `daily`), the
  way (`sheet`, `copy`), the band, where it ran and the version. A picture
  of the board (the Share dialog's image, or 'Share this hint' in the hint
  panel; November 2026) is the kind `image`, and saving it as a file is
  the way `save`; the picture is made on the device and never sent. A
  door of the advent calendar's line is the kind `door` (25 November
  2026; before, it was a `challenge`), and a share of a door game says
  which door, `1` to `24`, in the seventh blob. The Import dialog's
  picture of the rating gauge, for a video's thumbnail (December 2026;
  src/ui/gaugeImage.ts), is the kind `gauge`, with no door, saved as a
  file or, on a phone, through the share menu, as the board's goes;
  like the board's picture it carries no link, so landings per share
  leave it out. Never
  the link, the text, the picture or where it went; a closed sheet, a failed copy, and
  the puzzle string or the pencil-mark grid, copied or handed to the
  share sheet (which the Share dialog offers since December 2026,
  [share.md](share.md)), count nothing. Live
  only: never kept on the device, not even with the opt-in, so it
  carries none of its flags, and none goes from a device left out
  (`shared` in src/state/telemetry.ts, checked in worker/telemetry.ts).
  The Worker writes it like the play lines, with the country.
- **A landing says where it came from**, as one word of a closed list
  (`landingFrom` in worker/telemetry.ts): none, search, ai, reddit,
  enjoysudoku, hackernews, facebook, discord, social, chat, mail, github,
  sudoku, other; since November 2026 directory, fediverse and press;
  poster, which only a tag gives (below); and since version 2.2.3, at the
  end of December 2026, youtube, which was in social before ("Visits from
  YouTube" at the end). The referrer is read for
  that word and never written. Browsers usually send only another site's origin, though a site can
  choose to send its full address, query and all; only the host (or an
  Android app's package) is used, and nothing of it is written. Most apps
  send nothing, so `none` is mostly them; on Android an app can name itself
  (`android-app://<package>`), so `chat`, `mail` and `social` cover apps
  as well as sites (sudokUI's own app from Google Play,
  `android-app://app.sudokui`, is no landing at all, from 8 December
  2026). A post in the Enjoy Sudoku forum shows as `enjoysudoku`; the
  same link in a WhatsApp group as `none`, or as `chat` where Android
  names the app. A search engine is matched on its
  search host, not its whole domain, so Google Docs or Sites are `other`;
  a link Gmail passes through Google's redirect still reads as `search`.
  Since 4 November 2026 the word is `landingWord`'s: with no referrer, a
  link whose `utm_source` names an AI assistant by its address (ChatGPT
  tags its links `utm_source=chatgpt.com`) is `ai`. That one parameter
  is read, nothing else in the address, and nothing of it is written.
  Since 26 November 2026 the same parameter also carries **our own tags**,
  a closed list (`LINK_TAGS`, `linkTag`; two at first, three from 1
  December 2026, when `reddit` was added for the owner's ads on Reddit,
  and later that day every word that names a channel, so the owner can
  tag a link wherever he posts it: all but `none`, `search`, `ai` and
  `other`; [link-tags.md](link-tags.md) has the links), for the links we hand
  out where the channel sends no referrer: `utm_source=poster` on the QR
  code of the advent calendar's posters and flyers (promo/print/), which
  an iPhone's camera opens with no referrer, so a poster's visits would
  otherwise be `none`; and `utm_source=chat` on a link posted in a chat
  (a family chat, a workplace channel), which Messenger on an iPhone,
  WhatsApp, Teams or Slack mostly open with none; and `utm_source=reddit`
  on sudokUI's own ads on Reddit, which the Reddit app often opens with
  none, so an ad's clicks read `reddit` rather than `none`. With no referrer, the
  tag is the word: `poster` is a new word, which only the tag gives, and
  `chat` adds to the referrer's `chat`. The same when the referrer names
  only the Android app that opened the link (`android-app://<package>`):
  an Android phone that scans the code with Google Lens can open it in
  the Google app's Custom Tab, which names the Google app and alone reads
  as `search`, and a phone maker's camera or a scanner app reads as
  `other`; the tag outranks the app's name, as it does for `ai` (from 26
  November 2026). A site's address as the referrer still decides, and so
  does a referrer the server cannot read (`none`); any other value, a
  different case or spaces around it aside, is ignored; nothing of the
  address is written but the word (and, since version 2.2.3, the short name
  of one of our own videos). Why
  `utm_source` and not a short `?via=`: the Worker already reads that one
  parameter, so it still reads one and nothing else, and the privacy page
  names one; it is also the name every link tool and newsletter tool
  knows. That holds for our own videos on YouTube too, whose tags are
  more values of the same parameter. A tag names a channel or a video,
  never a person or a group; the launch
  posts ([launch-posts-2026-12.md](launch-posts-2026-12.md)) say which
  link each post uses. It counts on
  every page that counts a landing: the share addresses, the daily's, a
  door's, the home pages and the calendar's page, which is where the
  poster's code goes.
- **A rating checked is a line** (December 2026, the owner's decision
  once the Import dialog showed a pasted puzzle's rating before loading
  it, after a player's video that used sudokUI only to read ratings).
  When the dialog shows a figure (not "Rating…", not a refusal, never
  with the difficulty hidden), the app sends a `rated` line: the level
  shown, where it ran and the version, nothing else; never the puzzle,
  the score or the site it came from. Since the owner's redesign the same
  day, a figure shows only once the player presses "Reveal rating" beside
  Load, and then for each puzzle pasted until the dialog closes; a puzzle
  pasted without it is rated on the device and counts nothing. Each puzzle counts once while the
  page is open (`countRatingCheck` in src/ui/importRating.ts, a set in
  memory only); live only, never kept, none from a device left out, as
  a share line. The Worker refuses any other field on it, and writes the
  level again in the fifth blob, the slot the dashboard's main query
  reads as a line's kind, so `/admin` shows the checks by level from the
  query it already runs ("Rating checks", under What they
  play). It is no start and no game: nothing that counts games, the
  plan's numbers, the 100 a day or `game_days` reads it. From 9 December
  2026 the rating page (`/sudoku-difficulty-rating/`) rates a pasted
  puzzle on the page itself, and a rating it shows sends the same line
  with one more word in its source, `page`, which the Worker takes on a
  `rated` line alone: the smallest change to the closed list, no new
  field. `/admin` shows the page's checks in columns of their own beside
  Import's. The page reads the app's "Leave this device out of the
  counts" in the same browser and sends nothing when it is on; its
  "Reveal the crux" sends nothing.
- **A landing can no longer be posted.** `/api/t` takes `started`,
  `completed`, `shared` and (December 2026) `rated`; before, a forged
  `landing` line was written like the share route's own.
- **The dashboard** adds the week's shares (sheet and copy), landings per
  share, what was shared, and where landings came from; landings counted
  before the word was kept show as not recorded.
- **The privacy page** says both, in three languages; the Settings switch
  that leaves a device out names shares too.

Measured per channel, 2 November 2026 (build item 2 of
[reach-plan-2026-11.md](reach-plan-2026-11.md)), so that no channel is
used before it can be read:

- **The home pages count a landing.** `/`, `/nb/` and `/es/` are in
  `run_worker_first` (wrangler.jsonc). The Worker writes the same ID-less
  `landing` point as a share page, with `home` in the source slot and no
  band, when the request is one (`isLanding`: a GET navigation, no
  referrer from the site, a person's browser), and answers with the file
  itself (`worker/index.ts`, `HOME_PATHS`). A browser that holds the app
  answers these pages from its service worker and never asks, so this is
  mostly first visits; the Learn pages still run no Worker code and are
  read in Search Console.
- **More landing words**: `directory` (AlternativeTo, SaaSHub, Product
  Hunt, pwa.directory, PWA Store, store.app), `fediverse` (Lemmy's
  lemmy.world and lemmy.ml, common Mastodon servers, snabelen.no among
  them, and the Mastodon, Tusky and Jerboa apps; mastodon.social was
  `social` before), `press` (kode24, Teknisk Ukeblad, Aftenposten), and
  menneske.no under `sudoku`.
- **Each start and solve says its kind and language**, each from a
  closed list: `kind` is `daily`, `new` (by band, imported, typed,
  pasted, scanned, or a Learn page's example), `practice` or `shared` (a
  share address or a position link), from `kindOf` in
  src/state/gameStore.ts; `lang` is the app's language, `en`, `nb` or
  `es`. They are blobs 5 and 6 of a play point. A line from an older
  build carries neither and is still taken; a line with one and not the
  other, a value off the list, or either on a share is refused.
- **Practice is counted.** The kind `practice` needs it: a practice
  puzzle opens part-way through, often with the app's own digits and
  candidates on it, so its start is the player's own first move (the
  first entry in its history) and its solve is counted once, like any
  other; it still stays out of the player's band record. A practice game
  resumed from storage is taken as begun when its board shows anything
  beyond the givens, so one opened part-way and reloaded before any move
  is not counted as begun. `/admin` keeps practice out of its play
  numbers (starts, completions, offline, installed, new and returning),
  which read as before, and shows it in its own column.
- **The dashboard** shows home landings (yesterday's, in the table of
  every day, and per word beside the share pages'), the week's games by
  kind and language, begun and completed, and the games begun each day
  by kind and language. Landings per share counts the share pages'
  landings only.
- **The privacy page** says all of it, in three languages.
- **The launch log**, [launch-log.md](launch-log.md): one dated line per
  action the owner takes, with the link used and the landing word
  expected, and the baseline's numbers.

Christmas, November 2026 (the owner's decisions of 12 November;
[advent-calendar.md](advent-calendar.md)):

- **The dashboard** ends with a Christmas section for the advent calendar
  in season: each door's games begun and completed (the door rides on its
  play lines as a seventh blob), its completion rate, its unassisted
  times and their median from D1's histogram (from 10 times; below, the
  count alone), and the landings on the
  doors' addresses (`advent` in the source slot) and on the calendar's
  public page (`calendar`), by referrer word. Before
  1 December it says when the calendar opens, and the doors' games show
  zeros. Its counts are a second SQL query, run only from 1 November to
  31 January and kept to the calendar's own lines: the landings from
  1 November, so the posts that announce the calendar before it opens
  can be read by their word, the doors' games and shares from
  30 November; its times one read on the primary key's range of the
  year's 24 door numbers.
- **Nothing counts the Christmas look**: no line says which theme a
  player uses. The public calendar pages (`/advent/`, `/nb/julekalender/`,
  `/es/calendario-de-adviento/`) are files whose script reads the
  device's date only and sends nothing; since 25 November 2026 the Worker
  counts a visit to them from outside the site as a landing, as on a home
  page, with `calendar` in the source slot (docs/advent-calendar.md).

### Phase 4, after four to eight weeks of data

- **Daily archive pages.** One page per day at `/daily/<date>` with the
  puzzle, band, technique path folded behind a spoiler, solver count and
  median, plus monthly indexes, interlinked with the `/learn/` technique
  pages ("this week's daily needed a Skyscraper"). About 365 new pages a
  year, each carrying data that exists nowhere else. Worker-rendered from
  D1 or rebuilt nightly.
- **Crowd-calibrated solve times.** Nobody publishes a real median human
  time per HoDoKu score band. Start from daily submissions only, since they
  are the cleanest sample (same puzzle, known band), roll them up weekly
  into a `band_calibration (band, week, n, median_s)` table, and publish
  "median human time per band, n = …" on `/sudoku-difficulty-rating/`.
  There is no model to fall back on (retired in 2.0.0): where n is small,
  say nothing. This is the most distinctive thing the data can produce for
  the HoDoKu and enjoysudoku audience; its value is credibility and forum
  discussion more than traffic. Before publishing (the Steps handoff of
  19 December 2026):
  - Start with the question the data can answer. Anonymous completions
    describe *solves*, and one person may solve many puzzles: say "compared
    with N eligible completions", with the date window, the rating band and
    the exclusions, and withhold a comparison for a thin sample.
  - The `completed` event carries a band, the kind of game, the help flag
    and a 15-second bucket capped at two hours. It cannot tell a clean run
    with Auto candidates from a Steps jump by the help flag alone, and has
    no paper solving and no exact score: no pooled figures per candidate
    mode, per sub-band, or for a 99.9th percentile.
  - Review repeat plays, starts never finished, assists, sampling and the
    cap first, and keep the privacy choices as they are.
- **A launch moment.** A Show HN or enjoysudoku post built around that
  data, once the daily and the previews are live.
- **An RSS or Atom feed of dailies.** One static file; forum regulars use
  feeds.
- **Only then**, a lightweight daily leaderboard: median first, unassisted
  filter, display names from an adjective-animal generator or an opt-in
  free-text name we can delete. Leaderboards score low on reach and high on
  cheating and moderation, and the percentile on the share line already
  captures most of their pull.

## Do not build

- Accounts, OAuth, email capture or passwords of any kind.
- An indexable page per generated puzzle, or storage of every generated
  puzzle in D1. Google's scaled-content and doorway-page policies describe
  exactly that, and a 500 MB database fills up with it.
- An all-time global speed leaderboard.
- Push-notification streak nags, streak freezes, or any loss-aversion
  mechanic.
- Real-time multiplayer on Durable Objects or WebSockets.
- Any third-party analytics script with cookies or fingerprinting, and any
  consent banner. The telemetry is designed so it does not need one.
- Server-side generation of the daily from a date seed. Pin published
  puzzle strings instead.
- Server-side rating on the free plan.

## Budgets (free tier, checked October 2026)

| Service | Free allowance | What binds first |
|---|---|---|
| Workers requests | 100,000 a day, 10 ms CPU per invocation; static assets free and unlimited | This. About four Worker calls per daily player (stats, submit, telemetry, share render) means roughly 20,000 to 25,000 daily players. Since November 2026 the home pages add one call per visit the service worker does not answer (mostly a first visit) and up to three per device after a deploy, when its service worker fetches the three home pages again: with a deploy every day, about 14,000 daily players; the answer at the wall is the same |
| D1 | 5M rows read a day, 100,000 rows written a day, 5 GB account, 500 MB per database, 50 queries per invocation | Hard failure past the cap since 1 September 2026. One unindexed query can take stats offline until midnight UTC |
| Workers Analytics Engine | 100,000 data points written a day, 10,000 read queries a day, three months retention | About three events per player, so around 30,000 daily players |
| Workers KV | 100,000 reads a day, 1,000 writes a day | Too few writes for counters. Not used in v1 |
| Durable Objects | 100,000 requests a day, SQLite only, rows billed like D1 | Buys nothing on the free plan. Not used |
| Workers Logs | 200,000 events a day, 3 days | Moves to Observability pricing on 1 December 2026 |

Expected load at 10,000 daily players, v1 scope: 35,000 to 50,000 Worker
requests, about 20,000 D1 writes, under 1M D1 rows read with caching, about
30,000 WAE points. The home pages (November 2026) add up to 30,000
requests on a day with a deploy, still under the cap. At the request wall
the answer is the five-dollar Paid plan with 10M requests a month, not a
redesign.

Operational rules that follow:

- Every D1 query is on a primary key or an index. Test `meta.rows_read`
  for each query before shipping.
- Alert on `rows_written` in the D1 metrics.
- Stats return 503 past the cap; the UI shows "stats unavailable"; play is
  unaffected.
- Re-check the WAE billing status on the account before phase 3; one
  preview copy of the pricing page said billing had not yet started. The
  check is step 1 of [connect-the-analytics.md](connect-the-analytics.md).

## Norwegian law, in brief (not legal advice)

sudokUI is run from Norway, so Ekomloven § 3-15 (in force since 1 January
2025) applies. It forbids storing or accessing information on the user's
equipment without information and consent, is technology-neutral, and
applies whether or not the data is personal. The two exemptions are
transmission of communication and what is strictly necessary to provide a
service the user explicitly asked for. Nkom calls the exemptions narrow
and gives no analytics exemption, unlike France's CNIL. Nkom's own site
uses a cookieless analytics tool that stores nothing on the device. EDPB
Guidelines 2/2023 extend the rule to pixels, URLs, unique identifiers and
locally processed information later read remotely, so "anonymous" is not
an escape hatch.

The reading this document builds on, with no Norwegian ruling on the exact
pattern:

| Data flow | Consent? | Decision |
|---|---|---|
| Live, ID-less beacon on game start or end while online | Gray, analogous to Nkom's own setup | Default. Store nothing for it. Disclose it |
| Daily result the player taps to submit for global stats | No: explicitly requested service | Default daily flow. Also the best play-count proxy |
| Random install ID for D1/D7 retention | Yes | Opt-in only |
| Offline event queue flushed later | Yes | Opt-in only |
| Self-computed retention bucket sent without an ID | Yes, it reads local history for analytics | Opt-in only |

If certainty is wanted, two authorities share the rule: Nkom answers
questions on its scope and its exemptions, and Datatilsynet on whether
information and consent meet the GDPR. Both can be asked directly.

## Open questions

- Whether the share line carries the technique emoji row by default or
  behind a setting.
- How often to extend `dailies.json`, and whether to shorten the published
  horizon if spoilers turn out to matter.

## Evidence this rests on

Daily mechanics driving return play is well supported; sharing driving
acquisition rests mostly on Wordle, which grew from 90 players to over
300,000 in two months after it added spoiler-free sharing, and is an
outlier. LinkedIn reports 84 % next-day return for its games, self-reported
and login-gated. Indie daily-puzzle numbers (Tiled Words, Termo) are
anecdotal. Expect a modest lift for a niche expert audience, not virality.
The full research note with sources lives outside the repository; this
document is the distilled, decided version.

## Reach, November 2026

The reach plan of 2 November 2026 is [reach-plan-2026-11.md](reach-plan-2026-11.md) (evidence: [reach-research-2026-11.md](reach-research-2026-11.md)). In one line: When you're stuck, sudokui.app draws the actual technique on your own grid and teaches you to spot it next time; it's free, works offline, no ads, no sign-up. Build, in order: Fix what a launch would show first; Make each channel measurable before using any; Board and hint image export, plus 'Share this hint'; 'Copy as post'; Previews and listings that show the right thing; Follow the daily and take a puzzle onto paper without an account. The owner's, in order: Thirty minutes of setup that keeps paying; Check the previews, bot access and Reddit's composers yourself (this decides how build items 4 and 5 ship); Enjoy Sudoku forum; AlternativeTo listing, once the account is 7 days old; Teachers and newsletters; Norway; One general launch post at a time; Optional. Everything under "Do not build" above still holds; the plan adds its own "Do not" list. Also decided with the owner on 2 November: a "Why sudokUI?" page (lichess named as the model, no competitor named, the offline promise worded exactly), the owner approving its English text first.

Built on 2 November 2026: the "Why sudokUI?" page (src/content/why.ts; /why/,
/nb/why/, /es/why/, in the sitemap and every footer; the app opens the same
words as a dialog from its footer and the win screen), and no welcome dialog
on a first visit. Search counts in every change from here on (docs/README.md,
Standing rules).

Built on 4 November 2026, at the owner's request: the pause card carries the
app's mark (the top bar's "UI") and the address, sudokui.app, under its Resume
button (src/ui/Grid.tsx, the address from src/content/home.ts), in the muted
ink but at a title's size, so a phone paused on the bus says what it plays to
the next seat. Beside Nutella when she is shown, so a 320 px board holds both;
in all four themes, on a phone and at a desk. And on a phone held upright (a
coarse pointer, 560 px wide or less) the Assist box folds into one row that
still says it counts as help and keeps Hint, with a chevron button
(aria-expanded) to open it again; folded, New, Learn, Import, Share and Restart
come into view on a 390 x 844 phone without scrolling. It opens by default, the
choice is kept on the device (localStorage, `sudokui-assist-folded`), and a
desk, a tablet or a phone on its side always shows the box open. Nothing sent
from the device changed.

Later on 4 November 2026: on a phone held upright the folded row is one line
at every width from 320 to 430 px, "Assist · counts as help" ("Hjelp · vises
i resultatet", "Ayuda · consta en la partida"), and where even that has no room
the note gives way rather than wrap; the "?" moved from the box's head to the
end of the edit row, beside Swap, and where Undo, Redo, Erase and Swap then
cannot all show their words (Spanish on a 320 px phone) they show their icons
alone and keep their words as their names (src/ui/Controls.tsx). An AI
assistant's link counts as `ai` even with no referrer (above, "A landing says
where it came from"), and sudokUI describes itself to assistants in `/llms.txt`
and to search in the home pages' JSON-LD ([reach-plan-2026-11.md](reach-plan-2026-11.md),
"AI assistants"). The first fan who does not know the owner found the app
through ChatGPT and values playing, looking up techniques and asking for hints
at his own pace, with no structured course ([launch-log.md](launch-log.md),
"Notes"): that confirms the positioning, a trainer you use at your own pace
and never a course.

## The dashboard's further tables (17 November 2026)

The owner asked for more on the private dashboard, "like in practice, how
many games assisted". One thing is new from the app, chosen by the owner
from four on offer: **a solve's line says whether any help was used, yes
or no** (`assisted` on a `completed` line; the Worker writes `helped` or
`alone` in the line's eighth blob, the door's place left empty for a game
that is no door). Not which help, not how much, and not on a start or a
share. The privacy page says so in English, Norwegian and Spanish. Which
help, how many hints and which techniques were offered and left out.

The tables (`worker/adminMore.ts`), each from a small query of its own
(since 1 December 2026 each stands with its subject: the countries under
"Where people come from", help and levels under "What they play", the
versions and hours among the closed tables at the end):

- **Help used in solved games**, by kind of game (practice among them),
  over the 7 and the 30 whole UTC days before today. Only solves from
  builds that say are counted, so the first days hold few.
- **By level**, 30 days: begun, solved (every solve, whatever its kind
  and help: the total of completions), completion and the share with help.
- **Solve times by level**, 30 days, labelled an estimate and kept apart
  from the solves counted (since 19 December 2026; before, the levels'
  table carried a median of all solves and one of those without help,
  over a rolling 30 days with today's solves, at the lower edge of the
  middle step). A solve's line says nothing of whether its time counts in
  the app (`src/state/timing.ts`, `isTimed`), so the times read the
  nearest the lines allow: the solves that say no help was used (a Steps
  jump and a Check proof that plays steps are help, and so is Steps
  opened during play in the builds where it ends the time's counting), of a new game, the daily and the doors, over
  the same whole UTC days as Solved. A puzzle imported or typed with
  entries on it (its line says new), a Restart's new go, and lines from
  earlier builds (where opening Steps without a jump said no help) may
  still be in. Each
  level shows how many solves were read and their median by the raw
  histogram rule (the middle one's 15-second step, `(count + 1) / 2` from
  the quickest, at its midpoint), only from 10 solves, the threshold the
  owner set for the public daily and door stats: below, the count beside
  a dash. No new telemetry: the same
  lines, read differently.
- **Practice by level**, 30 days. Which technique was practised is not
  sent, only the puzzle's level.
- **Countries**, 30 days: the fifteen with the most games begun and
  landings. Practice is left out from version 2.2.5 on, as at the top of the
  page: it is seldom solved to the end, so a country where people practise
  read as one that gives up.
- **App versions**, 7 days, by installed app or browser tab: how fast an
  update reaches the devices that play.
- **When games begin**, 14 days: by hour of the day and by weekday, UTC.

A query that fails leaves its tables saying so and the rest of the page
stands. These five queries, like the calendar's, were tested against
made-up answers only; since 25 November 2026 `/admin?check` runs them on
the real data ("The query check" below).

## Toward 100 a day (25 November 2026)

The owner's goal is reach: about 30 to 40 games were begun a day in
November 2026, and the goal is **100 games begun a day, as a 7-day
average, by 31 January 2027**. The dashboard of 25 November showed about
90 visitors a day landing on a home page, mostly first visits, against
about 35 games begun: most first visitors never make a move. Three
things were added to `/admin` for it, and nothing new is sent by the app.

### Toward 100 a day, near the top of /admin

`worker/adminGoal.ts`, read from the main query's rows the page already
has: the games begun a day over the 7 whole UTC days before today, the 7
before those and the change, the owner's line on the last whole day and
the week against it, and the rise a week still needed (straight, and as
a compounded share), with a chart of the 7-day average against the line,
running on to 31 January.

- **Which games count: every game begun, practice out.** That is the
  dashboard's Starts: the daily, New, a puzzle from a share link and the
  advent calendar's doors, counted at the first move, sent live or kept
  by an opted-in device and sent later. Practice is left out. A practice
  puzzle is a short drill begun part-way through, and one learner begins
  many in a sitting, so it counts how hard the players already here
  practise, not how many come to play; the goal is about people coming
  to play, and the closest count of that the app sends is games they
  begin. It also keeps the goal's number the same as the Starts the owner
  has read since October and the "about 35" the goal was set against.
  Games begun, not solved: a first visitor who makes a move has become a
  player, and the gap the dashboard of 25 November showed is between
  landing and the first move. Completions stay on the page as the
  plan's first metric.
- **The owner's line** runs straight from 35 a day on 25 November 2026
  (the dashboard's reading that day) to 100 a day on 31 January 2027, and
  is flat outside those days. The week is read against the line on its
  last whole day. Constants: `GOAL_PER_DAY`, `GOAL_BY`, `LINE_FROM`,
  `LINE_FROM_PER_DAY`.
- **The reading**: one line with the figures the launch log's Readings
  table wants ([launch-log.md](launch-log.md)), each a 7-day average a day
  over the same 7 whole days: completed (practice out, as on the rest of
  the page), begun by kind (daily, new, practice, shared; advent and
  unrecorded when there are any), begun in Norwegian and Spanish, daily
  participants (the daily times sent that reached D1, from the read the
  page already makes; "—" without a database), landings on a home page
  by word apart from those on the share pages by word, then (since 26
  November 2026, in a week it had any) those on the calendar's page by
  word, `poster` among them, and shares by kind. A button copies it as a row of that table, with "Read for" left
  empty for the owner to write; the page's only script, and without it
  the row is under "The reading as text" to copy by hand.

### Landings per day by word, 28 days

The table "Where landings came from" sums the last 7 days only, so a
launch's landings roll off it before the plan judges the launch at day
14. Below it, a table of its own query (`landingDaysQuery` in
`worker/adminMore.ts`: the `landing` points per UTC day, page and word,
29 days back): a row per day, newest first, today's so far at the top, a
column per landing word (the words of the launch log; `unrecorded` for
landings counted before the word was kept), then where they landed (a
home page, a share page, the advent calendar's page or a door's
address), with the last 7 days and the 28 summed. The landings on the
calendar's page are in it, as they are not in the 7-day table, which
leaves only that page to the Christmas section; a door's address counts
in the 7-day table with the share pages. The visits from YouTube have a
block of their own as well, by video ("Visits from YouTube" at the end).

### The query check: /admin?check

`/admin?check` (`worker/adminCheck.ts`, behind the same Access check and
secrets as `/admin`, a 404 otherwise) runs every query the dashboard
uses against the real Analytics Engine SQL API, one after the other: the
main query; the Christmas section's (over the calendar's window from 1
November, and before that over the last 30 days, so it meets the
calendar page's landings and the doors' shares counted since 25
November); the five further tables'; the landings by word; and, since
version 2.2.3, the visits from YouTube and the ratings shown and puzzles
chosen. For
each it shows whether the API accepted it, its HTTP status, how many
rows came back, how many of them the page's own reader keeps (fewer
means a column it reads is missing or of another type, and that table
would show less than the data holds), the answer's columns and types,
its first row, the time taken, the error's text if any, and the SQL.
It also runs the database's reads (the daily times sent, the doors'
times and, since 7 December 2026, every day's games kept) and says
whether each answered; the last query is the one that reads every day's
games to keep (below). The account id, the token
and the Access AUD tag are taken out of any text the API sends back, and
the rows are the dashboard's own sums, which name no player.

**The owner should open `https://sudokui.app/admin?check` once, before 1
December**, after the deploy that carries it. The Christmas query and
the five newer ones have only ever run against the tests' stand-in;
every row should say Accepted, with "Read by the page" equal to "Rows".
A Refused row's error says what to fix (a column name, a type) before
the calendar opens. Nothing is written by it, but for the table
`game_days` made when it is missing (since 7 December 2026, the same
statement `/admin` runs before it keeps every day's games, below).

## Easier to read (1 December 2026)

The owner, on 1 December 2026: "Improve the readability of the admin
panel. Get today's numbers also up on the top. Remove so much of the
about text into dropdown or something." He reads it on a phone and on a
Mac. Only how the page shows what it has changed: nothing new is
counted, sent, stored or asked, and no query was added.

- **Today so far**, at the very top (`worker/adminToday.ts`): games
  begun and completed (practice apart, as on the rest of the page), the
  completion, the landings on the home pages, the share pages and the
  calendar's page, each with its three most common words, the shares,
  and in the calendar's season the door games begun and completed; each
  beside yesterday's whole UTC day, and the time it was read in UTC and
  in Oslo. All from the main query's rows the page already had: its
  today's row is the day so far.
- **The order**: today; toward 100 a day; the week (the plan's numbers
  as tiles, the month's line, what was shared); the Christmas section
  while its counts are read (1 November to 31 January), else after what
  they play; where people come from (the landings by word, the
  countries); what they play (kind and language, help, levels,
  practice); and last, each closed until a click, the long tables (every
  day, games begun per day, landings per day by word, daily times sent,
  versions, hours). A contents line at the top links to each section.
- **The notes**: every long "how this is counted" paragraph is in a
  closed `<details>` under a one-line summary; a short line stays in view
  where a table needs it. No note was dropped: the general notes at the
  foot of the page went with the week, those on landing words with the
  landings. `tests/adminPage.test.ts` checks every sentence, tile and
  table row of the page before the change (`tests/fixtures/adminBefore.json`,
  from the made-up month in `tests/adminSample.ts`) is still there.
- **The look** (`worker/adminHtml.ts`): the system font, light and dark
  by the device's setting, numbers right-aligned with thousands
  separators, a light row stripe, a header row and first column that stay
  in view, and each wide table scrolling sideways in its own box, so the
  page never scrolls sideways on a phone. Still no font, script or
  picture from another host; the copy button is the only script, and the
  page reads in full without it.

After a review the same day, still only the showing:

- **One number for yesterday's games.** Today's Completed counts the
  games sent live, as the week's "Completed yesterday" and the Every day
  table do, so the three agree; a game kept offline and sent later is
  its small print. Completion stays every completed game over the games
  begun, as the week's rate is.
- **The answers first.** Under "Toward 100 a day", and again under the
  time in Today so far, one line says whether the week is on track: the
  7-day average against the owner's line, and its change on the week
  before against the rise needed ("enough" or "not enough"). Beside
  today's tiles, "Begun by 07:00 UTC": today's games begun by the last
  whole hour against yesterday's by the same hour, the share of a day's
  games usually begun by then and the busiest hour, from the rows of
  "When games begin" the page already reads (practice included there).
  The door games are small print under the games begun and completed,
  "11 of them door games", as they are among them. The lead says Oslo's
  time first.
- **The phone's first screen**: a shorter header, the contents in one
  row that scrolls sideways, closer sections; the launch log's reading
  keeps its button in view and folds the line and the row under "The
  reading as text".
- **Wide tables**: on a phone their header cells wrap and the label
  column is narrower, so the 5-column tables fit at 390 px; a table still
  wider than the screen has "More columns to the right" above it, shown
  only where it is (by its columns: from 5 on a small phone, 6 on a
  phone, 8 on a narrow window, 13 everywhere). The long day tables run
  newest first, and on a phone scroll with the page.
- **Every door** shows the doors open so far and the All row; the doors
  still to come, all zeros, fold under "Doors 2–24, not open yet".
- A table whose read failed stays in the open with its warning, not in a
  closed box. Each folded note's summary says what it is about. Dates
  never break at their hyphens, and the charts' labels are drawn larger
  on a phone. A touch screen's summaries are a finger's height.

## Every day's games kept, and the whole page as text (7 December 2026)

The owner, on 7 December 2026: "Store the total amount of completed
games in the admin dashboard", and a field on the dashboard with all of
it as text, easy to copy and paste into a conversation with an assistant
that reads the numbers with him.

**Every day's games, kept** (`worker/gameDays.ts`). Analytics Engine
lets its lines go after three months, so the database keeps one row per
closed UTC day in the table `game_days`, everyone's games together and
nothing else: games begun and completed, counted by the same code as the
page's Starts and Completed (practice apart; Completed the games sent
live), the games an opted-in device kept offline and sent later, and
practice begun and completed. No player, device, country, version or
level. The privacy page says so in its three languages.

- **Filled two ways**, both safe to run again: a Cron Trigger once a day
  at 01:17 UTC (`wrangler.jsonc`, `worker/index.ts` handleScheduled), and
  every load of `/admin`, so the first load after the deploy keeps all
  Analytics Engine still holds and a missed run loses no day while it
  holds it. One small query of its own reads all it holds, per UTC day,
  event and kind (it is on `/admin?check` too).
- **Which days**: never today; never a day closed less than an hour ago
  (a line can take that long to show in the SQL API, and 01:17 is past
  it); never a day that began more than 84 days ago, since Analytics
  Engine lets the oldest go as it goes and a day at that edge may be cut
  short; never a day before 22 October 2026, the first whole UTC day
  after counting was cleaned up on the evening of 21 October (above:
  before it a start was every game opened, robots were not left out and
  a solve redone counted twice), so all time never carries the old
  count; from the first day it holds a game on, a quiet day after it
  kept as a zero. A day kept is written again only when Analytics Engine
  holds more for it, and the write keeps the larger of each count (SQL
  `MAX`), so it is never lowered. A day not kept within 84 days of its
  start is counted nowhere: the deploy that brings this, whose first
  cron run or `/admin` load keeps all Analytics Engine holds, must come
  before 14 January 2027 to keep every day from 22 October.
- **A failed run says why**: the cron run fails with the database's own
  error, or the SQL API's status, in its message and as its cause, so
  the Worker's cron events show what went wrong.
- **The table** is `migrations/0003_game_days.sql`, applied by hand like
  the others; the Worker runs the same `CREATE TABLE IF NOT EXISTS`
  before it reads or writes, so it works from the deploy, before the
  hand step.
- **On the page**, in Today so far right under today's games, in the
  first screen: "All time", completed (sent live, with the games kept
  offline beside it), begun, the completion rate (every completed game,
  live and kept offline, over the games begun, as the week's rate) and
  practice, each the days kept plus the closed days Analytics Engine
  holds that are not kept yet plus today so far, "since" the first day
  counted, 22 October 2026, saying the days before counted every game
  opened. Should the first day counted be later, the line under the
  tiles says how many days from 22 October are not counted, words that
  stay true after Analytics Engine has let those days go. The line also
  says how many days are kept and which are counted from Analytics Engine
  until kept. Without the database, or when it or the query cannot be
  read, a dash and the reason; the rest of the page is as before.

**The whole page as text** (`worker/adminText.ts`). At the top of
`/admin`, "Copy the whole page as text" and a closed box, "The whole
page as text", with the text in a read-only field to select by hand
where the clipboard fails, as on a phone. The script follows the launch
log's reading's copy button; when both ways of copying fail it opens the
box and selects the text.

- **Made on the server, from the page's own HTML**, once the page is
  built: it walks everything the page holds, the tables in closed boxes
  too, so a section added later is in it with nothing to remember, and an
  element it does not know is read as its text. Chosen over a script that
  walks the page in the browser because the text is then in the page as
  sent, readable with no script, and the tests read exactly what the
  owner pastes (`tests/adminText.test.ts` checks that every piece of text
  the page shows, but for what is left out, is in it). It costs the
  Worker about 2 ms of CPU a load of `/admin`, warm; should `/admin` ever
  answer Cloudflare's error 1102 (CPU time exceeded on the free plan),
  the same walk can move to the browser.
- **Compact Markdown for a language model**: a first line with what,
  when (UTC and Oslo) and the build; "## " for a section, "### " for a
  table's title; a tile as "- Label: value (the lines under it)"; a table
  as a Markdown table with its header row, unpadded, a long table's
  column that is 0 or — on every row named once instead of shown (the
  doors still to come); a chart as its own label, which names its days
  and the numbers drawn on it. Left out: the buttons, the contents line,
  the "More columns to the right" cues, what the page marks `no-text` (a
  repeat of what the text says elsewhere: the header's time, the week's
  verdict at the top, the launch log's row under its reading line) and
  the long "How … is counted" notes, which the last line says once; a
  table or tile whose period was only in its note now says it in a short
  line of its own (help, levels, practice, the calendar). About 15.8 KB
  for the made-up month, against 27 KB of text on the page.

## The app from Google Play (8 December 2026)

The owner, on 8 December 2026, with the Play Console account made: yes to
the `play` marker of [play-store-plan.md](play-store-plan.md) ("Should a
TWA launch count as its own landing kind?"), package `app.sudokui`.

- **The marker.** The app from Google Play (a Trusted Web Activity) opens
  `/?from=play` (`PLAY_START`, src/content/googlePlay.ts), the same
  address on every phone. The page reads it once, as it starts, before
  anything else reads the address (`takePlayMarker` in
  src/state/dailyStats.ts, called first in src/main.tsx), keeps it in a
  variable for as long as the page is open, and takes it out of the
  address at once with `history.replaceState`: only the `from=play` pair
  goes, the path, every other parameter as written, the hash and the
  history entry's state stay, and no hash change or popstate is heard. So
  `#p=`, `/daily/<date>`, `/advent/<year>/<door>` and a reload's mark
  read as before, and a link copied or bookmarked never carries it. The
  service worker's `APP_NAVIGATION` already takes any query on the app's
  addresses, and the Worker matches the home pages by path. Nothing is
  stored on the device for it (principle 3), beyond the word `play` on a
  line that "Help count plays" keeps while offline, which says what the
  line would have said online (the opt-in's queue, above).
- **Links opened in the Play app** (added after review, 8 December 2026).
  The shell is also the phone's handler for every `https://sudokui.app`
  link (the generated manifest's `autoVerify` intent filter, which
  `assetlinks.json` verifies), so a share, daily or door link tapped in
  WhatsApp or Gmail on a phone with the app opens in it, and Android hands
  the shell that link, not the start address. Of the three ways the review
  offered, the choice is **(a)**: the shell puts `from=play` at the end of
  every sudokui.app address it opens (`withPlayMarker` in
  `android/app/src/main/java/app/sudokui/LauncherActivity.java`), so
  every page of a Play-app session says `play`, whichever way it was
  opened. It is the project's one edit by hand to generated Java:
  `bubblewrap update` writes that file afresh, so android/README.md says
  how to put it back, and `tests/android.test.ts` fails while it is
  missing. Not (b), reading `document.referrer` in the page: what Chrome
  puts there for a Trusted Web Activity is unconfirmed until the first
  test build, and the privacy page would gain a read. Such a link counts
  no landing (the marker, or the app's referrer), and its word, `chat` or
  `mail`, is lost: Chrome names the app that launched the window, which
  is the shell. Mostly the app's browser holds sudokUI already, and then
  the service worker answers and nothing reaches the Worker either.
- **Reloads.** A reload the app makes itself puts the marker back at the
  end of the address first (`putPlayMarkerBack`, src/state/dailyStats.ts):
  the update bar's Reload, the reload into another page's saves, a
  page reloaded as another window took the update, and the error
  screen's two buttons. The page that comes up takes it out again as it
  starts. A reload the browser makes itself (Chrome bringing the page
  back after Android closed it in the background, for instance) starts
  without it and says `pwa` or `tab` until the app is
  opened again: kept in memory only, as decided.
- **A third value for where it ran.** `playedFrom` is `play` before
  `pwa` or `tab`, so every play line and share line from that page says
  `play`, with `standalone` false (the flag is the app installed from
  the browser); the tips about installing from the browser stay away
  (src/ui/tips.ts). The Worker takes `play` in `SOURCES` and still
  refuses any other value.
- **Its opening is no landing** (`openedByPlayApp` in worker/telemetry.ts,
  read by `isLanding`), nor a link it opens: the marker in the address,
  or the app's own name as the referrer, `android-app://app.sudokui`
  (which Chrome is reported to send for the app that opened the page;
  unconfirmed until the first test build), either is enough, since
  neither alone is sure. Only the first open on a phone reaches the
  Worker; later ones are the service worker's. Every other Android app
  keeps its word. Besides `utm_source`, the marker is the one thing the
  landing count reads in an address, and only for this.
- **The dashboard**: "Solved in the Play app" beside "Solved in installed
  app" (which now says "added through the browser"), the month's line,
  an "In Play app" column in the Every day table and a "Play app" column
  in the versions table; the notes on how the games and the landings are
  counted say what it is. The whole page as text picks it up by itself,
  leaving the column out while it is 0 on every day.
- **The call for testers** (8 December 2026, until 1 March 2027). With
  the testers' Google Group made ([play-store-plan.md](play-store-plan.md),
  Status), the site asks too (`TestersNote`, src/ui/testersNote.tsx):
  "Help bring sudokUI to Google Play", one sentence, a link to the group,
  "Join the testing group", and that it takes the Google Play account and
  that a separate invitation to the test follows. Shown only in a browser
  tab on an Android phone or tablet: the user agent says Android (or
  Chromium's `userAgentData.platform` does), `playedFrom` is `tab`, and
  the local date is before `TESTERS_END`. So not in the app from Google
  Play (its marker), not in the app installed from the browser (which the
  Play app plays as after a reload the browser makes itself, so leaving it
  out keeps the invitation out of the Play app every time; still not
  `document.referrer`, as above), and not on an iPhone, an iPad or a
  computer. Nor on an Android tablet whose browser asks for the desktop
  site, as Chrome does by default from about 10 inches: its user agent
  and platform then say Linux, word for word a Linux computer's, and a
  guess from the touch screen would take in touch computers too, so the
  gap is accepted. All of it is read on the device and none of it is
  sent or kept (principle 3); the link is a plain `<a target="_blank"
  rel="noopener noreferrer">`, so Google Groups is not told which page
  sent the visitor and sudokui.app gets no line.
  - **Where** (since 2.2.3, 28 December 2026; the footer first, then the
    end of Settings before that). In Settings right under Install app, the
    other thing about having sudokUI on the phone. And last on the win
    screen, under its buttons, after the fifth finished puzzle and every
    25th (`asksAfter`). The fifth, because somebody who has come that far
    has begun to like it; every 25th, because the players who already had
    more than five know the app best, and the fifth alone would never ask
    them. The number of finished puzzles is the one the device keeps
    anyway, so nothing is stored for the invitation, not even that it was
    seen, and there is no button to put it away. It gives way to a new
    title, to the first win's line about counting plays, and to practice.
  - **No number tells how many it brings**, since nothing is counted. The
    group's Members page does, seen before and after a release.
  From 1 March 2027 it never shows; the file says what to remove once the
  app is in production. The privacy page says all this in the last two
  paragraphs of "The app from Google Play", and that sudokUI's developer
  can see who joined the group; the marker's sentence there says it keeps
  the app from suggesting this as well as installing.
- **The privacy page**, in its three languages, in the same commit: the
  play line and the share line say "whether the app runs installed, as
  the app from Google Play, or in a browser tab"; no landing is counted
  when the app from Google Play opens the page; and a section of its own,
  "The app from Google Play", after the landings: what the app is, the
  marker (on links opened in the app too) and what the app and the server
  read it for, that it is kept in memory only and put back for a reload
  the page makes itself, that an offline line "Help count plays" keeps
  says play, and that Google's own Play data is Google's. The Data
  safety form on Play is answered from that page
  ([promo/play/console-answers.md](../promo/play/console-answers.md),
  following [play-store-plan.md](play-store-plan.md)); re-check it when
  the page changes.

## YouTubers, a tab of Why sudokUI? (10 December 2026)

The owner, on 10 December 2026: a YouTubers tab under "Why sudokUI?",
crediting Sudoku_Dude_YT (https://www.youtube.com/@Sudoku_Dude_YT, a
German-language channel of calm, honest solving for learners) as the
first YouTuber to use the app, and inviting other YouTubers to write to
feedback@sudokui.app with their channel. Kept on a branch until the creator said yes, the same day.

- **Where.** Why sudokUI? has two tabs, each its own static page:
  `/why/` and `/why/youtubers/` (`/nb/why/youtubers/`,
  `/es/why/youtubers/`), with a row of the two at the top of both
  (`whyTabs` in src/content/learnPages.ts: links, the one shown marked
  `aria-current="page"` and by its colour alone, in the other's weight,
  so the row is the same height on both pages; they stack below 300 px,
  each as tall as its words). The app's Why dialog has the same two
  tabs, Learn's row (`WhyDialog` in src/ui/SettingsInfo.tsx), and keeps
  its top where it opened (Modal's `keepTop`, as Import does), so
  changing tab never moves the row from under the pointer. Like Learn's,
  the dialog's tabs are buttons with `role="tab"`, and since 16 December
  2026 all three tab rows (Learn's, the switch between Practice and
  Theory, Why's) have a tab row's keyboard from one hook
  (src/ui/tabRow.ts): one stop in the Tab order, the chosen tab; Left
  and Right go to the neighbour and choose it, around the ends, Home and
  End to the first and the last; each tab controls the panel the chosen
  tab names; and where choosing opens another dialog (Practice and
  Theory) the focus lands on the chosen tab there
  (tests/e2e/tabRows.spec.ts). No footer links the new
  page: it is a tab of Why sudokUI?, which every footer links (the
  owner: the footer is full). The pages are in the sitemap with their
  language versions and dated by `npm run lastmod`, like every other.
- **One list.** `CREATORS` in src/content/youtubers.ts, in the order the
  creators first used sudokUI in a video: the channel's name and
  address, the month of the first video with sudokUI, the language of
  the videos and one line about the channel in each language, and
  `first` for the one credited as the first. Adding a creator is one
  entry there. The page, the dialog and the tests follow.
- **Developer channel.** Both views link to Gnist Tools under a separate
  heading after the player list. `DEVELOPER_CHANNEL` in the same file
  keeps the team’s videos separate from player credits.
- **Only with their OK, off on request.** A creator is listed only once
  they have said yes, and taken off whenever they ask, at the same
  address; the tab says how to come off. The OK is noted beside the
  creator's entry in `CREATORS` ("Listed with the creator's OK, <day>,
  <how it was given>") in the commit that adds it; a removal takes the
  entry out with a commit saying it was asked for. Sudoku_Dude_YT said
  yes on 10 December 2026, in a reply on YouTube ("Gerne darfst Du mich
  erwähnen") to a comment asking to name the channel here as the first
  YouTuber to play sudokUI, with a pointer to the channel. The line about
  the channel follows the channel's own words: its welcome ("den
  gechilltesten und ehrlichsten Sudoku-Kanal weit und breit"), and in
  "Ist das die beste GRATIS Sudoku App?" that the mistakes stay in the
  videos and that they show the everyday of someone learning sudoku. If
  the creator would put any of it otherwise, it is changed.
- **Privacy holds as written.** Each entry is a plain link to the
  channel: no embedded player, no thumbnail, nothing fetched from
  YouTube, on the page or in the app, so "no third-party script" on the
  privacy page stays true and the page changes in no word.
  `tests/youtubers.test.ts` and `tests/e2e/youtubers.spec.ts` hold it
  (the page in the browser loads nothing from another site). The entry
  says nothing of the creator with "he" or "she", in any language.
- **Known, not on this branch.** On a 320 px phone zoomed to 200%
  (a 160 px column) the pages' 32 px heading breaks a word too long for
  the line mid-word, with no hyphen: "YouTubers" and "sudokUI" here, as
  "sudokUI?" on /why/ and "techniques" on /learn/. It is the site's
  heading, not this page's: measured on 10 December 2026, 149 of the 276
  static pages break a heading word at 160 px, 44 with a 24 px heading
  there. A smaller heading for the narrowest screens is one rule in the
  pages' shared style (which the sitemap's dates do not count), for its
  own change on main, not one held back with this branch.

## Visits from YouTube (version 2.2.3, December 2026)

sudokUI has films of its own on YouTube, and the dashboard should show
which of them bring people. Until version 2.2.3 a visit from YouTube was `social`,
with X, Instagram and the rest. Two things changed, and no more of an
address is read than before.

- **A word of its own.** `youtube` is a landing word like the others:
  youtube.com and youtu.be with their subdomains, the YouTube app on
  Android (`com.google.android.youtube`), and `utm_source=youtube` by the
  rules of every other tag.
- **Which of our own videos.** `utm_campaign` would be the usual place,
  but the privacy page promises that the server reads one tag in a link
  and nothing else for the word. So the videos are more values of
  `utm_source`, a closed list (`VIDEOS` in `worker/telemetry.ts`):
  `youtube-app`, `youtube-rating`, `youtube-short` and `youtube-lesson`.
  Each gives the word `youtube`, and the short name (`app`, `rating`,
  `short`, `lesson`) goes in the landing's sixth blob, which was empty on
  every landing; a door's landing keeps its door in the seventh. The name
  is kept only when the word is `youtube` (`landingVideo`). With
  YouTube's address as the referrer the address decides the word, and the
  tag may still say which video. Opened from Reddit, the same link is
  `reddit` and no video. The links are in [link-tags.md](link-tags.md).
- **The block on `/admin`**, "Visits from YouTube", under "Where people
  come from" (`worker/adminYoutube.ts`): a row a video, one for the
  visits that named none, and all of them, with the last whole day, the
  last 7 whole days against the 7 before and the last 28 against the 28
  before. Numbers and the change in numbers, no percentages, as the
  counts are small. It has a small query of its own over 56 whole days
  (`youtubeQuery`), is in `/admin?check`, and says so when the query
  fails. Under it, closed until opened, are the links for each video in
  the five languages; a click or a tap on one selects it (on an iPhone or
  iPad, press and hold), with no script.
- **The day the word came.** Before it, YouTube is in `social` and cannot
  be taken out, so a comparison that reaches back to that day or past it
  would show a rise that is only the new word. The block shows a dash
  there and says from which day each comparison is fair: 15 days after
  for the week, 57 for the four weeks. "Changes in traffic" says the same
  in a line for its own two weeks. The day is `YOUTUBE_FROM` in
  `worker/telemetry.ts`: **set it to the UTC day the version goes live on
  sudokui.app**. A visit already counted as `youtube` on an earlier day
  moves it back by itself; a day set too early does not correct itself.
- **What it does not say.** It counts visits the server saw arriving. A
  browser that already holds sudokUI answers the link itself and is not
  seen, many apps report nothing, and one person can count more than
  once. Links in a Short's description or comments cannot be tapped on
  YouTube, so a Short's viewers are counted only through the link on the
  channel or a related film. Nothing ties a visit to a game.

## Two more words on a game's line (28 December 2026)

The owner, on 28 December 2026: each game's own line may say two more
things, from closed lists, and nothing more: which rating the player has
chosen to see, and how the puzzle was chosen. No number, no title, no
puzzle and no identifier. From version 2.2.3.

- **The rating shown.** A start says `shown`: `hodoku`, `sudokui` or
  `hidden` ("Hide difficulty while playing"), and `personal`: whether the
  personal rating is on (`showsYourRating` in src/state/settings.ts), both
  as Settings stands at the first move, on a game of any kind. A game that
  Surprise me hid still says what Settings says. A solve says neither: its
  line has a time, and gets no more to be told apart by.
- **How it was chosen.** A start and a solve of the kind `new` say
  `chosen`: `level` (one of the five, not which: the band says that),
  `beginner`, `nightmare`, `logo` (an S puzzle), `aim` (a rating aimed for,
  on either scale, never the number), `challenge` (Challenge me),
  `surprise` (Surprise me), `own` (typed, pasted or scanned) or `other`
  (the first game the app opens by itself, a puzzle from a Learn page or
  the rating page). The daily, a door, practice and a shared link are told
  by their kind.
- **Where it lives.** In the open page's memory only (`chosen` on
  `GameInfo`; `untold` in src/state/gameStore.ts takes it out of every
  save). Nothing is stored on a device for the live counts (see "Norwegian
  law, in brief"), and that stays so: the privacy page's sentence is the
  one it was. Restart keeps the word. It goes into no link, no report, no
  copy of the progress and no list of finished puzzles.
- **A line that does not say.** A game that came back after the page was
  closed or reloaded, one begun in an older version, and every line from
  one. It is taken as before and never guessed at. So more solves than
  starts are "Not said", and a way's solves are a floor, not a rate.
- **The points.** `shown`, `personal` and `chosen` are blobs 9, 10 and 11,
  after every older place, empty where a line does not say
  (worker/telemetry.ts).
- **Never roll the Worker back alone.** `checkEvent` refuses a line with a
  field it does not know, and with it the whole request. A Worker from
  before 2.2.3 therefore answers 400 to every start from an app of 2.2.3,
  and to every solve of a new puzzle, and those games are lost to the
  counts. App and Worker go out together and go back together. An app that
  is still open, or cached, from 2.2.3 after a rollback goes uncounted
  until it has updated.
- **The dashboard** (`worker/adminChosen.ts`): "Ratings shown and puzzles
  chosen" under "What they play", from one small query of its own, in the
  page as text and in `/admin?check`. Games begun by rating shown, with
  personal rating on within each, and new puzzles by how they were chosen:
  begun, solved, and solved without help. The last 7 whole days, the 7
  before and the last 28. A share only of 50 games or more. Games that do
  not say have a row of their own and are never spread over the others.
  Nothing is set against a country or a language.
- **The privacy page** has the two lists in five languages, and says that
  of the personal rating only whether it is on is counted.


## Reading the 2.2.4 dashboard

The four links under the weekly chart use the last seven whole UTC days.
The first two count starts that report a display setting, including hidden
difficulty. The third counts only new puzzles with a known way of choosing
one. YouTube counts visits. A missing reply gives a dash. Zero means we have
coverage and no matching events.

Follow the first three links to the 28-day cards. Each shows how many replies
contribute and how many are unknown. Bars and percentages need 50 reported
starts for that card. A player can start many games with the same settings.
The YouTube card separates recognised video tags from all other YouTube visits.
A first partial week is labelled. These events cannot be linked to solves.

From the rating card, **Compare puzzle ratings with solve times** goes to the Daily
and Advent results. The plotted dots repeat the same-level row for the three
ratings. The line gives the approximate 95% range, when there is one. Read
the paired differences below it to compare ratings. Unequal times and ties
in the ratings follow the same rules as in the table. The tables remain in
the text export, where repeated graphics are omitted.

Use `npx vite-node scripts/admin-preview.ts /tmp/sudokui-insights.html` with
a fresh filename for an offline example. It uses synthetic data. The changes
add no events, database queries, network requests or identifiers.
