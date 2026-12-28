# sudokUI on Google Play: what to answer in Play Console

The answers for the forms under **Policy and programs > App content** and **Grow users > Store presence > Store settings**, for the app `app.sudokui` on the personal developer account shown as **Gnist Tools**. Drawn on 8 December 2026 from [docs/play-store-plan.md](../../docs/play-store-plan.md) and re-derived from the code and the privacy page as they are with the Play marker in (the app from Google Play says `play`, and its opening is no landing): `src/content/privacy.ts`, `src/content/googlePlay.ts`, `src/state/telemetry.ts`, `src/state/dailyStats.ts`, `src/ui/report.ts`, `worker/telemetry.ts`, `worker/daily.ts`, `worker/gameDays.ts` and `worker/feedback.ts`.

Play Console words its questions differently from month to month; the answers below follow the meaning. **Uncertain** marks an answer that rests on a reading of Play's rules this session could not check on Google's own pages, or on something only the first test build can show. Read those once yourself before you submit.

## When you create the app

| Field | Answer |
|---|---|
| App name | `sudokUI: Sudoku with Hints` (the listing's title, [listing.md](listing.md)) |
| Default language | English (United States), en-US |
| App or game | Game |
| Free or paid | Free (this cannot be changed to paid later; there is nothing to sell) |
| Declarations | Tick the Developer Program Policies and the US export laws |

## Store settings

| Field | Answer |
|---|---|
| Category | Game > Puzzle |
| Tags | Up to five from the list Play offers. Look for, in this order: Sudoku, Logic, Brain games, Offline, Single player. **Uncertain:** the list is Play's own and changes; pick only tags that describe the app as it is |
| E-mail (shown on the listing) | `feedback@sudokui.app` |
| Phone | Leave empty |
| Website | `https://sudokui.app` |
| External marketing | Leave as it is (on) |

Play shows the developer name, **Gnist Tools**, on the listing. For a personal account it may also show the account's legal name and country (the plan's "Public details"); that is Play's, not a field here.

## Privacy policy

`https://sudokui.app/privacy/`

- It is a public web page, not a PDF, served to everyone; it names the app (sudokUI), the person responsible (Anders Imenes, in Norway) and the contact (`feedback@sudokui.app`), says what is sent and kept and for how long, and how to have it deleted. The app links it from its footer and from Settings, so it is inside the app from Play too.
- Checked in the build: `npm run build` writes `dist/privacy/index.html` (with `dist/nb/privacy/` and `dist/es/privacy/`), the static page the Worker's asset hosting serves at that address (`PRIVACY_URL` and `STATIC_ROUTES`, `src/content/staticRoutes.ts`). `scripts/play-store-shots.ts` fetches all three from the built site on every run and stops if one does not answer with the app's name and contact.
- **Uncertain, a choice for the owner:** Play asks that the policy names "the entity named in the listing or the app". It names the app, which is enough by that rule; if you want Gnist Tools named as well, that is a line in `src/content/privacy.ts`, in all three languages.

## App access

**All functionality is available without any special access.** No login, no account, no code, no region or payment.

With that choice Play asks for no instructions. If a reviewer asks, or the production application gives room for a note, this is the text (it answers the "webview" worry the plan names under Risks):

```text
sudokUI is a sudoku game that runs on the phone. Puzzles are generated, rated and solved on the device by the app's own engine, so it plays offline after its first start. There is no login and no account, and every feature is open: play a game, tap Hint and then "Show me" to see the solving technique drawn on the board, or open Learn to practise a technique. The app is a Trusted Web Activity for sudokui.app, a site we own (Digital Asset Links), and it asks for no Android permissions.
```

## Ads

**No, my app does not contain ads.** Nothing in the app or the site shows advertising; there is no advertising SDK, no advertising ID and no third-party script (privacy page, "What is never collected").

## Content rating (the IARC questionnaire)

