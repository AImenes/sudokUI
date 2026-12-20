/**
 * The whole dashboard as text (7 December 2026, at the owner's asking: "a
 * textual copy-paste of the entire thing", to paste into a conversation
 * with an assistant that reads the numbers with him). At the top of
 * /admin (admin.ts, renderAdmin): a button that copies it, and a closed
 * box holding it in a read-only text field, to select by hand where the
 * clipboard fails, as it can on a phone.
 *
 * Made on the server, from the page's own HTML, once the page is built:
 * the text walks everything the page holds, the tables inside closed
 * boxes too, so a section added to the page later is in it without anyone
 * remembering to add it; an element this does not know is read as its
 * text. Made on the server rather than by a script in the browser so the
 * text is in the page as sent, to read with no script at all, and so the
 * tests read exactly what the owner pastes (tests/adminText.test.ts).
 *
 * Compact Markdown, for a reader that is a language model: the first line
 * says what and when; a section is "## Heading", a table's title "###"; a
 * tile is "- Label: value (the line under it)"; a table is a Markdown
 * table with its header row, unpadded, a column that is 0 or — on every
 * row of a long one named instead of shown; a chart is its own
 * description, never drawn (its numbers are in the tables). Left out: the
 * buttons, the contents line, the "More columns to the right" cues, what
 * the page marks no-text (a repeat of what the text says elsewhere), and
 * the long "How … is counted" notes, which the last line says once.
 *
 * It costs the Worker about 2 ms of CPU a load, warm, over the page's
 * 60 KB (a regular expression's pass and one walk of the tree); /admin
 * alone pays it. Should /admin ever answer Cloudflare's error 1102 (CPU
 * time exceeded), the same walk can run in the browser over the page's
 * DOM instead.
 */
import { esc } from './adminHtml';

/** what the first line says: when the page was made, in UTC and in Oslo, and the Worker's build */
export interface TextHead {
  /** 2026-12-07 10:00 UTC */
  generatedAt: string;
  /** 11:00 in Oslo */
  oslo: string;
  build: string;
}

/** the last line: what was left out, once */
export const LEFT_OUT = 'Explanations of how each number is counted are left out; they are on the page.';

// ---- reading the page's HTML ----------------------------------------------------------

interface El {
  tag: string;
  /** its attributes as written, read only for the few this needs (attr) */
  raw: string;
  /** left out of the text, with all inside it (leftOut) */
  out: boolean;
  children: Node[];
}
type Node = El | string;

/** elements with no end tag */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
/** elements whose text is not markup, and not read */
const RAW = new Set(['script', 'style', 'textarea', 'title']);
/** elements left out whatever their class: the scripts and styles, the text field, the buttons, the contents line, the page's title and heading (the first line says them); a chart's own <title> is read */
const LEFT_OUT_TAGS = new Set(['script', 'style', 'textarea', 'button', 'nav', 'h1', 'head', 'template']);

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', rarr: '→', larr: '←', ndash: '–', mdash: '—', hellip: '…', middot: '·', times: '×', minus: '−' };

/** a text's character references read */
export const decode = (s: string) =>
  s.indexOf('&') < 0
    ? s
    : s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
        e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITIES[e.toLowerCase()] ?? m)
      );

/** the attributes this reads, each by a pattern of its own */
const ATTRS = {
  role: /(?:^|\s)role\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i,
  class: /(?:^|\s)class\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i,
  'aria-label': /(?:^|\s)aria-label\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i,
  colspan: /(?:^|\s)colspan\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i
};
/** one attribute's value, its characters read; '' when it has none */
function attr(el: El, name: keyof typeof ATTRS): string {
  const m = ATTRS[name].exec(el.raw);
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? '') : '';
}

/** the class that keeps an element out of the text: for a repeat of what the text says elsewhere */
export const NO_TEXT = 'no-text';

/**
 * What the text leaves out: the tags above, the "more columns" cues, the
 * long notes, and what the page marks no-text, a repeat of what the text
 * says elsewhere (the header's time, which the first line says; the
 * launch log's row, the reading line above it again as a table row)
 */
function leftOut(el: El): boolean {
  if (LEFT_OUT_TAGS.has(el.tag)) return true;
  if (!el.raw) return false;
  const classes = attr(el, 'class').split(/\s+/);
  return classes.includes('swipe') || classes.includes(NO_TEXT) || (el.tag === 'details' && classes.includes('about'));
}

