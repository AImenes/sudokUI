/**
 * How the private dashboard (admin.ts) is laid out, since 1 December 2026,
 * when the owner found it hard to read on his phone and his Mac: the
 * page's style, in light and dark; the key numbers as tiles; a section per
 * subject with an anchor the contents at the top link to; the long "how
 * this is counted" notes folded into a closed <details> under a one-line
 * summary; and the long reference tables each in a <details> of their own.
 *
 * Presentation only: nothing here counts, reads or asks anything. No
 * script, no font and nothing from another host; the page reads in full
 * without script, as a <details> opens by itself.
 */

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** a table with its heading and its notes: a short line to keep in view, and the long explanation to fold away */
export interface Block {
  title: string;
  /** the table (or tables), as HTML */
  body: string;
  /** one short line of context, kept in view, as HTML */
  note?: string;
  /** the long explanation, as HTML: folded into a closed <details> */
  about?: string | string[];
  /** the explanation's one-line summary; "How this is counted" by default */
  aboutTitle?: string;
  /** its query or read failed, and the body says so: the block stays in the open, so the warning is seen */
  failed?: boolean;
}

/** ISO dates kept whole, never broken at their hyphens: in escaped text, each 2026-11-30 in a span that does not wrap */
export const keepDates = (html: string) => html.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '<span class="nw">$&</span>');

/**
 * A cue above a table wider than the screen, as no scrollbar shows on a
 * phone or a Mac until one scrolls: shown on a small phone from 5 columns
 * (to 340 px, or 380 px for a table inside a closed box, which has less
 * room), on a phone from 6, on a narrow window from 8, and everywhere
 * from 13; the stylesheet hides it elsewhere, where the table fits
 */
export const cue = (columns: number, inBox = false) =>
  columns >= 5
    ? `    <p class="swipe c${columns >= 13 ? 13 : columns >= 8 ? 8 : columns >= 6 ? 6 : 5}${inBox ? ' box' : ''}" aria-hidden="true">More columns to the right &rarr;</p>\n`
    : '';

/** a table's columns, from its header row's HTML */
export const columnsOf = (head: string) => (head.match(/<th[\s>]/g) ?? []).length;

/** a long explanation, folded away: a closed <details> with a one-line summary, the text as it was inside */
export const about = (paragraphs: string | string[], summary = 'How this is counted') =>
  `    <details class="about"><summary>${esc(summary)}</summary>\n${[paragraphs]
    .flat()
    .map((p) => `      <p class="meta">${p}</p>`)
    .join('\n')}\n    </details>`;

/** a block in the open: its heading, its short line, its table, its folded explanation */
export const block = (b: Block) =>
  [`    <h3>${esc(b.title)}</h3>`, b.note ? `    <p class="meta">${b.note}</p>` : '', b.body, b.about ? about(b.about, b.aboutTitle) : ''].filter(Boolean).join('\n');

/** a long reference table, closed until a click: the summary says what is inside; one whose read failed stays in the open, its warning in view */
export const refBlock = (b: Block, inside: string) =>
  b.failed
    ? block(b)
    : [
        `    <details class="ref"><summary><h3>${esc(b.title)}</h3><span class="hint">${esc(inside)}</span></summary>`,
        b.note ? `    <p class="meta">${b.note}</p>` : '',
        b.body,
        b.about ? about(b.about, b.aboutTitle) : '',
        '    </details>'
      ]
        .filter(Boolean)
        .join('\n');

/** a tile: a label, a large number, and small print under it */
export const tile = (label: string, value: string, ...notes: string[]) =>
  `      <div><dt>${esc(label)}</dt><dd>${value}</dd>${notes
    .filter(Boolean)
    .map((n) => `<small>${keepDates(esc(n))}</small>`)
    .join('')}</div>`;

/** tiles side by side, as many to a row as fit */
export const tiles = (items: string[], kind = '') => `    <dl class="tiles${kind ? ` ${kind}` : ''}">\n${items.join('\n')}\n    </dl>`;

