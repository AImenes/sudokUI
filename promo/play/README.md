# sudokUI on Google Play: the listing's pictures and words

Everything to upload and paste for sudokUI's store listing on Google Play (package `app.sudokui`, developer name Gnist Tools), in English, Norwegian and Spanish. The plan behind it is [docs/play-store-plan.md](../../docs/play-store-plan.md); the Android app itself is in [android/](../../android/).

| File | What it is |
|---|---|
| [listing.md](listing.md) | The app name, short description and full description in each language, with their character counts, and the release notes for the first test release |
| [console-answers.md](console-answers.md) | What to answer in Play Console: store settings, privacy policy, app access, ads, content rating, target audience, Data safety and the other declarations |
| [testers.md](testers.md) | The message asking friends to be testers, in Norwegian and English: they join the testers' group on Google Groups, and the opt-in link follows there once the first build has passed review |
| `en/`, `nb/`, `es/` | The screenshots and the feature graphic, one folder per language (below) |
| `icon-512.png` | The listing's icon: 512 × 512, a full square with nothing see-through, as Play asks. Drawn by `scripts/make-icons.mjs` (`node scripts/make-icons.mjs`), not by the script below, which only says whether it is here |

## The pictures

Each language folder holds the same seven files. The app runs in a phone viewport of 432 × 768 CSS pixels. Practice uses 477 × 848 so the tabs and eight complete rows fit. Each capture is 1080 × 1920 pixels in its original language. Play forbids price, ranking and "download now" words on its pictures, so none are added.

| File | Size | What it shows |
|---|---|---|
| `phone-1-hint.png` | 1080 × 1920 | **The core.** An X-Chain on the 7s in an Unfair puzzle rated 1728. The explanation shows why 7 can be removed from r6c9. Charcoal preset |
| `phone-2-walk.png` | 1080 × 1920 | **Walkthrough.** The third of four steps explaining a Skyscraper on the 6s in the daily for 11 October 2026. Paper preset |
| `phone-3-practice.png` | 1080 × 1920 | **Practice.** The Learn heading, Practice and Theory tabs, technique search and the first eight entries with their frequencies. Charcoal preset |
| `phone-4-marks.png` | 1080 × 1920 | **A game under way.** The daily for 17 October 2026 with 44 digits placed, both kinds of marks and a naked pair highlighted. Paper preset |
| `phone-5-daily.png` | 1080 × 1920 | **Daily result for internal review.** The script solves the 15 October 2026 puzzle with a simulated time of 11:23. No time is submitted. The result offers an optional daily comparison and shows no estimated percentile. |
| `phone-6-learn.png` | 1080 × 1920 | **Learn.** The X-Wing guide explains why the technique works and how to spot it in a worked example. Paper preset |
| `feature-graphic.png` | 1024 × 500 | The Charcoal wordmark, a local explanation of hints, the site address and the board from the English X-Chain screenshot. |

All are PNG with no transparency (24-bit RGB), checked as they are written. Play's rules for these, as the plan read them: phone screenshots 2 to 8, PNG or JPEG, each side 320 to 3,840 pixels, 16:9 or 9:16; the feature graphic exactly 1024 × 500, JPEG or 24-bit PNG.

**Upload** in Play Console, Grow users > Store presence > Main store listing > Graphics, for each language: the feature graphic, then the phone screenshots **1, 2, 3, 4 and 6** in that order, which is the order Play shows them in. Leave `phone-5-daily.png` out (below). The icon once, for all languages. Tablet screenshots and a video are optional; the plan skips them at first.

**Why `phone-5-daily.png` is not uploaded** (it is still made, to use if you choose):

- Its win screen shows the app's own "HoDoKu rating" line, the credit the app gives the rating's source, and the plan's rule is that the listing names no other app, HoDoKu included.
- It says nobody has sent in a time for that daily yet, because the local server the pictures are taken from keeps no times; on the one picture meant to sell the daily, that makes the app look unused. On sudokui.app the same line gives the day's count and median. No times were made up to fill it.

Five screenshots are plenty (Play takes 2 to 8).

## Making them again

```sh
npx vite-node scripts/play-store-shots.ts             # builds first
npx vite-node scripts/play-store-shots.ts --no-build  # uses the dist/ there is
```

It needs Playwright's Chromium, the one the browser tests use (`PW_CHROMIUM=/path/to/chromium` points at your own). It builds the app, serves `dist/` with `vite preview --bypass-lock` on the first free port from 5880 (`SHOT_PORT` to change it), stops that server when done, and writes every file above but the icon. `LANGS=en` or `SCENES=1-hint,5-daily` shoot only some of them (the feature graphic needs `1-hint`).

No picture's edge cuts a word: before each picture the script checks every line of text in view, scrolls the page or the dialog down a few pixels where one would be cut (and in a dialog keeps the last line clear of its rounded edge), and stops with the words it would cut if no such place is near. A button's outline may run off the bottom of the screen, its label never.

The pictures come out the same on every run: the device's date is pinned to 15 October 2026, outside the Christmas season, so the app shows its everyday look; the boards are fixed puzzles, not a random practice draw; and each screen chooses its theme in Settings, as a player would. The script also fetches `/privacy/`, `/nb/privacy/` and `/es/privacy/` from the built site and stops if one does not answer, since Play Console is given that address.

Make them again when the screens they show change: the hint panel, Learn, the win screen, the keys or a theme. Upload the new ones in Play Console; nothing on Play changes by itself.