- **E-mail address for the rating:** the address the questionnaire offers (your account's), or `feedback@sudokui.app`. It is not shown on the listing.
- **Category:** Game. (sudokUI teaches, but it is a puzzle game listed under Game > Puzzle; **uncertain** only if Play's list now offers a better fit for a game.)
- **Violence, blood, fear, horror:** No.
- **Sexuality, nudity:** No.
- **Gambling, simulated gambling, loot boxes:** No.
- **Language, crude humour:** No.
- **Drugs, alcohol, tobacco:** No.
- **Do users interact with each other or exchange content in the app** (chat, messages, voice, sharing pictures with other users)? **No.** There are no messages, profiles or friends. "Share" hands a link or a picture to the phone's own share menu, which sends it in another app; the daily's comparison shows only the day's count and median of times, with no names.
- **Does the app share the user's location with other users?** No.
- **Can users buy digital goods?** No. Nothing is for sale.
- **Is the app a web browser or search engine, or does it give unrestricted access to the internet?** **No.** It shows sudokui.app only; a link to another site opens in the phone's browser. **Uncertain:** the app is technically the phone's browser opened on sudokui.app (a Trusted Web Activity); the question is about what the player can reach, and that is the game.
- **Does the app contain user-generated content that other users see?** No. A report goes to the developer only.

What to expect, not a promise (IARC decides): the lowest rating in every system, such as ESRB Everyone, PEGI 3, USK 0, ClassInd L.

## Target audience and content

- **Age groups:** 13–15, 16–17 and 18 and over. Not the groups under 13.
- **Why 13 and over** (the plan's decision 5): including any age under 13 brings in Play's Families policy. The app has no ads and no IDs, but its report form takes an e-mail address if one is typed, which that policy treats strictly for children. A teacher may still use it in a class; that does not make it an app designed for children.
- **Could the listing unintentionally appeal to children?** No. The listing shows sudoku boards, chains of logic and a guide to techniques; no cartoon characters, no childish art or words.
- **Ads, Families:** not applicable.

## Data safety

Play's definitions decide each box (developer.android.com, "Data safety section guidance"; the plan's section "The Data safety form"): data is **collected** when it leaves the phone for the developer's server; location derived from an IP address counts as location, and an area of 3 km² or more is **approximate**; data handled for the developer by a **service provider** (Cloudflare, which serves the site, keeps the counts and carries the mail, and the mail provider of the inbox) is not **shared**. What stays on the phone (games, marks, statistics, the streak, settings, the scanned picture) is not collected.

### The first questions

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes**: everything goes to `https://sudokui.app`, over HTTPS only |
| Account creation | **My app does not allow users to create an account** |
| Do you provide a way for users to request that their data is deleted? | **Yes**: by writing to `feedback@sudokui.app`, as the privacy page says. What a person sent in a report or a letter is deleted on request (and at the latest after 12 months). The counts carry nothing that ties them to a person, and expire after three months, all but each day's totals of games begun and solved, everyone's together; a daily time is tied only to a random token for that day. **Uncertain:** if Play asks for a deletion URL, give `https://sudokui.app/privacy/` |
| Independent security review | No (optional; not done) |

### The data types

Everything below is **collected, not shared, not processed ephemerally** (it is kept), unless the row says otherwise.

| Play's data type | What sudokUI sends, as `src/content/privacy.ts` says today | Required or optional | Purposes |
|---|---|---|---|
| **Location: Approximate location** | The country the connection came from, as Cloudflare reports it, which the server adds to each count line and each landing. Never the IP address itself | **Required** (see below) | Analytics |
| **App activity: App interactions** | The two lines per game, at the first move (or, when "Leave this device out of the counts" is turned off in the middle of a game, then) and at the solve: what kind of game, its level, the app's language, the time in a 15-second step, whether help was used (yes or no), at the first move which rating the player has chosen to see (HoDoKu, sudokUI or hidden) and whether the personal rating is on, for a new puzzle how it was chosen (from a fixed list), whether the app runs installed, as the app from Google Play, or in a browser tab, the app's version, and for a door of the advent calendar which door; with Settings' "Help count plays, including offline ones", also "sent late", "counting on" and "played before". The line per share: what kind (a picture of the rating gauge, from Import, among them), how (share menu, copy, saved), the level, the door, installed, the app from Google Play or a tab, the version. The line per rating checked in Import, once per puzzle while the page is open: the level shown, installed, the app from Google Play or a tab, the version; never the puzzle or its score. A landing: which page was opened from outside the site, the level, the door, one word for where it came from and, for a link that goes with one of sudokUI's own videos on YouTube, which video | **Required** (see below) | Analytics |
| **Device or other IDs** | The random token the app makes for one day's daily, or one door of the advent calendar, kept on the phone for that day and sent with the time, so that a time sent again (a retry) counts once; the server keeps it with the time. Nothing links one day's token to another day's. Only when the player taps "Send my time and compare" or has switched on sending daily times automatically | Optional | App functionality (to count a time once) |
| **App activity: Other actions** | The daily's (and an advent door's) time, the finished grid, that it was solved without help, and a random token for that day, only when the player taps "Send my time and compare" or has switched on sending daily times automatically | Optional | App functionality (where your time stands among the day's), Analytics (/admin counts the times sent each day) |
| **Personal info: Email address** | Only if the player types one into a report, for an answer; or writes to `feedback@sudokui.app` | Optional | App functionality (answering the report). **Uncertain:** some developers also tick Developer communications; the address is used only to answer what the person sent |
| **App activity: Other user-generated content** | A report's text, and the board as a position link while "Include the board" is ticked | Optional | App functionality |
| **App info and performance: Diagnostics** | With a report: the kind of report, the app's version and language, how long the form was open (to tell people from robots), a hint report's technique, notation and settings and whether the app found it agrees with the solution, and the browser's user agent only if "Include my browser's details" is ticked | Optional | App functionality; Fraud prevention, security and compliance (the robot check) |

**Why approximate location and app interactions are "required" for now.** The lines per game, per share and per rating checked stop when the player turns on "Leave this device out of the counts" in Settings, which would make them optional. But a landing is counted by the server from the page request itself, before any setting can be read (the privacy page says so), so the country and the landing's words can be collected with no way to refuse. The app's own opens count no landing (the plan's "Should a TWA launch count as its own landing kind?"), nor a sudokui.app link tapped in another app that the phone opens in the app: the app puts its marker, `from=play`, on every sudokui.app address it opens, and the server knows such an opening by the marker or by the app's own referrer, `android-app://app.sudokui` (`openedByPlayApp` in `worker/telemetry.ts`), and counts no landing for it, as the privacy page says. **Uncertain:** once that is deployed and the first test build shows that opening the app, and a sudokui.app link opened in it, counts no landing, both may be changed to optional, the switch being the choice; until then "required" is the answer that is never wrong.

**Not collected,** and why:

- **No device ID, advertising ID, cookie or account.** The one thing declared under Device or other IDs above is the daily's token: random, made for one day's puzzle on one phone, and nothing links one day's token to another's. **Why declare it:** Play defines that type as identifiers that relate to an individual device, browser or app, and a token kept on one phone and sent from it, more than once for a retry, fits a strict reading. Declaring a type Play would not have asked for carries no policy risk; leaving out one it would have is a breach. So the cautious answer is collected, not shared, optional, for App functionality. (Before 8 December's review this file said "not collected", a judgment that the token identifies a submission and not a device; the review recommended the cautious answer, and this is it.)
- **The IP address:** read in memory to refuse floods and never written (privacy page). Play has no IP data type; the country derived from it is declared above.
- **The user agent:** read to leave robots out of the counts and never written, except in a report where the player ticks it (Diagnostics, above).
- **Photos and videos:** Scan reads a picture or a camera frame on the phone and never sends it.
- **Name, contacts, files, messages, audio, calendar, health, purchases, web browsing, crash logs, precise location:** none. The app sends no crash reports.
- **Games, marks, statistics, technique record, the player's own rating and title, the list of finished puzzles with day and help, results brought in from a copy, streak, which dailies and advent doors were solved and which had help, settings, the tab's name for itself:** kept on the phone only, and in the copy the player saves (below).
- **Each day's totals in the database** (`worker/gameDays.ts`): how many games were begun and solved that day, everyone's together. Totals of everyone are not any user's data.

### The Play marker

The app from Google Play starts at `/?from=play` (`PLAY_START` in `src/content/googlePlay.ts`, the `startUrl` of `android/twa-manifest.json`), puts the same marker on a sudokui.app link it opens from another app (`android/app/src/main/java/app/sudokui/LauncherActivity.java`), and its lines say `play` where a browser's say installed or tab (the owner's decision of 8 December 2026). That is one more value in a field already declared under App interactions: nothing new to declare. The marker is the same on every phone, so it is no ID. The page keeps it in memory only and puts it back in the address for a reload it makes itself; nothing is stored for it on the phone beyond the word `play` on a line that "Help count plays, including offline ones" keeps while offline, which is that same declared line waiting to be sent. The server reads it only to leave the app's openings out of the landings and writes it down nowhere (the privacy page's section "The app from Google Play"). The same goes for the app's name, `android-app://app.sudokui`, when the browser sends it as the referrer: read for that only, and never written down.

### The copy the player saves

In You, under *Back up and restore*, the player can save their history as a file, or hand it on through the phone's own share menu, and bring such a file in on another device (`src/progress/copy.ts`, `src/state/history.ts`). The player saves the copy and decides where it goes. sudokUI never receives it: the file is made on the phone, no request is made for it, and nothing is counted. It holds solves, times, techniques, S puzzles, the dates of dailies and doors, and every finished puzzle with its day and the help on it. It has no name, no settings and no game in progress. A file brought in is read on the phone and not sent either, and the results in it send nothing. **Nothing new to declare,** as far as we can tell: nothing leaves the phone to us or to anyone we chose. **Uncertain:** check Google's own text on actions the user starts, in the Data safety section's help, before the release. If a file handed to the share menu should count as sharing, this answer has to change.

### The rating checks and the rating gauge's picture

From December 2026 the Import dialog shows a pasted puzzle's level and HoDoKu rating before it is loaded, once the player presses "Reveal rating", and a figure shown sends one `rated` line, once per puzzle while the page is open: the level shown, installed, the app from Google Play or a tab, and the version (`rated` in `src/state/telemetry.ts`, `countRatingCheck` in `src/ui/importRating.ts`, checked in `worker/telemetry.ts`). Once a figure shows, the dialog can also hand on the rating gauge as a picture (saved as a file, or on a phone through its share menu, as the board's picture goes), which counts as a share of a new kind, `gauge` (`src/ui/gaugeImage.ts`). **Nothing new to declare, nothing to change in the form.** Both are App interactions, already declared, for Analytics, collected, not shared and "required" for the reason above; the server adds the country, already declared under Approximate location. The line carries no puzzle and no score, and nothing is kept on the phone for it; the picture is made on the phone and never sent, like the board's, so no Photos and videos either. The privacy page says both (its sections "Share links and pictures" and "Checking a puzzle's rating in Import"), and the App interactions row above names them.

The same day the website's rating page (`/sudoku-difficulty-rating/`, in three languages) began to rate a pasted puzzle on the page itself (`src/ratePage/ratePage.ts`), with the app's engine, instead of opening it in the app. A rating it shows sends the same `rated` line, with `page` where the app's say installed, the app from Google Play or a tab, and a save of its gauge picture the same `gauge` share line. **Nothing new to declare.** It is a web page, not the app from Google Play, and its lines are the same declared App interactions, collected for Analytics and not shared; the page reads the app's "Leave this device out of the counts" on the same browser and sends nothing when it is on. The privacy page has a section of its own for it ("Checking a puzzle's rating on the rating page"). The store listing's text did change: its sentence on what the app sends while online now names the rating check too (`listing.md`, in all three languages, 9 December 2026), so that it still says everything that leaves the phone; paste it into Play with the next listing update.

### The rating shown and how a puzzle was chosen

From version 2.2.3 the line at the first move also says which rating the player has chosen to see (HoDoKu, sudokUI or hidden) and whether the personal rating is on, and a new puzzle's two lines say how it was chosen, one word of a fixed list (`RATINGS_SHOWN` and `CHOSEN_HOW` in `worker/telemetry.ts`). **Nothing new to declare, nothing to change in the form.** Both are choices made in the app, so they are App interactions, already declared: collected, not shared, for Analytics, and "required" for the reason above. The rating itself, the title and every other number stay on the phone. "Leave this device out of the counts" stops these lines as it stops the rest.

### The call for testers

Until 1 March 2027 the privacy page ends "The app from Google Play" with two paragraphs on this: in a browser tab on an Android phone or tablet, Settings and the end of the win screen (after the fifth finished puzzle and every 25th) invite the player to the testers' group on Google Groups (`src/ui/testersNote.tsx`). **Nothing new to declare.** The invitation is never shown in the app from Google Play (its marker, or its window as an installed app); whether to show it is worked out on the phone from the browser's user agent, whether sudokUI runs as an app, the date and how many puzzles are finished, a count the device keeps anyway, and nothing is sent or kept for it. The link is a plain one with no referrer, and a tap on it sends nothing to sudokui.app. Joining the group happens on Google's site, under Google's own policy, and is the test's, not the app's.

**The rule from now on** (the plan's): whenever `src/content/privacy.ts` changes, re-check this form in the same week. A wrong Data safety answer is a breach of Play's policy, not just a stale page.

## The other declarations

| Declaration | Answer |
|---|---|
| News app | No, it is not a news app |
| COVID-19 contact tracing or status | No |
| Government app | No, it is not developed by or for a government |
| Financial features | None: "My app doesn't provide any financial features" |
| Health | None: "My app does not have any health features" |
| Advertising ID | **No**, the app does not use the advertising ID. Check the built bundle's merged manifest has no `com.google.android.gms.permission.AD_ID` (android/README.md) |
| Permissions declarations (photos and videos, location, SMS, call log, accessibility, foreground service, full-screen intent, exact alarms, VPN) | Not asked: the shell asks for no Android permission. Scan's camera is the browser's own permission prompt inside the page, and the picture never leaves the phone |
| Account deletion | Not applicable: the app has no accounts |