/** the HTML as a tree: tolerant of what the page never writes (an end tag with no start is let be, an element left open is closed by its parent's end) */
export function parse(html: string): El {
  const root: El = { tag: '#root', raw: '', out: false, children: [] };
  const stack: El[] = [root];
  // a comment or a doctype; an end tag; a start tag, its attributes (a quoted value may hold a >); text; a lone <
  const re = /<!--[\s\S]*?-->|<![^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|[^<]+|</g;
  let lower: string | null = null;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const top = stack[stack.length - 1];
    if (m[1]) {
      const tag = m[1].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag !== tag) continue;
        stack.length = i;
        break;
      }
    } else if (m[2]) {
      const raw = m[3] ?? '';
      const selfClosing = raw.endsWith('/');
      const el: El = { tag: m[2].toLowerCase(), raw: selfClosing ? raw.slice(0, -1) : raw, out: false, children: [] };
      el.out = leftOut(el);
      top.children.push(el);
      if (RAW.has(el.tag)) {
        // its text runs to its own end tag, whatever is in it
        lower ??= html.toLowerCase();
        const end = lower.indexOf(`</${el.tag}`, re.lastIndex);
        const stop = end < 0 ? html.length : end;
        el.children.push(html.slice(re.lastIndex, stop));
        const close = end < 0 ? -1 : html.indexOf('>', end);
        re.lastIndex = close < 0 ? html.length : close + 1;
      } else if (!selfClosing && !VOID.has(el.tag)) stack.push(el);
    } else if (!m[0].startsWith('<!')) top.children.push(m[0]);
  }
  return root;
}

const isEl = (n: Node): n is El => typeof n !== 'string';

/** an element's text on one line, white space as single spaces, as textContent reads it but for what is left out */
function inline(n: Node): string {
  if (typeof n === 'string') return decode(n);
  if (n.out) return '';
  if (n.tag === 'br') return ' ';
  if (n.tag === 'svg') return chart(n);
  const kids = n.children;
  if (kids.length === 1) return inline(kids[0]);
  let text = '';
  for (const k of kids) text += inline(k);
  return text;
}
/** white space in a run as single spaces, none at its ends */
const tidy = (text: string) => (/^\s|\s$|\s\s|[\t\n\r\f]/.test(text) ? text.replace(/\s+/g, ' ').trim() : text);
const line = (n: Node) => tidy(inline(n));

/** every element below, in order, that passes the test, not looking inside one that does */
function find(el: El, test: (e: El) => boolean): El[] {
  const out: El[] = [];
  for (const c of el.children) {
    if (!isEl(c) || c.out) continue;
    if (test(c)) out.push(c);
    else out.push(...find(c, test));
  }
  return out;
}

/**
 * A chart: what it says it shows, its aria-label, which on this page names
 * the numbers drawn on it with what each is (the axis ticks drawn alone say
 * nothing of their role); a chart with none, the words drawn on it
 */
function chart(svg: El): string {
  const what = tidy(attr(svg, 'aria-label'));
  if (what) return `Chart: ${what}`;
  const labels = find(svg, (e) => e.tag === 'text' || e.tag === 'title' || e.tag === 'desc')
    .map(line)
    .filter(Boolean);
  return labels.length ? `Chart: ${labels.join('; ')}` : 'Chart';
}

/** a cell that says nothing happened */
const NOTHING = new Set(['0', '—']);
/** a table of this many rows or more leaves out a column that says nothing on every row */
const QUIET_FROM = 10;

/**
 * A table as Markdown: its header row, a rule, its rows; a cell over
 * several columns takes them, the rest empty, and a | or \ in a cell is
 * escaped with a \, so the cell reads as written. A column that is 0 or — on
 * every row of a long table (the advent doors still to come) is left out,
 * and named in `quiet`, so nothing is lost
 */
function table(el: El): { lines: string[]; quiet: string[] } {
  const rows: string[][] = [];
  for (const tr of find(el, (e) => e.tag === 'tr')) {
    const cells: string[] = [];
    for (const c of tr.children) {
      if (typeof c === 'string' || (c.tag !== 'td' && c.tag !== 'th')) continue;
      const text = line(c);
      cells.push(text.replace(/[\\|]/g, '\\$&'));
      const span = c.raw ? Math.min(50, Number(attr(c, 'colspan')) || 1) : 1;
      for (let i = 1; i < span; i++) cells.push('');
    }
    rows.push(cells);
  }
  if (!rows.length) return { lines: [], quiet: [] };
  const width = Math.max(...rows.map((r) => r.length));
  const full = rows.map((cells) => [...cells, ...Array.from({ length: width - cells.length }, () => '')]);
  const [head, ...body] = full;
  const quiet = new Set(
    body.length < QUIET_FROM ? [] : head.flatMap((name, i) => (i > 0 && name && body.every((r) => NOTHING.has(r[i])) ? [i] : []))
  );
  const row = (cells: string[]) => `|${cells.filter((_, i) => !quiet.has(i)).join('|')}|`;
  return {
    lines: [row(head), `|${Array.from({ length: width - quiet.size }, () => '-').join('|')}|`, ...body.map(row)],
    quiet: [...quiet].map((i) => head[i])
  };
}

/** a tile: "- Label: value (the lines under it)" */
function tileLine(div: El): string {
  const kids = div.children.filter(isEl);
  const label = kids.filter((k) => k.tag === 'dt').map(line).join(' ');
  const value = kids.filter((k) => k.tag === 'dd').map(line).join(' ');
  const under = kids.filter((k) => k.tag !== 'dt' && k.tag !== 'dd').map(line).filter(Boolean);
  return `- ${[label, value].filter(Boolean).join(': ')}${under.length ? ` (${under.join('; ')})` : ''}`;
}

