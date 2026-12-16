/**
 * The engine's sentences in the player's language. Every sentence the
 * engine writes for people (hint descriptions, legend labels, link
 * sentences, the chain trainer's messages) is an English template tagged
 * `tr`:
 *
 *   tr`Full House: ${cellName(empty)} is the last empty cell in ${unit}, so it must be ${digit}.`
 *
 * With no translation loaded, `tr` is exactly the template literal, so the
 * English is what it always was. A translation table maps each template,
 * written with numbered holes,
 *
 *   "Full House: {0} is the last empty cell in {1}, so it must be {2}."
 *
 * to the same sentence in another language, whose holes may come in any
 * order. A template with no entry stays English, so nothing is ever blank.
 * Words that change with a value (a plural, "rows" or "columns") are
 * separate templates, chosen in the code, never pieces glued together, so
 * every language can build the sentence its own way.
 *
 * The engine never imports a translation: the app registers the chosen
 * language's table (src/content/locales/engine.<lang>.ts), and the worker,
 * whose sentences nobody reads, stays English. Cell names (r1c1) and
 * digits are the same in every language.
 */
export type EngineTable = Record<string, string>;

let table: EngineTable | null = null;
let current = 'en';
const missed = new Set<string>();
const keys = new WeakMap<TemplateStringsArray, string>();

/** a template's key: its text with the holes numbered {0}, {1}, ... */
export function templateKey(strings: readonly string[]): string {
  let key = strings[0];
  for (let i = 1; i < strings.length; i++) key += `{${i - 1}}` + strings[i];
  return key;
}

/** the language the engine writes in from now on; null or 'en' is English */
export function setEngineText(lang: string, t: EngineTable | null): void {
  current = t && lang !== 'en' ? lang : 'en';
  table = current === 'en' ? null : t;
}

/**
 * French names a house with its article (la ligne 3, la colonne 5, le bloc
 * 5: the three are not of one gender, as rad, kolonne and boks are, or
 * fila, columna and caja), and a sentence puts de or à before it; French
 * then joins the preposition to a masculine article: du bloc 5, au bloc 5,
 * des blocs, aux blocs. Only the house words are joined, so "de le placer"
 * (de and a pronoun) is left alone.
 */
export function contract(s: string): string {
  return s
    .replace(/(^|[^\p{L}])([Dd])e le bloc(?!\p{L})/gu, (_, p: string, d: string) => `${p}${d}u bloc`)
    .replace(/(^|[^\p{L}])([Dd])e les blocs(?!\p{L})/gu, (_, p: string, d: string) => `${p}${d}es blocs`)
    .replace(/(^|[^\p{L}])([Àà]) le bloc(?!\p{L})/gu, (_, p: string, a: string) => `${p}${a === 'À' ? 'A' : 'a'}u bloc`)
    .replace(/(^|[^\p{L}])([Àà]) les blocs(?!\p{L})/gu, (_, p: string, a: string) => `${p}${a === 'À' ? 'A' : 'a'}ux blocs`);
}

/** the language the engine is writing in */
export const engineLang = () => current;

/** templates asked for in another language that have no translation (for the coverage tools) */
export const missedTemplates = () => [...missed];

/** An engine sentence: the English template, or its translation. */
export function tr(strings: TemplateStringsArray, ...values: unknown[]): string {
  if (table) {
    let key = keys.get(strings);
    if (key === undefined) {
      key = templateKey(strings);
      keys.set(strings, key);
    }
    const t = table[key];
    if (t !== undefined) {
      const s = t.replace(/\{(\d+)\}/g, (_, i: string) => String(values[Number(i)]));
      return current === 'fr' ? contract(s) : s;
    }
    missed.add(key);
  }
  let s = strings[0];
  for (let i = 1; i < strings.length; i++) s += String(values[i - 1]) + strings[i];
  return s;
}

/** items joined by the language's "and": "1 and 2", "1 and 2 and 3" */
export function joinAnd(items: readonly (string | number)[]): string {
  if (!items.length) return '';
  return items.map(String).reduce((a, b) => tr`${a} and ${b}`);
}

/**
 * Clauses of one sentence, joined as the language sets off a semicolon:
 * "5 is removed from r1c1; 3 is removed from r2c2"; French puts a narrow
 * no-break space before it
 */
export function joinClauses(items: readonly string[]): string {
  if (!items.length) return '';
  return items.reduce((a, b) => tr`${a}; ${b}`);
}

/** a label and what it labels: "place: the 5 of r1c1"; French "placer : ..." */
export function labelled(items: readonly string[]): string {
  if (!items.length) return '';
  return items.reduce((a, b) => tr`${a}: ${b}`);
}

/** a list the way prose writes it: "1", "1 and 2", "1, 2 and 3" */
export function listAnd(items: readonly (string | number)[]): string {
  if (items.length < 2) return items.join('');
  return tr`${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * A digit with the article a sentence puts before it, where a set "holds a
 * 5" and "holds an 8": English writes "an" before 8, the one digit said
 * with a vowel, and "a" before the others; Norwegian writes "en" and
 * Spanish "un" before every digit. Two templates chosen in the code, as a
 * plural is, and put into a sentence's hole as `unitName` is.
 */
export function aDigit(d: number): string {
  return d === 8 ? tr`an ${d}` : tr`a ${d}`;
}

/**
 * A count of cells as a sentence writes it beside the digits they hold,
 * in a word, so the count never reads as one of them ("the only two cells
 * of column 8 where 2 and 8 can go"): two, three or four, the sizes of a
 * subset. None of the three languages bends these words to the noun after
 * them (to, tre, fire; dos, tres, cuatro), so the word goes into a hole as
 * `unitName` does; any other count stays a numeral.
 */
export function countWord(n: number): string {
  if (n === 2) return tr`two`;
  if (n === 3) return tr`three`;
  if (n === 4) return tr`four`;
  return String(n);
}

/**
 * A house by its index in UNITS (rows 0-8, columns 9-17, boxes 18-26):
 * "row 3", "column 5", "box 9". Every language but French writes it
 * without an article (rad 3, fila 3, Zeile 3), so the sentence around it
 * supplies one if it needs it; in Spanish all three are feminine (la fila,
 * la columna, la caja). French writes it with its own article (la ligne 3,
 * le bloc 5), since the three differ in gender, and `contract` joins it to
 * a de or à before it.
 */
export function unitName(u: number): string {
  if (u < 9) return tr`row ${u + 1}`;
  if (u < 18) return tr`column ${u - 8}`;
  return tr`box ${u - 17}`;
}
