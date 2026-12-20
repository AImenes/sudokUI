/**
 * Reading the site's own HTML and SVG in the tests: its tags and its
 * elements found, or taken out to leave what a reader sees. One walk along
 * the string rather than a pattern in each test. A tag runs from a '<' to
 * the next '>', with something between, as the tests' patterns read it
 * before, and not as a browser does: a '<' or a '>' counts wherever it
 * stands, in the text, in a quoted value or in a comment, so a '>' in a
 * value ends the tag, a '<' in the text starts one, and a script written in
 * a value or a comment is read as a script. Outside their scripts' code the
 * site's pages hold none of these; a test that reads a page's tags with its
 * scripts left in reads a '<' in a script as starting a tag, and so checks
 * more. An element runs from its start tag to the first end tag of its name
 * after it, the name in any case and the end tag closed by its own '>', so
 * `</script >` and `<SCRIPT>` are found as a browser finds them. Where
 * these are used the site nests no element inside one of its own name; a
 * start tag with no end tag after it is no element, and is left as it is.
 */

/** an element: its name in lower case, its start tag, what it holds and all of it as written, and where all of it runs */
export interface Element {
  name: string;
  start: string;
  body: string;
  whole: string;
  from: number;
  to: number;
}

/** which elements: by the name, in lower case, and the start tag as written */
export type Which = (name: string, start: string) => boolean;

/** the elements of these names */
export const named =
  (...names: string[]): Which =>
  (name) =>
    names.includes(name);

/** a character that may follow '<' or '</' and the name in a tag of that name: white space, '/' or '>' */
const endsName = (c: string) => c === '/' || c === '>' || (c !== '' && c.trim() === '');

/** a start tag's name, in lower case; '' for an end tag, a comment, a doctype or a '<' that opens no tag */
function nameOf(start: string): string {
  const first = start.charAt(1).toLowerCase();
  if (first < 'a' || first > 'z') return '';
  let end = 2;
  while (end < start.length && !endsName(start[end])) end++;
  return start.slice(1, end).toLowerCase();
}

/** where each tag runs: a '<' to the next '>', with something between */
function tagSpans(html: string): [number, number][] {
  const spans: [number, number][] = [];
  let from = 0;
  for (;;) {
    const open = html.indexOf('<', from);
    if (open < 0) return spans;
    const close = html.indexOf('>', open + 1);
    if (close < 0) return spans;
    if (close === open + 1) {
      // "<>" is no tag
      from = close;
      continue;
    }
    spans.push([open, close + 1]);
    from = close + 1;
  }
}

/** where the first end tag of an element of this name starts, at or after `from`; -1 when there is none */
function endTagAt(html: string, name: string, from: number): number {
  const prefix = `</${name}`;
  for (let at = html.indexOf('<', from); at >= 0; at = html.indexOf('<', at + 1)) {
    if (html.slice(at, at + prefix.length).toLowerCase() === prefix && endsName(html.charAt(at + prefix.length))) return at;
  }
  return -1;
}

/** the text with each of these spans in turn replaced by `by` */
function cut(html: string, spans: [number, number][], by: string): string {
  let out = '';
  let at = 0;
  for (const [from, to] of spans) {
    out += html.slice(at, from) + by;
    at = to;
  }
  return out + html.slice(at);
}

/** every tag, in order: a '<' to the next '>' */
export const tagsOf = (html: string): string[] => tagSpans(html).map(([from, to]) => html.slice(from, to));

/** the text with every tag replaced by `by`: '<' to the next '>' */
export const withoutTags = (html: string, by = ''): string => cut(html, tagSpans(html), by);

/** Read a React text node or attribute once. Literal "&quot;" is rendered as "&amp;quot;". */
const reactEntities: Record<string, string> = { '&amp;': '&', '&quot;': '"', '&#x27;': "'", '&lt;': '<', '&gt;': '>' };
export const decodeReactText = (text: string): string =>
  text.replace(/&(?:amp|quot|#x27|lt|gt);/g, (entity) => reactEntities[entity]);

/** every element that `which` picks, in order, from its start tag to the end tag that closes it; none is looked for inside one found */
export function elementsOf(html: string, which: Which): Element[] {
  const found: Element[] = [];
  let from = 0;
  for (;;) {
    const open = html.indexOf('<', from);
    if (open < 0) return found;
    const close = html.indexOf('>', open + 1);
    if (close < 0) return found;
    const start = html.slice(open, close + 1);
    const name = nameOf(start);
    const end = name && which(name, start) ? endTagAt(html, name, close + 1) : -1;
    const last = end < 0 ? -1 : html.indexOf('>', end);
    if (last < 0) {
      from = open + 1;
      continue;
    }
    found.push({ name, start, body: html.slice(close + 1, end), whole: html.slice(open, last + 1), from: open, to: last + 1 });
    from = last + 1;
  }
}

/** the text with every element `which` picks, start tag to end tag, replaced by `by` */
export const withoutElements = (html: string, which: Which, by = ''): string =>
  cut(
    html,
    elementsOf(html, which).map((e): [number, number] => [e.from, e.to]),
    by
  );

/** every <script> element, in order */
export const scriptsOf = (html: string): Element[] => elementsOf(html, named('script'));

/** the text with every <script> element replaced by `by` */
export const withoutScripts = (html: string, by = ''): string => withoutElements(html, named('script'), by);
