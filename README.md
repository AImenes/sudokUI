<p align="center">
  <a href="https://www.youtube.com/watch?v=qcFPhwcDyj0">
    <img src="promo/brand/art/profile.png" width="100%" alt="sudokUI · Sudoku at your pace. Watch the full video on YouTube.">
  </a>
</p>

<p align="center">
  <strong><a href="https://www.youtube.com/watch?v=qcFPhwcDyj0">▶&nbsp;Watch on YouTube</a></strong> &nbsp; · &nbsp;
  <a href="https://sudokui.app/p/..9347.1..24......57........4627......75.46......6914........75......89..9.1254..">Play the S puzzle</a>
</p>

<p align="center">
  <strong><a href="https://sudokui.app/">Play sudokUI</a></strong> &nbsp; · &nbsp;
  <a href="https://sudokui.app/#daily">Today’s puzzle</a> &nbsp; · &nbsp;
  <a href="https://sudokui.app/sudoku-difficulty-rating/">Check difficulty</a> &nbsp; · &nbsp;
  <a href="https://sudokui.app/learn/">Learn a technique</a>
</p>

**sudokUI** is a free, open-source Sudoku app for people who like to work things out.
Play with your own pencil marks. When you get stuck, ask for the name of a technique,
see it drawn on your board, or follow the reasoning one step at a time.

No ads. No account. Works offline after the first load.

## Put it on your home screen

