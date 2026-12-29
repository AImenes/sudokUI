/**
 * "Ratings shown and puzzles chosen" on the dashboard
 * (worker/adminChosen.ts): games begun by the rating shown at the first
 * move, and new puzzles by how they were chosen, from one query of its
 * own; with no lines, with lines, with lines that do not say among them,
 * and when the query fails.
 */
import { describe, expect, it } from 'vitest';
import { CHOSEN_COLUMNS, CHOSEN_DAYS, SHARE_FROM, chosenBlock, chosenQuery, choicesFor, choicesOf } from '../worker/adminChosen';
import { DATASET } from '../worker/adminModel';
import { moreRowsOf, type MoreRow } from '../worker/adminMore';
import { ALONE, CHOSEN_HOW, HELPED, OFF, ON, RATINGS_SHOWN } from '../worker/telemetry';
import { decode } from '../worker/adminText';
import { CHOSEN_FROM, sampleRun, textOf } from './adminSample';

const NOW = new Date('2027-01-20T10:00:00Z');
const row = (day: string, event: string, n: number, words: Record<string, string> = {}) =>
  ({ ...({ day: `${day} 00:00:00`, event, kind: 'new', help: '', shown: '', personal: '', chosen: '', ...words } as Record<string, string>), n }) as MoreRow;
const none = { week: 0, before: 0, month: 0 };

/** a table's rows as the cells' texts, the head left out */
const cells = (html: string) =>
  [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].map(([, body]) => [...body.matchAll(/<tr>(.*?)<\/tr>/g)].map(([, tr]) => [...tr.matchAll(/<td>(.*?)<\/td>/g)].map(([, td]) => td)));

describe('the query', () => {
  it('is one small query of the dataset, weighed by the sampling, with nothing of who or where', () => {
    const sql = chosenQuery();
    expect(sql).toContain(`FROM ${DATASET}`);
    expect(sql).toContain('SUM(_sample_interval * double2) AS n');
    expect(sql).toContain('blob5 AS kind, blob8 AS help, blob9 AS shown, blob10 AS personal, blob11 AS chosen');
    expect(sql).toContain(`INTERVAL '${CHOSEN_DAYS + 1}' DAY`);
    expect(sql.endsWith('FORMAT JSON')).toBe(true);
    // neither the country, the language, the level, the version nor the time
    for (const place of ['blob1 ', 'blob2', 'blob3', 'blob4', 'blob6', 'blob7', 'double1 ']) expect(sql).not.toContain(place);
    for (const c of CHOSEN_COLUMNS) expect(sql).toMatch(new RegExp(`(AS ${c}\\b|GROUP BY.*\\b${c}\\b)`));
  });
});

