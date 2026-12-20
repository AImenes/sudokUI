# Sources for the sudokUI guide

## History

The dates in [Names and history](https://sudokui.app/learn/intuition/#names) refer to recorded discussions. A post shows that a term was in use by that date. It seldom tells us when someone first found the pattern.

- In June 2005, scrose discussed X-Wing and Swordfish in [Why mention Swordfish?](https://forum.enjoysudoku.com/why-mention-swordfish-t657.html). The same thread lists Jellyfish and Squirmbag. The [project research notes](concepts_description.md#why-is-it-called-an-x-wing-why-do-old-names-survive) reproduce the passage. The order of discovery remains uncertain.
- A [discussion among programmers](http://programmers.enjoysudoku.com/www.setbb.com/sudoku/viewtopic7f1c.html?t=244&mforum=sudoku) and the [debate over larger fish](https://forum.enjoysudoku.com/2-2-x-wing-3-3-swordfish-4-4-what-t1913.html) illustrate how names varied. [The Ultimate FISH Guide](https://forum.enjoysudoku.com/the-ultimate-fish-guide-t4993.html) covers box-based and more complex fish.
- [HoDoKu’s Sue de Coq explanation](https://hodoku.sourceforge.net/en/tech_misc.php) gives the alternative name Two-Sector Disjoint Subsets. The accounts of who posted it first differ. See [The BUG principle](https://forum.enjoysudoku.com/the-bug-bivalue-universal-grave-principle-t2352.html) for the November 2005 discussion of uniqueness.
- Havard discussed the Skyscraper and the 2-String Kite on 26 December 2005 in [Two new techniques](https://forum.enjoysudoku.com/two-new-techniques-skyscraper-and-2-string-kite-t2646.html). [SudoCue’s solving guide](https://www.sudocue.net/guide.php) gives a historical account. Bob Hanson describes 3D Medusa in [Sudoku Assistant](https://www.stolaf.edu/people/hansonr/sudoku/explain.htm).

## Decimal ratings

The **SE** values in [Getting fast](https://sudokui.app/learn/intuition/#see) come from the classic **Sudoku Explainer** scale. The [rating table in the Players’ Forum](https://forum.enjoysudoku.com/hodoko-rating-system-question-t38778.html) is reference 13 in the [research notes](concepts_description.md#difficulty-ladder-vs-family-view). The four values also match the early [Sukaku Explainer v1.2.1.2](https://github.com/SudokuMonster/SukakuExplainer/tree/v1.2.1.2) derivative.

| Technique | SE value | Implementation in v1.2.1.2 |
|---|---:|---|
| Naked Pair | 3.0 | [NakedSetHint](https://github.com/SudokuMonster/SukakuExplainer/blob/v1.2.1.2/Sudoku/diuf/sudoku/solver/rules/NakedSetHint.java#L64-L69) |
| X-Wing | 3.2 | [LockingHint](https://github.com/SudokuMonster/SukakuExplainer/blob/v1.2.1.2/Sudoku/diuf/sudoku/solver/rules/LockingHint.java#L65-L77) |
| Hidden Pair | 3.4 | [HiddenSetHint](https://github.com/SudokuMonster/SukakuExplainer/blob/v1.2.1.2/Sudoku/diuf/sudoku/solver/rules/HiddenSetHint.java#L66-L73) |
| Turbot Fish | 6.6 | [ForcingChainHint](https://github.com/SudokuMonster/SukakuExplainer/blob/v1.2.1.2/Sudoku/diuf/sudoku/solver/rules/chaining/ForcingChainHint.java#L100-L138) with no [length increment](https://github.com/SudokuMonster/SukakuExplainer/blob/v1.2.1.2/Sudoku/diuf/sudoku/solver/rules/chaining/ChainingHint.java#L328-L340) for this short chain |

These examples compare individual techniques. The [HoDoKu rating in sudokUI](hodoku-rater.md) adds integer points for the steps on its solution path. A decimal technique value cannot be converted directly to a puzzle total.

## Exocet

The givens for the [worked example](https://sudokui.app/learn/exocet/) match an entry in the [published puzzle list](../scripts/hunt-examples.ts#L70-L77). The [source comment](../scripts/hunt-examples.ts#L38-L41) attributes the entries marked WIKI to SudokuWiki. Its [Exocet article](https://www.sudokuwiki.org/Exocet) is a related reference. The exact original publication and puzzle author remain unconfirmed.

```text
100200300040010020002005000604000070000070000070000802000900500060040080001003009
```

Here zeros represent empty cells. The [sudokUI finder](../src/engine/techniques/exocet.ts) proves the move by enumerating complete placements for each base digit. The diagram and explanation come from that proof.