| Device | How to install |
| :--- | :--- |
| **iPhone or iPad** | Open [sudokui.app](https://sudokui.app/) in **Safari**. Tap **Share** (under **…** on some layouts) → **Add to Home Screen**. If **Open as Web App** appears, switch it on. Tap **Add**. |
| **Android** | Open [sudokui.app](https://sudokui.app/) in **Chrome**. Tap **⋮** → **Add to Home screen** → **Install**. **Google Play is coming soon.** |
| **Computer** | Open [sudokui.app](https://sudokui.app/) in Chrome or Edge. Choose the install icon in the address bar when available. |

On iPhone and iPad, the Home Screen icon opens the web app directly.
For both mobile guides, open **Settings → Install app** in your browser.

[English](https://sudokui.app/) · [Norsk](https://sudokui.app/nb/) · [Español](https://sudokui.app/es/) · [Deutsch](https://sudokui.app/de/) · [Français](https://sudokui.app/fr/)

## One puzzle, as much help as you want

<p align="center">
  <a href="https://sudokui.app/"><img width="31%" src="promo/play/en/phone-4-marks.png" alt="Corner marks, centre marks and colours on a puzzle in progress"></a>
  &nbsp;
  <a href="https://sudokui.app/learn/x-chain/"><img width="31%" src="promo/play/en/phone-1-hint.png" alt="An X-Chain drawn through the candidates on the board"></a>
  &nbsp;
  <a href="https://sudokui.app/learn/skyscraper/"><img width="31%" src="promo/play/en/phone-2-walk.png" alt="A Skyscraper explained one link at a time"></a>
</p>

**Try the board in the banner.** The 30 clues spell an S. It’s a regular Sudoku.
[Play Easy 234](https://sudokui.app/p/..9347.1..24......57........4627......75.46......6914........75......89..9.1254..)
or open **New → sudokUI puzzles** for 250 different boards, 50 per level from
Easy to Extreme. Pick a number, continue with **Next unsolved** or draw one at
random. Your progress and best unaided time for each board stay in this browser.
You can save a copy as a file and bring it in on another device.

**Learn to see an X-Wing.** [Try the worked example](https://sudokui.app/learn/x-wing/#try-it),
then [practise on a fresh board](https://sudokui.app/#practice=X_WING). Look for the
pattern yourself or tap **Show me**. The guide covers **82 techniques** and
**62** have dedicated practice puzzles. Your record of unaided and hinted moves
stays on your device, and in the copy you save.

**Bring a puzzle.** Paste an 81-character grid, a supported puzzle link or a
position with pencil marks. You can also photograph a printed puzzle and check
the digits before you start. [See the supported formats](docs/techniques-and-formats.md#text-formats).

**Make the board yours.** Choose the palette, controls, typefaces and highlights
independently. Hide the timer or the difficulty. On a keyboard, hold <kbd>Shift</kbd>
for corner marks, <kbd>Ctrl</kbd> for centre marks, or use <kbd>Shift</kbd> with the
arrow keys to extend a selection. [More controls](docs/help.md)

## What makes a puzzle hard?

The [difficulty checker](https://sudokui.app/sudoku-difficulty-rating/) runs in your
browser. It gives three ratings of one puzzle: sudokUI's own, SE, and HoDoKu's with
its level. Save each as a transparent picture for a video, or reveal the **crux**,
the step worth the most points in HoDoKu's rating. You decide when to see it.

**How much work will it take?** [Try the interactive example](https://sudokui.app/sudoku-difficulty-rating/#sudokui).
Add one given and the harder steps are no longer needed. To try this on
your own puzzles, choose **Settings → Ratings → Puzzle rating → sudokUI (preview)**.
Open **Import**, paste your grid and choose **Reveal rating**. Choose
**Load puzzle**, then tap the number above the board to see the work behind it.
HoDoKu still sets the level.

[Why the sudokUI rating?](https://sudokui.app/sudokui-rating/) explains the idea, the
tests and the weak spots. The [open rating model](docs/sudokui-rating-definition.md) was tuned on solving
times from two sites. It still needs [testing with new players](docs/sudokui-rating-next.md).
A high score reflects estimated effort. Your speed and use of hints do not
affect it.

sudokUI has [two solving engines](docs/engines.md). One reproduces the HoDoKu rating.
The other draws hints, teaches techniques and can find a different route through the
same puzzle. That route can have a different crux.

In a [compatibility check](docs/hodoku-rater.md), the rater matched the archived
HoDoKu **level, score and step sequence on all 12,472 puzzles**. sudokUI generated
both batches. The team also checked the larger batch throughout development.
The result describes those puzzles and measures agreement with HoDoKu.

## Run it locally

Use Node.js 22.13+ and npm. Start in a checkout of this repository.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To try it on a phone on the same network,
run `npm run dev -- --host` and open the Network address it prints.

For the production build, offline cache and browser tests, run the following
in the same checkout.

```sh
npm test
npm run build
npm run preview
```

In a second terminal, run `npx playwright install chromium` once, then `npm run test:e2e`.
When changing a published page, run `npm run lastmod` and include the updated
[page dates](src/content/lastmod.json) in the change.

| Explore the project | Start here |
| :--- | :--- |
| Playing and learning | [App guide](docs/help.md) · [Settings](docs/settings.md) · [Chain trainer](docs/chain-trainer.md) |
| Solver and generator | [Technique families](docs/techniques-and-formats.md) · [Puzzle generation](docs/generator.md) · [Soundness tests](tests/soundness.test.ts) |
| Development | [Architecture](docs/architecture.md) · [Android build](android/README.md) · [Translations](docs/translations.md) · [Deployment](docs/deployment.md) |
| Publishing | [Logos, icons and posters](promo/brand/README.md) · [Screenshots](promo/play/en) · [Search and the sitemap](docs/search.md) |

## Help improve sudokUI

[Report a bug or suggest a change](https://github.com/AImenes/sudokUI/issues).
For a solving issue, include the puzzle, the marks and the move you expected.
For a layout issue, a screenshot, language, browser and screen size help us reproduce it.
You can also use **Settings → Send feedback** in the app.

Want to [add a technique](docs/techniques-and-formats.md#adding-a-technique)?
A small test position and a clear explanation of why the move works are a good
place to start. If sudokUI has earned a spot on your home screen, a **star** on
GitHub helps other solvers find it.

## Credits and licence

Thank you to **Bernhard Hobiger** for [HoDoKu](https://hodoku.sourceforge.net/),
its techniques and its scoring system. [yoki123/hodoku](https://github.com/yoki123/hodoku)
brought the source to GitHub and [PseudoFish/Hodoku](https://github.com/PseudoFish/Hodoku)
continued that work.

Thank you to **Nicolas Juillerat** for Sudoku Explainer and its difficulty rating,
to gsf for `serate`, which prints that rating, and to the contributors of
[SukakuExplainer](https://github.com/SudokuMonster/SukakuExplainer), who carried
both on, among them dobrichev, 1to9only, SudokuMonster, sudokuwiki and lkSudoku. Our
[port of the rating](docs/se-rating.md) is made from their source, LGPL 2.1, and is
under GPL-3.0 here, as the LGPL allows.

Some techniques follow definitions documented by
[SudokuWiki](https://www.sudokuwiki.org/). The link importer uses a
[port of lz-string](src/content/lzString.ts) by pieroxy, © 2013, MIT licence.

sudokUI is an independent project licensed under [GPL-3.0](LICENSE).
[Privacy](https://sudokui.app/privacy/) · [Security](SECURITY.md) · [Documentation](docs/README.md)
