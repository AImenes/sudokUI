# Connecting sudokui.app to its analytics, step by step

This is for doing it the first time, on any computer with the repository
checked out. It takes about twenty minutes, most of it clicking in the
Cloudflare dashboard, and nothing in it can break the site: until the
last step is done, the counts simply pile up unseen, and everything plays
as before. It is the companion of
[connect-the-database.md](connect-the-database.md), for phase 3 of
[online-goals.md](online-goals.md).

## Reading the private report

Open `/admin` through Cloudflare Access. **Overview** compares the last
seven complete UTC days with the seven before them. Select a measure to
see the weekdays and the sources of the change. Look for a difference on
several days before drawing a conclusion from a small count.

- **Today** compares starts through the last completed UTC hour with
  yesterday and the median at the same hour over 13 full days. The
  hourly counts include practice. The main game totals exclude it.
- **Reach** includes external visits to the home and share pages. A
  missing referrer may be an app that withheld its name. The Days
  column distinguishes a one-day mention from sustained traffic.
- **Play** separates practice from regular games. A practice start is
  the first move on a board. A solve means completing the entire grid.
  Finding a technique and moving on can be a successful drill with no
  solve. The report receives neither openings nor finds for practice.
  The difficulty table shows how many finishes reported assistance.
  Each time estimate uses a narrower sample of at least ten solves.
- **Tables** shows release activity by platform over a rolling 168 hours.
  The share uses starts and finishes across every build. Several events
  can come from the same device.

The totals cannot link a visit to a start or a start to a finish.
A game can span two weeks, so the ratio of finishes to starts can
exceed 100%. Use **Report tools** to copy all sections or check a query
that failed. A failed read is distinct from a count of zero.

To review the layout offline after `npm ci`, run
`npx vite-node scripts/admin-preview.ts /tmp/sudokui-insights.html`
with a new filename outside the site. The preview uses only test data.

### Installed play and puzzle levels

**Where games start** counts starts outside practice. A game starts on
the first move or when a position opens with entries already on it. The app
reports whether it opened in a browser, as a standalone web app or
through Google Play. Starts with no recognised platform still count
towards the total. Expand the four-week view to see whether installed
web app play is spread over many days. The dates are when reports
arrived, so games sent after time offline can appear together.

One installation can produce many starts or none. The report has no
installation events or persistent player IDs. For store installs, use
the store's own reports once the app is available there.

**Games outside practice** groups games by their HoDoKu level even
when the player displays the sudokUI rating. Expand **New and imported
puzzles only** to set aside the scheduled Daily and Advent selection.
That group also includes the S collection and Learn examples. It
excludes shared links and games of unknown origin. **No help** divides
unassisted finishes by finishes that reported help status. Percentages
appear from ten such reports. These totals describe puzzle activity.
The report cannot tell how many people hold each title or personal
rating. Both stay on the player's device.

### Reading the rating comparison

Under **Play**, the comparison asks which puzzle in a pair took longer
for people who finished without help and sent their time, and how often
each of three ratings had said so: sudokUI's, SE
([se-rating.md](se-rating.md)) and HoDoKu's. It uses only
the existing `daily_hist` totals in D1. No configuration change, new event,
database migration or upload is needed. A read failure is reported on
`/admin` and `/admin?check`. The dev Worker has no production database.

- **Same** is the most useful comparison. Both puzzles are in the same
  published HoDoKu level. **All** also includes comparisons across levels.
  A level gets its own row when at least ten distinct puzzles contribute
  and more than one level has comparable pairs. The level is HoDoKu's own,
  so Same leaves out the pairs HoDoKu tells apart best. Read a lead over
  HoDoKu in both rows.
- **Coverage by puzzle level** compares eligible puzzles with all closed
  puzzles in each level. A dash means there were no closed puzzles in
  that band. Zero out of ten means there were ten, but none qualified.
  This separates a gap in the calendar from a gap in submitted times.
- **What it cannot reach.** Nearly every daily is Medium or Hard.
  Of the 451 to the end of 2027, 296 are Hard, 151 Medium, three
  Unfair and one Extreme. The doors of 2026 are 18 Easy, five Medium and
  one Hard. So this comparison is about Medium and Hard. It can never show
  which rating is best on the hardest puzzles, however long it runs.
