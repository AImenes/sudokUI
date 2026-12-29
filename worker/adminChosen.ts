/**
 * What a game says of the player's choices, on the dashboard (admin.ts)
 * since 2.2.3 (the owner's decision of 28 December 2026): which rating the
 * player has chosen to see and whether the personal rating is on, as a
 * start's line says (telemetry.ts, RATINGS_SHOWN, ON), and how the puzzle
 * of a new game was chosen, as its start's and its solve's say
 * (CHOSEN_HOW). Counts first, and a share only from SHARE_FROM games; a
 * game that does not say is counted as such and never spread over the
 * others. Nothing here is set against a country, a language or a time.
 *
 * One small query of its own; when it fails the block says so, and the
 * rest of the page stands.
 */
import { DATASET } from './adminModel';
import { cue, esc, keepDates, type Block } from './adminHtml';
import { reportRows, type MoreEnv, type MoreRow } from './adminMore';
import { ALONE, CHOSEN_HOW, ON, RATINGS_SHOWN, type ChosenHow, type RatingShown } from './telemetry';

/** how many whole UTC days before today the block goes back, with the last 7 and the 7 before them beside */
export const CHOSEN_DAYS = 28;
/** a share is shown only of this many games or more: below it one player's games could be most of them */
export const SHARE_FROM = 50;
/** the version of the app whose games were the first to say any of it */
const SAID_FROM = '2.2.3';

/** starts and solves per UTC day, kind of game, help (blob8), rating shown (blob9), personal rating (blob10) and way chosen (blob11) */
export const chosenQuery = () =>
  [
    "SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, index1 AS event, blob5 AS kind, blob8 AS help, blob9 AS shown, blob10 AS personal, blob11 AS chosen, SUM(_sample_interval * double2) AS n",
    `FROM ${DATASET}`,
    `WHERE timestamp > NOW() - INTERVAL '${CHOSEN_DAYS + 1}' DAY AND (index1 = 'started' OR index1 = 'completed')`,
    'GROUP BY day, event, kind, help, shown, personal, chosen ORDER BY day FORMAT JSON'
  ].join(' ');

/** the columns the block reads of the query's answer */
export const CHOSEN_COLUMNS = ['day', 'event', 'kind', 'help', 'shown', 'personal', 'chosen'];

/** a count over the last 7 whole days, the 7 before them, and the CHOSEN_DAYS */
export interface Spans {
  week: number;
  before: number;
  month: number;
}

/** games begun with one rating shown, and of them the ones with the personal rating on */
export interface ShownRow {
  all: Spans;
  personal: Spans;
}

/** new games whose puzzle was chosen one way */
export interface ChosenRow {
  begun: Spans;
  solved: Spans;
  /** of the solves, the ones that say no help was used */
  alone: Spans;
}

export interface Choices {
  /** by what the start said; '' for a game that does not say */
  shown: Record<RatingShown | '', ShownRow>;
  chosen: Record<ChosenHow | '', ChosenRow>;
  /** the first day in these CHOSEN_DAYS, or today, with a game that says; null for none */
  since: string | null;
}

const none = (): Spans => ({ week: 0, before: 0, month: 0 });
const plus = (a: Spans, b: Spans): Spans => ({ week: a.week + b.week, before: a.before + b.before, month: a.month + b.month });
const dayBefore = (now: Date, back: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - back)).toISOString().slice(0, 10);

/** the block's numbers from the answer's rows; null when the query failed */
export function choicesOf(now: Date, rows: MoreRow[] | null): Choices | null {
  if (!rows) return null;
  const back = new Map(Array.from({ length: CHOSEN_DAYS + 1 }, (_, i) => [dayBefore(now, i), i]));
  const shown = Object.fromEntries([...RATINGS_SHOWN, ''].map((w) => [w, { all: none(), personal: none() }])) as Choices['shown'];
  const chosen = Object.fromEntries([...CHOSEN_HOW, ''].map((w) => [w, { begun: none(), solved: none(), alone: none() }])) as Choices['chosen'];
  let since: string | null = null;
  for (const r of rows) {
    const day = r.day.slice(0, 10);
    const ago = back.get(day);
    // (practice is no game in the page's numbers, and none here)
    if (ago === undefined || r.kind === 'practice') continue;
    if ((r.shown || r.chosen) && (!since || day < since)) since = day;
    // today is not a whole day yet
    if (!ago) continue;
    const add = (s: Spans) => {
      s.month += r.n;
      if (ago <= 7) s.week += r.n;
      else if (ago <= 14) s.before += r.n;
    };
    if (r.event === 'started') {
      const row = shown[r.shown as RatingShown] ?? shown[''];
      add(row.all);
      if (r.personal === ON) add(row.personal);
    }
    if (r.kind !== 'new') continue;
    const row = chosen[r.chosen as ChosenHow] ?? chosen[''];
    if (r.event === 'started') add(row.begun);
    else {
      add(row.solved);
      if (r.help === ALONE) add(row.alone);
    }
  }
  return { shown, chosen, since };
}

// ---- the block ------------------------------------------------------------------

