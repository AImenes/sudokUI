import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import seeds from '../src/content/effortSeeds.json';
import { publishedRating } from '../src/engine/published';
import { transformPuzzle } from '../src/engine/transform';
import { toEntry, type PoolEntry, type WorkerRequest, type WorkerResponse } from '../src/engine/worker';
import { report, type Report } from '../src/sudokuiRating';
import { creditFor, NO_HELP } from '../src/personalRating/credit';
import { newAccount } from '../src/personalRating/help';
import { gameOf, type Line } from '../src/personalRating/history';
import { numberAfter, told } from '../src/personalRating/number';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k)
};
const { useGame } = await import('../src/state/gameStore');
const { useRatingHistory } = await import('../src/state/ratingHistory');
const { filePoolEntries, pooledGames } = await import('../src/state/pools');
const { findEffort } = await import('../src/state/effortSearch');
const signal = () => new AbortController().signal;
const search = (target: number, above?: number) => findEffort({ target, above, signal: signal() });
const seed = (points: number) => seeds.find(({ rating }) => rating === points)!;
const line = ({ entry: { puzzle } }: { entry: { puzzle: string } }, i: number): Line => {
  const { fixedForm, parts } = report(puzzle);
  return { puzzle: fixedForm!, parts, no: i + 1, day: '2026-12-24', id: String(i).padStart(10, '0'), alone: true };
};
const number = (lines: Line[]) => numberAfter(lines.map(gameOf).filter((game) => !!game))!;

