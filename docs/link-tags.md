# Link tags: the link to post on each channel

A link you post can carry a tag, `?utm_source=<word>`, so its visits show
on `/admin` under that channel's word. The tag is read only when the
visitor's browser reports no site, or only the name of the Android app
that opened the link, as most apps do. When the browser reports a site's
address, the address decides, tag or not; from YouTube's address the tag
is read as well, but only to see which of our own videos the link is
under ([below](#our-own-videos-on-youtube)). Any value not in the tables
below is ignored, and nothing of the address is kept but the word the tag
gives and, for one of our own videos, its short name. The privacy page
says the same, with the same list of words.

The list is closed and lives in one place: `LINK_TAGS` in
worker/telemetry.ts. Every word that names a channel is a tag of the same
name. `none`, `other`, `search` and `ai` are not tags: the first two name
no channel, nobody posts a link on a search engine, and `ai` has a rule
of its own (the tag an AI assistant puts on its links, such as
`utm_source=chatgpt.com`). A word added to the list goes on the privacy
page and in the dashboard's note in the same commit.

The list is from 1 December 2026 and counts from the deploy that
carries it (`youtube` and the videos' tags from version 2.2.3, at the end
of the month). Before that, only `poster`, `chat` and `reddit` were tags,
and a link with any other word counted as if it had none.

## The links

Pick the page, then add the channel's word. All three kinds of page count
a visit from outside the site:

- **The home page**: `https://sudokui.app/?utm_source=<word>`. In
  Norwegian `https://sudokui.app/nb/?utm_source=<word>`, in Spanish
  `https://sudokui.app/es/?utm_source=<word>`. A home page counts only a
  visitor whose browser does not hold the app yet.
- **The advent calendar's page**:
  `https://sudokui.app/advent/?utm_source=<word>`, in Norwegian
  `https://sudokui.app/nb/julekalender/?utm_source=<word>`, in Spanish
  `https://sudokui.app/es/calendario-de-adviento/?utm_source=<word>`.
  This page counts everyone, even a player who has the app.
- **A door of the calendar**: `https://sudokui.app/advent/2026/8?utm_source=<word>`
  for door 8 (put the day's door), in Norwegian
  `https://sudokui.app/nb/advent/2026/8?utm_source=<word>`, in Spanish
  `https://sudokui.app/es/advent/2026/8?utm_source=<word>`. Like the home
  page, a door counts only a visitor whose browser does not hold the app.

A puzzle's or a daily's share link takes the tag too, but the tag goes
before any `#`. The browser never sends what follows a `#` to the
server, so a tag there is not read; and a position link, which ends in
`#s=` and the position, cannot be opened at all with a tag stuck on its
end, since the tag becomes part of the position. Put the tag right before
the `#`: `?utm_source=<word>` if the link has no `?`, or
`&utm_source=<word>` if it has one. With no `#`, it goes at the end.

- `https://sudokui.app/p/<puzzle>#s=<position>` becomes
  `https://sudokui.app/p/<puzzle>?utm_source=facebook#s=<position>`.
- `https://sudokui.app/p/<puzzle>?b=hard#s=<position>` becomes
  `https://sudokui.app/p/<puzzle>?b=hard&utm_source=facebook#s=<position>`.
- `https://sudokui.app/p/<puzzle>?b=hard` becomes
  `https://sudokui.app/p/<puzzle>?b=hard&utm_source=facebook`.

| Where you post | Word | Home page | Calendar page | Door 8 | Row on /admin |
|---|---|---|---|---|---|
| Facebook: your wall, a group, a page | `facebook` | `https://sudokui.app/?utm_source=facebook` | `https://sudokui.app/advent/?utm_source=facebook` | `https://sudokui.app/advent/2026/8?utm_source=facebook` | Facebook |
| YouTube: a comment, or a link on the channel's page that belongs to no video (our own videos have tags of their own, below) | `youtube` | `https://sudokui.app/?utm_source=youtube` | `https://sudokui.app/advent/?utm_source=youtube` | `https://sudokui.app/advent/2026/8?utm_source=youtube` | YouTube |
| Instagram, Threads, X, LinkedIn, Bluesky, TikTok, Pinterest | `social` | `https://sudokui.app/?utm_source=social` | `https://sudokui.app/advent/?utm_source=social` | `https://sudokui.app/advent/2026/8?utm_source=social` | Another social site or app |
| A newsletter or an e-mail | `mail` | `https://sudokui.app/?utm_source=mail` | `https://sudokui.app/advent/?utm_source=mail` | `https://sudokui.app/advent/2026/8?utm_source=mail` | A mail app or webmail |
| A chat: Messenger, WhatsApp, Signal, Telegram, Slack, Teams, text messages | `chat` | `https://sudokui.app/?utm_source=chat` | `https://sudokui.app/advent/?utm_source=chat` | `https://sudokui.app/advent/2026/8?utm_source=chat` | A chat app or site |
| A Discord server | `discord` | `https://sudokui.app/?utm_source=discord` | `https://sudokui.app/advent/?utm_source=discord` | `https://sudokui.app/advent/2026/8?utm_source=discord` | Discord |
| Mastodon or Lemmy | `fediverse` | `https://sudokui.app/?utm_source=fediverse` | `https://sudokui.app/advent/?utm_source=fediverse` | `https://sudokui.app/advent/2026/8?utm_source=fediverse` | Lemmy or Mastodon |
| Hacker News | `hackernews` | `https://sudokui.app/?utm_source=hackernews` | `https://sudokui.app/advent/?utm_source=hackernews` | `https://sudokui.app/advent/2026/8?utm_source=hackernews` | Hacker News |
| Reddit: an ad, or a post where the rules allow it | `reddit` | `https://sudokui.app/?utm_source=reddit` | `https://sudokui.app/advent/?utm_source=reddit` | `https://sudokui.app/advent/2026/8?utm_source=reddit` | Reddit |
| An app directory: AlternativeTo, SaaSHub, Product Hunt, vetted.host, myslop.shop | `directory` | `https://sudokui.app/?utm_source=directory` | `https://sudokui.app/advent/?utm_source=directory` | `https://sudokui.app/advent/2026/8?utm_source=directory` | An app directory |
| A news site, or a pitch to the press | `press` | `https://sudokui.app/?utm_source=press` | `https://sudokui.app/advent/?utm_source=press` | `https://sudokui.app/advent/2026/8?utm_source=press` | A news site |
| A sudoku site or forum (Enjoy Sudoku has its own word, below) | `sudoku` | `https://sudokui.app/?utm_source=sudoku` | `https://sudokui.app/advent/?utm_source=sudoku` | `https://sudokui.app/advent/2026/8?utm_source=sudoku` | Another sudoku site |
| The Enjoy Sudoku forum | `enjoysudoku` | `https://sudokui.app/?utm_source=enjoysudoku` | `https://sudokui.app/advent/?utm_source=enjoysudoku` | `https://sudokui.app/advent/2026/8?utm_source=enjoysudoku` | Enjoy Sudoku forum |
| GitHub: the README, a release | `github` | `https://sudokui.app/?utm_source=github` | `https://sudokui.app/advent/?utm_source=github` | `https://sudokui.app/advent/2026/8?utm_source=github` | GitHub |
| A poster or a flyer: the QR code (promo/print/) | `poster` | `https://sudokui.app/?utm_source=poster` | `https://sudokui.app/advent/?utm_source=poster` | `https://sudokui.app/advent/2026/8?utm_source=poster` | Paper |

The rows show in "Where landings came from" (the last 7 days), in
"Landings per day by word" (28 days, a column per word) and, for the
calendar's page and its doors, in the Christmas section's "Where the
calendar's landings came from".

## Our own videos on YouTube

Since version 2.2.3, at the end of December 2026, YouTube has a word of
its own, `youtube`, and a link under one of our own videos can say which
video it is. The tag is still `utm_source`, and nothing more of the link
is read. The videos are a closed list too (`VIDEOS` in
worker/telemetry.ts):

| Video | Tag | Row in "Visits from YouTube" |
|---|---|---|
| The film that presents the app, https://www.youtube.com/watch?v=qcFPhwcDyj0 | `youtube-app` | The film that presents the app |
| The film about the ratings, https://youtu.be/gwS4R4n3wL8 | `youtube-rating` | The film about the ratings |
| The Short about the ratings | `youtube-short` | The Short about the ratings |
| The tutorials to come | `youtube-lesson` | Tutorials |

The link to put in the video's description, in the video's language.
The same links are on `/admin`, under "Visits from YouTube", closed
until you open them; a click or a tap on one selects all of it (on an
iPhone or iPad, press and hold).

| Language | `youtube-app` | `youtube-rating` | `youtube-short` | `youtube-lesson` |
|---|---|---|---|---|
| English | `https://sudokui.app/?utm_source=youtube-app` | `https://sudokui.app/?utm_source=youtube-rating` | `https://sudokui.app/?utm_source=youtube-short` | `https://sudokui.app/?utm_source=youtube-lesson` |
| Norwegian | `https://sudokui.app/nb/?utm_source=youtube-app` | `https://sudokui.app/nb/?utm_source=youtube-rating` | `https://sudokui.app/nb/?utm_source=youtube-short` | `https://sudokui.app/nb/?utm_source=youtube-lesson` |
| Spanish | `https://sudokui.app/es/?utm_source=youtube-app` | `https://sudokui.app/es/?utm_source=youtube-rating` | `https://sudokui.app/es/?utm_source=youtube-short` | `https://sudokui.app/es/?utm_source=youtube-lesson` |
| German | `https://sudokui.app/de/?utm_source=youtube-app` | `https://sudokui.app/de/?utm_source=youtube-rating` | `https://sudokui.app/de/?utm_source=youtube-short` | `https://sudokui.app/de/?utm_source=youtube-lesson` |
| French | `https://sudokui.app/fr/?utm_source=youtube-app` | `https://sudokui.app/fr/?utm_source=youtube-rating` | `https://sudokui.app/fr/?utm_source=youtube-short` | `https://sudokui.app/fr/?utm_source=youtube-lesson` |

- **Each counts as `youtube`** in every table, and the video's short name
  (`app`, `rating`, `short`, `lesson`) is kept beside the word. "Visits
  from YouTube" on `/admin` shows a row for each video, and one for the
  visits that named none: another channel's link, or one of ours without
  a tag.
- **From YouTube's own address the tag still says which video.** The
  browser's address decides the word, as for every other site, and the
  tag is then read only for the video. The same link opened from
  another site, such as Reddit, counts as that site and names no video.
- **A Short's link cannot be tapped.** YouTube makes no link in a Short's
  description or comments, so put `youtube-short` on the channel's page.
  It then counts everyone who taps it there, not only the Short's viewers.
  Viewers who go on to a related film count by that film's tag.
- **Any other `youtube-` value is ignored**, as every unknown value is. A
  new video needs its name in `VIDEOS`, its label in
  worker/adminYoutube.ts, and a line here and on the privacy page, in one
  commit.
- **Before that version** a visit from YouTube counted as `social`, and
  nothing tells those apart now. The dashboard compares two periods only
  when both lie after the day it went live (`YOUTUBE_FROM`).

## What to know

- **Use the word exactly.** Upper case and spaces around it are fine.
  Anything else is ignored, and the visit keeps the word it would have
  had without it: `none` with no referrer, or the app's word when an
  Android app is named (the Gmail app's is `mail`; an app the list does
  not know reads `other`). Ignored, for
  example: `email`, `newsletter`, `instagram`, `x`, `fb`, `facebook.com`,
  `mastodon`, `hn`. One word per kind of place, never per person or
  group: the list has no room for one.
- **A site's address wins.** When the browser reports the site the link
  was clicked on, that site's word is the one counted, and for the places
  above it is mostly the same word as the tag. A site the list does not
  know reads `other`, tag or not. To count a new site under its channel,
  add its host to `FROM_HOSTS` in worker/telemetry.ts, as vetted.host and
  myslop.shop were added to `directory`.
- **An Android app's name loses to the tag.** On Android a link can
  arrive naming only the app that opened it. The tag then decides, so a
  newsletter link tagged `mail` and opened in WhatsApp still reads `mail`.
- **A link keeps its tag when it is passed on.** A Facebook link that
  someone copies into a chat still reads `facebook` when it is opened
  there with nothing reported. That is still your post's doing.
- **Other parameters are ignored.** `utm_medium`, `utm_campaign` and the
  like are not read, so there is no point adding them.
- **The app's own share links carry no tag.** Only the links you post
  yourself do.
