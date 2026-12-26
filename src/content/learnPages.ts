// Builds the static /learn/ pages: one crawlable, shareable HTML page per
// technique, plus an index, the Intuition guide, the glossary, the rating
// explainer and the landing pages. Pure string building (no DOM, no
// filesystem) so it is unit-testable; the build step in
// scripts/build-learn.ts writes the result into dist/.
//
// Every page exists in English, Norwegian and Spanish: /learn/x-wing/,
// /nb/learn/x-wing/, /es/learn/x-wing/, and likewise the hubs and the
// landing pages (/daily-sudoku/, /nb/daily-sudoku/...). Each names the
// other two with hreflang links and a language line, so search engines
// serve the right one and readers can switch. The advent calendar's page
// has a name of its own in each language, /advent/, /nb/julekalender/,
// /es/calendario-de-adviento/ (adventPage.ts; Page.alternates).
//
// The pages carry the same content as the in-app Learn dialog and deep-link
// back into the app, in the page's language (/ in English, /nb/ and /es/):
// /#practice=<KEY> starts a practice puzzle, /nb/#learn=<KEY> opens the
// guide at that technique in Norwegian.
import { TECHS, ALL_TECHS, PRACTICE_TECHS, Tech, Category, pickLevel } from '../engine/ratings';
import { rangeOf, TABLE_ORDER } from './rating';
import type { Lang } from '../state/settings';
import { setEngineText, EngineTable } from '../engine/text';
import { GLOSSARY, GLOSSARY_GROUPS } from './glossary';
import { techStatus, techniquesByFamily } from './categories';
import { describe } from '../engine/hintFrames';
import { techSlug, slugify } from './slugs';
import { linkGlossary, techniqueExclusion } from './glossaryLinks';
import { readerControl, READER_SCRIPT, READER_STYLE } from './readerTheme';
import { RATING_GUIDE, RATING_EXAMPLES } from './ratingGuide';
import { HODOKU_CREDIT, LANDING_PAGES, LandingPage, PAIRS_IN_ORDER, RATING_URL, OUR_RATING_LINKS, OUR_RATING_URL } from './landing';
import { PRIVACY, PRIVACY_URL } from './privacy';
import { WHY, WHY_URL } from './why';
import { YOUTUBERS, YOUTUBERS_URL, CREATORS, DEVELOPER_CHANNEL, CONTACT, creatorLine, mailto, nameParts } from './youtubers';
import { EXAMPLES } from './examples';
import { boardSvg, legendOf, swatchCss, BOARD_SIZE } from './boardSvg';
import { earlierLine } from './earlier';
import type { Piece } from './earlier';
import { byWorth } from './frequency';
import { ogCard, HOME } from './home';
import { INTUITION, INTUITION_URL } from './intuition';
import advent from './advent.json';
import { ADVENT_DOORS, adventPath, calendarYears, doorDay, findDoor, doorDate, doorTarget } from './advent';
import type { AdventDoor } from './advent';
import { ADVENT_PAGE, ADVENT_URLS, ADVENT_LOCALE, DOORS_ID, STATUS_ID, adventCardPath, doorScript, doorWords, fillAdvent } from './adventPage';
import { seasonLine } from './adventLine';
import { intuitionDiagram, intuitionDiagramUrl, DIAGRAM_IDS } from './intuitionDiagrams';
import { learnText, LearnText, LandingText, langPrefix, exampleStep, METHOD_URL, creditLine, exampleSource } from './learnLocale';
import { softHyphens, softHyphensInHtml } from './softHyphens';
import nb from './locales/nb';
import es from './locales/es';
import de from './locales/de';
import fr from './locales/fr';
import engineNb from './locales/engine.nb';
import engineEs from './locales/engine.es';
import engineDe from './locales/engine.de';
import engineFr from './locales/engine.fr';
import uiNb from './locales/ui.nb';
import uiEs from './locales/ui.es';
import uiDe from './locales/ui.de';
import uiFr from './locales/ui.fr';
import * as namesNb from './locales/names.nb';
import * as namesEs from './locales/names.es';
import * as namesDe from './locales/names.de';
import * as namesFr from './locales/names.fr';
import { pageWords } from '../ratePage/words';
import type { PageTables } from '../ratePage/words';
import { english, msg } from './i18n';
import { points } from './points';
import { hodokuPrice } from '../engine/published';

export const SITE = 'https://sudokui.app';

export const LEARN_LANGS: Lang[] = ['en', 'nb', 'es', 'de', 'fr'];
const TEXT: Record<Lang, LearnText> = {
  en: learnText('en'),
  nb: learnText('nb', nb),
  es: learnText('es', es),
  de: learnText('de', de),
  fr: learnText('fr', fr)
};
const LANG_NAME: Record<Lang, string> = { en: 'English', nb: 'Norsk', es: 'Español', de: 'Deutsch', fr: 'Français' };
const OG_LOCALE: Record<Lang, string> = { en: 'en_GB', nb: 'nb_NO', es: 'es_ES', de: 'de_DE', fr: 'fr_FR' };
/** the engine's sentences in each language; English is its templates themselves */
const ENGINE_TEXT: Record<Lang, EngineTable | null> = { en: null, nb: engineNb, es: engineEs, de: engineDe, fr: engineFr };

export interface Page {
  /** file path inside dist/, e.g. learn/x-wing/index.html */
  path: string;
  /** canonical URL path, e.g. /learn/x-wing/ */
  url: string;
  html: string;
  lang: Lang;
  /** the English page's URL: the page exists in every Learn language */
  alternateOf?: string;
  /**
   * the page's URL in each language, for a page whose name is its own in
   * each (the advent calendar's: /advent/, /nb/julekalender/); without it
   * the versions are the English URL under each language's prefix
   */
  alternates?: Record<Lang, string>;
}

/** a page's URL in every Learn language: its own names, or the English URL under each prefix; null for a page in one language */
export function versionsOf(page: { alternateOf?: string; alternates?: Record<Lang, string> }): Record<Lang, string> | null {
  if (page.alternates) return page.alternates;
  const english = page.alternateOf;
  return english ? (Object.fromEntries(LEARN_LANGS.map((l) => [l, at(l, english)])) as Record<Lang, string>) : null;
}

/**
 * Runs `f` with the engine writing in a language, then sets it back to
 * English: a worked example is explained by the engine itself.
 */
function inEngineLanguage<T>(lang: Lang, f: () => T): T {
  setEngineText(lang, ENGINE_TEXT[lang]);
  try {
    return f();
  } finally {
    setEngineText('en', null);
  }
}

/** a file that accompanies the pages, e.g. a technique's board diagram */
export interface Asset {
  path: string;
  content: string;
}

const diagramUrl = (tech: Tech) => `/learn/img/${techSlug(tech)}.svg`;

// These six articles invite the reader to try the worked step first.
// A trial uses the exact saved candidates, including earlier eliminations.
const TRIALS: readonly Tech[] = ['X_WING', 'XY_WING', 'SKYSCRAPER', 'MEDUSA_3D', 'UNIQUENESS_4', 'TURBOT_FISH'];
const trialUrl = (tech: Tech) => `/learn/img/${techSlug(tech)}-position.svg`;

/** what a technique's diagram shows, for its alt text and caption */
const diagramTitle = (tech: Tech, lt: LearnText = TEXT.en) =>
  lt.s('{name} example on a sudoku board', { name: lt.techName(tech) });

/** one board diagram per technique with a worked example; the Intuition diagrams in every language */
export function buildLearnAssets(): Asset[] {
  return [
    ...ALL_TECHS.filter((tech) => EXAMPLES[tech]).map((tech) => ({
      path: diagramUrl(tech).slice(1),
      content: boardSvg(EXAMPLES[tech]!, diagramTitle(tech))
    })),
    ...TRIALS.map((tech) => ({
      path: trialUrl(tech).slice(1),
      // The faint strike-throughs on the annotated board can give away
      // the pivot. Omit those clues without adding any candidates back.
      content: boardSvg({ ...EXAMPLES[tech]!, step: null, earlier: undefined }, diagramTitle(tech))
    })),
    ...LEARN_LANGS.flatMap((lang) =>
      DIAGRAM_IDS.map((id) => ({ path: intuitionDiagramUrl(id, lang).slice(1), content: intuitionDiagram(id, TEXT[lang].s) }))
    )
  ];
}

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** a path in a language: /learn/ in English, /nb/learn/ in Norwegian */
const at = (lang: Lang, path: string) => `${langPrefix(lang)}${path}`;
const glossaryUrl = (lang: Lang) => at(lang, '/learn/glossary/');
/** the app in a language, at a deep link if given: /#daily, /nb/#daily, /es/ (langRoot in i18n.ts) */
const app = (lang: Lang, hash = '') => at(lang, `/${hash}`);

/** running text with its glossary terms linked to their definitions */
const linked = (lt: LearnText, text: string, exclude?: string) =>
  linkGlossary(text, exclude, lt.lang, lt.loc.glossary)
    .map((seg) => (seg.term ? `<a href="${glossaryUrl(lt.lang)}#${seg.term}">${esc(seg.text)}</a>` : esc(seg.text)))
    .join('');

/**
 * Search results cut titles at about 60 characters: the first candidate
 * that fits, with the brand if there is room for it.
 */
const fitTitle = (...titles: string[]) => {
  for (const t of titles) {
    if (`${t} | sudokUI`.length <= 60) return `${t} | sudokUI`;
    if (t.length <= 60) return t;
  }
  return titles[titles.length - 1];
};

/** the first candidate that fits a search result's description line */
const fitDescription = (...candidates: string[]) =>
  candidates.find((c) => c.length <= 160) ?? candidates[candidates.length - 1];

/**
 * Paste a puzzle, land in the app with it loaded and rated, in the page's
 * language (the solver's landing page). The app reads the puzzle from the
 * #p= fragment, so nothing is sent to any server.
 */
const puzzleForm = (lt: LearnText, button: string) => `      <form class="rate" id="rate">
        <label for="puzzle">${esc(lt.s('Paste a puzzle: 81 characters, with 0 or . for empty cells'))}</label>
        <textarea id="puzzle" rows="3" autocomplete="off" spellcheck="false"></textarea>
        <button type="submit" class="cta">${esc(button)}</button>
        <p id="rate-error" role="alert"></p>
${noscript(lt)}
      </form>
      <script>
        document.getElementById('rate').addEventListener('submit', function (e) {
          e.preventDefault();
          var s = document.getElementById('puzzle').value.replace(/[^0-9.]/g, '');
          if (s.length === 81) location.href = '${app(lt.lang, '#p=')}' + s;
          else document.getElementById('rate-error').textContent =
            ${JSON.stringify(lt.s('A puzzle needs exactly 81 cells. This one has {n}.')).replace('{n}', '" + s.length + "')};
        });
      </script>`;

/** without JavaScript, the box points to the app's Import */
const noscript = (lt: LearnText) => `        <noscript><p>${esc(lt.s('This box needs JavaScript. You can also {open} and choose Import.')).replace(
  '{open}',
  `<a href="${app(lt.lang)}">${esc(lt.s('open sudokUI'))}</a>`
)}</p></noscript>`;

/** the app's own words in a language (src/content/locales/ui.<lang>.ts), for what the rating page's script says */
const APP_TABLES: Record<Lang, PageTables | undefined> = {
  en: undefined,
  nb: { ui: uiNb, levels: namesNb.levels, techNames: namesNb.techNames },
  es: { ui: uiEs, levels: namesEs.levels, techNames: namesEs.techNames },
  de: { ui: uiDe, levels: namesDe.levels, techNames: namesDe.techNames },
  fr: { ui: uiFr, levels: namesFr.levels, techNames: namesFr.techNames }
};
/**
 * One of those words, written into the page itself. A language without it
 * stops the build: the page named a setting by an old key for a while, and
 * so said its English name in every language without a word about it.
 */
function appWord(lang: Lang, key: string): string {
  const table = APP_TABLES[lang];
  if (table && !(key in table.ui)) throw new Error(`the app has no "${key}" in ${lang}`);
  return table?.ui[key] ?? english(key);
}

/**
 * A word the rating page's script puts on the screen ("Rating…", and why
 * it could not rate), as the script's string: its long words' soft hyphens
 * (softHyphens.ts) are written as escapes, so on a narrow phone
 * "vanskelighetsgraden" breaks at a syllable, as in the page's own text,
 * while the script itself carries no soft hyphen. Why it could not rate
 * goes into the page's alert line (#rate-error, role="alert"), so a screen
 * reader reads it out too, its soft hyphens with it, as it does the
 * reasons the page's module gives there (ratePage.ts): it is no title,
 * description, aria-label or control's name
 */
const shownWord = (text: string) => JSON.stringify(softHyphens(text)).replace(/\u00AD/g, '\\u00ad');

