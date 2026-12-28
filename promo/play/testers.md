# Asking friends to test the app from Google Play

Google lets a new personal developer account publish an app only after a closed test: at least 12 testers opted in, without a break, for at least 14 days ([docs/play-store-plan.md](../../docs/play-store-plan.md), "The 12 testers are the long pole"). Below is a message to send them, in Norwegian and in English: by text, e-mail, Messenger or the church's newsletter. Change the greeting and the last line to your own.

## What counts: three steps, not one

A tester is somebody who has done all three. Each step loses a few people, so ask 25 to 30 and hope for 20.

| Step | What they do | What it means | Where you see it |
|---|---|---|---|
| 1. Join the group | Join [sudokui-testers](https://groups.google.com/g/sudokui-testers) with the Google account they have in Google Play | They **may** take part. Google counts nothing yet | The group's Members page |
| 2. Opt in | Open the test's own link on the phone and tap "Become a tester" | They **are** a tester. This is what Google counts, and their 14 days begin | Play Console, the closed test |
| 3. Stay in and play | Install the app from Google Play through the same link, play now and then, and do not leave the test | They still count on day 14, and the test shows real use | Play Console, and what they tell you |

- **The days are counted from the opt-in, not from the install.** Someone who leaves the test and comes back starts again. Having the app installed is not what Google's rule names, but a tester who never installs it or never plays is no use to the test: Google asks about the testers' engagement and feedback when you apply for production, and can ask for more testing.
- **The clock that matters is the twelfth tester's.** An early tester is in for longer than 14 days, which is why every text says "at least 14 days". With 12 exactly, one person leaving stops the clock, so go on asking until there are 15 to 20 who have opted in.
- These rules are Google's, read in search summaries of its help pages ([App testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465)), last on 28 December 2026. Read the page itself before you apply.

## How it goes on your side

The testers are a Google Group, made on 8 December 2026: **sudokui-testers**, its page https://groups.google.com/g/sudokui-testers and its address `sudokui-testers@googlegroups.com`. Anyone can join it, only you can post in it, and only you can see who has joined. Each tester joins it themselves, so no e-mail addresses pass through you. In Play Console the group is the closed test's tester list (Test and release > Testing > Closed testing > Testers > Google Groups: the group's address), and the track's Countries / regions must include every country a tester lives in (android/README.md, "Upload").

Once the first build has passed review and the app opens without an address bar (android/README.md, "The two fingerprints"), the Testers tab shows the opt-in link. Then:

1. **Post it to the group.** It reaches everybody who is a member that day by e-mail.
2. **Put it in the group's welcome message too** (Group settings > General), and in the group's description. The post does not reach anybody who joins after it, and the site goes on inviting people until 1 March 2027. Without this, everyone who joins later waits for a link that never comes.
3. **Look at the two numbers once or twice a week**: members in the group, and testers opted in in Play Console. When the first is well above the second, post a short reminder with the link.
4. Write down what testers tell you: Google asks about it when you apply for production.

sudokui.app asks as well, until 1 March 2027 and only in a browser tab on an Android phone or tablet: in Settings right under "Install app", and at the end of the win screen after the fifth finished puzzle and every 25th (src/ui/testersNote.tsx). It never shows in the app from Google Play, nothing is sent or stored for it, and it ends by itself. When the opt-in link is live and in the welcome message, "A separate invitation to the test follows" is still true: they find it in the group.

Only Android phones can take part. Someone with an iPhone can still play at sudokui.app, but cannot count as a tester.

## Norsk

```text
Hei!

Jeg har laget en sudoku-app, sudokUI, og nå skal den inn på Google Play. Før Google slipper den ut, må minst 12 personer være med på en test i 14 dager. Vil du være en av dem? Det tar bare noen minutter, og appen er gratis, uten reklame og uten innlogging.

Slik gjør du det:
1. Bli med i testgruppen: https://groups.google.com/g/sudokui-testers. Bruk den samme Google-kontoen som du har i Google Play på Android-telefonen din. Bare jeg kan skrive i gruppen og se hvem som er med.
2. Bli med i selve testen. Å være med i gruppen er ikke nok: du får en egen lenke til testen gjennom gruppen, på e-post. Åpne den på telefonen og trykk «Bli testperson».
3. Installer sudokUI fra Google Play via den samme lenken.
4. Bli i testen i minst 14 dager, og la appen ligge på telefonen så lenge. Melder du deg av underveis, begynner dagene dine på nytt.
5. Spill noen runder innimellom. Står du fast, trykk «Hint» og så «Vis meg», så tegner appen teknikken på brettet ditt.
6. Si fra hvis noe ser rart ut eller ikke virker, til meg eller med «Send tilbakemelding» nederst i Innstillinger.

Har du iPhone, kan du ikke være testperson, men du kan spille på sudokui.app.

Tusen takk!
Anders
```

## English

```text
Hi!

I have made a sudoku app, sudokUI, and it is about to go on Google Play. Before Google lets it out, at least 12 people need to take part in a test for 14 days. Would you be one of them? It takes a few minutes, and the app is free, with no ads and no sign-up.

What to do:
1. Join the testers' group: https://groups.google.com/g/sudokui-testers. Use the same Google account you have in Google Play on your Android phone. Only I can post in the group or see who is in it.
2. Join the test itself. Being in the group is not enough: a separate link to the test comes to you through the group, by e-mail. Open it on the phone and tap "Become a tester".
3. Install sudokUI from Google Play through the same link.
4. Stay in the test for at least 14 days, and keep the app on your phone that long. If you leave the test on the way, your days start again.
5. Play a few games now and then. When you are stuck, tap "Hint" and then "Show me", and the app draws the technique on your own board.
6. Tell me if anything looks wrong or does not work, by replying to me or with "Send feedback" at the bottom of Settings.

If you have an iPhone, you cannot be a tester, but you can play at sudokui.app.

Thank you so much!
Anders
```

**Uncertain:** the names of the buttons and settings (Google Groups' "Welcome message", Google Groups' "Join group"; the opt-in's "Become a tester", in Norwegian Play «Bli testperson») are Google's and may read a little differently on the page; the steps are the same. A post reaches a member by e-mail as long as they keep the group's default delivery (each message by e-mail); someone who turned it off finds the link on the group's page only if members may see conversations there (Group settings > General > Who can view conversations). If a tester says no link came, send it to them yourself.
