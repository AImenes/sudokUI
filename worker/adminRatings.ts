/** The two puzzle ratings against the same human evidence. This module
 * is used only behind Access. There is no client event, puzzle upload,
 * player identifier, personal rating or join with the analytics tables. */
import { LEVELS } from '../src/engine/ratings';
import dailies from '../src/content/dailies.json';
import doors from '../src/content/advent.json';
import { adventNo } from '../src/content/advent';
import { BEHIND_DAYS, BUCKET_MAX, BUCKET_SECONDS, LATE_DAYS, dailyNumber } from '../src/content/dailies';
import { calendarEnd } from '../src/content/season';
import type { D1Like } from './daily';
import { MEDIAN_FROM } from './adminMore';
import { esc, type Block } from './adminHtml';
import ratings from './calendarRatings.json';

// The lookup is rebuilt by scripts/rating-insights.ts, never during a request.
const scores: Record<number, number | null> = ratings.scores;
const estimates = new Set(ratings.estimates);
const DAILY_WINDOW = 365;
const BOARDS_FROM = 10;

/** Strictly past both the late-send window and the time-zone grace.
 * Daily is a rolling year. Advent keeps one season until the next season
 * has a closed door, even when a future calendar has been published. */
export function closedCalendar(now: Date) {
  const today = dailyNumber(now.toISOString().slice(0, 10)) ?? 0;
  const last = today - LATE_DAYS - BEHIND_DAYS - 1;
  const daily = dailies.flatMap(p => {
    const no = dailyNumber(p.date)!;
    return no <= last && no > last - DAILY_WINDOW ? [{ ...p, no }] : [];
  });
  const closed = doors.flatMap(p => {
    const year = Number(p.date.slice(0, 4));
    const deadline = Math.min(dailyNumber(p.date)! + LATE_DAYS, dailyNumber(calendarEnd(year))!);
    return today > deadline + BEHIND_DAYS ? [{ ...p, year, no: adventNo(year, p.door) }] : [];
  });
  const year = Math.max(0, ...closed.map(p => p.year));
  return { daily, advent: closed.filter(p => p.year === year), year };
}

// The middle observation is floor(n/2) + 1, just like adminMore.medianSeconds.
// Collapse each histogram in D1. Even below the floor, a count helps show
// coverage, but no time bucket may come back. No access to daily_result.
export const ratingSql = `WITH steps AS (
  SELECT puzzle_no, bucket,
    SUM(n_unassisted) OVER (PARTITION BY puzzle_no) AS total,
    SUM(n_unassisted) OVER (PARTITION BY puzzle_no ORDER BY bucket) AS reached
  FROM daily_hist
  WHERE ((puzzle_no BETWEEN ? AND ?) OR (puzzle_no BETWEEN ? AND ?))
    AND n_unassisted > 0
)
SELECT puzzle_no, MAX(total) AS n,
  MIN(CASE WHEN total >= ? AND 2 * reached > total THEN bucket END) AS middle
FROM steps GROUP BY puzzle_no`;

interface Sample { puzzle_no: number; n: number; middle: number | null }
interface Fixed { no: number; level: string; score: number; date: string }
interface Board { level: string; hodoku: number; own: number; time: number }

export function comparison(boards: Board[], sameLevel: boolean) {
  let pairs = 0, equalTimes = 0, own = 0, hodoku = 0, opposed = 0, ownAhead = 0;
  // Indices are dense and bounded by the calendar. Marking each board
  // once avoids two set insertions per pair on the Worker.
  const used = new Uint8Array(boards.length);
  for (let i = 0; i < boards.length; i++) {
    const a = boards[i];
    for (let j = 0; j < i; j++) {
      const b = boards[j];
      if (sameLevel && a.level !== b.level) continue;
      const order = Math.sign(a.time - b.time);
      if (!order) { equalTimes++; continue; }
      const s = order * Math.sign(a.own - b.own);
      const h = order * Math.sign(a.hodoku - b.hodoku);
      pairs++;
      used[i] = used[j] = 1;
      own += (1 + s) / 2;
      hodoku += (1 + h) / 2;
      if (s * h < 0) {
        opposed++;
        if (s > 0) ownAhead++;
      }
    }
  }
  return { pairs, boards: used.reduce((n, flag) => n + flag, 0), equalTimes, own, hodoku, opposed, ownAhead };
}

