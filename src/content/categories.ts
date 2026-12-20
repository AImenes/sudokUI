// One line per technique family, and why some catalogued techniques cannot
// be practised. Shared by the Learn dialog and the static /learn/ pages.
import { ALL_TECHS, Category, NOT_PRACTISABLE, PRACTICE_TECHS, TECHS, Tech } from '../engine/ratings';
import type { LearnString } from './learnStrings';

export const CATEGORY_NOTES: Record<Category, string> = {
  Singles:
    'The foundation of every solve: a cell with only one possible digit, or a digit with only one possible cell.',
  Intersections:
    'Where a box crosses a row or column: candidates confined to the overlap clear the rest of the other unit.',
  Subsets:
    'N cells that between them hold only N digits lock those digits in, whether in plain sight or hidden.',
  'Basic Fish':
    'One digit whose places in N rows fall in the same N columns (or the reverse), which clears it from the rest of those lines.',
  'Finned Fish':
    'A fish with extra candidates, the fin. It still works, but only on cells that also see the fin.',
  'Complex Fish': 'Fish that use boxes as well as rows and columns.',
  'Single Digit Patterns':
    'Short chains on a single digit, built from two strong links joined by a weak one.',
  Wings:
    'A few cells whose candidates guarantee that one of them holds a particular digit, so every cell seeing all of them loses it.',
  Uniqueness:
    'Use these techniques only if you know or assume the puzzle has exactly one solution. They rule out patterns that would allow at least two solutions. You can turn them off for hints in Settings.',
  'Chains and Loops':
    'Inferences passed along strong and weak links until the two ends settle something.',
  Coloring:
    'Candidates joined by strong links take two colours: one colour is entirely true, the other entirely false.',
  'Almost Locked Sets':
    'Groups of cells one candidate away from being locked, played against each other.',
  Miscellaneous: 'Rare patterns that fit no other family.',
  'Last Resort': 'These methods include rare patterns, tests of possible placements and a final search for a solution.'
};

/**
 * The order families are listed in, wherever techniques are shown by
 * family. It follows the ideas rather than the solver's search order:
 * locked sets (singles to fish, all fish together), the one-digit chains,
 * the almost locked sets with the wings first, the general chains, then
 * the uniqueness side branch and what fits nowhere else.
 */
export const FAMILY_ORDER: Category[] = [
  'Singles',
  'Intersections',
  'Subsets',
  'Basic Fish',
  'Finned Fish',
  'Complex Fish',
  'Single Digit Patterns',
  'Coloring',
  'Wings',
  'Almost Locked Sets',
  'Chains and Loops',
  'Uniqueness',
  'Miscellaneous',
  'Last Resort'
];

/** the techniques grouped by family, families in FAMILY_ORDER, techniques in catalogue order */
export function techniquesByFamily(techs: Tech[] = ALL_TECHS): [Category, Tech[]][] {
  return FAMILY_ORDER.map((cat) => [cat, techs.filter((t) => TECHS[t].category === cat)] as [Category, Tech[]]).filter(
    ([, list]) => list.length > 0
  );
}

/** family names as shown: the catalogue keeps HoDoKu's spelling as its key */
export const categoryLabel = (category: Category): string =>
  category === 'Coloring' ? 'Colouring' : category;

// Practice and the guide use the same availability decision. A missing
// practice puzzle says nothing about which moves the solver can find.
const STATUS = {
  'no-puzzles': {
    mark: '⚙',
    note: 'The solver can find this technique. We haven’t found suitable practice puzzles yet.'
  },
  disabled: {
    mark: '≈',
    note: 'This technique is disabled by default in sudokUI and has no dedicated practice puzzles.'
  },
  'guide-only': {
    mark: '✗',
    note: 'The guide covers this technique. The solver has no separate search for it, and there are no practice puzzles for it.'
  },
  family: {
    mark: '≈',
    note: 'The solver distinguishes four variants (Digit, Nishio, Cell and Unit). They have no dedicated practice puzzles.'
  },
  rare: {
    mark: '⚙',
    note: 'This pattern appears too rarely in generated puzzles for regular practice. Try the worked example in the guide.'
  },
  overlay: {
    mark: '⚙',
    note: 'The solver compares complete placements of one digit. This technique has no dedicated practice puzzles.'
  },
  forcing: {
    mark: '⚙',
    note: 'The solver tests assumptions and follows their consequences. This technique has no dedicated practice puzzles.'
  },
  fallback: {
    mark: '⚙',
    note: 'The solver uses this as a last resort when it finds no other step. It is unavailable in Scan and Practice.'
  }
} satisfies Record<string, { mark: string; note: LearnString }>;

export type PracticeRestriction = keyof typeof STATUS;

export function practiceRestriction(tech: Tech): PracticeRestriction | null {
  if (PRACTICE_TECHS.includes(tech)) return null;
  if (tech === 'FORCING_CHAIN') return 'family';
  if (!TECHS[tech].implemented) return 'guide-only';
  if (!TECHS[tech].enabled) return 'disabled';
  if (tech === 'EXOCET') return 'rare';
  if (tech === 'PATTERN_OVERLAY') return 'overlay';
  if (tech === 'BRUTE_FORCE') return 'fallback';
  return NOT_PRACTISABLE[tech] ?? 'forcing';
}

/** The note and mark shown in the guide, or null for a Practice target. */
export function techStatus(tech: Tech) {
  const kind = practiceRestriction(tech);
  return kind ? STATUS[kind] : null;
}
