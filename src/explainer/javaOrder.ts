// Written for sudokUI in December 2026. It holds nothing of Sudoku Explainer's
// code. Part of sudokUI, under the GNU General Public License, version 3: see
// LICENSE. No warranty.
//
// The order in which Java walks a java.util.HashMap, for the
// Explainer-compatible rater, as Sudoku Explainer walks one here and there and
// takes what it meets first.

/**
 * The keys of a HashMap (or HashSet) made with no size given, in the order
 * Java walks them. `keys`: in the order they were first put in, none removed
 * since. `hash`: the key's hashCode, which must be 0..127 and differ from key
 * to key: a Cell's is its index, an Integer's its value.
 *
 * Java walks the table by hash modulo its size, and within one slot in the
 * order the keys came in. The table starts at 16 slots and doubles when more
 * than three quarters full, which keeps the order within a slot. (Java also
 * reorganises a slot of more than eight keys; hashes 0..127 cannot make one.)
 */
export function hashOrder<K>(keys: readonly K[], hash: (key: K) => number): K[] {
  let size = 16;
  while (keys.length > size * 0.75) size *= 2;
  return [...keys].sort((a, b) => (hash(a) & (size - 1)) - (hash(b) & (size - 1)));
}