/** the inline elements, which join the text around them into one line */
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'kbd', 'label', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'br', 'wbr', 'del', 'ins']);

/** a block of the text: a heading, a line, a list of tiles or items, a table */
interface Block {
  kind: 'heading' | 'line' | 'list' | 'table';
  lines: string[];
}

/** the page below an element as blocks, in order */
function blocks(el: El, out: Block[]): void {
  let run = '';
  const push = (kind: Block['kind'], lines: string[]) => {
    if (lines.length) out.push({ kind, lines });
  };
  const flush = () => {
    const text = tidy(run);
    if (text) push('line', [text]);
    run = '';
  };
  for (const c of el.children) {
    if (!isEl(c)) {
      run += decode(c);
      continue;
    }
    if (c.out) continue;
    if (INLINE.has(c.tag)) {
      run += inline(c);
      continue;
    }
    flush();
    const level = /^h([2-6])$/.exec(c.tag);
    if (level) {
      const text = line(c);
      if (text) push('heading', [`${'#'.repeat(Number(level[1]))} ${text}`]);
    } else if (c.tag === 'table') {
      const t = table(c);
      push('table', t.lines);
      if (t.quiet.length) push('line', [`Left out, 0 or — on every row: ${t.quiet.join(', ')}.`]);
    } else if (c.tag === 'dl') {
      // tiles, each a <div> of its label, its number and the lines under it
      const items = c.children.filter(isEl).filter((k) => k.tag === 'div');
      push('list', (items.length ? items.map(tileLine) : [`- ${line(c)}`]).filter((l) => l.length > 2));
    } else if (c.tag === 'ul' || c.tag === 'ol') {
      push('list', c.children.filter(isEl).filter((k) => k.tag === 'li').map((li) => `- ${line(li)}`).filter((l) => l.length > 2));
    } else if (c.tag === 'svg' || (c.tag === 'div' && attr(c, 'role') === 'img')) {
      push('line', [chart(c)]);
    } else if (c.tag === 'label') {
      push('line', [line(c)]);
    } else if (c.tag === 'summary') {
      // a box's summary: a heading in it stays a heading, the rest is a line
      blocks(c, out);
    } else if (c.tag === 'p' || c.tag === 'pre' || c.tag === 'blockquote' || c.tag === 'figcaption' || c.tag === 'caption' || c.tag === 'dt' || c.tag === 'dd') {
      const text = line(c);
      if (text) push('line', [text]);
    } else blocks(c, out);
  }
  flush();
}

/**
 * The page as text: the first line, the page's blocks in order, and the
 * line that says the long notes are left out. `html` is the page, or its
 * body: anything in <head> is left out
 */
export function pageText(html: string, head: TextHead): string {
  const out: Block[] = [];
  blocks(parse(html), out);
  const lines = [`sudokUI /admin, generated ${head.generatedAt} (${head.oslo}), build ${head.build}`];
  let previous: Block['kind'] = 'line';
  for (const b of out) {
    // a blank line before a heading and around a table, so the Markdown reads as such; none between lines and lists
    if (b.kind === 'heading' || b.kind === 'table' || previous === 'table') lines.push('');
    lines.push(...b.lines);
    previous = b.kind;
  }
  lines.push('', LEFT_OUT);
  return lines.join('\n');
}

/**
 * The text at the top of the page, on one line: the button that copies
 * it, and the closed box with the text field to select it by hand, which
 * takes a line of its own when open. The script follows
 * the launch log's reading's (adminGoal.ts): the clipboard, else a text
 * field and the browser's copy command; and if that fails too, it opens
 * the box and selects the text for a copy by hand
 */
export function pageTextBlock(text: string): string {
  return `    <div class="copy"><button type="button" id="copy-page">Copy the whole page as text</button><span id="copy-page-said" class="meta" role="status"></span>
    <details id="page-text-box"><summary>The whole page as text, to select by hand (${Math.round(new TextEncoder().encode(text).length / 100) / 10} KB)</summary>
    <textarea id="page-text" readonly rows="14" spellcheck="false" aria-label="The whole page as text">${esc(text)}</textarea>
    </details></div>
    <script>
      document.getElementById('copy-page').addEventListener('click', function () {
        var area = document.getElementById('page-text');
        var text = area.value;
        var said = document.getElementById('copy-page-said');
        var copied = 'Copied: ' + text.length.toLocaleString('en-GB') + ' characters.';
        function byHand() {
          document.getElementById('page-text-box').open = true;
          area.focus();
          area.select();
          area.setSelectionRange(0, text.length);
          said.textContent = 'Could not copy: the text is open below and selected, to copy by hand.';
        }
        function fallback() {
          var temp = document.createElement('textarea');
          temp.value = text;
          document.body.appendChild(temp);
          temp.select();
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (e) {}
          temp.remove();
          if (ok) said.textContent = copied;
          else byHand();
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { said.textContent = copied; }, fallback);
        else fallback();
      });
    </script>
`;
}
