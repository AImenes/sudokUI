/**
 * Saves that stand in the browser before the app starts, as they do for
 * every returning player. A store reads its save while its module is still
 * being loaded, so what it reads the save with must be there already: a
 * constant further down the file is not. When reading throws, zustand says
 * nothing and starts empty, and the next write puts that over the save.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const disk = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => disk.get(k) ?? null,
  setItem: (k: string, v: string) => void disk.set(k, v),
  removeItem: (k: string) => void disk.delete(k)
};

beforeEach(() => {
  disk.clear();
  vi.resetModules();
});
afterEach(() => vi.resetModules());

const save = (key: string, state: unknown, version = 0) => disk.set(key, JSON.stringify({ state, version }));
const band = (solves: number, bestMs: number, totalMs: number) => ({ solves, unassisted: solves - 1, bestMs, totalMs });

describe('a record from the time of eight bands (before 23 October 2026)', () => {
  it('two bands of one level are added together, and everything beside them stays', async () => {
    const techs = { NAKED_SINGLE: { unaided: 40, hinted: 0, lastUsed: '2026-10-20' }, X_WING: { unaided: 2, hinted: 1, lastUsed: '2026-10-19' } };
    save('sudokui-stats-v1', {
      techs,
      bands: { Beginner: band(12, 200_000, 3_000_000), Easy: band(5, 180_000, 1_200_000), Medium: band(3, 400_000, 1_500_000), Tricky: band(2, 900_000, 1_900_000), Hard: { ...band(1, 0, 0), timed: { solves: 1, bestMs: 800_000, totalMs: 800_000 } } },
      dailyDays: ['2026-10-18', '2026-10-19'],
      game: { unaided: {}, hinted: {}, errors: 0, beyond: 0 }
    });
    const { useStats } = await import('../src/state/stats');
    const whole = () => useStats.getState();
    expect(useStats.persist.hasHydrated()).toBe(true);
    expect(whole().bands).toEqual({
      Easy: { solves: 17, unassisted: 15, bestMs: 180_000, totalMs: 4_200_000 },
      Medium: band(3, 400_000, 1_500_000),
      Hard: { solves: 3, unassisted: 1, bestMs: 900_000, totalMs: 1_900_000, timed: { solves: 1, bestMs: 800_000, totalMs: 800_000 } }
    });
    expect(whole().techs).toEqual(techs);
    expect(whole().dailyDays).toEqual(['2026-10-18', '2026-10-19']);
    // and the next write keeps it
    whole().newGame();
    expect(JSON.parse(disk.get('sudokui-stats-v1')!).state).toMatchObject({ bands: { Easy: { solves: 17 } }, techs });
  });
});

/** every store that keeps a save, each with one that uses all that reads it */
const LEVEL_NAMES = ['Beginner', 'Easy', 'Medium', 'Tricky', 'Hard', 'Unfair', 'Extreme', 'Nightmare'];
const PUZZLE = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const SAVES: [string, string, () => Promise<{ persist: { hasHydrated: () => boolean } }>, unknown, number][] = [
  ['stats', 'sudokui-stats-v1', async () => (await import('../src/state/stats')).useStats, { bands: Object.fromEntries(LEVEL_NAMES.map((name) => [name, { ...band(2, 1000, 3000), timed: { solves: 1, bestMs: 900, totalMs: 900 } }])), logoRecords: { 'Easy.1': 5000, 'Hard.2': null } }, 0],
  ['dailyStats', 'sudokui-daily-v1', async () => (await import('../src/state/dailyStats')).useDailyStats, { played: { 80: { date: '2026-12-24', level: 'Hard', score: 1, seconds: 500, assisted: false } }, helped: { 80: 'told' }, summaries: {} }, 0],
  ['settings', 'sudokui-settings-v1', async () => (await import('../src/state/settings')).useSettings, { theme: 'rose', keepCorners: true }, 0],
  ['game', 'sudokui-game-v1', async () => (await import('../src/state/gameStore')).useGame, { info: { puzzle: PUZZLE, solution: PUZZLE.replaceAll('.', '1'), level: 'Tricky', score: 900 }, setAside: { info: { puzzle: PUZZLE, solution: PUZZLE.replaceAll('.', '1'), level: 'Nightmare', score: 9000 }, cells: [] } }, 0],
  ['ratingHistory', 'sudokui-rating-v1', async () => (await import('../src/state/ratingHistory')).useRatingHistory, { engine: '1.0', lines: [`abcdefghijkl ${PUZZLE.replaceAll('.', '0')} 2026-12-24 1 alone`], notes: { [PUZZLE.replaceAll('.', '0')]: {} }, title: 3 }, 1],
  ['history', 'sudokui-history-v1', async () => (await import('../src/state/history')).useHistory, { name: 'abcdefghijkl', since: '2026-12-20', start: 'Easy.solved=2', counted: true, own: { bcdefghijklm: 'Hard.solved=1' }, others: {}, bests: { Easy: [1, 2] }, s: {}, days: ['2026-12-24'], doors: ['2026-5'], stops: [80] }, 1]
];
describe('a save that stands there before the module is loaded is read, whole', () => {
  it.each(SAVES)('%s', async (_, key, load, state, version) => {
    save(key, state, version);
    const store = await load();
    // (false when reading it threw)
    expect(store.persist.hasHydrated()).toBe(true);
  });

  it('these are all the stores there are', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const kept = readdirSync('src/state').filter((file) => /\bpersist(<[^>]*>)?\(/.test(readFileSync(`src/state/${file}`, 'utf8')));
    expect(kept.map((file) => file.replace('.ts', '')).sort()).toEqual(SAVES.map(([name]) => (name === 'game' ? 'gameStore' : name)).sort());
  });
});

