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

/** Keep the report and diagnostics self-contained, including the charts. */
export const STYLE = `
:root{
  color-scheme:light dark;
  --bg:#f6f5ef;--panel:#fffefa;--ink:#222621;--muted:#60645e;--line:#dcded4;
  --stripe:#f8f8f2;--head:#eeefe8;--accent:#855708;--soft:#f6edda;--chart:#b77b16;
  --chart2:#969f97;--good:#2c694b;--warn:#934921;--today:var(--accent)
}
@media (prefers-color-scheme:dark){
  :root{
    --bg:#202220;--panel:#292c29;--ink:#f0efe8;--muted:#b4baaf;--line:#40443e;
    --stripe:#2d302d;--head:#343832;--accent:#f2c776;--soft:#3b362b;--chart:#e9bf70;
    --chart2:#727c77;--good:#abd6b0;--warn:#f3b693
  }
}
*{box-sizing:border-box}
html{background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-text-size-adjust:100%;scroll-padding-top:62px}
body{max-width:1104px;margin:0 auto;padding:12px 24px 72px;font-variant-numeric:tabular-nums}
a{color:var(--accent);text-underline-offset:3px}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
h1,h2,h3{line-height:1.25;letter-spacing:-.025em;text-wrap:balance}
h1{font-size:23px;margin:0}
h2{font-size:25px;margin:0 0 12px}
h3{font-size:17px;margin:26px 0 10px}
section{margin-top:38px;border-top:1px solid var(--line);padding-top:26px}
p{max-width:78ch;margin:8px 0}
header{display:flex;justify-content:space-between;align-items:center;gap:4px 16px;flex-wrap:wrap}
header h1{display:flex;align-items:center;letter-spacing:-.045em}
header h1 span{font-weight:500;font-size:17px;color:var(--muted);border-left:1px solid var(--line);padding-left:14px;margin-left:14px;letter-spacing:-.015em}
header h1 svg{width:40px;height:40px;margin:0 5px 0 -6px}
.tools{margin:0}
.tools[open]{flex-basis:100%;min-width:0;padding-bottom:10px}
.tools>summary{display:flex;align-items:center;justify-content:center;gap:9px;border-radius:9px;background:var(--panel);border:1px solid var(--line);color:var(--ink);padding:8px 14px;font-weight:550;font-size:14px;min-height:40px;width:fit-content}
.tools>summary::before{display:none}
.tools>summary::after{content:'';width:6px;height:6px;border:solid var(--muted);border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg)}
.tools[open]>summary::after{transform:translateY(2px) rotate(225deg)}
.tools>summary:hover{border-color:var(--accent)}
.tools>summary{flex-shrink:0}
.toc{display:flex;gap:0 6px;border-bottom:1px solid var(--line);background:var(--bg);margin:8px 0 0;position:sticky;top:0;z-index:4}
.toc a{min-width:0;padding:12px 14px;display:grid;place-items:center;text-decoration:none;font-size:14px;font-weight:550;color:var(--muted);text-align:center;border-bottom:2px solid transparent}
.toc a:hover{color:var(--ink);background:var(--panel)}
.toc a:focus-visible{outline-offset:-3px}
.toc a:first-child{padding-left:4px}

${['overview','today','week','goal','christmas','sources','play','tables'].map(id => `body:has(#${id}:target) .toc a[href="#${id}"]`).join(',\n')}{color:var(--accent);border-bottom-color:currentColor}
.nw{white-space:nowrap}
.meta{color:var(--muted);font-size:14px}
.lead{font-size:15px;margin:0 0 12px;color:var(--muted)}
.lead strong{color:var(--ink)}
.verdict{background:var(--panel);border:1px solid var(--line);border-left:3px solid var(--good);border-radius:9px;padding:12px 16px;margin:12px 0 16px;font-size:15px;max-width:none}
.verdict strong{color:var(--good)}
.verdict.behind{border-left-color:var(--warn)}
.verdict.behind strong{color:var(--warn)}
.sofar{margin:8px 0 2px}
.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;margin:10px 0 8px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.tiles:has(>div:nth-child(9):last-child),.tiles:has(>div:nth-child(3):last-child){grid-template-columns:repeat(3,minmax(0,1fr))}
.tiles:has(>div:nth-child(2):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}
.tiles>div{background:var(--panel);padding:15px 18px 17px;min-width:0;overflow-wrap:anywhere}
.tiles>div:only-child{grid-column:1/-1}
.tiles dt{color:var(--muted);font-size:14px;line-height:1.35;font-weight:550}
.tiles dd{margin:6px 0 5px;font-size:28px;font-weight:620;line-height:1.1;letter-spacing:-.035em}
@supports(grid-template-rows:subgrid){
 .tiles>div{display:grid;grid-template-rows:subgrid;grid-row:span 5;align-items:start}
}
.tiles small{display:block;color:var(--muted);font-size:13px;line-height:1.4;margin-top:4px}
.tiles.now dd{color:var(--accent)}
.tiles.now small.was{color:var(--ink)}
.wide{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:12px 0;border:1px solid var(--line);border-radius:10px;background:var(--panel);max-width:100%}
.ref .wide{max-height:75vh;overflow:auto}
.ruler{display:inline-block;vertical-align:middle;height:6px;width:clamp(65px,12vw,150px);background:var(--line);border-radius:3px;overflow:hidden;margin-left:18px}
.ruler i{display:block;height:100%;background:var(--chart)}
.coverage{font-size:14px;line-height:1.5;border-left:2px solid var(--chart);padding:3px 12px}
.focus-table td:first-child{white-space:normal}
.focus-table th{min-width:0}
.levels-table small,.rating-pairs small,.rating-twos small{display:block;font-size:12px;font-weight:400;color:var(--muted)}
.rating-pairs tbody td:nth-last-child(-n+3),.rating-twos tbody td:nth-child(2){font-weight:600}
.rating-pairs td,.rating-twos td{vertical-align:top}
.rating-twos td{white-space:normal}
.rating-twos td:nth-child(2) small{white-space:nowrap}
.rating-twos tbody th{position:static}
@media(max-width:450px){
  :is(.rating-pairs,.rating-twos) table{font-size:13px}
  :is(.rating-pairs,.rating-twos) table :is(td,th){padding:8px 4px;min-width:0}
  .levels-table small,.rating-pairs small,.rating-twos small{font-size:11px}
}
.wide:has(table.labels) th:not(:first-child){min-width:6em}
.wide th{max-width:20em;text-wrap:balance}
.wide:has(th:nth-child(8)) th{min-width:5em}
.wide:has(th:nth-child(15)) th{min-width:3.4em}
.wide tr:has(>td[colspan]) td{white-space:normal}
.swipe{display:none;margin:8px 0 -4px;color:var(--muted);font-size:13px;text-align:right;max-width:none}
.swipe.c13{display:block}
@media (max-width:940px){.swipe.c8{display:block}}
@media (max-width:700px){.swipe.c6{display:block}}
@media (max-width:340px){.swipe.c5{display:block}}
@media (max-width:380px){.swipe.c5.box{display:block}}
table{width:100%;border-collapse:separate;border-spacing:0;font-size:14px;font-variant-numeric:tabular-nums}
td,th{padding:9px 12px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--line);background:var(--panel)}
th{white-space:normal;background:var(--head);font-weight:600;font-size:13px;line-height:1.3;position:sticky;top:0;z-index:1;vertical-align:bottom}
td:first-child,th:first-child{text-align:left;position:sticky;left:0;z-index:1}
th:first-child{z-index:2}
table.labels td:first-child{white-space:normal;min-width:12em;max-width:34ch}
td.links,th.links{text-align:left;white-space:normal}
.links div+div{margin-top:6px}
.pick{overflow-wrap:anywhere;-webkit-user-select:all;user-select:all}
tbody tr:nth-child(even) td{background:var(--stripe)}
tbody tr:last-child td{border-bottom:0}
tbody tr:hover td{background:var(--soft)}
tr.today td{color:var(--muted);font-style:italic}
svg{display:block;width:100%;max-width:780px;height:auto;margin:18px auto}
svg .line{stroke:var(--chart)}svg .goal{stroke:var(--chart2)}svg .grid{stroke:var(--line)}svg .label{fill:var(--muted)}svg .end{fill:var(--chart)}
details{margin:10px 0}
summary{cursor:pointer;list-style:none;color:var(--accent);font-size:14px;padding:8px 0}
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
button{font:inherit;font-size:15px;color:var(--ink);background:var(--head);border:1px solid var(--line);border-radius:8px;padding:9px 13px;cursor:pointer}
button:hover{border-color:var(--accent)}
pre{white-space:pre-wrap;word-break:break-word;font-size:12px}
textarea{display:block;width:100%;margin:8px 0;padding:8px 10px;font:12.5px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:8px;resize:vertical}
.copy{display:flex;flex-wrap:wrap;align-items:center;gap:2px 14px;margin:10px 0 0}
.copy details{margin:0}
.copy details[open]{flex-basis:100%}
.copy .meta:empty{display:none}
@media (pointer:coarse){summary{padding:8px 0}textarea{font-size:16px}}
/* A pair of bars for each weekday, sharing one zero baseline and scale. */
#overview{margin:0;padding-top:24px;border:0}
.period{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px;margin-bottom:16px}
.period h2,.period p{margin:0}
.period p{color:var(--muted);font-size:14px}
.comparison{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:0;min-width:0;padding:0;border:1px solid var(--line);border-radius:14px;background:var(--panel);overflow:hidden;position:relative}
.comparison input,.comparison legend{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap}
.comparison label{padding:16px 22px;cursor:pointer;border-bottom:1px solid var(--line);overflow-wrap:anywhere}
.comparison label+input+label{border-left:1px solid var(--line)}
.comparison label:hover{background:var(--stripe)}
.comparison label span,.comparison label small{display:block;color:var(--muted);font-size:14px;line-height:1.4}
.comparison label span{font-weight:600}
.comparison label strong{font-size:clamp(25px,3.1vw,34px);letter-spacing:-.04em;font-weight:620;line-height:1.4}
.comparison label b{font-size:14px;font-weight:550;margin-left:5px;white-space:nowrap;color:var(--muted)}
.comparison label small{font-size:13px}
.comparison input:checked+label{background:var(--soft);box-shadow:inset 0 3px var(--accent)}
.comparison input:checked+label span::after{content:'✓' / '';font-size:12px;margin-left:6px}
.comparison input:checked+label :is(span,b){color:var(--accent)}
.comparison input:focus-visible+label{outline:2px solid var(--accent);outline-offset:-4px}
.metric-panel{display:none;grid-column:1/-1;grid-template-columns:1.25fr 1fr;gap:22px 32px;padding:22px 24px 0;min-width:0}
${['starts','finishes','landings','ratings'].map(id=>`#metric-${id}:checked~#panel-${id}`).join(',\n')}{display:grid}
.plot,.mix{min-width:0;align-self:center}
.mix{overflow:auto}
.mix thead th,.mix tr td{padding:8px 7px;position:static;background:transparent;white-space:normal}
.mix tbody tr td{background:transparent}
.mix tbody tr:hover td{background:var(--stripe)}
.mix th{color:var(--muted);font-weight:500}
.mix th:first-child,.mix td:first-child{padding-left:0}
.mix th:last-child,.mix td:last-child{padding-right:0}
.mix td:nth-child(2){font-weight:650}
.mix td:nth-child(3){color:var(--muted)}
.keys{display:flex;align-items:center;gap:20px;color:var(--muted);font-size:13px}
.keys span{display:flex;align-items:center;gap:7px}
.keys span:before{content:"";display:block;width:10px;height:10px;border-radius:2px;background:var(--chart2)}
.keys span:first-child:before{background:var(--chart)}
.bars{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));margin-top:14px;text-align:center;font-size:13px;line-height:1.35}
.bars span{font-weight:650;color:var(--accent)}
.bars>div{overflow-wrap:anywhere}
.bars b,.bars small{display:block;font-size:inherit;font-weight:500}
.bars small{color:var(--muted);margin-top:2px;font-size:12px}
.pair{height:102px;display:flex;align-items:end;justify-content:center;gap:3px;border-bottom:1px solid var(--line);margin:6px 0;background:linear-gradient(transparent calc(50% - .5px),var(--line) calc(50% - .5px) calc(50% + .5px),transparent calc(50% + .5px))}
.pair i{display:block;width:24%;max-width:20px;background:var(--chart2);border-radius:3px 3px 0 0}
.pair i+i{background:var(--chart)}
.takeaway{grid-column:1/-1;border-top:1px solid var(--line);padding:14px 0 16px;line-height:1.5}
.takeaway p{max-width:none;margin:0;font-size:14px}
.takeaway p+p{margin-top:4px;font-size:13px;color:var(--muted)}
.takeaway strong{font-weight:600}
@media(max-width:900px){
 .toc{justify-content:space-between;gap:0}
 .toc a{padding-inline:6px}
 .tiles>div{padding:13px}
 .comparison label{padding:12px 14px}
 .metric-panel{padding:17px 16px 0;gap:15px 20px;grid-template-columns:1fr 1fr}
 .mix th,.mix td{font-size:13px}
}
@media(max-width:740px){
 html{scroll-padding-top:96px}
 body{padding:10px 16px 60px}
 header h1{font-size:21px}
 header h1 span{font-size:15px;padding-left:10px;margin-left:10px}
 header h1 svg{width:34px;height:34px}
 .tools>summary{font-size:13px;padding:8px 11px}
 .toc{display:grid;grid-template-columns:repeat(4,1fr);padding:4px 0}
 .toc a,.toc a:first-child{padding:7px 2px;font-size:13px;line-height:1.15;min-height:40px}
 .tiles,.tiles:has(>div:nth-child(9):last-child),.tiles:has(>div:nth-child(3):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}
 .tiles>div:nth-child(odd):last-child{grid-column:1/-1}
 .metric-panel{grid-template-columns:minmax(0,1fr)}
 .comparison{grid-template-columns:repeat(2,minmax(0,1fr))}
 .comparison label:nth-of-type(3){border-left:0}
 .mix thead th,.mix tr td{padding-block:6px}
 .pair{height:80px}
 .bars{margin-top:9px}
 .takeaway{padding:10px 0 13px}
 .period{margin-bottom:12px}
 .tools .meta{font-size:13px}
 .ruler{display:block;margin:4px 0 0 auto;width:46px;height:4px}
 .focus-table td,.focus-table th{padding:8px 5px;font-size:13px}
 h2{font-size:22px}
 section{margin-top:24px;padding-top:20px}
}
@media(max-width:520px){
 html{font-size:15px}
 h1{font-size:19px;margin:0 0 4px}
 h3{margin:21px 0 8px}
 .period{display:block}
 .period p{font-size:13px;margin-top:4px}
 #overview{padding-top:16px}
 .comparison label{padding:10px 14px}
 .comparison label :is(span,b){font-size:13px}
 .comparison label small{font-size:12px}
 .lead,.takeaway p{font-size:14px}
 .tiles dt{font-size:13px}
 .tiles dd{font-size:25px}
 .tiles small{font-size:12.5px}
 td,th{padding:8px 6px;font-size:13px}
 th{white-space:normal;min-width:3em;font-size:12px}
 details.ref{padding:10px}
 table.labels td:first-child{min-width:8em}
 .ref .wide{max-height:none}
 svg .label{font-size:21px}
 svg .end{font-size:23px}
}
@media(max-width:370px){
 body{padding-inline:10px}
 header{column-gap:5px}
 .tools>summary{padding:7px 9px;font-size:12px;gap:6px}
 header h1{font-size:18px}
 header h1 span{font-size:13px}
 header h1 svg{width:31px;height:31px}
 .toc a{font-size:12px}
 .comparison label,.metric-panel,.tiles>div{padding-inline:10px}
 .mix thead th,.mix tr td{font-size:12px;padding-inline:3px}
 .focus-table td,.focus-table th{font-size:12px;padding-inline:4px}
 .platform-table :is(th,td):first-child{white-space:normal}
 .platform-table .ruler{width:34px}
 .pair{height:65px}
 .bars{font-size:12px}
}
/* Quick links to the report's busiest questions. All figures also
   appear in the regular tables (including the script-free export). */