/** where the rating page's script is served from: the source on the dev server; the build's file once built (scripts/build-learn.ts) */
export const DEV_RATE_SCRIPT = '/src/ratePage/ratePage.ts';

/**
 * The rating page's box (the owner: "when I click rate this puzzle it
 * actually imports it instead of showing the rating"): Rate this puzzle
 * rates it here, on the page (src/ratePage/ratePage.ts), the result under
 * the button, and Play this puzzle in sudokUI opens it in the app. The
 * page loads none of the rating until the first press: its script is
 * imported then, from `script`, and the words it says in the page's
 * language are carried here (src/ratePage/words.ts). "Rating…" shows if
 * the script is slow to come; one that cannot be had says so, and the next
 * press asks for it again by an address of its own (?r=1, ?r=2…): a
 * browser may keep a script that failed to load as failed for as long as
 * the page is open, and refuse the same address again at once without
 * asking the network (Chromium 141 did, as the HTML standard then said),
 * so a visitor who pressed Rate offline could never rate until they
 * reloaded. The script itself is asked for afresh that way, but not the
 * pieces it shares with the app, which it names by their own addresses:
 * where the site answered for the script itself and the load failed all
 * the same, twice, while the device is online, one of those (or the script
 * of a page older than the site's latest build) is what failed, and the
 * page says to reload. A load that failed for want of a connection, even
 * one the device takes for online (a network with no way out), always
 * says to check the connection and try again, which then works; so does
 * the first that failed for a piece, as a later press may well work in a
 * browser that asks for a failed piece again. Without JavaScript, the box
 * points to the app's Import.
 */
const ratingForm = (lt: LearnText, script: string) => {
  const words = pageWords(lt.lang, APP_TABLES[lt.lang]);
  const json = JSON.stringify(words).replace(/</g, '\\u003c');
  return `      <form class="rate" id="rate">
        <details class="rate-formats">
          <summary>${esc(lt.s('Input formats'))}</summary>
          <p>${keepWhole(esc(lt.s("Paste a puzzle: 81 characters (0 or . for empty cells) on one line or nine, a pencil-mark grid, a sudokUI link, or a puzzle's link from the other sites sudokUI can import from")))}</p>
          <p>${withLinks(lt.s('{open} and choose {new} → {type} to enter digits by hand.'), {
            open: `<a href="${app(lt.lang)}">${esc(lt.s('Open sudokUI'))}</a>`,
            new: esc(appWord(lt.lang, 'New')),
            type: esc(appWord(lt.lang, 'Type it in'))
          })}</p>
        </details>
        <label for="puzzle">${esc(lt.s('Paste a puzzle or link'))}</label>
        <textarea id="puzzle" rows="3" autocomplete="off" spellcheck="false"></textarea>
        <button type="submit" class="cta">${esc(lt.s('Rate this puzzle'))}</button>
        <p id="rate-error" role="alert"></p>
${noscript(lt)}
      </form>
      <div id="rate-result" class="rated" hidden></div>
      <p id="rate-said" class="sr-only" aria-live="polite"></p>
      <script type="application/json" id="rate-words">${json}</script>
      <script>
        (function () {
          var form = document.getElementById('rate');
          var error = document.getElementById('rate-error');
          var result = document.getElementById('rate-result');
          var words = JSON.parse(document.getElementById('rate-words').textContent);
          var script = ${JSON.stringify(script)};
          var loading = null;
          // the addresses of the loads of the script that failed: the next
          // asks for it by an address of its own
          var failed = [];
          // the site answered for the script at this address: the browser's
          // own record of the fetch (Resource Timing), its status where it
          // gives one, else its body; none where the connection failed
          var came = function (url) {
            try {
              return performance.getEntriesByName(new URL(url, location.href).href).some(function (t) {
                return t.responseStatus > 0 || t.decodedBodySize > 0;
              });
            } catch (err) {
              return false;
            }
          };
          var load = function () {
            var url = failed.length ? script + '?r=' + failed.length : script;
            return import(url).catch(function (err) {
              loading = null;
              failed.push(url);
              throw err;
            });
          };
          var request = 0;
          var waiting = null;
          document.getElementById('puzzle').addEventListener('input', function () {
            request++;
            clearTimeout(waiting);
            error.textContent = '';
            if (waiting && result.querySelector('.rated-wait')) {
              result.replaceChildren();
              result.hidden = true;
              result.removeAttribute('aria-busy');
            }
          });
          form.addEventListener('submit', function (e) {
            e.preventDefault();
            error.textContent = '';
            var turn = ++request;
            clearTimeout(waiting);
            waiting = setTimeout(function () {
              // said once, however often Rate is pressed
              if (result.querySelector('.rated-wait')) return;
              var wait = document.createElement('p');
              wait.className = 'rated-wait';
              wait.textContent = ${shownWord(appWord(lt.lang, 'Rating…'))};
              wait.setAttribute('role', 'status');
              result.setAttribute('aria-busy', 'true');
              result.replaceChildren(wait);
              result.hidden = false;
            }, 200);
            loading = loading || load();
            loading.then(
              function (m) {
                if (turn !== request) return;
                clearTimeout(waiting);
                waiting = null;
                m.rate(form, words, e.timeStamp);
              },
              function () {
                if (turn !== request) return;
                clearTimeout(waiting);
                waiting = null;
                result.removeAttribute('aria-busy');
                result.replaceChildren();
                result.hidden = true;
                // the loads that failed although the site answered for the
                // script: a piece it shares with the app failed, or the page
                // is older than the site
                error.textContent =
                  failed.filter(came).length > 1 && navigator.onLine !== false
                    ? ${shownWord(appWord(lt.lang, msg('The rating could not be worked out here. Reload the page and try again.')))}
                    : ${shownWord(appWord(lt.lang, 'The rating could not be worked out here. Check your connection and try again.'))};
              }
            );
          });
        })();
      </script>`;
};

/** a hyphenated word in the box's label kept on one line: on a narrow phone "pencil-mark" or "sudokUI-lenke" would break at its hyphen (but for a phone zoomed under 200 px, where it may be wider than the column: RATED_STYLE) */
const keepWhole = (html: string) => html.replace(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu, '<span class="whole">$&</span>');

/** the rating page's own rules: the result under the box, in the page's light and dark */
const EXAMPLE_STYLE = `
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
#sudokui{scroll-margin-top:20px}
.rating-example{margin:24px 0 12px;min-width:0;padding:16px clamp(12px,3vw,24px);border:1px solid var(--line);border-radius:16px;background:var(--soft)}
.rating-example legend{float:left;width:100%;font-weight:700;line-height:1.3;padding:0;margin-bottom:14px;color:var(--text)}
.rating-example legend+*{clear:both}
.rating-example label{display:inline-flex;justify-content:center;align-items:center;vertical-align:middle;border-radius:8px;min-height:44px;width:calc(50% - 4px);color:var(--muted);font-weight:600;cursor:pointer;font-size:15px;text-align:center}
.rating-example input:checked+label{background:var(--panel);color:var(--accent);box-shadow:inset 0 0 0 1px currentColor}
.rating-example input:focus-visible+label{outline:2px solid var(--accent);outline-offset:2px}
#original:checked~div .example-state:last-child,#extra:checked~div .example-state:first-child{display:none}
.example-state{display:grid;grid-template-columns:minmax(0,41%) minmax(0,1fr);align-items:center;gap:12px 6%;margin-top:20px}
.example-state p,.example-state>a{grid-column:1/-1;margin:0;font-size:16px;line-height:1.5}
.example-state>a{justify-self:start;display:flex;align-items:center;min-height:44px;font-weight:600;text-underline-offset:4px}
.example-state>a::after{content:"";height:7px;width:7px;margin-left:10px;border:solid currentColor;border-width:2px 2px 0 0;transform:rotate(45deg)}
.example-grid{display:grid;grid-template:repeat(9,minmax(0,1fr))/repeat(9,minmax(0,1fr));aspect-ratio:1;line-height:1;border:2px solid var(--muted);background:var(--bg);border-radius:6px;overflow:hidden;font:600 clamp(12px,2.7vw,18px)/1 system-ui}
.example-grid span{display:grid;place-items:center;border:solid var(--line);border-width:0 1px 1px 0}
.example-grid span:nth-child(3n){border-right:2px solid var(--muted)}
.example-grid span:nth-child(9n){border-right:none}
.example-grid span:is(:nth-child(n+19):nth-child(-n+27),:nth-child(n+46):nth-child(-n+54)){border-bottom:2px solid var(--muted)}
.example-grid span:nth-child(n+73){border-bottom:none}
.example-grid span:first-child{box-shadow:inset 0 0 0 2px var(--accent);color:var(--accent);background:var(--panel)}
.example-work strong{font-size:clamp(19px,3.6vw,25px);font-variant-numeric:tabular-nums}
.example-work dl{margin:12px 0 0;display:grid;gap:12px;font-size:15px;line-height:1.3}
.example-work dl div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 8px;align-items:center;position:relative;padding-bottom:12px}
.example-work dl .all{padding-bottom:16px;margin-bottom:4px}
.example-work dt{margin:0;font-weight:500}
.example-work dd{font-variant-numeric:tabular-nums;margin:0}
.example-work dl span,.example-work i{display:block;height:6px;border-radius:6px}
.example-work dl span{position:absolute;inset:auto 0 0;background:var(--line);print-color-adjust:exact}
.example-work i{background:var(--accent);print-color-adjust:exact}
.example-work .all :is(span,i){height:10px}
.example-work .all :is(dt,dd){font-weight:600}
main .example-note{color:var(--muted);font-size:15px}
.example-settings{font-weight:600;font-size:16px}
@media(max-width:580px){
 .example-state{grid-template-columns:minmax(0,1fr);margin-top:14px}
 .example-grid{width:min(100%,176px);margin:auto;font-size:13px}
 .example-work dl{gap:10px;font-size:14px}
 .rating-example label{font-size:14px}
}
@media(max-width:239.98px){.example-work dl div{grid-template-columns:minmax(0,1fr)}}
@media(max-width:220px){
 .rating-example{padding-inline:6px}
 .example-grid{font-size:9px}
 .rating-example label{width:100%}
}
@media(forced-colors:active){
 .rating-example input:checked+label{outline:2px solid Highlight}
 .example-work dl span{border:1px solid CanvasText;box-sizing:border-box}
 .example-work i{forced-color-adjust:none;background:CanvasText}
 .example-grid span:first-child{outline:2px solid Highlight;outline-offset:-2px}
}`.trim();
const RATED_STYLE = `${EXAMPLE_STYLE}
main{padding-top:20px}
h1{font-size:clamp(32px,5.5vw,44px)}
#rate textarea:focus{outline:2px solid var(--accent);outline-offset:1px}
#rate .cta:after{content:"";display:inline-block;width:16px;height:9px;border-radius:12px 12px 0 0;border:2px solid currentColor;border-bottom:0;margin-left:12px;background:linear-gradient(125deg,transparent 50%,currentColor 51% 60%,transparent 61%);box-sizing:border-box}
#how-it-works{border-top:1px solid var(--line);padding-top:26px;font:700 clamp(24px,4vw,30px)/1.18 Georgia,"Iowan Old Style","Palatino Linotype",serif}
.method-links{font-size:15px}
#rate-result:has(.rated-part){border:0;padding:0}
:root[data-reader=light] #rate-result:has(.rated-part){--panel:#e7ecdf;--accent:#1c5544;--muted:#40594d;--line:#b6c4b4}
main>.lead{font-size:16px;color:var(--muted);line-height:1.5;margin-bottom:14px}
#rate-your-puzzle{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
#rate{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;align-items:center}
#rate label{grid-area:1/1;margin:0;font-size:15px;line-height:1.35}
.rate-formats{grid-area:1/2;font-size:14px;line-height:1.5;color:var(--muted)}
.rate-formats summary{padding:12px 0;cursor:pointer;text-align:right}
.rate-formats[open]{grid-area:1/1/2/-1}
#rate:has(details[open]) label{grid-row:2;margin-bottom:8px;grid-column:1/-1}
#rate textarea,#rate-error,#rate noscript{grid-column:1/-1}
#rate textarea{font-size:16px;background:var(--panel);resize:vertical;min-height:76px;margin:4px 0 12px}
#rate .cta{grid-column:1/-1;justify-self:start;font-size:16px;min-height:46px;padding:9px 18px;margin:0}
#rate-error{min-height:0;font-size:15px}
#rate-error:not(:empty){margin-top:10px}
#rate:has(+.rated:not([hidden])) .cta{background:transparent;color:var(--text);box-shadow:inset 0 0 0 1.5px var(--line)}
#rate-result{margin:18px 0 0;padding:16px 0;border-top:1px solid var(--line)}
#rate-result:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.rated-part{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 28px;align-items:center;align-content:start;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:14px 20px 8px}
.rated-name{grid-column:1/-1;margin:0;font-size:15px;line-height:1.3;color:var(--muted);display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline}
.rated-own .rated-name{color:var(--text)}
.rated-preview{font-size:13px;font-weight:600;color:var(--muted)}
.rated-figure{margin:0;font-size:16px;line-height:1.15;outline-offset:4px}
.rated-figure strong{font-size:30px;font-weight:750;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.rated-own .rated-figure strong{font-size:clamp(34px,14vw,44px);white-space:nowrap}
.rated-figure .waits{color:var(--muted)}
.rated-room{visibility:hidden}
.rated-figure:has(.waits){min-height:35px}
.rated-own .rated-figure:has(.waits){min-height:clamp(39px,16.1vw,51px)}
.rated-scale svg{display:block;width:100%;height:auto;font:600 26px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-anchor:middle}
.rated-rest{grid-column:1/-1;font-size:15px}
.rated-rest:empty{display:none}
.rated .rated-note{margin:2px 0;font-size:14px;line-height:1.45;color:var(--muted)}
.rated-work{margin:4px 0 0;display:grid;gap:7px;font-size:14px;line-height:1.3}
.rated-work div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:0 12px;align-items:center}
.rated-work dt{margin:0;font-weight:500}
.rated-work dd{margin:0;display:grid;grid-template-columns:minmax(0,1fr) 3.2em;gap:10px;align-items:center;text-align:end;font-variant-numeric:tabular-nums}
.rated-track{display:block;height:7px;border-radius:7px;background:var(--line);overflow:hidden}
.rated-track i{display:block;height:100%;border-radius:7px;background:var(--accent);forced-color-adjust:none}
@media(forced-colors:active){.rated-track{border:1px solid CanvasText;box-sizing:border-box}}
.checker-note{border-top:1px solid var(--line);padding-top:16px;font-size:15px;color:var(--muted);line-height:1.55}
.rated-wait,.rated-day,.rated-more,.rated-actions,.rated-crux{grid-column:1/-1;margin:0}
.rated-wait{color:var(--muted)}
.rated-gauge svg{display:block;width:100%;max-width:250px;height:auto;margin:auto}
.rated-gauge .hub{fill:var(--panel)}
@media(prefers-reduced-motion:no-preference){
 .rated-gauge .rotor{animation:read-dial .58s cubic-bezier(.23,.73,.17,1)}
 @keyframes read-dial{from{transform:rotate(var(--start))}to{transform:rotate(0deg)}}
}
.rated-line{font-size:clamp(15px,3.9vw,19px);line-height:1.25;font-weight:550;letter-spacing:-.02em;margin:0;text-wrap:balance}
.rated-level{font-size:clamp(19px,5.5vw,30px);font-weight:750}
.rated-score{font-size:1.3em;font-weight:700;font-variant-numeric:tabular-nums}
.rated-more,.rated-actions{display:flex;gap:6px 14px;flex-wrap:wrap;align-items:center;font-size:15px}
.rated-save,.rated-site,.rated-play,.rated-reveal{min-height:44px}
.rated-save{background:none;border:none;padding:6px 0;margin:0;font:inherit;color:var(--accent);text-decoration:underline;text-underline-offset:.18em;cursor:pointer;text-align:left}
.rated-more>*,.rated-actions>*,.rated-links>*{max-width:100%;min-width:0}
.rated-links{display:flex;flex-wrap:wrap;gap:0 18px}
.rated-save[aria-disabled]{opacity:.6;cursor:default}
.rated-site{display:inline-flex;align-items:center;gap:6px;color:var(--muted);cursor:pointer}
.rated-site input{margin:0;width:16px;height:16px;accent-color:var(--accent)}
.rated-play,.rated-reveal{display:inline-flex;align-items:center;justify-content:center;margin:0;padding:9px 14px;font:inherit;font-weight:600;line-height:1.35;text-decoration:none;text-align:center;cursor:pointer;border-radius:10px;max-width:100%}
.rated-play{background:var(--ink);color:var(--paper)}
.rated-reveal.cta.ghost{background:transparent}
.rated-crux{font-size:16px}
.rated-crux:focus{outline:none}
.rated-crux:focus-visible{outline:2px solid var(--accent);outline-offset:4px;border-radius:4px}
.rate-formats .whole{white-space:nowrap}
@media(max-width:679px){
 main{padding:18px 16px 42px}
 .crumbs{display:none}
 h1{margin-top:0;font-size:clamp(25px,7.55vw,34px)}
 .rated-part{padding:12px 13px 6px;gap:4px 14px}
 .rated-figure,.rated-scale{grid-column:1/-1}
 .rated-work div{grid-template-columns:minmax(0,1.1fr) minmax(0,1.2fr)}
 .rated-line{display:flex;align-items:baseline;flex-wrap:wrap;column-gap:5px;justify-content:center}
 .rated-dot{display:none}
 .rated-level{width:100%;text-align:center;font-size:clamp(20px,6.5vw,28px)}
 .rated-more,.rated-actions{gap:6px 10px;justify-content:space-between;font-size:14px}
 .rated-play,.rated-reveal{flex:1 1 auto;padding-inline:10px}
 .rated-actions{border-top:1px solid var(--line);padding:2px 0 6px}
 .rated-actions .rated-save{font-size:16px}
}
@media(max-width:359px){
 #rate{grid-template-columns:1fr}
 #rate label,#rate:has(details[open]) label{grid-area:1/1}
 .rate-formats,.rate-formats[open]{grid-area:2/1}
 .rate-formats summary{padding:12px 0;text-align:left}
 .rated-more{flex-direction:column;align-items:stretch}
 .rated-actions{gap:2px 8px}
 .rated-part{padding:10px 10px 4px;gap:4px 12px}
 .rated-work div{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:279px){
 #how-it-works{font-size:clamp(18px,9vw,24px)}
 .rated-part{grid-template-columns:minmax(0,1fr);padding-inline:0;border:0;border-top:1px solid var(--line);border-radius:0;background:transparent}
 .rated-gauge .hub{fill:var(--bg)}
 .rate-formats .whole{white-space:normal}
 #rate .cta:after{display:none}
 .rated-reveal,.rated-play,#rate .cta{padding-inline:5px}
}
`.trim();

