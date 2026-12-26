# Connecting sudokui.app to its database, step by step

This is for doing it the first time, on any computer with the repository
checked out. It takes about ten minutes, and nothing in it can break the
site: until the last step is done, the daily's "everyone's times" panel
simply says the global times are unavailable, and everything else plays
as before.

## What you are connecting, in plain words

- **The site** (`sudokui.app`) runs on Cloudflare. Every push to `main`
  deploys it. That part is done and works today: share links, the daily
  puzzle, the touch handling.
- **The database** is a Cloudflare D1 database called `sudokui-db`. It
  already exists in your Cloudflare account, and the deployed code is
  already bound to it (`wrangler.jsonc`). It is empty: it has no tables.
- **The tables** are what is missing. They are two small ones:
  `daily_result` (one row per time a player sends in) and `daily_hist`
  (the day's times counted in 15-second buckets). Their definition is the
  file `migrations/0001_daily.sql`; a second file,
  `migrations/0002_daily_steps.sql`, rounds any times stored before
  21 October 2026 to the 15-second steps the privacy page promises. A
  third, `migrations/0003_game_days.sql` (December 2026), makes the table
  `game_days`, where the dashboard keeps each closed day's games begun
  and completed, everyone's together, past Analytics Engine's three
  months (`worker/gameDays.ts`); the Worker makes that one itself too, so
  it works before the migration is applied. A fourth,
  `migrations/0004_daily_snapshot.sql` (December 2026), makes
  `daily_snapshot`, one row per day holding only the count and the
  rounded typical time last published (worker/daily.ts). The Worker does NOT
  make this one: apply it before deploying the Worker that reads it, or
  the daily's statistics answer "unavailable" until you do (times sent
  meanwhile are counted, and the app sends them again as repeats).
  Running them is called "applying the migrations", and a deploy never
  does it on its own: you do it by hand, with the command below.
- **What players get once the tables exist.** When someone finishes the
  daily, the win screen shows how many have solved it without help and,
  after ten submissions, a rounded typical time. The public API calls
  this estimate `median` for compatibility. It is a trimmed mean, rounded
  to five minutes until thirty submissions, then to the minute for times
  under 20 minutes and to five minutes for longer times. After an
  unassisted solve, “Send my time” sends the player's time. The public
  summary shows no rank or individual time. The private admin page shows
  each door’s count and, from ten times, the raw bucket median. A solve that used anything from the
  Assist box (a hint, Check, Steps, auto candidates...) offers no button:
  its time says nothing about the player, so only unassisted times count.
  No account, no cookie: a random token per day is all the server ever
  sees.

## Before you start

You need Node.js (version 20 or newer) and the repository. In a terminal,
inside the repository folder:

```bash
git pull
```

```bash
npm ci
```

`npm ci` installs `wrangler`, Cloudflare's command-line tool, at the exact
version the project pins. You never install it separately.

## Step 1: sign in to Cloudflare from the terminal

```bash
npx wrangler login
```

A browser window opens on Cloudflare. Sign in with the account that owns
sudokui.app and click **Allow**. The terminal then says you are logged
in. This is a one-time step per computer.

If the browser does not open, the terminal prints a link: copy it into a
browser yourself.

## Step 2: create the tables

```bash
npx wrangler d1 migrations apply sudokui-db --remote
```

`--remote` means the real database on Cloudflare, not a local copy.
Wrangler lists the migrations it is about to apply (`0001_daily.sql`,
`0002_daily_steps.sql`, `0003_game_days.sql` and
`0004_daily_snapshot.sql`) and asks you to
confirm. Answer **y**. The output ends with a table saying each was
applied, something like:

```
┌─────────────────────────┬────────┐
│ name                    │ status │
├─────────────────────────┼────────┤
│ 0001_daily.sql          │ ✅     │
│ 0002_daily_steps.sql    │ ✅     │
│ 0003_game_days.sql      │ ✅     │
│ 0004_daily_snapshot.sql │ ✅     │
└─────────────────────────┴────────┘
```

