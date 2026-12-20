# sudokUI artwork

![Sudoku at your pace. The givens on the board form an S.](art/banner.png)

Charcoal and the ivory Split S are the main identity. The everyday app
uses DM Sans with a warm ivory foreground on charcoal. Reserve the pale
gold for an active digit or a small detail.

| Role | Colour |
| --- | --- |
| Page | `#222422` |
| Grid | `#303330` |
| Logo and text | `#e4e3dc` |
| Secondary text | `#b7bbb3` |
| Candidate highlight | `#f2c776` |

[Control drawings](../../src/ui/icons/) and the [winter landscape](../../src/ui/identity/winter.svg)
are reusable vectors. See [Settings](../../docs/settings.md) for the
preset combinations. The [puzzle in the artwork](../../src/content/firstPuzzle.ts)
is Easy 234, one of the 50 Easy opening boards in the
[sudokUI collection](../../docs/new-game.md#sudokui-puzzles).

## Pick an asset

| Use | File |
| --- | --- |
| On a dark surface | [Ivory signature](svg/horizontal-ivory.svg) · [PNG](png/horizontal-ivory.png) |
| On a light surface | [Charcoal signature](svg/horizontal-charcoal.svg) · [PNG](png/horizontal-charcoal.png) |
| Small spaces | [Ivory S](svg/mark-ivory.svg) · [Charcoal S](svg/mark-charcoal.svg) |
| Square or portrait | [Stacked](svg/stacked-ivory.svg) · [Avatar](png/avatar-charcoal.png) · [Light avatar](png/avatar-ivory.png) |
| Browser and install | [Adaptive tab icon](../../public/icon.svg) · [Maskable](svg/maskable.svg) · [App master](png/app-charcoal.png) |
| Profiles and sharing | [Wide 3∶1](art/profile.png) · [Repository 2∶1](art/repository.png) · [Square](art/square.png) · [Story](art/story.png) |
| Presentation | [16∶9](art/banner.png) |
| Printable A4 | [English](art/poster-a4-en.pdf) · [Norsk](art/poster-a4-nb.pdf) · [Español](art/poster-a4-es.pdf) · [Deutsch](art/poster-a4-de.pdf) · [Français](art/poster-a4-fr.pdf) |

The [vector set](svg) has five single-colour versions of the mark, name, horizontal and stacked signatures. [Transparent PNGs](png) are available in the two core colours. Keep both squares and leave space around the S. Use the supplied lettering so a different app font never changes the name. The core colours are charcoal `#222422` and ivory `#E4E3DC`. Use gold `#F2C776` sparingly.

The 30 clues form the S. Normal Sudoku rules apply. The poster QR opens [that puzzle](https://sudokui.app/p/..9347.1..24......57........4627......75.46......6914........75......89..9.1254../) in the poster's language. Leave the white space around the code intact.

## Home screens and tabs

![Six icon treatments at launcher, desktop and tab sizes](art/icons.png)

| Drawing | Where to use it |
| --- | --- |
| [Charcoal](icons/charcoal) | The installed app and everyday product artwork |
| [Ivory](icons/ivory) | Reversed launcher on dark desktops |
| [Graph](icons/graph) | Pencil and paper work, with a nine by nine grid |
| [Terminal](icons/terminal) | A hand-drawn pixel version for developers |
| [Press](icons/press) | Two offset inks for posters and stickers |
| [Draft](icons/draft) | A technical outline for diagrams and video titles |
| [Winter](icons/winter) | An eight-point paper star for November and December |

Use the square `app` master for platforms that apply their own corner radius. Use `maskable` for circular or adaptive crops. The `small` files simplify the fine details. Each folder includes editable SVGs and PNG exports from 16 to 1024 pixels. These are media assets. The installed app always uses the core Charcoal drawing. The browser tab uses a separate transparent mark that follows the browser's colour scheme.

## Rebuild

From the repository root after `npm ci`, use Playwright's Chromium or set `PW_CHROMIUM` to a local Chromium executable.

```sh
node scripts/make-icons.mjs
node scripts/icon-sheet.mjs
npx vite-node scripts/og-card.ts
npx vite-node scripts/og-share-cards.ts
```

The masters are [mark.svg](../../src/ui/identity/mark.svg) and [name.svg](../../src/ui/identity/name.svg). [DM Sans](../../src/ui/fonts/DM-Sans-OFL.txt) is embedded in the print artwork. The generators check the poster puzzle for uniqueness, rate each share example, and check long labels. The social cards live in `public` for link previews. The kit stays outside the web build.

Review the output before committing. PDFs can differ in metadata between runs. Keep the historic difficulty card URLs available for older links.
