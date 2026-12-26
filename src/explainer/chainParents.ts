// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), class
// ChainingHint: collectRuleParents. The notice named the Lesser General Public
// License (LGPL). Section 3 of the LGPL 2.1 allows the GNU General Public
// License, version 3, in its place, and this copy is under that one: see
// LICENSE. No warranty.
//
// What had to go off before a chain could be found, for the
// Explainer-compatible rater. Frozen: the module is meant to BE Sudoku
// Explainer 1.2.1, not to be improved.
import { CELL_AT } from './chainLinks';
import { CELL_REGIONS, LOWEST, type ExplainerGrid } from './grid';
import { Marks } from './marks';
import { CELL_OF, DIGIT_OF, HIDDEN, NAKED, NO_CAUSE, POTENTIALS } from './potential';

const seen = new Marks(POTENTIALS);

/**
 * ChainingHint.collectRuleParents, over the chains of one hint. For each
 * link that is on: the candidates that `source` had, that `current` has lost,
 * and that stood in the way of the single the link was deduced by. No
 * parents means that the chain was there before anything went off.
 */
export class RuleParents {
  /** the potentials (all off), each once, in the Java's order */
  readonly parents: number[] = [];
  private readonly now = seen.next();

  constructor(
    private readonly source: ExplainerGrid,
    private readonly current: ExplainerGrid
  ) {}

  link(potential: number, cause: number): void {
    if ((potential & 1) === 0 || cause === NO_CAUSE) return;
    const { source, current } = this;
    const candidate = potential >> 1;
    const cell = CELL_OF[candidate];
    if (cause === NAKED) {
      for (let m = source.candidates[cell] & ~current.candidates[cell]; m; m &= m - 1) this.add(cell * 9 + LOWEST[m]);
      return;
    }
    const digit = DIGIT_OF[candidate];
    const region = CELL_REGIONS[cell * 3 + cause - HIDDEN] * 9;
    for (let m = source.positions[region + digit] & ~current.positions[region + digit]; m; m &= m - 1)
      this.add(CELL_AT[region + LOWEST[m]] * 9 + digit);
  }

  private add(candidate: number): void {
    if (seen.at[candidate * 2] === this.now) return;
    seen.at[candidate * 2] = this.now;
    this.parents.push(candidate * 2);
  }
}
