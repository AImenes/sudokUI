# Search: the static pages

The app itself is a single page that renders in the browser, which search
engines handle poorly. Everything sudokUI wants to be found for is therefore
also published as plain HTML, generated at build time from the same content
the app shows.

## What is generated

`npm run build` runs `scripts/build-learn.ts` after the Vite build. It writes
into `dist/`:

| Address | What it is |
| --- | --- |
| `/learn/` | every technique, grouped by family |
| `/learn/<technique>/` | one page per technique (80) |
| `/learn/img/<technique>.svg` | the board diagram of its worked example |
| `/learn/img/<technique>-position.svg` | the board before revealing an X-Wing, XY-Wing or Skyscraper |
| `/learn/intuition/` | how the techniques fit together: the ideas behind the families, each also explained "like I'm 12", and where the names came from |
| `/learn/img/intuition-<diagram>.svg` | the Intuition guide's schematic diagrams |
| `/learn/glossary/` | the glossary |
| `/sudoku-difficulty-rating/` | the difficulty checker: paste any puzzle and it is rated on the page three ways, sudokUI's own rating (a preview), the SE rating and HoDoKu's with its level and gauge, each with a picture to save, and all three as text; then how the rating works, with a fixed example of sudokUI's own rating (`#sudokui`, the address the app's card links to, so it must not be renamed), the bands and every score |
| `/sudoku-solver/`, `/daily-sudoku/`, `/hodoku/`, `/how-the-best-solve/` | landing pages |
| `/sudokui-rating/` | the article "Why the sudokUI rating?": how our own rating works, how it did in the tests, where it goes wrong, the personal rating, and where the code is. A landing page too, with points and one table more than the others (`src/content/landing.ts`). Its figures are those of [sudokui-rating-evidence.md](sudokui-rating-evidence.md), section 2: change them together |
| `/why/`, `/why/youtubers/` | Why sudokUI? (`src/content/why.ts`) and its second tab, the YouTubers who make videos with sudokUI (`src/content/youtubers.ts`): two pages under one row of tabs, linked from the footers through `/why/` ([online-goals.md](online-goals.md), "YouTubers") |
| `/nb/…`, `/es/…`, `/de/…`, `/fr/…` | every page above (techniques, Intuition, glossary, rating, landing pages) in Norwegian, Spanish, German and French, at the English address under the language's prefix (`/nb/daily-sudoku/`, `/es/learn/x-wing/`) |
| `/learn/img/intuition-<diagram>.<lang>.svg` | the Intuition diagrams with Norwegian, Spanish, German and French labels |
| `/sitemap.xml` | the home pages `/`, `/nb/`, `/es/`, `/de/` and `/fr/` plus all of the above, each with the day its content last changed and its language versions (below, "The sitemap's dates") |
| `/llms.txt` | not generated: `public/llms.txt`, copied as it is. What sudokUI is and does, for AI assistants, in the format llmstxt.org describes, with links to the home pages, Why, the Learn pages and the privacy page (`tests/llms.test.ts`; [reach-plan-2026-11.md](reach-plan-2026-11.md), "AI assistants") |

Every page names its five language versions with `hreflang` links
(English is `x-default`) and has a language line in its footer; see
`docs/translations.md`. The home pages `/`, `/nb/` and `/es/` are the app
itself in each language (`index.html`, filled in by `src/content/home.ts`),
and alternates of each other in the same way. Each carries schema.org JSON-LD
(`structuredData`): the site, and the app as a WebApplication with its
description, address, category, operating system, a price of 0 and its
language; the browser test reads it back from the build.

The pages are self-contained HTML with one inline stylesheet: no React, no
service worker, and script only on the paste-a-puzzle boxes. The rating
page's box fetches the engine only when Rate is first pressed
(`src/ratePage/ratePage.ts`, a Vite entry of its own), so the page loads as
light as the others and nothing of the engine weighs on its first paint.

## The difficulty checker in search

`/sudoku-difficulty-rating/` (and `/nb/`, `/es/`) is written to be found as
what it is: a free checker for any puzzle, then the explanation.