- Daily uses the last 365 closed dates at most. Advent uses the most
  recent season with a closed door. Both wait for late submissions and
  the UTC grace period, including the calendar's earlier year-end cutoff.
  The pools never mix. The opening dates, number of eligible puzzles and
  unassisted times are listed beside each pool. The doors are planned to
  get harder through December, so whatever else changes along the month
  sways the Advent table.
- A puzzle needs ten submitted unassisted times and a score from each
  rating. The private median is the 15-second bucket of the upper middle
  observation. The SQL returns no median below ten. Public summaries keep
  their coarser snapshots. Neither report exports the time histogram.
- **The two-hour ceiling.** Times of two hours and more share the last
  bucket. A median there is longer than every median below it, so the
  puzzle stays in the comparison, and the page says how many there are.
  Two at the ceiling count as equal. Up to version 2.2.2 such a puzzle
  was left out, which dropped exactly the hardest ones.
- Suppose A took longer than B. A rating scores one if it rated A
  higher, half if its numbers tie and zero otherwise. Under each
  percentage stands the number of pairs that rating could not order. SE
  moves in few steps and ties on about a quarter of the same-level pairs
  of dailies. Identical median buckets drop out for all three. Every
  pair counts once. Rates stay blank until ten different puzzles
  contribute. Estimated sudokUI ratings use their underlying numbers and
  are identified in the coverage count.
- **Two at a time** gives the lead of one rating over another in
  percentage points, and the pairs the two put in opposite orders: how
  many, in how many different puzzles, and how many each had right. Those
  show from ten different puzzles.
- These are descriptive results. Players choose which days to play and
  which times to send, and nobody knows how many abandoned the puzzle. Do
  not infer player skill, engine adoption or a population success rate.

**The range in brackets** holds the true figure about 95 times in 100. A
single puzzle occurs in many pairs, so the pairs are not separate pieces
of evidence, and the range counts puzzles instead. The formula, with where
it comes from, is in the comment above `estimate` in
`worker/adminRatings.ts`. The tests hold it to a bootstrap that redraws the
puzzles, and to made-up puzzles where the true figure is known. Read the
range of the *lead*: two ratings met the same pairs, so their own ranges
can overlap while one is clearly ahead.

- Where the range of a lead holds zero, the page says that the times
  cannot tell the two apart yet. That is not the same as equally good.
- About one range in twenty misses by chance. The page holds many and is
  read often, so a range that only just leaves out zero is weak evidence.
- From 30 puzzles, a line under the daily's same-level leads says how
  narrow those ranges would be with 365 such puzzles. It takes today's
  spread and lets it shrink with the root of the number of puzzles. A
  true lead of just that size would show in only about half of such years,
  so it is a rough guide and no promise.

**The ratings behind it** are in `worker/calendarRatings.json`: the
sudokUI rating of every daily and every door, for each version of the
engine so far, and the SE rating. HoDoKu's is the score pinned to each
calendar entry. After changing the engine or the calendar files, run
`npx vite-node scripts/rating-insights.ts` and commit the file with the
change. It takes a few seconds and reads published puzzles only.
`tests/adminRatings.test.ts` rates every calendar entry again to check it.
The Worker reads the file and never runs a solver on an admin request.

**A new version of the engine** gets a list of its own there. The earlier
versions keep theirs, since an engine that is replaced can't rate a puzzle
again, and the page then shows the new version's lead over each of them. The
script writes the day as the version's frozen day, and `sawTimes: true`,
which means that players' times may have been used to tune it. Such a
version is judged only on puzzles closed after its frozen day. The rule is
in [sudokui-rating-next.md](sudokui-rating-next.md), section 8. The script
stops if a published puzzle gets another score under the same version.
If a change of engine and a change of the calendar come together, commit
the calendar first, with its own run of the script. Otherwise an earlier
version can keep the score of a puzzle that was replaced.
When changing the model, choose the evaluation dates before fitting it.
Reserve new puzzles and new players for independent validation.

## What you are connecting, in plain words

