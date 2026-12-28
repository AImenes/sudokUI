# The docs: what each one decides

Start here. Every decision a session reaches is written into one of these
and committed, so a new branch or a new session starts from the repository,
not from a chat. Where two disagree, the newer one wins, and should be fixed.

## Finding your way around 2.2

- [Player guide](../README.md#your-rating-at-your-pace) · [You and local backups](you.md)
- [Try the rating in TypeScript or Python](../src/sudokuiRating/README.md) · [Read the definition](sudokui-rating-definition.md)
- [Puzzle ratings, personal credit and titles](sudokui-rating-app.md) · [Evidence and limits](sudokui-rating-evidence.md)
- [Test a build on dev](dev.md) · [Protect local progress during rollback](rollback/README.md)

## Standing rules

- **Search is part of every change** (the owner, 2 November 2026). Anything
  a visitor should be able to find is a static page as well as whatever the
  app shows: words a dialog shows come from one copy that also builds a page
  (src/content/learnPages.ts), in all five languages, with a title of 60
  characters or fewer and a description of 160 or fewer that leads with the
  teaching, language alternates, a sitemap entry and a link from every
  footer. A change to any page's content goes with `npm run lastmod`, so
  the sitemap dates it (search.md, "The sitemap's dates"). Never a page per
  generated puzzle (online-goals.md, "Do not build").
- **Light first.** No dialog on a first visit; nothing over the board that
  the player did not ask for. No accounts, no database for reach.

## Why, and the road

- [goals.md](goals.md): the mission (the fastest solver in the room, by
  skill), the six principles (offline, free, private, no account) and the
  road in order.
- [online-goals.md](online-goals.md): what a server may do and the lines it
  will not cross; share links, the daily, ID-less counting; the reach
  section points to the reach plan.
- [reach-plan-2026-11.md](reach-plan-2026-11.md): the ranked reach plan of
  November 2026 (what to build, what the owner does, AI assistants as a
  channel, Reddit's rules, what not to do, how to measure); its evidence in
  [reach-research-2026-11.md](reach-research-2026-11.md).
- [launch-log.md](launch-log.md): one dated line per reach action the
  owner takes, the link used and the landing word expected, dated notes on
  how players arrive and why they stay, and the numbers read before and
  after.
- [launch-posts-2026-12.md](launch-posts-2026-12.md): the advent
  calendar's launch posts, ready to paste in Norwegian and English
  (Facebook, a family chat, a church newsletter, a workplace channel, a
  note for a noticeboard), each with the link that counts it and the word
  it shows as on /admin; when to post, which picture goes with which
  post, and what to read after a week. The posters and flyers are in
  [promo/print/](../promo/print/README.md).
- [link-tags.md](link-tags.md): the link to post on each channel
  (Facebook, YouTube, the social sites, a newsletter, a chat, Discord,
  Mastodon, Hacker News, a directory, the press and the rest), with its
  tag, `?utm_source=<word>`, and the row it shows on /admin; for the home
  page, the calendar's page and a door; and the links for our own videos
  on YouTube, which say which video.
- [play-store-plan.md](play-store-plan.md): sudokUI on Google Play as a
  Trusted Web Activity (November 2026): Google's rules, the asset links
  file, the Data safety answers, the listing in three languages, the
  landing question, the risks, the owner's steps and the code's, and the
  time it takes.

## The hints and their drawings

- [hint-drawing.md](hint-drawing.md): the spec, G1 to G25, the colours, and
  the Status of every phase and review round. The reference for any drawing.
- [hint-drawing-handoff.md](hint-drawing-handoff.md): where the hint work
  stands and what is next. Read before resuming it.
- [hint-drawing-colouring.md](hint-drawing-colouring.md) (phase 3) and
  [hint-drawing-sets.md](hint-drawing-sets.md) (phase 4): each phase's
  settled design, with its As built.
- [hint-drawing-p4-round2.md](hint-drawing-p4-round2.md),
  [hint-drawing-p4-round3.md](hint-drawing-p4-round3.md),
  [hint-readability-round1.md](hint-readability-round1.md),
  [phase6-batch1-review.md](phase6-batch1-review.md),
  [phase6-batch2-review.md](phase6-batch2-review.md),
  [phase6-batch3-review.md](phase6-batch3-review.md): review rounds,
  what each found and fixed, and the lows left for later.
- [hint-readability-2026-11.md](hint-readability-2026-11.md): every
  technique's hint scored against HoDoKu, the issues, the quick wins and
  the phases after them.
- [highlighting.md](highlighting.md): how a technique is shown, before the
  hint drawings.
- [chain-trainer.md](chain-trainer.md): building a chain on the board, link
  by link.

## The engine and the content

- [architecture.md](architecture.md): how the app is put together; the
  rule that one page of the app plays at a time (every other open tab or
  window is a view behind a cover with Play here, writing nothing); and
  the rule that a game under way is never lost (New and practice, links,
  Import, the daily, Back and Forward, custom entry, the set-aside slot
  and the error screen), with what happens when the one slot must let a
  game go: the player is asked, or the toast says which.
- [candidates-2026-11.md](candidates-2026-11.md): auto candidates and the
  two mark layers: the owner's report and the hunt of November 2026, what
  was fixed (undo, strikes, erase, Check, the chain trainer), Gather and the
  one rule for where a list of candidates goes, and what was left; and the
  armed digit that would not let go on a phone (4 November).
- [pencil-marks.md](pencil-marks.md): how a cell's marks are laid out,
  on the board and in its picture, and "Corner marks", a choice of three
  (the owner's decision of 19 December 2026): 3×3, the default; Corners
  first; and Two rows, once the switch "Corner marks keep their place"
  (10 December, two rows since 14 December), each digit at its own spot,
  the spots and sizes as measured in the browser, and the edge layout's
  known overlap.
- [controls.md](controls.md): the edit row of five equal buttons (Undo,
  Redo, Erase, Swap, Hide marks) as measured from a zoomed 320 px phone
  to a desk, Swap's icon and name, Hide marks (what it hides, what shows
  the marks again, what the picture and a hint do, where it is kept),
  the one help: the buttons' list in the ⓘ, the "?" gone, Multi as a
  switch with the count of selected cells and the ✕ that clears them,
  and deselecting by a tap on any empty space, with what a finger can
  reach on a phone (the owner's decisions of 14 December 2026).
- [help.md](help.md): the help the ⓘ opens: a legend of the screen's
  controls, each drawn as it looks with its name and one line, in the
  screen's own order under captions that say where they sit, the
  eight sections as rows that open on a tap, and a chip to each under
  the title; what a tap opens, what find-in-page still reaches, and how
  it fits a phone (the owner's decision of December 2026).
- [Settings](settings.md) covers the eight sections, presets, accessibility,
  privacy choices and erasing local play history.
- [you.md](you.md): You, the one home of the player's own progress (25
  December 2026): what it is for, the ways in, the pages, the shortcut in
  the top bar, what "Show my progress" hides and what is kept all the
  same, and the decisions with their reasons. The file that takes the
  history to another device, with its exact format, the rules for joining
  two and the known limits, is in
  [sudokui-rating-app.md](sudokui-rating-app.md), section 5.
- [import.md](import.md): the Import dialog, drawn by the New game menu's
  hand: the doors it shares with the menu, Paste and the clipboard, the
  chips for what its box reads, the board it draws before Load, where the
  rating and a refusal stand, and where each line it dropped is still
  told.
- [share.md](share.md): the Share dialog, drawn by the same hand in two
  steps: What (the puzzle or the position) and How (a link, text or a
  picture), what stands under each tile, Share beside Copy where the
  device has a share sheet, what is counted, and where each line it
  dropped is still told.
- [New game](new-game.md) covers the daily and seasonal doors, generated
  levels, the numbered S collection, aiming for a rating, importing a
  puzzle, and what becomes of the game you were in.
- [app-hunt-2026-11.md](app-hunt-2026-11.md): the app-wide hunt of 11 and 12
  November 2026: games kept when a link, Import, the Daily button or custom
  entry opens another; the win screen and the clock; the keyboard and screen
  reader; offline and after a deploy; the Learn pages; the owner's
  auto-pause; why two windows merging their games was replaced by one page
  playing at a time; the owner's rule for what may be left; and the edge
  cases left.
- [generator.md](generator.md): making and rating puzzles.
- [rating-chains.md](rating-chains.md): one technique, one price (the
  owner's decision of 25 November 2026): the AIC filed with the Nice Loops
  and the AIC with Groups with the Grouped Nice Loop, at their price, why
  the AIC with ALSs stays, and what it did to the ratings, measured.
- [hodoku-comparison-2026-12.md](hodoku-comparison-2026-12.md): sudokUI
  against 18 solve paths exported from HoDoKu itself (17 December 2026):
  the levels agree on all 18, the score on 4; why (sudokUI's extra
  techniques, and which single, subset and chain each engine picks); the
  two technique sets compared (HoDoKu's default Finned Franken X-Wing and
  Swordfish are missing here); what a true "HoDoKu mode" would take; and
  scripts/compare-hodoku.ts to run it again.
- [se-rating.md](se-rating.md): the SE rating, Sudoku Explainer's, ported
  in December 2026 and shown for comparison with either puzzle rating.
  What it is, what the port was checked against, how fast
  it is, how the LGPL lets us have it under the GPL, and how to run the
  comparison again. The port is in
  [src/explainer](../src/explainer/README.md).
- [sudokui-rating.md](sudokui-rating.md): our own rating, version 1.0
  (December 2026). One number for how much work a puzzle is for a person.
  A preview that a player can choose in Settings. HoDoKu stays the default.
  The engine is in [src/sudokuiRating](../src/sudokuiRating/README.md), for
  others to use too. Its parts:
  [the exact recipe](sudokui-rating-definition.md),
  [the evidence](sudokui-rating-evidence.md),
  [the app side](sudokui-rating-app.md) (what is built,
  the player's own rating, the file with the player's history, and what is
  not built yet), [how it will be tested](sudokui-rating-next.md),
  [how the title rule was chosen](title-rule-options.md), and
  [the review with Astra](sudokui-rating-review.md), with the owner’s
  decisions.
- [advent-calendar.md](advent-calendar.md): the advent calendar of
  December 2026 (the owner's decisions of 12 and 15 November): 24 doors,
  door n opening on n December, a gentle climb from about 100 to about
  1000 on HoDoKu's scale so most players can open every door (doors 1 to
  18 Easy, singles only; doors 19 to 24 Medium), locked until its day
  wherever it is asked for, a door's time on the daily's tables under a
  number of its own, the counts with the door, what is kept, the picture
  a shared door shows (24 in Nordic knitting, one behind each door, the
  same every year: the decision of 15 November), the public
  calendar pages (/advent/, /nb/julekalender/,
  /es/calendario-de-adviento/), the dashboard's Christmas section, and
  how to make next year's doors or redraw a door's picture.
- [technique-stats.md](technique-stats.md): what the player has done,
  technique by technique, from their own play, and where it shows: the
  win screen, Why not?, Learn's practice list (the owner's decision
  of 1 December 2026: one list of every technique that can be practised,
  no course) and You, where the record moved on 25 December 2026 from the
  bottom of that list.
- [learn.md](learn.md): Learn as it is drawn, Practice and Theory, by
  the New game menu's hand: the top's two rows, a level's box of rows, the
  techniques' cards, the reading pages' rhythm, and what was cut or moved.
- [frequency.md](frequency.md): how often each technique is needed (the
  "1 in N puzzles" figures and the practice list's "rare"): what is
  counted, the two scripts, and the fresh measure of 1 December 2026
  after the AIC re-pricing, with its precision near the 1-in-100 line
  and the techniques that crossed it.
- [concepts_description.md](concepts_description.md) and
  [glossary_input.md](glossary_input.md): the techniques' families and names,
  and the glossary in three languages.
- [translations.md](translations.md): how nb and es are kept.
- [search.md](search.md): the static Learn and landing pages.
- [photo-import.md](photo-import.md) and [scan.md](scan.md): scanning a
  puzzle from a photo.

## Running it

- [deployment.md](deployment.md): Cloudflare, deploys from main.
- [rollback/](rollback/README.md): the patch 2.1.1 needs if the release with
  the personal rating has to be taken back, and what it still gets wrong.
- [connect-the-analytics.md](connect-the-analytics.md),
  [connect-the-database.md](connect-the-database.md),
  [connect-the-feedback.md](connect-the-feedback.md): the owner's one-time
  setup steps.
- [review.md](review.md) and [handoff-2026-10-07.md](handoff-2026-10-07.md):
  October's review and handoff, kept for history.