export function series(name: string, calendar: Fixed[], samples: Map<number, Sample>) {
  const boards: Board[] = [];
  let sparse = 0, capped = 0, missing = 0, estimated = 0, solves = 0;
  for (const { no, level, score } of calendar) {
    const t = samples.get(no);
    if (!t || !t.n) continue;
    if (t.n < MEDIAN_FROM) { sparse++; continue; }
    if (t.middle === BUCKET_MAX) { capped++; continue; }
    const own = scores[no];
    if (own == null || !score || t.middle === null || !Number.isInteger(t.middle) || t.middle < 0 || t.middle > BUCKET_MAX) {
      missing++;
      continue;
    }
    if (estimates.has(no)) estimated++;
    solves += t.n;
    boards.push({ level, hodoku: score, own, time: t.middle });
  }
  // Do not repeat Same when a single band supplies every comparable pair.
  const within = comparison(boards, true);
  const coverageByLevel = LEVELS.map(level => ({
    level, closed: calendar.filter(p => p.level === level).length, eligible: boards.filter(p => p.level === level).length
  }));
  const byLevel = coverageByLevel.flatMap(({ level, eligible }) => {
    if (eligible < BOARDS_FROM) return [];
    const selected = boards.filter(p => p.level === level);
    const result = comparison(selected, false);
    return result.boards >= BOARDS_FROM && result.pairs < within.pairs ? [{ level, result }] : [];
  });
  return {
    name, closed: calendar.length, from: calendar[0]?.date, to: calendar.at(-1)?.date,
    eligible: boards.length, sparse, capped, missing, estimated, solves,
    within, all: comparison(boards, false), byLevel, coverageByLevel
  };
}

export async function ratingInsights(db: D1Like | undefined, now: Date) {
  if (!db) return undefined;
  try {
    const { daily, advent, year } = closedCalendar(now);
    const span = (a: Fixed[]) => [a[0]?.no ?? 1, a.at(-1)?.no ?? 0];
    const samples = new Map<number, Sample>();
    // Even before the first close /admin?check should exercise the query.
    // An empty range is bound as BETWEEN 1 AND 0.
    const { results } = await db.prepare(ratingSql).bind(...span(daily), ...span(advent), MEDIAN_FROM).all<Sample>();
    if (!results) return null;
    for (const row of results) {
      if (!Number.isSafeInteger(row.n) || row.n <= 0 || !Number.isSafeInteger(row.puzzle_no)) return null;
      samples.set(row.puzzle_no, row);
    }
    return [series('Daily', daily, samples), series(year ? 'Advent ' + year : 'Advent', advent, samples)];
  } catch {
    return null;
  }
}

const count = (n: number) => n.toLocaleString('en-GB');
type Series = ReturnType<typeof series>;
type Result = ReturnType<typeof comparison>;

function resultRow(label: string, r: Result) {
  const rate = (points: number) => r.boards < BOARDS_FROM ? '—' : (100 * points / r.pairs).toFixed(1) + '%';
  return `<tr><td>${esc(label)}<small> ${count(r.boards)} puzzles</small></td><td>${count(r.pairs)}</td><td>${rate(r.own)}</td><td>${rate(r.hodoku)}</td></tr>`;
}