describe('the counts', () => {
  const c = choicesOf(NOW, [
    // yesterday and the seventh day back: the last week
    row('2027-01-19', 'started', 5, { shown: 'hodoku', personal: OFF, chosen: 'level' }),
    row('2027-01-13', 'started', 3, { shown: 'hodoku', personal: ON, chosen: 'challenge' }),
    // the eighth and the fourteenth: the week before
    row('2027-01-12', 'started', 7, { shown: 'sudokui', personal: ON, chosen: 'level' }),
    row('2027-01-06', 'started', 1, { shown: 'hidden', personal: OFF, chosen: 'own' }),
    // the 28th day back is in, the 29th is not
    row('2026-12-23', 'started', 11, { shown: 'sudokui', personal: OFF, chosen: 'aim' }),
    row('2026-12-22', 'started', 1000, { shown: 'sudokui', personal: OFF, chosen: 'aim' }),
    // today: still coming in, left out
    row('2027-01-20', 'started', 400, { shown: 'hodoku', personal: ON, chosen: 'level' }),
    // a daily says which rating is shown, and has no way it was chosen
    row('2027-01-19', 'started', 20, { kind: 'daily', shown: 'sudokui', personal: ON }),
    // practice is no game in the page's numbers
    row('2027-01-19', 'started', 300, { kind: 'practice', shown: 'hodoku', personal: OFF }),
    // solves, with help, without, and by a line that says nothing of it
    row('2027-01-19', 'completed', 4, { chosen: 'level', help: ALONE }),
    row('2027-01-08', 'completed', 2, { chosen: 'level', help: HELPED }),
    // older versions: no words at all, on a start, a solve and a daily
    row('2027-01-18', 'started', 60),
    row('2027-01-18', 'completed', 30, { help: ALONE }),
    row('2027-01-18', 'started', 8, { kind: 'daily' }),
    // a word this page does not know (a newer Worker's point) is not said, and not lost
    row('2027-01-18', 'started', 2, { shown: 'other', personal: OFF, chosen: 'dice' })
  ])!;

  it('are of whole days: 7, the 7 before and 28, today left out', () => {
    expect(c.shown.hodoku).toEqual({ all: { week: 8, before: 0, month: 8 }, personal: { week: 3, before: 0, month: 3 } });
    expect(c.shown.sudokui).toEqual({ all: { week: 20, before: 7, month: 38 }, personal: { week: 20, before: 7, month: 27 } });
    expect(c.shown.hidden).toEqual({ all: { week: 0, before: 1, month: 1 }, personal: none });
    expect(c.chosen.level).toEqual({ begun: { week: 5, before: 7, month: 12 }, solved: { week: 4, before: 2, month: 6 }, alone: { week: 4, before: 0, month: 4 } });
    expect(c.chosen.challenge.begun).toEqual({ week: 3, before: 0, month: 3 });
    expect(c.chosen.aim.begun).toEqual({ week: 0, before: 0, month: 11 });
    expect(c.chosen.own.begun).toEqual({ week: 0, before: 1, month: 1 });
    expect(c.chosen.nightmare).toEqual({ begun: none, solved: none, alone: none });
  });

  it('keep the games that do not say in a place of their own', () => {
    expect(c.shown['']).toEqual({ all: { week: 70, before: 0, month: 70 }, personal: none });
    expect(c.chosen['']).toEqual({ begun: { week: 62, before: 0, month: 62 }, solved: { week: 30, before: 0, month: 30 }, alone: { week: 30, before: 0, month: 30 } });
  });

  it('know the first day a game said, today among them, and none before there is one', () => {
    expect(c.since).toBe('2026-12-23');
    expect(choicesOf(NOW, [row('2027-01-20', 'started', 1, { shown: 'hodoku', personal: OFF, chosen: 'level' })])!.since).toBe('2027-01-20');
    expect(choicesOf(NOW, [row('2027-01-18', 'started', 60)])!.since).toBeNull();
    expect(choicesOf(NOW, null)).toBeNull();
  });
});

