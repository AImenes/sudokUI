# You: the player's own progress, in one place

You is the page of the app that tells what the player has done: the
title and the number, the record by level, the dailies, the S puzzles, the
techniques found, and a copy of it all to keep or to take to another
device. It was built on 25 December 2026. This document says what it is
for, how it works and why, for the next person who works on it. The
player's own rating is explained in
[sudokui-rating-app.md](sudokui-rating-app.md), section 3, and the file in
its section 5.

## What it is for

The owner's wishes, and Astra's advice on how to meet them:

- **It is optional.** Someone who only wants the next puzzle never has to
  see it. Nothing in You asks for anything, and all that points at it are
  two rows in Settings, a few quiet links and an optional title badge
  in the top bar.
- **Progress goes on while it is hidden.** A person can play for years
  without caring about ratings and one day want to know what they have
  achieved. The answer should be there that day. So everything is kept
  from the first puzzle, whatever is shown.
- **One home.** The record stood at the bottom of Learn's Practice list,
  the rating in Learn's Theory, the S puzzles in the New game menu, and
  the streak where a daily was won. Nobody could see it together. Now it
  is one page, and the other places point to it.
- **A discreet shortcut.** The badge opens You with one press. The title
  appears beside it when space allows, and the rating with it while
  sudokUI's score is on the board. The shortcut can be turned off.
- **The history can be moved.** There is no account and no sync. The
  player saves a file and brings it in on the other device.

Everything in You is worked out on the device. Nothing in it is sent, and
that somebody opened it or saved a copy is not counted either.

## The ways in

| Where | What it opens |
| --- | --- |
| Settings, the row "You" after Install app ("Progress, records and backups") | the first page |
| Settings, Data and Privacy, "Back up and restore" | the copies |
| The title badge in the top bar | the first page |
| Learn, Practice: "Your record", at the top of the list, with the daily streak from two days | Records by level |
| The win screen: "Your record" | Records by level |
| The win screen: a new title, and the link after the one offer to players with HoDoKu's score | Your rating |
| The line under *Your sudokUI rating* in the board comparison or in Learn → Theory → HoDoKu rating | Your rating |

The two rows in Settings are always there. The others go while progress is
hidden. The title and the links to Your rating need Personal rating.
The title waits for a number. The line in the Practice list waits for a
first solve. The win screen stays behind You, and closing You comes back
to it.

`openYou(page)` and `closeYou()` in `src/state/you.ts` are the only way in
and out. The page asked for is a name (`YouPage`), so a new way in is one
line.

## The pages

| Page | What it says |
| --- | --- |
| You | The title and the number, named "Highest title" and "Rating now" ("Your sudokUI rating" when the board shows HoDoKu), and the way to the next title. Solved, Unassisted, and the daily streak (or how many dailies, below two days). Then a row for each page below that has something in it |
| Your rating | The same block, beside HoDoKu's score a line that every number here is on sudokUI's scale, which way the last puzzle that counted moved the number, what the number is or what it waits for (with *Try again* where a puzzle could not be worked out; opening You is a try too), the nine titles, How your rating works, Start over |
| Your best five | The five puzzles that counted most, without help and with help |
| Records by level | Solves, unassisted, best and average by level (`Records.tsx`) |
| Daily puzzles | The streak, how many, the doors of each year's advent calendar, and the count month by month |
| S collection | Solved and unaided of 50, by level. The puzzles themselves are in the New game menu |
| Your techniques | Each technique used, on one's own and from a hint |
| Back up and restore | Save a copy, Send a copy, Bring in a copy, and what is in the file |
| Bring in a copy | What a file would bring, before anything changes. Then the way to take it out again |
| Ratings | The same controls as Settings, Ratings: whose number is shown, the dotted line under it, the gauge, hidden difficulty, progress, the personal rating and the title. Opened from What is shown, or from *Discover your rating* |
| What is shown | Progress and title switches, a link to Ratings when progress is visible, and what hiding keeps |

Back up and restore stands at the foot of the first page. What is shown is
the button with two sliders in its header.

A new player can restore a copy straight away. With the default HoDoKu
display, **Discover your rating** opens Ratings inside You. Turn on
**Personal rating** there to keep HoDoKu on the board and see your own
rating on sudokUI's scale. A link to Your rating appears under the puzzle
rating choice, and the rating card replaces the invitation on the first
page. Puzzles are kept for the rating while it is off, so the invitation
shows the number of saved puzzles. The rating and title need ten qualifying
solves. A saved puzzle can have no credit left after help. Turning off
Personal rating or Show my progress hides both.
Eligible puzzles still count. A backup preview still describes all the
records the file would bring in, even with progress hidden.

