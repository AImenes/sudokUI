/**
 * Side-by-side, complete UTC weeks from the same daily counts as /admin.
 * A start and a finish are independent events. Nothing links a landing,
 * rating check or solve to another event or to a particular player.
 */
import { esc } from './adminHtml';
import type { DayRow } from './adminModel';
import { MEDIAN_FROM, MORE_DAYS, TOP_VERSIONS, type MoreMetrics } from './adminMore';
import { LANDING_FROM, YOUTUBE_FROM, type LandingFrom } from './telemetry';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const date = (day: string) => new Date(day + 'T00:00:00Z');
const short = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
/** a UTC day with its year, 29 Dec 2026 */
export const dayInWords = (day: string) => `${short(date(day))} ${day.slice(0, 4)}`;
export const num = (n: number) => n.toLocaleString('en-GB');
/** how much more or less than before: +3, −3, 0 */
export const change = (delta: number) => (delta > 0 ? '+' : delta < 0 ? '−' : '') + num(Math.abs(delta));

type Count = (day: DayRow) => number;
interface Measure {
  id: string;
  name: string;
  count: Count;
  parts: [string, Count][];
  note: string;
}

const games = (field: 'startsBy' | 'completedBy'): Measure['parts'] => [
  ['New & import', d => d[field].new ?? 0],
  ['Daily', d => d[field].daily ?? 0],
  ['Shared', d => d[field].shared ?? 0],
  ['Advent', d => d[field].advent ?? 0]
];

const measures: Measure[] = [
  {
    id: 'starts', name: 'Starts', count: d => d.starts, parts: games('startsBy'),
    note: 'Games count from the first move or when a position opens with entries. Practice drills have their own totals below.'
  },
  {
    id: 'finishes', name: 'Finishes', count: d => d.completed, parts: games('completedBy'),
    note: 'Includes reported offline finishes. Games can start in one week and finish in another. Practice is separate.'
  },
  {
    id: 'landings', name: 'Landings', count: d => d.landings,
    parts: [
      ['Search', d => d.landingsFrom.search ?? 0],
      ['AI assistants', d => d.landingsFrom.ai ?? 0],
      ['No referrer', d => d.landingsFrom.none ?? 0]
    ],
    note: 'External visits to home and share pages. An app can open a link without naming the source.'
  },
  {
    id: 'ratings', name: 'Rating checks', count: d => d.pageChecks + d.ratingChecks,
    parts: [['Rating page', d => d.pageChecks], ['In the app', d => d.ratingChecks]],
    note: 'Each check counts when the rating appears. The data cannot tell us whether the puzzle was played.'
  }
];

