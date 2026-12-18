/**
 * The figure a game shows stays the puzzle's as the uniqueness setting
 * changes (the owner's decision of 18 December 2026,
 * docs/hodoku-comparison-2026-12.md): switched off mid-game, or a game
 * opened with it off, the top bar shows what it showed, and nothing is
 * worked out again for it. Until that day a player without uniqueness was
 * shown a figure worked out without it (docs/architecture.md).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { useGame, shownRating } from '../src/state/gameStore';
import { useSettings } from '../src/state/settings';

const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';
const shown = () => shownRating(useGame.getState().info!);

afterEach(() => useSettings.getState().set({ useUniqueness: true }));

describe('the figure a game shows, as the setting changes', () => {
  it("is the puzzle's with uniqueness on and off, switched mid-game or before the game opens", () => {
    useGame.getState().startGame(WAPO, 1322, 'Unfair');
    expect(shown()).toEqual({ score: 1322, level: 'Unfair' });
    useSettings.getState().set({ useUniqueness: false });
    expect(shown()).toEqual({ score: 1322, level: 'Unfair' });
    useSettings.getState().set({ useUniqueness: true });
    expect(shown()).toEqual({ score: 1322, level: 'Unfair' });
    useSettings.getState().set({ useUniqueness: false });
    const easy = '9.5.1...84....8..7...4...2..9.14...2..23.98..1...87.5..8...4...3..9....67...2.4.3';
    useGame.getState().startGame(easy, 454, 'Medium');
    expect(shown()).toEqual({ score: 454, level: 'Medium' });
  });
});