- **The counts.** The app sends one short line when a game starts and one
  when it is solved, while online: the event, the band, the time in
  15-second steps, whether the app runs installed, and the version. The
  Worker adds the country and writes each line to **Workers Analytics
  Engine** (WAE), Cloudflare's store for exactly this kind of counting.
  Nothing identifies a player and no IP address is ever written; the
  privacy page (`/privacy/`) says the same to players. A link or a
  picture of the board shared from the app (through the share menu,
  copied, or for a picture saved as a file) sends one more line, what was
  shared and which way, never the link or the picture; so does the
  picture of the rating gauge saved or shared from the Import dialog.
  Since December 2026 a rating shown in the Import dialog for a pasted
  puzzle (once the player presses "Reveal rating") sends one line too,
  once per puzzle while the page is open: the level shown, never the
  puzzle or its score. Since November 2026 a
  start or a solve also says what kind of game it was (the daily, a new
  puzzle, practice, or one from a share link) and the app's language.
  Since version 2.2.3 a start also says which rating the player has
  chosen to see and whether the personal rating is on, and a new puzzle's
  start and solve say how it was chosen, each from a closed list.
  The share pages and the three home pages (`/`, `/nb/`, `/es/`) count a
  landing there too when a person arrives from outside the site, with
  one word for where the link was opened from (or, with no referrer or
  only an Android app's name, from the link's own tag: `poster` on the QR
  code of a poster or a flyer).
- **The dataset** is called `sudokui_events`. It needs no creating: the
  deployed code is bound to it (`wrangler.jsonc`, `analytics_engine_datasets`)
  and it appears the moment the first line is written. WAE keeps three
  months of data; the free allowance is 100,000 lines a day, and a player
  costs two or three.
