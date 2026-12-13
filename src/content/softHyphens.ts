// Where a long Norwegian word may break on a narrow screen.
//
// "Vanskelighetsgrad", the Norwegian name of a puzzle's HoDoKu rating
// since 9 December 2026, is wider than a 160 px column (a 320 px phone at
// 200%) and, in a large heading, than a 320 px phone. A soft hyphen at its
// syllables lets it break there, with a hyphen, rather than run past the
// edge or be cut mid-word.
//
// The words themselves stay whole in the translation tables: only text a
// reader sees is given the soft hyphens, here, as it is put on the screen.
// A page's title and description, its structured data, a tooltip, an
// aria-label and a control's name read by a screen reader keep the plain
// word. Both stylesheets turn the soft hyphens off from 360 px wide
// (`hyphens: none`, src/ui/styles.css and the pages' STYLE in
// learnPages.ts), so a phone of that width or more, a tablet or a desktop
// never splits the word; below, it breaks at a syllable where the line
// runs out. One row is narrower than its screen: Learn's five tabs share
// it, so there the word may break while the row is under 480 px wide, on
// a phone of any size, and never on a tablet or a desktop.

/** the soft hyphen, U+00AD */
export const SHY = '\u00AD';

/**
 * The long words, in any of their forms, and where they break: the HoDoKu
 * rating's name at its syllables, vanske·lig·hets·grad(en, ene, er), never
 * leaving "van-" alone on a line (a 21 px heading in a 160 px column has
 * room for "vanske-" but not, in a wide typeface such as DejaVu Sans, for
 * "vanskelig-"), and the others of the rating's explanation and the
 * Intuition guide that a 160 px column cannot hold, entydig·hets·teknikk(er),
 * referanse·verktøy(et) and vurderings·skala(en), and Load's refusal of a
 * shortened link, eksport·menyen (at the rating page's 17 px)
 */
const LONG_WORDS: [RegExp, string][] = [
  [/([Vv]anske)(lig)(hets)(grad)/g, `$1${SHY}$2${SHY}$3${SHY}$4`],
  [/([Ee]ntydig)(hets)(teknikk)/g, `$1${SHY}$2${SHY}$3`],
  [/([Rr]eferanse)(verktøy)/g, `$1${SHY}$2`],
  [/([Vv]urderings)(skala)/g, `$1${SHY}$2`],
  [/([Ee]ksport)(meny)/g, `$1${SHY}$2`]
];

/** the text with soft hyphens in its long words, for the eyes only */
export const softHyphens = (text: string): string => LONG_WORDS.reduce((t, [word, broken]) => t.replace(word, broken), text);

/** the text without soft hyphens */
export const withoutSoftHyphens = (text: string): string => text.split(SHY).join('');

/** a piece of the site's own HTML without its tags, each '<' to the next '>', and its text between them as it is */
function withoutTags(html: string): string {
  let text = '';
  let at = 0;
  for (let open = html.indexOf('<'); open >= 0; open = html.indexOf('<', at)) {
    const close = html.indexOf('>', open + 1);
    if (close < 0) break;
    text += html.slice(at, open);
    at = close + 1;
  }
  return text + html.slice(at);
}

/**
 * A page's HTML with soft hyphens in the long words of its text, and
 * nowhere else: not in a tag or its attributes (a title, an aria-label, an
 * alt text), nor in a script (structured data, a page's words for its
 * script), a style, a drawing (whose title is a tooltip), a form's box or
 * list. A link whose text gets them is named for screen readers by its
 * plain words, in an aria-label.
 */
export function softHyphensInHtml(html: string): string {
  return html.replace(
    /<(script|style|svg|textarea|select|title)\b[\s\S]*?<\/\1>|<a\b([^>]*)>([\s\S]*?)<\/a>|<[^>]*>|[^<]+/g,
    (whole, raw: string | undefined, attrs: string | undefined, inner: string | undefined) => {
      if (raw) return whole;
      if (inner !== undefined && attrs !== undefined) {
        const shown = softHyphensInHtml(inner);
        if (shown === inner || /\baria-label=/.test(attrs)) return `<a${attrs}>${shown}</a>`;
        const name = withoutTags(inner).replace(/\s+/g, ' ').trim().replace(/"/g, '&quot;');
        return `<a${attrs} aria-label="${name}">${shown}</a>`;
      }
      return whole.startsWith('<') ? whole : softHyphens(whole);
    }
  );
}

/**
 * A control's name for screen readers when its visible words get soft
 * hyphens: the plain words, for its aria-label; none when they get none,
 * so the control is named by its text as usual
 */
export const nameIfBroken = (text: string): string | undefined => (softHyphens(text) === text ? undefined : text);