const RATING_LABELS: Record<RatingShown, string> = { hodoku: 'HoDoKu', sudokui: 'sudokUI', hidden: 'Hidden while playing' };
const CHOSEN_LABELS: Record<ChosenHow, string> = {
  level: 'A level from the list',
  beginner: 'Beginner',
  nightmare: 'Nightmare',
  logo: 'An S puzzle',
  aim: 'A rating aimed at',
  challenge: 'Challenge me',
  surprise: 'Surprise me',
  own: 'Their own: typed, pasted or scanned',
  other: 'Some other way'
};
const num = (n: number) => Math.round(n).toLocaleString('en-GB');
/** a share, from SHARE_FROM games on; a dash below */
export const choiceShare = (part: number, whole: number) => (whole >= SHARE_FROM ? `${Math.round((100 * part) / whole)}%` : '—');
const table = (head: string[], rows: string[][]) =>
  `${cue(head.length, true)}    <div class="wide"><table class="labels">
      <thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>
${rows.map((cells) => `      <tr>${cells.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n')}
      </tbody>
    </table></div>`;
const spans = (s: Spans) => [num(s.week), num(s.before), num(s.month)];

const TITLE = 'Ratings shown and puzzles chosen';

/** the two tables as one block; a query that failed says so */
export function chosenBlock(c: Choices | null, now: Date): Block {
  if (!c) return { title: TITLE, body: '<p class="meta">The analytics API could not be read for this table.</p>', failed: true };
  const said = RATINGS_SHOWN.map((w) => c.shown[w]).reduce((a, b) => ({ all: plus(a.all, b.all), personal: plus(a.personal, b.personal) }));
  const PERSONAL = 'of them, personal rating on';
  const shownRows = [
    ...RATINGS_SHOWN.flatMap((w) => {
      const { all, personal } = c.shown[w];
      return [
        [RATING_LABELS[w], ...spans(all), choiceShare(all.month, said.all.month)],
        [PERSONAL, ...spans(personal), choiceShare(personal.month, all.month)]
      ];
    }),
    ['All that say', ...spans(said.all), ''],
    [PERSONAL, ...spans(said.personal), choiceShare(said.personal.month, said.all.month)],
    ['Not said', ...spans(c.shown[''].all), '']
  ];
  const told = CHOSEN_HOW.map((w) => c.chosen[w]).reduce((a, b) => ({ begun: plus(a.begun, b.begun), solved: plus(a.solved, b.solved), alone: plus(a.alone, b.alone) }));
  const chosenRow = (label: string, r: ChosenRow, part: string) => [label, ...spans(r.begun), part, num(r.solved.month), num(r.alone.month), choiceShare(r.alone.month, r.solved.month)];
  const chosenRows = [
    ...CHOSEN_HOW.map((w) => chosenRow(CHOSEN_LABELS[w], c.chosen[w], choiceShare(c.chosen[w].begun.month, told.begun.month))),
    chosenRow('All that say', told, ''),
    chosenRow('Not said', c.chosen[''], '')
  ];
  const from = !c.since
    ? `The app says this from version ${SAID_FROM} on, and no game has said it yet.`
    : `The app says this from version ${SAID_FROM} on${c.since > dayBefore(now, CHOSEN_DAYS) ? `; the first game that did was counted on ${c.since}` : ''}.`;
  return {
    title: TITLE,
    note: keepDates(
      `These are games, not people: one player can be all of a small number. Begun and solved in the same days are not the same games, so the gap between them is not games given up. ${from} Not said is games from older versions, and new games that came back after the app was closed or reloaded, as how a puzzle was chosen is not stored on the device. It is never spread over the other rows. Whole UTC days, today left out; a share is of ${CHOSEN_DAYS} days, and only of ${SHARE_FROM} games or more.`
    ),
    body: [
      '    <p class="meta">Games begun, by the rating shown at the first move. Practice is left out.</p>',
      table(['Rating shown', 'Last 7 days', 'The 7 before', `Last ${CHOSEN_DAYS} days`, 'Share'], shownRows),
      '    <p class="meta">New games, by how the puzzle was chosen.</p>',
      table(['How chosen', 'Begun, 7 days', 'The 7 before', `Begun, ${CHOSEN_DAYS} days`, 'Share begun', `Solved, ${CHOSEN_DAYS} days`, 'Solved without help', 'Share without help'], chosenRows)
    ].join('\n'),
    about: [
      'The rating shown is the setting as it stands at the first move: HoDoKu, sudokUI, or hidden with Hide difficulty while playing on. A game that Surprise me hid counts by the setting; how it was chosen says the rest. Personal rating on is a setting too: the app then shows the player their own number and title, once they have them. The number and the title are never sent. A solve does not say which rating is shown, as its line has a time.',
      `New games only: a daily, a door, practice and a shared link say what they are already. A level from the list is one of HoDoKu's five in the New puzzle dialog; Beginner and Nightmare are its own two. A rating aimed at counts both scales, and never says the number. Some other way is mostly the first game the app opens by itself for a new visitor, and a puzzle opened from a Learn page or the rating page. Restart keeps the word, a reload does not: a game finished after one is Not said among the solves, so the solves here are fewer than there were.`
    ],
    aboutTitle: 'How these choices are counted'
  };
}

/** runs the block's query; a query that fails leaves the block saying so */
export async function choicesFor(env: MoreEnv, now: Date, doFetch: typeof fetch, api: string): Promise<Choices | null> {
  try {
    const res = await doFetch(api, {
      method: 'POST',
      headers: { authorization: `Bearer ${env.ADMIN_TOKEN}`, 'content-type': 'text/plain; charset=utf-8' },
      body: chosenQuery()
    });
    if (!res.ok) return null;
    return choicesOf(now, reportRows(JSON.parse(await res.text()), CHOSEN_COLUMNS));
  } catch {
    return null;
  }
}