const techUrl = (tech: Tech, lang: Lang = 'en') => at(lang, `/learn/${techSlug(tech)}/`);
const categoryAnchor = (cat: Category, lang: Lang) => `${at(lang, '/learn/')}#${slugify(cat)}`;

const byCategory = (): [Category, Tech[]][] => techniquesByFamily();

/** a template string with {placeholders} that stand for HTML: everything else escaped */
const withLinks = (text: string, links: Record<string, string>) =>
  esc(text).replace(/\{(\w+)\}/g, (m, k) => (k in links ? links[k] : m));

// A long word's soft hyphens (softHyphens.ts) break it only on a screen
// narrower than 360 px, and in a 32 px heading below 480 px: there
// "vanskelighetsgraden" can be wider than a phone's line, which would
// otherwise cut it anywhere (overflow-wrap) rather than at a syllable.
// Under 360 px the headings step down with the screen, to 20, 18 and 17
// px on a 320 px phone at 200% (160 px), where the 32 px heading cut every
// word of seven letters or more; a word still wider than the line there
// has soft hyphens in a heading, in a box of its own (.lw, softHyphens.ts
// headingHtml), so it breaks at a syllable, and only where it is wider
// than the line
const LIGHT_PALETTE = 'color-scheme:light;--bg:#f7f3e9;--soft:#eee8d9;--panel:#fffdf7;--text:#1a2d28;--muted:#515e54;--accent:#185644;--line:#d3cfbf;--ink:#214b3f;--paper:#fffdf4;--rule:#aa7833;--door-ring:#a8233d';
const STYLE = `
:root{color-scheme:dark;--bg:#202320;--soft:#292d29;--panel:#303630;--text:#f0ede1;--muted:#b9bfb5;--accent:#edd091;--line:#485148;--ink:#eacd90;--paper:#20271f;--rule:#c6a76c}
@media (prefers-color-scheme:light){:root:not([data-reader]){${LIGHT_PALETTE}}}
:root[data-reader=light]{${LIGHT_PALETTE}}
${READER_STYLE}
.credit{border-inline-start:3px solid var(--rule);padding:3px 0 3px 18px;margin-block:20px;color:var(--muted)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:17px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-wrap:break-word}
html{-webkit-hyphens:none;hyphens:none}
@media (max-width:359.98px){html{-webkit-hyphens:manual;hyphens:manual}}
@media (max-width:479.98px){h1{-webkit-hyphens:manual;hyphens:manual}}
a{color:var(--accent);text-underline-offset:.18em;text-decoration-thickness:1px}
a:hover{text-decoration-thickness:2px}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
::selection{background:#edd196;color:#232820}
.site{background:var(--soft);display:flex;align-items:center;gap:0 6px;flex-wrap:wrap;padding:7px max(20px,calc(50% - 360px));border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--text);font-weight:750;font-size:21px;letter-spacing:-.035em}
.mark{width:31px;height:31px;background:currentColor;-webkit-mask:url(/icon.svg) center/contain no-repeat;mask:url(/icon.svg) center/contain no-repeat;forced-color-adjust:none}
.site nav{display:flex;gap:0 15px;flex-wrap:wrap;margin-left:auto;font-size:14px;line-height:1.3}
.site nav a{display:inline-flex;align-items:center;min-height:44px;color:var(--muted);text-decoration:none}
.site nav a:nth-last-child(-n+2){color:var(--text);font-weight:600}
.site nav a:last-child{color:var(--accent);gap:7px}
.site nav a:last-child:after{content:"";border:5px solid transparent;border-right:0;border-left:7px solid currentColor}
.site nav a:is(:hover,:focus-visible){text-decoration:underline;text-decoration-color:var(--rule)}
@media(max-width:759px){
  .site nav a:nth-child(2),.site nav a:nth-child(3){display:none}
  .site nav{gap:0 12px}
  .brand{gap:6px;font-size:18px}
}
@media(max-width:579px){
  .site{padding:4px 16px}
  .site .reader{margin-left:auto}
  .site nav{width:100%;justify-content:space-between}
}
@media(max-width:479px){
  .site nav{font-size:13px;justify-content:space-between}
  .site:has(+main #rate-your-puzzle) nav a[href*="/sudoku-difficulty-rating/"]{display:none}
  .site:has(+main #rate-your-puzzle) nav{width:auto}
  .site:has(+main #rate-your-puzzle) .reader{margin-left:0}
}
main{max-width:760px;margin:0 auto;padding:26px 20px 56px}
h1{font:700 clamp(29px,5vw,40px)/1.13 Georgia,"Iowan Old Style","Palatino Linotype",serif;letter-spacing:-.035em;text-wrap:balance;margin:13px 0 11px}
h2{font-size:22px;letter-spacing:-.025em;line-height:1.3;margin:32px 0 9px;text-wrap:balance}
@media (max-width:359.98px){h1{font-size:clamp(20px,8vw,32px)}h2{font-size:clamp(18px,6.5vw,21px)}}
.lw{display:inline-block;max-width:100%}
a .lw{text-decoration:inherit}
p{margin:0 0 14px}
.crumbs{font-size:14px;color:var(--muted);margin:0;display:flex;align-items:center;flex-wrap:wrap;gap:0 6px}.crumbs:before{content:"";height:2px;width:22px;background:var(--rule)}
.crumbs a{color:var(--muted)}
.meta{color:var(--muted);font-size:15px}
.lead{font-size:18px;color:var(--muted);line-height:1.55;text-wrap:pretty}
.badge{display:inline-block;padding:1px 10px;border-radius:20px;font-size:13px;font-weight:700;background:var(--soft);color:var(--ink)}
tr.pick td:first-child{padding-left:1.2em}
.cta{display:inline-block;margin:6px 10px 6px 0;padding:11px 18px;border-radius:10px;background:var(--ink);color:var(--paper);text-decoration:none;font-weight:650;text-align:center;text-wrap:balance}
.cta.ghost{background:none;border:1px solid var(--line);color:var(--text)}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin:18px 0}
@media(max-width:219.98px){.card{padding:12px 8px}.cta{margin-right:0;padding-inline:6px;font-size:15px}}
.card p:last-child{margin-bottom:0}
table{border-collapse:collapse;width:100%;font-size:15px}
.table-scroll{overflow-x:auto}
th{background:var(--soft)}
tr:has(td):hover{background:var(--panel)}
@media(prefers-reduced-motion:no-preference){
 .cta,.rated-play{transition:filter .12s ease}
 .cta:not(.ghost):hover,.rated-play:hover{filter:brightness(1.09)}
}
td,th{padding:7px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.techs{list-style:none;padding:0;margin:0}
.techs li{padding:10px 0;border-bottom:1px solid var(--line)}
.techs a{font-weight:600}
.techs span{display:block;color:var(--muted);font-size:15px}
ol.techs{list-style:decimal;padding-left:28px}
ol.techs li{padding-left:4px}
dt{font-weight:700;margin-top:16px;scroll-margin-top:12px}
dd{margin:2px 0 0}
.aka{color:var(--muted);font-size:14px;font-weight:400}
.pn{display:flex;justify-content:space-between;gap:12px;margin-top:30px;font-size:15px}
footer{max-width:760px;margin:0 auto;padding:20px;color:var(--muted);font-size:14px;border-top:1px solid var(--line)}
footer a{color:var(--muted)}
.rate label{display:block;font-weight:600;margin-bottom:6px}
.rate textarea{width:100%;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--text);font:15px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace}
.rate button{border:none;cursor:pointer;font:inherit;font-weight:600}
#rate-error{color:var(--muted);min-height:1.6em;margin:0}
figure{max-width:520px;margin:18px auto}
figure img{display:block;width:100%;max-width:520px;height:auto;border-radius:8px}
figcaption{color:var(--muted);font-size:15px;margin-top:8px}
.key{display:inline-block;max-width:100%;margin-right:14px;vertical-align:top}
.key i{display:inline-block;box-sizing:border-box;width:11px;height:11px;border-radius:50%;margin:0 6px 0 2px;vertical-align:-1px}
.earlier{font-size:15px}
details.earlier{margin:-8px 0 14px}
details.earlier summary{cursor:pointer;color:var(--accent)}
details.example-path summary{padding:10px 0;min-height:44px}
details.example-path[open] p{margin:2px 0 16px;padding-left:14px;border-left:2px solid var(--rule)}
details.earlier ul{margin:4px 0 0;padding-left:22px}
h3{font-size:18px;line-height:1.35;margin:26px 0 6px}
@media (max-width:359.98px){h3{font-size:clamp(17px,5.6vw,18px)}}
.kin{color:var(--muted);font-size:15px;margin:-4px 0 6px}
.techs .kin{font-size:14px;margin:0}
.eli12{border-left:3px solid var(--accent);background:var(--panel);border-radius:0 10px 10px 0;padding:10px 16px;margin:14px 0}
.eli12 strong{display:block;font-size:13px;letter-spacing:.6px;text-transform:uppercase;color:var(--muted)}
.eli12 p{margin:4px 0 0}
.timeline dt{margin-top:12px}
.langs{font-size:14px;margin:0 0 14px}
.langs span{font-weight:600}
`.trim();