describe('a save with one damaged part: that part is left out, the rest is read, and the page of the past can be drawn', () => {
  const techs = { X_WING: { unaided: 2, hinted: 1, lastUsed: '2026-12-19' } };
  const stats = {
    techs,
    game: { unaided: { X_WING: 1 }, hinted: {}, errors: 1, beyond: 0 },
    bands: { Hard: band(3, 400_000, 1_500_000) },
    dailyDays: ['2026-12-18', '2026-12-19'],
    logoRecords: { 's1-Easy-1': 5000 }
  };
  const played = { 80: { date: '2026-12-24', level: 'Hard', score: 1, seconds: 500, assisted: false } };
  const daily = { tokens: { 80: 'one' }, submitted: { 80: 500 }, pending: {}, played, summaries: { 80: { no: 80, count: 3, median: null } }, helped: { 81: 'used' } };
  const drawn = async () => {
    const { progressOf, useHistory } = await import('../src/state/history');
    const { useStats } = await import('../src/state/stats');
    const { useDailyStats } = await import('../src/state/dailyStats');
    return progressOf(useStats.getState(), useDailyStats.getState().played, useHistory.getState());
  };

  it('the record', async () => {
    const { useStats } = await import('../src/state/stats');
    const empty = { techs: {}, game: { unaided: {}, hinted: {}, errors: 0, beyond: 0 }, bands: {}, dailyDays: [], logoRecords: {} };
    for (const [part, none] of Object.entries(empty)) {
      for (const bad of [null, 5, 'x', part === 'dailyDays' ? {} : []]) {
        useStats.setState(empty);
        save('sudokui-stats-v1', { ...stats, [part]: bad });
        await useStats.persist.rehydrate();
        expect(useStats.getState(), `${part}: ${JSON.stringify(bad)}`).toMatchObject({ ...stats, [part]: none });
        expect(await drawn()).toBeTruthy();
      }
    }
    save('sudokui-stats-v1', { ...stats, techs: { ...techs, SKYSCRAPER: null }, game: { unaided: null, errors: 2 }, bands: { ...stats.bands, Easy: 3 }, dailyDays: [null, '2026-12-19'] });
    await useStats.persist.rehydrate();
    expect(useStats.getState()).toMatchObject({ techs, game: { unaided: {}, hinted: {}, errors: 2, beyond: 0 }, bands: stats.bands, dailyDays: ['2026-12-19'] });
    expect(Object.keys(useStats.getState().techs)).toEqual(['X_WING']);
    // and the next write is of a whole record again
    useStats.getState().recordHinted('SKYSCRAPER');
    expect(JSON.parse(disk.get('sudokui-stats-v1')!).state).toMatchObject({ techs: { ...techs, SKYSCRAPER: { hinted: 1 } }, bands: stats.bands });
  });

  it('the dailies', async () => {
    const { useDailyStats } = await import('../src/state/dailyStats');
    const empty = { tokens: {}, submitted: {}, pending: {}, stats: {}, played: {}, helped: {} };
    const { summaries, ...rest } = daily;
    const whole = { ...rest, stats: summaries };
    for (const part of ['tokens', 'submitted', 'pending', 'played', 'summaries', 'helped']) {
      for (const bad of [null, 5, 'x', []]) {
        useDailyStats.setState(empty);
        save('sudokui-daily-v1', { ...daily, [part]: bad }, 2);
        await useDailyStats.persist.rehydrate();
        expect(useDailyStats.getState(), `${part}: ${JSON.stringify(bad)}`).toMatchObject({ ...whole, [part === 'summaries' ? 'stats' : part]: {} });
        await expect(useDailyStats.getState().flushPending()).resolves.toBeUndefined();
        expect(await drawn()).toBeTruthy();
      }
    }
    save('sudokui-daily-v1', { ...daily, played: { ...played, 79: null }, pending: { 80: null } }, 2);
    await useDailyStats.persist.rehydrate();
    expect(useDailyStats.getState()).toMatchObject({ played, pending: {} });
    expect(Object.keys(useDailyStats.getState().played)).toEqual(['80']);
  });
});
