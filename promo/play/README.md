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

Each language folder holds the same seven files. The screenshots are the real app, built and served, on a phone's screen (432 × 768 CSS pixels at 2.5 device pixels to the pixel), in that language: every word in them is the app's own. Play forbids price, ranking and "download now" words on its pictures, so none are added.

| File | Size | What it shows |
|---|---|---|
| `phone-1-hint.png` | 1080 × 1920, about 250 KB | **The core.** An Unfair puzzle (rated 1748, the chain scene of the app's own demo) played to the move where an X-Chain is next; the hint draws the chain on the 7s, link by link, with its explanation under it: one end must be 7, so 7 goes from r6c9. As a player past their first eight hints sees it, without the line that explains r2c3. Dark theme |
| `phone-2-walk.png` | 1080 × 1920, about 215 KB | **A hint walked through.** The Hard daily of 11 October 2026 (622) at its Skyscraper on the 6s, step 3 of 4 of "Walk through it": the numbered links drawn so far and the step's sentence. Daylight theme |
| `phone-3-practice.png` | 1080 × 1920, about 225 KB | **Practice.** Learn as its button opens it: the Practice tab, the sentence that says what it does (pick a technique, get a puzzle that needs it, taken to the move), and the first techniques with how often puzzles need them. Dark theme |
| `phone-4-marks.png` | 1080 × 1920, about 175 KB | **A game under way.** The Hard daily of 17 October 2026 (730) with 44 of 81 digits placed, the pairs written in the middle of their cells, a digit with two places left in its box in the corners, and a naked pair (4 and 6) coloured blue; the keys 8 and 9 wear the dot that says all nine are placed. The timer at 9:41. Daylight theme |
| `phone-5-daily.png` | 1080 × 1920, about 230 KB | **The daily.** The daily of 15 October 2026 (Hard, 602) solved without help in 11:23: the win screen with the moves made, "Send my time and compare" and "Challenge a friend", before any time is sent. Dark theme |
| `phone-6-learn.png` | 1080 × 1920, about 290 KB | **Learn.** The guide at the X-Wing: what it is, why it works, how to spot it, and the start of its worked example. Daylight theme |
| `feature-graphic.png` | 1024 × 500, about 215 KB | The app's mark and name, the sentence a player would repeat, shortened ("When you're stuck, sudokUI draws the technique on your own grid. And teaches you to spot it next time."; in Norwegian and Spanish the same), `sudokui.app`, and the board of the English `phone-1-hint.png` as the app drew it |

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