interface Crumb {
  name: string;
  url: string;
}

function layout(opts: {
  lang: Lang;
  url: string;
  title: string;
  description: string;
  crumbs: Crumb[];
  jsonLd: object[];
  body: string;
  /** the English URL of a page that exists in every Learn language */
  alternateOf?: string;
  /** the page's URL in each language, when each has its own name (Page.alternates) */
  alternates?: Record<Lang, string>;
  /** the page's social card and its description, when it has its own; the site's card otherwise */
  image?: { url: string; alt: string; width: number; height: number };
  /** what Open Graph calls the page: an article, unless it says otherwise */
  ogType?: 'article' | 'website';
  /** the page's own rules, after the site's */
  style?: string;
}): string {
  const lt = TEXT[opts.lang];
  const canonical = SITE + opts.url;
  const versions = versionsOf(opts);
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: opts.crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: SITE + c.url
    }))
  };
  const ld = [...opts.jsonLd, breadcrumb]
    // "</" inside a JSON string must not close the script element
    .map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`)
    .join('\n    ');
  const crumbs = opts.crumbs
    .map((c, i) =>
      i === opts.crumbs.length - 1 ? esc(c.name) : `<a href="${c.url}">${esc(c.name)}</a>`
    )
    .join(' › ');
  const alternates = versions
    ? [
        ...LEARN_LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${versions[l]}" />`),
        `<link rel="alternate" hreflang="x-default" href="${SITE}${versions.en}" />`
      ].join('\n    ')
    : '';
  // the same page in the other languages, or their technique index
  const languages = LEARN_LANGS.map((l) =>
    l === opts.lang
      ? `<span aria-current="true">${LANG_NAME[l]}</span>`
      : `<a href="${versions ? versions[l] : at(l, '/learn/')}" hreflang="${l}" lang="${l}">${LANG_NAME[l]}</a>`
  ).join(' · ');
  const card = opts.image ?? { url: ogCard(opts.lang), width: 1200, height: 630, alt: HOME[opts.lang].ogImageAlt };
  const image = [
    `<meta property="og:image" content="${card.url}" />`,
    `<meta property="og:image:width" content="${card.width}" />`,
    `<meta property="og:image:height" content="${card.height}" />`,
    `<meta property="og:image:alt" content="${esc(card.alt)}" />`
  ].join('\n    ');
  const landing = LANDING_PAGES.filter((p) => p.url !== METHOD_URL);
  const method = lt.loc.method;
  const home = app(opts.lang);
  // what a reader sees: its long words may break at their syllables on a
  // narrow phone (softHyphens.ts); the head above keeps them whole
  const body = softHyphensInHtml(`<header class="site">
      <a class="brand" href="${home}"><span class="mark" aria-hidden="true"></span>sudokUI</a>
      ${readerControl((key) => esc(appWord(opts.lang, key)))}
      <nav aria-label="${esc(lt.s('Learn'))}">
        <a href="${at(opts.lang, '/learn/')}">${esc(lt.s('Techniques'))}</a>
        <a href="${at(opts.lang, INTUITION_URL)}">${esc(lt.s('Intuition'))}</a>
        <a href="${glossaryUrl(opts.lang)}">${esc(lt.s('Glossary'))}</a>
        <a href="${at(opts.lang, RATING_URL)}">${esc(lt.s('Check difficulty'))}</a>
        <a href="${home}">${esc(lt.s('Play'))}</a>
      </nav>
    </header>
    <main>
      <p class="crumbs">${crumbs}</p>
${opts.body}
    </main>
    <footer>
      <nav class="langs" aria-label="${esc(lt.s('Language'))}">${languages}</nav>
      <p>${esc(lt.s('sudokUI is a free, open-source sudoku app: no ads, no account, works offline.'))}
      <a href="${home}">${esc(lt.s('Play at sudokui.app'))}</a> ·
      <a href="https://github.com/AImenes/sudokUI">${esc(lt.s('Source on GitHub'))}</a></p>
      <p>${[
        ...landing.map((p) => ({ label: lt.landing(p.url).name, href: at(opts.lang, p.url) })),
        { label: method.name, href: at(opts.lang, METHOD_URL) },
        { label: lt.s('Sudoku difficulty checker'), href: at(opts.lang, RATING_URL) },
        { label: lt.s('Techniques'), href: at(opts.lang, '/learn/') },
        { label: lt.s('Intuition'), href: at(opts.lang, INTUITION_URL) },
        { label: lt.s('Glossary'), href: glossaryUrl(opts.lang) },
        { label: PRIVACY[opts.lang].name, href: at(opts.lang, PRIVACY_URL) },
        { label: WHY[opts.lang].name, href: at(opts.lang, WHY_URL) }
      ]
        .map((l) => `<a href="${l.href}">${esc(l.label)}</a>`)
        .join(' · ')}</p>
    </footer>`);
  return `<!doctype html>
<html lang="${opts.lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(opts.title)}</title>
    <meta name="description" content="${esc(opts.description)}" />
    <link rel="canonical" href="${canonical}" />
    ${alternates}
    <link rel="icon" type="image/svg+xml" href="/icon.svg" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <meta name="theme-color" media="(prefers-color-scheme: light)" content="#eee8d9" />
    <meta name="theme-color" content="#292d29" />
    ${READER_SCRIPT}
    <meta property="og:site_name" content="sudokUI" />
    <meta property="og:type" content="${opts.ogType ?? 'article'}" />
    <meta property="og:locale" content="${OG_LOCALE[opts.lang]}" />
    <meta property="og:title" content="${esc(opts.title)}" />
    <meta property="og:description" content="${esc(opts.description)}" />
    <meta property="og:url" content="${canonical}" />
    ${image}
    <meta name="twitter:card" content="summary_large_image" />
    ${ld}
    <style>${STYLE}${opts.style ? `\n${opts.style}` : ''}</style>
  </head>
  <body>
    ${body}
  </body>
</html>
`;
}

const website = { '@type': 'WebSite', name: 'sudokUI', url: SITE + '/' };

function article(lang: Lang, url: string, headline: string, description: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description,
    inLanguage: lang,
    url: SITE + url,
    mainEntityOfPage: SITE + url,
    image: ogCard(lang),
    isPartOf: website,
    author: { '@type': 'Organization', name: 'sudokUI', url: SITE + '/' },
    publisher: {
      '@type': 'Organization',
      name: 'sudokUI',
      url: SITE + '/',
      logo: { '@type': 'ImageObject', url: SITE + '/icon-512.png' }
    }
  };
}

/**
 * The rating page's checker as schema.org describes a tool that runs in the
 * browser: named as the page's heading names it, free, in the page's
 * language. Only what the page itself shows: no rating of the tool, no
 * review, no count of its users (there are none to give, and Google's
 * rules forbid markup for what a reader cannot see).
 */
function checkerApp(lang: Lang, url: string, name: string, description: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    description,
    url: SITE + url,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: HOME[lang].requirements,
    isAccessibleForFree: true,
    inLanguage: lang,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    isPartOf: website,
    publisher: { '@type': 'Organization', name: 'sudokUI', url: SITE + '/' }
  };
}

// No app, scripts or state changes. With the summary above both images,
// the same square stays under the reader's eye on reveal and on retry.
const TRIAL_STYLE = `
.try-step{max-width:520px;margin:18px auto}
.try-step>details>summary{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px 12px;list-style:none;cursor:pointer;min-height:44px;font-size:15px;font-weight:600;color:var(--muted)}
.try-step>details>summary::-webkit-details-marker{display:none}
.try-step>details>summary:focus-visible{outline:2px solid var(--accent);outline-offset:4px;border-radius:8px}
.try-step .reveal{display:grid;grid-template-columns:1fr auto;gap:0 10px;align-items:center;border:1px solid var(--line);padding:8px 14px;min-height:44px;background:var(--panel);border-radius:10px;color:var(--text)}
.try-step .reveal span{grid-area:1/1;text-align:center}
.try-step .reveal::after{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}
.try-step>details[open] .reveal::after{transform:translateY(2px) rotate(225deg)}
.try-step>details[open] .show,.try-step>details:not([open]) .hide{visibility:hidden}
.try-step>details[open]+figure{display:none}
.try-step figure{margin:12px 0}
.try-step .board-text{position:absolute;overflow:hidden;clip-path:inset(50%);width:1px;height:1px}
@media(hover:hover){.try-step summary:hover .reveal{border-color:var(--muted)}}
`;

/** An unmarked diagram has no explanation to read in place of its
 *  digits. Offer the same rows, columns and candidates as a native table. */