describe('the block', () => {
  const LONG = [
    row('2027-01-19', 'started', 30, { shown: 'hodoku', personal: OFF, chosen: 'level' }),
    row('2027-01-12', 'started', 20, { shown: 'hodoku', personal: ON, chosen: 'level' }),
    row('2027-01-12', 'started', 49, { shown: 'sudokui', personal: ON, chosen: 'surprise' }),
    row('2027-01-12', 'started', 1, { shown: 'hidden', personal: ON, chosen: 'challenge' }),
    row('2027-01-19', 'completed', 40, { chosen: 'level', help: ALONE }),
    row('2027-01-19', 'completed', 10, { chosen: 'level', help: HELPED }),
    row('2027-01-19', 'completed', 49, { chosen: 'surprise', help: ALONE }),
    row('2027-01-15', 'started', 1200),
    row('2027-01-15', 'completed', 700, { help: ALONE })
  ];

  it('has a row for every word, a share only of enough games, and Not said apart from the sums', () => {
    expect(SHARE_FROM).toBe(50);
    const [shown, chosen] = cells(chosenBlock(choicesOf(NOW, LONG), NOW).body);
    expect(shown).toEqual([
      ['HoDoKu', '30', '20', '50', '50%'],
      ['of them, personal rating on', '0', '20', '20', '40%'],
      ['sudokUI', '0', '49', '49', '49%'],
      // of 49 games: too few for a share
      ['of them, personal rating on', '0', '49', '49', '—'],
      ['Hidden while playing', '0', '1', '1', '1%'],
      ['of them, personal rating on', '0', '1', '1', '—'],
      ['All that say', '30', '70', '100', ''],
      ['of them, personal rating on', '0', '70', '70', '70%'],
      ['Not said', '1,200', '0', '1,200', '']
    ]);
    expect(chosen).toHaveLength(CHOSEN_HOW.length + 2);
    expect(shown).toHaveLength(2 * RATINGS_SHOWN.length + 3);
    expect(chosen[0]).toEqual(['A level from the list', '30', '20', '50', '50%', '50', '40', '80%']);
    expect(chosen.find((r) => r[0] === 'Surprise me')).toEqual(['Surprise me', '0', '49', '49', '49%', '49', '49', '—']);
    expect(chosen.find((r) => r[0] === 'Nightmare')).toEqual(['Nightmare', '0', '0', '0', '0%', '0', '0', '—']);
    expect(chosen.at(-2)).toEqual(['All that say', '30', '70', '100', '', '99', '89', '90%']);
    expect(chosen.at(-1)).toEqual(['Not said', '1,200', '0', '1,200', '', '700', '700', '100%']);
  });

  it('says what the numbers are: games and not people, no share given up, the day the words began, and the floor', () => {
    const note = textOf(chosenBlock(choicesOf(NOW, LONG), NOW).note!);
    for (const words of [
      'These are games, not people: one player can be all of a small number.',
      'Begun and solved in the same days are not the same games, so the gap between them is not games given up.',
      'The app says this from version 2.2.3 on; the first game that did was counted on 2027-01-12.',
      'never spread over the other rows',
      'a share is of 28 days, and only of 50 games or more.'
    ])
      expect(note).toContain(words);
    // once every day shown is after the first, the day is no longer known from the rows, and not said
    const old = chosenBlock(choicesOf(NOW, [row('2026-12-23', 'started', 1, { shown: 'hodoku', personal: OFF, chosen: 'level' })]), NOW);
    expect(textOf(old.note!)).toContain('from version 2.2.3 on.');
  });

  it('stands with noughts before any game has said, and says so', () => {
    for (const rows of [[], [row('2027-01-15', 'started', 1200)]]) {
      const b = chosenBlock(choicesOf(NOW, rows), NOW);
      expect(b.failed).toBeUndefined();
      expect(textOf(b.note!)).toContain('no game has said it yet.');
      const [shown, chosen] = cells(b.body);
      expect(shown[0]).toEqual(['HoDoKu', '0', '0', '0', '—']);
      expect(shown.at(-1)![3]).toBe(rows.length ? '1,200' : '0');
      expect(chosen[0]).toEqual(['A level from the list', '0', '0', '0', '—', '0', '0', '—']);
      expect(b.body).not.toContain('NaN');
    }
  });

  it('says so when its query failed: refused, not JSON, or never answered', async () => {
    const env = { ADMIN_ACCOUNT_ID: 'a', ADMIN_TOKEN: 't' };
    const from = (answer: () => Response) => choicesFor(env, NOW, (async () => answer()) as typeof fetch, 'https://api.example/sql');
    expect(await from(() => new Response('no', { status: 500 }))).toBeNull();
    expect(await from(() => new Response('<html>'))).toBeNull();
    for (const body of [{}, { data: null }, { data: [{}] }, { data: [{ ...LONG[0], n: 'unknown' }] }]) {
      expect(await from(() => Response.json(body))).toBeNull();
    }
    expect(await from(() => Response.json({ data: [] }))).toEqual(choicesOf(NOW, []));
    expect(
      await from(() => {
        throw new TypeError('offline');
      })
    ).toBeNull();
    expect(await from(() => new Response(JSON.stringify({ data: LONG })))).toEqual(choicesOf(NOW, moreRowsOf({ data: LONG }, CHOSEN_COLUMNS)));
    const b = chosenBlock(null, NOW);
    expect(b).toEqual({ title: 'Ratings shown and puzzles chosen', body: '<p class="meta">The analytics API could not be read for this table.</p>', failed: true });
  });
});

describe('on the page', () => {
  /** the page as text, and the page without it */
  const FIELD = /<textarea id="page-text"[^>]*>([\s\S]*?)<\/textarea>/;
  const at = new Date('2026-12-28T10:00:00Z');

  it('stands under What they play, asked once, and in the page as text', async () => {
    const { status, html, asked } = await sampleRun(at);
    expect(status).toBe(200);
    expect(asked.filter((sql) => sql === chosenQuery())).toHaveLength(1);
    const text = decode(html.match(FIELD)![1]);
    for (const words of ['Ratings shown and puzzles chosen', 'Hidden while playing', 'of them, personal rating on', 'Their own: typed, pasted or scanned', 'Not said', CHOSEN_FROM]) expect(text).toContain(words);
    const title = html.indexOf('Ratings shown and puzzles chosen');
    expect(title).toBeGreaterThan(html.indexOf('What they play'));
  });

  it('is the only part that goes when its query is refused', async () => {
    const whole = await sampleRun(at);
    const { status, html } = await sampleRun(at, { refuse: (sql) => sql === chosenQuery() });
    expect(status).toBe(200);
    const text = textOf(html.replace(FIELD, ''));
    expect(decode(html.match(FIELD)![1])).toContain('The analytics API could not be read for this table.');
    expect(text.split('The analytics API could not be read for this table.')).toHaveLength(2);
    expect(text).not.toContain('Hidden while playing');
    // the neighbours read as before
    for (const title of [...whole.html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((m) => textOf(m[1]))) expect(text).toContain(title);
  });
});
