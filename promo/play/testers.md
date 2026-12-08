# Asking friends to test the app from Google Play

Google lets a new personal developer account publish an app only after a closed test: at least 12 testers opted in, without a break, for at least 14 days ([docs/play-store-plan.md](../../docs/play-store-plan.md), "The 12 testers are the long pole"). Below is a message to send them, in Norwegian and in English: by text, e-mail, Messenger or the church's newsletter. Change the greeting and the last line to your own.

How it goes on your side: the testers are a Google Group, made on 8 December 2026: **sudokui-testers**, its page https://groups.google.com/g/sudokui-testers and its address `sudokui-testers@googlegroups.com`. Anyone can join it, only you can post in it, and only you can see who has joined. Each tester joins it themselves, with the Google account they use in Play Store on their Android phone, so no e-mail addresses pass through you. In Play Console the group is the closed test's tester list (Test and release > Testing > Closed testing > Testers > Google Groups: the group's address), and the track's Countries / regions must include every country a tester lives in (android/README.md, "Upload"). Once the first build has passed review and the app opens without an address bar (android/README.md, "The two fingerprints"), post the opt-in link Play Console shows on the Testers tab to the group: it reaches every member by e-mail, and each opens it on the phone, signed in with the account they joined with. The group's Members page shows you who has joined; the opt-ins themselves only Play Console counts. The 14 days start when the twelfth tester has opted in, and Google asks about the test when you apply for production: write down what testers tell you.

sudokui.app asks as well: until 1 March 2027, in a browser tab on an Android phone or tablet, the top of the app's footer links the group (src/ui/testersNote.tsx). It never shows in the app from Google Play, sends nothing, and ends by itself.

Only Android phones can take part. Someone with an iPhone can still play at sudokui.app, but cannot count as a tester.

## Norsk

```text
Hei!

Jeg har laget en sudoku-app, sudokUI, og nå skal den inn på Google Play. Før Google slipper den ut, må minst 12 personer teste den i 14 dager. Vil du være en av dem? Det tar bare noen minutter, og appen er gratis, uten reklame og uten innlogging.

Slik gjør du det:
1. Bli med i testgruppen: https://groups.google.com/g/sudokui-testers. Bruk den samme Google-kontoen som du har i Play Butikk på Android-telefonen din. Bare jeg kan skrive i gruppen og se hvem som er med.
2. Når appen er klar til testing, sender jeg en lenke i gruppen, og du får den på e-post. Åpne den på telefonen og trykk «Bli testperson».
3. Installer sudokUI fra Google Play via lenken.
4. La appen ligge på telefonen i minst 14 dager. Det er det viktigste: Google teller hvor mange som har den installert.
5. Spill noen runder innimellom. Står du fast, trykk «Hint» og så «Vis meg», så tegner appen teknikken på brettet ditt. I desember åpner appen på dagens luke i julekalenderen; under «Ny» finner du de andre oppgavene.
6. Si fra hvis noe ser rart ut eller ikke virker, til meg eller med «Send tilbakemelding» nederst i appen.

Har du iPhone, kan du ikke være testperson, men du kan spille på sudokui.app.

Tusen takk!
Anders
```

## English

```text
Hi!

I have made a sudoku app, sudokUI, and it is about to go on Google Play. Before Google lets it out, at least 12 people need to test it for 14 days. Would you be one of them? It takes a few minutes, and the app is free, with no ads and no sign-up.

What to do:
1. Join the testers' group: https://groups.google.com/g/sudokui-testers. Use the same Google account you use in Play Store on your Android phone. Only I can post in the group or see who is in it.
2. When the app is ready for testing, I will post a link in the group, and it comes to you by e-mail. Open it on the phone and tap "Become a tester".
3. Install sudokUI from Google Play through the link.
4. Keep the app on your phone for at least 14 days. That is the important part: Google counts how many people have it installed.
5. Play a few games now and then. When you are stuck, tap "Hint" and then "Show me", and the app draws the technique on your own board. In December the app opens on the day's door of its advent calendar; "New" has the other puzzles.
6. Tell me if anything looks wrong or does not work, by replying to me or with "Send feedback" at the bottom of the app.

If you have an iPhone, you cannot be a tester, but you can play at sudokui.app.

Thank you so much!
Anders
```

**Uncertain:** the names of the buttons (Google Groups' "Join group"; the opt-in's "Become a tester", in Norwegian Play «Bli testperson») are Google's and may read a little differently on the page; the steps are the same. A post reaches a member by e-mail as long as they keep the group's default delivery (each message by e-mail); someone who turned it off finds the link on the group's page only if members may see conversations there (Group settings > General > Who can view conversations). If a tester says no link came, send it to them yourself.