function trialBoard(lt: LearnText, tech: Tech, answer: string): string {
  const example = EXAMPLES[tech]!;
  const name = lt.techName(tech);
  const step = lt.s('Step {n}', { n: example.stepIndex + 1 });
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const rows = digits.map((row) => {
    const cells = digits.map((col) => {
      const i = (row - 1) * 9 + col - 1;
      const value = Number(example.values[i]);
      const marks = digits.filter((d) => example.cands[i] & (1 << (d - 1)));
      return `<td>${value || esc(lt.s('Candidates {digits}', { digits: marks.join(', ') }))}</td>`;
    });
    return `<tr><th scope="row">${row}</th>${cells.join('')}</tr>`;
  });
  return `      <p>${esc(lt.s('Find the {name}. Which candidates can you remove?', { name }))}</p>
      <div class="try-step">
        <details>
          <summary>${esc(step)}<span class="reveal"><span class="show">${esc(lt.s('Show solution'))}</span><span class="hide">${esc(lt.s('Hide solution'))}</span></span></summary>
${answer}        </details>
        <figure>
          <img src="${trialUrl(tech)}" width="${BOARD_SIZE}" height="${BOARD_SIZE}" alt="${esc(diagramTitle(tech, lt))}" />
          <figcaption class="board-text"><table aria-label="${esc(step)}"><thead><tr><td></td>${digits.map((d) => `<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></figcaption>
        </figure>
      </div>
`;
}

/**
 * A real position where the technique applies, drawn and explained by the
 * engine itself: the explanation is the hint sudokUI gives at this step,
 * in the page's language (the engine finds the stored step again, writing
 * in that language).
 */
function workedExample(lt: LearnText, tech: Tech): string {
  const example = EXAMPLES[tech];
  if (!example) return '';
  const source = exampleSource(example);
  const { text, keys } = inEngineLanguage(lt.lang, () => {
    const step = exampleStep(tech, example);
    return { text: describe(step), keys: legendOf(step, example.values) };
  });
  const legend = keys
    .map((l) => `<span class="key">${l.kind === 'note' ? '' : `<i style="${swatchCss(l)}"></i>`}${esc(l.label)}</span>`)
    .join(' ');
  // the candidates its digits allow that earlier steps removed, each
  // technique linked to its page, and the rest folded away (src/content/earlier.ts)
  const earlier = earlierLine(example.earlier, lt);
  const piece = (p: Piece) => (typeof p === 'string' ? esc(p) : `<a href="${techUrl(p.tech, lt.lang)}">${esc(lt.techName(p.tech))}</a>`);
  const before = earlier
    ? `      <p class="earlier">${earlier.line.map(piece).join('')}</p>
${
  earlier.more
    ? `      <details class="earlier"><summary>${esc(lt.s('and {n} more', { n: earlier.more }))}</summary><ul>${earlier.rest.map((r) => `<li>${r.map(piece).join('')}</li>`).join('')}</ul></details>
`
    : ''
}`
    : '';
  const answer = `      <figure>
        <img src="${diagramUrl(tech)}" width="${BOARD_SIZE}" height="${BOARD_SIZE}" alt="${esc(`${diagramTitle(tech, lt)}. ${text}`)}" />
        <figcaption>${legend}</figcaption>
      </figure>
${before}      <p>${esc(text)}</p>
`;
  const pathHelp = lt.s("In {settings} → {engine}, select “{all}” and turn on “{unique}”. Open the puzzle below and choose {steps}. Expand grouped singles if needed. Viewing the solution excludes this time from your records.", {
    settings: appWord(lt.lang, 'Settings'),
    engine: appWord(lt.lang, 'Hints and Steps'),
    all: appWord(lt.lang, "All of sudokUI's techniques"),
    unique: appWord(lt.lang, 'Use uniqueness in hints'),
    steps: appWord(lt.lang, 'Steps')
  });
  const trial = TRIALS.includes(tech);
  return `      <h2${trial ? ' id="try-it"' : ''}>${esc(lt.s('Worked example'))}</h2>
${trial ? trialBoard(lt, tech, answer) : answer}      <p class="meta">${esc(lt.s("Step {n} on sudokUI’s full path with uniqueness enabled. Your Steps list may differ. In the diagram, r2c3 means row 2, column 3.", { n: example.stepIndex + 1 }))}${
        source ? ` <a href="${esc(source)}">${esc(lt.s('Puzzle source'))}</a>` : example.credit ? ` ${esc(creditLine(lt, example.credit))}` : ''
      }${
        example.afterHarder ? ` ${esc(lt.s('In this puzzle the position comes after steps harder than the technique itself.'))}` : ''
      }</p>
      <details class="earlier example-path"><summary>${esc(lt.s('How to follow this path'))}</summary><p>${esc(pathHelp)}</p></details>
      <p class="meta"><a href="${app(lt.lang, `#p=${example.puzzle}`)}">${esc(lt.s('Play this puzzle from the start'))}</a></p>
`;
}


function techniquePage(lang: Lang, tech: Tech, prev?: Tech, next?: Tech): Page {
  const lt = TEXT[lang];
  const info = TECHS[tech];
  const name = lt.techName(tech);
  const doc = lt.techDoc(tech);
  const aka = lt.techAka(tech);
  const status = techStatus(tech);
  const url = techUrl(tech, lang);
  const level = lt.level(info.level);
  const price = hodokuPrice(tech);
  const score = points(price ?? info.score);
  const siblings = ALL_TECHS.filter((t) => TECHS[t].category === info.category && t !== tech);
  const title = fitTitle(lt.s('{name}: sudoku technique explained', { name }), lt.s('{name} in sudoku', { name }), name);
  const description = fitDescription(
    status ? doc.what : lt.s('{what} Why it works, how to spot it, and a puzzle to practise on.', { what: doc.what }),
    doc.what,
    lt.s('Learn the {name} technique in sudoku. See how to spot the pattern and why it works.', { name })
  );
  const kin = lt.kinLine(tech);

  const body = `      <h1>${esc(lt.s('{name} in sudoku', { name }))}</h1>
${kin ? `      <p class="kin">${esc(kin)} · <a href="${at(lang, INTUITION_URL)}">${esc(lt.s('how it fits'))}</a></p>\n` : ''}      <p class="meta"><span class="badge">${esc(level)}</span> · <a href="${price === null ? '#sudokui-score' : at(lang, RATING_URL) + '#scores'}">${esc(lt.s(price === null ? 'sudokUI catalogue value {score}' : 'HoDoKu score {score}', { score }))}</a> · <a href="${categoryAnchor(info.category, lang)}">${esc(lt.category(info.category))}</a>${
        aka.length ? ` · ${esc(lt.s('also called {list}', { list: aka.join(', ') }))}` : ''
      }</p>
      <p class="lead">${linked(lt, doc.what, techniqueExclusion(tech))}</p>
      <h2>${esc(lt.s('Why it works'))}</h2>
      <p>${linked(lt, doc.why, techniqueExclusion(tech))}</p>
      <h2>${esc(lt.s('How to spot it'))}</h2>
      <p>${linked(lt, doc.spot, techniqueExclusion(tech))}</p>
${workedExample(lt, tech)}      <div class="card">
        ${
          status
            ? `<p>${esc(lt.s(status.note))}</p>
        <p><a class="cta" href="${app(lang, `#learn=${tech}`)}">${esc(lt.s('Open the guide in sudokUI'))}</a></p>`
            : `<p><strong>${esc(lt.s('Practise it on a real puzzle.'))}</strong> ${esc(
                lt.s('sudokUI opens a puzzle where you can use this technique. By default you start at that move. To play from the beginning, turn off “Jump to the technique” in Settings → Practice. Hints show the pattern and explain the step.')
              )}</p>
        <p><a class="cta" href="${app(lang, `#practice=${tech}`)}">${esc(lt.s('Practise {name}', { name }))}</a><a class="cta ghost" href="${app(lang, `#learn=${tech}`)}">${esc(lt.s("Open in the app's guide"))}</a></p>`
        }
      </div>
      <h2${price === null ? ' id="sudokui-score"' : ''}>${esc(lt.s(price === null ? 'In sudokUI’s catalogue' : 'On HoDoKu’s rating path'))}</h2>
      <p>${esc(lt.ratingLine(tech))} <a href="${at(lang, RATING_URL)}">${esc(lt.s('How the HoDoKu rating works'))}</a>.</p>
      <p>${esc(lt.frequencySummary(tech))}</p>
${
  siblings.length
    ? `      <h2>${esc(lt.s('More {family}', { family: lt.lang === 'de' ? lt.category(info.category) : lt.category(info.category).toLowerCase() }))}</h2>
      <p>${siblings.map((t) => `<a href="${techUrl(t, lang)}">${esc(lt.techName(t))}</a>`).join(' · ')}</p>
`
    : ''
}      <p class="pn"><span>${
    prev ? `← <a href="${techUrl(prev, lang)}">${esc(lt.techName(prev))}</a>` : ''
  }</span><span>${next ? `<a href="${techUrl(next, lang)}">${esc(lt.techName(next))}</a> →` : ''}</span></p>`;

  return {
    path: `${url.slice(1)}index.html`,
    url,
    lang,
    alternateOf: techUrl(tech),
    html: layout({
      lang,
      url,
      title,
      description,
      alternateOf: techUrl(tech),
      crumbs: [
        { name: 'sudokUI', url: app(lang) },
        { name: lt.s('Sudoku techniques'), url: at(lang, '/learn/') },
        { name, url }
      ],
      jsonLd: [
        {
          ...article(lang, url, lt.s('{name}: sudoku technique explained', { name }), doc.what),
          ...(EXAMPLES[tech] ? { image: [SITE + diagramUrl(tech), ogCard(lang)] } : {}),
          about: {
            '@type': 'DefinedTerm',
            name,
            ...(aka.length ? { alternateName: aka } : {}),
            inDefinedTermSet: `${SITE}${at(lang, '/learn/')}`
          }
        }
      ],
      style: TRIALS.includes(tech) ? TRIAL_STYLE : undefined,
      body
    })
  };
}

function indexPage(lang: Lang): Page {
  const lt = TEXT[lang];
  const url = at(lang, '/learn/');
  const n = ALL_TECHS.length;
  const title = fitTitle(lt.s('Sudoku solving techniques: all {n} explained', { n }));
  // practice serves only some of them: the count is the app's own (PRACTICE_TECHS)
  const description = lt.s(
    'All {n} sudoku solving techniques explained in plain words, from Naked Single to Exocet, grouped by family. Practise {p} of them free in the app.',
    { n, p: PRACTICE_TECHS.length }
  );
  const sections = byCategory()
    .map(
      ([cat, techs]) => `      <h2 id="${slugify(cat)}">${esc(lt.category(cat))}</h2>
      <p>${esc(lt.categoryNote(cat))}</p>
      <ul class="techs">
${techs
  .map(
    (t) =>
      `        <li><a href="${techUrl(t, lang)}">${esc(lt.techName(t))}</a>${
        lt.kinLine(t) ? `<span class="kin">${esc(lt.kinLine(t))}</span>` : ''
      }<span>${esc(lt.techDoc(t).what)}</span></li>`
  )
  .join('\n')}
      </ul>`
    )
    .join('\n');
  const body = `      <h1>${esc(lt.s('Sudoku solving techniques'))}</h1>
      <p class="lead">${esc(lt.s("All {n} solving techniques in sudokUI's catalogue, grouped by the idea behind them. Each one says what the pattern is, why it works and how to spot it.", { n }))}</p>
      <p><a class="cta" href="${app(lang)}">${esc(lt.s('Play sudokUI'))}</a><a class="cta ghost" href="${at(lang, INTUITION_URL)}">${esc(lt.s('How they fit together'))}</a><a class="cta ghost" href="${glossaryUrl(lang)}">${esc(lt.s('Glossary'))}</a><a class="cta ghost" href="${at(lang, RATING_URL)}">${esc(lt.s('How the HoDoKu rating works'))}</a><a class="cta ghost" href="${at(lang, OUR_RATING_URL)}">${esc(lt.landing(OUR_RATING_URL).name)}</a></p>
${seasonLine(lang, 'meta season').map((line) => `      ${line}`).join('\n')}
      <h2 id="worth-learning">${esc(lt.s('Worth learning first'))}</h2>
      <p>${esc(lt.rankingNote())}</p>
      <ol class="techs">
${byWorth(ALL_TECHS)
  .slice(0, 12)
  .map(
    (t) =>
      `        <li><a href="${techUrl(t, lang)}">${esc(lt.techName(t))}</a><span>${esc(lt.s('{level} · {freq}', { level: lt.level(TECHS[t].level), freq: lt.frequency(t) }))}</span></li>`
  )
  .join('\n')}
      </ol>
${sections}`;
  return {
    path: `${url.slice(1)}index.html`,
    url,
    lang,
    alternateOf: '/learn/',
    html: layout({
      lang,
      url,
      title,
      description,
      alternateOf: '/learn/',
      crumbs: [
        { name: 'sudokUI', url: app(lang) },
        { name: lt.s('Sudoku techniques'), url }
      ],
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: lt.s('Sudoku solving techniques'),
          description,
          inLanguage: lang,
          url: SITE + url,
          isPartOf: website,
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: n,
            itemListElement: ALL_TECHS.map((t, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: lt.techName(t),
              url: SITE + techUrl(t, lang)
            }))
          }
        }
      ],
      body
    })
  };
}

function glossaryPage(lang: Lang): Page {
  const lt = TEXT[lang];
  const url = glossaryUrl(lang);
  const title = fitTitle(lt.s('Sudoku glossary: every solving term explained'));
  const description = lt.s(
    'Plain-English definitions of sudoku solving terms: candidates, strong and weak links, conjugate pairs, almost locked sets, fins, deadly patterns and more.'
  );
  const known = new Set(GLOSSARY.map((e) => e.id));
  // Keep existing deep links. Fish and Uniqueness each name a group
  // and a term. A definition link must land on the term itself.
  const groupId = (slug: string) => known.has(slug) ? `group-${slug}` : slug;
  const sections = GLOSSARY_GROUPS.map(
    (group) => `      <h2 id="${groupId(slugify(group))}">${esc(lt.loc.glossaryGroups[group] ?? group)}</h2>
      <dl>
${GLOSSARY.filter((e) => e.group === group)
  .map((e) => {
    const g = lt.glossary(e.id);
    const see = e.see.filter((s) => known.has(s));
    const labels = lt.glossaryLabels(e.id);
    return `        <dt id="${e.id}">${esc(g.term)}${
      labels.length ? ` <span class="aka">· ${esc(labels.join(' · '))}</span>` : ''
    }</dt>
        <dd>${linked(lt, g.definition, e.id)}${
          see.length
            ? ` <span class="aka">${esc(lt.s('See'))} ${see
                .map((s) => `<a href="#${s}">${esc(lt.glossary(s).term)}</a>`)
                .join(', ')}.</span>`
            : ''
        }</dd>`;
  })
  .join('\n')}
      </dl>`
  ).join('\n');
  const body = `      <h1>${esc(lt.s('Sudoku glossary'))}</h1>
      <p class="lead">${esc(lt.s("The words sudoku solvers use, and that sudokUI's hints use, each defined once and precisely."))}</p>
${sections}
      <div class="card">
        <p>${withLinks(lt.s('See the terms at work: {techniques}, or {play} and ask for a hint.'), {
          techniques: `<a href="${at(lang, '/learn/')}">${esc(lt.s('every technique explained'))}</a>`,
          play: `<a href="${app(lang)}">${esc(lt.s('play sudokUI'))}</a>`
        })}</p>
      </div>`;
  return {
    path: `${url.slice(1)}index.html`,
    url,
    lang,
    alternateOf: '/learn/glossary/',
    html: layout({
      lang,
      url,
      title,
      description,
      alternateOf: '/learn/glossary/',
      crumbs: [
        { name: 'sudokUI', url: app(lang) },
        { name: lt.s('Sudoku techniques'), url: at(lang, '/learn/') },
        { name: lt.s('Glossary'), url }
      ],
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'DefinedTermSet',
          name: lt.s('Sudoku glossary'),
          description,
          inLanguage: lang,
          url: SITE + url,
          hasDefinedTerm: GLOSSARY.map((e) => ({
            '@type': 'DefinedTerm',
            name: lt.glossary(e.id).term,
            description: lt.glossary(e.id).definition,
            url: `${SITE}${url}#${e.id}`
          }))
        }
      ],
      body
    })
  };
}

