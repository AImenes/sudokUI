// Written for sudokUI in December 2026. It holds nothing of Sudoku Explainer's
// code. Part of sudokUI, under the GNU General Public License, version 3: see
// LICENSE. No warranty.
//
// A set that is emptied in no time, for the chains of the Explainer-compatible
// rater.

/** a set of numbers below `size`: a number is in it when its entry in `at` is what `next` last returned */
export class Marks {
  readonly at: Uint32Array;

  constructor(
    size: number,
    private round = 0
  ) {
    this.at = new Uint32Array(size);
  }

  /** empties the set; an entry set to the number returned is in it from now on */
  next(): number {
    // past 32 bits no entry could hold the number
    if (this.round === 0xffffffff) {
      this.at.fill(0);
      this.round = 0;
    }
    return ++this.round;
  }
}
