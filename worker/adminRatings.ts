/** Three puzzle ratings, sudokUI's, SE and HoDoKu's, against the same human
 * evidence: the median times of the closed dailies and doors. This module
 * is used only behind Access. There is no client event, puzzle upload,
 * player identifier, personal rating or join with the analytics tables.
 * docs/connect-the-analytics.md says how to read the block. */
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

/** worker/calendarRatings.json: rebuilt by scripts/rating-insights.ts, never during a request */
export interface RatingBook {
  /** the sudokUI version the page calls sudokUI */
  now: string;
  /** every sudokUI version so far, its scores by calendar number (null: no number) */
  versions: Record<string, {
    /** the day it was frozen, YYYY-MM-DD */
    frozen: string;
    /** whether players' times may have been used to tune it. If so, only puzzles closed after that day may judge it */
    sawTimes: boolean;
    scores: Record<string, number | null>;
    /** the numbers whose score is an estimate */
    estimates: number[];
  }>;
  /** the SE rating by calendar number */
  se: Record<string, number | null>;
}

const pinned: RatingBook = ratings;
/** the order of a board's scores, and of the columns. HoDoKu's is the one published with the puzzle */
export const RATINGS = ['sudokUI', 'SE', 'HoDoKu'];
const DAILY_WINDOW = 365;
/** the fewest different puzzles behind a percentage */
const BOARDS_FROM = 10;
/** the fewest behind a guess at what a full year would show */
const GUIDE_FROM = 30;

/** Strictly past both the late-send window and the time-zone grace.
 * Daily is a rolling year. Advent keeps one season until the next season
 * has a closed door, even when a future calendar has been published. */
