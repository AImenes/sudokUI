# Handover to the local Claude Code session, 8 December 2026

**For Claude Code running on the owner's own PC, in a clean clone of
`main`.** Until 8 December 2026 sudokUI was built from a cloud Claude Code
session. That session is being retired. Everything it decided is already in
the repository: start at [README.md](README.md) in this folder, which says
what each doc decides. This note carries only what lived in that session
and nowhere else: how the work was done, the rules the owner set, and the
threads still open.

Read it all once. Then follow **"When you have read this"** at the end.
The last step deletes this file.

This repository is public. Nothing private is written here, and nothing
private should be added to it (see the rules below).

## The state of `main` at handover

The newest work first. All of it is live on sudokui.app:

- **The tester group and the "Help test on Android" line.** Testers now
  join the Google Group instead of sending their addresses
  (`promo/play/testers.md`, `android/README.md`). On Android,
  sudokui.app opened in a browser tab asks for testers, since 2.2.3 in
  Settings and on some win screens (`src/ui/testersNote.tsx`). It isn't
  shown in the Play app, in the installed web app or on other devices.
  Nothing is sent or stored for it, and the privacy page says so.
- **sudokUI on Google Play** (merge `df0aa7b`): the Trusted Web Activity
  shell in `android/`, the `from=play` marker (`src/content/googlePlay.ts`),
  the privacy page's "The app from Google Play" section in en, nb and es,
  and the store listing, pictures and Play Console answers in
  `promo/play/`.
- **Dependabot's terser bump, PR 64** (`b49dcff`). The built `dist/` was
  byte-identical, and it closed a moderate alert that only affected the
  build.
- **/admin: all-time numbers and the whole page as text** (`5c87174`).
  There is a `game_days` table in D1, filled by a cron at 01:17 UTC and
  by every /admin load. It counts from 22 October 2026 (`worker/gameDays.ts`,
  `migrations/0003_game_days.sql`).
- **Two contributions from Danh** (GitHub `danhtran9k`): PR 62 (the
  technique name in the practice bar opens the guide) and PR 63 (glossary
  previews in Learn). Each was merged with a small fix on top.
- **Issue 60**: a number key shows a dot once all nine of that digit are
  placed.

How a change ships:
- Every push to `main` deploys through Cloudflare Workers Builds
  ([deployment.md](deployment.md)). There is no other release step, and a
  rollback is a revert.
- GitHub Actions run three workflows:
  - `ci.yml`: test-and-build, and browser-smoke with CI's DejaVu fonts.
  - `live-check.yml`: after every push to main, once the site serves the
    pushed commit, and again each morning at 06:23 UTC.
  - `indexnow.yml`: on every push to main.

## How the work was done (keep doing it)

- **One branch per piece of work, merged with `git merge --no-ff`**, so that
  `main` reads as one "Merge: …" commit per piece. Run the full checks on the
  merge itself before pushing `main`. After the push, watch Workers Builds
  and the "Live check" run.
- **Commit messages:** the subject is "Area: plain sentence", e.g.
  `Admin: the whole page as text, to paste into a conversation`. The body is
  plain English and says what changed and why. Look at `git log` for the
  tone.
- **The full checks,** in order:
  1. `npx tsc -b`
  2. `npx vitest run`
  3. `PATH_DIGEST=menus npx vitest run tests/pathDigest`
  4. `npm run build`
  5. `npx playwright test --trace off --workers=2 --reporter=line`
  6. On Linux or WSL only, the same again with
     `FONTCONFIG_FILE=$PWD/tests/e2e/ci-fonts.conf`. That run uses CI's
     DejaVu fonts, which wrap text differently: PR 63's CI failure showed
     up only there.
- **Local Playwright setup:**
  - Install Chromium once with `npx playwright install chromium`.
  - The cloud used `PW_CHROMIUM=<path>`. Locally you need neither that nor
    `PW_PORT`; `PW_PORT` matters only when two checkouts run tests at the
    same time.
  - `vite preview` holds a lock per checkout. Ad-hoc previews take
    `--bypass-lock`, as `scripts/play-store-shots.ts` does.
