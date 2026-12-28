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
 * shortened link, eksport·menyen (at the rating page's 17 px); and the names
 * of You's pages that do not fit between a row's drawing and its arrow,
 * dags·opp·gaver, sikkerhets·kopi and, in Spanish, resul·tados por nivel
 */
const LONG_WORDS: [RegExp, string][] = [
  [/([Vv]anske)(lig)(hets)(grad)/g, `$1${SHY}$2${SHY}$3${SHY}$4`],
  [/([Pp]oeng)(sum)(men)/g, `$1${SHY}$2${SHY}$3`],
  [/([Ee]ntydig)(hets)(teknikk)/g, `$1${SHY}$2${SHY}$3`],
  [/([Rr]eferanse)(verktøy)/g, `$1${SHY}$2`],
  [/([Vv]urderings)(skala)/g, `$1${SHY}$2`],
  [/([Ee]ksport)(meny)/g, `$1${SHY}$2`],
  [/([Ss]ikkerhets)(kopi)/g, `$1${SHY}$2`],
  [/([Dd]ags)(opp)(gave)/g, `$1${SHY}$2${SHY}$3`],
  [/([Rr]esul)(tados por nivel)/g, `$1${SHY}$2`],
  // the article about sudokUI's own rating, in Norwegian
  [/(gjennom)(snitts)(tid)/g, `$1${SHY}$2${SHY}$3`],
  [/(hjemmebane)(fordel)/g, `$1${SHY}$2`],
  [/(program)(merings)(språk)/g, `$1${SHY}$2${SHY}$3`],
  [/(forsknings)(modell)/g, `$1${SHY}$2`],
  [/([Ff]or)(hånds)(ver)(sjon)/g, `$1${SHY}$2${SHY}$3${SHY}$4`],
  [/(vanskelig)(ste)/g, `$1${SHY}$2`],
  // and in German
  [/(vorher)(zusagen)/g, `$1${SHY}$2`],
  [/(Durch)(schnitts)(zeit)/g, `$1${SHY}$2${SHY}$3`],
  [/(Forschungs)(modell)/g, `$1${SHY}$2`],
  [/(Program)(mier)(sprache)/g, `$1${SHY}$2${SHY}$3`],
  [/(chine)(sischen)/g, `$1${SHY}$2`],
  [/(prosent)(poenget)/g, `$1${SHY}$2`],
  [/([Ss]udoku)(programm?)\b/g, `$1${SHY}$2`],
  [/(aller)(schwersten)/g, `$1${SHY}$2`],
  [/(zweieinhalb)(fachen)/g, `$1${SHY}$2`],
  // the checker's own text and its worked example
  [/([Ss]øke)(rekke)(følge)/g, `$1${SHY}$2${SHY}$3`],
  [/(løsnings)(rekke)(følge)/g, `$1${SHY}$2${SHY}$3`],
  [/(standard)(vurdering)/g, `$1${SHY}$2`],
  [/(Such)(reihen)(folge)/g, `$1${SHY}$2${SHY}$3`],
  [/(Standard)(bewertung)/g, `$1${SHY}$2`],
  [/(heraus)(zufinden)/g, `$1${SHY}$2`],
  [/(Gesamt)(aufwand)/g, `$1${SHY}$2`],
  [/(mindes)(tens)/g, `$1${SHY}$2`],
  [/(predeter)(minada)/g, `$1${SHY}$2`],
  // the titles of a player's rating (src/ui/titles.tsx), in every language
  ...`Grand·mas·ter Ap·pren·tice Tac·ti·cian Strat·e·gist Stor·mes·ter Groß·meis·ter
    Prin·ci·pian·te Apren·diz Explo·ra·dor Ca·ba·lle·ro Es·tra·te·ga
    Ap·pren·ti Éclai·reur Che·va·lier Tac·ti·cien Stra·te·ge Stra·tè·ge maes·tro`
    .split(/\s+/)
    .map(brokenWord)
];
/** everyday words that are wider than a switch's text on the narrowest screens: broken there alone, not in the pages' running text */
const SWITCH_WORDS = 'Inn·stil·lin·ger inn·stil·lin·ge·ne Bild·schir·men Per·son·lig Pun·tua·ción pun·tua·ción Pun·tua·cio·nes Be·wer·tun·gen Be·wer·tungs·an·zeige Éva·lua·tions per·sön·li·che Ein·stel·lun·gen per·son·nelle pa·ra·mètres frem·gangen Fort·schritt Fort·schritts Ab·zeichen pro·gres·sion'.split(' ').map(brokenWord);
// (a function, as the list above is made with it)
function brokenWord(word: string): [RegExp, string] {
  return [new RegExp(`${word.replace(/·/g, '')}(?![a-zà-ÿ])`, 'g'), word.replace(/·/g, SHY)];
}

/** the text with soft hyphens in its long words, for the eyes only */
export const softHyphens = (text: string): string => LONG_WORDS.reduce((t, [word, broken]) => t.replace(word, broken), text);
/** the same for the line under a switch (src/ui/Toggle.tsx) */
export const switchHyphens = (text: string): string => SWITCH_WORDS.reduce((t, [word, broken]) => t.replace(word, broken), softHyphens(text));

/** a dot between two parts of a line stays with the part before it, so where the line breaks there, the next one never begins with a dot */
export const heldDots = (text: string): string => text.replace(/ · /g, '\u00a0· ');

/*
 * A heading on a zoomed phone.
 *
 * A 320 px phone at 200% is 160 px across, and a page's column there 120:
 * a heading's size steps down under 360 px (the pages' STYLE in
 * learnPages.ts; a dialog's title in src/ui/styles.css), and still the
 * words below are wider than the line at the size the heading has there,
 * in a wide typeface (DejaVu Sans). Left alone, the browser cuts such a
 * word wherever the line ends ("Rectan" / "gle"). In a heading, and only
 * there, each gets soft hyphens where it may break: at a syllable, or
 * between the parts of a compound. A word is listed as it is written in a
 * heading, in each of its forms; one not listed is left whole. The browser
 * test of the headings (tests/e2e/headings.spec.ts) reads every page and
 * dialog at 160 px and names the word to add here when a new heading
 * brings one.
 *
 * A soft hyphen is a place the line may break whenever it runs out, and a
 * heading should break a word only when the word is wider than the whole
 * line. So in a heading each word with soft hyphens stands in a box of
 * its own (LONG_WORD, an inline block no wider than the line): one that
 * fits a line goes to the next line whole, as a word without soft hyphens
 * does, and one that does not breaks inside its box, at a hyphen.
 */
const HEADING_WORDS = `
  al·ter·nat·ing can·di·dates com·pat·i·ble dif·fi·culty in·ter·sec·tions mis·cel·la·neous rect·an·gle sky·scraper
  squirm·bag tech·niques un·der·neath unique·ness

  be·rø·rings·skjerm del·mengder delings·lenker ekspert·opp·gaver farge·leg·ging for·hånds·ver·sjon gjen·kjen·ning gjen·nom·gått
  grunn·leg·gende hev·dende inn·stil·lin·ger instal·le·ring jule·kalender jule·kalen·deren kan·di·da·ter
  kom·pa·ti·bel løsnings·stien maskin·kon·trol·lert nett·leseren ny·be·gyn·ner rekke·følgen skrive·moduser
  løse·tek·nik·ke·nes søke·rekke·følgen
  sudoku·løser sudoku·løserne sudoku·løsing tek·nik·kene utklipps·tavlen

  auto·má·ti·ca·mente blo·quea·dos ca·len·da·rio can·di·da·tos com·pa·ti·bles com·pro·barlo con·ser·var di·fi·cul·tad
  ins·ta·la·ción in·ter·sec·cio·nes na·ve·ga·dor porta·pa·peles prin·ci·piante rec·tán·gulo re·cla·mante
  reco·no·ci·miento re·sol·ve·dor sub·con·jun·tos

  ad·vents·ka·len·der ad·vents·ka·len·ders be·wer·tung be·wer·tun·gen be·wer·tungs·sei·te durch·ein·an·der
  ad·vents·tür·chen be·wer·tungs·weg in·ter·net·ver·bin·dung lö·sungs·tech·ni·ken
  on·line·spie·len such·rei·hen·fol·ge ta·ges·su·do·kus
  ein·ga·be·mo·di ein·stel·lun·gen grund·le·gen·de her·vor·he·bun·gen im·por·tie·ren lö·sungs·stra·te·gi·en
  rück·mel·dun·gen schnitt·men·gen schwie·rig·keit stan·dard·mä·ßig touch·screen un·ter·grup·pen un·ter·men·gen
  un·ter·schei·den vor·ab·ver·si·on wie·der·er·ken·nen zu·sam·men·hän·gen zwi·schen·ab·la·ge

  auf·be·wahrt ein·deu·tig·keit funk·ti·o·niert ge·sperr·ter ge·sperr·tes grund·la·gen hin·ein·pas·sen
  kan·di·da·ten kom·pa·ti·ble lö·sungs·weg rei·hen·fol·ge ver·spre·chen ver·steck·ter ver·steck·tes
  samm·lung wie·der·her·stel·len zif·fern·tas·ten

  ap·pli·ca·tion ar·ti·cu·lent au·to·ma·ti·que·ment com·men·cez con·fi·den·tia·li·té en·traî·ne·ment
  ins·tal·la·tion na·vi·ga·teur pa·ra·mètres qua·dru·plet ré·cla·ma·tion re·com·men·cer re·con·nais·sance si·gna·le·ments
  sau·ve·gar·der sta·tis·ti·ques sur·bril·lance ver·rouil·lée ver·rouil·lés you·tu·beurs
`;

/** each heading word in small letters, and after how many of its letters it may break */
const HEADING_BREAKS = new Map(
  HEADING_WORDS.split(/\s+/)
    .filter(Boolean)
    .map((word): [string, number[]] => {
      const parts = word.split('·');
      const at: number[] = [];
      parts.slice(0, -1).reduce((n, part) => (at.push(n + part.length), n + part.length), 0);
      return [parts.join(''), at];
    })
);

/** the class of the box a heading's long word stands in (the pages' STYLE, src/ui/styles.css) */
export const LONG_WORD = 'lw';

/**
 * A heading's text with soft hyphens, for the eyes only: in the long words
 * every text gets them in (softHyphens), and in the words a big heading
 * cannot hold on a zoomed phone. A word is matched whole, whatever its
 * capitals
 */
export function headingHyphens(text: string): string {
  return softHyphens(text).replace(/[\p{L}\u00AD]+/gu, (word) => {
    const at = HEADING_BREAKS.get(word.toLowerCase());
    if (!at) return word;
    let out = '';
    let from = 0;
    for (const k of at) {
      out += word.slice(from, k) + SHY;
      from = k;
    }
    return out + word.slice(from);
  });
}

/**
 * A heading's text in pieces: each word that got soft hyphens, with what
 * stands against it (a comma, a quotation mark) and without the part of a
 * compound before a hard hyphen, apart from the rest, for a box of its own
 */
export function headingPieces(text: string): { text: string; long: boolean }[] {
  const shown = headingHyphens(text);
  const pieces: { text: string; long: boolean }[] = [];
  let at = 0;
  for (const m of shown.matchAll(/[^\s-]*\u00AD[^\s-]*/g)) {
    if (m.index! > at) pieces.push({ text: shown.slice(at, m.index), long: false });
    pieces.push({ text: m[0], long: true });
    at = m.index! + m[0].length;
  }
  if (at < shown.length) pieces.push({ text: shown.slice(at), long: false });
  return pieces;
}

/** the same as a piece of a page's HTML: the text of a heading, already escaped, its long words each in its box */
export const headingHtml = (text: string): string =>
  headingPieces(text)
    .map((p) => (p.long ? `<span class="${LONG_WORD}">${p.text}</span>` : p.text))
    .join('');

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
 * plain words, in an aria-label. In a heading (h1 to h3; `heading`, for
 * what a heading holds) the words a big heading cannot hold on a zoomed
 * phone get them too, and each word with soft hyphens its box
 * (headingHtml).
 */
export function softHyphensInHtml(html: string, heading = false): string {
  return html.replace(
    /<(script|style|svg|textarea|select|title)\b[\s\S]*?<\/\1>|<a\b([^>]*)>([\s\S]*?)<\/a>|<(h[123])\b([^>]*)>([\s\S]*?)<\/\4>|<[^>]*>|[^<]+/g,
    (whole, raw: string | undefined, attrs: string | undefined, inner: string | undefined, h: string | undefined, hAttrs: string | undefined, hInner: string | undefined) => {
      if (raw) return whole;
      if (inner !== undefined && attrs !== undefined) {
        const shown = softHyphensInHtml(inner, heading);
        if (shown === inner || /\baria-label=/.test(attrs)) return `<a${attrs}>${shown}</a>`;
        const name = withoutTags(inner).replace(/\s+/g, ' ').trim().replace(/"/g, '&quot;');
        return `<a${attrs} aria-label="${name}">${shown}</a>`;
      }
      if (h && hInner !== undefined) return `<${h}${hAttrs ?? ''}>${softHyphensInHtml(hInner, true)}</${h}>`;
      return whole.startsWith('<') ? whole : heading ? headingHtml(whole) : softHyphens(whole);
    }
  );
}

/**
 * A control's name for screen readers when its visible words get soft
 * hyphens: the plain words, for its aria-label; none when they get none,
 * so the control is named by its text as usual
 */
export const nameIfBroken = (text: string): string | undefined => (softHyphens(text) === text ? undefined : text);