export function closedCalendar(now: Date) {
  const today = dailyNumber(now.toISOString().slice(0, 10)) ?? 0;
  const last = today - LATE_DAYS - BEHIND_DAYS - 1;
  const daily = dailies.flatMap(p => {
    const no = dailyNumber(p.date)!;
    return no <= last && no > last - DAILY_WINDOW ? [{ ...p, no, closed: no + LATE_DAYS + BEHIND_DAYS + 1 }] : [];
  });
  const closed = doors.flatMap(p => {
    const year = Number(p.date.slice(0, 4));
    const deadline = Math.min(dailyNumber(p.date)! + LATE_DAYS, dailyNumber(calendarEnd(year))!);
    return today > deadline + BEHIND_DAYS ? [{ ...p, year, no: adventNo(year, p.door), closed: deadline + BEHIND_DAYS + 1 }] : [];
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
/** closed: the first day it was closed, numbered as the dailies are */
interface Fixed { no: number; level: string; score: number; date: string; closed: number }
export interface Board { level: string; time: number; /** in the order of RATINGS */ scores: [number, number, number] }

/** a share of the pairs or a lead, as a part of 1, and its 95 % range: null where no puzzle differs from the rest, which leaves nothing to judge by */
interface Estimate { value: number; range: [number, number] | null }

/** two of the ratings, a and b by their place among the scores */
interface Two {
  a: number;
  b: number;
  /** a's share less b's */
  lead: Estimate;
  /** the pairs they put in opposite orders, the different puzzles in those, and how many a had right; b had the rest */
  opposed: { pairs: number; boards: number; right: number };
}

/** one group of pairs */
interface Result {
  pairs: number;
  boards: number;
  equalTimes: number;
  /** for each rating its share, and the pairs it gave the same number, which count half */
  ratings: { share: Estimate; ties: number }[];
  twos: Two[];
}

/** how many standard errors a 95 % range reaches each way: Student's t with n - 1 degrees of freedom, by its usual series, within 0.004 from ten puzzles on */
export function reach(n: number): number {
  const z = 1.959964, v = n - 1;
  return z + (z ** 3 + z) / (4 * v) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * v * v);
}

/*
 * The 95 % range counts puzzles, not pairs. 70 puzzles make over a thousand
 * pairs, but each is in dozens of them, so one odd median moves dozens of
 * pairs at once, and a margin for that many separate pairs would be several
 * times too narrow.
 *
 * For puzzles i and j let d = 1 when their pair counts (different times, and
 * in the group), else 0, and h = the points a rating got for it: 1, a half
 * or 0, and always 0 where d = 0. For the lead of one rating over another h is the
 * points of the first less those of the second. With P pairs that count, the
 * figure is p = sum of h / sum of d = sum of h / P. How many pairs count is
 * chance too, so it is a ratio of two means over all pairs (U-statistics).
 *
 * 1. Near the true p, the ratio is off by the mean of g = h - p d over all
 *    pairs, divided by the mean of d (the delta method). The mean of d is
 *    2P / (N (N - 1)).
 * 2. A mean over pairs is off, to first order, by twice the mean over the
 *    puzzles of g_i, where g_i is puzzle i's own mean of g against the
 *    others (Hoeffding's projection, 1948). There is one g_i to a puzzle and
 *    they are as good as independent, so the variance is 4 / N times theirs,
 *    which the sample gives: sum of g_i^2 / (N - 1) (Sen, 1960). Their own
 *    mean is 0, by what p is.
 * 3. Write H_i and D_i for the sums of h and d over the pairs of puzzle i,
 *    so g_i = (H_i - p D_i) / (N - 1). Put 1 and 2 together, and every other
 *    N - 1 cancels:
 *
 *      variance of p = N / (N - 1) x sum of (H_i - p D_i)^2 / P^2
 *
 * Below, a pair gives a rating a sign s: 1 right, -1 wrong, 0 tied, so
 * h = (1 + s) / 2. With S_i the sum of s and m = sum of S_i / sum of D_i,
 * p = (1 + m) / 2 and H_i - p D_i = (S_i - m D_i) / 2. For a lead S_i is the
 * first rating's sum less the second's, and the lead is m / 2.
 *
 * All it needs is sums per puzzle, so one pass over the pairs gives every
 * figure. A puzzle that meets no other in the group adds nothing and is left
 * out of N. tests/adminRatings.test.ts holds the formula to a bootstrap that
 * redraws the puzzles, and counts how often the range holds the truth.
 */
function estimate(pairs: number, /** p with every pair tied: a half for a share, 0 for a lead */ offset: 0 | 0.5, pairsOf: number[], signs: number[]): Estimate {
  const boards = pairsOf.length;
  if (!boards) return { value: offset, range: null };
  let sum = 0, squares = 0;
  for (const s of signs) sum += s;
  const m = sum / (2 * pairs);
  for (let i = 0; i < boards; i++) squares += ((signs[i] - m * pairsOf[i]) / 2) ** 2;
  const error = Math.sqrt(boards / (boards - 1) * squares) / pairs;
  const value = offset + m / 2;
  if (!(error > 1e-9)) return { value, range: null };
  const width = reach(boards) * error;
  return { value, range: [Math.max(offset ? 0 : -1, value - width), Math.min(1, value + width)] };
}

/** the three ratings two at a time, by their place among the scores */
const TWOS = [[0, 1], [0, 2], [1, 2]] as const;
/** What a pair says is a sign for each rating, kept as one number in base 3: a digit is 0 wrong, 1 tied, 2 right */
const CODES = 27;
const SIGNS = Array.from({ length: CODES }, (_, code) => [Math.floor(code / 9) - 1, Math.floor(code / 3) % 3 - 1, code % 3 - 1]);

/** each puzzle's sums over its pairs: how many, then for each rating its signs and its ties, then for each two of them the pairs in opposite orders and those the first had right */
const SUMS = 1 + 3 + 3 + 3 + 3;

/**
 * Every pair of puzzles once, for the three ratings at once: the pairs
 * within a level (`same`), every pair (`all`) and each level on its own
 * (`levels`, in the order of LEVELS). A Worker often answers cold, before
 * its code is compiled, so the pass over the pairs only puts two counts up
 * by one, and is a function called once a puzzle, which compiles sooner than
 * one long loop. Everything else is read from the counts.
 */
export function comparison(boards: Board[]): { same: Result; all: Result; levels: Result[] } {
  const sorted = [...boards].sort((a, b) => a.time - b.time);
  const n = sorted.length;
  const level = Int32Array.from(sorted, b => LEVELS.indexOf(b.level as (typeof LEVELS)[number]));
  const first = Float64Array.from(sorted, b => b.scores[0]);
  const second = Float64Array.from(sorted, b => b.scores[1]);
  const third = Float64Array.from(sorted, b => b.scores[2]);
  // for each puzzle its pairs by what they say, those within its level first
  const row = 2 * CODES;
  const counts = new Int32Array(n * row);
  const meet = (i: number, shorter: number) => {
    const l = level[i], a = first[i], b = second[i], c = third[i], own = i * row;
    for (let j = 0; j < shorter; j++) {
      const x = first[j], y = second[j], z = third[j];
      const code = (l === level[j] ? 0 : CODES) + (a > x ? 18 : a < x ? 0 : 9) + (b > y ? 6 : b < y ? 0 : 3) + (c > z ? 2 : c < z ? 0 : 1);
      counts[own + code]++;
      counts[j * row + code]++;
    }
  };
  for (let i = 0, shorter = 0; i < n; i++) {
    // the puzzles before this one with a shorter median: equal ones make no pair
    if (i && sorted[i].time > sorted[i - 1].time) shorter = i;
    meet(i, shorter);
  }

  const sums = [new Int32Array(n * SUMS), new Int32Array(n * SUMS)];
  for (let i = 0; i < n; i++) {
    for (let at = 0; at < row; at++) {
      const count = counts[i * row + at];
      if (!count) continue;
      const to = sums[at < CODES ? 0 : 1], sign = SIGNS[at % CODES], own = i * SUMS;
      to[own] += count;
      for (let r = 0; r < 3; r++) {
        to[own + 1 + r] += count * sign[r];
        if (!sign[r]) to[own + 4 + r] += count;
        if (sign[TWOS[r][0]] * sign[TWOS[r][1]] < 0) {
          to[own + 7 + r] += count;
          if (sign[TWOS[r][0]] > 0) to[own + 10 + r] += count;
        }
      }
    }
  }

  const [near, far] = sums;
  const result = (members: number[], withFar: boolean, possible: number): Result => {
    const columns = Array.from({ length: SUMS }, (_, at) =>
      members.map(i => near[i * SUMS + at] + (withFar ? far[i * SUMS + at] : 0)));
    const used = members.map((_, i) => i).filter(i => columns[0][i] > 0);
    // both puzzles of a pair have counted it
    const total = (at: number) => columns[at].reduce((sum, x) => sum + x, 0) / 2;
    const pairs = total(0);
    const pairsOf = used.map(i => columns[0][i]);
    const signs = [1, 2, 3].map(at => used.map(i => columns[at][i]));
    return {
      pairs,
      boards: used.length,
      equalTimes: possible - pairs,
      ratings: signs.map((s, r) => ({ share: estimate(pairs, 0.5, pairsOf, s), ties: total(4 + r) })),
      twos: TWOS.map(([a, b], t) => ({
        a,
        b,
        lead: estimate(pairs, 0, pairsOf, signs[a].map((s, i) => s - signs[b][i])),
        opposed: { pairs: total(7 + t), boards: columns[7 + t].filter(Boolean).length, right: total(10 + t) }
      }))
    };
  };
  const everyone = sorted.map((_, i) => i);
  const pairsOfMany = (n: number) => n * (n - 1) / 2;
  const byLevel = LEVELS.map((_, l) => everyone.filter(i => level[i] === l));
  return {
    same: result(everyone, false, byLevel.reduce((sum, members) => sum + pairsOfMany(members.length), 0)),
    all: result(everyone, true, pairsOfMany(n)),
    levels: byLevel.map(members => result(members, false, pairsOfMany(members.length)))
  };
}

type Comparison = ReturnType<typeof comparison>;

/** Whether a puzzle's times may judge a version: always when none of them can have tuned it, else only if it closed after the version was frozen (docs/sudokui-rating-next.md, section 8) */
export const mayJudge = (v: { frozen: string; sawTimes: boolean }, closed: number) => !v.sawTimes || closed > (dailyNumber(v.frozen) ?? Infinity);

export function series(name: string, calendar: Fixed[], samples: Map<number, Sample>, book: RatingBook = pinned) {
  const now = book.versions[book.now];
  const estimates = new Set(now.estimates);
  const boards: (Board & { no: number; closed: number })[] = [];
  let sparse = 0, capped = 0, missing = 0, estimated = 0, tuning = 0, solves = 0;
  for (const { no, level, score, closed } of calendar) {
    const t = samples.get(no);
    if (!t || !t.n) continue;
    if (t.n < MEDIAN_FROM) { sparse++; continue; }
    const own = now.scores[no], se = book.se[no];
    if (own == null || se == null || !score || t.middle === null || !Number.isInteger(t.middle) || t.middle < 0 || t.middle > BUCKET_MAX) {
      missing++;
      continue;
    }
    if (!mayJudge(now, closed)) { tuning++; continue; }
    if (estimates.has(no)) estimated++;
    // Two hours or more. How much more is not known, but it is longer than
    // every median below, so the puzzle stays: leaving it out would drop
    // exactly the hardest. Two of them are equal times.
    if (t.middle === BUCKET_MAX) capped++;
    solves += t.n;
    boards.push({ no, closed, level, time: t.middle, scores: [own, se, score] });
  }
  const pairs = comparison(boards);
  const coverageByLevel = LEVELS.map(level => ({
    level, closed: calendar.filter(p => p.level === level).length, eligible: boards.filter(p => p.level === level).length
  }));
  // Do not repeat Same when a single band supplies every comparable pair.
  const byLevel = LEVELS.flatMap((level, i) =>
    pairs.levels[i].boards >= BOARDS_FROM && pairs.levels[i].pairs < pairs.same.pairs ? [{ level, at: i }] : []);
  // An earlier version meets the present one on the times that may judge
  // both. It takes SE's place, and only the first two are read (twoAtATime).
  const earlier = Object.entries(book.versions).flatMap(([version, v]) => version === book.now ? [] : [{
    version,
    pairs: comparison(boards.flatMap(({ no, closed, scores, ...b }) => {
      const then = v.scores[no];
      return then == null || !mayJudge(v, closed) ? [] : [{ ...b, scores: [scores[0], then, scores[2]] }];
    }))
  }]);
  return {
    name, closed: calendar.length, from: calendar[0]?.date, to: calendar.at(-1)?.date, version: book.now,
    eligible: boards.length, sparse, capped, missing, estimated, tuning, solves,
    within: pairs.same, all: pairs.all, byLevel: byLevel.map(({ level, at }) => ({ level, result: pairs.levels[at] })), earlier, coverageByLevel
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

const share = (x: number) => (100 * x).toFixed(1);
/** a lead in percentage points, its sign always shown */
const points = (x: number) => {
  const n = (100 * Math.abs(x)).toFixed(1);
  return (n === '0.0' ? '' : x < 0 ? '−' : '+') + n;
};

function resultRow(label: string, r: Result) {
  const cells = RATINGS.map((_, i) => {
    if (r.boards < BOARDS_FROM) return '<td>—</td>';
    const { share: { value, range }, ties } = r.ratings[i];
    return `<td>${share(value)}%${range ? `<small> (${range.map(x => (100 * x).toFixed(0)).join('–')})</small>` : ''}<small> ${count(ties)} tied</small></td>`;
  });
  return `<tr><td>${esc(label)}<small> ${count(r.boards)} puzzles</small></td><td>${count(r.pairs)}</td>${cells.join('')}</tr>`;
}

/** what a lead's range says in words, judged by the figures the page shows: one that ends at 0.0 there holds zero */
export function leadWords(a: string, b: string, { value, range }: Estimate): string {
  if (!range) return value ? 'The same lead on every puzzle, so no range' : 'No lead either way';
  const [low, high] = range.map(x => Number((100 * x).toFixed(1)));
  if (low <= 0 && high >= 0) return 'The times cannot tell the two apart yet';
  return `${value > 0 ? a : b} ahead, and the range leaves out zero`;
}

function twoRow(names: string[], { a, b, lead, opposed }: Two) {
  const range = lead.range ? `<small> (${lead.range.map(points).join(' to ')})</small>` : '';
  const split = opposed.boards < BOARDS_FROM ? '—'
    : `${count(opposed.pairs)} pairs<small> in ${count(opposed.boards)} puzzles:</small><small> ${esc(names[a])} right on ${count(opposed.right)}, ${esc(names[b])} on ${count(opposed.pairs - opposed.right)}</small>`;
  return `<tr><td>${esc(names[a])} and ${esc(names[b])}:<small> ${esc(leadWords(names[a], names[b], lead))}</small></td><td>${points(lead.value)}${range}</td><td>${split}</td></tr>`;
}

/** Roughly how far a lead's range would reach each way with a full year of puzzles like these. A range narrows as one over the root of the number of puzzles */
export const atFullYear = ({ range }: Estimate, boards: number) =>
  range ? (range[1] - range[0]) / 2 * Math.sqrt(boards / DAILY_WINDOW) : 0;

function twoAtATime(s: Series) {
  const groups = [
    { label: 'Same level', result: s.within, of: (c: Comparison) => c.same },
    // while every pair is within a level, all of them are the same table again
    ...(s.all.pairs > s.within.pairs ? [{ label: 'All pairs', result: s.all, of: (c: Comparison) => c.all }] : []),
    ...s.byLevel.map(({ level, result }) => ({ label: level, result, of: (c: Comparison) => c.levels[LEVELS.indexOf(level)] }))
  ].filter(g => g.result.boards >= BOARDS_FROM);
  if (!groups.length) return '';
  const table = (list: typeof groups) => `<div class="wide rating-twos"><table aria-label="${esc(s.name)} ratings two at a time, ${esc(list.map(g => g.label.toLowerCase()).join(', '))}"><thead><tr><th>Two ratings</th><th>Lead of the first, points</th><th>Opposite orders</th></tr></thead>
    <tbody>${list.map(({ label, result, of }) => (list.length > 1 ? `<tr><th colspan="3">${esc(label)}</th></tr>` : '') +
      result.twos.map(t => twoRow(RATINGS, t)).join('') +
      s.earlier.flatMap(({ version, pairs }) => {
        const then = of(pairs);
        return then.boards < BOARDS_FROM ? [] : [twoRow(['sudokUI ' + s.version, 'sudokUI ' + version], then.twos[0])];
      }).join('')).join('')}</tbody></table></div>`;
  const [first, ...rest] = groups;
  const { boards } = first.result;
  const year = Math.ceil(100 * Math.max(...first.result.twos.map(t => atFullYear(t.lead, boards))));
  return `<p class="meta">Two at a time, ${first.label.toLowerCase()}. Does one lead by more than chance would give?</p>${table([first])}` +
    (s.name === 'Daily' && year && boards >= GUIDE_FROM && boards < DAILY_WINDOW
      ? `<p class="meta">A rough guide: at the present spread, ${DAILY_WINDOW} such puzzles would bring these ranges down to about ${year} points each way. A true lead smaller than that would most likely still not show.</p>`
      : '') +
    (rest.length ? `<details class="rest"><summary>${esc(s.name)} two at a time: ${rest.map(g => esc(g.label === 'All pairs' ? 'all pairs' : g.label)).join(', ')}</summary>${table(rest)}</details>` : '');
}

// The same-level row of the table as an interval plot on a fixed
// 0–100 scale. An empty interval means no estimate, never zero error.
// For claims about differences, use the paired leads in twoAtATime.
function sameLevelPlot(s: Series): string {
  const r = s.within;
  if (r.boards < BOARDS_FROM) return '';
  const line = RATINGS.map((name, i) => {
    const { value, range } = r.ratings[i].share;
    const interval = range
      ? `<i style="left:${share(range[0])}%;right:${share(1 - range[1])}%"></i>`
      : '';
    return `<div><b>${esc(name)}</b>
      <span class="scale" aria-hidden="true">${interval}<i class="dot" style="left:${share(value)}%"></i></span>
      <strong>${share(value)}%</strong>
      <small>${range ? range.map(x => Math.round(100 * x) + '%').join('–') : 'No range'}</small></div>`;
  }).join('');
  return `<article class="intervals report-card no-text">
      <h4>${esc(s.name)} · Same level</h4>
      <p>${count(r.pairs)} pairs from ${count(r.boards)} puzzles. Dots show how often each rating predicted the longer solve. A tie earns half. Lines show the 95% range when available.</p>
      ${line}
      <div class="axis" aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
      <p>For a direct comparison, read the paired differences below.</p>
    </article>`;
}

function coverage(s: Series) {
  if (!s.closed) return `<p class="meta"><strong>${esc(s.name)}</strong> · No closed puzzles yet.</p>`;
  const head = `<p class="meta"><strong>${esc(s.name)}</strong> · ${s.from} to ${s.to} · ${s.eligible} of ${s.closed} puzzles eligible · ${count(s.solves)} times on those puzzles</p>`;
  const notes = [
    s.eligible === s.closed ? '' : `${s.sparse} with 1–${MEDIAN_FROM - 1} times · ${s.closed - s.eligible - s.sparse - s.missing - s.tuning} with none`,
    s.capped ? `${s.capped} at the two-hour ceiling, counted as longer than those below it` : '',
    s.missing ? `${s.missing} incomplete` : '',
    s.tuning ? `${s.tuning} closed by the day sudokUI ${s.version} was frozen, left out` : '',
    s.estimated ? `${s.estimated} with estimated sudokUI ratings included` : ''
  ].filter(Boolean);
  const thin = notes.length ? `<p class="meta">${notes.map(esc).join(' · ')}</p>` : '';
  if (s.eligible < BOARDS_FROM) return head + thin;
  return head + thin + sameLevelPlot(s) + `<div class="wide rating-pairs"><table aria-label="${esc(s.name)} rating comparison"><thead><tr><th>Levels</th><th>Pairs</th>${RATINGS.map(r => `<th>${r}</th>`).join('')}</tr></thead>
    <tbody>${resultRow('Same', s.within)}${resultRow('All', s.all)}${s.byLevel.map(r => resultRow(r.level, r.result)).join('')}</tbody></table></div>` + twoAtATime(s);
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
    <p class="meta">Nearly every daily is Medium or Hard, and most doors are Easy. Hardly any Unfair or Extreme puzzle is published in either calendar, so this comparison can never show which rating is best on the hardest puzzles.</p>
    <p class="meta">A level needs at least ${BOARDS_FROM} puzzles with comparable times for its own percentage. Puzzles with identical median times cannot be ordered.</p>
  </details>`;
}

function detail(s: Series) {
  if (s.eligible < BOARDS_FROM) return [];
  return [`${s.name} omitted ${count(s.all.equalTimes)} pairs with equal median times, including ${count(s.within.equalTimes)} within a level.`];
}

export function ratingBlock(data: Series[] | null, book: RatingBook = pinned): Block {
  const title = 'Which rating predicted the longer solve?';
  if (!data) return { title, failed: true, body: '<p>The comparison could not be read. The other counts are separate.</p>' };
  const now = book.versions[book.now];
  return {
    title,
    note: 'How often the higher rating had the longer median time, with its 95% range. A tie counts half. Hardly any Unfair or Extreme daily is published, so the dailies are about Medium and Hard.',
    body: data.map(coverage).join('\n') + levelCoverage(data),
    aboutTitle: 'How to read this comparison',
    about: [
      `Daily covers up to ${DAILY_WINDOW} closed dates. Advent uses the latest season with a closed door. Both wait for late submissions and the time-zone allowance. Only existing, voluntarily submitted times count. Each puzzle needs ${MEDIAN_FROM} unassisted times, and a row needs ${BOARDS_FROM} different puzzles in comparable pairs to show percentages.`,
      `A percentage is the share of the pairs where the rating put the puzzle with the longer median higher. All three ratings see the same pairs. Same compares puzzles in one HoDoKu band. All includes those pairs and pairs across bands. Individual levels appear when enough puzzles qualify and more than one level contributes. A pair is tied for a rating that gives both puzzles the same number. The rating cannot order that pair, and it earns half a point. SE has few steps, so it ties most. Equal median buckets drop out for all three.`,
      `Each pair counts once, regardless of how many times were submitted. The median is the upper middle ${BUCKET_SECONDS}-second bucket from the private histogram. A median at the two-hour ceiling is longer than every median below it, so the puzzle stays in. Two at the ceiling count as equal.`,
      ...data.flatMap(detail),
      'The 95% range counts puzzles, not pairs. One puzzle is in many pairs, so one odd median moves many pairs at once. The range allows for that, and for which puzzles happened to come up. It does not allow for who chose to play or who gave up. The ranges of two ratings can overlap while the range of their lead leaves out zero, because both met the same pairs. Read the lead.',
      'Two things tilt the comparison. The level is HoDoKu’s own, so pairs within a level leave out the ones HoDoKu tells apart best. That holds HoDoKu back in Same, not in All. And the doors of Advent are planned to get harder through December, so anything else that changes along the month, such as who is still playing, sways that table.',
      'If the range of a lead holds zero, the times cannot tell the two ratings apart yet. That does not mean they are equally good. About one range in twenty misses the true value by chance. There are many here and they are read often, so a range that only just leaves out zero is weak evidence.',
      `Opposite orders are the pairs where one rating put one puzzle higher and the other rating put the other one higher. They show from ${BOARDS_FROM} different puzzles. They are a closer look at the same pairs, not a verdict.`,
      `sudokUI ${book.now} uses the underlying puzzle score. SE is the rating of Sudoku Explainer: the price of the hardest step on its way. HoDoKu uses the published score. The samples include only finishers who sent a time, and the people playing can change. These percentages cannot establish a winner or measure how many players chose an engine.`,
      now.sawTimes
        ? `sudokUI ${book.now} was frozen on ${now.frozen}. Earlier times may have been used to tune it, so only puzzles closed after that day count, for all three ratings.`
        : `sudokUI ${book.now} was frozen on ${now.frozen} and never tuned on these times, so every closed puzzle may judge it. A later version may be judged only on puzzles closed after it was frozen.`,
      'Personal ratings and titles stay on the device. Which rating is shown is counted in a table of its own, never beside a time. The rating checks above count puzzles rated in Import or on the public page.'
    ]
  };
}
