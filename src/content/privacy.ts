// The privacy page, /privacy/ (and /nb/privacy/, /es/privacy/, /de/privacy/,
// /fr/privacy/): what leaves the device, exactly, in every language (docs/online-goals.md,
// phase 3). Every sentence describes what the code does: the live lines
// src/state/telemetry.ts sends by default (among them which rating is shown and
// how a new puzzle was chosen, from 2.2.3: worker/telemetry.ts, RATINGS_SHOWN
// and CHOSEN_HOW), what the Settings switch adds,
// the daily's times and the help a daily keeps (src/state/dailyStats.ts), the share links
// (src/content/share.ts), the Import dialog's rating checks, shown when
// Reveal rating is pressed, and its picture of the rating gauge with its
// sudokui.app tick (src/ui/importRating.ts, Dialogs.tsx RatingStack,
// src/ui/gaugeImage.ts), the rating page's, which rates a pasted puzzle on
// the page itself (src/ratePage/ratePage.ts), the advent calendar's doors (src/content/advent.ts,
// sent and kept as the daily's are), the landing count (worker/telemetry.ts:
// landingWord, LINK_TAGS, and landingVideo for the links with our own videos), each
// day's totals of games kept in the database (worker/gameDays.ts), the
// reports (src/ui/report.ts, worker/feedback.ts), what Scan does with the
// camera and a picture (src/ui/Dialogs.tsx, useScan, OwnDoors: the tiles of New and of Import; src/scan),
// what the player's own rating keeps on the device and writes to a file
// (src/state/ratingHistory.ts), the history a copy holds and one brings in
// (src/state/history.ts, src/progress/copy.ts, src/ui/You.tsx),
// what Paste does with the clipboard (src/ui/send.ts, readClipboard), the name the tab that
// plays keeps for itself (src/state/play.ts) and what the settings keep of
// the theme for the Christmas season (src/state/settings.ts), and what
// sudokUI's app from Google Play changes: its marker, from=play, put on
// every sudokui.app address by the app's shell (android/app/src/main/java/
// app/sudokui/LauncherActivity.java), read by the page and put back for a
// reload it makes itself (src/state/dailyStats.ts, takePlayMarker and
// putPlayMarkerBack) and read by the Worker (worker/telemetry.ts,
// openedByPlayApp; src/content/googlePlay.ts), and, until 1 March 2027,
// the invitation to test that app, in Settings and on the win screen,
// shown or not on the device alone (src/ui/testersNote.tsx).
// When one of those changes, change this page, and the Data safety form
// on Google Play the same week (promo/play/console-answers.md, following
// docs/play-store-plan.md).
//
// src/content/learnPages.ts builds the page from this copy, like the
// landing pages, with the site's header and footer; the app's Settings and
// the Settings dialog link to it. tests/telemetry.test.ts holds every
// version to the same structure and the Norwegian and Spanish to their
// own words.
import type { Lang } from '../state/settings';
import { PRIVACY_URL } from './staticRoutes';

export { PRIVACY_URL };

export interface PrivacyCopy {
  /** the footer's word for the page */
  name: string;
  /** the tab and a search result's headline, with the brand */
  title: string;
  description: string;
  h1: string;
  lead: string;
  sections: { heading: string; paragraphs: string[] }[];
  /** the closing line */
  updated: string;
}

