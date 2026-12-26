/**
 * "Today so far", the top of the dashboard (admin.ts), added on 1 December
 * 2026 at the owner's asking: today's numbers up at the top, each beside
 * the same figure for yesterday, so a glance says how the day is going.
 *
 * Everything is read from the main query's days the page already has
 * (metricsOf): today's row is the UTC day so far, yesterday's the whole
 * UTC day before it. Nothing new is asked of the app, the API or the
 * database. As on the rest of the page, practice is apart from the games
 * begun and completed, Completed is the games sent live (as the week's
 * tile and the every-day table count them), and the calendar page's
 * landings are apart from the home pages' and the share pages'.
 *
 * Two things more, from what the page has too: a tile of today's games
 * begun by this hour against yesterday's by the same hour (the hours
 * table's rows, adminMore.ts, practice included there), and a line on
 * whether the week is on track toward 100 a day (adminGoal.ts, verdictOf).
 */
import type { DayRow } from './adminModel';
import { esc, about, keepDates, tiles } from './adminHtml';

/** one day's figures, as the tiles show them */
export interface DayFigures {
  day: string;
  /** games begun and completed, practice apart (DayRow.starts); completed is the ones sent live, as the week's tile and the every-day table count them */
  begun: number;
  completed: number;
  /** completed games an opted-in device kept offline and sent later (DayRow.completedOffline) */
  completedOffline: number;
  /** every completed game, live and offline, over the games begun, as the week's completion rate is */
  completion: number | null;
  /** landings on a home page, on a share page (a /p/ link, a daily's or a door's address), on the calendar's page, and each by word */
  home: number;
  homeWords: Record<string, number>;
  share: number;
  shareWords: Record<string, number>;
  calendar: number;
  calendarWords: Record<string, number>;
  shares: number;
  /** the advent calendar's door games: the play lines of kind advent */
  doorsBegun: number;
  doorsCompleted: number;
}

export interface Today {
  today: DayFigures;
  yesterday: DayFigures;
  /** when the page was read, ISO */
  readAt: string;
}

const empty = (day: string): DayRow => ({
  day,
  starts: 0,
  startsOptin: 0,
  startsReturning: 0,
  completed: 0,
  completedOffline: 0,
  completedOptin: 0,
  completedOptinOffline: 0,
  completedStandalone: 0,
  completedPlay: 0,
  landings: 0,
  landingsDaily: 0,
  landingsHome: 0,
  landingsFrom: {},
  landingsFromHome: {},
  landingsCalendar: 0,
  landingsFromCalendar: {},
  shares: 0,
  sharesSheet: 0,
  sharesSaved: 0,
  sharesBy: {},
  ratingChecks: 0,
  ratingChecksBy: {},
  pageChecks: 0,
  pageChecksBy: {},
  startsBy: {},
  startsByPlatform: {},
  completedBy: {},
  startsByLang: {},
  completedByLang: {}
});

/** a day's figures from its row */
export function figuresOf(d: DayRow): DayFigures {
  const shareWords: Record<string, number> = {};
  for (const [word, n] of Object.entries(d.landingsFrom)) {
    const left = n - (d.landingsFromHome[word] ?? 0);
    if (left) shareWords[word] = left;
  }
  return {
    day: d.day,
    begun: d.starts,
    completed: d.completed - d.completedOffline,
    completedOffline: d.completedOffline,
    completion: d.starts > 0 ? d.completed / d.starts : null,
    home: d.landingsHome,
    homeWords: { ...d.landingsFromHome },
    share: d.landings - d.landingsHome,
    shareWords,
    calendar: d.landingsCalendar,
    calendarWords: { ...d.landingsFromCalendar },
    shares: d.shares,
    doorsBegun: d.startsBy.advent ?? 0,
    doorsCompleted: d.completedBy.advent ?? 0
  };
}

