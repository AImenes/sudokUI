/**
 * The player's record (src/state/stats.ts): unaided and hinted uses per
 * technique, the game tally, band records, the daily streak, the "learn
 * next" order and the game summed up in a sentence.
 */
import { describe, it, expect, beforeEach } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k)
};

const { useStats, dailyStreak, learnNextScore, gameSummary } = await import('../src/state/stats');

describe('stats', () => {
  beforeEach(() => useStats.getState().newGame());

  it('counts unaided and hinted uses per technique, and the game tally', () => {
    const s = useStats.getState();
    s.recordUnaided('NAKED_SINGLE');
    s.recordUnaided('NAKED_SINGLE');
    s.recordUnaided('X_WING');
    s.recordHinted('XY_WING');
    s.recordUnaided(null);
    s.recordError();
    const st = useStats.getState();
    expect(st.techs.NAKED_SINGLE?.unaided).toBe(2);
    expect(st.techs.X_WING?.unaided).toBe(1);
    expect(st.techs.XY_WING).toMatchObject({ unaided: 0, hinted: 1 });
    expect(st.techs.XY_WING?.lastUsed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(st.game).toEqual({ unaided: { NAKED_SINGLE: 2, X_WING: 1 }, hinted: { XY_WING: 1 }, errors: 1, beyond: 1 });
    useStats.getState().newGame();
    expect(useStats.getState().game.errors).toBe(0);
    expect(useStats.getState().techs.X_WING?.unaided).toBe(1);
    expect(JSON.parse(store.get('sudokui-stats-v1')!).state.techs.X_WING.unaided).toBe(1);
  });

  it('credits that come back late: counted as due until in, never in another game\'s tally, and kept in memory only', () => {
    const s = useStats.getState();
    const a = s.creditAsked();
    const b = s.creditAsked();
    const c = s.creditAsked();
    expect(useStats.getState().pending).toBe(3);
    s.creditCame(a, 'FULL_HOUSE');
    s.creditCame(b, null);
    // no worker to ask: nothing to credit, and nothing due
    s.creditCame(c, undefined);
    expect(useStats.getState().pending).toBe(0);
    expect(useStats.getState().game).toMatchObject({ unaided: { FULL_HOUSE: 1 }, beyond: 1 });
    // a move made, then a new game before its credit is in
    const late = useStats.getState().creditAsked();
    const fullHouses = useStats.getState().techs.FULL_HOUSE!.unaided;
    useStats.getState().newGame();
    expect(useStats.getState().pending).toBe(0);
    useStats.getState().creditCame(late, 'FULL_HOUSE');
    expect(useStats.getState().game).toEqual({ unaided: {}, hinted: {}, errors: 0, beyond: 0 });
    expect(useStats.getState().pending).toBe(0);
    // the move was the player's own all the same
    expect(useStats.getState().techs.FULL_HOUSE!.unaided).toBe(fullHouses + 1);
    // a kept game's tally back on the board: the one before it has no credit in it either
    const other = useStats.getState().creditAsked();
    useStats.getState().setGame({ unaided: { NAKED_SINGLE: 4 }, hinted: {}, errors: 0, beyond: 0 });
    useStats.getState().creditCame(other, 'HIDDEN_SINGLE');
    expect(useStats.getState().game.unaided).toEqual({ NAKED_SINGLE: 4 });
    expect(JSON.parse(store.get('sudokui-stats-v1')!).state.pending).toBeUndefined();
  });

  it('keeps band records and the daily days', () => {
    const s = useStats.getState();
    s.recordSolve('Hard', 600_000, false);
    s.recordSolve('Hard', 400_000, true, '2026-10-02');
    s.recordSolve('Hard', 500_000, true, '2026-10-02');
    const b = useStats.getState().bands.Hard!;
    // every solve is timed unless said otherwise; the figures from before
    // timed records (bestMs, totalMs) are no build's to write any more
    expect(b).toEqual({ solves: 3, unassisted: 2, bestMs: 0, totalMs: 0, timed: { solves: 3, bestMs: 400_000, totalMs: 1_500_000 } });
    expect(useStats.getState().dailyDays).toEqual(['2026-10-02']);
  });

  it('streak: days in a row ending today or yesterday', () => {
    const now = new Date('2026-10-02T12:00:00Z');
    expect(dailyStreak([], now)).toBe(0);
    expect(dailyStreak(['2026-10-02'], now)).toBe(1);
    expect(dailyStreak(['2026-09-30', '2026-10-01'], now)).toBe(2);
    expect(dailyStreak(['2026-09-29', '2026-09-30'], now)).toBe(0);
    expect(dailyStreak(['2026-09-28', '2026-09-30', '2026-10-01', '2026-10-02'], now)).toBe(3);
  });

  it('learn next: worth divided by unaided use', () => {
    expect(learnNextScore('X_WING', {})).toBeGreaterThan(0);
    expect(learnNextScore('X_WING', { X_WING: { unaided: 3, hinted: 0, lastUsed: '' } })).toBeCloseTo(learnNextScore('X_WING', {}) / 4);
  });

  it('sums a game up in a sentence', () => {
    expect(gameSummary({ unaided: {}, hinted: {}, errors: 0, beyond: 0 })).toBe('');
    expect(
      gameSummary({ unaided: { HIDDEN_SINGLE: 12, NAKED_SINGLE: 31, X_WING: 1 }, hinted: { XY_WING: 1 }, errors: 2, beyond: 1 })
    ).toBe(
      '45 moves of your own: 31 × Naked Single, 12 × Hidden Single, 1 × X-Wing, and 1 move beyond the catalogue. From hints: 1 × XY-Wing. 2 wrong digits.'
    );
    // a technique name has no reliable plural: one form for every count
    expect(gameSummary({ unaided: { LOCKED_CANDIDATES_1: 3, SWORDFISH: 2, SIMPLE_COLORS: 2 }, hinted: {}, errors: 0, beyond: 0 })).toBe(
      '7 moves of your own: 3 × Locked Candidates (Pointing), 2 × Swordfish, 2 × Simple Colors.'
    );
    // every move beyond the catalogue: one count, never read as two
    expect(gameSummary({ unaided: {}, hinted: {}, errors: 0, beyond: 3 })).toBe('3 moves of your own, all beyond the catalogue.');
    expect(gameSummary({ unaided: {}, hinted: {}, errors: 0, beyond: 1 })).toBe('1 move of your own, beyond the catalogue.');
  });
});

describe('the streak on local dates', () => {
  it('counts the local day, even when UTC has moved on or not yet arrived', async () => {
    const { dailyStreak } = await import('../src/state/stats');
    const { localDateKey } = await import('../src/content/dailies');
    // half past midnight, local time: the day is today's local date whatever UTC says
    const lateNight = new Date(2026, 9, 2, 0, 30);
    const key = localDateKey(lateNight);
    expect(key).toBe('2026-10-02');
    expect(dailyStreak([key], lateNight)).toBe(1);
    expect(dailyStreak(['2026-09-30', '2026-10-01'], lateNight)).toBe(2);
    // a quarter to midnight is still the same local day
    const nearMidnight = new Date(2026, 9, 2, 23, 45);
    expect(dailyStreak(['2026-10-01', '2026-10-02'], nearMidnight)).toBe(2);
  });
});

describe('band records from before HoDoKu\'s five levels', () => {
  it('fold into the level each band lay in: solves, unassisted and time add up, the best is the faster', async () => {
    const { foldBands } = await import('../src/state/stats');
    const old = {
      Beginner: { solves: 4, unassisted: 3, bestMs: 200_000, totalMs: 1_000_000 },
      Easy: { solves: 2, unassisted: 2, bestMs: 300_000, totalMs: 700_000 },
      Medium: { solves: 1, unassisted: 0, bestMs: 500_000, totalMs: 500_000 },
      Tricky: { solves: 3, unassisted: 1, bestMs: 0, totalMs: 2_000_000 },
      Hard: { solves: 1, unassisted: 1, bestMs: 900_000, totalMs: 900_000 },
      Nightmare: { solves: 1, unassisted: 1, bestMs: 4_000_000, totalMs: 4_000_000 },
      Bogus: { solves: 9, unassisted: 9, bestMs: 1, totalMs: 9 }
    };
    const folded = foldBands(old);
    expect(folded).toEqual({
      Easy: { solves: 6, unassisted: 5, bestMs: 200_000, totalMs: 1_700_000 },
      Medium: { solves: 1, unassisted: 0, bestMs: 500_000, totalMs: 500_000 },
      // a best of 0 is no best: the other record's stands
      Hard: { solves: 4, unassisted: 2, bestMs: 900_000, totalMs: 2_900_000 },
      Extreme: { solves: 1, unassisted: 1, bestMs: 4_000_000, totalMs: 4_000_000 }
    });
    // folding again changes nothing
    expect(foldBands(folded)).toEqual(folded);
  });

  it('are folded when the device\'s record is read, and a solve after adds to the level', async () => {
    store.set(
      'sudokui-stats-v1',
      JSON.stringify({
        state: {
          techs: { X_WING: { unaided: 2, hinted: 0, lastUsed: '2026-10-01' } },
          bands: {
            Tricky: { solves: 2, unassisted: 1, bestMs: 700_000, totalMs: 1_500_000 },
            Hard: { solves: 1, unassisted: 1, bestMs: 800_000, totalMs: 800_000 }
          },
          dailyDays: ['2026-10-02']
        },
        version: 0
      })
    );
    await useStats.persist.rehydrate();
    const s = useStats.getState();
    expect(s.bands).toEqual({ Hard: { solves: 3, unassisted: 2, bestMs: 700_000, totalMs: 2_300_000 } });
    expect(s.techs.X_WING?.unaided).toBe(2);
    expect(s.dailyDays).toEqual(['2026-10-02']);
    s.recordSolve('Hard', 600_000, true);
    // a completion for the level; the old best and total stay as they were,
    // and the timed record starts with this solve
    expect(useStats.getState().bands.Hard).toEqual({ solves: 4, unassisted: 3, bestMs: 700_000, totalMs: 2_300_000, timed: { solves: 1, bestMs: 600_000, totalMs: 600_000 } });
    // and the device keeps the five from then on
    expect(Object.keys(JSON.parse(store.get('sudokui-stats-v1')!).state.bands)).toEqual(['Hard']);
  });
});