- Its title, description and heading say so in each language's own words
  ("Sudoku difficulty rating checker: how hard is your puzzle?";
  "Vanskelighetsgrad i sudoku: sjekk hvor vanskelig din er"; "Dificultad
  del sudoku: comprueba qué nivel tiene el tuyo"), and every promise in
  them is true of the page: any puzzle Import takes, its three ratings and
  its level, each rating saved as a picture, rated on the visitor's device.
- The box, its label and the paragraph on what is sent are in the HTML
  itself, right under the heading, so a crawler that runs no script reads
  them; the explanation follows under "How the HoDoKu rating works".
- Structured data: the Article and the breadcrumb as on every page, and
  the checker as a `WebApplication` (its heading as its name, the page's
  address and language, free, any operating system, needing JavaScript).
  No stars, reviews or user counts: the page shows none, and Google's
  rules forbid markup for what a reader cannot see. Without a rating
  Google shows no software rich result; the markup still says what the
  page is.
- Every page's navigation ("Difficulty rating") and footer ("Sudoku
  difficulty checker") and the home pages' list ("Sudoku difficulty
  checker: rate any puzzle") link to it in words that say what it is, in
  each language. The links that point to the explanation itself keep
  saying "How the HoDoKu rating works". The app's own footer keeps "HoDoKu
  rating": a click there opens the in-app guide's rating tab, not the
  checker.
- `tests/ratePage.test.ts` ("the page in a search result") holds the
  title, description, heading, Open Graph tags, structured data, reading
  order and the links; `tests/e2e/ratePage.spec.ts` that nothing of the
  engine is fetched before the first press.

## The sitemap's dates

Each address in the sitemap carries a `<lastmod>`: the day its content
last changed. Google uses lastmod only while it proves accurate, and a date
that moves on every deploy, as the build's own date would, teaches it to
ignore the field on every page. So the day is never the build's.

- `src/content/lastmod.json` keeps, for every address, a hash of the page's
  content and the day that content was first committed. The build
  (`scripts/build-learn.ts`) hashes each page it writes, looks the hash up
  and writes that day. Two builds of the same content write the same
  sitemap, on any day and from any clone, shallow ones included (CI and
  Cloudflare clone one commit deep, so git history cannot be the source).
- What counts as content (`src/content/lastmod.ts`): the page's HTML less
  its style elements and less the fingerprints Vite puts in the names
  under `/assets/` (as IndexNow's hash). The words, the links, the title,
  the description and the structured data count, as Google counts them; a
  new colour or margin, or a rebuilt script, does not. The home pages are
  the app itself: their content is `index.html` filled in for the language
  (`src/content/home.ts`), not the app's script, which changes on most
  deploys.
- **After changing a page:** `npm run lastmod` gives every address whose
  content is new or changed today's day (UTC), keeps the others' days and
  drops addresses no longer built; commit `lastmod.json` with the change.
  `tests/lastmod.test.ts` fails until it is run. A build whose table is
  behind still succeeds, but writes no lastmod for the pages that changed
  (rather than a wrong one) and says which.
- The days first written into the table, on 9 December 2026, were
  measured, not chosen: every page was rebuilt at each of the 105 commits
  on main's first-parent line back to 2 October 2026 (the history the
  clone had), and each page got the day of the commit from which its
  content has stayed the same. Every page had changed within that history,
  so no day was guessed. The same day's work then changed every page's
  navigation and footer (the link to the difficulty checker, in words
  that say what it is), so from that commit on every page is dated 9
  December 2026, truly, and the days part again as pages change.
- `tests/lastmod.test.ts` also holds the sitemap's shape: a lastmod for
  every address, between the address and its language versions as the
  schema orders them; the same sitemap from two builds of the same content
  on different days (the build step itself, run twice); every language
  version named back by the others, English the x-default; every address
  the page's own canonical address, with the same versions in its head and
  no noindex; well-formed XML in its two namespaces, within the protocol's
  50,000 addresses and 50 MB; and `robots.txt` pointing to it.
  `tests/e2e/sitemap.spec.ts` reads the built sitemap back from the
  server, page by page: each address answers 200 with no redirect, is
  canonical and indexable, and carries the table's day.

## Where the content lives

All of it is in `src/content/`, and the app reads the same modules:

- `techniqueDocs.ts`: what / why / how to spot, per technique
- `glossary.ts`: the terms; `glossaryLinks.ts` links them inside running text
- `intuition.ts`: the Intuition guide, built from the research brief in
  `docs/concepts_description.md`; `intuitionDiagrams.ts` draws its diagrams
- `kin.ts`: the line under each technique's name: another name, or the same
  logic in another family (a Hidden Single is a 1-fish), only where it holds
  every time
- `rating.ts`, `categories.ts`, `landing.ts`: supporting copy; `categories.ts`
  also fixes the order families are listed in, `landing.ts` the landing
  pages' addresses and links
- `examples.json`: one real position per technique (see below)
- `learnLocale.ts` gathers all of it in one language; `locales/nb.ts` and
  `locales/es.ts` are the Norwegian and Spanish versions, landing pages
  included (`docs/translations.md`)
- `learnPages.ts`: turns the above into pages; `boardSvg.ts` draws the boards

`tests/content.test.ts` holds the content to its rules: a documented entry
for every technique, hard word limits, house style (British spelling, no
dashes as punctuation), no dangling glossary references, and pages that are
well-formed, self-canonical and fully linked, each with a title of 60
characters or fewer and a description of 160 or fewer (the landing, privacy
and Why pages included, not only the technique pages that `fitDescription`
fits), and that claim practice only for the techniques the app can practise.
`tests/e2e/pages.spec.ts` opens every address in the sitemap on a phone at
320, 360 and 390 px and fails if any page is wider than the screen: a
worked example's legend wraps in its column, and the rating page's tables
scroll in boxes of their own, never the page. `tests/intuition.test.ts` does
the same for the Intuition guide and the kin lines, and checks that no
"like I'm 12" text uses notation: no cell names, no letters standing for
digits.

## Worked examples

`examples.json` is produced by a hunt, not written by hand:

```bash
npx vite-node scripts/hunt-examples.ts        # hunt for 15 minutes
npx vite-node scripts/hunt-examples.ts 40     # or longer, for the rare ones
npx vite-node scripts/hunt-examples.ts refresh
```

The hunt generates puzzles, and for every technique that a puzzle reaches
with nothing harder before it, keeps the clearest position found so far (a
small pattern on a well-filled board). It only ever improves on what is
stored.

An example is a position in the middle of a solve path, so earlier steps
have already removed some candidates its digits allow; from the digits
alone a reader expects them there (the XY-Wing's pivot r7c7 allows 7/8/9;
a W-Wing removed the 8 one step before). Each example stores
those steps as `earlier`: the step's index in the path, its technique and
the candidates it removed that the position lacks. The hunt and `refresh`
find them by replaying the path, and `tests/examples.test.ts` replays it
again: every candidate the digits allow that the position lacks must be
named with the step that removed it, and nothing else. The Learn pages say
so above the explanation ("Earlier steps already removed 8 from r7c7
(W-Wing)."), grouped by technique, the rest folded away when there are
more than three, and draw those candidates faintly struck through
(`src/content/earlier.ts`, `boardSvg.ts`).

The X-Wing, XY-Wing and Skyscraper articles in all five languages have a
`#try-it` link target. The reader can inspect the exact position before
revealing the answer. The first board and its accessible table use the
saved candidate masks. Earlier eliminations stay removed. Their crossed-out
digits and the explanation appear only with the answer, since the missing
8 would otherwise give away the pivot. A native `details` element switches
between the two views in place, even with scripts off.

The separate `#p=` link opens the original givens. The `#practice=` link
starts a fresh practice puzzle. Trying the step on the page leaves the app,
its timing and its saved game untouched. See `tests/e2e/tryExample.spec.ts`
and `tests/examples.test.ts`.

Random generation almost never produces the rarest patterns, so the hunt
starts from a list of published puzzles known to need them (`SEEDS` in the
script). A seed is only a candidate: the example is still what the sudokUI
engine does with that puzzle, and it carries a credit line. A seed from
sudokuwiki.org is credited as "a published example", without the site's
name: the pages name no other puzzle site (`PUBLISHED_CREDIT`,
src/content/learnLocale.ts).

The same run counts how often each technique is needed and writes
`frequency.json`: the share of generated puzzles whose solve path uses the
technique at least once. The guide and the pages show it as "1 in 19
puzzles". For the big numbers there is a parallel counter that uses every
core and adds to what is stored (it never resets the count):

```bash
npx vite-node scripts/measure-frequency.ts 120     # 120 minutes on all cores
npx vite-node scripts/measure-frequency.ts 120 8   # eight workers
```

Adding is right only while the solve order and the prices stay the same.
After a change to them (the AIC filed with the Nice Loops, 26 November
2026), the stored counts describe a filing that is gone, and
`scripts/refresh-frequency.ts` measures afresh on every core and replaces
them, printing the old and new figures, a 95% interval for each, and the
techniques that crossed the practice list's 1-in-100 line. What is
counted, how precise a sample is, and the run of 1 December 2026:
[frequency.md](frequency.md).

It also prints puzzles that need a still-unexampled technique, ready to
paste into the hunt's seed list, and saves practice puzzles for the rarest
techniques to `practicePuzzles.json`: puzzles that need the technique with
nothing harder before it, exactly as the browser pools them, for the
techniques its generator would take minutes to find. Practice mode serves
these before asking the generator; `tests/practicePuzzles.test.ts` holds them to
the engine like the worked examples. The hunt also takes every saved
practice puzzle as a seed, so a rare technique that the measurement run
found cleanly gets its worked example on the next `hunt-examples.ts 0`.

`tests/examples.test.ts` re-derives every stored example from its puzzle. It
fails when a finder, or the wording of its description, has changed since
the examples were stored. Run `refresh` to bring them back in line: it keeps
the puzzles and re-computes the steps.

The stored step is English. The Norwegian and Spanish pages, and the in-app
guide in those languages, explain an example in their own language: the
engine, writing in that language, finds the step again at the stored
position (`exampleStep` in `src/content/learnLocale.ts`). The same test
holds that this gives the stored step in English, and in every language the
same step, only in other words.

## Addresses are permanent

A technique's address is derived from its name (`src/content/slugs.ts`).
Renaming a technique would silently move its page and break every link and
search result pointing at it, so the full map of addresses is frozen by a
snapshot in `tests/content.test.ts`, and so are the addresses of the other
pages, in every language.

- Adding a technique or a page: run the tests, add the new line the snapshot
  asks for, and run `npm run lastmod` to date it in the sitemap.
- Renaming a technique: keep the old address with an entry in
  `SLUG_OVERRIDES`, or add a redirect line to `public/_redirects`
  (`/learn/old/ /learn/new/ 301`).

## Deep links into the app

These are a public interface (the pages use them, and the future iOS app
must accept them too):

| Link | Does |
| --- | --- |
| `/#p=<81 characters>` | opens and rates that puzzle |
| `/#s=<position>` | opens a shared position |
| `/#practice=<TECHNIQUE>` | starts a practice puzzle for the technique |
| `/#learn=<TECHNIQUE>` | opens the guide at the technique |
| `/#learn=glossary`, `/#learn=rating` | opens the guide at that tab |
| `/#daily` | starts today's daily puzzle (the published one for the local date) |
| `/p/<81 characters>` | the share address: opens and rates that puzzle, and previews it when pasted into a chat; `?b=`, `?s=`, `?t=` and `?vs=` carry the band, the score, up to three techniques and a challenger's time in seconds (`src/content/share.ts`) |
| `/daily/<YYYY-MM-DD>` | opens that day's published daily (src/content/dailies.ts) and previews it when pasted into a chat; `?vs=` carries a challenger's time; a win there can be sent in for the day's global times |

`<TECHNIQUE>` is a catalogue key (`X_WING`) or a page address (`x-wing`).
Each also works on `/nb/` and `/es/` (`/nb/#practice=X_WING`, `/nb/p/<81 characters>`), opening the
app in that language; the Norwegian and Spanish pages link that way, so a
reader stays in their language.

## The service worker and unknown addresses

Two settings keep the pages reachable:

- `vite.config.ts` tells the service worker to answer only the home pages
  (`/`, `/nb/`, `/es/`, `APP_NAVIGATION` in `src/content/home.ts`) with the
  app, and never the static pages (`STATIC_ROUTES` in
  `src/content/staticRoutes.ts`, in every language). Without that, a visitor
  who already has the app installed would get the game instead of the
  article.
- The build emits `nb/index.html` and `es/index.html` beside `index.html`
  (a plugin in `vite.config.ts`), so the service worker precaches all three
  home pages and `/nb/` and `/es/` open offline too.
- Of the static pages, only the privacy page is precached, in all three
  languages (`OFFLINE_PAGES` in `src/content/staticRoutes.ts`): the app's
  footer opens it in place, and offline that must not land on the
  browser's error page. It is written after the service worker, so
  `vite.config.ts` names it with the commit as its revision; a page
  missing from the build would stop the service worker installing, which
  `tests/resilience.test.ts` guards.
- `wrangler.jsonc` answers unknown addresses with a real 404 instead of the
  app. Cloudflare serves the nearest `404.html` up the path, so
  `public/nb/404.html` and `public/es/404.html` answer under `/nb/` and
  `/es/` in their language; none of the three is precached.

## Things only the site owner can do

None of these can be done from the repository:

1. **Google Search Console**: verify `sudokui.app` as a Domain property (a
   DNS record in Cloudflare), then submit `https://sudokui.app/sitemap.xml`
   and request indexing for `/learn/` and `/sudoku-difficulty-rating/`.
2. **Bing Webmaster Tools**: verify (it can import from Search Console) and
   submit the same sitemap. Bing's index also feeds DuckDuckGo, Yahoo and
   several AI search tools.
3. **Cloudflare**: enable Crawler Hints (Caching, Configuration). It tells
   search engines when pages change.
4. **GitHub**: set the repository's Website field to `https://sudokui.app`.
5. **Links**: a new site ranks on the links it earns. The rating page and the
   technique guide are the parts worth showing to the sudoku community
   (r/sudoku, the Sudoku Players' Forum), where they answer a real question.

## For the iOS app, later

- The deep links above are what the app should accept.
- The Smart App Banner, App Store markup and store badge all need the App
  Store ID and must wait for it.
- `/.well-known/apple-app-site-association` needs the Team ID and bundle ID.
  Exclude the static pages there (`/learn/*`, the landing pages, and their
  `/nb/` and `/es/` versions) so articles keep opening in the browser.
- Inside a Capacitor build, links to `/learn/` must become absolute
  `https://sudokui.app/learn/...` links opened in the system browser.