- **Known flaky browser tests.** Rerun a failure on its own with
  `--repeat-each=3` before calling it a flake. They are named by title,
  with line numbers as of 8 December, because the numbers drift:
  - `smoke.spec`:
    - the pause card's mark (≈181);
    - B rings two-candidate cells (≈291);
    - the hint panel and H (≈619);
    - Save image (≈2815);
    - Share this hint (≈2899);
    - the set-proof tests between ≈3128 and ≈3303;
    - "Looks wrong?" under a hint (≈3864), where a lost H key press makes
      the "Use Hint" click fail.
  - `guard.spec`: three games in one tab (≈316).
  - `play.spec`: a link opened in a new tab (≈142).
  - `solved.spec`.
  - `pastDaily.spec`: keeps its win screen (≈169).
- **Big changes went through a fixed pattern:**
  1. One agent builds.
  2. Two reviews run in parallel. One reads the code, privacy and policy
     with skepticism. The other runs the app in a browser and looks at it
     as a player would, with screenshots.
  3. One agent verifies every finding, fixes the real ones and runs the
     full checks.

  Both reviews found real bugs nearly every time. Keep the pattern for
  anything that players see or that touches privacy.

## Standing rules from the owner

Before deleting this note, move these into the "Standing rules" in
[README.md](README.md) (or into a root `CLAUDE.md` that points there):

- **The privacy page says exactly what the code sends, stores and reads.**
  That page is `src/content/privacy.ts`, in English, Norwegian and Spanish,
  and it changes in the same commit as the code. When it changes, the owner
  also updates Google Play's Data safety form that same week; the answers
  are in `promo/play/console-answers.md`. The same goes for any number the
  store listing quotes, such as the count of techniques.
- **No accounts, and no per-person or per-device tracking.** The app sends
  only the lines the privacy page describes.
- **No Reddit pixel, no Google Ads tag or pixel,** and no ad-tracking
  script of any kind. Ad and campaign links are tagged only with a
  `utm_source` from the closed list in [link-tags.md](link-tags.md).
- **Never name subreddits in the app,** and never help get around
  r/sudoku's ban. Don't name competing apps in the app; HoDoKu may be
  credited. Don't run the HoDoKu jar.
- **When checking the live site, only GET.** Never POST to the `/api/`
  routes, because they count real data.
- **Never force-push `main`,** and never rewrite someone else's branch.
  Never use a bare `git stash`.
- **GitHub actions on others' behalf need the owner's OK first.** That
  covers comments, reviews, approvals, merging a PR and approving a
  contributor's workflow run. Comments Claude writes end with a
  "Generated by Claude Code" line.
- **Private things never go in this public repository or to outside
  services.** That means the owner's Play Console login, contributors' and
  feedback senders' e-mail addresses, and anything personal about the
  owner. The public contact is `feedback@sudokui.app`.
- **Pronouns:** use they/them for contributors unless they say otherwise.
  In replies drafted to a contributor, address them as "you".
- **Every UI string exists in en, nb and es** ([translations.md](translations.md)).
  Light first, as the Standing rules already say.

## Open threads