- **The dashboard** is `https://sudokui.app/admin`: a page the Worker
  renders from the dataset through Cloudflare's SQL API. For that it
  needs two **secrets** stored with the Worker, `ADMIN_ACCOUNT_ID` and
  `ADMIN_TOKEN` (an API token that may read the account's analytics).
  Until both exist, `/admin` answers "Page not found" like any unknown
  address. That is what is missing.
- **The lock.** `/admin` shows numbers only, never a player, but it is
  yours. It must sit behind **Cloudflare Access**, which asks for a login
  (a one-time code to your e-mail) before the Worker even sees the
  request. After the login, Access hands every request a signed pass (a
  token), and the Worker checks that pass itself: that Cloudflare signed
  it for your team, for this one application, and that it has not run
  out. For that it needs two more **secrets**, `ACCESS_TEAM_DOMAIN` (your
  team's login address) and `ACCESS_AUD` (the application's tag). A
  request without a good pass, on any address, gets "Page not found",
  so until steps 4 and 5 are done the page is a 404 for everyone,
  secrets or not. The Worker also answers on `sudokui.app` only: its
  spare `workers.dev` address and its preview addresses are switched off
  (step 6), since Access does not stand in front of those.
- **The opt-in.** By default nothing is stored on a player's device for
  this. A player who turns on "Help count plays, including offline ones"
  in Settings lets the app keep lines made offline and send them later;
  the dashboard uses those players as a sample to estimate what everyone
  else plays offline, and labels the result an estimate.

## Before you start

You need Node.js (version 20 or newer), the repository, and to be signed
in to Cloudflare from the terminal (step 1 of
[connect-the-database.md](connect-the-database.md): `npx wrangler login`).
In a terminal, inside the repository folder:

```bash
git pull
```

```bash
npm ci
```

## Step 1: check that the account may use Analytics Engine

Workers Analytics Engine is included with Workers, free plan included, but
its billing status has changed over time, so look once:

1. Open the Cloudflare dashboard, choose the account that owns
   sudokui.app, and go to **Workers & Pages**. In the left column, or by
   typing "Analytics Engine" in the dashboard's search box, open
   **Analytics Engine**. If the page offers an **Enable** button, click
   it. If it shows a dataset list (empty for now), the account is ready.
2. Read the current pricing page once:
   <https://developers.cloudflare.com/analytics/analytics-engine/pricing/>.
   The free allowance should still read 100,000 data points written a
   day and 10,000 read queries a day. If it says something else, write
   the new numbers into the budget table of
   [online-goals.md](online-goals.md) before going on.

## Step 2: deploy the code

Merging the `telemetry` branch to `main` deploys it (every push to `main`
does, see [deployment.md](deployment.md)). From then on the Worker writes
to the dataset. To see that it does, open the app, finish any puzzle, and
after a few minutes look at **Workers & Pages → Analytics Engine**: the
dataset `sudokui_events` is listed, with a count of data points. Nothing
else changes for players.

Once that check is done, keep your own plays out of the numbers: on every
browser you play in, and inside the app wherever you added it to a home
screen or desktop (it may keep its own settings), open **Settings →
Privacy** and turn on **Leave this device out of the counts**. Do
the same on testers' devices. From then on the dashboard's starts and
solves leave those devices out. Landings cannot be switched off: the
server counts one from the request when a share or daily link, or a
home page, is opened
from outside the site in a browser that does not hold the app yet (one
that does answers the link itself, and counts nothing). A link you tap
in a chat on your own phone, which opens in that app's own browser,
can still count as one.

## Step 3: give the dashboard its two secrets

The dashboard reads the dataset through Cloudflare's API, as you, with a
token that may read the account's analytics and do nothing else.

1. **The account id.** In the dashboard, **Workers & Pages → Overview**
   shows **Account ID** in the right column; copy it. (The terminal says
   it too: `npx wrangler whoami`.)
2. **The token.** Click your profile picture (top right) → **My Profile**
   → **API Tokens** → **Create Token** → at the bottom, **Create Custom
   Token** → **Get started**. Fill in:
   - Token name: `sudokui admin`
   - Permissions: **Account** · **Account Analytics** · **Read**
   - Account Resources: **Include** · the account that owns sudokui.app
   - leave the rest as it is, **Continue to summary**, **Create Token**.
   Copy the token now; it is shown once.
3. **Store both with the Worker.** In the terminal, inside the repository
   folder, run the first command, paste the account id when it asks and
   press Enter; then the second, and paste the token:

```bash
npx wrangler secret put ADMIN_ACCOUNT_ID
```

```bash
npx wrangler secret put ADMIN_TOKEN
```

Each answers with a line saying the secret was uploaded. A secret is
stored with the Worker on Cloudflare, never in the repository, and a
deploy keeps it; you do this once. (The dashboard can do the same:
**Workers & Pages → sudokui → Settings → Variables and Secrets → Add**,
type **Secret**.)

## Step 4: put /admin behind Cloudflare Access

Access is part of Cloudflare Zero Trust, free for up to fifty users. It
makes `https://sudokui.app/admin` ask for your e-mail and a one-time
code before anything is shown.

1. Open <https://one.dash.cloudflare.com/> and choose the account. The
   first time, it asks for a team name (any short name; it becomes
   `<name>.cloudflareaccess.com`, the login page's address) and the free
   plan. Confirm.
2. **Access controls → Applications → Add an application → Self-hosted**
   (older dashboards call the menu **Access → Applications**).
   - Application name: `sudokUI admin`
   - Session duration: a day, or what you like
   - Public hostname: domain `sudokui.app`, path `admin`
   - **Next**.
3. **Add a policy**: name `Owner`, action **Allow**; under **Include**,
   selector **Emails**, value: your own e-mail address. **Next**, then
   **Add application** (the remaining settings keep their defaults).
4. The login method is the one-time PIN by default, which needs no
   setting up: Access e-mails you a code.

From now on a request for `/admin` reaches the Worker only after that
login, and carries the signed pass the Worker checks in the next step.

## Step 5: tell the Worker which team and which application to trust

The Worker checks Access's pass against two things only you can give
it: your team's login address and the application's tag. Until both are
stored, `/admin` stays "Page not found", even after the login.

1. **The team domain.** In Zero Trust (<https://one.dash.cloudflare.com/>),
   open **Settings**. **Team name and domain** shows an address that ends
   in `.cloudflareaccess.com`, such as `myteam.cloudflareaccess.com`;
   copy it. (It is also the address of the login page Access shows when
   you open `/admin`.) The bare team name, `myteam`, works too.
2. **The AUD tag.** Still in Zero Trust, open **Access controls →
   Applications** (older dashboards: **Access → Applications**), find
   `sudokUI admin` and click **Configure** (or the three dots → **Edit**).
   Under **Additional settings** (older dashboards: the **Overview** tab),
   **Application Audience (AUD) Tag** is a long string of letters and
   digits; copy it with the copy button beside it.
3. **Store both with the Worker.** In PowerShell, inside the repository
   folder, run the first command, paste the team domain when it asks and
   press Enter; then the second, and paste the tag. The value may not
   show on the screen as you paste it; that is normal.

```bash
npx wrangler secret put ACCESS_TEAM_DOMAIN
```

```bash
npx wrangler secret put ACCESS_AUD
```

Each answers with a line saying the secret was uploaded. To see that all
four are there, run `npx wrangler secret list`: it names `ACCESS_AUD`,
`ACCESS_TEAM_DOMAIN`, `ADMIN_ACCOUNT_ID` and `ADMIN_TOKEN` (never their
values). If you ever delete the Access application and make a new one,
its tag changes: store the new one with the second command again.

## Step 6: check that the Worker has no other address

Cloudflare can give a Worker a spare address of its own,
`sudokui.<your-subdomain>.workers.dev`, and a preview address for each
version. Access stands in front of `sudokui.app/admin` only, not in
front of those. The Worker refuses a request without a valid pass on any
address, but it is simpler still if the spare addresses do not exist.
The repository switches both off (`"workers_dev": false` and
`"preview_urls": false` in `wrangler.jsonc`), and every deploy applies
that. To see it:

1. In the Cloudflare dashboard, open **Workers & Pages → sudokui →
   Settings → Domains & Routes**.
2. `sudokui.app` is listed as a custom domain. The **workers.dev** line
   must say it is disabled (or be missing), and so must **Preview URLs**.
   If either is on, click it, or the three dots beside it, and choose
   **Disable**. The next deploy keeps it off.
3. To be sure, open the old address in a browser: it is
   `https://sudokui.<your-subdomain>.workers.dev`, where the subdomain is
   the one **Workers & Pages → Overview** shows for the account (on the
   right, under **Subdomain**). It must not show the game: Cloudflare
   answers it with an error page of its own.

## Step 7: see the first numbers

Open <https://sudokui.app/admin>. Access asks for your e-mail, sends a
code, and shows the page: fourteen numbers, most over the last seven
days and two for yesterday; a line of completed games per day over
thirty days; what was shared, the games by kind and language, and where
landings came from (on a home page or a share page) over the week; a
table of every day; and the games begun each day by kind and language.
On the first day it is mostly zeros and dashes; the **Offline, estimated**
number reads "—" until some player has turned the opt-in on and finished
a game online, because the estimate is the ratio of that cohort's offline
to online solves applied to everyone else.

At the top, **Copy the whole page as text** copies all of the page, the
closed tables too, as compact Markdown to paste into a conversation; if
the phone will not copy, open **The whole page as text** below it and
select the text by hand. Under **Today so far**, **All time** adds up
every day's games the database keeps from 22 October 2026, the first
whole day counted as now (from the first load after the deploy, and once
a day at 01:17 UTC by the Worker itself), so it keeps counting after
Analytics Engine's three months; it needs nothing set by hand beyond the
steps above.

Once after each change to the dashboard's queries, open
<https://sudokui.app/admin?check>: it runs every query the page uses on
the real data and says, for each, whether the API accepted it and how
many rows came back, with the error if one was refused
([online-goals.md](online-goals.md), "The query check").

The same numbers from the terminal, if you ever want them raw. In
PowerShell, put the token and the account id in two variables first
(they last until the window is closed):

```powershell
$env:ADMIN_TOKEN = "paste the token here"
$env:ADMIN_ACCOUNT_ID = "paste the account id here"
```

```powershell
curl.exe -s -H "Authorization: Bearer $env:ADMIN_TOKEN" "https://api.cloudflare.com/client/v4/accounts/$env:ADMIN_ACCOUNT_ID/analytics_engine/sql" --data "SELECT index1 AS event, SUM(_sample_interval * double2) AS n FROM sudokui_events WHERE timestamp > NOW() - INTERVAL '7' DAY GROUP BY event FORMAT JSON"
```

(`curl.exe`, not `curl`: in Windows PowerShell, `curl` is another
command.)

## If something goes wrong

- **/admin says "Page not found"**: one of four things. A secret is
  missing (steps 3 and 5; `npx wrangler secret list` names the ones that
  exist, and all four must be there). Access is not in front of the path
  yet, or you reached the page without going through it (step 4; the
  Worker refuses a request without Access's pass). The team domain or
  the AUD tag stored is not the one Zero Trust shows: copy both again
  (step 5) and store them again with the same commands. Or the branch is
  not deployed yet (step 2).
- **`npx wrangler secret put` says the latest version of your Worker
  isn't currently deployed**: a branch pushed to GitHub has uploaded a
  newer preview version of the Worker since `main` last deployed, and
  the command will not put a secret on top of it. Run it again just
  after the next deploy of `main`, before any other branch is pushed.
  Do not use `wrangler versions secret put` or deploy a version instead:
  those start from the newest uploaded version, which may be a branch's
  code.
- **/admin says "The analytics API answered 403"** (or 401): the token
  cannot read the analytics. Make a new one with exactly **Account
  Analytics: Read** on this account (step 3) and store it again with
  `npx wrangler secret put ADMIN_TOKEN`.
- **"The analytics API answered 400"** with a message about the table or
  dataset: nothing has been written yet, so the dataset does not exist.
  Finish a puzzle in the app and wait a few minutes.
- **Access shows a login page but never e-mails a code**: check the
  policy's e-mail address in Zero Trust → Access controls → Applications.
- **Every number is zero although people play**: the Worker's version
  may predate the binding. `npx wrangler deploy --dry-run` lists the
  bindings the code ships with; **Analytics Engine Datasets: EVENTS** must
  be among them.
- **Anything else**: nothing you did can have broken play. Players never
  wait for any of this; ask for help with the exact error text.

## Looking at the data later

The dashboard is the intended way. The dataset is also listed under
**Workers & Pages → Analytics Engine** with its daily volume against the
allowance, and the SQL API answers any query over it, such as the
landings per band (in PowerShell, with the two variables of step 7):

```powershell
curl.exe -s -H "Authorization: Bearer $env:ADMIN_TOKEN" "https://api.cloudflare.com/client/v4/accounts/$env:ADMIN_ACCOUNT_ID/analytics_engine/sql" --data "SELECT blob1 AS band, SUM(_sample_interval * double2) AS n FROM sudokui_events WHERE index1 = 'landing' AND timestamp > NOW() - INTERVAL '30' DAY GROUP BY band FORMAT JSON"
```

What each column holds: `index1` the event (`started`, `completed`,
`shared`, `rated` for a rating shown in the Import dialog after "Reveal rating" or on the rating page after "Rate this puzzle", `landing`);
`blob1` the band (for a rating checked, the level shown); `blob2` where it came from (`pwa`,
`tab`, `play`, `page` for a rating checked on the rating page, from 9 December 2026, or for a landing its page, `p`, `daily`, `home`, `advent` for a
door of the advent calendar's address or `calendar` for the calendar's
public page); `blob3` the
version; `blob4` the
country; `blob5` for a share what was shared (`puzzle`, `position`,
`challenge`, `daily`, `image`, `door` for an advent door's line, `gauge`
for the Import dialog's picture of the rating gauge), for a rating
checked the level shown again (the slot the dashboard reads a line's
kind from), for a landing where it came from as one word
(`none`, `search`, `ai`, `reddit`, `enjoysudoku`, `hackernews`,
`facebook`, `discord`, `youtube` (from version 2.2.3; `social` before),
`social`, `chat`, `mail`, `github`, `sudoku`, `directory`, `fediverse`, `press`, `poster`,
`other`; empty for landings counted before the word was kept; with no
referrer, or one that names only an Android app, every word but `none`,
`search` and `other` can come from the link's `utm_source` tag: `ai`
from an AI assistant's tag, the rest from our own (`LINK_TAGS`,
docs/link-tags.md), worker/telemetry.ts `landingWord`), for a
play line the kind of game (`daily`, `new`, `practice`, `shared`,
`advent`; empty from builds before November 2026); `blob6` for a share
the way it went (`sheet`, `copy`, `save`), for a play line the app's
language (`en`, `nb`, `es`; empty from those builds), for a landing
whose word is `youtube` which of our own videos its link's tag named
(`app`, `rating`, `short`, `lesson`; from version 2.2.3), empty on every
other landing and on a rating checked; `blob7` the door of
the advent calendar, `1` to `24`, on a door's play line, on a share of a
door game (always on a door's line; on a link or a picture of a door game
from the app of 25 November 2026 on) and on a landing on a door's address
(from 25 November 2026), empty on every other line; `blob8` for a solve
whether help was used (`helped`, `alone`); `blob9` for a start the
rating the player has chosen to see (`hodoku`, `sudokui`, `hidden`) and
`blob10` whether the personal rating is on (`on`, `off`); `blob11` for a
new puzzle's start and solve how it was chosen (`level`, `beginner`,
`nightmare`, `logo`, `aim`, `challenge`, `surprise`, `own`, `other`; all
three empty from builds before 2.2.3);
`double1` the 15-second time bucket (0 for a start, a share and a rating
checked);
`double2` how many events the row stands for; `double3` installed;
`double4` kept offline; `double5` the sender has the opt-in on;
`double6` the sender had played on an earlier day (the last three are
always 0 on a share and a rating checked, which are never kept). Always multiply a count by
`_sample_interval`: at volume WAE samples.

## What this does not do

It does not identify anyone, and it cannot: there is no identifier to
look up. It does not change what the daily's database holds
([connect-the-database.md](connect-the-database.md)). And it does not
need to be repeated: future deploys keep the binding and the secrets.