If you applied the first two before December 2026, the same command now
lists only `0003_game_days.sql`. Answer **y**. It changes nothing if the
Worker has already made the table: it is `CREATE TABLE IF NOT EXISTS`,
the same statement the Worker runs. Applied before December 2026's
daily privacy change, it lists `0004_daily_snapshot.sql` too (or only
that one): answer **y** before that Worker is deployed.

If you already did this step before 21 October 2026, run the same
command once more, after the change of that date is live (the Info
dialog in the app shows a version ending in `+` and a commit): Wrangler
remembers what it applied and lists only `0002_daily_steps.sql`. Answer
**y**. Run it before then and the old code may still store a time to the
second, which the migration, applied once, would not round.

That is the whole connection. The deployed code notices on the very next
request; there is nothing to redeploy and nothing to click in the
Cloudflare dashboard.

## Step 3: check that it worked

In a browser, open this address (any computer, any network):

```
https://sudokui.app/api/daily/2/summary
```

- Before step 2 it shows `{"error":"unavailable"}`.
- After step 2 it shows `{"no":2,"count":0,"median":null}`: the second
  daily, with no times yet (`median` stays `null` until ten are in).

The number in the address is the daily's: 7 October 2026 is #1, so 9
October is #3. Then the real test: open `https://sudokui.app`, choose
**New** → **Daily puzzle**, finish it without anything from the Assist
box, and tap **Send my time**. The win screen should say "Your time is
in" and "Solved unassisted by 1 so far" (or the count, if someone got
there first). Open the address again with today's number in it, and `count`
has gone up by one.

## If something goes wrong

- **"You are not authenticated"** or a login prompt during step 2: step 1
  did not complete. Run `npx wrangler login` again.
- **"Couldn't find a D1 DB with the name or binding 'sudokui-db'"**: you are
  signed in to a different Cloudflare account than the one that owns the
  site. Run `npx wrangler logout`, then `npx wrangler login` with the right
  one. If the account has several, `npx wrangler whoami` shows which is
  active.
- **"No migrations to apply"**: the tables already exist (you, or someone,
  applied them before). That is fine; go to step 3.
- **The win screen has no "Send my time" button**: the solve
  used something from the Assist box (it says "Solved with assistance").
  Only unassisted solves are sent, and a daily keeps the help used on
  it on that device, through Restart too. Solve another day's daily (one
  of the last week's) without help, or this one in a private window.
- **The stats address still says unavailable after step 2**: wait a
  minute (the answer is cached that long at the edge) and reload. If it
  persists, run `npx wrangler d1 migrations list sudokui-db --remote` to
  see whether the migration is listed as applied.
- **Anything else**: nothing you did can have broken play. The site keeps
  working without the tables; ask for help with the exact error text.

## Looking at the data later

How many times have come in, per day:

```bash
npx wrangler d1 execute sudokui-db --remote --command "SELECT puzzle_no, SUM(n) AS results, SUM(n_unassisted) AS unassisted, COUNT(*) AS buckets FROM daily_hist GROUP BY puzzle_no"
```

Every day's games kept for the dashboard, oldest first:

```bash
npx wrangler d1 execute sudokui-db --remote --command "SELECT * FROM game_days ORDER BY day"
```

The Cloudflare dashboard (Storage & Databases → D1 → `sudokui-db`) shows
the same tables and the daily reads and writes against the free
allowance (5 million rows read and 100,000 written a day; the code keeps
each day's statistics under 481 rows and every query on a key, so even
thousands of players a day stay far below it).

## What this does not do

It does not count plays, visitors or shares: that is phase 3 in
[online-goals.md](online-goals.md), with its own hand steps in
[connect-the-analytics.md](connect-the-analytics.md). It does not store
anything about a player beyond the time they chose to send. And it does
not need to be repeated: future deploys keep using the same tables, and
a later migration file (`migrations/0003_….sql`) is applied with the
same command in step 2.