**Before there is a number**, the first page shows the number of qualifying
puzzles finished against the target in `TOLD_FROM`. The top bar stays clear.
While the engine works, it says "Working it out…". Where the records hold solves
and the rating knows of no puzzle yet, the rating's page says that it
starts with the puzzles finished from now on. The win screen counts too:
"It counts as 900 for your rating. So far: 4 of 10." A new title there is a
button that opens Your rating.

## What the two switches do

**Show my progress** is on by default. Off, it hides:

- in You: every page but What is shown and Back up and restore. (Ratings
  stays open when it is turned off there, so it can be turned on again.
  After that the way to it is Settings)
- the title in the top bar, the personal rating in the board comparison
  and *Challenge me* in New
- on the win screen: the line about the personal rating, a new title, the
  line about the level's record, the streak, and Your record
- in Learn: the tags, the ticks and the way to the record in the Practice
  list; "Your play" and the order "Learn next first" in Theory; the line
  with the title and what help takes, on the rating's page
- in the questions before Check, Hint, Fill and Steps, and in Restart's:
  the sentences about the personal rating
- in the S collection's grid: times, counts and the word Aided. A solved
  puzzle has a tick and nothing more

What stays, and why:

- **The keeping.** Every solve, every find, every daily and every line for
  the rating is still written down. That is the promise the switch makes:
  "New results still save here."
- **Help still counts as help**, in the rating and on a daily. Otherwise
  hiding would be a way to have help for nothing.
- **What belongs to this game**: its time, its help, its moves, the
  puzzle's own rating, a challenge, everyone's times.
- **What tells where to go on**: the calendar's ticks, the solved tick in
  the S grid, "Today's daily" on the win screen.
- **The copies.** Hiding must never stand between a player and their own
  data.

The engine does not work out ratings of finished puzzles while the number
is hidden. It catches up when the number is shown again. Turning the
switch on shows everything at once, with no celebration for what was
reached meanwhile.

**Show my title in the top bar** is on by default too. It is greyed out
while progress is hidden or the personal rating is not shown, and keeps
its value.

Turning off **Personal rating** in Settings → Ratings hides the number,
titles, best five and *Challenge me*. Hiding progress disables this switch.

`showsYourRating` in `src/state/settings.ts` requires both `showProgress`
and `personalRating`. The initial HoDoKu view also needs `personalAlongside`.
Turning on Personal rating sets that flag, and so does finishing a puzzle
with sudokUI's score on the board, or a yes to the offer below. To look at
sudokUI's score and go back turns nothing on. (Up to 2.2.2 it did. Settings
of version 3 with sudokUI's score chosen get the flag as they are read,
since those players had their rating with it.)

## The one offer to HoDoKu players

The win screen asks players who use HoDoKu **once** whether they want to
turn on Personal rating. `RatingOffer` in `src/ui/YourRating.tsx` and
`useOffersRating` in `src/state/ratingHistory.ts` show the offer when all
of these conditions hold.

- HoDoKu's score is shown, and the player's own rating is not.
- Personal rating and Show my progress have not been turned off.
- At least ten puzzles are saved. The app checks which ones qualify only
  when the player turns on Personal rating.
- It has not been offered before (`personalOffered`), whatever the answer was.
- The win screen asks nothing else: not the line on counting plays, nor the
  invitation to Android testers. The offer then waits for the next win. After
  a practice puzzle it does not come either.

*Turn it on* starts the calculation. If fewer than ten puzzles qualify,
the link shows the count and opens Your rating. Otherwise the win screen
shows the title. *No thanks* says where to find it later. Closing the
screen without an answer counts as asked. The
puzzle's own rating stays HoDoKu's. Nothing about the offer or the answer is
sent as such.

## The shortcut in the top bar

`useYouChip` (`src/ui/youChip.ts`) says what it reads, or nothing. It is
there when all of this holds:

1. Show my title in the top bar is on.
2. The number is shown (`showsYourRating`).
3. There is both a title and a number.
4. The game is not a practice puzzle. There the bar has the
   practice's own line.
5. The bar can fit a badge beside the puzzle and controls.

The last is `useRatingFit` in `RatingGauge.tsx`. The bar is measured in
steps, from the fullest look to the barest, and the first that fits is
used:

| Step | Header layout |
| --- | --- |
| -2 | Full title, badge and number on screens wider than 860 px |
| -1 | Only the badge, with the full accessible name (`data-you='badge'`) |
| 0 | Hide the shortcut (`data-you='out'` on the bar) |
| 1 | Hide the gauge |
| 2 | Hide the rating label |
| 3 | Hide the name beside the brand’s mark |
| 4 | Hide the divider and reduce spacing |

