// Standalone offline prototype. No HTTP requests, database access or player data.
import { about, STYLE, tile, tiles } from '../../worker/adminHtml';
import { FIRST_PUZZLE } from '../../src/content/firstPuzzle';
import { LEVELS, type Level } from '../../src/engine/ratings';
import { boards, ExampleReport, minimum, type Row } from './model';

export function fixture(): Row[] {
  const report = new ExampleReport();
  let serial = 0;
  for (const b of boards) {
    const level = LEVELS.indexOf(b.level);
    const starts = (b.number * 17 + 15) % [36, 18, 12, 10, 8][level];
    const finishes = Math.floor(starts * (0.8 - level * 0.08));
    const eligible = Math.floor(finishes * (b.number % 3 === 0 ? 0.35 : 0.58));
    for (let i = 0; i < starts; i++)
      report.add(String(++serial), { id: b.id, event: 'start' });
    for (let i = 0; i < finishes; i++)
      report.add(String(++serial), { id: b.id, event: 'finish',
        ...(i < eligible ? { bucket: 12 + level * 30 + (b.number * 7 + i * 3) % 22 } : {}) });
  }
  return report.rows();
}

function mark() {
  const dots = [...FIRST_PUZZLE.puzzle].map((c, i) => c === '.' ? '' :
    `<rect x="${i % 9 * 5}" y="${Math.floor(i / 9) * 5}" width="4" height="4" rx="1"/>`);
  return `<svg viewBox="0 0 44 44" fill="currentColor" aria-hidden="true">${dots.join('')}</svg>`;
}

function duration(seconds: number) {
  if (seconds >= 86400) return '24h+';
  const pad = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds % 3600 / 60);
  return `${h ? h + ':' + pad(m) : m}:${pad(seconds % 60)}`;
}

function panel(level: Level, rows: Row[]) {
  const sum = (key: 'starts' | 'finishes' | 'eligible') => rows.reduce((a, b) => a + b[key], 0);
  const ready = rows.filter(b => b.median).length;
  const summary = tiles([
    tile('Starts', String(sum('starts'))),
    tile('Finishes', String(sum('finishes'))),
    tile('Eligible times', String(sum('eligible'))),
    tile('With a median', `${ready}<span> / ${rows.length}</span>`)
  ]);
  const body = rows.map(b => `<tr>
    <td><b>${String(b.number).padStart(2, '0')}</b><span class="mobile">${b.rating}</span></td>
    <td class="desktop">${b.rating}</td><td>${b.starts}</td><td>${b.finishes}</td>
    <td>${b.eligible}</td>
    <td>${b.median ? `<strong>${duration(b.median.seconds)}</strong><small>n = ${b.median.n}</small>` :
      '<span aria-label="Too few times">—</span>'}</td>
  </tr>`).join('');
  return `<div class="results ${level}" role="region" aria-label="${level} puzzles">
    ${summary}
    <p class="meta">Medians update in groups of ${minimum} eligible times.</p>
    <div class="wide" tabindex="0" role="region" aria-label="${level} results by puzzle">
    <table aria-label="${level} S puzzles">
      <thead><tr><th scope="col">Puzzle<span class="mobile">HoDoKu</span></th><th scope="col" class="desktop">HoDoKu</th>
        <th scope="col">Starts</th><th scope="col">Finishes</th><th scope="col">Eligible</th><th scope="col">Median</th></tr></thead>
      <tbody>${body}</tbody>
    </table></div></div>`;
}

