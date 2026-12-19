/**
 * Position-link encoding: the #s= payload must survive a round trip for
 * arbitrary board states — entries, marks, exclusions, colours — and
 * reject corrupt payloads instead of producing garbage boards.
 */
import { describe, it, expect } from 'vitest';
import { encodePosition, decodePosition, readPosition, CellState, useGame } from '../src/state/gameStore';

const EASY =
  '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

function fuzzedCells(seed: number): CellState[] {
  // deterministic pseudo-random board state derived from the puzzle
  let s = seed;
  const rnd = (n: number) => {
    s = (s * 48271) % 2147483647;
    return s % n;
  };
  return Array.from({ length: 81 }, (_, i) => {
    const given = EASY[i] !== '.';
    const cell: CellState = {
      given,
      value: given ? Number(EASY[i]) : rnd(4) === 0 ? 1 + rnd(9) : 0,
      corner: 0,
      center: 0,
      excluded: 0,
      colors: rnd(5) === 0 ? [rnd(9), (rnd(9) + 3) % 9].filter((v, k, a) => a.indexOf(v) === k) : []
    };
    if (!given && cell.value === 0) {
      cell.corner = rnd(512);
      cell.center = rnd(512);
      cell.excluded = rnd(512);
    }
    return cell;
  });
}

describe('position links', () => {
  it('round-trips arbitrary positions exactly', () => {
    for (const seed of [1, 42, 999]) {
      const cells = fuzzedCells(seed);
      for (const auto of [true, false]) {
        const encoded = encodePosition(cells, auto);
        expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
        expect(encoded.length).toBeLessThan(600);
        const decoded = decodePosition(encoded)!;
        expect(decoded).not.toBeNull();
        expect(decoded.autoCandidates).toBe(auto);
        expect(decoded.cells).toEqual(
          cells.map((c) => ({ ...c, colors: [...c.colors].sort((a, b) => a - b) }))
        );
      }
    }
  });

  it('rejects corrupt payloads', () => {
    expect(decodePosition('not!valid!chars!')).toBeNull();
    expect(decodePosition('')).toBeNull();
    const good = encodePosition(fuzzedCells(7), true);
    // flipping the version nibble must invalidate it
    expect(decodePosition('z' + good.slice(1))).toBeNull();
  });

  it('refuses a link cut short, by one character or five, rather than reading zeros where its end was', () => {
    for (const seed of [1, 7, 42, 999]) {
      for (const auto of [true, false]) {
        const good = encodePosition(fuzzedCells(seed), auto);
        expect(readPosition(good)).not.toHaveProperty('refused');
        for (const cut of [1, 2, 5, 40]) {
          expect(decodePosition(good.slice(0, -cut)), `seed ${seed}, cut ${cut}`).toBeNull();
          expect(readPosition(good.slice(0, -cut)), `seed ${seed}, cut ${cut}`).toEqual({ refused: 'cut' });
        }
        // characters past its end are no part of it either
        expect(readPosition(good + 'A')).toEqual({ refused: 'unreadable' });
        expect(readPosition(good + 'AAAAA')).toEqual({ refused: 'unreadable' });
      }
    }
    // a solved board's payload is the shortest (no marks), and is cut the same way
    const solved = fuzzedCells(3).map((c) => ({ ...c, value: c.given ? c.value : 5, corner: 0, center: 0, excluded: 0 }));
    const short = encodePosition(solved, false);
    expect(readPosition(short.slice(0, -1))).toEqual({ refused: 'cut' });
  });

  it('opens nothing from a cut link, and says why', async () => {
    useGame.getState().startGame(EASY, 196, 'Easy');
    const good = encodePosition(fuzzedCells(42), false);
    expect(await useGame.getState().loadPosition(good.slice(0, -1))).toBe('cut');
    expect(await useGame.getState().loadPosition(good.slice(0, -5))).toBe('cut');
    expect(await useGame.getState().loadPosition('not!valid')).toBe('unreadable');
    expect(useGame.getState().info?.fromPosition).toBeUndefined();
    expect(await useGame.getState().loadPosition(good)).toBe(true);
  });
});

describe('what a game remembers for its share link', () => {
  it('writes a puzzle with dots whatever the string said, so it always equals its own address', () => {
    const zeros = EASY.replace(/\./g, '0');
    useGame.getState().startGame(zeros, 196, 'Easy');
    expect(useGame.getState().info?.puzzle).toBe(EASY);
    expect(useGame.getState().cells.filter((c) => c.given)).toHaveLength(EASY.replace(/\./g, '').length);
  });

  it('keeps a challenger’s time through a restart, and drops it with a new puzzle', () => {
    useGame.getState().startGame(EASY, 196, 'Easy');
    useGame.setState((s) => ({ info: s.info && { ...s.info, challenge: 552 } }));
    useGame.getState().restart();
    expect(useGame.getState().info?.challenge).toBe(552);
    useGame.getState().startGame(EASY.replace('..3', '4.3'), 196, 'Easy');
    expect(useGame.getState().info?.challenge).toBeUndefined();
  });

  it('marks a game opened from a position link as begun part-way, until it restarts', async () => {
    useGame.getState().startGame(EASY, 196, 'Easy');
    const encoded = encodePosition(fuzzedCells(3), true);
    expect(await useGame.getState().loadPosition(encoded)).toBe(true);
    expect(useGame.getState().info?.fromPosition).toBe(true);
    useGame.getState().restart();
    expect(useGame.getState().info?.fromPosition).toBeUndefined();
  });
});

describe('a published daily on the board', () => {
  it('stays that daily through a restart', () => {
    useGame.getState().startGame(EASY, 196, 'Easy', null, '2026-10-07');
    useGame.setState((s) => ({ info: s.info && { ...s.info, dailyNo: 1 } }));
    useGame.getState().restart();
    expect(useGame.getState().info?.dailyNo).toBe(1);
    expect(useGame.getState().info?.dailyKey).toBe('2026-10-07');
  });
});