With HoDoKu's score on the board the title stands without the number
(since 2.2.3). HoDoKu's number and the player's are on different scales, and
side by side they read as one: "HoDoKu rating 784" next to "Tactician 1600"
looks like an easy puzzle and may be a hard one.

A small screen starts at the badge. It steps aside before the level or
puzzle rating is shortened. Without the shortcut the steps begin at 0.
When a later step has made room for it again, the badge comes back (since
2.2.3): on a phone held sideways the rating's label often goes, and takes
more than twice the badge's width with it. Under 300 px the badge is never
shown ([controls.md](controls.md), "The top bar and the number keys on a
zoomed phone").
The app measures again when the window, the words or the figures change.

The badge opens You. A screen reader
hears "You: Tactician, about 1750", and beside HoDoKu's score "You: Tactician". The help draws it among the buttons
([help.md](help.md)) while the player has one.

## How it stands on the screen

You is a dialog with Settings' look: full screen in a window up to 730 px
wide, and 560 px wide in a wider one. It opens over whatever it was opened
from. That stays as it is behind it, but cannot be seen, reached or read:
one wrapper in `App.tsx` round all the dialogs from New game to the win
screen is made hidden and `inert` while You is open. The keys of the board
and N do nothing. The game's clock runs on, as it does under Settings and
Learn: a player who wants it to stand still pauses the game first. If
another game comes onto the board, You closes.

- **Back and Escape.** You keeps the way the player came (`way`). The
  arrow goes back one page and is named after it. On a page opened from
  elsewhere the arrow leads to the first page. Escape goes back one page,
  and on the page You was opened at it closes. Done always closes.
- **Focus.** Going in, the new page starts at its top and has the focus.
  Coming back, the page is where it was scrolled to and the row that was
  pressed has the focus. When You closes, focus goes to what opened it, or
  to the dialog behind if that is gone.
- **What a page may be.** The page is worked out each time it is drawn
  (`stands`). If progress is hidden in another window, or the rating is
  turned off, the page that is no longer there gives way at once.

A known limit: on a phone the system's Back does not go back a page here.
It leaves the app, or goes to the board before this one, as it does from
Settings and Learn. The dialogs are not steps in the browser's history.

## The copy

What is in the file, how two histories are joined and what can go wrong is
in [sudokui-rating-app.md](sudokui-rating-app.md), section 5. What the
player meets:

- **Save a copy** makes `sudokui-history-2026-12-25.json`, with the day it
  is made. On a touch screen that can share a file, **Send a copy** opens
  the device's own share sheet. There the same text is named
  `sudokui-history-2026-12-25.txt`: Chrome on Android says that it can
  share a `.json` file, and then refuses every one. Both kinds can be
  brought in. The page says what happened: Saved or
  Sent, Cancelled, or that the copy could not be saved or sent.
- **Bring in a copy** reads a file and shows what it would do, before
  anything changes: what is here, what is new, and the two together. It
  says how many of the solves are here already, and how the number would
  change. It warns when nothing shows that the file comes from one of the
  player's own devices, and when some solves may be counted twice. It says
  that help in the file counts here too, also in the game being played.
- **Take it out again** puts everything back as it was before the last
  copy. It stands where the copy came in and on Back up and restore, until
  You closes. It goes earlier when something else has changed since: a
  puzzle solved, Start over, or another window that brought in a copy.
- The board, the game set aside and the settings are not touched. A daily
  or a door that came with a copy is never sent to everyone's times. The
  app says so when it is played, and offers no Send
  ([online-goals.md](online-goals.md)).

## Decisions of 25 December 2026

- **An arrow in one place, and in words.** At first there was none. The
  number may fall 20 points after a puzzle with help, and an arrow in the
  top bar or on the first page would make a small loss the first thing
  seen. Astra still wanted the change after a puzzle to be seen in You, and
  was right: the number is told in steps of 50 and most moves are
  smaller, so somebody who gets better would see nothing happen for weeks,
  and somebody who sees it fall would not learn why. So the page Your
  rating says which way the last puzzle that counted moved it, and why when
  it went down. When it did not move, nothing is said. The first page, the top bar
  and the win screen have no arrow.
- **The title and the number have a name each**, there and on the first
  page. This was Astra's advice too. With HoDoKu on the board,
  "Your sudokUI rating" replaces "Rating now".
  Since the day after, a title is earned by the puzzles themselves and not
  by the number, so the two may say different things. In the simulation they do
  for three players in ten after a hundred puzzles
  ([sudokui-rating-app.md](sudokui-rating-app.md#why-this-rule)).
- **No points gained.** The win screen tells what the puzzle counted as,
  never what it added. The number is told in steps of 50, and "+3"
  beside it would only make people play for the figure.
- **The streak from two days on, and no longest streak.** One day is not a
  streak. Below two, You tells how many dailies are solved in all, which
  never falls. A longest streak only reminds a person of what they lost.
  "Why sudokUI?" promises "no streak guilt", and
  [online-goals.md](online-goals.md) says no to anything that works by
  the fear of losing something.
- **"Title", never "level".** A level is the puzzle's, Easy to Extreme,
  and it stands in the same bar. Two meanings of one word a few
  centimetres apart would confuse both.
- **Hidden is not deleted.** The switch says so, and so does the box under
  it. Deleting is Erase play history, under Data and Privacy in Settings,
  and it says what goes.
- **No switch for "do not keep my history" in this release.** Not to keep
  something is a decision about privacy, with its own questions: what
  happens to what is there, and to a daily's help. It should not hide
  inside a switch about what is shown. The history stays on the device,
  and Erase play history removes it.
- **The record moved from the Practice list to You.** This replaces the
  owner's placement of 1 December 2026, at the bottom of that list
  ([technique-stats.md](technique-stats.md)). The list keeps its tags and
  ticks, and has one line at the top that opens the record. There is still
  no course.
- **A copy can be taken out again, until You closes.** A wrong file is
  noticed at once, on the same page or on the first one. To take one out a week later would
  mean telling its solves apart from those made since.

## Names in the code

| File | What it is |
| --- | --- |
| `src/ui/You.tsx`, `you.css` | the dialog, its pages and the ways between them |
| `src/ui/YourRating.tsx` | the rating's parts, the line in Theory and what help takes |
| `src/ui/RatingChoice.tsx` | the controls of Ratings, in Settings and in You |
| `src/ui/Records.tsx`, `titles.tsx` | the record by level; the titles' names and drawings |
| `src/ui/youChip.ts` | what the shortcut in the bar says |
| `src/ui/RatingGauge.tsx` | `useRatingFit`, the room in the bar |
| `src/ui/Toggle.tsx` | a switch, as Settings and You draw it |
| `src/state/you.ts` | which page is open |
| `src/state/history.ts` | the history itself: `useProgress`, `countHere`, `historyCopy`, `openCopy`, `bringIn`, `takeOut` |
| `src/state/savesTogether.ts` | several saves written as one, or none of them |
| `src/state/ratingHistory.ts` | the finished puzzles and the help on them, for the rating |
| `src/progress/counts.ts` | the counts and their names, and how two are joined |
| `src/progress/copy.ts` | the file: written, read and checked |
| `src/state/settings.ts` | `showProgress`, `titleInBar`, `personalRating`, `personalAlongside`, `showsYourRating` |

Everything on the pages comes from `useProgress`, which joins what this
device has done with what came in. Anything new that tells the player
about their own play should read that, and look at `showProgress`.

## The tests

| Test | What it holds |
| --- | --- |
| `tests/you.test.ts` | the switches, when the shortcut is there, which page stands for which |
| `tests/history.test.ts` | what the device keeps: names, copies between made-up devices, the stop on a daily's time, storage that is full |
| `tests/progressCounts.test.ts`, `tests/progressCopy.test.ts` | the figures and how they are joined; the file, whole, damaged and from another version |
| `tests/ratingHistory.test.ts`, `tests/personalRating.test.ts` | that the finished puzzles are kept whatever is shown, the title, and the rule of the rating, read from the document itself |
| `tests/eraseHistory.test.ts`, `tests/play.test.ts` | that erasing takes all five saves, also after an older tab, and that one page writes them |
| `tests/oldSaves.test.ts` | that the saves of earlier versions, as old as they come, are read and not emptied |
| `tests/e2e/you.spec.ts` | every way in and out, focus, scroll and Escape, hiding, a copy from one device to another, and the look on narrow and wide screens |
| `tests/e2e/youDetails.spec.ts` | what came out of the review: the title and the number each with its name, sending a copy, the way back from one, the keys, and the browser's own colours |
| `tests/e2e/yourRating.spec.ts`, `practiceList.spec.ts`, `eraseHistory.spec.ts` | the rating's page, the way to the record, and erasing |

`tests/e2e/progress.ts` gives a browser test a player with a past.