// Native radios work before any script loads. Only the visible example has
// a playable link in the tab order. Nothing touches the visitor’s pasted grid.
function workedRating(lt: LearnText, exampleOnly = false): string {
  const { lang } = lt;
  const copy = RATING_GUIDE[lang];
  const word = (s: string) => esc(appWord(lang, s));
  const tasks = ['Placing digits', 'Locked candidates and pairs', 'Harder steps'];
  const row = (name: string, share: number, all = false) =>
    `<div${all ? ' class="all"' : ''}><dt>${name}</dt><dd>${word('{p}%').replace('{p}', String(share))}<span aria-hidden="true"><i style="width:${share}%"></i></span></dd></div>`;
  const examples = RATING_EXAMPLES.map(({ grid, rating, work, shares }, i) => {
    const cells = [...grid].map((d) => `<span>${d === '.' ? '' : d}</span>`).join('');
    const bars = row(esc(copy.total), work, true) + tasks.map((task, j) => row(word(task), shares[j])).join('');
    return `<div class="example-state">
      <div class="example-grid" aria-hidden="true">${cells}</div>
      <div class="example-work">
        <strong>sudokUI ${points(rating)}</strong>
        <dl aria-label="${word('Estimated work')}">${bars}</dl>
      </div>
      <p>${esc(copy.readings[i])}</p>
      <a href="${app(lang, `#p=${grid}`)}">${word('Play this puzzle')}</a>
    </div>`;
  }).join('');
  const path = ['Settings', 'Ratings', 'Puzzle rating||the setting: whose number is shown', 'sudokUI (preview)'].map(word).join(' › ');
  const example = `<fieldset class="rating-example">
      <legend>${esc(copy.idea)}</legend>
      <input class="sr-only" type="radio" id="original" name="example" checked><label for="original">${esc(copy.options[0])}</label>
      <input class="sr-only" type="radio" id="extra" name="example"><label for="extra">${esc(copy.options[1])}</label>
      <div aria-live="polite" aria-atomic="true">${examples}</div>
    </fieldset>
    <p class="example-note">${esc(copy.limits)}</p>`;
  if (exampleOnly) return example;
  return `${example}
    <h3>${esc(copy.tryIt)}</h3>
    <p class="example-settings">${path}</p>
    <p>${esc(copy.action)}</p>
    <p><a class="cta ghost" href="${app(lang)}">${esc(lt.s('Open in the app'))}</a><a class="cta ghost" href="${at(lang, OUR_RATING_URL)}">${esc(lt.landing(OUR_RATING_URL).h1)}</a></p>`;
}

function ratingPage(lang: Lang, rateScript: string): Page {
  const lt = TEXT[lang];
  const { rating } = lt.loc;
  const url = at(lang, RATING_URL);
  // what the page is first: a free checker for any puzzle, then how the
  // rating works. Every word holds: the box rates any puzzle Import takes,
  // on the visitor's device, and the gauge saves as a picture
  const title = fitTitle(lt.s('Sudoku difficulty rating checker: how hard is your puzzle?'));
  const description = lt.s(
    'Free sudoku difficulty checker: paste any puzzle to see its sudokUI, SE and HoDoKu ratings and its level, and save each rating as a picture.'
  );
  const h1 = lt.s('Sudoku difficulty checker');
  // HoDoKu's five levels, each narrower pick of New game set in under its level
  const bands = TABLE_ORDER.map(
    (pick) =>
      `        <tr${pickLevel(pick) === pick ? '' : ' class="pick"'}><td><span class="badge">${esc(lt.level(pick))}</span></td><td class="n">${esc(
        rangeOf(pick, lt.level, (n) => lt.s('up to {n}', { n }), (n) => lt.s('above {n}', { n }), lt.s('no limit'))
      )}</td><td>${esc(lt.loc.bandNotes[pick])}</td></tr>`
  ).join('\n');
  const scores = byCategory()
    .map(
      ([cat, techs]) =>
        `        <tr><th colspan="4">${esc(lt.category(cat))}</th></tr>
${techs
  .map((t) => {
    const price = hodokuPrice(t);
    return `        <tr><td><a href="${techUrl(t, lang)}">${esc(lt.techName(t))}</a></td><td>${esc(lt.level(TECHS[t].level))}</td><td class="n">${price === null ? '&mdash;' : points(price)}</td><td>${esc(lt.frequency(t))}</td></tr>`;
  })
  .join('\n')}`
    )
    .join('\n');
  // on a narrow phone each table scrolls sideways in a box of its own,
  // never the page (the table keeps its table semantics: no display:block);
  // the box is named by the table's heading, and focusable where nothing
  // inside it is, so a keyboard can scroll it too
  const body = `      <h1>${esc(h1)}</h1>
      <p class="lead">${esc(lt.s('See three ratings of one puzzle: sudokUI’s own, SE and HoDoKu’s, which also gives the level. Save each as a picture, copy them as text or play the puzzle.'))}</p>
      <h2 id="rate-your-puzzle">${esc(lt.s('Rate your own sudoku'))}</h2>
${ratingForm(lt, rateScript)}
      <p class="method-links"><a href="#sudokui">${esc(appWord(lang, 'About the sudokUI rating'))} · ${esc(appWord(lang, 'Preview||the rating is still being tested'))}</a> · <a href="${at(lang, OUR_RATING_URL)}">${esc(lt.landing(OUR_RATING_URL).h1)}</a></p>
      <h2 id="how-it-works">${esc(lt.s('How the HoDoKu rating works'))}</h2>
      <p>${esc(rating.summary)}</p>
${rating.points.map((p, i) => `      <h2${i === 3 ? ' id="sudokui"' : ''}>${esc(p.title)}</h2>\n      <p>${esc(p.text)}</p>${i === 3 ? workedRating(lt) : ''}${i === 1 ? `
      <p class="method-links"><a href="https://github.com/AImenes/sudokUI/blob/main/docs/hodoku-rater.md">${esc(lt.s('Test method and replay instructions'))}</a> · <a href="${at(lang, '/hodoku/')}">${esc(lt.s('About HoDoKu'))}</a></p>` : ''}`).join('\n')}
      <h2 id="bands">${esc(lt.s('The five levels and two picks'))}</h2>
      <div class="table-scroll" role="region" aria-label="${esc(lt.s('The five levels and two picks'))}" tabindex="0">
      <table>
        <tr><th>${esc(lt.s('Level'))}</th><th class="n">${esc(lt.s('Total score'))}</th><th>${esc(lt.s('Typical techniques'))}</th></tr>
${bands}
      </table>
      </div>
      <h2 id="scores">${esc(lt.s('Score of every technique'))}</h2>
      <p>${esc(lt.s('Only steps on HoDoKu’s rating path add to the published score. A dash marks a technique outside its default rating.'))} ${esc(lt.sampleNote())}</p>
      <div class="table-scroll" role="region" aria-label="${esc(lt.s('Score of every technique'))}">
      <table>
        <tr><th>${esc(lt.s('Technique'))}</th><th>${esc(lt.s('Class'))}</th><th class="n">${esc(lt.s('Score'))}</th><th>${esc(lt.s('Used in sample'))}</th></tr>
${scores}
      </table>
      </div>
      <p class="checker-note" id="checker-privacy">${withLinks(
        lt.s('Your puzzle stays on this device. We count ratings shown and pictures saved or shared. See our {privacy}.'),
        { privacy: `<a href="${at(lang, PRIVACY_URL)}">${esc(lt.s('privacy page'))}</a>` }
      )}</p>`;
  return {
    path: `${url.slice(1)}index.html`,
    url,
    lang,
    alternateOf: RATING_URL,
    html: layout({
      lang,
      url,
      title,
      description,
      alternateOf: RATING_URL,
      crumbs: [
        { name: 'sudokUI', url: app(lang) },
        { name: lt.s('Sudoku difficulty rating'), url }
      ],
      jsonLd: [article(lang, url, h1, description), checkerApp(lang, url, h1, description)],
      body,
      style: RATED_STYLE
    })
  };
}

/**
 * How often each rating puts two puzzles in the order people's times do,
 * as a table whose cells hold a bar under their figure: ours in green, a
 * line at the half a coin would get. Every figure is written out, so the
 * bars are for the eye alone. Where the page is too narrow for its words
 * (a phone at 200%), the table scrolls in its own box.
 */
function pairsTable(copy: NonNullable<LandingPage['sections'][number]['table']>, lang: Lang): string {
  const percent = appWord(lang, '{p}%');
  const cell = (share: number) => `<td><span>${esc(percent.replace('{p}', String(share)))}</span><span class="bar" aria-hidden="true"><i style="width:${share}%"></i></span></td>`;
  return `      <div class="table-scroll" role="region" aria-label="${esc(copy.caption)}" tabindex="0">
      <table class="pairs">
        <caption><span>${esc(copy.caption)}</span></caption>
        <tr><td></td>${copy.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr>
${PAIRS_IN_ORDER.map(({ name, shares }, i) => `        <tr${i ? '' : ' class="ours"'}><th scope="row">${name}</th>${shares.map(cell).join('')}</tr>`).join('\n')}
      </table>
      </div>
      <p class="pairs-note">${esc(copy.coin)}</p>`;
}

const OUR_RATING_STYLE = `${EXAMPLE_STYLE}
main ul{padding-left:22px;margin:0 0 16px}
main li{margin-bottom:8px}
main li a,main p a{overflow-wrap:anywhere}
.pairs{margin:18px 0 6px;table-layout:fixed;min-width:270px}
.pairs caption{text-align:start;font-weight:700;padding:0 0 8px}
.pairs caption span{display:block;max-width:calc(100vw - 40px)}
.pairs :is(th,td){background:none;border:0;padding:7px 14px 7px 0;font-weight:500;line-height:1.3}
.pairs tr:hover{background:none}
.pairs th[scope=col]{color:var(--muted);font-size:14px;vertical-align:bottom}
.pairs tr>:first-child{width:max(5.6em,24%)}
.pairs td{font-variant-numeric:tabular-nums}
.pairs .ours :is(th,td){font-weight:700}
.pairs .bar{display:block;position:relative;height:10px;margin-top:4px;border-radius:0 4px 4px 0;background:var(--line)}
.pairs .bar i{display:block;height:100%;border-radius:0 4px 4px 0;background:var(--muted);forced-color-adjust:none;print-color-adjust:exact}
.pairs .ours .bar i{background:var(--accent)}
.pairs .bar:after{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;background:var(--text);box-shadow:0 0 0 1px var(--bg)}
.pairs-note{font-size:14px;color:var(--muted)}
@media(max-width:359.98px){.pairs :is(th,td){padding-right:8px}.pairs tr>:first-child{width:5.6em}}
`.trim();

/**
 * A landing page in a language: its copy from the locale (How the best
 * solve shares its copy with the in-app guide), its addresses and links
 * from landing.ts, each internal one in the page's language.
 */
function landingPage(page: LandingPage, lang: Lang): Page {
  const lt = TEXT[lang];
  const isMethod = page.url === METHOD_URL;
  const text: LandingText = isMethod ? { ...lt.loc.method, cta: lt.s('Play sudokUI'), related: [] } : lt.landing(page.url);
  const url = at(lang, page.url);
  const link = (l: { label: string; href: string }) =>
    `<a href="${l.href}"${l.href.startsWith('http') ? ' rel="noopener"' : ''}>${esc(l.label)}</a>`;
  // the places the article about our rating leads to: a path is its own name in every language
  const named = page.url === OUR_RATING_URL ? Object.fromEntries(Object.entries(OUR_RATING_LINKS).map(([k, l]) => [k, link(l)])) : {};
  const related = isMethod
    ? [
        { label: lt.s('Every technique explained'), href: at(lang, '/learn/') },
        { label: lt.s('How the HoDoKu rating works'), href: at(lang, RATING_URL) }
      ]
    : page.related.map((r, i) => ({ label: text.related[i], href: r.href.startsWith('/') ? at(lang, r.href) : r.href }));
  const body = `      <h1>${esc(text.h1)}</h1>
      <p class="lead">${esc(text.lead)}</p>
${page.puzzleBox ? puzzleForm(lt, text.puzzleBox ?? page.puzzleBox) : `      <p><a class="cta" href="${at(lang, page.cta.href)}">${esc(text.cta)}</a>${
    page.url === '/hodoku/' ? `<a class="cta ghost" href="${at(lang, RATING_URL)}">${esc(lt.s('Check difficulty'))}</a>` : ''
  }</p>`}
${text.sections
  .map(
    (s, i) =>
      `      <h2>${esc(s.heading)}</h2>\n${s.paragraphs.map((p) => `      <p>${withLinks(p, named)}</p>`).join('\n')}${
        s.points ? `\n      <ul>\n${s.points.map((p) => `        <li>${withLinks(p, named)}</li>`).join('\n')}\n      </ul>` : ''
      }${
        s.table ? `\n${pairsTable(s.table, lang)}\n${s.table.after.map((p) => `      <p>${withLinks(p, named)}</p>`).join('\n')}` : ''
      }${
        page.url === OUR_RATING_URL && i === 2
          ? `\n      ${workedRating(lt, true)}`
          : page.url === '/hodoku/' && i === 0
          ? `\n      <p class="credit">${withLinks(HODOKU_CREDIT[lang], {
              original: link({ label: 'SourceForge', href: 'https://sourceforge.net/projects/hodoku/' }),
              parent: link({ label: 'yoki123/hodoku', href: 'https://github.com/yoki123/hodoku' }),
              fork: link({ label: 'PseudoFish/Hodoku', href: 'https://github.com/PseudoFish/Hodoku' })
            })}</p>`
          : ''
      }`
  )
  .join('\n')}
      <div class="card">
        <p>${related.map(link).join(' · ')}</p>
      </div>`;
  return {
    path: `${url.slice(1)}index.html`,
    url,
    lang,
    alternateOf: page.url,
    html: layout({
      lang,
      url,
      title: text.title,
      description: text.description,
      alternateOf: page.url,
      crumbs: [
        { name: 'sudokUI', url: app(lang) },
        { name: text.name, url }
      ],
      jsonLd: [article(lang, url, text.h1, text.description)],
      body,
      style: page.url === OUR_RATING_URL ? OUR_RATING_STYLE : undefined
    })
  };
}

/** the svg's own size, for the img's width and height */
const svgSize = (svg: string) => {
  const [, , w, h] = /viewBox="([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg)!.slice(1).map(Number);
  return { w, h };
};

function intuitionPage(lang: Lang): Page {
  const lt = TEXT[lang];
  const { intuition } = lt.loc;
  const url = at(lang, INTUITION_URL);
  const title = fitTitle(lt.s('How sudoku techniques fit together'));
  const description = lt.s(
    'Every sudoku technique comes down to three ideas: locked sets, almost locked sets and chains. Each one explained simply, plus where the names came from.'
  );
  const section = (s: (typeof INTUITION)[number]['sections'][number]) => {
    const t = intuition.sections[s.id];
    const out = [`      <h3 id="${s.id}">${esc(t.heading)}</h3>`, ...t.paragraphs.map((p) => `      <p>${linked(lt, p)}</p>`)];
    if (t.points) {
      out.push(
        `      <dl class="timeline">\n${t.points
          .map((pt) => `        <dt>${esc(pt.when)}</dt>\n        <dd>${esc(pt.what)}</dd>`)
          .join('\n')}\n      </dl>`
      );
    }
    if (s.source) out.push(`      <p class="meta"><a href="${esc(s.source.url)}">${esc(lt.s(s.source.label))}</a></p>`);
    if (s.diagram) {
      const { w, h } = svgSize(intuitionDiagram(s.diagram.id, lt.s));
      out.push(`      <figure>
        <img src="${intuitionDiagramUrl(s.diagram.id, lang)}" width="${w}" height="${h}" alt="${esc(t.caption ?? '')}" loading="lazy" />
        <figcaption>${esc(t.caption ?? '')}</figcaption>
      </figure>`);
    }
    if (t.eli12) {
      out.push(`      <aside class="eli12"><strong>${esc(lt.s("Explain it like I'm 12"))}</strong><p>${esc(t.eli12)}</p></aside>`);
    }
    if (s.techs) {
      out.push(
        `      <p class="meta">${esc(lt.s('In the catalogue:'))} ${s.techs
          .map((tech) => `<a href="${techUrl(tech, lang)}">${esc(lt.techName(tech))}</a>`)
          .join(' · ')}</p>`
      );
    }
    return out.join('\n');
  };
  const body = `      <h1>${esc(lt.s('How sudoku techniques fit together'))}</h1>
      <p class="lead">${linked(lt, intuition.lead)}</p>
      <p class="meta">${INTUITION.map((p) => `<a href="#${p.id}">${esc(intuition.parts[p.id].nav)}</a>`).join(' · ')}</p>
${INTUITION.map(
  (part) => `      <h2 id="${part.id}">${esc(intuition.parts[part.id].heading)}</h2>
      <p class="meta">${esc(intuition.parts[part.id].intro)}</p>
${part.sections.map(section).join('\n')}`
).join('\n')}
      <div class="card">
        <p><a class="cta" href="${app(lang, '#learn=intuition')}">${esc(lt.s('Open in the app'))}</a><a class="cta ghost" href="${at(lang, '/learn/')}">${esc(lt.s('All techniques'))}</a><a class="cta ghost" href="${glossaryUrl(lang)}">${esc(lt.s('Glossary'))}</a></p>
      </div>`;
  return {
    path: `${url.slice(1)}index.html`,
    url,
    lang,
    alternateOf: INTUITION_URL,
    html: layout({
      lang,
      url,
      title,
      description,
      alternateOf: INTUITION_URL,
      crumbs: [
        { name: 'sudokUI', url: app(lang) },
        { name: lt.s('Sudoku techniques'), url: at(lang, '/learn/') },
        { name: lt.s('How they fit together'), url }
      ],
      jsonLd: [article(lang, url, lt.s('How sudoku techniques fit together'), description)],
      body
    })
  };
}

/**
 * The privacy page in a language (src/content/privacy.ts): what the app
 * sends, exactly, with the site's header and footer, like a landing page
 */
function privacyPage(lang: Lang): Page {
  const c = PRIVACY[lang];
  const url = at(lang, PRIVACY_URL);
  const source = '<a href="https://github.com/AImenes/sudokUI" rel="noopener">github.com/AImenes/sudokUI</a>';
  const para = (p: string) => `      <p>${esc(p).replace('{source}', source)}</p>`;
  const body = `      <h1>${esc(c.h1)}</h1>
      <p class="lead">${esc(c.lead)}</p>
${c.sections.map((s) => `      <h2>${esc(s.heading)}</h2>\n${s.paragraphs.map(para).join('\n')}`).join('\n')}
      <p class="meta">${esc(c.updated)}</p>`;
  return {
    path: `${url.slice(1)}index.html`,
    url,
    lang,
    alternateOf: PRIVACY_URL,
    html: layout({
      lang,
      url,
      title: fitTitle(c.title),
      description: c.description,
      alternateOf: PRIVACY_URL,
      crumbs: [
        { name: 'sudokUI', url: app(lang) },
        { name: c.name, url }
      ],
      jsonLd: [article(lang, url, c.h1, c.description)],
      body
    })
  };
}

/**
 * Why sudokUI?'s tabs, at the top of both its pages: Why sudokUI? itself
 * and YouTubers, each its own page, the one shown marked as the current
 * page. The app's Why dialog has the same two, as Learn has its tabs
 * (src/ui/SettingsInfo.tsx WhyDialog). The words wrap inside each tab, and
 * on a screen too narrow for two side by side (a 320 px phone at 200%)
 * the tabs stack, each as tall as its words and its padding (a label on
 * two lines grows its tab rather than fill the 44 px). The tab shown is
 * marked by its colour, in the others' weight: a bold label would wrap
 * where the regular one fits, and the row, with the page under it, would
 * move when the reader changes tab.
 */
const WHY_TABS_STYLE = `
.tabs{display:flex;margin:16px 0 6px;border:1px solid var(--line);border-radius:10px;overflow:hidden;font-size:15px;line-height:1.35}
.tabs a{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;min-height:44px;padding:8px 10px;text-align:center;text-decoration:none;color:var(--text)}
.tabs a+a{border-left:1px solid var(--line)}
.tabs a:hover{background:var(--soft)}
.tabs a:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}
.tabs a[aria-current]{background:var(--ink);color:var(--paper)}
.tabs a[aria-current]:focus-visible{outline-color:var(--paper)}
@media (max-width:299.98px){.tabs{flex-direction:column}.tabs a{flex:0 0 auto}.tabs a+a{border-left:0;border-top:1px solid var(--line)}}
`.trim();

function whyTabs(lang: Lang, current: 'why' | 'youtubers'): string {
  const tabs = [
    { key: 'why', label: WHY[lang].name, href: at(lang, WHY_URL) },
    { key: 'youtubers', label: YOUTUBERS[lang].name, href: at(lang, YOUTUBERS_URL) }
  ];
  return `      <nav class="tabs" aria-label="${esc(WHY[lang].name)}">${tabs
    .map((t) => `<a href="${t.href}"${t.key === current ? ' aria-current="page"' : ''}>${esc(t.label)}</a>`)
    .join('')}</nav>`;
}

/**
 * Why sudokUI? in a language (src/content/why.ts): what the app is for and
 * what it promises, the page search engines read; the app opens the same
 * copy as a dialog
 */
function whyPage(lang: Lang): Page {
  const c = WHY[lang];
  const url = at(lang, WHY_URL);
  const privacy = `<a href="${at(lang, PRIVACY_URL)}">${esc(c.privacyLink)}</a>`;
  const feedback = `<a href="${app(lang)}">${esc(c.feedbackLink)}</a>`;
  const para = (p: string) => `      <p>${esc(p).replace('{privacy}', privacy).replace('{feedback}', feedback)}</p>`;
  const body = `${whyTabs(lang, 'why')}
      <h1>${esc(c.name)}</h1>
      <p class="lead">${esc(c.lead)}</p>
${c.sections.map((s) => `      <h2>${esc(s.heading)}</h2>\n${s.paragraphs.map(para).join('\n')}`).join('\n')}`;
  return {
    path: `${url.slice(1)}index.html`,
    url,
    lang,
    alternateOf: WHY_URL,
    html: layout({
      lang,
      url,
      // (it names the brand already: no "| sudokUI" after it)
      title: c.title,
      description: c.description,
      alternateOf: WHY_URL,
      crumbs: [
        { name: 'sudokUI', url: app(lang) },
        { name: c.name, url }
      ],
      jsonLd: [article(lang, url, c.name, c.description)],
      body,
      style: WHY_TABS_STYLE
    })
  };
}

/** the YouTubers' list: each a card with the accent at its edge, as an "explain it like I'm 12" aside is drawn */
const YOUTUBERS_STYLE = `
.creators{list-style:none;padding:0;margin:20px 0 8px}
.creators li{border-left:3px solid var(--accent);background:var(--panel);border-radius:0 10px 10px 0;padding:12px 16px;margin:0 0 12px}
.creators .name{font-weight:700;font-size:19px}
.creators .first{display:block;margin:2px 0 6px;font-size:14px;font-weight:700;color:var(--muted)}
.creators .about{display:block}
.creators .meta{display:block;margin-top:4px}
`.trim();

/**
 * Why sudokUI?'s YouTubers in a language (src/content/youtubers.ts): the
 * players who make sudoku videos with sudokUI, each linking the channel
 * itself (a plain link: nothing of YouTube's is loaded), and how another
 * asks to be listed, or taken off; the app shows the same in its Why
 * dialog's second tab
 */
function youtubersPage(lang: Lang): Page {
  const c = YOUTUBERS[lang];
  const url = at(lang, YOUTUBERS_URL);
  // the address may break after its @, and a channel's name after its underscores, on a narrow phone
  const mail = `<a href="${esc(mailto(lang))}">${esc(CONTACT).replace('@', '@<wbr>')}</a>`;
  const developer = `<a href="${esc(DEVELOPER_CHANNEL.channel)}" rel="noopener">${esc(DEVELOPER_CHANNEL.name)}</a>`;
  const creators = CREATORS.map(
    (creator) => `        <li><a class="name" href="${esc(creator.channel)}" rel="noopener">${nameParts(creator.name).map(esc).join('<wbr>')}</a>${
      creator.first ? `\n          <span class="first">${esc(c.first)}</span>` : ''
    }
          <span class="about">${esc(creator.about[lang])}</span>
          <span class="meta">${esc(creatorLine(creator, lang))}</span></li>`
  ).join('\n');
  const body = `${whyTabs(lang, 'youtubers')}
      <h1>${esc(c.heading)}</h1>
      <p class="lead">${esc(c.lead)}</p>
      <ul class="creators">
${creators}
      </ul>
      <h2>${esc(c.developerHeading)}</h2>
      <p>${esc(c.developerTour).replace('{channel}', developer)}</p>
      <h2>${esc(c.inviteHeading)}</h2>
      <p>${esc(c.invite).replace('{mail}', mail)}</p>
      <p>${esc(c.leave)}</p>`;
  return {
    path: `${url.slice(1)}index.html`,
    url,
    lang,
    alternateOf: YOUTUBERS_URL,
    html: layout({
      lang,
      url,
      // (it names the brand already: no "| sudokUI" after it)
      title: c.title,
      description: c.description,
      alternateOf: YOUTUBERS_URL,
      crumbs: [
        { name: 'sudokUI', url: app(lang) },
        { name: WHY[lang].name, url: at(lang, WHY_URL) },
        { name: c.name, url }
      ],
      jsonLd: [article(lang, url, c.heading, c.description)],
      body,
      style: `${WHY_TABS_STYLE}\n${YOUTUBERS_STYLE}`
    })
  };
}

/** the Christmas look's string of lights, as its top bar wears them (src/ui/styles.css) */
const ADVENT_LIGHTS = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='9' viewBox='0 0 96 9'%3E%3Cpath d='M0 1.5Q12 6 24 1.5T48 1.5T72 1.5T96 1.5' fill='none' stroke='%23497f64' stroke-width='.8'/%3E%3Cg fill='%234f8a6c'%3E%3Crect x='11' y='3.1' width='2' height='1.6'/%3E%3Crect x='35' y='3.1' width='2' height='1.6'/%3E%3Crect x='59' y='3.1' width='2' height='1.6'/%3E%3Crect x='83' y='3.1' width='2' height='1.6'/%3E%3C/g%3E%3Ccircle cx='12' cy='6.2' r='2.6' fill='%23ef5a70'/%3E%3Ccircle cx='36' cy='6.2' r='2.6' fill='%23f6cd62'/%3E%3Ccircle cx='60' cy='6.2' r='2.6' fill='%23f7faf7'/%3E%3Ccircle cx='84' cy='6.2' r='2.6' fill='%2372d6ae'/%3E%3C/svg%3E")`;

/**
 * The advent calendar's own look, festive and calm, in the Christmas
 * look's palette (src/ui/styles.css, data-theme christmas): the open
 * doors in its top bar's deep pine with gold numbers and snow words, a
 * string of its lights on a pine ribbon above them, today's door ringed
 * in its holly; on the site's own night and day. Three doors a row on a
 * phone, four, then six.
 */
const ADVENT_STYLE = `
.advent{--pine:#173d2e;--on-pine:#f4f8f4;--gold:#f2c75c;--holly:var(--door-ring,#ef5a70);margin:22px 0 8px}
.advent::before{content:"";display:block;height:14px;border-radius:7px;margin-bottom:16px;background:LIGHTS left 0 bottom 2px / auto 9px repeat-x,var(--pine)}
.advent h2{margin-top:0}
.advent-status{font-weight:600}
.doors{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
@media (min-width:560px){.doors{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (min-width:720px){.doors{grid-template-columns:repeat(6,minmax(0,1fr))}}
.door{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;height:100%;min-height:118px;padding:10px 3px;border-radius:12px;border:1px dashed var(--line);background:var(--soft);color:var(--muted);text-align:center;text-decoration:none;font-size:13px;line-height:1.3;overflow-wrap:anywhere}
.door b{font-size:28px;line-height:1.15;color:var(--text);font-variant-numeric:tabular-nums}
.door .day{font-weight:600;color:var(--text)}
.door .state{margin-top:5px;font-size:11px;font-weight:700;letter-spacing:.6px;text-transform:uppercase}
.door.open{border:1px solid var(--gold);background:var(--pine);color:var(--on-pine)}
.door.open b{color:var(--gold)}
.door.open .day{color:var(--on-pine)}
.door.open:hover{filter:brightness(1.18)}
.door.open:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.door.today{box-shadow:0 0 0 3px var(--holly)}
/* closed from 1 January: a solid border on the page's own ground, its words at full strength (4.5:1 and more, light and dark) */
.door.closed{border-style:solid;background:transparent}
.vh{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
`.trim().replace('LIGHTS', ADVENT_LIGHTS);

/** the calendar the page shows: the latest year advent.json publishes, every one of its doors */
export function pageCalendar(doors: AdventDoor[] = advent as AdventDoor[]): { year: number; doors: AdventDoor[] } {
  const year = calendarYears(doors).at(-1);
  if (!year) throw new Error('advent.json publishes no calendar');
  const list = Array.from({ length: ADVENT_DOORS }, (_, i) => {
    const door = findDoor(doors, year, i + 1);
    if (!door) throw new Error(`advent.json: the ${year} calendar has no door ${i + 1}`);
    return door;
  });
  return { year, doors: list };
}

/**
 * The advent calendar's page in a language (src/content/adventPage.ts):
 * the latest calendar's 24 doors, each with its day, level and HoDoKu
 * rating and written locked; the inline script opens the ones whose day
 * has come by the visitor's own clock, each a link to its address in the
 * app. The puzzles themselves are never on the page. Its address is its
 * own in each language (ADVENT_URLS), and so are its language versions.
 */
function adventCalendarPage(lang: Lang): Page {
  const lt = TEXT[lang];
  const c = ADVENT_PAGE[lang];
  const { year, doors } = pageCalendar();
  const url = ADVENT_URLS[lang];
  const locale = ADVENT_LOCALE[lang];
  const h1 = fillAdvent(c.h1, { year });
  const description = fillAdvent(c.description, { year });
  const card = SITE + adventCardPath(lang, year);
  // the address a door's number goes after: /advent/2026/, /nb/advent/2026/
  const doorBase = adventPath(lang, year, 1).slice(0, -1);
  // the climb as the page says it, from the doors themselves: the rating
  // door 24 aims at, the last Easy door and the first Medium one
  const climb = {
    top: points(doorTarget(ADVENT_DOORS)),
    easy: doors.filter((d) => d.level === 'Easy').length,
    medium: doors.findIndex((d) => d.level === 'Medium') + 1
  };
  const items = doors
    .map(
      (d) =>
        `          <li><a class="door" data-door="${d.door}"><span class="vh">${esc(c.door)} </span><b>${d.door}</b><span class="day">${esc(doorDay(d.date, locale, 'short'))}</span><span class="lv">${esc(lt.level(d.level))}</span><span class="sc">${d.score}</span><span class="state">${esc(c.state.locked)}</span></a></li>`
    )
    .join('\n');
  const body = `      <h1>${esc(h1)}</h1>
      <p class="lead">${esc(c.lead)}</p>
      <section class="advent" aria-labelledby="doors">
        <h2 id="doors">${esc(c.doorsHeading)}</h2>
        <p class="advent-status" id="${STATUS_ID}">${esc(fillAdvent(c.statusStatic, { year }))}</p>
        <p class="meta">${esc(c.doorsNote)}</p>
        <ol class="doors" id="${DOORS_ID}" data-year="${year}" data-app="${doorBase}">
${items}
        </ol>
      </section>
      <script>
${doorScript(doorWords(c, year))}
      </script>
      <h2>${esc(c.howHeading)}</h2>
${c.how.map((p) => `      <p>${esc(fillAdvent(p, climb))}</p>`).join('\n')}
      <div class="card">
        <p><a class="cta" href="${app(lang)}">${esc(c.play)}</a><a class="cta ghost" href="${app(lang, '#daily')}">${esc(c.daily)}</a></p>
        <p class="meta">${esc(c.inApp)}</p>
      </div>`;
  return {
    path: `${url.slice(1)}index.html`,
    url,
    lang,
    alternateOf: ADVENT_URLS.en,
    alternates: { ...ADVENT_URLS },
    html: layout({
      lang,
      url,
      title: fitTitle(fillAdvent(c.title, { year }), h1),
      description,
      alternateOf: ADVENT_URLS.en,
      alternates: { ...ADVENT_URLS },
      image: { url: card, alt: fillAdvent(c.imageAlt, { year }), width: 1200, height: 630 },
      ogType: 'website',
      style: ADVENT_STYLE,
      crumbs: [
        { name: 'sudokUI', url: app(lang) },
        { name: c.name, url }
      ],
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: h1,
          description,
          inLanguage: lang,
          url: SITE + url,
          image: card,
          isPartOf: website,
          mainEntity: {
            '@type': 'ItemList',
            name: h1,
            numberOfItems: doors.length,
            itemListOrder: 'https://schema.org/ItemListOrderAscending',
            itemListElement: doors.map((d) => ({
              '@type': 'ListItem',
              position: d.door,
              name: fillAdvent(c.item, { door: d.door, date: doorDay(doorDate(year, d.door), locale), level: lt.level(d.level), score: d.score })
            }))
          }
        }
      ],
      body
    })
  };
}

/**
 * Every static page in every language. `rateScript` is where the rating
 * page's script is served from (ratingForm): the source on the dev server,
 * the build's file once built (scripts/build-learn.ts)
 */
export function buildLearnPages({ rateScript = DEV_RATE_SCRIPT }: { rateScript?: string } = {}): Page[] {
  return LEARN_LANGS.flatMap((lang) => [
    ...LANDING_PAGES.map((p) => landingPage(p, lang)),
    ratingPage(lang, rateScript),
    indexPage(lang),
    intuitionPage(lang),
    glossaryPage(lang),
    privacyPage(lang),
    whyPage(lang),
    youtubersPage(lang),
    adventCalendarPage(lang),
    ...ALL_TECHS.map((tech, i) => techniquePage(lang, tech, ALL_TECHS[i - 1], ALL_TECHS[i + 1]))
  ]);
}

/** the home pages, the app itself in each language: /, /nb/, /es/ */
export const HOME_URLS = LEARN_LANGS.map((lang) => app(lang));

/**
 * Sitemap for the app itself, in its three languages, plus every static
 * page: each address, the day its content last changed, and its language
 * versions (English is the x-default, as in the pages' own hreflang
 * links). Search engines ignore priority and changefreq, so there are
 * none. The days come from `lastmod`, by path (lastmod.ts: the day the
 * content was first committed, never the build's); an address it has no
 * day for is listed without one. lastmod comes before the links, as the
 * sitemap schema orders a url's children.
 */
export function buildSitemap(pages: Page[], lastmod: Record<string, string> = {}): string {
  const alt = (versions: Record<Lang, string> | null) =>
    versions
      ? [
          ...LEARN_LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${versions[l]}"/>`),
          `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${versions.en}"/>`
        ].join('')
      : '';
  const day = (url: string) => (lastmod[url] ? `<lastmod>${lastmod[url]}</lastmod>` : '');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[
  ...HOME_URLS.map((url) => `  <url><loc>${SITE}${url}</loc>${day(url)}${alt(versionsOf({ alternateOf: '/' }))}</url>`),
  ...pages.map((p) => `  <url><loc>${SITE}${p.url}</loc>${day(p.url)}${alt(versionsOf(p))}</url>`)
].join('\n')}
</urlset>
`;
}