function period(week: DayRow[]) {
  const from = date(week[0].day);
  const to = date(week[6].day);
  return `${from.getUTCMonth() === to.getUTCMonth() ? from.getUTCDate() : short(from)}–${short(to)}`;
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
function compare(current: DayRow[], prior: DayRow[], count: Count) {
  const now = sum(current.map(count));
  const before = sum(prior.map(count));
  return { now, before, delta: now - before };
}

/** daysOf supplies 30 consecutive whole days including zeroes, then today. */
function fullWeeks(days: DayRow[]) {
  const current = days.slice(-8, -1);
  const prior = days.slice(-15, -8);
  return prior.length === 7 ? { current, prior } : null;
}

export function compareWeeks(days: DayRow[]) {
  const weeks = fullWeeks(days);
  if (!weeks) return null;
  const { current, prior } = weeks;
  return {
    current: period(current),
    prior: period(prior),
    metrics: measures.map(m => {
      const totals = compare(current, prior, m.count);
      const parts = m.parts.map(([name, count]) => ({ name, ...compare(current, prior, count) }));
      // Older builds and previously unseen labels must still reconcile to the total.
      const now = totals.now - sum(parts.map(p => p.now));
      const before = totals.before - sum(parts.map(p => p.before));
      if (m.id === 'landings' || now || before) {
        parts.push({ name: 'Other / unknown', now, before, delta: now - before });
      }
      const pairs = current.map((d, i) => ({
        weekday: DAYS[date(d.day).getUTCDay()], now: m.count(d), before: m.count(prior[i])
      }));
      const higher = pairs.filter(p => p.now > p.before).length;
      const lower = pairs.filter(p => p.now < p.before).length;
      const doorCounts = m.id === 'starts' ? 'startsBy' : m.id === 'finishes' ? 'completedBy' : null;
      const doors = doorCounts && compare(current, prior, d => d[doorCounts].advent ?? 0);
      let detail = '';
      if (doors && (doors.now || doors.before)) {
        detail = `Outside Advent, ${num(totals.now - doors.now)} ${m.name.toLowerCase()} vs ${num(totals.before - doors.before)} previously.`;
      } else if (m.id === 'landings') {
        const home = compare(current, prior, d => d.landingsHome);
        detail = `Home pages had ${num(home.now)} visits vs ${num(home.before)} previously.`;
      }
      return { id: m.id, name: m.name, ...totals, pairs, parts, higher, lower, detail, note: m.note };
    })
  };
}

type Comparison = NonNullable<ReturnType<typeof compareWeeks>>;
type Metric = Comparison['metrics'][number];

function barChart(m: Metric, weeks: Comparison) {
  const max = Math.max(1, ...m.pairs.flatMap(p => [p.now, p.before]));
  const bar = (n: number) => `<i style="height:${(100 * n / max).toFixed(2)}%"></i>`;
  const days = m.pairs.map(p => `<div>
    <span>${num(p.now)}</span><div class="pair">${bar(p.before)}${bar(p.now)}</div>
    <b>${p.weekday}</b><small>${num(p.before)}</small>
  </div>`).join('');
  // The accessible description doubles as the exact series in the report text.
  const description = m.pairs.map(p => `${p.weekday} ${num(p.now)}/${num(p.before)}`).join(', ');
  return `<div class="plot">
    <div class="keys no-text" aria-hidden="true"><span>${weeks.current}</span><span>${weeks.prior}</span></div>
    <div class="series" role="img" aria-label="${m.name}, recent/previous. ${description}">
      <div class="bars no-text" aria-hidden="true">${days}</div>
    </div>
  </div>`;
}

function panel(m: Metric, weeks: Comparison) {
  const rows = m.parts.map(p => `<tr><td>${esc(p.name)}</td><td>${num(p.now)}</td><td>${num(p.before)}</td><td>${change(p.delta)}</td></tr>`).join('');
  const direction = m.delta < 0 ? 'lower' : 'higher';
  const count = m.delta < 0 ? m.lower : m.higher;
  const compare = m.now + m.before === 0 ? `No ${m.name.toLowerCase()} recorded in either week.`
    : m.delta === 0 ? `Both weeks had the same number of ${m.name.toLowerCase()}.`
    : `${m.name} were ${direction} than a week earlier on ${count === 7 ? 'all 7' : count + ' of 7'} days.`;
  return `<div class="metric-panel" id="panel-${m.id}" role="group" aria-label="${m.name} comparison">
    ${barChart(m, weeks)}
    <div class="mix">
      <table aria-label="${m.name} by category"><thead><tr><th>${m.name}</th><th>Recent</th><th>Prior</th><th>Change</th></tr></thead>
        <tbody>${rows}</tbody></table>
    </div>
    <div class="takeaway"><p><strong>${compare}</strong> ${m.now + m.before ? m.detail : ''}</p><p>${m.note}</p></div>
  </div>`;
}

/** Native radios work by touch and arrow keys, with no dashboard script. */
export function weekOverview(days: DayRow[], navigation = ''): string {
  const weeks = compareWeeks(days);
  if (!weeks) return '';
  const choices = weeks.metrics.map((m, i) => `<input type="radio" name="metric" id="metric-${m.id}" aria-controls="panel-${m.id}"${i === 0 ? ' checked' : ''}>
    <label for="metric-${m.id}"><span>${m.name}</span>
      <strong>${num(m.now)}</strong> <b>${change(m.delta)}</b>
      <small>Previous ${num(m.before)}</small>
    </label>`).join('\n');
  return `<section id="overview">
    <div class="period"><h2>Last 7 days</h2><p>${weeks.current} vs ${weeks.prior} · UTC</p></div>
    <fieldset class="comparison"><legend class="no-text">Select a measure to compare the same weekdays</legend>
    ${choices}
    ${weeks.metrics.map(m => panel(m, weeks)).join('\n')}
    </fieldset>
    ${navigation}
  </section>`;
}

const channel: Record<LandingFrom | '', string> = {
  none: 'No referrer', search: 'Search', ai: 'AI assistants', reddit: 'Reddit', enjoysudoku: 'Enjoy Sudoku',
  hackernews: 'Hacker News', facebook: 'Facebook', discord: 'Discord', youtube: 'YouTube', social: 'Social', chat: 'Chat',
  mail: 'Email', github: 'GitHub', sudoku: 'Sudoku sites', directory: 'Directories', fediverse: 'Fediverse',
  press: 'Press', poster: 'Posters', other: 'Other', '': 'Unrecorded'
};

/**
 * The UTC day YouTube got a word of its own: the day version 2.2.3 went
 * live (YOUTUBE_FROM), or the first day the rows hold the word, should that
 * be earlier. That day began under the old word, so only the days after it
 * can be set against each other
 */
export const youtubeSince = (firstSeen?: string) => (firstSeen && firstSeen < YOUTUBE_FROM ? firstSeen : YOUTUBE_FROM);

/** Until both weeks lie after that day, a rise of YouTube and a fall of Social may be only the new word: the line that says so, and from when it is over. */
function newWord(days: DayRow[], current: DayRow[], prior: DayRow[]) {
  const since = youtubeSince(days.find(d => (d.landingsFrom.youtube ?? 0) > 0)?.day);
  if (prior[0].day > since || current[6].day < since) return '';
  const clear = date(since);
  clear.setUTCDate(clear.getUTCDate() + 15);
  return `
    <p class="meta">YouTube was counted under Social until ${dayInWords(since)}. Before ${dayInWords(clear.toISOString().slice(0, 10))}, a change in either may be only the new word.</p>`;
}

/** Use the union of both weeks so a source that fell to zero is still visible. */
export function sourceComparison(days: DayRow[]) {
  const weeks = fullWeeks(days);
  if (!weeks) return '';
  const { current, prior } = weeks;
  const sources = [...LANDING_FROM, '' as const].map(key => {
    const visits = (d: DayRow) => d.landingsFrom[key] ?? 0;
    return { key, name: channel[key], ...compare(current, prior, visits), active: current.filter(d => visits(d) > 0).length };
  }).filter(s => s.now + s.before > 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.now - a.now || a.name.localeCompare(b.name));
  if (!sources.length) return '';
  const rows = sources.map(s => `<tr><td>${esc(s.name)}</td><td>${num(s.now)}</td><td>${num(s.before)}</td><td>${change(s.delta)}</td>
    <td>${s.active} / 7</td></tr>`).join('');
  return `<h3>Changes in traffic</h3>
    <p class="meta">${period(current)} vs ${period(prior)} · UTC. Biggest changes first. The Days column shows how many of the last seven days had a home or share page visit from each source.</p>${sources.some(s => s.key === 'youtube' || s.key === 'social') ? newWord(days, current, prior) : ''}
    <div class="wide focus-table"><table>
      <thead><tr><th>Source</th><th>Recent</th><th>Prior</th><th>Change</th><th>Days</th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
}

/** A drill can be successful without the grid ever being solved. */
export function practiceActivity(days: DayRow[]) {
  const weeks = fullWeeks(days);
  if (!weeks) return '';
  const { current, prior } = weeks;
  const row = (label: string, count: Count) => {
    const { now, before } = compare(current, prior, count);
    return `<tr><td>${label}</td><td>${num(now)}</td><td>${num(before)}</td><td>${num(count(days[days.length - 1]))}</td></tr>`;
  };
  return `<h3 id="practice">Practice boards</h3>
    <p class="meta">${period(current)} vs ${period(prior)} · UTC. Today is shown separately.</p>
    <div class="wide focus-table"><table>
      <thead><tr><th>Activity</th><th>Recent</th><th>Prior</th><th>Today</th></tr></thead>
      <tbody>
        ${row('First moves', d => d.startsBy.practice ?? 0)}
        ${row('Grids solved', d => d.completedBy.practice ?? 0)}
      </tbody></table></div>
    <p class="meta">A board counts when the player makes a first move. Finding the technique and moving on can be a successful drill without a solved grid. Board opens and technique finds stay on the device.</p>`;
}

function meter(value: number, total: number) {
  const width = total > 0 ? (100 * value / total).toFixed(1) : '0';
  return `<span class="ruler" aria-hidden="true"><i style="width:${width}%"></i></span>`;
}

/** The level query includes practice, which starts part-way through a puzzle.
 * Subtract only counts from this same query, including the help denominator. */
export function levelFocus({ levels, newLevels, practice, times }: Pick<MoreMetrics, 'levels' | 'newLevels' | 'practice' | 'times'>) {
  if (!levels || !practice) return ''; // The failed query is reported with its table.
  const regular = levels.map(l => {
    const drill = practice.find(p => p.level === l.level)!;
    return {
      level: l.level, starts: l.begun - drill.begun, finishes: l.solved - drill.solved,
      helped: l.helped - drill.helped, known: l.said - drill.said
    };
  });
  const table = (rows: typeof regular, label: string) => {
    const starts = sum(rows.map(l => l.starts));
    return `<div class="wide focus-table levels-table"><table aria-label="${esc(label)}">
      <thead><tr><th>Level</th><th>Starts</th><th>Finishes</th><th>No help</th></tr></thead>
      <tbody>${rows.map(l => {
        const alone = l.known - l.helped;
        const share = l.known >= 10 ? `<small> ${percent(alone / l.known)}</small>` : '';
        return `<tr><td>${esc(l.level)}</td><td>${num(l.starts)}${meter(l.starts, starts)}</td>
          <td>${num(l.finishes)}</td><td>${l.known ? `${num(alone)} / ${num(l.known)}${share}` : '—'}</td></tr>`;
      }).join('')}</tbody></table></div>`;
  };
  const open = newLevels?.map(l => ({
    level: l.level, starts: l.begun, finishes: l.solved, known: l.said, helped: l.helped
  }));
  const waiting = times?.filter(t => t.n < MEDIAN_FROM);
  const coverage = waiting?.length
    ? `<p class="coverage">${waiting.map(t => `${esc(t.level)} (${num(t.n)})`).join(', ')} · Below the ${MEDIAN_FROM} results needed for a time estimate.</p>` : '';
  return `<h3>Games outside practice · ${MORE_DAYS} days</h3>
    <p class="meta">Bars show the share of starts by HoDoKu level. No help shows unassisted finishes out of those reporting help status. Percentages start at ten reports.</p>
    ${table(regular, 'Games outside practice')}${coverage}
    <p class="meta">These are games. A player can solve across several levels. Personal ratings and titles stay on the device.</p>
    ${open ? `<details class="rest"><summary>New and imported puzzles only</summary>
      <p class="meta">The same ${MORE_DAYS} full UTC days, without the fixed schedule of Daily and Advent. Includes typed grids, scans, S puzzles and Learn examples. Excludes shared links, practice and games of unknown origin.</p>
      ${table(open, 'New and imported puzzles only')}
    </details>` : ''}`;
}

/** Unlike the daily counts, versionsQuery covers a rolling seven days.
 * Group all builds of the same release, including those outside the top ten. */
export function releaseActivity(versions: MoreMetrics['versions'], version: string) {
  if (!versions) return '';
  const devices = [['tab', 'Browser'], ['pwa', 'Installed web app'], ['play', 'Google Play']] as const;
  const current = versions.filter(v => v.version.split('+')[0] === version);
  const rows = devices.map(([key, name]) => {
    const count = sum(current.map(v => v[key]));
    const total = sum(versions.map(v => v[key]));
    const share = total ? `${Math.round(count * 100 / total)}%` : '—';
    return `<tr><td>${name}</td><td>${num(count)}</td><td>${num(total)}</td><td>${share}${meter(count, total)}</td></tr>`;
  }).join('');
  const tail = versions.length > TOP_VERSIONS ? ` The detailed table lists the ${TOP_VERSIONS} most active builds.` : '';
  return `<h3>Release activity · v${esc(version)}</h3>
    <p class="meta">Share of reported starts and finishes over the past 168 hours, including practice. A game can send both events.${tail}</p>
    <div class="wide focus-table"><table>
      <thead><tr><th>Platform</th><th>v${esc(version)}</th><th>All versions</th><th>Share</th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
}

const PLATFORMS = [
  ['pwa', 'Installed web app'],
  ['play', 'Google Play'],
  ['tab', 'Browser tab'],
  ['unknown', 'Unreported']
] as const;

/** Launch context is known only for an event. A start on a later day
 * could be from the same player, and a completion can be in a different
 * context from the start. Count only starts here, including late reports. */
export function platformWeeks(days: DayRow[]) {
  const closed = days.slice(-29, -1);
  if (closed.length < 28) return [];
  return [0, 7, 14, 21].map(i => {
    const week = closed.slice(i, i + 7);
    const total = sum(week.map(d => d.starts));
    const platforms = PLATFORMS.map(([key, name]) => {
      const starts = week.map(d => d.startsByPlatform[key] ?? 0);
      const n = sum(starts);
      return { key, name, n, active: starts.filter(x => x > 0).length, share: total ? n / total : null };
    });
    return { period: period(week), total, platforms };
  });
}
const percent = (share: number | null) => share === null ? '—' : (100 * share).toFixed(1) + '%';

export function platformActivity(days: DayRow[]) {
  const weeks = platformWeeks(days);
  if (!weeks.length) return '';
  const current = weeks[3];
  const prior = weeks[2];
  const rows = current.platforms.map((row, i) => {
    const before = prior.platforms[i];
    if (row.key === 'unknown' && !row.n && !before.n) return '';
    return `<tr><td>${row.name}</td><td>${num(row.n)}${meter(row.n, current.total)}</td><td>${num(before.n)}</td><td>${percent(row.share)}</td><td>${row.active}/7</td></tr>`;
  }).join('');
  const trend = weeks.map(w => {
    const web = w.platforms[0];
    return `<tr><td>${w.period}</td><td>${num(web.n)}</td><td>${num(w.total)}</td><td>${percent(web.share)}${meter(web.n, w.total)}</td><td>${web.active}/7</td></tr>`;
  }).join('');
  return `<h3>Where games start</h3>
    <p class="meta">${current.period} vs ${prior.period} · Full UTC days · ${num(current.total)} starts in the latest seven days, excluding practice.</p>
    <div class="wide focus-table platform-table"><table aria-label="Starts by platform">
      <thead><tr><th>Platform</th><th>Recent</th><th>Prior</th><th>Share</th><th>Days</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    <p class="meta">Share of recent starts and days with a start. One person can start many games. We don’t count installations or unique players.</p>
    <details class="rest"><summary>Installed web app over four weeks</summary>
      <div class="wide focus-table platform-table"><table aria-label="Weekly installed web app starts">
        <thead><tr><th>UTC week</th><th>Web app</th><th>All</th><th>Share</th><th>Days</th></tr></thead>
        <tbody>${trend}</tbody></table></div>
      <p class="meta">The installed web app runs in its own window from a home screen or desktop. Google Play is separate. All includes every platform. Each row covers seven days, oldest first.</p>
      <p class="meta">A game counts at the first move or when a position opens with entries. Offline starts count only when enabled and received later. Days reflect when reports arrived. Installing without playing sends no start.</p>
    </details>`;
}