const filters = LEVELS.map(l => `#level-${l}:checked ~ .${l} { display:block }`).join('\n');
const css = `
:root{--bg:#f6f5f1;--panel:#fffefa;--ink:#242621;--muted:#5e615b;--line:#d9dad3;--head:#edeee8;--stripe:#faf9f5;--accent:#805713;--soft:#f5ecd6}
@media(prefers-color-scheme:dark){:root{--bg:#202220;--panel:#292c29;--ink:#eeede6;--muted:#b7bcb4;--line:#424540;--head:#343733;--stripe:#2c2f2c;--accent:#e8c688;--soft:#3d392f}}
body{max-width:960px;padding-top:28px}
header{display:flex;align-items:center;gap:10px;padding-bottom:18px;border-bottom:1px solid var(--line)}
header svg{width:36px;margin:0;color:var(--accent)}
header b{letter-spacing:-.4px;font-size:18px}
header span{margin-left:auto;color:var(--accent);font-size:13px;font-weight:600}
h1{font-size:clamp(25px,4vw,32px);margin:22px 0 0;letter-spacing:-.04em}
.collection>summary{font-size:16px;color:var(--ink);font-weight:600;min-height:44px;display:flex;align-items:center}
.collection>summary::before{color:var(--accent)}
.collection>summary::before{width:12px;margin-right:7px;text-align:center}
.collection>summary span{margin-left:auto;color:var(--muted);font-size:13px;font-weight:400}
.collection .meta{margin:12px 0;line-height:1.45}
fieldset{border:0;padding:0;margin:0;min-width:0;display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
legend,input{position:absolute;width:1px;height:1px;opacity:0}
label{display:grid;place-items:center;font-weight:600;font-size:14px;min-height:44px;cursor:pointer;border-radius:9px;background:var(--panel);border:1px solid var(--line)}
input:focus-visible+label,summary:focus-visible,.wide:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
input:checked+label{background:var(--soft);color:var(--accent);border-color:var(--accent)}
label:hover{border-color:var(--accent)}
.results{display:none;min-width:0;grid-column:1/-1}
${filters}
.tiles{grid-template-columns:repeat(4,1fr);margin:12px 0;gap:8px}
.tiles dd span{font-size:17px;color:var(--muted);font-weight:400}
.tiles dd{font-size:26px;margin:6px 0 0}
.tiles>div:last-child dd,td strong{color:var(--accent)}
.wide{margin-top:0;width:100%;max-height:64vh}
table{width:100%}
td,th{padding:12px 16px}
th,td span,small{color:var(--muted)}
td small{font-size:12px;display:inline-block;min-width:64px;margin-left:10px}
td:last-child,th:last-child{width:24%}
.mobile{display:none}
@media(max-width:640px){
  body{padding:14px 12px 36px}
  header{gap:6px;padding-bottom:12px}
  header svg{width:28px}
  header b{font-size:16px}
  h1{margin-top:16px}
  .tiles{grid-template-columns:1fr 1fr}
  .tiles>div{padding:10px 12px}
  .tiles dd{font-size:22px}
  label{font-size:clamp(11px,3.15vw,14px)}
  .collection .meta{font-size:13px}
  .desktop{display:none}
  .mobile,td small{display:block;font-weight:400;font-size:12px;min-width:0;margin:0}
  td,th{padding:8px 5px;font-size:13px}
  th{font-size:12px}
  td:last-child,th:last-child{width:auto;padding-right:10px}
  td:first-child,th:first-child{padding-left:10px}
}
@media(max-width:370px){
  header .meta{display:none}
  fieldset{gap:2px}
  td,th{padding:8px 3px;font-size:12px}
  th{font-size:11px}
  .mobile,td small{font-size:11px}
}
@media(prefers-reduced-motion:reduce){summary::before{transition:none}}
`;

export function preview(rows: Row[] | null = fixture()) {
  const radios = LEVELS.map((l, i) => `<input type="radio" id="level-${l}" name="level" ${i ? '' : 'checked'}><label for="level-${l}">${l}</label>`).join('');
  const panels = rows && LEVELS.map(l => panel(l, rows.filter(b => b.level === l))).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>S puzzles · Admin preview | sudokUI</title><style>${STYLE}\n${css}</style></head>
  <body><header>${mark()}<b>sudokUI</b><div class="meta">/ Admin preview</div><span>Synthetic data</span></header>
  <main><h1>S puzzles</h1><p class="meta">1–31 January 2027 · UTC · Example only</p>
  ${about([
    'Starts count games with a move. Finishes include assisted solves and replays. These reports can overlap ordinary play counts. Keep the totals separate.',
    'Only the first attempt observed in the player’s browser qualifies for timing, and only without help. Each median uses 15-second intervals. Its sample size appears beside it. Times of a day or more count as 24h+.',
    'New players start on a random Easy puzzle. Players choose their other boards. These samples describe games and cannot rank players.'
  ])}
  <details open class="collection no-text"><summary>By difficulty<span>${boards.length} puzzles</span></summary>
  ${panels ? `<fieldset><legend>Difficulty</legend>${radios}${panels}</fieldset>` :
    '<p role="status">S puzzle results are unavailable.</p>'}</details></main></body></html>`;
}