.jump-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--line);border-radius:12px;overflow:hidden;margin-top:12px;background:var(--panel)}
.jump-strip a{position:relative;display:grid;gap:2px;grid-template-rows:subgrid;grid-row:span 3;color:var(--ink);padding:14px 18px 16px;text-decoration:none;overflow-wrap:anywhere}
.jump-strip a+a{border-left:1px solid var(--line)}
.jump-strip a::after{content:'↓';position:absolute;inset:13px 15px auto auto;color:var(--accent);font-size:15px}
.jump-strip a:hover,.jump-strip a:focus-visible{background:var(--soft);outline-offset:-3px}
.jump-strip a span{font-size:14px;font-weight:600;line-height:1.32;color:var(--muted);padding-right:15px}
.jump-strip a strong{font-size:24px;letter-spacing:-.04em;line-height:1.3}
.jump-strip a small,.report-card p,.report-card small,.video-summary span{font-size:13px;color:var(--muted);line-height:1.45}
.report-card{border:1px solid var(--line);border-radius:12px;padding:18px 22px;background:var(--panel);min-width:0;overflow-wrap:anywhere}
.report-card :is(h3,h4){font-size:17px;letter-spacing:-.02em;line-height:1.25;margin:0 0 4px}
.report-card p{margin:0;max-width:none}
.rating-link{display:inline-block;margin:10px 0 -5px;padding:6px 0;font-size:14px;text-underline-offset:3px}
.report-card ul{list-style:none;padding:0;margin:0}
.choice-summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.choice-summary>.meta{grid-column:1/-1;margin:0}
.choice-summary h4{margin-top:20px;padding-top:16px;border-top:1px solid var(--line)}
.report-card .proportions{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:14px;margin-top:12px}
.report-card .proportions:has(.measure){grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) auto auto}
.proportions li{display:grid;grid-template-columns:subgrid;align-items:center;grid-column:1/-1;font-size:14px;line-height:1.26;padding:6px 0}
.proportions :is(b,small){text-align:right}
.proportions+p{margin-top:12px}
.measure{display:block;height:6px;background:var(--stripe);box-shadow:inset 0 0 0 1px var(--line);border-radius:4px}
.measure i{display:block;background:var(--chart);height:100%;border-radius:4px}
#preferences h4+ul i{background:var(--good)}
.video-summary{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:16px 30px;margin:14px 0}
.video-summary strong{display:block;font-size:28px;letter-spacing:-.035em}
.video-summary li{display:flex;gap:12px;align-items:baseline;justify-content:space-between;font-size:14px;padding:5px 0}
.video-summary li+li{border-top:1px solid var(--line)}
.video-summary li span{color:var(--ink);font-size:14px}
.intervals{margin-top:16px}
.intervals>div{display:grid;grid-template-columns:100px 1fr 60px 110px;align-items:center;gap:0 14px;text-align:right;font-size:14px;margin-top:13px}
.intervals b{text-align:left;font-weight:550}
.scale{position:relative;display:block;margin:0 6px;height:2px;background:var(--line)}
.scale::before{content:'';display:block;background:var(--chart2);position:absolute;left:50%;top:-6px;width:1px;height:14px}
.scale i{position:absolute;background:var(--chart);border-radius:4px;top:-2px;height:6px}
.scale .dot{width:12px;height:12px;top:-5px;margin-left:-6px;background:var(--ink);border-radius:50%;box-shadow:0 0 0 2px var(--panel)}
.intervals .axis{display:grid;grid-template-columns:1fr 1fr 1fr;margin:5px 198px 11px 114px;font-size:12px;color:var(--muted)}
.axis span:first-child{text-align:left}
.axis span:nth-child(2){text-align:center}
@supports not (grid-template-columns:subgrid){
 .report-card .proportions,.report-card .proportions:has(.measure){display:block}
 .proportions li{display:flex;gap:10px}
 .proportions li>span:first-child{flex:1}
 .measure{width:22%}
}
@media(max-width:960px){
 .report-card{padding:16px}
 .report-card .proportions{column-gap:9px}
 .jump-strip a{padding:12px}
 .jump-strip a::after{right:10px;top:10px}
}
@media(max-width:740px){
 .jump-strip{grid-template-columns:repeat(2,minmax(0,1fr))}
 .jump-strip a:nth-child(odd){border-left:none}
 .jump-strip a:nth-child(n+3){border-top:1px solid var(--line)}
 .jump-strip a span{font-size:13px}
 .jump-strip a strong{font-size:21px}
 .choice-summary,.video-summary{grid-template-columns:minmax(0,1fr)}
 .intervals>div{grid-template-columns:68px minmax(0,1fr) 80px;gap:1px 8px;margin-top:10px}
 .intervals small{grid-column:3;font-size:12px}
 .scale,.intervals b{grid-row:1/3}
 .scale{grid-column:2}
 .intervals .axis{margin:0 88px 10px 76px;gap:0;font-size:11px}
 .intervals .axis span:nth-child(2){display:none}
 .intervals .axis span:last-child{grid-column:3}
}
@media(max-width:370px){
 .jump-strip a,.report-card{padding:12px}
 .jump-strip a small{font-size:12px}
 .proportions li,.video-summary li span{font-size:13px}
 .report-card .proportions:has(.measure){grid-template-columns:minmax(0,1.65fr) minmax(0,1fr) auto auto}
}
@media(forced-colors:active){.scale i,.measure i{background:CanvasText;forced-color-adjust:none}.scale .dot{background:Highlight}}
@media(max-height:540px){.toc{position:static}html{scroll-padding-top:8px}}
@media(prefers-reduced-motion:reduce){summary::before{transition:none}}
@media(forced-colors:active){.comparison input:checked+label{outline:3px solid Highlight;outline-offset:-3px}.pair i{border-inline:4px solid GrayText}.pair i+i{border-color:CanvasText}}
`.trim();