/** a section of the page, with the anchor the contents link to */
export const section = (id: string, html: string) => `  <section id="${id}">\n${html}\n  </section>`;

/** the contents at the top: a link to each section on the page */
export const contents = (links: [id: string, label: string][]) =>
  `  <nav class="toc" aria-label="Contents">${links.map(([id, label]) => `<a href="#${id}">${esc(label)}</a>`).join('')}</nav>`;

/**
 * The page's style: light by default and dark where the device asks for
 * it, the system's own font, tiles that sit two to a row on a phone, and
 * tables that scroll sideways in their own box, never the page. On a
 * phone (520 px and less) the header is short, the contents run in one
 * row that scrolls sideways, header cells wrap so more columns fit, the
 * charts' labels are drawn larger, and the long tables scroll with the
 * page rather than in a box of their own; on a touch screen a summary is
 * a finger's height
 */
export const STYLE = `
:root{color-scheme:light dark;--bg:#f5f6fa;--panel:#fff;--ink:#1c1f2a;--muted:#5d6477;--line:#dde1ea;--stripe:#f4f6fa;--head:#eceff5;--accent:#2a62c9;--soft:#e7eefb;--chart:#2a62c9;--chart2:#7d8598;--today:#2a62c9;--good:#1b7343;--warn:#9a5400}
@media (prefers-color-scheme:dark){:root{--bg:#14161f;--panel:#1b1e2a;--ink:#e8eaf2;--muted:#a0a6b8;--line:#2c3142;--stripe:#202433;--head:#252a3b;--accent:#8ab6f7;--soft:#26304a;--chart:#8ab6f7;--chart2:#9aa0b3;--today:#8ab6f7;--good:#72d39c;--warn:#f0b35a}}
*{box-sizing:border-box}
html{background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-text-size-adjust:100%}
body{max-width:1040px;margin:0 auto;padding:16px 16px 72px;background:var(--bg)}
h1{font-size:23px;line-height:1.25;margin:4px 0 6px}
h2{font-size:21px;line-height:1.3;margin:0 0 10px;padding-top:14px;border-top:2px solid var(--line)}
h3{font-size:16.5px;line-height:1.35;margin:26px 0 8px}
section{margin-top:36px;scroll-margin-top:8px}
p{max-width:72ch;margin:8px 0}
a{color:var(--accent)}
.nw{white-space:nowrap}
.meta{color:var(--muted);font-size:14px}
.lead{font-size:15px;margin:0 0 10px}
.lead strong{font-variant-numeric:tabular-nums}
.verdict{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--good);border-radius:10px;padding:9px 13px;margin:8px 0 12px;font-size:15px;line-height:1.45;max-width:none;font-variant-numeric:tabular-nums}
.verdict strong{color:var(--good)}
.verdict.behind{border-left-color:var(--warn)}
.verdict.behind strong{color:var(--warn)}
.sofar{margin:8px 0 2px}
.toc{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}
.toc a{display:inline-block;padding:6px 12px;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink);text-decoration:none;font-size:14px;white-space:nowrap}
.toc a:hover{border-color:var(--accent);color:var(--accent)}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;margin:8px 0 4px}
.tiles>div{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:11px 13px 12px;min-width:0}
.tiles dt{color:var(--muted);font-size:13px;line-height:1.3}
.tiles dd{margin:4px 0 2px;font-size:29px;font-weight:650;line-height:1.1;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.tiles small{display:block;color:var(--muted);font-size:12.5px;line-height:1.4;margin-top:4px;overflow-wrap:anywhere}
.tiles.now>div{border-left:4px solid var(--today)}
.tiles.now small.was{color:var(--ink);font-variant-numeric:tabular-nums}
.wide{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:8px 0;border:1px solid var(--line);border-radius:10px;background:var(--panel);width:fit-content;max-width:100%}
.ref .wide{max-height:75vh;overflow:auto}
.swipe{display:none;margin:8px 0 -4px;color:var(--muted);font-size:13px;text-align:right;max-width:none}
.swipe.c13{display:block}
@media (max-width:940px){.swipe.c8{display:block}}
@media (max-width:700px){.swipe.c6{display:block}}
@media (max-width:340px){.swipe.c5{display:block}}
@media (max-width:380px){.swipe.c5.box{display:block}}
table{border-collapse:separate;border-spacing:0;font-size:14px;font-variant-numeric:tabular-nums}
td,th{padding:6px 12px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--line);background:var(--panel)}
th{background:var(--head);font-weight:600;font-size:13px;line-height:1.3;position:sticky;top:0;z-index:1;vertical-align:bottom}
td:first-child,th:first-child{text-align:left;position:sticky;left:0;z-index:1}
th:first-child{z-index:2}
table.labels td:first-child{white-space:normal;min-width:12em}
tbody tr:nth-child(even) td{background:var(--stripe)}
tbody tr:last-child td{border-bottom:0}
tbody tr:hover td{background:var(--soft)}
tr.today td{color:var(--muted);font-style:italic}
svg{display:block;width:100%;max-width:640px;height:auto;margin:8px 0}
svg .line{stroke:var(--chart)}svg .goal{stroke:var(--chart2)}svg .grid{stroke:var(--line)}svg .label{fill:var(--muted)}svg .end{fill:var(--chart)}
details{margin:10px 0}
summary{cursor:pointer;list-style:none;color:var(--accent);font-size:14px;padding:3px 0}
summary::-webkit-details-marker{display:none}
summary::before{content:'\\25B8';display:inline-block;width:1.1em;transition:transform .15s}
details[open]>summary::before{transform:rotate(90deg)}
details.about>p{margin:6px 0 6px 1.1em}
details.ref{border:1px solid var(--line);border-radius:12px;background:var(--panel);padding:10px 14px;margin:12px 0}
details.ref>summary{color:var(--ink)}
details.ref>summary h3{display:inline;margin:0;font-size:16.5px}
details.ref>summary .hint{display:block;color:var(--muted);font-size:13.5px;margin:2px 0 0 1.25em}
details.ref[open]>summary{margin-bottom:6px}
.reading{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 14px;margin:8px 0;font-size:14px;max-width:none}
button{font:inherit;font-size:15px;color:var(--ink);background:var(--head);border:1px solid var(--line);border-radius:8px;padding:7px 13px;cursor:pointer}
button:hover{border-color:var(--accent)}
pre{white-space:pre-wrap;word-break:break-word;font-size:12px}
textarea{display:block;width:100%;margin:8px 0;padding:8px 10px;font:12.5px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:8px;resize:vertical}
.copy{display:flex;flex-wrap:wrap;align-items:center;gap:2px 14px;margin:10px 0 0}
.copy details{margin:0}
.copy details[open]{flex-basis:100%}
.copy .meta:empty{display:none}
@media (pointer:coarse){summary{padding:8px 0}textarea{font-size:16px}}
@media (max-width:520px){html{font-size:15px}h1{font-size:19px;margin:0 0 4px}h2{font-size:19.5px;padding-top:10px}h3{margin:20px 0 8px}header .meta{font-size:12.5px;margin:4px 0}.lead{font-size:14.5px}.tiles{grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}.tiles dd{font-size:26px}.toc{flex-wrap:nowrap;overflow-x:auto;gap:6px;margin:10px -16px 0;padding:0 16px 2px;scrollbar-width:none}.toc::-webkit-scrollbar{display:none}.toc a{flex:none;padding:4px 10px;font-size:13.5px}section{margin-top:18px}td,th{padding:6px 6px}th{white-space:normal;min-width:3em}details.ref{padding:10px 8px}table.labels td:first-child{min-width:8em}.ref .wide{max-height:none}svg .label{font-size:21px}svg .end{font-size:23px}}
`.trim();
