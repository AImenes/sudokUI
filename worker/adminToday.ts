/**
 * "Today so far", the top of the dashboard (admin.ts), added on 1 December
 * 2026 at the owner's asking: today's numbers up at the top, each beside
 * the same figure for yesterday, so a glance says how the day is going.
 *
 * Everything is read from the main query's days the page already has
 * (metricsOf): today's row is the UTC day so far, yesterday's the whole
 * UTC day before it. Nothing new is asked of the app, the API or the
 * database. As on the rest of the page, practice is apart from the games
 * begun and completed, and the calendar page's landings are apart from
 * the home pages' and the share pages'.
 */
import type { DayRow } from './adminModel';
import { esc, about, tiles } from './adminHtml';

/** one day's figures, as the tiles show them */
export interface DayFigures {
  day: string;
  /** games begun and completed, practice apart (DayRow.starts, completed) */
  begun: number;
  completed: number;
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
  startsBy: {},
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
    completed: d.completed,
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
/** a UTC day as Tuesday 1 December 2026 */
const longDay = (t: Date) => `${WEEKDAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}`;

/** when the page was read, in UTC and in Oslo: "10:00 UTC, 11:00 in Oslo", with Oslo's day when it is another */
export function readTime(readAt: string): { utc: string; oslo: string; day: string; hoursGone: number } {
  const t = new Date(readAt);
  const oslo = new Date(t.getTime() + osloOffset(t) * 3_600_000);
  const otherDay = oslo.getUTCDate() !== t.getUTCDate();
  return {
    utc: `${hhmm(t)} UTC`,
    oslo: `${hhmm(oslo)} in Oslo${otherDay ? `, ${WEEKDAYS[oslo.getUTCDay()]} ${oslo.getUTCDate()} ${MONTHS[oslo.getUTCMonth()]}` : ''}`,
    day: longDay(t),
    hoursGone: t.getUTCHours() + t.getUTCMinutes() / 60
  };
}

// ---- the section ----------------------------------------------------------------------

const num = (n: number) => Math.round(n).toLocaleString('en-GB');
const pct = (r: number | null) => (r === null ? '—' : `${Math.round(r * 100)}%`);

/** the calendar's season, when its tiles show even at zero: its page's landings from 1 November, its doors' games from 30 November, both to 31 January */
const calendarSeason = (day: string) => day.slice(5) >= '11-01' || day.slice(5) <= '01-31';
const doorSeason = (day: string) => day.slice(5) >= '11-30' || day.slice(5) <= '01-31';

/** a tile of today's: the number, yesterday's beside it, and the top words when there are any */
function nowTile(label: string, value: string, was: string, words = ''): string {
  return `      <div><dt>${esc(label)}</dt><dd>${value}</dd><small class="was">yesterday ${esc(was)}</small>${words ? `<small>${esc(words)}</small>` : ''}</div>`;
}

/** "Today so far": when it was read, then today's tiles, each with yesterday's figure */
export function todaySection(t: Today): string {
  const a = t.today;
  const b = t.yesterday;
  const at = readTime(t.readAt);
  const games = [
    nowTile('Games begun', num(a.begun), num(b.begun)),
    nowTile('Completed', num(a.completed), num(b.completed)),
    nowTile('Completion', pct(a.completion), pct(b.completion))
  ];
  if (doorSeason(a.day) || a.doorsBegun + a.doorsCompleted + b.doorsBegun + b.doorsCompleted > 0) {
    games.push(nowTile('Door games begun', num(a.doorsBegun), num(b.doorsBegun)), nowTile('Door games completed', num(a.doorsCompleted), num(b.doorsCompleted)));
  }
  const visits = [nowTile('Landings, home pages', num(a.home), num(b.home), topWords(a.homeWords)), nowTile('Landings, share pages', num(a.share), num(b.share), topWords(a.shareWords))];
  if (calendarSeason(a.day) || a.calendar + b.calendar > 0) visits.push(nowTile("Landings, the calendar's page", num(a.calendar), num(b.calendar), topWords(a.calendarWords)));
  visits.push(nowTile('Shares', num(a.shares), num(b.shares)));
  const hours = Math.floor(at.hoursGone);
  const minutes = Math.round((at.hoursGone - hours) * 60);
  return [
    '    <h2>Today so far</h2>',
    `    <p class="lead">Read at <strong>${esc(at.utc)}</strong> (${esc(at.oslo)}), ${esc(at.day)}: ${hours} h ${String(minutes).padStart(2, '0')} min into the UTC day. Beside each number, yesterday's whole day.</p>`,
    '    <h3>Games</h3>',
    tiles(games, 'now'),
    '    <h3>Landings and shares</h3>',
    tiles(visits, 'now'),
    about(
      [
        `Today is the UTC day so far, ${esc(a.day)}; yesterday is the whole UTC day before it, ${esc(b.day)}. Both come from the rows the rest of the page reads: nothing more is asked for them.`,
        `Games begun and Completed leave practice out, as the rest of the page does; Completion is one over the other. Door games are the advent calendar's, the play lines of kind Advent calendar, and are among the games begun too. Landings are people opening a page from outside the site: a home page (/, /nb/, /es/), a share page (a /p/ link, a daily's or a door's address), or the calendar's page, each with its most common words (the words of the launch log; none is no referrer). Shares are links and pictures shared from the app.`
      ],
      'How today is counted'
    )
  ].join('\n');
}
