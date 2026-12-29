// Quick routes through the private report. These are views of the same
// queries and the same whole UTC days as the long tables, which stay in
// the text export. Do not infer a connection between a visit and a game.
import { esc } from './adminHtml';
import { num, change } from './adminInsights';
import { CHOSEN_DAYS, SHARE_FROM, choiceShare, type Choices } from './adminChosen';
import { type Youtube, VIDEO_LABELS, YOUTUBE_SPANS } from './adminYoutube';
import { CHOSEN_HOW, RATINGS_SHOWN, VIDEOS, type ChosenHow, type Video } from './telemetry';

const picks: Record<ChosenHow, string> = {
  level: 'By level', beginner: 'Beginner', nightmare: 'Nightmare', logo: 'S puzzles',
  aim: 'Aim for a rating', challenge: 'Challenge me', surprise: 'Surprise me',
  own: 'Typed, pasted or scanned', other: 'Other paths'
};

function known(c: Choices, period: 'week' | 'month') {
  const shown = RATINGS_SHOWN.reduce((n, k) => n + c.shown[k].all[period], 0);
  const personal = RATINGS_SHOWN.reduce((n, k) => n + c.shown[k].personal[period], 0);
  const chosen = CHOSEN_HOW.reduce((n, k) => n + c.chosen[k].begun[period], 0);
  return { shown, personal, chosen };
}

function shortcut(href: string, name: string, n: number | null, context: string) {
  return `<a href="#${href}"><span>${esc(name)}</span><strong>${n === null ? '—' : num(n)}</strong><small>${esc(context)}</small></a>`;
}

/** A zero from a well-formed sample and a missing answer mean different things. */
export function shortcuts(c: Choices | null | undefined, y: Youtube | null | undefined, end: string) {
  const links = [];
  if (c !== undefined) {
    const w = c && known(c, 'week');
    const where = w?.shown ? `of ${num(w.shown)} reported starts` : c ? 'No settings reported' : 'Data unavailable';
    links.push(
      shortcut('preferences', 'sudokUI selected', c && w?.shown ? c.shown.sudokui.all.week : null, where),
      shortcut('preferences', 'Personal rating on', w?.shown ? w.personal : null, where),
      shortcut('picks', 'Challenge me', c && w?.chosen ? c.chosen.challenge.begun.week : null,
        w?.chosen ? `of ${num(w.chosen)} known choices` : c ? 'No choices reported' : 'Data unavailable')
    );
  }
  if (y !== undefined) {
    const recent = y?.all.spans[0];
    const since = y && end >= y.since;
    const previous = recent?.before;
    const label = !y ? 'Data unavailable' : !since ? 'No coverage yet'
      : previous == null || !recent ? 'Comparison pending' : `${change(recent.now - previous)} vs prior week`;
    links.push(shortcut('youtube', 'YouTube visits', since && recent ? recent.now : null, label));
  }
  return links.length ? `<nav class="jump-strip" aria-label="Last seven whole days, jump to details">${links.join('')}</nav>` : '';
}

/** Show counts only until there are enough answers for the same share
 * that the reference table publishes. Never draw a tiny sample as a bar. */
function proportion(label: string, n: number, total: number) {
  const text = choiceShare(n, total);
  const enough = text !== '—';
  const pct = enough ? 100 * n / total : 0;
  const bar = enough ? `<span class="measure" aria-hidden="true"><i style="width:${pct.toFixed(2)}%"></i></span>` : '';
  return `<li><span>${esc(label)}</span>${bar}<b>${num(n)}</b>${enough ? `<small>${text}</small>` : ''}</li>`;
}

const base = (n: number, missing: number) => `<p>Last ${CHOSEN_DAYS} whole UTC days</p><p>${num(n)} reported · ${num(missing)} unknown${n < SHARE_FROM ? ` · Shares from ${SHARE_FROM} reports` : ''}</p>`;

export function preferences(c: Choices, today: string, comparison = false) {
  const { shown, personal, chosen } = known(c, 'month');
  const ways = CHOSEN_HOW.map(k => ({ label: picks[k], n: c.chosen[k].begun.month })).sort((a,b) => b.n - a.n);
  return `<div class="choice-summary no-text">
    ${choiceIntro(c, today)}
    <article id="preferences" class="report-card">
      <h3 class="panel-heading">Puzzle rating setting</h3>
      ${base(shown, c.shown[''].all.month)}
      <ul class="proportions">
        ${proportion('HoDoKu', c.shown.hodoku.all.month, shown)}
        ${proportion('sudokUI', c.shown.sudokui.all.month, shown)}
        ${proportion('Hidden', c.shown.hidden.all.month, shown)}
      </ul>
      <h4>Personal rating</h4>
      <ul class="proportions">${proportion('Enabled', personal, shown)}</ul>
      <p>Available with either puzzle rating. Personal scores and titles stay on the device.</p>
      ${comparison ? '<a class="rating-link" href="#rating-evidence">Compare puzzle ratings with solve times ↓</a>' : ''}
    </article>
    <article id="picks" class="report-card">
      <h3 class="panel-heading">How new puzzles started</h3>
      ${base(chosen, c.chosen[''].begun.month)}
      <ul class="proportions">${ways.map(w => proportion(w.label, w.n, chosen)).join('')}</ul>
    </article>
  </div>`;
}

function choiceIntro(c: Choices, today: string) {
  if (!c.since || c.since === today) return `<p class="meta">Waiting for a complete UTC day with reported choices. Older builds leave these fields blank.</p>`;
  const first = new Date(Date.parse(today + 'T00:00:00Z') - CHOSEN_DAYS * 86400000).toISOString().slice(0,10);
  return `<p class="meta">Each start records the settings at the first move or on opening a filled position. Shares exclude practice and unknown answers.${c.since > first ? ` First report ${esc(c.since)}.` : ''}</p>`;
}

/** Keep the first week's incomplete data clearly marked. The 7 and 28
 * day comparison rules live in youtubeOf. No percentage or click rate. */
export function videoSummary(y: Youtube, end: string) {
  if (end < y.since) return '';
  const first = new Date(Date.parse(end + 'T00:00:00Z') - (YOUTUBE_SPANS[0] - 1) * 86400000).toISOString().slice(0,10);
  const recent = y.all.spans[0];
  const period = first <= y.since ? `Since ${esc(y.since)} · partial week` : 'Last 7 whole UTC days';
  const videos = y.rows.filter(r => (VIDEOS as readonly string[]).includes(r.video));
  const tagged = videos.reduce((sum,r) => sum + r.spans[0].now, 0);
  const lines = videos.map(r => `<li><span>${esc(VIDEO_LABELS[r.video as Video])}</span><b>${num(r.spans[0].now)}</b></li>`);
  return `<article class="video-summary report-card no-text">
    <div><span>${period}</span><strong>${num(recent.now)} ${recent.now === 1 ? 'visit' : 'visits'}</strong>
    <p>${num(tagged)} with a recognised video tag · ${num(recent.now - tagged)} without one</p>
    <p>Includes calendar visits.</p></div>
    <ul>${lines.join('')}</ul></article>`;
}
