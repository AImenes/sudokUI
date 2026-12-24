/**
 * The SE rating beside sudokUI's own (src/state/seRating.ts,
 * seRatingWorker.ts, docs/se-rating.md): a figure and nothing else, stopped
 * before it can keep a phone busy, and then called what it is, a lower
 * bound. That the figures are Sudoku Explainer's is tested with the module
 * (explainer*.test.ts).
 */
import { describe, expect, it } from 'vitest';
import { SE_BUDGET_MS, seRating } from '../src/state/seRatingWorker';
import { SE_RATING_MS } from '../src/state/seRating';

const EASY = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
const WORKED = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
/** Golden Nugget: SE 11.9, after most of a minute */
const NUGGET = '.......39.....1..5..3.5.8....8.9...6.7...2...1..4.......9.8..5..2....6..4..7.....';

describe('the SE rating for the card', () => {
  it('is the hardest step’s figure, without a word of the steps', () => {
    expect(seRating(EASY)).toEqual({ rating: 1.2, atLeast: false });
    expect(seRating(WORKED)).toEqual({ rating: 4.2, atLeast: false });
  });

  it('stops when its time is up, with what it has found so far as a lower bound', () => {
    const began = Date.now();
    const found = seRating(NUGGET, 400);
    if (!found || found === 'out of time') throw new Error('no lower bound');
    expect(found.atLeast).toBe(true);
    expect(found.rating).toBeGreaterThan(1);
    expect(found.rating).toBeLessThanOrEqual(11.9);
    // (room for a busy machine; the whole answer takes a hundred times as long)
    expect(Date.now() - began).toBeLessThan(10_000);
  });

  it('time that ran out before anything was known is a failed attempt, not a rating', () => {
    expect(seRating(NUGGET, 0)).toBe('out of time');
  });

  it('a grid without one solution, or without an open cell, has no number', () => {
    expect(seRating('.'.repeat(81))).toBeNull();
    expect(seRating('296781453351496278874235961432817695569342817718659342123564789947128536685973124')).toBeNull();
  });

  it('the page waits longer than the work goes on', () => {
    expect(SE_RATING_MS).toBeGreaterThan(2 * SE_BUDGET_MS);
  });
});