beforeEach(() => {
  store.clear();
  vi.stubGlobal('Worker', undefined);
  vi.stubGlobal('fetch', vi.fn(() => { throw new Error('offline'); }));
  useGame.setState({ info: null, setAside: null, customBackup: null, custom: false, solved: false, won: false });
  useRatingHistory.setState({ lines: [], notes: {}, fresh: null, title: null });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('New by sudokUI rating', () => {
  it('covers every offered score offline, with 3000+ only at the top and no need for a live worker', async () => {
    const before = new Map(store);
    for (let target = 500; target <= 3000; target += 10) {
      const found = (await search(target))!;
      expect(found.rating >= 3000, String(target)).toBe(target === 3000);
      const distance = Math.abs(Math.min(3000, found.rating) - target);
      expect(distance, String(target)).toBeLessThanOrEqual(10);
      expect(seeds.some((s) => s.entry.puzzle === found.entry.puzzle && s.estimate === found.estimate && s.rating === found.rating)).toBe(true);
    }
    expect(store).toEqual(before);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('never puts a 3000+ board just below the top, and offers the highest one left where no 3000+ is', async () => {
    useRatingHistory.setState({ notes: Object.fromEntries(seeds.filter((s) => s.rating < 3000).map((s) => [s.form, newAccount()])) });
    expect(await search(2990)).toBeNull();
    useRatingHistory.setState({ notes: Object.fromEntries(seeds.filter((s) => s.rating >= 3000).map((s) => [s.form, newAccount()])) });
    expect((await search(3000))!.rating).toBe(2980);
    expect((await search(2990))!.rating).toBe(2980);
  });

  it('skips solved, helped, held and current boards even in other orientations', async () => {
    const game = useGame.getState();
    const open = (points: number) => {
      const { puzzle } = seed(points).entry;
      const turned = transformPuzzle(puzzle, () => 0);
      const published = publishedRating(turned)!;
      game.openOver(() => (game.startGame(turned, published.score, published.level), true));
      return turned;
    };
    const held = open(1480);
    const cell = held.indexOf('.');
    game.select([cell], false);
    game.input(Number(useGame.getState().info!.solution[cell]));
    const playing = open(1520);
    expect(useGame.getState().setAside?.info?.puzzle).toBe(held);
    expect(useGame.getState().info?.puzzle).toBe(playing);
    useRatingHistory.setState({
      lines: [line(seed(1500), 0)],
      notes: { [seed(1460).form]: { ...newAccount(), marks: true }, [seed(1540).form]: { ...newAccount(), noCredit: true } }
    });
    for (const above of [undefined, 1400]) {
      const found = (await search(1500, above))!;
      expect(Math.abs(found.rating - 1500)).toBe(60);
    }
    game.startCustomEntry();
    expect(useGame.getState().customBackup?.info?.puzzle).toBe(playing);
    expect(Math.abs((await search(1500, 1400))!.rating - 1500)).toBe(60);
  });
});

describe('Challenge me', () => {
  it('does not alternate between two untouched boards or write a history of rejected offers', async () => {
    const boards = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const { entry } = (await search(2150, 2000))!;
      expect((await search(2150, 2000))!.entry).toEqual(entry);
      boards.add(entry.puzzle);
      useGame.getState().startGame(entry.puzzle, entry.score, entry.level);
    }
    expect(boards.size).toBe(6);
    expect(useRatingHistory.getState()).toMatchObject({ lines: [], notes: {} });
  });

  it.each([900, 1540, 2880])('keeps offering fresh challenges earning more than the actual number, starting at %i', async (initial) => {
    const at = seeds.indexOf(seed(initial));
    const lines = seeds.slice(at - 15, at + 5).map(line);
    expect(number(lines)).toBe(initial);
    for (let i = 0; i < 10; i++) {
      useRatingHistory.setState({ lines: [...lines] });
      const current = number(lines);
      const above = told(current);
      const target = Math.min(3000, above + 150);
      const chosen = (await search(target, above))!;
      const solved = line(chosen, lines.length);
      expect(lines.some((l) => l.puzzle === solved.puzzle)).toBe(false);
      expect(creditFor(solved.parts!, NO_HELP)).toBeGreaterThan(current);
      expect(creditFor(solved.parts!, NO_HELP)).toBeLessThanOrEqual(target + 150);
      lines.push(solved);
      expect(number(lines)).toBeGreaterThan(current);
    }
  });

  it('takes account of the fifth best and the points hidden by rounding down to 50', async () => {
    const lines = seeds.filter((s) => s.rating >= 1700).slice(0, 10).map((s, i) => ({
      ...line(s, i), alone: false, help: { ...NO_HELP, checks: (s.rating - 1540) / 10 }
    } as Line));
    expect(number(lines)).toBe(1540);
    for (let i = 0; i < 5; i++) {
      useRatingHistory.setState({ lines: [...lines] });
      const chosen = (await search(1520, 1500))!;
      expect(chosen.rating).toBeGreaterThan(1540);
      lines.push(line(chosen, lines.length));
      expect(number(lines) > 1540).toBe(i === 4);
    }
  });

  it('declines an exhausted challenge, a pending history, and a player at the credit cap', async () => {
    expect(await search(3000, 3000)).toBeNull();
    useRatingHistory.setState({ lines: [{ ...line(seed(1200), 0), parts: undefined }] });
    expect(await search(1650, 1500)).toBeNull();
    const used = seeds.filter((s) => s.rating > 1500 && s.rating <= 1800);
    useRatingHistory.setState({ lines: [], notes: Object.fromEntries(used.map((s) => [s.form, newAccount()])) });
    expect(await search(1650, 1500)).toBeNull();
  });
});

// A puzzle drawn by the same generator as the reserve, in the gap between
// two of its boards. It is Easy 314 by HoDoKu and 1510 by sudokUI.
const puzzle = '.8..69...96....4..1.5..476.3.....642.........652.....3.194..3.6..3....94...95..8.';
const entry = toEntry({ puzzle, rating: publishedRating(puzzle)! });

function workers(handle: (request: string | WorkerRequest, reply: (response: Report | WorkerResponse) => void) => void) {
  const stopped = vi.fn();
  const asked = vi.fn(handle);
  vi.stubGlobal('Worker', class {
    onmessage?: (e: { data: Report | WorkerResponse }) => void;
    postMessage(request: string | WorkerRequest) {
      asked(request, (data) => queueMicrotask(() => this.onmessage?.({ data })));
    }
    terminate = stopped;
  });
  return { asked, stopped };
}

describe('live supplements', () => {
  it('rates a real pool hit once and leaves every pool intact until the menu accepts', async () => {
    const { asked, stopped } = workers((request, reply) => reply(report(request as string)));
    filePoolEntries([entry]);
    expect(pooledGames()).toEqual([entry]);
    const before = new Map(store);
    for (let i = 0; i < 2; i++) expect(await search(1510)).toEqual({ entry, rating: 1510, estimate: false });
    expect(asked).toHaveBeenCalledTimes(1);
    expect(stopped).toHaveBeenCalledTimes(1);
    expect(store).toEqual(before);
  });

  it('accepts an independently rated draw after the nearby supply ran out, including a miss on its HoDoKu level', async () => {
    useRatingHistory.setState({ notes: { [seed(1500).form]: newAccount(), [seed(1520).form]: newAccount() } });
    const { asked, stopped } = workers((request, reply) => {
      if (typeof request === 'string') return reply(report(request));
      reply({ type: 'candidates', id: request.id, entries: [entry] });
      reply({ type: 'failed', id: request.id, attempts: 1 });
    });
    expect(await search(1510, 1400)).toEqual({ entry, rating: 1510, estimate: false });
    expect(asked).toHaveBeenCalledTimes(2);
    expect(stopped).toHaveBeenCalledTimes(2);
    expect(pooledGames()).toEqual([]);
  });

  it('cancels before work and during a draw, terminating the worker and ignoring a late answer', async () => {
    const controller = new AbortController();
    let begun!: () => void;
    const running = new Promise<void>((resolve) => { begun = resolve; });
    let answer!: () => void;
    const { asked, stopped } = workers((_, reply) => {
      answer = () => reply({ type: 'done', id: 1, entry });
      begun();
    });
    useRatingHistory.setState({ notes: { [seed(1500).form]: newAccount(), [seed(1520).form]: newAccount() } });
    const pending = findEffort({ target: 1510, signal: controller.signal });
    await running;
    controller.abort();
    answer();
    expect(await pending).toBeNull();
    expect(await findEffort({ target: 1510, signal: controller.signal })).toBeNull();
    expect(asked).toHaveBeenCalledTimes(1);
    expect(stopped).toHaveBeenCalledTimes(1);
  });

  it('aborts an in-flight challenge rating without claiming a board or caching the late answer', async () => {
    const controller = new AbortController();
    filePoolEntries([seed(1600).entry as PoolEntry]);
    const { asked, stopped } = workers((request, reply) => {
      controller.abort();
      reply(report(request as string));
    });
    const before = new Map(store);
    expect(await findEffort({ target: 1600, above: 1450, signal: controller.signal })).toBeNull();
    expect(stopped).toHaveBeenCalledTimes(1);
    expect(store).toEqual(before);
    expect((await search(1600, 1450))!.rating).toBe(1600);
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['the dial', 1510, undefined, 20_000],
    ['the dial at its last tick', 3000, undefined, 60_000],
    ['Challenge me', 1510, 1400, 1500]
  ] as const)('%s searches for %i (above %s) until %i ms have gone, then has the closest there is', async (_, target, above, limit) => {
    vi.useFakeTimers();
    let begun!: () => void;
    const running = new Promise<void>((resolve) => { begun = resolve; });
    const { stopped } = workers(() => begun());
    // (nothing within reach is left)
    const near = seeds.filter(({ rating }) => target === 3000 ? rating >= 3000 : Math.abs(rating - target) <= 20);
    useRatingHistory.setState({ notes: Object.fromEntries(near.map(({ form }) => [form, newAccount()])) });
    let found: Awaited<ReturnType<typeof search>> | undefined;
    const pending = search(target, above).then((match) => { found = match; });
    await running;
    await vi.advanceTimersByTimeAsync(limit - 1);
    expect(found).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(found!.rating).toBe(target === 3000 ? 2980 : 1480);
    expect(stopped).toHaveBeenCalledTimes(1);
  });

  it('a hit drawn late in the dial’s search ends it at once', async () => {
    vi.useFakeTimers();
    useRatingHistory.setState({ notes: { [seed(1500).form]: newAccount(), [seed(1520).form]: newAccount() } });
    const { stopped } = workers((request, reply) => {
      if (typeof request === 'string') return reply(report(request));
      setTimeout(() => reply({ type: 'done', id: request.id, entry }), 15_000);
    });
    const pending = search(1510);
    await vi.waitFor(() => expect(vi.getTimerCount()).toBe(2));
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await pending).toEqual({ entry, rating: 1510, estimate: false });
    expect(stopped).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('Stop ends the workers and has the closest so far, a board drawn meanwhile too; stopped before it began, it has the reserve’s', async () => {
    const far = Object.fromEntries(seeds.filter(({ rating }) => Math.abs(rating - 1560) <= 60).map(({ form }) => [form, newAccount()]));
    useRatingHistory.setState({ notes: far });
    const controller = new AbortController();
    let draws = 0;
    const { stopped } = workers((request, reply) => {
      if (typeof request === 'string') return reply(report(request));
      // the second draw is the one the player does not wait for
      if (draws++) return controller.abort();
      reply({ type: 'done', id: request.id, entry });
    });
    const ask = { target: 1560, signal: controller.signal, stopped: () => true };
    expect(await findEffort(ask)).toEqual({ entry, rating: 1510, estimate: false });
    expect(stopped).toHaveBeenCalledTimes(2);
    expect(Math.abs((await findEffort(ask))!.rating - 1560)).toBe(80);
    expect(draws).toBe(2);
    expect(await findEffort({ ...ask, stopped: () => false })).toBeNull();
  });

  it('uses the best eligible reserve board if the live worker is silent and rechecks accounts after the wait', async () => {
    vi.useFakeTimers();
    let begun!: () => void;
    const running = new Promise<void>((resolve) => { begun = resolve; });
    const { stopped } = workers(() => begun());
    filePoolEntries([seed(1480).entry as PoolEntry]);
    const pending = search(1500, 1400);
    await running;
    useRatingHistory.setState({ notes: { [seed(1500).form]: newAccount() } });
    await vi.advanceTimersByTimeAsync(250);
    expect((await pending)!.rating).toBe(1480);
    expect(stopped).toHaveBeenCalledTimes(1);
  });
});