/** {source} in a paragraph is the link to the repository */
export const PRIVACY: Record<Lang, PrivacyCopy> = {
  en: {
    name: 'Privacy',
    title: 'Privacy: what sudokUI sends',
    description:
      'What sudokUI counts by default when you play online, how to opt out and what you send when you share a position or submit a daily time.',
    h1: 'What sudokUI sends, and what it keeps',
    lead:
      'Solving runs on your device. By default, when you play online, the app reports game starts and completions without a player ID. You can turn these counts off in Settings. Sending a daily time, sharing a position or sending feedback can include extra data, as described below.',
    sections: [
      {
        heading: 'What online play sends by default',
        paragraphs: [
          'When you make your first move and when you finish, the app sends a short message to sudokui.app. The message indicates a start or a completion and the kind of game. This can be the daily puzzle, a new puzzle, a practice puzzle, or one opened from a link someone shared. For an Advent puzzle it gives the door number, 1 to 24.',
          'Each message includes the language the app is set to, the difficulty level, whether the app runs installed, as the app from Google Play, or in a browser tab, and the app’s version.',
          'On completion, the app reports the solve time rounded down to a 15-second step. Times of two hours or more share one step. A yes or no indicates whether you used help. The kind of help stays private.',
          'At your first move, the message also says which rating you have chosen to see (HoDoKu, sudokUI or hidden while you play) and whether your personal rating is on. Only that choice is sent, never your rating or your title. The message on completion leaves it out, as it carries your time.',
          'For a new puzzle, both messages say how it was chosen, with one answer from this list: a level, Beginner, Nightmare, an S puzzle, a rating you aimed for, “Challenge me”, “Surprise me”, your own puzzle (typed, pasted or scanned), or some other way, such as the first game the app opens or a puzzle opened from a Learn page. They never say which puzzle it was or which rating you aimed for. They leave it out if the page was closed or reloaded after you chose.',
          'The server adds the country the connection came from, as Cloudflare reports it, and keeps the counts for three months in Cloudflare’s Workers Analytics Engine. Only each day’s totals are kept longer, with no end date, in sudokui.app’s database: how many games were begun and how many solved that day, everyone’s together, practice puzzles and solves sent late counted apart, and nothing else.',
          'Play messages carry no name, account, cookie, device ID or IP address. The server uses the connection address in memory to limit floods of requests. It reads the browser’s user agent (name, system and sometimes device model) to exclude search engines, link previews, headless browsers and test tools. It saves neither the address nor the user agent.',
          'No identifier ties one game to another. Nothing is stored on your device for these counts by default. Offline, the app sends no counts and saves none for later.',
          'Opening a fresh puzzle alone sends no start message. Entering a digit, adding a mark or colour, or showing candidates counts as a first move.',
          'A practice puzzle may open part-way through, with digits and candidates the app put there; it counts at your own first move on it. A position someone shares with you, or a grid you paste, that opens with any of these on it counts as begun when it opens.',
          'Restarting the puzzle you are playing before you have solved it, or choosing it again while it is still on the board, does not count as a new game; playing a puzzle again after solving it does, even if you undid the last digit.',
          'The private admin page estimates solve times by level from new, daily and Advent games reported as unassisted. It shows a median from ten such solves. The messages omit eligibility for timed records, so the estimate can include restarts, partly completed imports and results from older versions.'
        ]
      },
      {
        heading: 'Counting games played offline',
        paragraphs: [
          'Settings has a switch, “Help count plays, including offline ones”. It is off until you turn it on. On, the app keeps the same lines on your device while you are offline and sends them, marked as sent late, the next time it is open online.',
          'It also remembers the day it first counted a game with the switch on, so a line can say whether this device had played on an earlier day. Both are deleted the moment you turn the switch off.',
          'Still no identifier: the lines are the ones above, plus “sent late”, “counting on” and “played before”. They let the counts estimate how much is played offline without following anyone.'
        ]
      },
      {
        heading: 'How to turn off counts',
        paragraphs: [
          'Settings also has “Leave this device out of the counts”. On, the app sends none of these lines from this device, nor the line for a rating you check in Import or on the rating page, or for a link or a picture you share (below), online or offline, and deletes anything the other switch had kept.',
          'The setting itself is remembered on your device, like your other settings, because you asked for it. It holds in every ordinary window of the browser you turn it on in, not in a private one; an app added to a home screen may keep its own settings, so turn it on there too.',
          'Turn it off again in the middle of a game, and the app reports that game as started at that moment, and as completed when you solve it, with the same fields as any other. A puzzle you have only opened counts from your first move, as always, and one you have already solved is not reported.',
          'This setting controls messages sent by the app. The server cannot see it when handling an incoming request. A shared link, a daily link, the home page or the advent calendar’s page, opened from outside sudokui.app, can still count as a visit.',
          'Daily times are still sent when you tap the button, or by themselves once you have switched that on. You can also still choose to send an Advent time.'
        ]
      },
      {
        heading: 'The daily puzzle’s times',
        paragraphs: [
          'After an unassisted solve, the finish screen offers “Send my time” on the puzzle’s day and for up to a week afterwards. The app sends your result only if you tap the button or enable automatic submission.',
          'The submission includes the puzzle number, your time in seconds, the completed grid, confirmation that you solved it without help, a hint count of zero and a random token for that day.',
          'The app keeps the result on your device until the server replies. If you go offline, the server is busy, the app closes or play moves to another tab, the app retries when it is next online. Reusing the token prevents double counting. A definitive refusal ends the retries.',
          'The server checks the grid and stores the time in a 15-second interval, along with the puzzle number, the token, the day of receipt and the two fields confirming no help. It discards the grid. Times of two hours or more share one interval. Each day has an independent token.',
          'For daily and Advent puzzles, the app saves the token, the submitted time and the latest summary in this browser. These records are separate from the list of recent solves. Erasing play history clears both.',
          'Once you have sent a time, the win screen offers a switch, “Send my daily times automatically”, and Settings has the same switch. It is off until you turn it on. The switch is remembered on your device, like your other settings.',
          'The app then sends the same fields for each later daily you solve without help. It skips assisted solves and shows the submission status on the finish screen. If the switch is off when the app checks the queue, it drops pending automatic submissions. Manual submissions can still be retried.',
          'Your own daily solves, their time and whether you had help, are kept on your device too, at most 31 days of them, so that their share line can be sent again after the win screen has closed; they leave the device only in the ways this page describes. The day and the help also stand in your list of finished puzzles (below), which is kept until you erase it and has no times.',
          'On one device, a daily you solve again keeps your first solve as its result, and no other time of yours goes in for it. If you made that first solve without help and its time was never sent, the new solve’s win screen offers to send it, and with the switch on it goes by itself after an unassisted solve.',
          'A daily also keeps the help used on it. Once you have used help on one before solving it, no time is sent or offered for it, even if you restart it and solve it without help. Advent doors work the same way. To know this, the app remembers which dailies and doors you had help on, for at most 31 dailies and 48 doors. Only a copy you save or send yourself takes this off your device, and erasing play history clears it.'
        ]
      },
      {
        heading: 'The advent calendar’s doors',
        paragraphs: [
          'From 1 to 24 December the app has an advent calendar: door 1 opens on 1 December, by your device’s date, and one more each day, with the same puzzle for everyone.',
          'You can tap “Send my time” after an unassisted solve on the day the door opens or up to a week later, through 31 December at the latest. The app sends the same fields as for the daily puzzle, with a number and a random token specific to that door. It drops unsent results once the door’s submission window closes.',
          'Automatic daily submissions never include Advent times. For each door, the server checks the grid and stores the same fields as for a daily result.',
          'A game started or completed behind an Advent door adds that door’s number to the ordinary counts.',
          'A door’s link opened from outside sudokui.app counts a landing as a shared link does (below), with which door it is and the door’s level once it is open, and so does the calendar’s own page, /advent/ (/nb/julekalender/, /es/calendario-de-adviento/, /de/adventskalender/, /fr/calendrier-de-l-avent/), opened from outside sudokui.app, as the home page does (below).',
          'A door’s line, shared from its win screen or the Share dialog, counts as a door’s line, with which door; a puzzle link, a position link or a picture shared from a door says which door too (below).',
          'Your own door solves, their time and whether you had help, are kept on your device with your daily solves, at most 48 of them, so that the calendar can mark the doors you solved and their line can be shared again; they leave the device only in the ways this page describes. Which doors you solved is also kept until you erase play history, and a copy of your progress (below) names them.'
        ]
      },
      {
        heading: 'Daily and Advent results',
        paragraphs: [
          'The finish screen and the Share dialog can request the puzzle’s results separately. This request identifies the puzzle and sends no player data.',
          'The public summary shows the number of unassisted submissions. From ten submissions it also shows a typical time. We leave out the fastest and slowest 30% (rounding down on each side) and average the remaining times.',
          'We round to five minutes until we have thirty submissions. After that we round to the minute for times under 20 minutes and to five minutes otherwise. The estimate updates only after ten more submissions.',
          'Individual times stay on the server. Public summaries show no personal rank. The private admin page shows the count for each Advent door and, from ten submissions, the median from the 15-second buckets.',
          'For closed daily and Advent puzzles with at least ten unassisted times each, the private page compares three puzzle ratings (sudokUI, SE and HoDoKu) with the median times. It shows how often each rating picked the puzzle that took longer. Your personal rating stays on your device.'
        ]
      },
      {
        heading: 'Sharing links, text and pictures',
        paragraphs: [
          'A shared link identifies the puzzle and may include its level, HoDoKu rating and up to three technique names. A challenge link also includes your time in seconds.',
          'A “My position” link includes your entries, corner and centre marks, excluded candidates, colours and Auto candidates setting in the part after #s=. Anyone with the full link can open that position.',
          'The browser leaves that part out when requesting the page. The message that counts a share includes the kind of link and leaves out the position. If you include the board in a feedback report, the report sends the position to sudokUI.',
          'While online, the app counts links and pictures that you share, copy or save. It records the kind of link (a puzzle, a position, a challenge, a daily result or an Advent result) or picture (the board, or a rating, from Import or the rating page). A hint drawn on the board is never reported.',
          'The message says whether the item went through the share menu, was copied or was saved. It includes the difficulty level, the Advent door number (1 to 24) if applicable, whether the app runs installed, as the app from Google Play, or in a browser tab, and the app’s version. It excludes the link, text, picture, destination and recipient.',
          'As with the lines above, the server adds the country and keeps the count for three months, reads the address only to refuse floods and the user agent only to leave out robots, and writes down neither. Nothing is kept on your device for the line: offline, or with this device left out of the counts, nothing is sent.',
          'The picture is made on your device and is never sent to sudokui.app, and so is a rating’s, which shows the rating on its scale, with the level where there is one, and nothing of the puzzle.',
          'Whether the board’s picture shows the candidates or your pencil marks and your colours, and whether a picture carries the line naming sudokui.app (one choice for both pictures, whether made in the Share dialog, in Import or on the rating page), is remembered on your device for the next picture, and nowhere else.',
          'Copying the puzzle string, or the position as text (the pencil-mark grid), or passing either to your device’s share menu, sends nothing.'
        ]
      },
      {
        heading: 'Visits from other sites and apps',
        paragraphs: [
          'When someone opens a shared link, a daily puzzle’s link, the home page or the advent calendar’s page, each in any of its five languages, from outside sudokui.app, the server counts one landing, with which of these it was, the puzzle’s level where there is one, for a door of the advent calendar which door, for a link from one of sudokUI’s own videos which video, the country and one word for where it was opened from.',
          'The word comes from what the browser reports about where the link was opened from: for another site, usually just that site’s address; on Android, sometimes the name of the app. The address itself is not kept.',
          'When the browser reports nothing, or names only the Android app that opened the link, the server reads one tag in the link itself, utm_source, which some AI assistants add to the links they give (ChatGPT’s is utm_source=chatgpt.com): if it is the address of ChatGPT, Perplexity, Claude, Gemini or Copilot, the word is “an AI assistant”.',
          'sudokUI puts the same tag on links of its own, from a closed list in which each value gives the word in brackets: utm_source=reddit (Reddit), enjoysudoku (the Enjoy Sudoku forum), hackernews (Hacker News), facebook (Facebook), discord (Discord), fediverse (Lemmy or Mastodon), youtube (YouTube), social (another social site or app).',
          'The remaining values are chat (a chat app or site), mail (a mail app or webmail), github (GitHub), sudoku (another sudoku site), directory (an app directory), press (a news site) or poster (a poster or flyer: the tag on the QR code of its posters and flyers).',
          'The links that go with sudokUI’s own videos on YouTube say which video they belong to: utm_source=youtube-app, youtube-rating, youtube-short or youtube-lesson. Each gives the word YouTube, and the video’s short name (app, rating, short or lesson) is kept with it. When the browser reports YouTube’s own address, the server still reads this tag, only to see which video it was. The tag never says who came.',
          'Such a tag says what kind of place the link was shared in, never who shared it; any other value is ignored. Nothing else in the link is read for this word, and nothing of the tag is kept but the word it gives and, for a video, its short name.',
          'The other possible sources are none (a typed or bookmarked link, or an app that reports nothing), a search engine, an AI assistant or another site or app. The app directory category includes sites such as AlternativeTo.',
          'No landing is counted when the browser already holds sudokUI and opens the link or the home page itself, or when sudokUI’s app from Google Play opens it (below); the app never opens the calendar’s page itself, so a visit to it from outside sudokui.app counts even then. Who opened it is not recorded.'
        ]
      },
      {
        heading: 'The app from Google Play',
        paragraphs: [
          'The sudokUI app on Google Play is this website, opened by your phone’s browser in a window of its own. It sends exactly what this page describes and nothing more, and it asks for no Android permissions.',
          'It opens sudokui.app with one marker in the address, from=play, the same on every phone, and puts the same marker on a sudokui.app link you tap in another app when your phone opens that link in the app.',
          'The page reads the marker as it starts, and uses it for two things only: so that the lines above say it runs as the app from Google Play, and so that it suggests neither installing sudokUI from the browser nor testing the app (below).',
          'The marker is kept in memory while the page is open and taken out of the address at once; when the page reloads itself, to take a new version for instance, it puts the marker back in the address for that reload. Nothing is stored for it on your device, except that a line kept while you are offline, with “Help count plays, including offline ones” on, says the app from Google Play, as it would have said online.',
          'Opening the app, or a link in it, is not counted as a landing: the server knows the opening by the same marker, or by the app’s name, android-app://app.sudokui, where the browser reports that as the place the page was opened from, and writes down neither.',
          'Your games and settings, the switches above among them, are kept in that browser’s storage for sudokui.app, so they are the same in the app and in the browser. Google Play records that you installed the app, under Google’s own privacy policy; sudokUI sees only what Google shows every developer: totals, such as installs per country, and the reviews people post in public.',
          'Until 1 March 2027, sudokui.app invites players to help test that app, with a link to the testers’ group on Google Groups: in Settings, and at the end of the win screen after your fifth finished puzzle and every 25th. It shows only when sudokui.app is opened in a browser that says it runs on Android, not in the app from Google Play or in sudokUI installed from the browser.',
          'Whether to show it is worked out on your device, from the browser’s user agent, whether sudokUI runs as an app, the date and how many puzzles you have finished; nothing is sent or kept for it, and the link does not tell Google which page you came from. You join on Google’s site, with a Google account and under Google’s own privacy policy. sudokUI’s developer runs the group and can see who has joined; the other members cannot.'
        ]
      },
      {
        heading: 'Checking a puzzle’s rating in Import',
        paragraphs: [
          'When you paste a puzzle into Import, the app works out its level and its rating on your device (HoDoKu’s, and sudokUI’s too when you have chosen it), and shows them before you load it only when you press “Reveal rating”; from then until the dialog closes, it shows the rating of each puzzle you paste.',
          'When it shows one, the app sends one line while online: that a rating was checked, the level shown, whether the app runs installed, as the app from Google Play, or in a browser tab, and the app’s version. Not the puzzle, not its score, not where it came from. A puzzle pasted without pressing “Reveal rating” sends nothing.',
          'The line goes once per puzzle while the page is open: changing the box without changing the puzzle, pasting the same puzzle again or opening Import again sends nothing more; which puzzles were counted is kept in memory only, so nothing is stored on your device, and a reload starts afresh.',
          'A puzzle the app cannot load shows no rating and sends nothing, and with the difficulty hidden while playing, Import offers no rating and sends nothing. The rating is worked out on your device, and the puzzle is not sent for it.',
          'As with the lines above, the server adds the country and keeps the count for three months, reads the address only to refuse floods and the user agent only to leave out robots, and writes down neither. It counts no game. Offline, or with this device left out of the counts, nothing is sent and nothing is kept.'
        ]
      },
      {
        heading: 'Checking a puzzle’s rating on the rating page',
        paragraphs: [
          'The rating page, /sudoku-difficulty-rating/ (/nb/sudoku-difficulty-rating/, /es/sudoku-difficulty-rating/, /de/sudoku-difficulty-rating/, /fr/sudoku-difficulty-rating/), rates a puzzle you paste when you press “Rate this puzzle”, with the app’s own engine, on your device: the page fetches the engine only then, and the puzzle is never sent anywhere.',
          'When it shows a rating, the page sends one line while online, the same line as Import’s but saying it came from the rating page: that a rating was checked, the level shown, that it was the rating page, and the app’s version. Not the puzzle, not its score, not its crux, not where it came from.',
          'The line goes once per puzzle while the page is open; which puzzles were counted is kept in memory only, and a reload starts afresh. A puzzle the app cannot load shows no rating and sends nothing, and “Reveal the crux” sends nothing.',
          'Saving or sharing one of the page’s three pictures of a rating sends the share line above, as Import’s picture does, and the line does not say which of the three it was. Copying the ratings as text sends nothing.',
          'The page reads two things the app keeps in this browser for sudokui.app: “Leave this device out of the counts”, so that with it on the page sends nothing, and the choice of the line naming sudokui.app on the picture.',
          'As with the lines above, the server adds the country and keeps the count for three months, reads the address only to refuse floods and the user agent only to leave out robots, and writes down neither. It counts no game. Offline nothing is sent and nothing is kept.'
        ]
      },
      {
        heading: 'If you write: reports and letters',
        paragraphs: [
          '“Send feedback”, in Settings and in Info, and “Looks wrong?”, under a hint, open a form. Only when you press Send does the app send what you wrote, the kind of report, the app’s version and language, how long the form was open (which the server uses only to tell people from robots, and does not pass on) and, if you give one, your e-mail address for an answer.',
          'A hint report also carries the hint: its technique, its line of notation, the techniques, uniqueness and marks settings it was found under, where it came from (the hint button, a step the hint offered, Scan or Check), and whether the app found it agrees with the solution.',
          'While “Include the board” is ticked, the report carries the board as it stands, as a position link; only if you tick “Include my browser’s details” does it carry your browser’s user agent (its name and system, sometimes the device model).',
          'The server checks the report and passes it on as an e-mail to Anders Imenes, who runs sudokUI; it keeps no copy itself. The IP address the report came from is read only to refuse floods, in memory, as above. Letters to feedback@sudokui.app reach the same inbox.',
          'Cloudflare carries the mail through its Email Routing and keeps a log of each letter it handles, with its sender, recipient and subject, for 31 days; that log clears itself, and deleting cannot reach it sooner. Cloudflare, Inc. is in the United States, and the mail passes through it under its data processing terms (the EU–US Data Privacy Framework and the EU’s standard contractual clauses).',
          'The inbox itself is with an ordinary mail provider. A report or a letter is kept there until it has been dealt with, at most 12 months, and then deleted, together with any answer to it.',
          'Anders Imenes, in Norway, is responsible for this (the data controller). A report is handled on the basis of your consent, given by sending it, to fix what it describes or to answer you; you can withdraw it at any time, and what you sent is then deleted.',
          'You can ask for a copy of what you sent, also in a machine-readable form, to have it corrected or deleted, or its handling restricted, by writing to feedback@sudokui.app, and you can complain to Datatilsynet, the Norwegian Data Protection Authority.'
        ]
      },
      {
        heading: 'Scan: the camera and a picture you choose',
        paragraphs: [
          'Scan, under New and in Import, reads a printed puzzle from a picture. The app reads a picture only when you choose one with “Photo or file” (your phone may offer to take it with the camera app), and it asks the browser for the camera only when you tap “Camera”, under New or in Import: the camera’s picture is then shown in the dialog, and one frame of it is read only when you tap “Snap”.',
          'The picture is read on your device by the app’s own code and is never sent, to sudokui.app or anywhere else, and it is not kept: the digits read land on the board for you to check, as a puzzle being typed in, and a small grey copy of the grid as the scanner saw it stays beside them in memory while you check, gone when you press “Check & play” or cancel, or reload.',
          'The camera turns off once the digits read are on the board, when you press Cancel and when the dialog closes; if the frame could not be read, or too few digits in it, it stays on so you can try again. Scanning sends no line of its own: a game begun from a scanned grid counts as a new puzzle, as above.'
        ]
      },
      {
        heading: 'Paste: the clipboard',
        paragraphs: [
          'Paste, under New and in Import, asks the browser for the text on your clipboard only when you tap it; your browser may ask you first. The text goes into Import’s box, on your device, exactly as if you had pasted it by hand; it is never sent, to sudokui.app or anywhere else.',
          'If the browser hands nothing over, nothing is read. Reading the clipboard sends nothing; what Import sends when you ask for a rating is described above.'
        ]
      },
      {
        heading: 'What is never collected',
        paragraphs: [
          'No account, no password, no cookie, no fingerprint, no advertising, no third-party script, and no e-mail address unless you give one in a report or write to feedback@sudokui.app. Your games, pencil marks, statistics, technique record, daily streak, list of finished puzzles and personal rating stay in your browser’s storage, on your device, and leave it only in the ways this page describes.',
          'With the app open in more than one tab or window, one of them plays at a time and the others write nothing: the one that plays keeps a random name for itself in the same storage, so a tab that wakes up after the browser paused it can tell at once that it no longer plays. That name is never sent, and the tabs pass the play to each other inside the browser alone.',
          'In each tab’s own history the app also notes whether it has started on that page and, when it reloads itself, why; the browser keeps these notes with the tab’s history, they say nothing about you, and they are never sent.',
          'Your settings are kept in the same storage, and among them whether you have ever chosen a theme yourself, the year the Christmas look last came on by itself and, while it is on, the year of its season and the theme it took the place of: so the look comes on by itself in December only if you never chose one, once a season, and your own theme comes back on 1 January. Which theme you use is never sent.',
          'The app keeps a list on your device of the puzzles you finish: the puzzle itself, the day and the help you had. It also keeps the help on puzzles you have not finished, at most 2,000 of them. It has no times and no moves. The list is kept whichever rating you choose, and also while your progress is hidden. Your rating is worked out from it, on your device, and none of it is ever sent. Of your rating, the counts above say only whether it is on.',
          '“Save a copy”, under You, writes your progress to a file, and you decide where it goes. On a phone or a tablet, “Send a copy” hands the same file to your device’s share menu, and the app or device you choose there gets it.',
          'The copy holds that list, the help on puzzles you have not finished, your solves and times for each level, summed week by week, your technique record, S puzzle results and title, which dailies and Advent doors you solved, and which you had help on. It has no settings, no game in progress and nothing that waits to be sent. Anyone who has the file can read it.',
          'A copy you bring in is read on your device and put beside what is there, and nothing is sent for it. If it has a daily or a door that you had not solved on this device, no time is sent or offered for it from here. So that no game is counted twice, the app keeps its counts under made-up names, which are in the file. They say nothing about you and are never sent.',
          'To remove saved games, S puzzle progress, best times, streaks, technique records, your list of finished puzzles, your rating, what came in with a copy and unsent results from this browser, go to Settings → Data and Privacy → Erase play history. This keeps your settings and offline access. “Start over” under your rating removes only the list, the rating and the title. Copies you have saved stay where you put them. Results already sent and anonymous counts remain on the server.'
        ]
      },
      {
        heading: 'Who runs this, and how to check',
        paragraphs: [
          'sudokUI is run from Norway by its author, Anders Imenes, and served by Cloudflare. The source code, including everything this page describes, is public: {source}. Questions and corrections are welcome at feedback@sudokui.app, or as an issue there.'
        ]
      }
    ],
    updated: 'Last changed: December 2026.'
  },
  nb: {
    name: 'Personvern',
    title: 'Personvern: hva sudokUI sender',
    description:
      'Hva sudokUI teller når du spiller på nett, hvordan du slår av tellingen og hva du sender når du deler en stilling eller tiden din på dagens oppgave.',
    h1: 'Hva sudokUI sender, og hva appen beholder',
    lead:
      'Løsningen beregnes på enheten din. Når du spiller på nett, melder appen som standard fra om spill som startes og fullføres, uten spiller-ID. Du kan slå av tellingen i Innstillinger. Nedenfor ser du hva mer du kan sende når du deler en stilling, sender inn tiden din på dagens oppgave eller gir tilbakemelding.',
    sections: [
      {
        heading: 'Dette sender appen som standard når du spiller på nett',
        paragraphs: [
          'Appen sender en kort melding til sudokui.app ved første trekk og når du løser oppgaven. Den sier om du startet eller fullførte dagens sudoku, en ny oppgave, en øvingsoppgave eller en som ble åpnet fra en lenke noen delte. For en oppgave i julekalenderen oppgis også lukenummeret, fra 1 til 24.',
          'Hver melding inneholder språket appen er satt til, oppgavens nivå, om appen kjører installert, som appen fra Google Play eller i en nettleserfane, og appens versjon.',
          'Når du fullfører, oppgir appen løsetiden avrundet ned til nærmeste 15 sekunder. Alle tider på to timer eller mer havner i samme gruppe. Et ja eller nei sier om du brukte hjelp. Hvilken hjelp du brukte, oppgis ikke.',
          'Ved første trekk sier meldingen også hvilken vanskelighetsgrad du har valgt å se (HoDoKu, sudokUI eller skjult mens du spiller), og om personlig rating er slått på. Bare dette valget sendes, aldri ratingen eller tittelen din. Meldingen når du fullfører, sier ingenting om dette, siden løsetiden din står i den.',
          'For en ny oppgave sier begge meldingene hvordan den ble valgt, med ett svar fra denne listen: et nivå, Nybegynner, Mareritt, en S-oppgave, en vanskelighetsgrad du siktet mot, «Utfordre meg», «Overrask meg», din egen oppgave (skrevet inn, limt inn eller skannet) eller en annen måte, for eksempel det første spillet appen åpner eller en oppgave du åpnet fra en side under Lær. De sier aldri hvilken oppgave det var, eller hvilken vanskelighetsgrad du siktet mot. Dette utelates hvis siden er lukket eller lastet på nytt etter at du valgte.',
          'Tjeneren legger til landet tilkoblingen kom fra, slik Cloudflare oppgir det, og beholder tallene i tre måneder i Cloudflares Workers Analytics Engine. Bare hver dags summer beholdes lenger, uten sluttdato, i databasen til sudokui.app: hvor mange spill som ble påbegynt og hvor mange som ble løst den dagen, alles spill sammen, med øvingsoppgaver og løste spill sendt sent talt for seg, og ingenting annet.',
          'Meldingene inneholder ingen navn, konto, informasjonskapsel, enhets-ID eller IP-adresse. Tjeneren bruker IP-adressen i minnet for å begrense store mengder forespørsler. Den leser nettleserens brukeragent (navn, system og av og til enhetsmodell) for å utelate søkemotorer, forhåndsvisninger, nettlesere uten brukergrensesnitt og testverktøy. Verken adressen eller brukeragenten lagres.',
          'Ingen identifikator knytter ett spill til et annet. Som standard lagres ingenting på enheten din for denne tellingen. Uten nett sender appen ingen slike meldinger og lagrer ingen til senere.',
          'Det sendes ingen startmelding når du bare åpner en ny oppgave. Å sette inn et tall, et notat eller en farge eller å vise kandidater teller som første trekk.',
          'En øvingsoppgave kan åpnes et stykke ut i løsningen, med tall og kandidater appen har satt inn; den telles først når du gjør ditt eget første trekk i den. En stilling noen deler med deg, eller et brett du limer inn, som åpnes med noe av dette, teller som påbegynt når det åpnes.',
          'Å starte oppgaven du holder på med på nytt før du har løst den, eller velge den igjen mens den fortsatt står på brettet, teller ikke som et nytt spill; å spille en oppgave på nytt etter at du har løst den, gjør det, også om du angret det siste tallet.',
          'På den private administrasjonssiden anslås løsetider per nivå ut fra nye spill, dagens sudoku og kalenderluker som er meldt inn som løst uten hjelp. Medianen vises fra ti slike løsninger. Meldingene sier ikke om tiden teller som rekord. Derfor kan anslaget omfatte omstarter, importerte oppgaver som var delvis løst, og resultater fra eldre versjoner.'
        ]
      },
      {
        heading: 'Telling av spill uten nett',
        paragraphs: [
          'I innstillingene finnes bryteren «Hjelp til å telle spill, også uten nett». Den er av til du slår den på. Når den er på, beholder appen de samme linjene på enheten din mens du er uten nett, og sender dem, merket som sendt sent, neste gang den er åpen på nett.',
          'Den husker også dagen den første gang telte et spill med bryteren på, slik at en linje kan si om denne enheten hadde spilt en tidligere dag. Begge deler slettes i det øyeblikket du slår bryteren av.',
          'Fortsatt ingen identifikator: linjene er de samme som over, pluss «sendt sent», «telling på» og «spilt før». De lar tallene anslå hvor mye som spilles uten nett, uten å følge noen.'
        ]
      },
      {
        heading: 'Slik slår du av tellingen',
        paragraphs: [
          'I innstillingene finnes også «Hold denne enheten utenfor tellingen». Når den er på, sender appen ingen av disse linjene fra denne enheten, heller ikke linjen for en vanskelighetsgrad du sjekker i Importer eller på nettsiden «Vanskelighetsgrad i sudoku», eller for en lenke eller et bilde du deler (se under), verken på nett eller uten, og sletter det den andre bryteren hadde beholdt.',
          'Selve innstillingen huskes på enheten din, som de andre innstillingene, fordi du har bedt om det. Den gjelder i alle vanlige vinduer i nettleseren du slår den på i, men ikke i private vinduer; en app lagt til på en hjemskjerm kan ha egne innstillinger, så slå den på der også.',
          'Slår du den av igjen midt i et spill, melder appen fra om at spillet er påbegynt i det øyeblikket, og om at det er fullført når du løser det, med de samme opplysningene som for andre spill. En oppgave du bare har åpnet, telles som vanlig fra ditt første trekk, og en du alt har løst, meldes det ikke fra om.',
          'Denne innstillingen gjelder meldinger fra appen. Tjeneren kan ikke se den når den mottar en forespørsel. En delingslenke, en lenke til dagens sudoku, forsiden eller julekalenderens side som åpnes fra utsiden av sudokui.app, kan fortsatt telle som et besøk.',
          'Tider for dagens sudoku sendes fortsatt når du trykker på knappen, eller av seg selv når du har slått det på. Du kan også fortsatt sende inn tiden for en kalenderluke.'
        ]
      },
      {
        heading: 'Tidene på dagens sudoku',
        paragraphs: [
          'Etter en løsning uten hjelp kan du velge «Send inn tiden min» på seiersskjermen på oppgavens dag og opptil en uke senere. Appen sender resultatet bare hvis du trykker på knappen eller slår på automatisk innsending.',
          'Appen sender oppgavenummeret, tiden din i sekunder, det ferdige brettet, en bekreftelse på at du løste oppgaven uten hjelp, antall hint (null) og et tilfeldig merke for dagen.',
          'Resultatet blir på enheten din til tjeneren svarer. Mister du nettet, er tjeneren opptatt, lukkes appen eller går spillet over til en annen fane, prøver appen på nytt neste gang den er på nett. Det samme merket hindrer dobbelttelling. Ved et endelig avslag stopper forsøkene.',
          'Tjeneren kontrollerer brettet og lagrer tiden i et intervall på 15 sekunder sammen med oppgavenummeret, merket, mottaksdagen og de to feltene som bekrefter at du ikke fikk hjelp. Brettet slettes etter kontrollen. Alle tider på to timer eller mer havner i samme intervall. Hver dag har sitt eget uavhengige merke.',
          'For dagens sudoku og kalenderlukene lagrer appen merket, innsendt tid og den siste oppsummeringen i denne nettleseren. Disse opplysningene lagres separat fra listen over nylige løsninger. Begge deler slettes når du sletter spillhistorikken.',
          'Når du har sendt inn en tid, tilbyr seiersskjermen en bryter, «Send inn tiden min på dagens oppgave automatisk», og den samme bryteren finnes i innstillingene. Den er av til du slår den på. Bryteren huskes på enheten din, som de andre innstillingene.',
          'Appen sender da de samme opplysningene for hver ny dagsoppgave du løser uten hjelp. Den sender aldri en løsning der du har fått hjelp. Du ser statusen på seiersskjermen. Er bryteren av når appen sjekker køen, fjernes ventende automatiske innsendinger. Resultater du selv har bedt om å sende, kan fortsatt sendes på nytt.',
          'Dine egne løsninger av dagens oppgave, tiden og om du fikk hjelp, beholdes også på enheten, høyst 31 dager av dem, slik at linjen for å dele dem kan sendes igjen etter at seiersskjermen er lukket; de forlater enheten bare på måtene denne siden beskriver. Dagen og hjelpen står også i listen over oppgavene du har fullført (se under). Den listen beholdes til du sletter den, og den inneholder ingen tider.',
          'Løser du dagens oppgave på nytt på samme enhet, står den første løsningen din som resultatet, og ingen annen tid fra deg sendes inn for den. Løste du den uten hjelp første gang, og ble tiden aldri sendt, tilbyr seiersskjermen for den nye løsningen å sende den, og med bryteren på sendes den av seg selv etter en løsning uten hjelp.',
          'Hjelp du har brukt på dagens oppgave, følger også med den. Har du brukt hjelp før du løste den, sendes eller tilbys ingen tid for den, selv om du starter den på nytt og løser den uten hjelp. Det samme gjelder kalenderlukene. For å vite dette husker appen hvilke oppgaver og luker du har fått hjelp på, høyst 31 dagsoppgaver og 48 luker. Dette forlater enheten bare i en kopi du selv lagrer eller sender, og slettes når du sletter spillhistorikken.'
        ]
      },
      {
        heading: 'Lukene i julekalenderen',
        paragraphs: [
          'Fra 1. til 24. desember har appen en julekalender: luke 1 åpner 1. desember, etter datoen på enheten din, og én til hver dag, med den samme oppgaven for alle.',
          'Du kan velge «Send inn tiden min» etter en løsning uten hjelp den dagen luken åpner eller opptil en uke senere, senest 31. desember. Appen sender de samme opplysningene som for dagens sudoku, med et eget nummer og et tilfeldig merke for luken. Når fristen er ute, fjernes usendte resultater fra køen.',
          'Automatisk innsending for dagens sudoku gjelder aldri kalenderlukene. For hver luke kontrollerer tjeneren brettet og lagrer de samme opplysningene som for dagens sudoku.',
          'Når du starter eller fullfører en oppgave i julekalenderen, følger lukenummeret med i den vanlige tellingen.',
          'En lenke til en luke som åpnes fra utsiden av sudokui.app, teller en landing slik en delt lenke gjør (se under), med hvilken luke det er og lukens nivå når den er åpen, og det gjør også kalenderens egen side, /nb/julekalender/ (/advent/, /es/calendario-de-adviento/, /de/adventskalender/, /fr/calendrier-de-l-avent/), åpnet fra utsiden av sudokui.app, slik forsiden gjør (se under).',
          'Linjen for en luke, delt fra seiersskjermen eller delingsvinduet, teller som linjen til en luke, med hvilken luke; en oppgavelenke, en stillingslenke eller et bilde som deles fra en luke, sier også hvilken luke (se under).',
          'Dine egne løsninger av lukene, tiden og om du fikk hjelp, beholdes på enheten din sammen med løsningene av dagens sudoku, høyst 48 av dem, slik at kalenderen kan merke lukene du har løst, og linjen kan deles igjen; de forlater enheten bare på måtene denne siden beskriver. Hvilke luker du har løst, lagres også til du sletter spillhistorikken, og en kopi av fremgangen din (se under) viser dem.'
        ]
      },
      {
        heading: 'Resultater for dagens sudoku og julekalenderen',
        paragraphs: [
          'Seiersskjermen og delingsvinduet kan hente resultatene for oppgaven separat. Forespørselen oppgir hvilken oppgave det gjelder og inneholder ingen spilleropplysninger.',
          'Alle kan se antall innsendte tider for løsninger uten hjelp. Fra ti innsendte tider vises også en typisk tid. Vi utelater de raskeste og de langsomste 30 % (avrundet ned på hver side) og tar gjennomsnittet av resten.',
          'Vi runder av til fem minutter til vi har tretti tider. Deretter runder vi av til hele minutter under 20 minutter og ellers til fem minutter. Anslaget oppdateres først når det har kommet ti nye tider.',
          'Enkelttider blir på tjeneren. Ingen plassering vises. Den private administrasjonssiden viser antall tider for hver kalenderluke og, fra ti tider, medianen fra intervallene på 15 sekunder.',
          'Når fristen for å sende inn tider er ute, sammenligner vi tre vurderinger av oppgaven (sudokUI, SE og HoDoKu) med mediantidene. Bare dagens sudoku og kalenderluker med minst ti innsendte tider uten hjelp er med. Den private siden viser hvor ofte hver vurdering traff på hvilken oppgave som tok lengst tid. Din egen rating blir på enheten.'
        ]
      },
      {
        heading: 'Deling av lenker, tekst og bilder',
        paragraphs: [
          'En delt lenke viser hvilken oppgave det gjelder, og kan inneholde nivå, HoDoKu-vanskelighetsgrad og opptil tre teknikknavn. En utfordringslenke inneholder også tiden din i sekunder.',
          'Med «Stillingen min» inneholder delen etter #s= også tallene du har fylt inn, notater i hjørnene og i midten, utelukkede kandidater, farger og innstillingen for Autokandidater. Alle med hele lenken kan åpne stillingen.',
          'Nettleseren sender ikke denne delen når den henter siden. Stillingen er heller ikke med i meldingen som teller delingen. Tar du med brettet i en tilbakemelding, sendes stillingen til sudokUI.',
          'Når du er på nett, teller appen lenker og bilder du deler, kopierer eller lagrer. Den oppgir typen lenke (oppgave, stilling, utfordring, resultat fra dagens sudoku eller en kalenderluke) eller bilde (brettet eller en vanskelighetsgrad, fra Importer eller nettsiden «Vanskelighetsgrad i sudoku»). Meldingen sier ikke om bildet viser et hint.',
          'Meldingen sier om innholdet gikk via delingsmenyen, ble kopiert eller ble lagret. Den inneholder nivået, eventuelt lukenummer (1 til 24), om appen kjører installert, som appen fra Google Play eller i en nettleserfane, og appens versjon. Den inneholder verken lenken, teksten, bildet, delingsstedet eller mottakeren.',
          'Som for linjene over legger tjeneren til landet og beholder tallet i tre måneder, leser adressen bare for å avvise flommer og brukeragenten bare for å holde roboter utenfor, og skriver ned ingen av delene. Ingenting lagres på enheten din for linjen: uten nett, eller når denne enheten holdes utenfor tellingen, sendes ingenting.',
          'Bildet lages på enheten din og sendes aldri til sudokui.app, og det samme gjelder bildet av en vanskelighetsgrad, som viser tallet på skalaen sin, med nivået der det finnes, og ingenting av oppgaven.',
          'Om bildet av brettet viser kandidatene eller notatene dine og fargene dine, og om et bilde har linjen som nevner sudokui.app (ett valg for begge bildene, enten det gjøres i delingsvinduet, i Importer eller på nettsiden «Vanskelighetsgrad i sudoku»), huskes på enheten din til neste bilde, og ingen andre steder.',
          'Å kopiere tegnstrengen, eller stillingen som tekst (rutenettet med kandidater), eller å gi en av dem til delingsmenyen på enheten din, sender ingenting.'
        ]
      },
      {
        heading: 'Besøk fra andre nettsteder og apper',
        paragraphs: [
          'Når noen åpner en delt lenke, en lenke til dagens sudoku, forsiden eller julekalenderens side, hver av dem på et hvilket som helst av de fem språkene, fra utsiden av sudokui.app, teller tjeneren én landing, med hvilken av disse det var, oppgavens nivå der det finnes et, for en luke i julekalenderen hvilken luke, for en lenke fra en av sudokUIs egne videoer hvilken video, landet og ett ord for hvor den ble åpnet fra.',
          'Ordet kommer fra det nettleseren oppgir om hvor lenken ble åpnet fra: for et annet nettsted vanligvis bare adressen til det nettstedet, på Android noen ganger navnet på appen. Selve adressen beholdes ikke.',
          'Når nettleseren ikke oppgir noe, eller bare oppgir navnet på Android-appen som åpnet lenken, leser tjeneren én merkelapp i selve lenken, utm_source, som noen KI-assistenter legger til lenkene de gir (ChatGPTs er utm_source=chatgpt.com): er den adressen til ChatGPT, Perplexity, Claude, Gemini eller Copilot, blir ordet «en KI-assistent».',
          'sudokUI setter den samme merkelappen på egne lenker, fra en lukket liste der hver verdi gir ordet i parentes: utm_source=reddit (Reddit), enjoysudoku (Enjoy Sudoku-forumet), hackernews (Hacker News), facebook (Facebook), discord (Discord), fediverse (Lemmy eller Mastodon), youtube (YouTube), social (et annet sosialt nettsted eller en annen sosial app).',
          'De øvrige verdiene er chat (en chatapp eller et chatnettsted), mail (en e-postapp eller e-post på nettet), github (GitHub), sudoku (et annet sudokunettsted), directory (en appkatalog), press (et nyhetsnettsted) eller poster (en plakat eller løpeseddel: merkelappen på QR-koden på plakatene og løpesedlene).',
          'Lenkene ved sudokUIs egne videoer på YouTube sier hvilken video de hører til: utm_source=youtube-app, youtube-rating, youtube-short eller youtube-lesson. Alle gir ordet YouTube, og kortnavnet på videoen (app, rating, short eller lesson) beholdes sammen med ordet. Oppgir nettleseren adressen til YouTube, leser tjeneren likevel merkelappen, men bare for å se hvilken video det var. Merkelappen sier aldri hvem som kom.',
          'En slik merkelapp sier hva slags sted lenken ble delt på, aldri hvem som delte den; alle andre verdier ignoreres. Ingenting annet i lenken leses for dette ordet, og av merkelappen beholdes bare ordet den gir og, for en video, kortnavnet.',
          'De andre mulige kildene er ingen (en lenke du skriver inn eller åpner fra et bokmerke, eller en app som ikke oppgir noen kilde), en søkemotor, en KI-assistent eller et annet nettsted eller en annen app. En appkatalog kan for eksempel være AlternativeTo.',
          'Ingen landing telles når nettleseren allerede har sudokUI lagret og åpner lenken eller forsiden selv, eller når sudokUI-appen fra Google Play åpner den (se under); kalenderens side åpner appen aldri selv, så et besøk der fra utsiden av sudokui.app telles også da. Hvem som åpnet den, registreres ikke.'
        ]
      },
      {
        heading: 'Appen fra Google Play',
        paragraphs: [
          'sudokUI-appen på Google Play er dette nettstedet, åpnet av nettleseren på telefonen din i et eget vindu. Den sender nøyaktig det denne siden beskriver og ikke noe mer, og den ber ikke om noen Android-tillatelser.',
          'Den åpner sudokui.app med én markør i adressen, from=play, den samme på alle telefoner, og setter den samme markøren på en sudokui.app-lenke du trykker på i en annen app, når telefonen din åpner lenken i appen.',
          'Siden leser markøren når den starter, og bruker den bare til to ting: for at linjene over skal si at den kjører som appen fra Google Play, og for at den verken skal foreslå å installere sudokUI fra nettleseren eller å teste appen (se under).',
          'Markøren holdes i minnet mens siden er åpen, og tas ut av adressen med en gang; når siden laster seg inn på nytt av seg selv, for eksempel for å ta i bruk en ny versjon, setter den markøren tilbake i adressen for den omlastingen. Ingenting lagres for den på enheten din, bortsett fra at en linje som tas vare på mens du er uten nett, med «Hjelp til å telle spill, også uten nett» på, sier appen fra Google Play, slik den ville sagt på nett.',
          'Å åpne appen, eller en lenke i den, telles ikke som en landing: tjeneren kjenner igjen åpningen på den samme markøren, eller på navnet til appen, android-app://app.sudokui, der nettleseren oppgir det som stedet siden ble åpnet fra, og skriver ned ingen av delene.',
          'Spillene og innstillingene dine, bryterne over blant dem, beholdes i lagringen til den nettleseren for sudokui.app, så de er de samme i appen og i nettleseren. Google Play registrerer at du installerte appen, etter Googles egne personvernregler; sudokUI ser bare det Google viser alle utviklere: summer, som antall installasjoner per land, og anmeldelsene folk legger ut offentlig.',
          'Fram til 1. mars 2027 inviterer sudokui.app spillere til å hjelpe til med å teste appen, med en lenke til testgruppen på Google Grupper: i Innstillinger, og nederst på seiersskjermen etter den femte sudokuen du har løst og deretter hver 25. Invitasjonen vises bare når sudokui.app er åpnet i en nettleser som oppgir at den kjører på Android, ikke i appen fra Google Play eller i sudokUI installert fra nettleseren.',
          'Om den skal vises, avgjøres på enheten din ut fra nettleserens brukeragent, om sudokUI kjører som app, datoen og hvor mange sudokuer du har løst; ingenting sendes eller lagres for den, og lenken forteller ikke Google hvilken side du kom fra. Du blir med på Googles nettsted, med en Google-konto og etter Googles egne personvernregler. Den som lager sudokUI, styrer gruppen og kan se hvem som er med; det kan ikke de andre medlemmene.'
        ]
      },
      {
        heading: 'Sjekke en oppgaves vanskelighetsgrad i Importer',
        paragraphs: [
          'Når du limer inn en oppgave i Importer, regner appen ut nivået og vanskelighetsgraden på enheten din (HoDoKus, og også sudokUIs når du har valgt den), og viser dem før du laster den inn bare når du trykker «Vis vanskelighetsgrad»; fra da av og til vinduet lukkes, viser den vanskelighetsgraden for hver oppgave du limer inn.',
          'Når den viser en, sender appen én linje mens du er på nett: at en vanskelighetsgrad ble sjekket, nivået som ble vist, om appen kjører installert, som appen fra Google Play eller i en nettleserfane, og appens versjon. Ikke oppgaven, ikke HoDoKu-vanskelighetsgraden, ikke hvor den kom fra. En oppgave som limes inn uten at du trykker «Vis vanskelighetsgrad», sender ingenting.',
          'Linjen sendes én gang per oppgave mens siden er åpen: å endre feltet uten å endre oppgaven, lime inn den samme oppgaven igjen eller åpne Importer på nytt sender ikke mer; hvilke oppgaver som er telt, huskes bare i minnet, så ingenting lagres på enheten din, og laster du siden på nytt, begynner det forfra.',
          'En oppgave appen ikke kan laste inn, viser ingen vanskelighetsgrad og sender ingenting, og mens vanskelighetsgraden er skjult under spillet, tilbyr Importer ingen og sender ingenting. Vanskelighetsgraden regnes ut på enheten din, og oppgaven sendes ikke for det.',
          'Som for linjene over legger tjeneren til landet og beholder tallet i tre måneder, leser adressen bare for å avvise flommer og brukeragenten bare for å holde roboter utenfor, og skriver ned ingen av delene. Den teller ikke som et spill. Uten nett, eller når denne enheten holdes utenfor tellingen, sendes ingenting og ingenting beholdes.'
        ]
      },
      {
        heading: 'Sjekke en oppgaves vanskelighetsgrad på nettsiden «Vanskelighetsgrad i sudoku»',
        paragraphs: [
          'Nettsiden «Vanskelighetsgrad i sudoku», /nb/sudoku-difficulty-rating/ (/sudoku-difficulty-rating/, /es/sudoku-difficulty-rating/, /de/sudoku-difficulty-rating/, /fr/sudoku-difficulty-rating/), regner ut vanskelighetsgraden til en oppgave du limer inn når du trykker «Vurder denne oppgaven», med appens egen motor, på enheten din: siden henter motoren først da, og oppgaven sendes aldri noe sted.',
          'Når den viser en vanskelighetsgrad, sender siden én linje mens du er på nett, den samme linjen som Importer sender, men som sier at den kom fra denne siden: at en vanskelighetsgrad ble sjekket, nivået som ble vist, at det var denne siden, og appens versjon. Ikke oppgaven, ikke HoDoKu-vanskelighetsgraden, ikke nøkkeltrinnet, ikke hvor den kom fra.',
          'Linjen sendes én gang per oppgave mens siden er åpen; hvilke oppgaver som er telt, huskes bare i minnet, og laster du siden på nytt, begynner det forfra. En oppgave appen ikke kan laste inn, viser ingen vanskelighetsgrad og sender ingenting, og «Vis nøkkeltrinnet» sender ingenting.',
          'Å lagre eller dele et av sidens tre bilder av en vanskelighetsgrad sender delingslinjen over, slik bildet fra Importer gjør, og linjen sier ikke hvilket av de tre det var. Å kopiere vanskelighetsgradene som tekst sender ingenting.',
          'Siden leser to ting appen har lagret i denne nettleseren for sudokui.app: «Hold denne enheten utenfor tellingen», så siden ikke sender noe når den er på, og valget om linjen som nevner sudokui.app på bildet.',
          'Som for linjene over legger tjeneren til landet og beholder tallet i tre måneder, leser adressen bare for å avvise flommer og brukeragenten bare for å holde roboter utenfor, og skriver ned ingen av delene. Den teller ikke som et spill. Uten nett sendes ingenting og ingenting beholdes.'
        ]
      },
      {
        heading: 'Hvis du skriver: meldinger og e-post',
        paragraphs: [
          '«Send tilbakemelding», i Innstillinger og under Info, og «Ser det feil ut?», under et hint, åpner et skjema. Bare når du trykker på Send, sender appen det du skrev, hva slags melding det er, appens versjon og språk, hvor lenge skjemaet var åpent (som tjeneren bare bruker til å skille mennesker fra roboter, og ikke sender videre) og, hvis du oppgir en, e-postadressen din for å få svar.',
          'En melding om et hint har også med hintet: teknikken, linjen med notasjon, innstillingene for teknikker, entydighet og notater det ble funnet med, hvor det kom fra (hint-knappen, et steg hintet tilbød, Skann eller Sjekk), og om appen fant at det stemmer med løsningen.',
          'Så lenge «Ta med brettet» er krysset av, har meldingen med brettet slik det står, som en stillingslenke; bare hvis du krysser av for «Ta med detaljer om nettleseren min», har den med brukeragenten til nettleseren din (navnet og systemet, noen ganger enhetsmodellen).',
          'Tjeneren sjekker meldingen og sender den videre som en e-post til Anders Imenes, som driver sudokUI; selv beholder den ingen kopi. IP-adressen meldingen kom fra, leses bare for å avvise flommer, i minnet, som over. Brev til feedback@sudokui.app kommer til den samme innboksen.',
          'Cloudflare frakter e-posten gjennom Email Routing og fører en logg over hvert brev selskapet håndterer, med avsender, mottaker og emne, i 31 dager; loggen tømmer seg selv, og sletting kan ikke nå den før. Cloudflare, Inc. holder til i USA, og e-posten går gjennom selskapet etter databehandlingsvilkårene deres (EU–USA-rammeverket for personvern og EUs standardkontraktsbestemmelser).',
          'Selve innboksen ligger hos en vanlig e-postleverandør. En melding eller et brev beholdes der til saken er behandlet, høyst i 12 måneder, og slettes så, sammen med et eventuelt svar.',
          'Anders Imenes, i Norge, er ansvarlig for dette (behandlingsansvarlig). En melding behandles på grunnlag av samtykket ditt, som du gir ved å sende den, for å rette det den beskriver eller svare deg; du kan trekke det tilbake når som helst, og det du sendte, slettes da.',
          'Du kan be om en kopi av det du sendte, også i et maskinlesbart format, om å få det rettet eller slettet, eller om at behandlingen begrenses, ved å skrive til feedback@sudokui.app, og du kan klage til Datatilsynet.'
        ]
      },
      {
        heading: 'Skann: kameraet og et bilde du velger',
        paragraphs: [
          'Skann, under Ny og i Importer, leser en trykt oppgave fra et bilde. Appen leser et bilde bare når du velger et med «Bilde eller fil» (telefonen kan tilby å ta det med kameraappen), og den ber nettleseren om kameraet bare når du trykker «Kamera», under Ny eller i Importer: da vises kamerabildet i vinduet, og ett bilde fra det leses først når du trykker «Ta bilde».',
          'Bildet leses på enheten din av appens egen kode og sendes aldri, verken til sudokui.app eller noe annet sted, og det beholdes ikke: sifrene som ble lest, havner på brettet så du kan sjekke dem, som en oppgave du skriver inn, og en liten grå kopi av rutenettet slik skanneren så det, ligger ved siden av i minnet mens du sjekker, og forsvinner når du trykker «Sjekk og spill» eller avbryter, eller laster siden på nytt.',
          'Kameraet slås av så snart sifrene som ble lest, står på brettet, når du trykker Avbryt og når vinduet lukkes; kunne bildet ikke leses, eller for få sifre i det, står det på så du kan prøve igjen. Skanning sender ingen egen linje: et spill som begynner fra et skannet rutenett, telles som en ny oppgave, som over.'
        ]
      },
      {
        heading: 'Lim inn: utklippstavlen',
        paragraphs: [
          'Lim inn, under Ny og i Importer, ber nettleseren om teksten på utklippstavlen din bare når du trykker på den; nettleseren kan spørre deg først. Teksten havner i feltet i Importer, på enheten din, akkurat som om du hadde limt den inn selv; den sendes aldri, verken til sudokui.app eller noe annet sted.',
          'Gir nettleseren ingenting fra seg, leses ingenting. Å lese utklippstavlen sender ingenting; hva Importer sender når du ber om en vanskelighetsgrad, står over.'
        ]
      },
      {
        heading: 'Hva som aldri samles inn',
        paragraphs: [
          'Ingen konto, ingen passord, ingen informasjonskapsel, ingen digitale fingeravtrykk, ingen reklame, ingen skript fra tredjeparter, og ingen e-postadresse med mindre du oppgir en i en melding eller skriver til feedback@sudokui.app. Spillene dine, notatene, statistikken, teknikkoversikten, rekken på dagens sudoku, listen over fullførte oppgaver og din personlige rating blir i nettleserens lagring, på enheten din, og forlater den bare på måtene denne siden beskriver.',
          'Er appen åpen i flere faner eller vinduer, spiller én av dem om gangen, og de andre skriver ingenting: den som spiller, beholder et tilfeldig navn på seg selv i den samme lagringen, slik at en fane som våkner etter at nettleseren satte den på pause, straks ser at den ikke lenger spiller. Navnet sendes aldri, og fanene gir turen videre til hverandre bare inne i nettleseren.',
          'I hver fanes egen historikk noterer appen også om den har startet på den siden, og hvorfor, når den laster seg inn på nytt; nettleseren beholder disse notatene sammen med fanens historikk, de sier ingenting om deg, og de sendes aldri.',
          'Innstillingene dine beholdes i den samme lagringen, og blant dem om du noen gang har valgt et tema selv, året juletemaet sist kom på av seg selv og, mens det er på, året for sesongen og temaet det tok plassen til: slik kommer juletemaet på av seg selv i desember bare hvis du aldri har valgt et, én gang hver sesong, og ditt eget tema kommer tilbake 1. januar. Hvilket tema du bruker, sendes aldri.',
          'Appen lagrer en liste på enheten din over oppgavene du fullfører: selve oppgaven, dagen og hjelpen du hadde. Den lagrer også hjelpen du har fått på oppgaver du ikke har fullført, høyst 2\u00a0000 av dem. Listen har verken tider eller trekk. Den lagres enten du har valgt HoDoKu eller sudokUI, og også mens fremgangen din er skjult. Ratingen din regnes ut fra listen, på enheten din, og ingenting av dette sendes noen gang. Det eneste tellingen ovenfor sier om ratingen din, er om den er slått på.',
          '«Lagre en kopi», under Min side, skriver fremgangen din til en fil, og du bestemmer hvor den havner. På mobil og nettbrett gir «Send en kopi» den samme filen til delingsmenyen på enheten, og appen eller enheten du velger der, får den.',
          'Filen inneholder listen, hjelpen på oppgaver du ikke har fullført, løste oppgaver og tider for hvert nivå, lagt sammen uke for uke, teknikkoversikten, resultatene på S-oppgavene og tittelen din. Den viser også hvilke dagsoppgaver og kalenderluker du har løst, og hvilke du fikk hjelp på. Innstillinger, pågående spill og det som venter på å bli sendt, er ikke med. Alle som har filen, kan lese den.',
          'En kopi du henter inn, leses på enheten din og legges til det som er der fra før, og ingenting sendes for den. Inneholder den en dagsoppgave eller en luke du ikke hadde løst på denne enheten, blir ingen tid for den sendt eller tilbudt herfra. For at ingen spill skal telles to ganger, fører appen tellingene under navn den finner på selv, og de navnene står i filen. De sier ingenting om deg og sendes aldri.',
          'Velg Innstillinger → Data og personvern → Slett spillhistorikk for å fjerne lagrede spill, fremgang på S-oppgavene, bestetider, rekker, teknikkstatistikk, listen over fullførte oppgaver, ratingen din, det som kom inn med en kopi, og usendte resultater fra denne nettleseren. Du beholder innstillingene og muligheten til å spille uten nett. «Begynn på nytt» under ratingen din fjerner bare listen, ratingen og tittelen. Kopier du har lagret, blir liggende der du la dem. Innsendte resultater og anonyme tellinger blir på tjeneren.'
        ]
      },
      {
        heading: 'Hvem som driver dette, og hvordan du kan sjekke det',
        paragraphs: [
          'sudokUI drives fra Norge av forfatteren, Anders Imenes, og leveres av Cloudflare. Kildekoden, inkludert alt denne siden beskriver, er åpen: {source}. Spørsmål og rettelser er velkomne på feedback@sudokui.app, eller som en sak der.'
        ]
      }
    ],
    updated: 'Sist endret: desember 2026.'
  },
  es: {
    name: 'Privacidad',
    title: 'Privacidad: qué envía sudokUI',
    description:
      'Qué cuenta sudokUI por defecto cuando juegas en línea, cómo desactivar el recuento y qué envías al compartir una posición o el tiempo del sudoku diario.',
    h1: 'Qué envía sudokUI y qué conserva',
    lead:
      'El sudoku se resuelve en tu dispositivo. Por defecto, cuando juegas en línea, la aplicación informa del inicio y del final de las partidas sin un identificador de jugador. Puedes desactivar el recuento en Ajustes. A continuación verás qué otros datos puedes enviar al compartir una posición, enviar tu tiempo del sudoku diario o mandar un comentario.',
    sections: [
      {
        heading: 'Qué se envía por defecto al jugar en línea',
        paragraphs: [
          'Al hacer el primer movimiento y al resolver el sudoku, la app envía un mensaje breve a sudokui.app. Indica si empezaste o terminaste el sudoku del día, un sudoku nuevo, un sudoku de práctica o uno abierto desde un enlace que alguien compartió. Para el calendario de adviento también indica la casilla, del 1 al 24.',
          'Cada mensaje incluye el idioma en que está la app, el nivel del sudoku, si la app funciona instalada, como la app de Google Play o en una pestaña del navegador, y la versión de la app.',
          'Al terminar, la app indica el tiempo de resolución redondeado hacia abajo en tramos de 15 segundos. Todos los tiempos de dos horas o más se agrupan en un solo tramo. Un sí o un no indica si usaste ayuda, sin especificar cuál.',
          'En el primer movimiento, el mensaje indica también qué dificultad has elegido ver (HoDoKu, sudokUI u oculta mientras juegas) y si tienes activada la puntuación personal. Solo se envía esa elección, nunca tu puntuación ni tu título. El mensaje del final no la incluye, porque lleva tu tiempo.',
          'Si el sudoku es nuevo, los dos mensajes indican cómo se eligió, con una respuesta de esta lista: un nivel, Principiante, Pesadilla, un sudoku con forma de S, una dificultad a la que apuntaste, «Ponme a prueba», «Sorpréndeme», tu propio sudoku (escrito, pegado o escaneado) u otra forma, como la primera partida que abre la app o un sudoku abierto desde una página de «Aprender». Nunca indican qué sudoku era ni a qué dificultad apuntaste. No lo indican si la página se ha cerrado o recargado después de elegirlo.',
          'El servidor añade el país desde el que llegó la conexión, tal como lo indica Cloudflare, y conserva los recuentos durante tres meses en Workers Analytics Engine de Cloudflare. Solo los totales de cada día se conservan más tiempo, sin fecha de fin, en la base de datos de sudokui.app: cuántas partidas se empezaron y cuántas se resolvieron ese día, las de todos juntas, con los sudokus de práctica y las partidas resueltas enviadas tarde contados aparte, y nada más.',
          'Los mensajes no incluyen nombre, cuenta, cookie, identificador del dispositivo ni dirección IP. El servidor usa la dirección IP en memoria para limitar excesos de peticiones. Lee el agente de usuario del navegador (nombre, sistema y a veces modelo del dispositivo) para excluir buscadores, vistas previas, navegadores sin interfaz y herramientas de prueba. No guarda la dirección ni el agente de usuario.',
          'Ningún identificador vincula una partida con otra. Por defecto no se guarda nada en tu dispositivo para este recuento. Sin conexión, la aplicación no envía estos mensajes ni los guarda para más tarde.',
          'Abrir un sudoku nuevo por sí solo no genera un mensaje de inicio. Escribir un número, añadir una nota o un color o mostrar los candidatos cuenta como primer movimiento.',
          'Un sudoku de práctica puede abrirse ya avanzado, con números y candidatos que puso la app; cuenta desde tu propio primer movimiento en él. Una posición que alguien comparte contigo, o un tablero que pegas, que se abre con algo de esto cuenta como empezada al abrirse.',
          'Reiniciar el sudoku que estás jugando antes de resolverlo, o volver a elegirlo mientras sigue en el tablero, no cuenta como una partida nueva; volver a jugarlo después de resolverlo sí, aunque hayas deshecho el último número.',
          'La página privada de administración estima los tiempos por nivel a partir de partidas nuevas, diarias y de adviento que figuran como resueltas sin ayuda. Muestra la mediana a partir de diez partidas de este tipo. Los mensajes no indican si el tiempo cuenta para los récords, así que la estimación puede incluir reinicios, importaciones a medio resolver y resultados de versiones anteriores.'
        ]
      },
      {
        heading: 'Recuento de partidas sin conexión',
        paragraphs: [
          'En Ajustes hay un interruptor, «Ayudar a contar partidas, también sin conexión». Está apagado hasta que lo enciendes. Encendido, la app conserva las mismas líneas en tu dispositivo mientras estás sin conexión y las envía, marcadas como enviadas tarde, la próxima vez que esté abierta en línea.',
          'También recuerda el día en que contó por primera vez una partida con el interruptor encendido, para que una línea pueda decir si este dispositivo ya había jugado otro día. Ambas cosas se borran en el momento en que apagas el interruptor.',
          'Sigue sin haber identificador: las líneas son las mismas de arriba, más «enviada tarde», «recuento activado» y «ya había jugado». Permiten que los recuentos estimen cuánto se juega sin conexión sin seguir a nadie.'
        ]
      },
      {
        heading: 'Cómo desactivar el recuento',
        paragraphs: [
          'En Ajustes también está «Dejar este dispositivo fuera del recuento». Encendido, la app no envía ninguna de estas líneas desde este dispositivo, ni la de una dificultad que consultas en Importar o en la página de dificultad, ni la de un enlace o una imagen que compartes (más abajo), con o sin conexión, y borra lo que hubiera conservado el otro interruptor.',
          'El ajuste en sí se recuerda en tu dispositivo, como tus demás ajustes, porque lo has pedido. Vale en todas las ventanas normales del navegador en el que lo enciendes, no en las privadas; una app añadida a la pantalla de inicio puede tener sus propios ajustes, así que enciéndelo también allí.',
          'Si lo apagas de nuevo en mitad de una partida, la app comunica en ese momento que la partida ha empezado, y que ha terminado cuando la resuelves, con los mismos datos que cualquier otra. Un sudoku que solo has abierto cuenta, como siempre, desde tu primer movimiento, y uno que ya has resuelto no se comunica.',
          'Este ajuste controla los mensajes de la app. El servidor no puede verlo al recibir una petición. Un enlace compartido, el del sudoku del día, la página de inicio o la página del calendario de adviento, abiertos desde fuera de sudokui.app, pueden seguir contando como una visita.',
          'Los tiempos del sudoku del día se siguen enviando cuando pulsas el botón, o por sí solos si lo has activado. También puedes seguir enviando los tiempos del calendario de adviento.'
        ]
      },
      {
        heading: 'Los tiempos del sudoku del día',
        paragraphs: [
          'Si resuelves el sudoku del día sin ayuda, la pantalla de victoria ofrece «Enviar mi tiempo» ese día y hasta una semana después. La aplicación solo envía el resultado si pulsas el botón o activas el envío automático.',
          'La aplicación envía el número del sudoku, tu tiempo en segundos, la cuadrícula resuelta, una indicación de que no usaste ayuda, el número de pistas (cero) y un identificador aleatorio para ese día.',
          'El resultado se guarda en tu dispositivo hasta que el servidor responda. Si pierdes la conexión, el servidor está ocupado, la aplicación se cierra o la partida pasa a otra pestaña, se vuelve a intentar cuando haya conexión. Se usa el mismo identificador para evitar duplicados. Si el servidor rechaza definitivamente el resultado, terminan los intentos.',
          'El servidor comprueba la cuadrícula y guarda el tiempo en un tramo de 15 segundos junto con el número del sudoku, el identificador, la fecha de recepción y los dos datos que confirman que no usaste ayuda. Descarta la cuadrícula tras comprobarla. Los tiempos de dos horas o más se agrupan en un solo tramo. Cada día tiene un identificador independiente.',
          'Para el sudoku diario y el calendario de adviento, la aplicación guarda en este navegador el identificador, el tiempo enviado y el último resumen. Estos datos se guardan aparte de la lista de partidas recientes. Al borrar el historial se eliminan ambos.',
          'Cuando ya has enviado un tiempo, la pantalla de victoria ofrece un interruptor, «Enviar mis tiempos del sudoku del día automáticamente», y Ajustes tiene el mismo. Está apagado hasta que lo enciendes. El interruptor se recuerda en tu dispositivo, como tus demás ajustes.',
          'La aplicación envía los mismos datos de cada nuevo sudoku del día que resuelvas sin ayuda. No envía nunca una partida en la que hayas usado ayuda. La pantalla de victoria muestra el estado del envío. Si la opción está desactivada al revisar la cola, se cancelan los envíos automáticos pendientes. Los envíos manuales se pueden volver a intentar.',
          'Tus propias partidas del sudoku del día, su tiempo y si tuviste ayuda, también se guardan en tu dispositivo, como mucho las de 31 días, para que su línea para compartir pueda enviarse de nuevo después de cerrar la pantalla de victoria; solo salen del dispositivo de las maneras que describe esta página. El día y la ayuda figuran también en tu lista de sudokus terminados (más abajo), que se conserva hasta que la borras y no incluye tiempos.',
          'Si vuelves a resolver un sudoku del día en el mismo dispositivo, tu primera partida sigue siendo su resultado y no se envía ningún otro tiempo tuyo para él. Si la primera vez lo resolviste sin ayuda y ese tiempo nunca se envió, la pantalla de victoria de la nueva partida ofrece enviarlo, y con el interruptor encendido se envía solo tras una partida sin ayuda.',
          'La ayuda usada en un sudoku del día también se queda con él. Si usas ayuda antes de resolverlo, no se envía ni se ofrece enviar ningún tiempo para él, aunque lo reinicies y lo resuelvas sin ayuda. Con las casillas de adviento ocurre lo mismo. Para saberlo, la aplicación recuerda en cuáles tuviste ayuda, como mucho 31 sudokus del día y 48 casillas. Esto solo sale de tu dispositivo en una copia que guardes o envíes tú, y se elimina al borrar el historial.'
        ]
      },
      {
        heading: 'Las casillas del calendario de adviento',
        paragraphs: [
          'Del 1 al 24 de diciembre la app tiene un calendario de adviento: la casilla 1 se abre el 1 de diciembre, según la fecha de tu dispositivo, y una más cada día, con el mismo sudoku para todos.',
          'Puedes pulsar «Enviar mi tiempo» tras resolver la casilla sin ayuda el día que se abre o hasta una semana después, como máximo el 31 de diciembre. Se envían los mismos datos que para el sudoku del día, con un número y un identificador aleatorio propios de la casilla. Al vencer el plazo se descartan los envíos pendientes.',
          'El envío automático del sudoku diario nunca incluye tiempos de adviento. El servidor comprueba la cuadrícula de cada casilla y guarda los mismos datos que para el sudoku del día.',
          'Cuando empiezas o terminas un sudoku de adviento, el recuento habitual incluye el número de la casilla.',
          'El enlace de una casilla abierto desde fuera de sudokui.app cuenta una llegada como la cuenta un enlace compartido (más abajo), con qué casilla es y el nivel de la casilla una vez abierta, y también la cuenta la propia página del calendario, /es/calendario-de-adviento/ (/advent/, /nb/julekalender/, /de/adventskalender/, /fr/calendrier-de-l-avent/), abierta desde fuera de sudokui.app, como la página de inicio (más abajo).',
          'La línea de una casilla, compartida desde su pantalla de victoria o desde la ventana de compartir, cuenta como la línea de una casilla, con cuál; un enlace al sudoku, un enlace a la posición o una imagen compartidos desde una casilla también dicen cuál (más abajo).',
          'Tus propias casillas resueltas, su tiempo y si usaste ayuda, se conservan en tu dispositivo junto con tus sudokus del día resueltos, como mucho 48, para que el calendario marque las casillas que resolviste y su línea pueda compartirse de nuevo; solo salen del dispositivo de las formas que describe esta página. Qué casillas has resuelto se guarda además hasta que borres el historial de juego, y una copia de tu progreso (más abajo) las indica.'
        ]
      },
      {
        heading: 'Resultados del sudoku diario y del calendario de adviento',
        paragraphs: [
          'La pantalla de victoria y la ventana de compartir pueden consultar los resultados por separado. Esta petición identifica el sudoku y no incluye datos del jugador.',
          'El resumen público muestra el número de resultados enviados de partidas resueltas sin ayuda. A partir de diez se muestra también un tiempo típico. Excluimos el 30 % más rápido y el 30 % más lento (redondeando hacia abajo en cada extremo) y calculamos la media del resto.',
          'Redondeamos a cinco minutos hasta recibir treinta tiempos. Después redondeamos al minuto para tiempos inferiores a 20 minutos y a cinco minutos para los demás. La estimación solo se actualiza cada diez envíos más.',
          'Los tiempos individuales se quedan en el servidor. No se muestra la posición de nadie. La página privada de administración muestra el total por casilla de adviento y, a partir de diez tiempos, la mediana de los intervalos de 15 segundos.',
          'Una vez cerrado el plazo de envío, la página privada compara tres medidas de dificultad (sudokUI, SE y HoDoKu) con los tiempos medianos de los sudokus diarios y de adviento que tengan al menos diez tiempos sin ayuda cada uno. Muestra con qué frecuencia cada sistema acertó cuál de dos sudokus llevó más tiempo. Tu puntuación personal se queda en tu dispositivo.'
        ]
      },
      {
        heading: 'Compartir enlaces, texto e imágenes',
        paragraphs: [
          'Un enlace compartido identifica el sudoku y puede incluir el nivel, la dificultad HoDoKu y hasta tres nombres de técnicas. Un enlace de reto incluye también tu tiempo en segundos.',
          'Con «Mi posición», la parte que sigue a #s= añade tus números, las anotaciones de las esquinas y del centro, los candidatos descartados, los colores y el ajuste de Autocandidatos. Cualquiera que tenga el enlace completo puede abrir esa posición.',
          'El navegador omite esa parte al solicitar la página. El mensaje que contabiliza el envío indica el tipo de enlace y omite la posición. Si incluyes el tablero al enviar un comentario, la posición se envía a sudokUI.',
          'Cuando hay conexión, la aplicación cuenta los enlaces y las imágenes que compartes, copias o guardas. Registra el tipo de enlace (sudoku, posición, reto o resultado del sudoku diario o del calendario de adviento) o de imagen (el tablero o una dificultad, desde Importar o la página de dificultad). Nunca indica si la imagen muestra una pista.',
          'El mensaje indica si se usó el menú de compartir, si se copió o se guardó. Incluye el nivel, el número de la casilla de adviento (del 1 al 24) si procede, si la app funciona instalada, como la app de Google Play o en una pestaña del navegador, y la versión de la app. Omite el enlace, el texto, la imagen, el destino y el destinatario.',
          'Como con las líneas de arriba, el servidor añade el país y conserva el recuento durante tres meses, lee la dirección solo para rechazar avalanchas y el agente de usuario solo para dejar fuera a los robots, y no anota ninguno de los dos. No se guarda nada en tu dispositivo para esa línea: sin conexión, o con este dispositivo fuera del recuento, no se envía nada.',
          'La imagen se crea en tu dispositivo y nunca se envía a sudokui.app, y lo mismo vale para la de una dificultad, que muestra el número en su escala, con el nivel si lo tiene, y nada del sudoku.',
          'Si la imagen del tablero muestra los candidatos o tus anotaciones y tus colores, y si una imagen lleva la línea que nombra sudokui.app (una sola elección para las dos imágenes, se haga en el cuadro de compartir, en Importar o en la página de dificultad), se recuerda en tu dispositivo para la próxima imagen, y en ningún otro sitio.',
          'Copiar el sudoku en texto, o la posición en texto (la cuadrícula de candidatos), o pasar cualquiera de los dos al menú de compartir de tu dispositivo, no envía nada.'
        ]
      },
      {
        heading: 'Visitas desde otros sitios y aplicaciones',
        paragraphs: [
          'Cuando alguien abre un enlace compartido, el enlace de un sudoku del día, la página de inicio o la página del calendario de adviento, cada uno en cualquiera de sus cinco idiomas, desde fuera de sudokui.app, el servidor cuenta una llegada, con cuál de ellos fue, el nivel del sudoku si lo hay, para una casilla del calendario de adviento cuál, para un enlace de un vídeo propio de sudokUI qué vídeo, el país y una palabra que dice desde dónde se abrió.',
          'La palabra sale de lo que el navegador indica sobre el lugar desde el que se abrió el enlace: si es otro sitio, normalmente solo la dirección de ese sitio; en Android, a veces el nombre de la app. La dirección en sí no se guarda.',
          'Si el navegador no indica nada, o solo indica la app de Android que abrió el enlace, el servidor lee una sola etiqueta del propio enlace, utm_source, que algunos asistentes de IA añaden a los enlaces que dan (la de ChatGPT es utm_source=chatgpt.com): si es la dirección de ChatGPT, Perplexity, Claude, Gemini o Copilot, la palabra es «un asistente de IA».',
          'sudokUI pone la misma etiqueta en enlaces propios, de una lista cerrada en la que cada valor da la palabra entre paréntesis: utm_source=reddit (Reddit), enjoysudoku (el foro Enjoy Sudoku), hackernews (Hacker News), facebook (Facebook), discord (Discord), fediverse (Lemmy o Mastodon), youtube (YouTube), social (otra red social, web o app).',
          'Los demás valores son chat (una app o web de chat), mail (una app de correo o un correo web), github (GitHub), sudoku (otro sitio de sudoku), directory (un directorio de apps), press (un sitio de noticias) o poster (un cartel o folleto: la etiqueta del código QR de sus carteles y folletos).',
          'Los enlaces de los vídeos propios de sudokUI en YouTube dicen a qué vídeo pertenecen: utm_source=youtube-app, youtube-rating, youtube-short o youtube-lesson. Todos dan la palabra YouTube, y con ella se guarda el nombre corto del vídeo (app, rating, short o lesson). Si el navegador indica la dirección de YouTube, el servidor lee la etiqueta de todos modos, solo para saber qué vídeo era. La etiqueta nunca dice quién llegó.',
          'Una etiqueta así dice en qué tipo de sitio se compartió el enlace, nunca quién lo compartió; cualquier otro valor se ignora. No se lee nada más del enlace para esta palabra, y de la etiqueta solo se guarda la palabra que da y, si es de un vídeo, su nombre corto.',
          'Los demás orígenes posibles son ninguna (un enlace escrito o guardado en marcadores o una aplicación que no indica su origen), un buscador, un asistente de IA u otro sitio u otra app. La categoría de directorios de aplicaciones incluye sitios como AlternativeTo.',
          'No se cuenta ninguna llegada cuando el navegador ya tiene sudokUI guardado y abre el enlace o la página de inicio por sí mismo, ni cuando la abre la app de sudokUI de Google Play (más abajo); la app nunca abre por sí misma la página del calendario, así que una visita a ella desde fuera de sudokui.app cuenta también entonces. Quién lo abrió no se registra.'
        ]
      },
      {
        heading: 'La app de Google Play',
        paragraphs: [
          'La app de sudokUI en Google Play es este sitio web, abierto por el navegador de tu móvil en una ventana propia. Envía exactamente lo que describe esta página y nada más, y no pide ningún permiso de Android.',
          'Abre sudokui.app con una marca en la dirección, from=play, la misma en todos los móviles, y pone la misma marca en un enlace de sudokui.app que toques en otra app, cuando tu móvil abre ese enlace en la app.',
          'La página lee la marca al arrancar y la usa solo para dos cosas: para que las líneas de arriba digan que funciona como la app de Google Play, y para no sugerir que instales sudokUI desde el navegador ni que pruebes la app (más abajo).',
          'La marca se mantiene en memoria mientras la página está abierta y se quita de la dirección al instante; cuando la página se recarga por sí misma, por ejemplo para usar una versión nueva, vuelve a poner la marca en la dirección para esa recarga. No se guarda nada por ella en tu dispositivo, salvo que una línea guardada mientras estás sin conexión, con «Ayudar a contar partidas, también sin conexión» activado, dice la app de Google Play, como lo habría dicho en línea.',
          'Abrir la app, o un enlace en ella, no cuenta como una llegada: el servidor reconoce esa apertura por la misma marca, o por el nombre de la app, android-app://app.sudokui, cuando el navegador lo indica como el lugar desde el que se abrió la página, y no anota ninguno de los dos.',
          'Tus partidas y tus ajustes, entre ellos los interruptores de arriba, se guardan en el almacenamiento de ese navegador para sudokui.app, así que son los mismos en la app y en el navegador. Google Play registra que instalaste la app, según la política de privacidad de Google; sudokUI solo ve lo que Google muestra a todos los desarrolladores: totales, como las instalaciones por país, y las reseñas que la gente publica.',
          'Hasta el 1 de marzo de 2027, sudokui.app invita a los jugadores a ayudar a probar esa app, con un enlace al grupo de pruebas en Grupos de Google: en Ajustes, y al final de la pantalla de victoria tras tu quinto sudoku terminado y después cada 25. Solo aparece cuando sudokui.app se abre en un navegador que dice funcionar en Android, no en la app de Google Play ni en sudokUI instalado desde el navegador.',
          'Si se muestra o no se decide en tu dispositivo, a partir del agente de usuario del navegador, de si sudokUI funciona como app, de la fecha y de cuántos sudokus has terminado; no se envía ni se guarda nada por ella, y el enlace no le dice a Google desde qué página llegaste. Te unes en el sitio de Google, con una cuenta de Google y según su política de privacidad. Quien desarrolla sudokUI administra el grupo y puede ver quién se ha unido; los demás miembros no.'
        ]
      },
      {
        heading: 'Consultar la dificultad de un sudoku en Importar',
        paragraphs: [
          'Cuando pegas un sudoku en Importar, la app calcula su nivel y su dificultad en tu dispositivo (la de HoDoKu, y también la de sudokUI si la has elegido), y solo los muestra antes de cargarlo cuando pulsas «Ver dificultad»; desde entonces y hasta que se cierra el cuadro, muestra la dificultad de cada sudoku que pegues.',
          'Cuando muestra una, la app envía una línea mientras estás en línea: que se consultó una dificultad, el nivel mostrado, si la app funciona instalada, como la app de Google Play o en una pestaña del navegador, y la versión de la app. Ni el sudoku, ni su dificultad HoDoKu, ni de dónde vino. Un sudoku pegado sin pulsar «Ver dificultad» no envía nada.',
          'La línea se envía una vez por sudoku mientras la página está abierta: cambiar el texto sin cambiar el sudoku, volver a pegar el mismo sudoku o abrir Importar de nuevo no envía nada más; qué sudokus se han contado se recuerda solo en memoria, así que no se guarda nada en tu dispositivo, y al recargar la página se empieza de nuevo.',
          'Un sudoku que la app no puede cargar no muestra dificultad y no envía nada, y con la dificultad oculta durante la partida, Importar no ofrece ninguna y no envía nada. La dificultad se calcula en tu dispositivo, y el sudoku no se envía para ello.',
          'Como con las líneas de arriba, el servidor añade el país y conserva el recuento durante tres meses, lee la dirección solo para rechazar avalanchas y el agente de usuario solo para dejar fuera a los robots, y no anota ninguno de los dos. No cuenta como una partida. Sin conexión, o con este dispositivo fuera del recuento, no se envía ni se guarda nada.'
        ]
      },
      {
        heading: 'Consultar la dificultad de un sudoku en la página de dificultad',
        paragraphs: [
          'La página de dificultad, «Dificultad del sudoku», /es/sudoku-difficulty-rating/ (/sudoku-difficulty-rating/, /nb/sudoku-difficulty-rating/, /de/sudoku-difficulty-rating/, /fr/sudoku-difficulty-rating/), calcula la dificultad de un sudoku que pegas cuando pulsas «Calcular la dificultad», con el propio motor de la app, en tu dispositivo: la página descarga el motor solo entonces, y el sudoku nunca se envía a ningún sitio.',
          'Cuando muestra una dificultad, la página envía una línea mientras estás en línea, la misma que envía Importar pero indicando que viene de esta página: que se consultó una dificultad, el nivel mostrado, que fue esta página, y la versión de la app. Ni el sudoku, ni su dificultad HoDoKu, ni su paso clave, ni de dónde vino.',
          'La línea se envía una vez por sudoku mientras la página está abierta; qué sudokus se han contado se recuerda solo en memoria, y al recargar la página se empieza de nuevo. Un sudoku que la app no puede cargar no muestra dificultad y no envía nada, y «Ver el paso clave» no envía nada.',
          'Guardar o compartir una de las tres imágenes de dificultad de la página envía la línea de compartir de arriba, como la imagen de Importar, y la línea no dice cuál de las tres era. Copiar las dificultades como texto no envía nada.',
          'La página lee dos cosas que la app guarda en este navegador para sudokui.app: «Dejar este dispositivo fuera del recuento», para no enviar nada si está encendido, y la elección de la línea que nombra sudokui.app en la imagen.',
          'Como con las líneas de arriba, el servidor añade el país y conserva el recuento durante tres meses, lee la dirección solo para rechazar avalanchas y el agente de usuario solo para dejar fuera a los robots, y no anota ninguno de los dos. No cuenta como una partida. Sin conexión, no se envía ni se guarda nada.'
        ]
      },
      {
        heading: 'Si escribes: mensajes y correos',
        paragraphs: [
          '«Enviar comentarios», en Ajustes y en Info, y «¿Parece incorrecta?», bajo una pista, abren un formulario. Solo cuando pulsas Enviar, la app envía lo que escribiste, el tipo de mensaje, la versión y el idioma de la app, cuánto tiempo estuvo abierto el formulario (que el servidor usa solo para distinguir personas de robots, y no reenvía) y, si la das, tu dirección de correo para responderte.',
          'Un mensaje sobre una pista lleva también la pista: su técnica, su línea de notación, los ajustes de técnicas, de unicidad y de anotaciones con los que se encontró, de dónde vino (el botón de pista, un paso que ofreció la pista, Explorar o Revisar), y si la app comprobó que concuerda con la solución.',
          'Mientras «Incluir el tablero» esté marcado, el mensaje lleva el tablero tal como está, como enlace a la posición; solo si marcas «Incluir los datos de mi navegador» lleva el agente de usuario de tu navegador (su nombre y su sistema, a veces el modelo del dispositivo).',
          'El servidor comprueba el mensaje y lo reenvía como correo electrónico a Anders Imenes, que lleva sudokUI; el servidor no guarda ninguna copia. La dirección IP desde la que llegó el mensaje se lee solo para rechazar avalanchas, en memoria, como arriba. Los correos a feedback@sudokui.app llegan al mismo buzón.',
          'Cloudflare transporta el correo mediante su Email Routing y guarda un registro de cada correo que gestiona, con su remitente, destinatario y asunto, durante 31 días; ese registro se borra solo, y borrar no puede alcanzarlo antes. Cloudflare, Inc. tiene su sede en Estados Unidos, y el correo pasa por ella según sus condiciones de tratamiento de datos (el Marco de Privacidad de Datos UE-EE. UU. y las cláusulas contractuales tipo de la UE).',
          'El buzón en sí está en un proveedor de correo corriente. Un mensaje o un correo se conserva allí hasta que se ha atendido, como máximo 12 meses, y después se borra, junto con la respuesta, si la hubo.',
          'Anders Imenes, en Noruega, es el responsable de este tratamiento. Un mensaje se trata con tu consentimiento, que das al enviarlo, para corregir lo que describe o responderte; puedes retirarlo en cualquier momento, y lo que enviaste se borra entonces.',
          'Puedes pedir una copia de lo que enviaste, también en un formato legible por máquina, que se corrija o se borre, o que se limite su tratamiento, escribiendo a feedback@sudokui.app, y puedes reclamar ante Datatilsynet, la autoridad noruega de protección de datos.'
        ]
      },
      {
        heading: 'Escanear: la cámara y una imagen que eliges',
        paragraphs: [
          'Escanear, en Nuevo y en Importar, lee un sudoku impreso a partir de una imagen. La app lee una imagen solo cuando eliges una con «Foto o archivo» (el móvil puede ofrecerte hacerla con la app de la cámara), y pide la cámara al navegador solo cuando tocas «Cámara», en Nuevo o en Importar: entonces la imagen de la cámara se muestra en el cuadro, y solo se lee un fotograma cuando tocas «Hacer foto».',
          'La imagen se lee en tu dispositivo con el propio código de la app y nunca se envía, ni a sudokui.app ni a ningún otro sitio, y tampoco se guarda: las cifras leídas aparecen en el tablero para que las revises, como un sudoku que tecleas, y una pequeña copia en gris de la cuadrícula tal como la vio el escáner queda a su lado en memoria mientras revisas, y desaparece al pulsar «Comprobar y jugar» o cancelar, o al recargar.',
          'La cámara se apaga en cuanto las cifras leídas están en el tablero, al pulsar Cancelar y al cerrarse el cuadro; si no se pudo leer el fotograma, o se leyeron muy pocas cifras, sigue encendida para que lo intentes de nuevo. Escanear no envía ninguna línea propia: una partida empezada desde una cuadrícula escaneada cuenta como un sudoku nuevo, como arriba.'
        ]
      },
      {
        heading: 'Pegar: el portapapeles',
        paragraphs: [
          'Pegar, en Nuevo y en Importar, pide al navegador el texto de tu portapapeles solo cuando lo tocas; el navegador puede preguntarte antes. El texto va al cuadro de Importar, en tu dispositivo, igual que si lo hubieras pegado a mano; nunca se envía, ni a sudokui.app ni a ningún otro sitio.',
          'Si el navegador no entrega nada, no se lee nada. Leer el portapapeles no envía nada; lo que envía Importar cuando pides una dificultad se describe más arriba.'
        ]
      },
      {
        heading: 'Lo que nunca se recoge',
        paragraphs: [
          'Sin cuenta, sin contraseña, sin cookie, sin huella digital, sin publicidad, sin scripts de terceros, y sin dirección de correo salvo que la des en un mensaje o escribas a feedback@sudokui.app. Tus partidas, tus anotaciones, tus estadísticas, tu registro de técnicas, tu racha del sudoku del día, tu lista de sudokus terminados y tu puntuación personal se quedan en el almacenamiento de tu navegador, en tu dispositivo, y solo salen de él de las maneras que describe esta página.',
          'Con la app abierta en más de una pestaña o ventana, juega una a la vez y las demás no escriben nada: la que juega guarda un nombre aleatorio para sí en ese mismo almacenamiento, para que una pestaña que despierta después de que el navegador la pausara vea al instante que ya no es la que juega. Ese nombre nunca se envía, y las pestañas se pasan el turno unas a otras solo dentro del navegador.',
          'En el historial propio de cada pestaña la app anota además si ya ha arrancado en esa página y, cuando se recarga sola, por qué; el navegador guarda estas notas con el historial de la pestaña, no dicen nada de ti y nunca se envían.',
          'Tus ajustes se guardan en ese mismo almacenamiento, y entre ellos si alguna vez has elegido un tema tú mismo, el año en que el tema de Navidad se puso solo por última vez y, mientras está puesto, el año de su temporada y el tema al que sustituyó: así el tema de Navidad se pone solo en diciembre únicamente si nunca elegiste uno, una vez por temporada, y tu propio tema vuelve el 1 de enero. Qué tema usas nunca se envía.',
          'La app guarda en tu dispositivo una lista de los sudokus que terminas: el propio sudoku, el día y la ayuda que tuviste. También guarda la ayuda que has tenido en sudokus sin terminar, como mucho en 2000. La lista no incluye tiempos ni movimientos. Se guarda tanto si eliges HoDoKu como si eliges sudokUI, y también mientras tu progreso está oculto. Tu puntuación se calcula a partir de ella, en tu dispositivo, y nada de esto se envía nunca. Sobre tu puntuación, solo se cuenta si la tienes activada.',
          '«Guardar una copia», en «Mi espacio», escribe tu progreso en un archivo, y tú decides adónde va. En el móvil o la tableta, «Enviar una copia» pasa ese mismo archivo al menú de compartir del dispositivo, y lo recibe la app o el dispositivo que elijas.',
          'La copia contiene esa lista, la ayuda en los sudokus sin terminar, los sudokus resueltos y los tiempos de cada nivel, sumados semana a semana, tu registro de técnicas, tus resultados en los sudokus con forma de S y tu título. Indica qué sudokus del día y casillas de adviento has resuelto, y en cuáles tuviste ayuda. No incluye ajustes, partidas en curso ni nada pendiente de enviar. Quien tenga el archivo puede leerlo.',
          'Una copia que importas se lee en tu dispositivo y se añade a lo que ya hay, sin enviar nada. Si trae un sudoku del día o una casilla que no habías resuelto en este dispositivo, desde aquí no se envía ni se ofrece enviar su tiempo. Para que ninguna partida se cuente dos veces, la app guarda sus recuentos con nombres inventados, que figuran en el archivo. No dicen nada de ti y nunca se envían.',
          'Ajustes → Datos y privacidad → Borrar historial de juego elimina de este navegador las partidas guardadas, el progreso en los sudokus con forma de S, los mejores tiempos, las rachas, el registro de técnicas, la lista de sudokus terminados, tu puntuación, las copias importadas y los resultados sin enviar. Conserva los ajustes y el acceso sin conexión. «Empezar de nuevo», bajo tu puntuación, quita solo la lista, la puntuación y el título. Tus copias siguen donde las guardaste. Los resultados enviados y los recuentos anónimos permanecen en el servidor.'
        ]
      },
      {
        heading: 'Quién lleva esto, y cómo comprobarlo',
        paragraphs: [
          'sudokUI lo lleva su autor, Anders Imenes, desde Noruega y lo sirve Cloudflare. El código fuente, incluido todo lo que describe esta página, es público: {source}. Las preguntas y correcciones son bienvenidas en feedback@sudokui.app o como una incidencia allí.'
        ]
      }
    ],
    updated: 'Última modificación: diciembre de 2026.'
  },
  de: {
    name: 'Datenschutz',
    title: 'Datenschutz: was sudokUI sendet',
    description:
      'Was sudokUI online zählt, wie du die Zählung ausschaltest und was du beim Teilen einer Position oder deiner Zeit für das Sudoku des Tages sendest.',
    h1: 'Was sudokUI sendet und was es aufbewahrt',
    lead:
      'Das Sudoku wird auf deinem Gerät gelöst. Wenn du online spielst, meldet die App standardmäßig den Beginn und den Abschluss einer Partie ohne Spieler-ID. Du kannst die Zählung in den Einstellungen ausschalten. Unten erfährst du, welche Daten du zusätzlich übermitteln kannst, wenn du deine Zeit beim Sudoku des Tages einsendest, eine Position teilst oder Feedback gibst.',
    sections: [
      {
        heading: 'Was die App beim Onlinespielen standardmäßig sendet',
        paragraphs: [
          'Beim ersten Zug und beim Lösen des Sudokus sendet die App eine kurze Meldung an sudokui.app. Sie gibt an, ob du ein Spiel begonnen oder beendet hast und ob es ein neues Sudoku, das Sudoku des Tages, ein Übungssudoku oder ein geteiltes Sudoku war. Beim Adventskalender enthält sie auch die Türchennummer von 1 bis 24.',
          'Jede Meldung enthält die eingestellte Sprache, den Schwierigkeitsgrad und die App-Version. Sie gibt auch an, ob die App installiert läuft, als die App aus Google Play oder in einem Browser-Tab.',
          'Am Ende meldet die App die auf 15 Sekunden abgerundete Lösungszeit. Alle Zeiten ab zwei Stunden fallen in dieselbe Gruppe. Ein Ja oder Nein zeigt, ob du Hilfe verwendet hast. Welche Hilfe du genutzt hast, bleibt privat.',
          'Beim ersten Zug sagt die Meldung auch, welche Bewertung du dir anzeigen lässt (HoDoKu, sudokUI oder beim Spielen verborgen) und ob deine persönliche Wertung eingeschaltet ist. Gesendet wird nur diese Auswahl, nie deine Wertung oder dein Titel. In der Meldung am Ende fehlt sie, weil dort deine Zeit steht.',
          'Bei einem neuen Sudoku sagen beide Meldungen, wie es ausgewählt wurde, mit einer Antwort aus dieser Liste: eine Stufe, Anfänger, Albtraum, ein S-Rätsel, eine angepeilte Bewertung, „Fordere mich heraus“, „Überrasch mich“, dein eigenes Sudoku (eingetippt, eingefügt oder gescannt) oder ein anderer Weg, etwa das erste Spiel, das die App öffnet, oder ein Sudoku von einer Seite unter „Lernen“. Sie sagen nie, welches Sudoku es war oder welche Bewertung du angepeilt hast. Wurde die Seite danach geschlossen oder neu geladen, fehlt das.',
          'Der Server ergänzt das Land, aus dem die Verbindung kam, so wie Cloudflare es meldet, und bewahrt die Zählungen drei Monate lang in Cloudflares Workers Analytics Engine auf. Nur die Summen jedes Tages werden länger aufbewahrt, ohne Enddatum, in der Datenbank von sudokui.app: wie viele Spiele an diesem Tag begonnen und wie viele gelöst wurden, die von allen zusammen, Übungssudokus und spät gesendete Lösungen getrennt gezählt, und sonst nichts.',
          'Die Meldungen enthalten weder Namen noch Konto, Cookie, Geräte-ID oder IP-Adresse. Der Server verwendet die IP-Adresse im Arbeitsspeicher, um zu viele Anfragen auf einmal abzuwehren. Er liest die Browserkennung (Name, System und manchmal Gerätemodell), um Suchmaschinen, Linkvorschauen, Browser ohne grafische Oberfläche und Testwerkzeuge auszusortieren. Er speichert weder die Adresse noch die Kennung.',
          'Keine Kennung verbindet ein Spiel mit einem anderen. Standardmäßig wird für diese Zählung nichts auf deinem Gerät gespeichert. Ohne Internetverbindung sendet die App keine solchen Meldungen und behält auch keine für später.',
          'Das bloße Öffnen eines neuen Sudokus löst keine Startmeldung aus. Als erster Zug zählen eine eingetragene Ziffer, eine Notiz, eine Farbe oder das Einblenden von Kandidaten.',
          'Ein Übungssudoku kann mittendrin beginnen, mit Ziffern und Kandidaten, die die App eingetragen hat; es zählt ab deinem eigenen ersten Zug darin. Eine Position, die jemand mit dir teilt, oder ein Spielfeld, das du einfügst, zählt beim Öffnen als begonnen, wenn es mit etwas davon geöffnet wird.',
          'Das Sudoku, das du gerade spielst, neu zu starten, bevor du es gelöst hast, oder es erneut zu wählen, während es noch auf dem Spielfeld ist, zählt nicht als neues Spiel; ein Sudoku nach dem Lösen noch einmal zu spielen schon, auch wenn du die letzte Ziffer rückgängig gemacht hast.',
          'Die private Verwaltungsseite schätzt die Lösungszeiten je Stufe aus neuen Sudokus, Tagessudokus und Adventsrätseln, die als ohne Hilfe gelöst gemeldet wurden. Ab zehn solchen Lösungen zeigt sie den Median. Ob eine Zeit für Bestleistungen zählt, geht aus den Meldungen nicht hervor. Die Schätzung kann deshalb Neustarts, teilweise gelöste Importe und Ergebnisse älterer Versionen enthalten.'
        ]
      },
      {
        heading: 'Spiele ohne Internetverbindung mitzählen',
        paragraphs: [
          'In den Einstellungen gibt es einen Schalter, „Beim Zählen der Spiele helfen, auch offline“. Er ist aus, bis du ihn einschaltest. Ist er an, bewahrt die App dieselben Meldungen auf deinem Gerät auf, solange du offline bist, und sendet sie, als „spät gesendet“ markiert, beim nächsten Mal, wenn sie online geöffnet ist.',
          'Sie merkt sich auch den Tag, an dem sie zum ersten Mal ein Spiel mit eingeschaltetem Schalter gezählt hat, damit eine Meldung sagen kann, ob auf diesem Gerät schon an einem früheren Tag gespielt wurde. Beides wird gelöscht, sobald du den Schalter ausschaltest.',
          'Weiterhin keine Kennung: Die Meldungen sind die oben genannten, plus „spät gesendet“, „Zählen an“ und „schon gespielt“. Mit ihnen lässt sich schätzen, wie viel offline gespielt wird, ohne jemanden zu verfolgen.'
        ]
      },
      {
        heading: 'Zählung ausschalten',
        paragraphs: [
          'In den Einstellungen gibt es auch „Dieses Gerät nicht mitzählen“. Ist es an, sendet die App keine dieser Meldungen von diesem Gerät, auch nicht die Meldung für eine Bewertung, die du in „Importieren“ oder auf der Bewertungsseite abfragst, oder für einen Link oder ein Bild, das du teilst (siehe unten), weder online noch offline, und löscht alles, was der andere Schalter aufbewahrt hatte.',
          'Die Einstellung selbst wird auf deinem Gerät gespeichert, wie deine anderen Einstellungen, weil du sie gewählt hast. Sie gilt in jedem normalen Fenster des Browsers, in dem du sie einschaltest, nicht in einem privaten; eine App, die zu einem Startbildschirm hinzugefügt wurde, kann eigene Einstellungen haben, schalte sie also auch dort ein.',
          'Schaltest du sie mitten in einem Spiel wieder aus, meldet die App dieses Spiel in dem Moment als begonnen und beim Lösen als beendet, mit denselben Angaben wie jedes andere. Ein Sudoku, das du nur geöffnet hast, zählt wie immer ab deinem ersten Zug, und eines, das du schon gelöst hast, wird nicht gemeldet.',
          'Diese Einstellung steuert die Meldungen der App. Der Server kann sie beim Seitenaufruf nicht sehen. Wird ein geteilter Link, ein Link zum Tagessudoku, die Startseite oder die Seite des Adventskalenders von außerhalb von sudokui.app geöffnet, kann das weiterhin als Besuch zählen.',
          'Deine Zeit für das Sudoku des Tages wird weiterhin auf Knopfdruck gesendet oder automatisch, wenn du das eingeschaltet hast. Du kannst auch weiterhin eine Zeit für ein Adventstürchen senden.'
        ]
      },
      {
        heading: 'Die Zeiten beim Sudoku des Tages',
        paragraphs: [
          'Wenn du das Sudoku des Tages ohne Hilfe löst, kannst du auf dem Abschlussbildschirm „Meine Zeit senden“ wählen. Das geht am Rätseltag und bis zu einer Woche danach. Die App sendet dein Ergebnis nur, wenn du auf die Schaltfläche tippst oder den automatischen Versand aktivierst.',
          'Die App sendet die Rätselnummer, deine Zeit in Sekunden, das ausgefüllte Spielfeld, die Angabe, dass du ohne Hilfe gespielt hast, die Anzahl der Hinweise (null) und ein zufälliges Token für diesen Tag.',
          'Das Ergebnis bleibt auf deinem Gerät, bis der Server antwortet. Bei einem Verbindungsabbruch, einem ausgelasteten Server oder einem Wechsel des Spiels in einen anderen Tab versucht es die App erneut, sobald sie wieder online ist. Das gilt auch, wenn die App geschlossen wurde. Dasselbe Token verhindert eine doppelte Zählung. Nach einer endgültigen Ablehnung enden die Versuche.',
          'Der Server prüft das Spielfeld und speichert die Zeit in einem 15-Sekunden-Intervall zusammen mit der Rätselnummer, dem Token, dem Eingangstag und den beiden Angaben zur Lösung ohne Hilfe. Nach der Prüfung verwirft er das Spielfeld. Alle Zeiten ab zwei Stunden fallen in dasselbe Intervall. Jeder Tag hat ein unabhängiges Token.',
          'Bei Tagessudokus und Adventstürchen speichert die App das Token, die eingesandte Zeit und die jüngste Zusammenfassung in diesem Browser. Diese Daten werden getrennt von der Liste der zuletzt gelösten Sudokus gespeichert. Beim Löschen des Spielverlaufs wird beides entfernt.',
          'Sobald du eine Zeit gesendet hast, bietet der Abschlussbildschirm einen Schalter an, „Meine Zeiten beim Sudoku des Tages automatisch senden“, und die Einstellungen haben denselben Schalter. Er ist aus, bis du ihn einschaltest. Der Schalter wird auf deinem Gerät gespeichert, wie deine anderen Einstellungen.',
          'Die App sendet dann dieselben Angaben für jedes weitere Tagessudoku, das du ohne Hilfe löst. Der Abschlussbildschirm zeigt den Versandstatus an. Ist die Option beim Prüfen der Warteschlange ausgeschaltet, werden ausstehende automatische Übermittlungen verworfen. Die App kann manuell angeforderte Übermittlungen weiterhin wiederholen.',
          'Deine eigenen Lösungen der Sudokus des Tages, ihre Zeit und ob du Hilfe hattest, werden ebenfalls auf deinem Gerät aufbewahrt, höchstens die von 31 Tagen, damit ihr Ergebnistext zum Teilen erneut gesendet werden kann, nachdem der Abschlussbildschirm geschlossen wurde; sie verlassen das Gerät nur auf die Weisen, die diese Seite beschreibt. Der Tag und die Hilfe stehen auch in deiner Liste beendeter Sudokus (siehe unten), die bleibt, bis du sie löschst, und keine Zeiten enthält.',
          'Löst du ein Sudoku des Tages auf demselben Gerät noch einmal, bleibt deine erste Lösung sein Ergebnis, und keine andere Zeit von dir geht dafür ein. Hast du es beim ersten Mal ohne Hilfe gelöst und wurde diese Zeit nie gesendet, bietet der Abschlussbildschirm der neuen Lösung an, sie zu senden, und bei eingeschaltetem Schalter geht sie nach einer Lösung ohne Hilfe von selbst.',
          'Auch die Hilfe, die du bei einem Sudoku des Tages nutzt, bleibt vermerkt. Hast du vor dem Lösen Hilfe genutzt, wird dafür keine Zeit gesendet oder zum Senden angeboten, auch wenn du neu startest und ohne Hilfe löst. Für Adventstürchen gilt dasselbe. Dafür merkt sich die App, wo du Hilfe hattest, höchstens für 31 Sudokus des Tages und 48 Türchen. Das verlässt dein Gerät nur in einer Kopie, die du selbst speicherst oder sendest, und wird mit dem Spielverlauf gelöscht.'
        ]
      },
      {
        heading: 'Die Türchen des Adventskalenders',
        paragraphs: [
          'Vom 1. bis 24. Dezember hat die App einen Adventskalender: Türchen 1 öffnet sich am 1. Dezember, nach dem Datum deines Geräts, und jeden Tag eines mehr, mit demselben Sudoku für alle.',
          'Wenn du eine Aufgabe ohne Hilfe löst, kannst du am Öffnungstag des Türchens oder bis zu einer Woche später auf „Meine Zeit senden“ tippen, spätestens am 31. Dezember. Die App sendet dieselben Angaben wie beim Tagessudoku, mit einer eigenen Nummer und einem zufälligen Token für dieses Türchen. Nach Ablauf der Frist werden ausstehende Übermittlungen verworfen.',
          'Die automatische Übermittlung für Tagessudokus gilt nie für Adventstürchen. Der Server prüft das Spielfeld für jedes Türchen und speichert dieselben Angaben wie für das Tagessudoku.',
          'Wenn du ein Adventsrätsel beginnst oder löst, enthält die normale Meldung auch die Türchennummer.',
          'Der Link eines Türchens, von außerhalb von sudokui.app geöffnet, zählt einen Besuch, wie es ein geteilter Link tut (siehe unten), mit der Angabe, welches Türchen es ist, und der Stufe des Türchens, sobald es offen ist, und ebenso die eigene Seite des Kalenders, /de/adventskalender/ (/advent/, /nb/julekalender/, /es/calendario-de-adviento/, /fr/calendrier-de-l-avent/), von außerhalb von sudokui.app geöffnet, wie die Startseite (siehe unten).',
          'Der Ergebnistext eines Türchens, geteilt von seinem Abschlussbildschirm oder aus dem Teilen-Dialog, zählt als Ergebnistext eines Türchens, mit der Angabe, welches; ein Sudoku-Link, ein Positionslink oder ein Bild, das von einem Türchen aus geteilt wird, sagt ebenfalls, welches Türchen (siehe unten).',
          'Deine eigenen Lösungen der Türchen, ihre Zeit und ob du Hilfe hattest, werden mit deinen Lösungen der Sudokus des Tages auf deinem Gerät aufbewahrt, höchstens 48 davon, damit der Kalender die Türchen markieren kann, die du gelöst hast, und ihr Ergebnistext erneut geteilt werden kann; sie verlassen das Gerät nur auf die Weisen, die diese Seite beschreibt. Welche Türchen du gelöst hast, bleibt außerdem gespeichert, bis du den Spielverlauf löschst, und steht in einer Kopie deines Fortschritts (siehe unten).'
        ]
      },
      {
        heading: 'Ergebnisse für Tagessudokus und Adventstürchen',
        paragraphs: [
          'Der Abschlussbildschirm und der Teilen-Dialog können die Ergebnisse getrennt abrufen. Die Anfrage enthält die Rätselnummer und keine Spielerdaten.',
          'Öffentlich ist die Anzahl der eingereichten Ergebnisse für Lösungen ohne Hilfe. Ab zehn Zeiten erscheint auch eine typische Zeit. Wir lassen die schnellsten und langsamsten 30 % weg (auf beiden Seiten abgerundet) und bilden den Durchschnitt der übrigen Zeiten.',
          'Bis dreißig Zeiten vorliegen, runden wir auf fünf Minuten. Danach runden wir Zeiten unter 20 Minuten auf ganze Minuten und alle anderen auf fünf Minuten. Der Schätzwert wird erst nach zehn weiteren Einsendungen aktualisiert.',
          'Einzelne Zeiten bleiben auf dem Server. Es gibt keine Platzierung. Die private Verwaltungsseite zeigt für jedes Adventstürchen die Anzahl und ab zehn Zeiten den Median aus den 15-Sekunden-Intervallen.',
          'Nach Einsendeschluss vergleicht die private Seite drei Schwierigkeitsbewertungen (sudokUI, SE und HoDoKu) mit den Medianzeiten der Tages- und Adventsrätsel. Es zählen nur Rätsel mit mindestens zehn Zeiten ohne Hilfe. Die Seite zeigt, wie oft jede Bewertung das Rätsel mit der längeren Lösungszeit richtig vorhergesagt hat. Deine persönliche Wertung bleibt auf deinem Gerät.'
        ]
      },
      {
        heading: 'Links, Text und Bilder teilen',
        paragraphs: [
          'Ein geteilter Link gibt das Sudoku an und kann die Stufe, die HoDoKu-Bewertung und bis zu drei Techniknamen enthalten. Bei einer Herausforderung steht auch deine Zeit in Sekunden im Link.',
          'Bei „Meine Position“ enthält der Teil nach #s= auch deine Einträge, Eck- und Mittelnotizen, ausgeschlossene Kandidaten, Farben und die Einstellung für Auto-Kandidaten. Wer den vollständigen Link hat, kann die Position öffnen.',
          'Der Browser lässt diesen Teil beim Abruf der Seite weg. Auch die Meldung zum Zählen geteilter Links enthält die Position nicht. Wenn du deinem Feedback das Spielfeld beifügst, sendest du die Position an sudokUI.',
          'Wenn du online bist, zählt die App geteilte, kopierte oder gespeicherte Links und Bilder. Sie meldet die Art des Links (Sudoku, Position, Herausforderung, Tages- oder Adventsergebnis) oder des Bildes (Spielfeld oder eine Bewertung aus „Importieren“ oder von der Bewertungsseite). Ob auf dem Bild ein Hinweis zu sehen ist, bleibt privat.',
          'Die Meldung gibt an, ob du das Teilen-Menü verwendet, kopiert oder gespeichert hast. Sie enthält die Stufe, gegebenenfalls die Türchennummer (1 bis 24), die App-Version und die Angabe, ob die App installiert läuft, als die App aus Google Play oder in einem Browser-Tab. Link, Text, Bild, Ziel und Empfänger bleiben privat.',
          'Wie bei den Meldungen oben ergänzt der Server das Land und bewahrt die Zählung drei Monate lang auf, liest die Adresse nur, um Anfragefluten abzuwehren, und den User-Agent nur, um Bots auszusortieren, und schreibt keines von beiden auf. Für die Meldung wird nichts auf deinem Gerät aufbewahrt: Offline, oder wenn dieses Gerät nicht mitgezählt wird, wird nichts gesendet.',
          'Das Bild wird auf deinem Gerät erstellt und nie an sudokui.app gesendet, ebenso das einer Bewertung, das die Zahl auf ihrer Skala zeigt, mit der Stufe, wo es eine gibt, und nichts vom Sudoku.',
          'Ob das Bild des Spielfelds die Kandidaten oder deine Notizen und deine Farben zeigt und ob ein Bild den Schriftzug mit sudokui.app trägt (eine Wahl für beide Bilder, ob im Teilen-Dialog, in „Importieren“ oder auf der Bewertungsseite erstellt), wird auf deinem Gerät für das nächste Bild gespeichert, und nirgendwo sonst.',
          'Die Zeichenkette des Sudokus oder die Position als Text (das Gitter mit den Notizen) zu kopieren oder eines davon an das Teilen-Menü deines Geräts zu geben, sendet nichts.'
        ]
      },
      {
        heading: 'Besuche von anderen Websites und Apps',
        paragraphs: [
          'Wenn jemand einen geteilten Link, einen Link zu einem Sudoku des Tages, die Startseite oder die Seite des Adventskalenders, jede davon in jeder ihrer fünf Sprachen, von außerhalb von sudokui.app öffnet, zählt der Server einen Besuch, mit der Angabe, welche dieser Seiten es war, der Stufe des Sudokus, wo es eine gibt, bei einem Türchen des Adventskalenders welches Türchen, bei einem Link von einem der eigenen sudokUI-Videos welches Video, dem Land und einem Wort dafür, von wo aus geöffnet wurde.',
          'Das Wort stammt aus dem, was der Browser darüber meldet, von wo aus der Link geöffnet wurde: bei einer anderen Website meist nur deren Adresse; unter Android manchmal der Name der App. Die Adresse selbst wird nicht aufbewahrt.',
          'Meldet der Browser nichts oder nennt er nur die Android-App, die den Link geöffnet hat, liest der Server einen einzigen Parameter im Link selbst, utm_source, den manche KI-Assistenten an die Links anhängen, die sie geben (der von ChatGPT ist utm_source=chatgpt.com): Ist es die Adresse von ChatGPT, Perplexity, Claude, Gemini oder Copilot, lautet das Wort „ein KI-Assistent“.',
          'sudokUI setzt denselben Parameter an eigene Links, aus einer geschlossenen Liste, in der jeder Wert das Wort in Klammern ergibt: utm_source=reddit (Reddit), enjoysudoku (das Forum Enjoy Sudoku), hackernews (Hacker News), facebook (Facebook), discord (Discord), fediverse (Lemmy oder Mastodon), youtube (YouTube), social (eine andere soziale Website oder App).',
          'Die weiteren Werte sind chat (eine Chat-App oder -Website), mail (eine Mail-App oder ein Webmailer), github (GitHub), sudoku (eine andere Sudoku-Website), directory (ein App-Verzeichnis), press (eine Nachrichtenseite) oder poster (ein Plakat oder Flyer: der Parameter im QR-Code seiner Plakate und Flyer).',
          'Die Links bei den eigenen Videos von sudokUI auf YouTube sagen, zu welchem Video sie gehören: utm_source=youtube-app, youtube-rating, youtube-short oder youtube-lesson. Alle ergeben das Wort YouTube, und der Kurzname des Videos (app, rating, short oder lesson) wird zusammen mit dem Wort aufbewahrt. Meldet der Browser die Adresse von YouTube, liest der Server diesen Parameter trotzdem, aber nur, um zu sehen, welches Video es war. Der Parameter sagt nie, wer gekommen ist.',
          'Ein solcher Parameter sagt, an welcher Art von Ort der Link geteilt wurde, nie, wer ihn geteilt hat; jeder andere Wert wird ignoriert. Sonst wird nichts im Link für dieses Wort gelesen, und vom Parameter wird nur das Wort aufbewahrt, das er ergibt, und bei einem Video dessen Kurzname.',
          'Weitere mögliche Quellen sind keine (ein eingetippter Link, ein Lesezeichen oder eine App ohne Herkunftsangabe), eine Suchmaschine, ein KI-Assistent oder eine andere Website oder App. Zu den App-Verzeichnissen zählt etwa AlternativeTo.',
          'Kein Besuch wird gezählt, wenn sudokUI im Browser schon vorhanden ist und der Browser den Link oder die Startseite selbst öffnet, oder wenn die sudokUI-App aus Google Play ihn öffnet (siehe unten); die App öffnet die Seite des Kalenders nie selbst, also zählt ein Besuch dort von außerhalb von sudokui.app auch dann. Wer etwas geöffnet hat, wird nicht erfasst.'
        ]
      },
      {
        heading: 'Die App aus Google Play',
        paragraphs: [
          'Die sudokUI-App bei Google Play ist diese Website, vom Browser deines Telefons in einem eigenen Fenster geöffnet. Sie sendet genau das, was diese Seite beschreibt, und nichts weiter, und sie verlangt keine Android-Berechtigungen.',
          'Sie öffnet sudokui.app mit einer Markierung in der Adresse, from=play, die auf jedem Telefon dieselbe ist, und setzt dieselbe Markierung an einen sudokui.app-Link, auf den du in einer anderen App tippst, wenn dein Telefon diesen Link in der App öffnet.',
          'Die Seite liest die Markierung beim Start und nutzt sie nur für zwei Dinge: damit die Meldungen oben sagen, dass sie als die App aus Google Play läuft, und damit sie weder vorschlägt, sudokUI aus dem Browser zu installieren, noch die App zu testen (siehe unten).',
          'Die Markierung wird im Arbeitsspeicher gehalten, solange die Seite offen ist, und sofort aus der Adresse entfernt; wenn die Seite sich selbst neu lädt, etwa um eine neue Version zu übernehmen, setzt sie die Markierung für dieses Neuladen wieder in die Adresse. Dafür wird nichts auf deinem Gerät gespeichert, außer dass eine Meldung, die aufbewahrt wird, während du offline bist, bei eingeschaltetem „Beim Zählen der Spiele helfen, auch offline“, die App aus Google Play nennt, wie sie es online getan hätte.',
          'Das Öffnen der App oder eines Links in ihr zählt nicht als Besuch: Der Server erkennt das Öffnen an derselben Markierung oder am Namen der App, android-app://app.sudokui, wo der Browser diesen als den Ort meldet, von dem aus die Seite geöffnet wurde, und schreibt keines von beiden auf.',
          'Deine Spiele und Einstellungen, darunter die Schalter oben, werden im Speicher dieses Browsers für sudokui.app aufbewahrt, sodass sie in der App und im Browser dieselben sind. Google Play erfasst, dass du die App installiert hast, nach Googles eigener Datenschutzerklärung; sudokUI sieht nur, was Google jedem Entwickler zeigt: Summen, etwa Installationen pro Land, und die Rezensionen, die Leute öffentlich schreiben.',
          'Bis zum 1. März 2027 lädt sudokui.app dazu ein, beim Testen dieser App zu helfen, mit einem Link zur Testgruppe in Google Groups: in den Einstellungen und ganz unten auf dem Abschlussbildschirm nach deinem fünften gelösten Sudoku und danach nach jedem 25. Die Einladung erscheint nur, wenn sudokui.app in einem Browser geöffnet wird, der angibt, unter Android zu laufen, nicht in der App aus Google Play oder in sudokUI, wenn es aus dem Browser installiert wurde.',
          'Ob sie angezeigt wird, wird auf deinem Gerät ermittelt, aus dem User-Agent des Browsers, daraus, ob sudokUI als App läuft, aus dem Datum und aus der Zahl deiner gelösten Sudokus; dafür wird nichts gesendet oder aufbewahrt, und der Link verrät Google nicht, von welcher Seite du kamst. Du trittst auf Googles Website bei, mit einem Google-Konto und nach Googles eigener Datenschutzerklärung. Wer sudokUI entwickelt, verwaltet die Gruppe und kann sehen, wer beigetreten ist; die anderen Mitglieder können das nicht.'
        ]
      },
      {
        heading: 'Die Bewertung eines Sudokus in „Importieren“ abfragen',
        paragraphs: [
          'Wenn du ein Sudoku in „Importieren“ einfügst, ermittelt die App seine Stufe und seine Bewertung auf deinem Gerät (die von HoDoKu und, wenn du sie gewählt hast, auch die von sudokUI) und zeigt sie vor dem Laden nur, wenn du auf „Bewertung zeigen“ drückst; von da an, bis der Dialog sich schließt, zeigt sie die Bewertung jedes Sudokus, das du einfügst.',
          'Wenn sie eine zeigt, sendet die App eine Meldung, solange du online bist: dass eine Bewertung abgefragt wurde, die angezeigte Stufe, ob die App installiert läuft, als die App aus Google Play oder in einem Browser-Tab, und die Version der App. Nicht das Sudoku, nicht seine Bewertung, nicht woher es kam. Ein Sudoku, das eingefügt wird, ohne dass du auf „Bewertung zeigen“ drückst, sendet nichts.',
          'Die Meldung geht einmal pro Sudoku, solange die Seite offen ist: Den Text zu ändern, ohne das Sudoku zu ändern, dasselbe Sudoku erneut einzufügen oder „Importieren“ erneut zu öffnen, sendet nichts weiter; welche Sudokus gezählt wurden, wird nur im Arbeitsspeicher gehalten, sodass nichts auf deinem Gerät gespeichert wird, und ein Neuladen fängt von vorn an.',
          'Ein Sudoku, das die App nicht laden kann, zeigt keine Bewertung und sendet nichts, und wenn die Schwierigkeit beim Spielen ausgeblendet ist, bietet „Importieren“ keine Bewertung an und sendet nichts. Die Bewertung wird auf deinem Gerät ermittelt, und das Sudoku wird dafür nicht gesendet.',
          'Wie bei den Meldungen oben ergänzt der Server das Land und bewahrt die Zählung drei Monate lang auf, liest die Adresse nur, um Anfragefluten abzuwehren, und den User-Agent nur, um Bots auszusortieren, und schreibt keines von beiden auf. Dabei wird kein Spiel gezählt. Offline, oder wenn dieses Gerät nicht mitgezählt wird, wird nichts gesendet und nichts aufbewahrt.'
        ]
      },
      {
        heading: 'Die Bewertung eines Sudokus auf der Bewertungsseite abfragen',
        paragraphs: [
          'Die Bewertungsseite, /de/sudoku-difficulty-rating/ (/sudoku-difficulty-rating/, /nb/sudoku-difficulty-rating/, /es/sudoku-difficulty-rating/, /fr/sudoku-difficulty-rating/), bewertet ein Sudoku, das du einfügst, wenn du auf „Dieses Sudoku bewerten“ drückst, mit dem eigenen Löser der App, auf deinem Gerät: Die Seite lädt den Löser erst dann, und das Sudoku wird nirgendwohin gesendet.',
          'Wenn sie eine Bewertung zeigt, sendet die Seite eine Meldung, solange du online bist, dieselbe Meldung wie die aus „Importieren“, aber mit der Angabe, dass sie von der Bewertungsseite kam: dass eine Bewertung abgefragt wurde, die angezeigte Stufe, dass es die Bewertungsseite war, und die Version der App. Nicht das Sudoku, nicht seine Bewertung, nicht seinen Knackpunkt, nicht woher es kam.',
          'Die Meldung geht einmal pro Sudoku, solange die Seite offen ist; welche Sudokus gezählt wurden, wird nur im Arbeitsspeicher gehalten, und ein Neuladen fängt von vorn an. Ein Sudoku, das die App nicht laden kann, zeigt keine Bewertung und sendet nichts, und „Knackpunkt zeigen“ sendet nichts.',
          'Eines der drei Bewertungsbilder der Seite zu speichern oder zu teilen, sendet die Teilen-Meldung oben, wie das Bild aus „Importieren“, und die Meldung sagt nicht, welches der drei es war. Die Bewertungen als Text zu kopieren, sendet nichts.',
          'Die Seite liest zwei Dinge, die die App in diesem Browser für sudokui.app speichert: „Dieses Gerät nicht mitzählen“, sodass die Seite nichts sendet, wenn es an ist, und die Wahl des Schriftzugs mit sudokui.app auf dem Bild.',
          'Wie bei den Meldungen oben ergänzt der Server das Land und bewahrt die Zählung drei Monate lang auf, liest die Adresse nur, um Anfragefluten abzuwehren, und den User-Agent nur, um Bots auszusortieren, und schreibt keines von beiden auf. Dabei wird kein Spiel gezählt. Offline wird nichts gesendet und nichts aufbewahrt.'
        ]
      },
      {
        heading: 'Wenn du schreibst: Rückmeldungen und E-Mails',
        paragraphs: [
          '„Feedback senden“, in den Einstellungen und in Info, und „Sieht falsch aus?“, unter einem Hinweis, öffnen ein Formular. Erst wenn du auf Senden drückst, sendet die App, was du geschrieben hast, die Art der Rückmeldung, die Version und Sprache der App, wie lange das Formular offen war (was der Server nur nutzt, um Menschen von Bots zu unterscheiden, und nicht weitergibt) und, wenn du sie angibst, deine E-Mail-Adresse für eine Antwort.',
          'Eine Rückmeldung zu einem Hinweis enthält auch den Hinweis: seine Technik, seine Notationszeile, die Einstellungen zu Techniken, Eindeutigkeit und Notizen, unter denen er gefunden wurde, woher er kam (der Hinweis-Knopf, ein Schritt, den der Hinweis anbot, Analyse oder Prüfen), und ob die App festgestellt hat, dass er mit der Lösung übereinstimmt.',
          'Solange „Spielfeld mitsenden“ angehakt ist, enthält die Rückmeldung das Spielfeld, wie es gerade ist, als Positionslink; nur wenn du „Angaben zu meinem Browser mitsenden“ anhakst, enthält sie den User-Agent deines Browsers (seinen Namen und sein System, manchmal das Gerätemodell).',
          'Der Server prüft die Rückmeldung und leitet sie als E-Mail an Anders Imenes weiter, der sudokUI betreibt; er selbst bewahrt keine Kopie auf. Die IP-Adresse, von der die Rückmeldung kam, wird nur gelesen, um Anfragefluten abzuwehren, im Arbeitsspeicher, wie oben. E-Mails an feedback@sudokui.app kommen im selben Postfach an.',
          'Cloudflare leitet die E-Mails über sein Email Routing weiter und führt 31 Tage lang ein Protokoll jeder E-Mail, die es verarbeitet, mit Absender, Empfänger und Betreff; dieses Protokoll löscht sich selbst, und keine Löschung erreicht es früher. Cloudflare, Inc. sitzt in den Vereinigten Staaten, und die E-Mails laufen über das Unternehmen nach dessen Bedingungen zur Datenverarbeitung (dem Datenschutzrahmen EU-USA und den Standardvertragsklauseln der EU).',
          'Das Postfach selbst liegt bei einem gewöhnlichen E-Mail-Anbieter. Eine Rückmeldung oder E-Mail wird dort aufbewahrt, bis sie bearbeitet ist, höchstens 12 Monate, und dann gelöscht, zusammen mit einer etwaigen Antwort darauf.',
          'Anders Imenes in Norwegen ist dafür verantwortlich (der Verantwortliche im Sinne des Datenschutzrechts). Eine Rückmeldung wird auf Grundlage deiner Einwilligung bearbeitet, die du durch das Senden gibst, um zu beheben, was sie beschreibt, oder um dir zu antworten; du kannst sie jederzeit widerrufen, und was du gesendet hast, wird dann gelöscht.',
          'Du kannst eine Kopie dessen verlangen, was du gesendet hast, auch in einem maschinenlesbaren Format, es berichtigen oder löschen lassen oder seine Verarbeitung einschränken lassen, indem du an feedback@sudokui.app schreibst, und du kannst dich bei Datatilsynet beschweren, der norwegischen Datenschutzbehörde.'
        ]
      },
      {
        heading: 'Scannen: die Kamera und ein Bild, das du wählst',
        paragraphs: [
          'Scannen, unter „Neu“ und in „Importieren“, liest ein gedrucktes Sudoku aus einem Bild. Die App liest ein Bild nur, wenn du eines mit „Foto oder Datei“ wählst (dein Telefon bietet vielleicht an, es mit der Kamera-App aufzunehmen), und sie bittet den Browser nur dann um die Kamera, wenn du auf „Kamera“ tippst, unter „Neu“ oder in „Importieren“: Das Kamerabild wird dann im Dialog gezeigt, und ein einzelnes Bild daraus wird nur gelesen, wenn du auf „Aufnehmen“ tippst.',
          'Das Bild wird auf deinem Gerät vom eigenen Code der App gelesen und nie gesendet, weder an sudokui.app noch irgendwohin sonst, und es wird nicht aufbewahrt: Die gelesenen Ziffern kommen zum Prüfen auf das Spielfeld, wie ein Sudoku, das eingegeben wird, und eine kleine graue Kopie des Gitters, wie der Scanner es sah, bleibt daneben im Arbeitsspeicher, solange du prüfst, und ist weg, wenn du auf „Prüfen & spielen“ drückst oder abbrichst oder neu lädst.',
          'Die Kamera schaltet sich aus, sobald die gelesenen Ziffern auf dem Spielfeld stehen, wenn du auf Abbrechen drückst und wenn der Dialog sich schließt; konnte das Bild nicht gelesen werden, oder zu wenige Ziffern darin, bleibt sie an, damit du es noch einmal versuchen kannst. Scannen sendet keine eigene Meldung: Ein Spiel, das mit einem gescannten Gitter begonnen wird, zählt als neues Sudoku, wie oben.'
        ]
      },
      {
        heading: 'Einfügen: die Zwischenablage',
        paragraphs: [
          'Einfügen, unter „Neu“ und in „Importieren“, bittet den Browser nur dann um den Text in deiner Zwischenablage, wenn du darauf tippst; dein Browser fragt dich vielleicht vorher. Der Text kommt in das Textfeld von „Importieren“, auf deinem Gerät, genau so, als hättest du ihn von Hand eingefügt; er wird nie gesendet, weder an sudokui.app noch irgendwohin sonst.',
          'Gibt der Browser nichts heraus, wird nichts gelesen. Das Lesen der Zwischenablage sendet nichts; was „Importieren“ sendet, wenn du eine Bewertung abfragst, steht oben.'
        ]
      },
      {
        heading: 'Was nie erfasst wird',
        paragraphs: [
          'Kein Konto, kein Passwort, kein Cookie, kein Fingerprinting, keine Werbung, kein Skript von Dritten und keine E-Mail-Adresse, es sei denn, du gibst eine in einer Rückmeldung an oder schreibst an feedback@sudokui.app. Deine Spiele, Notizen, Statistiken, deine Technik-Bilanz, deine Serie beim Sudoku des Tages, deine Liste beendeter Sudokus und deine persönliche Wertung bleiben im Speicher deines Browsers, auf deinem Gerät, und verlassen ihn nur auf die Weisen, die diese Seite beschreibt.',
          'Ist die App in mehr als einem Tab oder Fenster offen, spielt jeweils nur einer davon, und die anderen schreiben nichts: Der spielende bewahrt im selben Speicher einen zufälligen Namen für sich auf, damit ein Tab, der aufwacht, nachdem der Browser ihn pausiert hat, sofort merkt, dass er nicht mehr spielt. Dieser Name wird nie gesendet, und die Tabs geben das Spielen allein im Browser untereinander weiter.',
          'Im eigenen Verlauf jedes Tabs vermerkt die App außerdem, ob sie auf dieser Seite schon gestartet ist und, wenn sie sich selbst neu lädt, warum; der Browser bewahrt diese Vermerke mit dem Verlauf des Tabs auf, sie sagen nichts über dich, und sie werden nie gesendet.',
          'Deine Einstellungen werden im selben Speicher aufbewahrt, und darunter, ob du je selbst ein Design gewählt hast, das Jahr, in dem der Weihnachtslook zuletzt von selbst kam, und, solange er an ist, das Jahr seiner Saison und das Design, an dessen Stelle er trat: So kommt der Weihnachtslook im Dezember nur von selbst, wenn du nie eines gewählt hast, einmal pro Saison, und dein eigenes Design kommt am 1. Januar zurück. Welches Design du nutzt, wird nie gesendet.',
          'Die App führt auf deinem Gerät eine Liste der Sudokus, die du beendest: das Sudoku selbst, den Tag und die Hilfe, die du hattest. Sie merkt sich auch die Hilfe bei nicht beendeten Sudokus, bei höchstens 2.000 davon. Zeiten und Züge stehen nicht darin. Die Liste wird geführt, egal welche Bewertung du wählst, auch wenn dein Fortschritt ausgeblendet ist. Daraus wird deine Wertung berechnet, auf deinem Gerät, und nichts davon wird je gesendet. Über deine Wertung sagt die Zählung oben nur, ob sie eingeschaltet ist.',
          '„Kopie speichern“, unter „Du“, schreibt deinen Fortschritt in eine Datei, und du entscheidest, wohin sie kommt. Auf Handy oder Tablet übergibt „Kopie senden“ dieselbe Datei an das Teilen-Menü deines Geräts, und die App oder das Gerät, das du dort wählst, bekommt sie.',
          'In der Datei stehen diese Liste, die Hilfe bei nicht beendeten Sudokus, deine gelösten Sudokus und Zeiten je Stufe, wochenweise zusammengezählt, deine Technikstatistik, deine Ergebnisse bei den S-Rätseln und dein Titel. Sie nennt auch die Sudokus des Tages und Adventstürchen, die du gelöst hast, und die, bei denen du Hilfe hattest. Einstellungen, ein laufendes Spiel und alles, was noch auf den Versand wartet, stehen nicht darin. Wer die Datei hat, kann sie lesen.',
          'Eine Kopie, die du einliest, wird auf deinem Gerät gelesen und ergänzt, was dort ist; gesendet wird dafür nichts. Enthält sie ein Sudoku des Tages oder ein Türchen, das du auf diesem Gerät nicht gelöst hattest, wird dafür von hier aus keine Zeit gesendet oder zum Senden angeboten. Damit kein Spiel doppelt zählt, führt die App ihre Zählungen unter erfundenen Namen, die in der Datei stehen. Sie sagen nichts über dich und werden nie gesendet.',
          'Unter Einstellungen → Daten und Datenschutz → Spielverlauf löschen kannst du gespeicherte Spiele, Fortschritte bei den S-Rätseln, Bestzeiten, Serien, Technikstatistiken, deine Liste beendeter Sudokus, deine Wertung, alles aus eingelesenen Kopien und ungesendete Ergebnisse aus diesem Browser entfernen. Einstellungen und Offlinezugriff bleiben erhalten. „Neu anfangen“ unter deiner Wertung entfernt nur die Liste, die Wertung und den Titel. Gespeicherte Kopien bleiben, wo du sie abgelegt hast. Bereits gesendete Ergebnisse und anonyme Zählungen bleiben auf dem Server.'
        ]
      },
      {
        heading: 'Wer das betreibt und wie du es prüfen kannst',
        paragraphs: [
          'sudokUI wird von seinem Autor, Anders Imenes, aus Norwegen betrieben und von Cloudflare ausgeliefert. Der Quellcode, einschließlich allem, was diese Seite beschreibt, ist öffentlich: {source}. Fragen und Korrekturen sind willkommen unter feedback@sudokui.app oder dort als Issue.'
        ]
      }
    ],
    updated: 'Zuletzt geändert: Dezember 2026.'
  },
  fr: {
    name: 'Confidentialité',
    title: 'Confidentialité\u00a0: ce qu’envoie sudokUI',
    description:
      'Ce que sudokUI compte par défaut en ligne, comment désactiver le comptage et ce que vous envoyez en partageant une position ou votre temps du jour.',
    h1: 'Ce qu’envoie sudokUI, et ce qu’il conserve',
    lead:
      'La résolution se fait sur votre appareil. Par défaut, quand vous jouez en ligne, l’application signale le début et la fin des parties sans identifiant de joueur. Vous pouvez désactiver le comptage dans les Paramètres. Les sections suivantes précisent ce que vous pouvez aussi transmettre en partageant une position, en envoyant votre temps du jour ou en donnant votre avis.',
    sections: [
      {
        heading: 'Ce que le jeu en ligne envoie par défaut',
        paragraphs: [
          'Au premier coup et à la fin de la partie, l’application envoie un court message à sudokui.app. Il précise s’il s’agit du début ou de la fin d’une partie et si vous jouez sur une nouvelle grille, la grille du jour, une grille d’entraînement ou une grille partagée. Pour le calendrier de l’Avent, il indique aussi le numéro de la porte, de 1 à 24.',
          'Chaque message indique la langue choisie, le niveau de la grille et la version de l’application. Il précise aussi si l’application fonctionne en mode installé, comme application Google Play ou dans un onglet du navigateur.',
          'À la fin de la partie, le temps de résolution est arrondi au palier de 15 secondes inférieur. Tous les temps de deux heures ou plus sont regroupés. Un oui ou un non indique si vous avez utilisé une aide, sans préciser laquelle.',
          'Au premier coup, le message précise aussi quelle difficulté vous avez choisi d’afficher (HoDoKu, sudokUI ou masquée pendant la partie) et si votre cote personnelle est activée. Seul ce choix est envoyé, jamais votre cote ni votre titre. Le message de fin de partie n’en dit rien, car il contient votre temps.',
          'Pour une nouvelle grille, les deux messages indiquent comment elle a été choisie, par une réponse de cette liste\u00a0: un niveau, Débutant, Cauchemar, une grille en S, une difficulté visée, «\u202fLancez-moi un défi\u202f», «\u202fSurprenez-moi\u202f», votre propre grille (saisie, collée ou scannée) ou une autre façon, comme la première partie que l’application ouvre ou une grille tirée d’une page Apprendre. Ils n’indiquent jamais quelle grille c’était ni quelle difficulté vous visiez. Ils ne le disent plus si la page a été fermée ou rechargée ensuite.',
          'Le serveur ajoute le pays d’où venait la connexion, tel que Cloudflare l’indique, et conserve les comptes pendant trois mois dans Workers Analytics Engine de Cloudflare. Seuls les totaux de chaque jour sont conservés plus longtemps, sans date de fin, dans la base de données de sudokui.app\u00a0: combien de parties ont été commencées et combien résolues ce jour-là, celles de tout le monde ensemble, les grilles d’entraînement et les résolutions envoyées en différé comptées à part, et rien d’autre.',
          'Les messages ne contiennent ni nom, ni compte, ni cookie, ni identifiant d’appareil, ni adresse IP. Le serveur utilise l’adresse IP en mémoire pour limiter les afflux de requêtes. Il lit l’agent utilisateur du navigateur (nom, système et parfois modèle de l’appareil) pour exclure les moteurs de recherche, aperçus, navigateurs sans interface et outils de test. Il ne conserve ni l’adresse ni l’agent utilisateur.',
          'Aucun identifiant ne relie les parties entre elles. Par défaut, rien n’est stocké sur votre appareil pour ce comptage. Hors ligne, l’application n’envoie pas ces messages et ne les conserve pas pour plus tard.',
          'Ouvrir une nouvelle grille ne déclenche pas de message de début de partie. Saisir un chiffre, ajouter une note ou une couleur ou afficher les candidats compte comme premier coup.',
          'Une grille d’entraînement peut s’ouvrir déjà entamée, avec des chiffres et des candidats placés par l’application\u202f; elle compte à partir de votre propre premier coup. Une position que quelqu’un partage avec vous, ou une grille que vous collez, qui s’ouvre avec l’un de ces éléments, compte comme commencée dès son ouverture.',
          'Recommencer la grille que vous jouez avant de l’avoir résolue, ou la choisir à nouveau tant qu’elle est encore affichée, ne compte pas comme une nouvelle partie\u202f; rejouer une grille après l’avoir résolue compte comme une nouvelle partie, même si vous avez annulé le dernier chiffre.',
          'La page d’administration privée estime les temps par niveau à partir des nouvelles grilles, des grilles du jour et de l’Avent signalées comme résolues sans aide. Elle affiche la médiane dès dix résolutions de ce type. Les messages ne précisent pas si le temps compte pour les records. L’estimation peut donc inclure des parties recommencées, des grilles importées en cours de résolution et des résultats de versions antérieures.'
        ]
      },
      {
        heading: 'Comptage des parties hors ligne',
        paragraphs: [
          'Les Paramètres proposent un interrupteur, «\u202fAider à compter les parties, y compris hors ligne\u202f». Il est désactivé tant que vous ne l’activez pas. Activé, l’application conserve les mêmes messages sur votre appareil pendant que vous êtes hors ligne et les envoie, marqués comme envoyés en différé, la prochaine fois qu’elle est ouverte en ligne.',
          'Elle retient aussi le jour où elle a compté pour la première fois une partie avec l’interrupteur activé, pour qu’un message puisse dire si cet appareil avait déjà joué un jour précédent. Les deux sont effacés dès que vous désactivez l’interrupteur.',
          'Toujours aucun identifiant\u00a0: les messages sont ceux décrits plus haut, plus «\u202fenvoyé en différé\u202f», «\u202fcomptage activé\u202f» et «\u202fa déjà joué\u202f». Ils permettent d’estimer combien on joue hors ligne sans suivre personne.'
        ]
      },
      {
        heading: 'Désactiver le comptage',
        paragraphs: [
          'Les Paramètres proposent aussi «\u202fExclure cet appareil des comptages\u202f». Activé, l’application n’envoie aucun de ces messages depuis cet appareil, ni celui d’une difficulté que vous consultez dans Importer ou sur la page de difficulté, ni celui d’un lien ou d’une image que vous partagez (voir plus bas), en ligne comme hors ligne, et elle efface tout ce que l’autre interrupteur avait conservé.',
          'Le réglage lui-même est mémorisé sur votre appareil, comme vos autres paramètres, parce que vous l’avez demandé. Il vaut dans toutes les fenêtres ordinaires du navigateur où vous l’activez, pas dans une fenêtre privée\u202f; une application ajoutée à un écran d’accueil peut avoir ses propres paramètres, activez-le donc là aussi.',
          'Si vous le désactivez en cours de partie, l’application signale à ce moment-là que cette partie est commencée, puis qu’elle est terminée quand vous la résolvez, avec les mêmes données que pour toute autre partie. Une grille seulement ouverte compte, comme toujours, à partir de votre premier coup, et une grille déjà résolue n’est pas signalée.',
          'Ce réglage contrôle les messages de l’application. Le serveur ne peut pas le lire quand il reçoit une requête. Un lien partagé, un lien vers la grille du jour, la page d’accueil ou la page du calendrier de l’Avent, ouverts depuis l’extérieur de sudokui.app, peuvent toujours compter comme une visite.',
          'Votre temps du jour est toujours envoyé si vous touchez le bouton ou si vous avez activé l’envoi automatique. Vous pouvez aussi choisir d’envoyer votre temps pour une porte de l’Avent.'
        ]
      },
      {
        heading: 'Les temps de la grille du jour',
        paragraphs: [
          'Si vous résolvez la grille du jour sans aide, l’écran de victoire propose «\u202fEnvoyer mon temps\u202f» le jour même et jusqu’à une semaine après. L’application envoie le résultat uniquement si vous touchez le bouton ou activez l’envoi automatique.',
          'L’application envoie le numéro de la grille, votre temps en secondes, la grille terminée, la confirmation d’une résolution sans aide, le nombre d’indices (zéro) et un jeton aléatoire pour ce jour.',
          'Le résultat reste sur votre appareil jusqu’à la réponse du serveur. Si la connexion est coupée, si le serveur est occupé, si l’application se ferme ou si la partie passe dans un autre onglet, l’envoi reprend à la prochaine connexion. Le même jeton évite les doublons. Un refus définitif met fin aux tentatives.',
          'Le serveur vérifie la grille et enregistre le temps par tranches de 15\u00a0secondes avec le numéro de la grille, le jeton, la date de réception et les deux indications confirmant l’absence d’aide. Il écarte la grille après vérification. Les temps de deux heures ou plus sont regroupés dans une seule tranche. Chaque jour a un jeton indépendant.',
          'Pour les grilles du jour et de l’Avent, l’application conserve dans ce navigateur le jeton, le temps envoyé et le dernier résumé. Ces données sont enregistrées séparément de la liste des grilles récemment résolues. Effacer l’historique des parties supprime les deux.',
          'Une fois que vous avez envoyé un temps, l’écran de victoire propose un interrupteur, «\u202fEnvoyer automatiquement mes temps de la grille du jour\u202f», et les Paramètres ont le même. Il est désactivé tant que vous ne l’activez pas. L’interrupteur est mémorisé sur votre appareil, comme vos autres paramètres.',
          'L’application envoie ensuite les mêmes données pour chaque nouvelle grille du jour résolue sans aide. L’écran de victoire indique l’état de l’envoi. Si cette option est désactivée quand l’application vérifie la file d’attente, elle annule les envois automatiques en attente. Les envois demandés manuellement peuvent toujours être retentés.',
          'Vos propres résolutions des grilles du jour, leur temps et si vous avez eu de l’aide, sont aussi conservées sur votre appareil, au plus celles de 31\u00a0jours, pour que leur texte de partage puisse être envoyé à nouveau après la fermeture de l’écran de victoire\u202f; elles ne quittent l’appareil que des façons que décrit cette page. Le jour et l’aide figurent aussi dans votre liste de grilles terminées (voir plus bas), qui est gardée jusqu’à ce que vous l’effaciez et ne contient aucun temps.',
          'Si vous résolvez à nouveau une grille du jour sur le même appareil, votre première résolution reste son résultat, et aucun autre de vos temps n’est envoyé pour elle. Si vous l’aviez résolue sans aide et que ce premier temps n’a jamais été envoyé, l’écran de victoire de la nouvelle résolution propose de l’envoyer, et avec l’interrupteur activé il part tout seul après une résolution sans aide.',
          'L’aide utilisée sur une grille du jour lui reste aussi attachée. Si vous utilisez de l’aide avant de la résoudre, aucun temps n’est envoyé ni proposé pour elle, même si vous la recommencez et la résolvez sans aide. Il en va de même pour les portes de l’Avent. Pour cela, l’application retient où vous avez eu de l’aide, pour 31\u00a0grilles du jour et 48\u00a0portes au plus. Cela ne quitte votre appareil que dans une copie que vous enregistrez ou envoyez, et disparaît quand vous effacez l’historique des parties.'
        ]
      },
      {
        heading: 'Les portes du calendrier de l’Avent',
        paragraphs: [
          'Du 1er au 24\u00a0décembre, l’application a un calendrier de l’Avent\u00a0: la porte 1 s’ouvre le 1er\u00a0décembre, selon la date de votre appareil, puis une de plus chaque jour, avec la même grille pour tout le monde.',
          'Vous pouvez toucher «\u202fEnvoyer mon temps\u202f» après une résolution sans aide le jour de l’ouverture de la porte ou jusqu’à une semaine plus tard, au plus tard le 31\u00a0décembre. Les données envoyées sont les mêmes que pour la grille du jour, avec un numéro et un jeton aléatoire propres à la porte. À la fin de ce délai, les envois en attente sont annulés.',
          'L’envoi automatique des temps du jour ne concerne jamais les portes de l’Avent. Pour chaque porte, le serveur vérifie la grille et enregistre les mêmes données que pour la grille du jour.',
          'Quand vous commencez ou terminez une grille de l’Avent, le message habituel inclut le numéro de la porte.',
          'Le lien d’une porte ouvert depuis l’extérieur de sudokui.app compte une visite comme un lien partagé (voir plus bas), avec le numéro de la porte et son niveau une fois qu’elle est ouverte, et la page du calendrier elle-même, /fr/calendrier-de-l-avent/ (/advent/, /nb/julekalender/, /es/calendario-de-adviento/, /de/adventskalender/), ouverte depuis l’extérieur de sudokui.app, en compte une aussi, comme la page d’accueil (voir plus bas).',
          'Le texte d’une porte, partagé depuis son écran de victoire ou depuis la fenêtre de partage, compte comme le texte d’une porte, avec son numéro\u202f; un lien de grille, un lien de position ou une image partagés depuis une porte indiquent aussi laquelle (voir plus bas).',
          'Vos propres résolutions des portes, leur temps et si vous avez eu de l’aide, sont conservées sur votre appareil avec vos résolutions des grilles du jour, au plus 48, pour que le calendrier puisse marquer les portes que vous avez résolues et que leur texte puisse être partagé à nouveau\u202f; elles ne quittent l’appareil que des façons que décrit cette page. La liste des portes résolues est gardée jusqu’à ce que vous effaciez l’historique des parties, et une copie de votre progression (voir plus bas) les indique.'
        ]
      },
      {
        heading: 'Résultats des grilles du jour et de l’Avent',
        paragraphs: [
          'L’écran de victoire et la fenêtre de partage peuvent demander les résultats séparément. Cette requête indique la grille et ne contient aucune donnée sur le joueur.',
          'Le résumé public indique le nombre de résultats envoyés pour des grilles résolues sans aide. Dès dix envois, il affiche aussi un temps habituel. Nous écartons les 30 % les plus rapides et les 30 % les plus lents (arrondis à l’entier inférieur de chaque côté) et calculons la moyenne des autres temps.',
          'Nous arrondissons à cinq minutes jusqu’à trente envois. Ensuite, nous arrondissons à la minute en dessous de 20 minutes et à cinq minutes au-delà. Cette estimation ne change qu’après dix envois supplémentaires.',
          'Les temps individuels restent sur le serveur. Aucun classement personnel ne s’affiche. La page privée d’administration indique le nombre d’envois par porte de l’Avent et, dès dix envois, la médiane des intervalles de 15 secondes.',
          'Après la clôture des envois, la page privée compare trois évaluations de difficulté (sudokUI, SE et HoDoKu) aux temps médians des grilles du jour et de l’Avent ayant chacune au moins dix temps sans aide. Elle indique à quelle fréquence chaque évaluation a permis de prévoir laquelle de deux grilles prendrait le plus de temps. Votre cote personnelle reste sur votre appareil.'
        ]
      },
      {
        heading: 'Partage de liens, de texte et d’images',
        paragraphs: [
          'Un lien partagé indique la grille et peut inclure son niveau, sa difficulté HoDoKu et le nom de trois techniques au maximum. Un lien de défi contient aussi votre temps en secondes.',
          'Avec « Ma position », la partie après #s= ajoute vos chiffres, vos notes dans les coins et au centre, les candidats éliminés, les couleurs et le réglage des Candidats auto. Toute personne disposant du lien complet peut ouvrir cette position.',
          'Le navigateur omet cette partie quand il demande la page. Le message qui permet de compter les partages ne contient pas non plus la position. Si vous joignez la grille à votre commentaire, la position est envoyée à sudokUI.',
          'En ligne, l’application compte les liens et images que vous partagez, copiez ou enregistrez. Elle indique le type de lien (grille, position, défi ou résultat du jour ou de l’Avent) ou d’image (grille ou difficulté, depuis Importer ou la page de difficulté). Elle ne précise jamais si l’image contient un indice.',
          'Le message indique si vous avez utilisé le menu de partage, copié ou enregistré le contenu. Il précise le niveau, le numéro de la porte (de 1 à 24) le cas échéant, la version de l’application et si elle fonctionne en mode installé, comme application Google Play ou dans un onglet du navigateur. Il exclut le lien, le texte, l’image, la destination et le destinataire.',
          'Comme pour les messages ci-dessus, le serveur ajoute le pays et conserve le compte pendant trois mois, ne lit l’adresse que pour repousser les afflux de requêtes et l’agent utilisateur que pour écarter les robots, et n’enregistre ni l’un ni l’autre. Rien n’est conservé sur votre appareil pour ce message\u00a0: hors ligne, ou avec cet appareil exclu des comptages, rien n’est envoyé.',
          'L’image est créée sur votre appareil et n’est jamais envoyée à sudokui.app, pas plus que celle d’une difficulté, qui montre le nombre sur son échelle, avec le niveau s’il y en a un, et rien de la grille.',
          'Le choix entre les candidats ou vos notes et vos couleurs sur l’image de la grille, et celui de mettre ou non la mention sudokui.app sur une image (un seul choix pour les deux images, qu’elles soient faites dans la fenêtre de partage, dans Importer ou sur la page de difficulté), sont mémorisés sur votre appareil pour la prochaine image, et nulle part ailleurs.',
          'Copier la chaîne de la grille, ou la position sous forme de texte (la grille des notes), ou passer l’une ou l’autre au menu de partage de votre appareil, n’envoie rien.'
        ]
      },
      {
        heading: 'Visites depuis d’autres sites et applications',
        paragraphs: [
          'Quand quelqu’un ouvre un lien partagé, le lien d’une grille du jour, la page d’accueil ou la page du calendrier de l’Avent, chacun dans l’une de ses cinq langues, depuis l’extérieur de sudokui.app, le serveur compte une visite, en indiquant lequel de ceux-ci c’était, le niveau de la grille s’il y en a un, pour une porte du calendrier de l’Avent le numéro de la porte, pour un lien accompagnant une vidéo de sudokUI le nom court de la vidéo, le pays et un mot indiquant d’où on l’a ouvert.',
          'Le mot vient de ce que le navigateur indique sur l’endroit d’où le lien a été ouvert\u00a0: pour un autre site, généralement juste l’adresse de ce site\u202f; sur Android, parfois le nom de l’application. L’adresse elle-même n’est pas conservée.',
          'Quand le navigateur n’indique rien, ou ne nomme que l’application Android qui a ouvert le lien, le serveur lit une seule étiquette dans le lien lui-même, utm_source, que certains assistants d’IA ajoutent aux liens qu’ils donnent (celle de ChatGPT est utm_source=chatgpt.com)\u00a0: si c’est l’adresse de ChatGPT, Perplexity, Claude, Gemini ou Copilot, le mot est «\u202fun assistant d’IA\u202f».',
          'sudokUI met la même étiquette sur ses propres liens, à partir d’une liste fermée où chaque valeur donne le mot entre parenthèses\u00a0: utm_source=reddit (Reddit), enjoysudoku (le forum Enjoy Sudoku), hackernews (Hacker News), facebook (Facebook), discord (Discord), fediverse (Lemmy ou Mastodon), youtube (YouTube), social (un autre réseau social).',
          'Les autres valeurs sont chat (une application ou un site de messagerie instantanée), mail (une application de courriel ou un webmail), github (GitHub), sudoku (un autre site de sudoku), directory (un annuaire d’applications), press (un site d’actualités) ou poster (une affiche ou un flyer\u00a0: l’étiquette du code QR de ses affiches et flyers).',
          'Les liens qui accompagnent les vidéos de sudokUI sur YouTube disent à quelle vidéo ils appartiennent\u00a0: utm_source=youtube-app, youtube-rating, youtube-short ou youtube-lesson. Tous donnent le mot YouTube, et le nom court de la vidéo (app, rating, short ou lesson) est conservé avec ce mot. Quand le navigateur indique l’adresse de YouTube, le serveur lit quand même cette étiquette, mais seulement pour savoir de quelle vidéo il s’agit. L’étiquette ne dit jamais qui est venu.',
          'Une telle étiquette dit dans quel genre d’endroit le lien a été partagé, jamais qui l’a partagé\u202f; toute autre valeur est ignorée. Rien d’autre dans le lien n’est lu pour ce mot, et de l’étiquette on ne conserve que le mot qu’elle donne et, pour une vidéo, son nom court.',
          'Les autres sources possibles sont aucune (lien saisi ou enregistré dans les favoris, ou application ne précisant pas la source), un moteur de recherche, un assistant d’IA ou un autre site ou une autre application. Les annuaires d’applications comprennent par exemple AlternativeTo.',
          'Aucune visite n’est comptée quand le navigateur a déjà sudokUI et ouvre lui-même le lien ou la page d’accueil, ni quand l’application sudokUI de Google Play l’ouvre (voir plus bas)\u202f; l’application n’ouvre jamais elle-même la page du calendrier, donc une visite sur celle-ci depuis l’extérieur de sudokui.app compte même dans ce cas. On n’enregistre pas qui l’a ouvert.'
        ]
      },
      {
        heading: 'L’application Google Play',
        paragraphs: [
          'L’application sudokUI sur Google Play est ce site web, ouvert par le navigateur de votre téléphone dans une fenêtre à part. Elle envoie exactement ce que décrit cette page et rien de plus, et elle ne demande aucune autorisation Android.',
          'Elle ouvre sudokui.app avec un marqueur dans l’adresse, from=play, le même sur tous les téléphones, et met le même marqueur sur un lien sudokui.app que vous touchez dans une autre application quand votre téléphone ouvre ce lien dans l’application.',
          'La page lit le marqueur au démarrage et ne s’en sert que pour deux choses\u00a0: pour que les messages ci-dessus disent qu’elle fonctionne comme application Google Play, et pour ne suggérer ni d’installer sudokUI depuis le navigateur ni de tester l’application (voir plus bas).',
          'Le marqueur est gardé en mémoire tant que la page est ouverte et retiré de l’adresse aussitôt\u202f; quand la page se recharge d’elle-même, par exemple pour prendre une nouvelle version, elle remet le marqueur dans l’adresse pour ce rechargement. Rien n’est stocké pour lui sur votre appareil, sauf qu’un message conservé pendant que vous êtes hors ligne, avec «\u202fAider à compter les parties, y compris hors ligne\u202f» activé, indique l’application Google Play, comme il l’aurait fait en ligne.',
          'Ouvrir l’application, ou un lien dans celle-ci, ne compte pas comme une visite\u00a0: le serveur reconnaît l’ouverture au même marqueur, ou au nom de l’application, android-app://app.sudokui, quand le navigateur l’indique comme l’endroit d’où la page a été ouverte, et n’enregistre ni l’un ni l’autre.',
          'Vos parties et vos paramètres, dont les interrupteurs ci-dessus, sont conservés dans le stockage de ce navigateur pour sudokui.app, ils sont donc les mêmes dans l’application et dans le navigateur. Google Play enregistre que vous avez installé l’application, selon la propre politique de confidentialité de Google\u202f; sudokUI ne voit que ce que Google montre à tout développeur\u00a0: des totaux, comme les installations par pays, et les avis que les gens publient publiquement.',
          'Jusqu’au 1er\u00a0mars 2027, sudokui.app invite à aider à tester cette application, avec un lien vers le groupe des testeurs sur Google Groupes\u00a0: dans les paramètres, et tout en bas de l’écran de victoire après votre cinquième grille terminée, puis toutes les 25. L’invitation n’apparaît que si sudokui.app est ouvert dans un navigateur qui dit fonctionner sous Android, pas dans l’application Google Play ni dans sudokUI installé depuis le navigateur.',
          'Votre appareil décide de l’afficher ou non, d’après l’agent utilisateur du navigateur, le fait que sudokUI fonctionne ou non comme application, la date et le nombre de grilles terminées\u202f; rien n’est envoyé ni conservé pour cela, et le lien ne dit pas à Google de quelle page vous venez. Vous rejoignez le groupe sur le site de Google, avec un compte Google et selon sa politique de confidentialité. La personne qui développe sudokUI gère le groupe et peut voir qui l’a rejoint\u202f; les autres membres, non.'
        ]
      },
      {
        heading: 'Consulter la difficulté d’une grille dans Importer',
        paragraphs: [
          'Quand vous collez une grille dans Importer, l’application calcule son niveau et sa difficulté sur votre appareil (celle de HoDoKu, et aussi celle de sudokUI si vous l’avez choisie), et ne les affiche avant que vous la chargiez que si vous appuyez sur «\u202fVoir la difficulté\u202f»\u202f; à partir de là et jusqu’à la fermeture de la fenêtre, elle affiche la difficulté de chaque grille que vous collez.',
          'Quand elle en affiche une, l’application envoie un message, en ligne\u00a0: qu’une difficulté a été consultée, le niveau affiché, si l’application fonctionne en mode installé, comme application Google Play ou dans un onglet du navigateur, et la version de l’application. Ni la grille, ni sa difficulté HoDoKu, ni sa provenance. Une grille collée sans appuyer sur «\u202fVoir la difficulté\u202f» n’envoie rien.',
          'Le message part une fois par grille tant que la page est ouverte\u00a0: modifier le texte sans changer la grille, coller de nouveau la même grille ou rouvrir Importer n’envoie rien de plus\u202f; les grilles déjà comptées ne sont gardées qu’en mémoire, donc rien n’est stocké sur votre appareil, et un rechargement repart de zéro.',
          'Une grille que l’application ne peut pas charger n’affiche aucune difficulté et n’envoie rien, et quand la difficulté est masquée pendant la partie, Importer ne propose aucune difficulté et n’envoie rien. La difficulté est calculée sur votre appareil, et la grille n’est pas envoyée pour cela.',
          'Comme pour les messages ci-dessus, le serveur ajoute le pays et conserve le compte pendant trois mois, ne lit l’adresse que pour repousser les afflux de requêtes et l’agent utilisateur que pour écarter les robots, et n’enregistre ni l’un ni l’autre. Aucune partie n’est comptée. Hors ligne, ou avec cet appareil exclu des comptages, rien n’est envoyé et rien n’est conservé.'
        ]
      },
      {
        heading: 'Consulter la difficulté d’une grille sur la page de difficulté',
        paragraphs: [
          'La page de difficulté, /fr/sudoku-difficulty-rating/ (/sudoku-difficulty-rating/, /nb/sudoku-difficulty-rating/, /es/sudoku-difficulty-rating/, /de/sudoku-difficulty-rating/), évalue une grille que vous collez quand vous appuyez sur «\u202fÉvaluer cette grille\u202f», avec le propre moteur de l’application, sur votre appareil\u00a0: la page ne télécharge le moteur qu’à ce moment-là, et la grille n’est jamais envoyée nulle part.',
          'Quand elle affiche une difficulté, la page envoie un message, en ligne, le même que celui d’Importer mais indiquant qu’il vient de la page de difficulté\u00a0: qu’une difficulté a été consultée, le niveau affiché, que c’était la page de difficulté, et la version de l’application. Ni la grille, ni sa difficulté HoDoKu, ni son étape clé, ni sa provenance.',
          'Le message part une fois par grille tant que la page est ouverte\u202f; les grilles déjà comptées ne sont gardées qu’en mémoire, et un rechargement repart de zéro. Une grille que l’application ne peut pas charger n’affiche aucune difficulté et n’envoie rien, et «\u202fVoir l’étape clé\u202f» n’envoie rien.',
          'Enregistrer ou partager l’une des trois images de difficulté de la page envoie le message de partage décrit plus haut, comme l’image d’Importer, et le message ne dit pas laquelle des trois c’était. Copier les difficultés en texte n’envoie rien.',
          'La page lit deux choses que l’application conserve dans ce navigateur pour sudokui.app\u00a0: «\u202fExclure cet appareil des comptages\u202f», pour que la page n’envoie rien quand il est activé, et le choix de la mention sudokui.app sur l’image.',
          'Comme pour les messages ci-dessus, le serveur ajoute le pays et conserve le compte pendant trois mois, ne lit l’adresse que pour repousser les afflux de requêtes et l’agent utilisateur que pour écarter les robots, et n’enregistre ni l’un ni l’autre. Aucune partie n’est comptée. Hors ligne, rien n’est envoyé et rien n’est conservé.'
        ]
      },
      {
        heading: 'Si vous écrivez\u00a0: signalements et courriels',
        paragraphs: [
          '«\u202fEnvoyer des commentaires\u202f», dans les paramètres et dans Info, et «\u202fSemble faux\u202f?\u202f», sous un indice, ouvrent un formulaire. Ce n’est que lorsque vous appuyez sur Envoyer que l’application envoie ce que vous avez écrit, le type de signalement, la version et la langue de l’application, combien de temps le formulaire est resté ouvert (ce que le serveur utilise seulement pour distinguer les personnes des robots, et ne transmet pas) et, si vous en donnez une, votre adresse e-mail pour une réponse.',
          'Un signalement sur un indice contient aussi l’indice\u00a0: sa technique, sa notation, les réglages de techniques, d’unicité et de notes avec lesquels il a été trouvé, sa provenance (le bouton d’indice, une étape proposée par l’indice, Analyser ou Vérifier), et si l’application a vérifié qu’il concorde avec la solution.',
          'Tant que «\u202fJoindre la grille\u202f» est coché, le signalement contient la grille telle qu’elle est, sous forme de lien de position\u202f; ce n’est que si vous cochez «\u202fJoindre les informations de mon navigateur\u202f» qu’il contient l’agent utilisateur de votre navigateur (son nom et son système, parfois le modèle de l’appareil).',
          'Le serveur vérifie le signalement et le transmet par e-mail à Anders Imenes, qui gère sudokUI\u202f; il n’en garde lui-même aucune copie. L’adresse IP d’où vient le signalement n’est lue que pour repousser les afflux de requêtes, en mémoire, comme plus haut. Les courriels envoyés à feedback@sudokui.app arrivent dans la même boîte de réception.',
          'Cloudflare achemine le courrier par son service Email Routing et tient un journal de chaque courriel qu’il traite, avec son expéditeur, son destinataire et son objet, pendant 31\u00a0jours\u202f; ce journal s’efface de lui-même, et une suppression ne peut pas l’atteindre plus tôt. Cloudflare, Inc. est établie aux États-Unis, et le courrier passe par elle selon ses conditions de traitement des données (le cadre de protection des données UE-États-Unis et les clauses contractuelles types de l’UE).',
          'La boîte de réception elle-même est chez un fournisseur de messagerie ordinaire. Un signalement ou un courriel y est conservé jusqu’à ce qu’il ait été traité, au plus 12\u00a0mois, puis supprimé, avec toute réponse qui y a été faite.',
          'Anders Imenes, en Norvège, en est responsable (le responsable du traitement). Un signalement est traité sur la base de votre consentement, donné en l’envoyant, pour corriger ce qu’il décrit ou pour vous répondre\u202f; vous pouvez le retirer à tout moment, et ce que vous avez envoyé est alors supprimé.',
          'Vous pouvez demander une copie de ce que vous avez envoyé, y compris dans un format lisible par machine, sa rectification ou son effacement, ou la limitation de son traitement, en écrivant à feedback@sudokui.app, et vous pouvez introduire une réclamation auprès de Datatilsynet, l’autorité norvégienne de protection des données.'
        ]
      },
      {
        heading: 'Scanner\u00a0: l’appareil photo et une image que vous choisissez',
        paragraphs: [
          'Scanner, sous Nouveau et dans Importer, lit une grille imprimée à partir d’une image. L’application ne lit une image que si vous en choisissez une avec «\u202fPhoto ou fichier\u202f» (votre téléphone peut proposer de la prendre avec l’application photo), et elle ne demande l’appareil photo au navigateur que si vous touchez «\u202fAppareil photo\u202f», sous Nouveau ou dans Importer\u00a0: l’image de l’appareil photo s’affiche alors dans la fenêtre, et une seule image de ce flux n’est lue que quand vous touchez «\u202fPhotographier\u202f».',
          'L’image est lue sur votre appareil par le propre code de l’application et n’est jamais envoyée, ni à sudokui.app ni ailleurs, et elle n’est pas conservée\u00a0: les chiffres lus arrivent sur la grille pour que vous les vérifiiez, comme une grille en cours de saisie, et une petite copie grise de la grille telle que le scanner l’a vue reste à côté, en mémoire, pendant votre vérification, puis disparaît quand vous appuyez sur «\u202fVérifier et jouer\u202f» ou annulez, ou rechargez la page.',
          'L’appareil photo s’éteint dès que les chiffres lus sont sur la grille, quand vous appuyez sur Annuler et quand la fenêtre se ferme\u202f; si l’image n’a pas pu être lue, ou trop peu de chiffres, il reste allumé pour que vous puissiez réessayer. Scanner n’envoie aucun message propre\u00a0: une partie commencée à partir d’une grille scannée compte comme une nouvelle grille, comme plus haut.'
        ]
      },
      {
        heading: 'Coller\u00a0: le presse-papiers',
        paragraphs: [
          'Coller, sous Nouveau et dans Importer, ne demande au navigateur le texte de votre presse-papiers que lorsque vous le touchez\u202f; votre navigateur peut d’abord vous demander votre accord. Le texte va dans la zone de texte d’Importer, sur votre appareil, exactement comme si vous l’aviez collé à la main\u202f; il n’est jamais envoyé, ni à sudokui.app ni ailleurs.',
          'Si le navigateur ne transmet rien, rien n’est lu. Lire le presse-papiers n’envoie rien\u202f; ce qu’envoie Importer quand vous demandez une difficulté est décrit plus haut.'
        ]
      },
      {
        heading: 'Ce qui n’est jamais collecté',
        paragraphs: [
          'Aucun compte, aucun mot de passe, aucun cookie, aucune empreinte de navigateur, aucune publicité, aucun script tiers, et aucune adresse e-mail, sauf si vous en donnez une dans un signalement ou écrivez à feedback@sudokui.app. Vos parties, vos notes, vos statistiques, votre bilan de techniques, votre série de grilles du jour, votre liste de grilles terminées et votre cote personnelle restent dans le stockage de votre navigateur, sur votre appareil, et n’en sortent que des façons que décrit cette page.',
          'Quand l’application est ouverte dans plus d’un onglet ou d’une fenêtre, un seul joue à la fois et les autres n’écrivent rien\u00a0: celui qui joue garde pour lui un nom aléatoire dans ce même stockage, pour qu’un onglet qui se réveille après que le navigateur l’a mis en pause voie aussitôt qu’il ne joue plus. Ce nom n’est jamais envoyé, et les onglets se passent la main uniquement à l’intérieur du navigateur.',
          'Dans l’historique propre à chaque onglet, l’application inscrit aussi si elle a déjà démarré sur cette page et, quand elle se recharge d’elle-même, pourquoi\u202f; le navigateur garde ces mentions avec l’historique de l’onglet, elles ne disent rien de vous, et elles ne sont jamais envoyées.',
          'Vos paramètres sont conservés dans ce même stockage, et parmi eux le fait que vous avez déjà choisi vous-même un thème ou non, l’année où l’apparence de Noël s’est activée d’elle-même pour la dernière fois et, tant qu’elle est active, l’année de sa saison et le thème qu’elle a remplacé\u00a0: ainsi, l’apparence de Noël ne s’active d’elle-même en décembre que si vous n’avez jamais choisi de thème, une fois par saison, et votre propre thème revient le 1er\u00a0janvier. Le thème que vous utilisez n’est jamais envoyé.',
          'L’application garde sur votre appareil une liste des grilles que vous terminez\u00a0: la grille elle-même, le jour et l’aide que vous avez eue. Elle retient aussi l’aide eue sur les grilles non terminées, 2\u202f000 au plus. Ni temps ni coups n’y figurent. La liste est tenue quelle que soit la difficulté affichée, HoDoKu ou sudokUI, et même quand votre progression est masquée. Votre cote est calculée à partir de cette liste, sur votre appareil, et rien n’en est jamais envoyé. Seul le fait qu’elle soit activée est compté.',
          '«\u202fEnregistrer une copie\u202f», dans «\u202fVous\u202f», écrit votre progression dans un fichier, et vous choisissez où. Sur un téléphone ou une tablette, «\u202fEnvoyer une copie\u202f» remet ce même fichier au menu de partage de votre appareil, et l’application ou l’appareil que vous y choisissez le reçoit.',
          'Le fichier contient cette liste, l’aide sur les grilles non terminées, vos grilles résolues et vos temps par niveau, additionnés semaine par semaine, vos statistiques par technique, vos résultats sur les grilles en S et votre titre. Il indique les grilles du jour et les portes de l’Avent que vous avez résolues, et celles où vous avez eu de l’aide. Il ne contient ni paramètres, ni partie en cours, ni envoi en attente. Quiconque a le fichier peut le lire.',
          'Une copie que vous importez est lue sur votre appareil et s’ajoute à ce qui s’y trouve\u202f; rien n’est envoyé pour elle. Si elle contient une grille du jour ou une porte que vous n’aviez pas résolue ici, aucun temps n’est envoyé ni proposé pour elle depuis cet appareil. Pour qu’aucune partie ne soit comptée deux fois, l’application tient ses comptes sous des noms inventés, qui figurent dans le fichier. Ils ne disent rien de vous et ne sont jamais envoyés.',
          'Pour effacer de ce navigateur les parties enregistrées, la progression des grilles en S, les records, les séries, les statistiques par technique, la liste des grilles terminées, votre cote, ce qui vient d’une copie importée et les résultats non envoyés, ouvrez Paramètres → Données et confidentialité → Effacer l’historique de jeu. Les paramètres, l’accès hors ligne et vos copies enregistrées restent. «\u202fRepartir de zéro\u202f», sous votre cote, ne retire que la liste, la cote et le titre. Les résultats envoyés et les statistiques anonymes restent sur le serveur.'
        ]
      },
      {
        heading: 'Qui gère sudokUI, et comment le vérifier',
        paragraphs: [
          'sudokUI est géré depuis la Norvège par son auteur, Anders Imenes, et servi par Cloudflare. Le code source, y compris tout ce que décrit cette page, est public\u00a0: {source}. Les questions et corrections sont les bienvenues à feedback@sudokui.app, ou sous forme de ticket (issue) sur ce dépôt.'
        ]
      }
    ],
    updated: 'Dernière modification\u00a0: décembre 2026.'
  }
};
