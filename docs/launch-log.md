# Launch log

One line per thing the owner does to bring people to sudokui.app, so its
effect can be read on `/admin` and judged later
([reach-plan-2026-11.md](reach-plan-2026-11.md), "Measuring it"). The
measurement it relies on shipped on 2 November 2026: landings on the home
pages, the landing words, and the kind of game and the language on every
start and solve ([online-goals.md](online-goals.md), "Measured per
channel").

## How to use it

- **Baseline first.** Once the measurement is live, two weeks pass with no
  outreach. Then write the baseline's numbers in "Readings" below.
- **One channel per week.** Add the line on the day you act, not later:
  the date, what you did, the exact link you used, and the landing word
  you expect it to show as. (The advent calendar's launch, 30 November
  to 3 December 2026, sets this aside and is judged as one launch on day
  14: [launch-posts-2026-12.md](launch-posts-2026-12.md), "When to
  post".)
- **Use a link that can be counted.** A `/p/` link or a `/daily/<date>`
  link is counted on its own page; a home page link (`https://sudokui.app/`,
  `/nb/`, `/es/`) is counted as `home`. The Learn pages are counted only in
  Search Console.
- **Judge it 14 days later**, on two things: (a) the landings with its word
  in the first 7 days (`/admin`, "Landings per day by word", which keeps
  28 days); (b) the 7-day
  averages of completions and of daily participants at day 14, against the
  baseline. At about 5 completions a day, a rise of 3 a day or more, held
  for a week, is real; anything smaller counts as no effect. A spike in
  landings that leaves completions and daily participants unchanged two
  weeks later is not reach.

## The word to expect

The word comes from what the visitor's browser says about where the link
was opened from, and most apps say nothing, so a link sent in a chat or an
e-mail app mostly reads as `none`. Each word stands for the sites named
in `worker/telemetry.ts` (FROM_HOSTS); a site not named there reads as
`other`. One exception to "the browser says": since 4 November 2026 a
landing with no referrer whose link carries `utm_source` naming an AI
assistant by its address (ChatGPT tags its links `utm_source=chatgpt.com`)
reads as `ai`; nothing else in the link is read, and nothing of it kept
(`landingWord`, and the privacy page). Since 26 November 2026 our own
links can carry a tag in the same place, for channels that send no
referrer: `utm_source=poster` on the QR code of a poster or a flyer reads
as `poster`, `utm_source=chat` on a link posted in a chat reads as
`chat`, and (from 1 December 2026) `utm_source=reddit` on our own ads on
Reddit reads as `reddit`, the same word Reddit's address gives. The ad's
destination is `https://sudokui.app/?utm_source=reddit`. From the same
day every word below that names a channel is a tag of the same name (all
but `none`, `search`, `ai` and `other`): `utm_source=facebook`,
`utm_source=social`, `utm_source=mail` and the rest;
[link-tags.md](link-tags.md) has the link to post on each. Since version
2.2.3, at the end of December 2026, YouTube has its own word, `youtube`
(it was `social` before), and a link under one of our own videos says
which video (`utm_source=youtube-rating` and the like). The tag also wins over a referrer that names only the Android
app that opened the link (Google Lens, a phone's camera). A site's
address as the referrer still decides. The advent
calendar's launch posts say which link each one uses and the word it
shows as ([launch-posts-2026-12.md](launch-posts-2026-12.md)).

| Where the link is | Landing word |
|---|---|
| Google, Bing, DuckDuckGo and the other big search engines | `search` |
| The Enjoy Sudoku forum | `enjoysudoku` |
| AlternativeTo, SaaSHub, Product Hunt, pwa.directory, PWA Store, store.app, vetted.host, myslop.shop | `directory` |
| menneske.no, sudokuwiki.org, SudokuPad, sudoku.coach and a few more sudoku sites | `sudoku` |
| kode24, Teknisk Ukeblad (tu.no), Aftenposten | `press` |
| Lemmy (lemmy.world, lemmy.ml), Mastodon (mastodon.social, snabelen.no and a few more large servers) | `fediverse` |
| Reddit, as the site or the Android app, or, with none, a link with `?utm_source=reddit` (our ads) | `reddit` |
| Hacker News | `hackernews` |
| YouTube, as the site or its Android app, or, with none, a link with `?utm_source=youtube` or a tag of one of our own videos; `social` before version 2.2.3 | `youtube` |
| X, Bluesky, LinkedIn, Instagram and a few more social sites | `social` |
| GitHub | `github` |
| ChatGPT, Perplexity, Claude, Gemini, Copilot, as the referrer or, with none, as the link's `utm_source` | `ai` |
| A poster's or a flyer's QR code (`?utm_source=poster`, promo/print/) | `poster` |
| Facebook, as the site or its Android app | `facebook` |
| A chat: WhatsApp, Messenger, Telegram, Slack, Teams and the like, as the site or the Android app, or, with none, a link with `?utm_source=chat` | `chat` |
| Webmail (Gmail, Outlook and the like) or the Gmail and Outlook apps on Android | `mail` |
| A link typed or bookmarked, or opened from an app that says nothing (most mail apps, most chat apps on an iPhone) | `none` |
| Any site not named | `other` |

Not a landing at all, from 8 December 2026: sudokUI's own app from
Google Play opening the site, or a sudokui.app link tapped in another
app that the phone opens in it. Every address it opens carries
`from=play`, and its own name, `android-app://app.sudokui`, may come as
the referrer; either leaves the opening out, so Play installs never show
as `none` or `other`, and such a link's word (`chat`, `mail`) is lost. Games played in it say `play` and are counted on `/admin` as
"In Play app"; installs are Play Console's
([online-goals.md](online-goals.md), "The app from Google Play").

## Actions

| Date | Action | Link used | Landing word expected |
|---|---|---|---|
| | | | |

## Notes

Things learnt about how people arrive and why they stay, dated, so the
numbers above can be read against them.

- **4 November 2026: the first fan from outside, through ChatGPT.** Matt,
  a player from the feedback e-mails and the first fan who does not know
  the owner, found sudokUI by asking ChatGPT for apps to get better at
  sudoku. What he values, in his words: "I can just play and research
  techniques and get hints at my own pace. There isn't some structured
  thing." Sending daily times automatically gave him a regular
  competitor on the daily's times, and he has shared the app with his
  friends. AI assistants are now a channel of their own
  ([reach-plan-2026-11.md](reach-plan-2026-11.md), "AI assistants"): a
  link an assistant tags counts as `ai` even with no referrer, and
  `/llms.txt` and the home pages' structured data say what the app is.
  The same week the r/sudoku moderators were discussing whether to allow
  promotion again. Until they decide, and after, the owner stays within
  the ban: no posts or comments there, no second account, and nothing
  through Matt or any other player (the plan's "Reddit" and "Do not").

- **8 December 2026: asking for testers of the app from Google Play.**
  The owner's invitation ([promo/play/testers.md](../promo/play/testers.md))
  goes by message to people he knows, and from the deploy that brings it
  the footer of sudokui.app, in a browser tab on Android, links the
  testers' group on Google Groups (until 1 March 2027). Both send people to Google Groups,
  not to sudokui.app, and nothing counts the footer's link, so neither is
  a channel to judge here. A friend who tries the site after the message
  lands as `none` or `chat`.


- **9 December 2026: the first video by a stranger, and a use without
  playing.** A German-speaking creator posted a YouTube video
  (https://youtu.be/3DzpLcaqE9o) in which sudokUI is not where the solving
  happens. The creator solves in another app, copies the puzzle with that
  app's "Copy to Clipboard", pastes it into sudokUI's Import, presses
  "Load puzzle" only to read the level and HoDoKu score at the top ("Easy
  238"), and explains the levels from the footer's "HoDoKu rating" page.
  The creator finds the other app's difficulty folders inconsistent and
  plans to give this rating in future solutions and video thumbnails.
  From the deploy of 9 December 2026 the Import dialog shows the level and
  score before loading, with no technique named, and the gauge can be
  saved as a transparent picture for thumbnails. `/admin` counts the
  first as rating checks (not starts) and the second as shares of kind
  `gauge`. One person so far, so not a channel to judge here; the rating
  checks show whether others use sudokUI this way. The same day the
  footer's rating page, `/sudoku-difficulty-rating/` (and `/nb/`, `/es/`),
  stopped sending a pasted puzzle to the app: Rate this puzzle now rates
  it on the page, with the gauge, its picture and a "Reveal the crux",
  and Play this puzzle in sudokUI opens it in the app. Its rating checks
  are `rated` lines whose source says `page`; `/admin`'s "Rating checks"
  shows them in columns of their own beside Import's, so the two ways of
  reading a rating without playing can be told apart.

## Readings

Read as 7-day averages per day: the baseline when it ends, then on each
action's day 14. Since 25 November 2026 the top of `/admin` ("Toward 100
a day", under "Today so far" since 1 December) shows the whole reading as one line, daily participants
included (the daily times that reached D1), and its button copies it as
a row of this table: paste it below and write what it is read for. The
landings per word for each of the last 28 days, the first 7 days after
an action among them, are in `/admin`'s "Landings per day by word"
(under "All the tables" at the end, closed until a click). To
count daily participants by the daily's number instead of the day a time
arrived, ask D1:

```sh
npx wrangler d1 execute sudokui-db --remote --command "SELECT puzzle_no, COUNT(*) AS sent FROM daily_result GROUP BY puzzle_no ORDER BY puzzle_no DESC LIMIT 14"
```

| Date | Read for | Completed per day | Begun per day, by kind (daily, new, practice, shared) | Begun per day in Norwegian and Spanish | Daily participants per day | Landings per day, by word (home landings apart, then the calendar's page) | Shares per day, by kind |
|---|---|---|---|---|---|---|---|
| | | | | | | | |