function coverage(s: Series) {
  if (!s.closed) return `<p class="meta"><strong>${esc(s.name)}</strong> · No closed puzzles yet.</p>`;
  const head = `<p class="meta"><strong>${esc(s.name)}</strong> · ${s.from} to ${s.to} · ${s.eligible} of ${s.closed} puzzles eligible · ${count(s.solves)} times on those puzzles</p>`;
  const thin = s.eligible === s.closed && !s.estimated ? '' : `<p class="meta">${s.sparse} with 1–${MEDIAN_FROM - 1} times · ${s.closed - s.eligible - s.sparse - s.capped - s.missing} with none` +
    (s.capped ? ` · ${s.capped} at the two-hour ceiling` : '') +
    (s.missing ? ` · ${s.missing} incomplete` : '') +
    (s.estimated ? ` · ${s.estimated} with estimated ratings included` : '') + '</p>';
  if (s.eligible < BOARDS_FROM) return head + thin;
  return head + thin + `<div class="wide rating-pairs"><table aria-label="${esc(s.name)} rating comparison"><thead><tr><th>Levels</th><th>Pairs</th><th>sudokUI</th><th>HoDoKu</th></tr></thead>
    <tbody>${resultRow('Same', s.within)}${resultRow('All', s.all)}${s.byLevel.map(r => resultRow(r.level, r.result)).join('')}</tbody></table></div>`;
}

function levelCoverage(data: Series[]) {
  const pools = data.filter(s => s.closed > 0);
  if (!pools.length) return '';
  const rows = LEVELS.map((level, i) => {
    const cells = pools.map(s => {
      const { eligible, closed } = s.coverageByLevel[i];
      return `<td>${closed ? eligible + ' / ' + closed : '—'}</td>`;
    });
    return `<tr><td>${esc(level)}</td>${cells.join('')}</tr>`;
  });
  return `<details class="rest"><summary>Coverage by puzzle level</summary>
    <p class="meta">Eligible puzzles / closed puzzles in each calendar. A dash means no closed puzzles at that level.</p>
    <div class="wide focus-table rating-coverage"><table aria-label="Eligible and closed puzzles by level">
      <thead><tr><th>Level</th>${pools.map(s => `<th>${esc(s.name)}</th>`).join('')}</tr></thead>
      <tbody>${rows.join('')}</tbody></table></div>
    <p class="meta">A level needs at least ${BOARDS_FROM} puzzles with comparable times for its own percentage. Puzzles with identical median times cannot be ordered.</p>
  </details>`;
}

function detail(s: Series) {
  if (s.eligible < BOARDS_FROM) return [];
  const r = s.within;
  const split = r.boards >= BOARDS_FROM && r.opposed >= 10
    ? ` The ratings pointed in opposite directions on ${count(r.opposed)} same-level pairs. The longer median agreed with sudokUI on ${count(r.ownAhead)} and HoDoKu on ${count(r.opposed - r.ownAhead)}.`
    : '';
  return [`${s.name} omitted ${count(s.all.equalTimes)} pairs with equal median times, including ${count(r.equalTimes)} within a level.${split}`];
}

export function ratingBlock(data: Series[] | null): Block {
  const title = 'Which rating predicted the longer solve?';
  if (!data) return { title, failed: true, body: '<p>The comparison could not be read. The other counts are separate.</p>' };
  return {
    title,
    note: `Share of pairs where the higher rating picked the longer median time. Each puzzle needs ${MEDIAN_FROM} unassisted times. A row needs ${BOARDS_FROM} different puzzles in comparable pairs to show percentages.`,
    body: data.map(coverage).join('\n') + levelCoverage(data),
    aboutTitle: 'How to read this comparison',
    about: [
      `Daily covers up to ${DAILY_WINDOW} closed dates. Advent uses the latest season with a closed door. Both wait for late submissions and the time-zone allowance. Only existing, voluntarily submitted times count.`,
      `Both ratings see the same pairs. Same level compares puzzles in one HoDoKu band. All includes those pairs and pairs across bands. Individual levels appear when enough puzzles qualify and more than one level contributes. A tied rating earns half a point. Equal median buckets drop out for both.`,
      `Each pair counts once, regardless of how many times were submitted. The median is the upper middle ${BUCKET_SECONDS}-second bucket from the private histogram. Medians at the two-hour ceiling are excluded.`,
      ...data.flatMap(detail),
      `sudokUI ${ratings.version} uses the underlying puzzle score. HoDoKu uses the published score. The samples include only finishers who sent a time, and the people playing can change. Pairs reuse puzzles. These percentages cannot establish a winner or measure how many players chose an engine.`,
      'Personal ratings, titles and the selected rating stay on the device. The rating checks above count puzzles rated in Import or on the public page.'
    ]
  };
}