/** today's figures and yesterday's, from the page's days (today last), and when it was read */
export function todayOf(days: DayRow[], readAt: string): Today {
  const today = days.at(-1) ?? empty(readAt.slice(0, 10));
  const yesterday = days.at(-2) ?? empty(new Date(Date.parse(`${today.day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10));
  return { today: figuresOf(today), yesterday: figuresOf(yesterday), readAt };
}

/** the most-used words, at most `max`, as "none 25 · search 6"; '' for none */
export function topWords(words: Record<string, number>, max = 3): string {
  return Object.entries(words)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max)
    .map(([w, n]) => `${w || 'unrecorded'} ${Math.round(n).toLocaleString('en-GB')}`)
    .join(' · ');
}

// ---- Oslo time ------------------------------------------------------------------------

/** the last Sunday of a month (0 is January), as its day of the month */
const lastSunday = (year: number, month: number) => {
  const last = new Date(Date.UTC(year, month + 1, 0));
  return last.getUTCDate() - last.getUTCDay();
};

/** Oslo's hours ahead of UTC at a moment: two in summer time (the last Sunday of March to the last of October, at 01:00 UTC), one otherwise */
export function osloOffset(t: Date): number {
  const y = t.getUTCFullYear();
  const start = Date.UTC(y, 2, lastSunday(y, 2), 1);
  const end = Date.UTC(y, 9, lastSunday(y, 9), 1);
  return t.getTime() >= start && t.getTime() < end ? 2 : 1;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const hhmm = (t: Date) => `${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}`;
/** a UTC day as Tuesday 1 December, and with its year */
const shortDay = (t: Date) => `${WEEKDAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`;
const longDay = (t: Date) => `${shortDay(t)} ${t.getUTCFullYear()}`;

/** when the page was read, in UTC and in Oslo: "10:00 UTC", "11:00 in Oslo", with Oslo's day when it is another; the UTC day with its year and without */
export function readTime(readAt: string): { utc: string; oslo: string; day: string; date: string; otherDay: boolean } {
  const t = new Date(readAt);
  const oslo = new Date(t.getTime() + osloOffset(t) * 3_600_000);
  const otherDay = oslo.getUTCDate() !== t.getUTCDate();
  return {
    utc: `${hhmm(t)} UTC`,
    oslo: `${hhmm(oslo)} in Oslo${otherDay ? `, ${shortDay(oslo)}` : ''}`,
    day: longDay(t),
    date: shortDay(t),
    otherDay
  };
}

// ---- by this hour, from the hours table's rows ------------------------------------------

/** today's games begun by this hour against yesterday's by the same hour: whole UTC hours, practice included, as the hours table counts */
export interface SoFar {
  /** the UTC hour now: the counts are of the whole hours before it */
  hour: number;
  today: number;
  yesterday: number;
  /** Median starts by the same cutoff, including days with zero recorded starts. */
  median: number | null;
  /** of a whole day's games, the share begun by then, over the whole days the hours were read for; null without a game */
  share: number | null;
  days: number;
  /** the UTC hour with the most games begun over those days; null without a game */
  busiest: number | null;
}

const dayBefore = (day: string, back: number) => new Date(Date.parse(`${day}T00:00:00Z`) - back * 86_400_000).toISOString().slice(0, 10);

/**
 * By this hour, from the games begun per UTC day and hour that the hours
 * table already read (adminMore.ts, hoursQuery, its last `hourDays` days);
 * null when that read failed, and in the first hour of the day, when no
 * whole hour has gone
 */
export function soFarOf(byDayHour: Record<string, number[]> | null | undefined, readAt: string, hourDays: number): SoFar | null {
  if (!byDayHour) return null;
  const hour = new Date(readAt).getUTCHours();
  if (hour === 0) return null;
  const today = readAt.slice(0, 10);
  const until = (hours: number[] | undefined, h = hour) => (hours ?? []).slice(0, h).reduce((a, b) => a + b, 0);
  // the whole days read: the first is cut at the hour the query ran, and today is not over
  const days = Array.from({ length: hourDays - 1 }, (_, i) => dayBefore(today, i + 1));
  const byHour = Array.from({ length: 24 }, (_, h) => days.reduce((a, d) => a + (byDayHour[d]?.[h] ?? 0), 0));
  const all = until(byHour, 24);
  const most = Math.max(...byHour);
  const previous = days.map(d => until(byDayHour[d])).sort((a, b) => a - b);
  const middle = Math.floor(previous.length / 2);
  return {
    hour,
    today: until(byDayHour[today]),
    yesterday: until(byDayHour[dayBefore(today, 1)]),
    median: all === 0 ? null : (previous[middle] + previous[previous.length - 1 - middle]) / 2,
    share: all > 0 ? until(byHour) / all : null,
    days: days.length,
    busiest: all > 0 ? byHour.indexOf(most) : null
  };
}

// ---- the section ----------------------------------------------------------------------

const num = (n: number) => Math.round(n).toLocaleString('en-GB');
const pct = (r: number | null) => (r === null ? '—' : `${Math.round(r * 100)}%`);
const clockHour = (h: number) => `${String(h).padStart(2, '0')}:00`;

/** the calendar's season, when its tiles show even at zero: its page's landings from 1 November, its doors' games from 30 November, both to 31 January */
const calendarSeason = (day: string) => day.slice(5) >= '11-01' || day.slice(5) <= '01-31';
const doorSeason = (day: string) => day.slice(5) >= '11-30' || day.slice(5) <= '01-31';

/** a tile of today's: the number, yesterday's under it, and small print (the top words, the door games among them) when there is any */
function nowTile(label: string, value: string, was: string, ...notes: string[]): string {
  return `      <div><dt>${esc(label)}</dt><dd>${value}</dd><small class="was">yesterday ${esc(was)}</small>${notes
    .filter(Boolean)
    .map((n) => `<small>${esc(n)}</small>`)
    .join('')}</div>`;
}

/** the tile of today's games by this hour, against yesterday's by the same hour, practice included as the hours table counts */
export function soFarTile(f: SoFar): string {
  const at = clockHour(f.hour);
  const usual = f.median === null ? '' : `${f.days}-day median ${f.median.toLocaleString('en-GB')} · `;
  const activity = f.busiest === null ? '' : `<small>${pct(f.share)} by then · peak ${clockHour(f.busiest)}–${clockHour((f.busiest + 1) % 24)} UTC</small>`;
  return `      <div><dt>Begun by ${at} UTC</dt><dd>${num(f.today)}</dd><small class="was">yesterday by ${at}, ${num(f.yesterday)}</small><small>${usual}practice included</small>${activity}</div>`;
}

/** what the section is given besides today's rows: the games begun by this hour, and the week's verdict toward 100 a day, as HTML */
export interface TodayMore {
  soFar?: SoFar | null;
  verdict?: string;
  /** the all-time numbers, from the days kept in the database (gameDays.ts, allTimeBlock), as HTML: under today's games */
  allTime?: string;
}

/** "Today so far": when it was read, the week's verdict, then today's tiles, each with yesterday's figure under it, and the games begun by this hour */
export function todaySection(t: Today, more: TodayMore = {}): string {
  const a = t.today;
  const b = t.yesterday;
  const at = readTime(t.readAt);
  // the door games are among the games begun and completed: small print under them, not tiles of their own that read as more games
  const doors = doorSeason(a.day) || a.doorsBegun + a.doorsCompleted + b.doorsBegun + b.doorsCompleted > 0;
  const ofThem = (x: number, y: number) => (doors ? `${num(x)} of them door games, yesterday ${num(y)}` : '');
  const offline = a.completedOffline + b.completedOffline > 0 ? `+${num(a.completedOffline)} kept offline, yesterday +${num(b.completedOffline)}` : '';
  const games = [
    nowTile('Games begun', num(a.begun), num(b.begun), ofThem(a.doorsBegun, b.doorsBegun)),
    nowTile('Completed', num(a.completed), num(b.completed), ofThem(a.doorsCompleted, b.doorsCompleted), offline),
    nowTile('Completion', pct(a.completion), pct(b.completion))
  ];
  if (more.soFar) games.push(soFarTile(more.soFar));
  const visits = [nowTile('Landings, home pages', num(a.home), num(b.home), topWords(a.homeWords)), nowTile('Landings, share pages', num(a.share), num(b.share), topWords(a.shareWords))];
  if (calendarSeason(a.day) || a.calendar + b.calendar > 0) visits.push(nowTile("Landings, the calendar's page", num(a.calendar), num(b.calendar), topWords(a.calendarWords)));
  visits.push(nowTile('Shares', num(a.shares), num(b.shares)));
  const when = at.otherDay ? `<strong>${esc(at.oslo)}</strong> (${esc(at.utc)}, ${esc(at.date)})` : `<strong>${esc(at.oslo)}</strong> (${esc(at.utc)}), ${esc(at.date)}`;
  return [
    '    <h2>Today so far</h2>',
    `    <p class="lead">${when}. Yesterday covers the full UTC day${more.soFar ? ' except for the hourly comparison' : ''}.</p>`,
    more.verdict ?? '',
    '    <h3>Games</h3>',
    tiles(games, 'now'),
    // all time right under today's games, in the first screens, before today's landings
    more.allTime ?? '',
    '    <h3>Landings and shares</h3>',
    tiles(visits, 'now'),
    about(
      [
        keepDates(`Today is the UTC day so far, ${esc(a.day)}; yesterday is the whole UTC day before it, ${esc(b.day)}. Both come from the rows the rest of the page reads: nothing more is asked for them.`),
        `Games begun and Completed leave practice out, as the rest of the page does. Completed is the games sent live, as the week's tile Completed yesterday and the Every day table count them; a game an opted-in device kept offline and sent later is the small print under it, and the Offline column of Every day. Completion is every completed game, live and offline, over the games begun, as the week's completion rate is.`,
        `Door games are the advent calendar's, the play lines of kind Advent calendar: they are among the games begun and completed, not more games, so they are the small print under those two. The Christmas section counts only the lines that name their door, so its figures can be lower.`,
        `Landings are people opening a page from outside the site: a home page (/, /nb/, /es/, /de/, /fr/), a share page (a /p/ link, a daily's or a door's address), or the calendar's page, each with its most common words (the words of the launch log; none is no referrer). The calendar's page has a tile of its own here, as in the Christmas section; the week's landings below leave it out. Shares are links and pictures shared from the app.`,
        `Begun by this hour comes from the rows of When games begin (All the tables), which the page already reads: every game begun, practice included, by whole UTC hour, so today and yesterday are set side by side at the same hour; it shows once the day's first whole hour has gone. The share of a day's games begun by then, and the busiest hour, are over the whole days that table reads.`,
        'The median compares starts up to the same hour across those complete UTC days, including days with zero recorded starts.',
        `The line toward 100 a day is the one at the top of Toward 100 a day: the last 7 whole days' average of games begun against the owner's line, and its change on the 7 days before against the rise needed each week.`
      ],
      'How today is counted'
    )
  ]
    .filter(Boolean)
    .join('\n');
}