1. **Google Play.** [play-store-plan.md](play-store-plan.md), "Status",
   has the details; the owner's steps are in [../android/README.md](../android/README.md).
   - **The account:** a personal developer account named "Gnist Tools".
     It is waiting on Google's identity check, which was submitted
     8 December and takes a few days.
   - **After the identity check:** the owner verifies the contact phone
     number and does the Android device check in the Play Console app. The
     owner's test phone runs /e/OS, and signing in to the Play Console app
     there worked.
   - **Then the owner, in order:**
     1. Create the app.
     2. Fill in App content and Data safety from `console-answers.md`.
     3. Fill in the listing from `promo/play/listing.md`, with screenshots
        1, 2, 3, 4 and 6 (not 5).
     4. Build with Bubblewrap on the PC, following `android/README.md`
        from WSL2 onwards. The key password is letters and digits only.
     5. Upload to Closed testing, with the Google Group
        `sudokui-testers@googlegroups.com` as the tester list.
   - **Your job when the owner sends the two SHA-256 fingerprints** (the
     app signing key and the upload key):
     1. Write `public/.well-known/assetlinks.json` in the exact format
        `android/README.md` shows. `tests/assetLinks.test.ts` starts
        checking it as soon as it exists.
     2. Merge and deploy.
     3. Run the README's curl checks.
   - **No real Android build has been run yet.** The cloud couldn't reach
     dl.google.com, so the owner's first `bubblewrap build` is the first
     Gradle build. If it fails, fix it with the owner.
   - **One hand edit in generated code:**
     `android/app/src/main/java/app/sudokui/LauncherActivity.java` adds
     the marker to every sudokui.app link the app opens.
     - `bubblewrap update` overwrites it. The README section "The one hand
       edit" shows how to put it back.
     - `tests/android.test.ts` fails if it is missing.
   - **The testers:**
     - The Google Group `sudokui-testers` (https://groups.google.com/g/sudokui-testers).
       Anyone can join, and only the owner sees the members.
     - Google needs 12 testers opted in for 14 days in a row.
     - The invitation on the site stops by itself on 1 March 2027 (`TESTERS_END`).
       Its header comment lists what to remove once the app is in
       production.
     - Known gap: an Android tablet that asks for the desktop site
       reports itself as Linux, so it doesn't see the line.
   - **After the 14 days:** the owner applies for production. Add a dated
     line to [launch-log.md](launch-log.md) when it is live.
   - **Every year before 31 August,** rebuild the app for Google's new
     target API level (README).
2. **Follow-ups on Danh's glossary preview (PR 63),** offered to Danh. Pick
   them up if Danh doesn't:
   - `role="group"` with `aria-labelledby` on the card;
   - closing the card on blur;
   - Escape keeping focus inside the card.
3. **Offered to the owner, not yet answered.** Ask before building any of
   these:
   - a tip jar;
   - an iPhone "Add to Home Screen" tip;
   - a small Google search ads test, tagged only by `utm_source`;
   - clearer wording in the practice list;
   - a follow-up for short laptop screens;
   - whether a screen reader should announce the number key's
     "all nine placed" dot when it appears (issue 60).
4. **Dependabot PRs:** build `main` and the PR, and diff `dist/`. If the
   bump is harmless, merge it with the owner's OK. PR 64 is the example.
5. **A "HoDoKu mode" for the rating, the owner's idea (9 December 2026),
   not decided.** Rate with HoDoKu's own technique set only, by leaving
   sudokUI's extra techniques out of the solving path the way the
   uniqueness switch leaves uniqueness out, so the score matches HoDoKu's.
   Caveats: Death Blossom is on here but off by default in HoDoKu;
   HoDoKu's Finned Franken fish is missing here and would have to be
   added; search order and HoDoKu's choice among several instances of a
   technique can still make small differences. Measure against the real
   HoDoKu first (the owner runs it; don't run the HoDoKu jar yourself),
   and read [rating-chains.md](rating-chains.md): on 25 November the
   owner chose not to over-emphasise matching HoDoKu. Ask before
   building.

## Reading the numbers

- **/admin** sits behind Cloudflare Access. Its "Copy the whole page as
  text" button gives compact Markdown, and the owner pastes it to you for
  performance reviews. "All time" counts from 22 October 2026.
- **The goal** is 100 games a day by 31 January 2027, without a campaign
  ([goals.md](goals.md), [reach-plan-2026-11.md](reach-plan-2026-11.md)).
- **Early December:**
  - Quiet days run at about 30 to 50 games.
  - Hacker News spikes don't last.
  - A few heavy players carry much of the volume.
  - Shares are close to zero.
- **Advice the owner was given:**
  - Stop the daily Hacker News posts about each advent door, and save
    Hacker News for one Show HN.
  - The three best reach moves: a small search ads test, the Google Play
    app, and listings on menneske.no and AlternativeTo.

## Left over from the cloud session

- The branch `claude/adoring-curie-nlizdj` was the cloud session's working
  branch. Everything on it is in `main`, so ask the owner whether to delete
  it.
- In the cloud, GitHub was reachable only through `gh api` REST. Locally,
  plain `gh` works once the owner is logged in.

## When you have read this

1. Tell the owner in a few lines what you understood: the state, the open
   threads and the rules. Ask about anything unclear.
2. With the owner's OK:
   - move "Standing rules from the owner" into the Standing rules in
     [README.md](README.md), or into a root `CLAUDE.md` that points there;
   - move anything in "Open threads" that isn't already written down into
     the doc it belongs to. Google Play's status lives in
     [play-store-plan.md](play-store-plan.md).
3. Delete this file:
   `git rm docs/HANDOVER-TO-LOCAL.md`. Commit with
   `Docs: the cloud session's handover, read and moved into the docs`, then
   push to `main`. Git history keeps the note, so make no other copy.
