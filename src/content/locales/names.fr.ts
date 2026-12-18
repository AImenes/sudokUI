// French names the whole app shows, not only the Learn section: the
// techniques with an established French name (the rest stay English, as
// French solvers write them: docs/glossary_de_fr.md, section 3), the
// difficulty bands and the technique families. Shared by the Learn locale
// (fr.ts) and the app locale (app.fr.ts).
import type { Tech, LevelPick, Category } from '../../engine/ratings';

export const techNames: Partial<Record<Tech, string>> = {
  "FULL_HOUSE": "Dernière case libre",
  "NAKED_SINGLE": "Singleton nu",
  "HIDDEN_SINGLE": "Singleton caché",
  "LOCKED_PAIR": "Paire verrouillée",
  "LOCKED_TRIPLE": "Triplet verrouillé",
  "LOCKED_CANDIDATES_1": "Candidats verrouillés (pointage)",
  "LOCKED_CANDIDATES_2": "Candidats verrouillés (réclamation)",
  "NAKED_PAIR": "Paire nue",
  "NAKED_TRIPLE": "Triplet nu",
  "HIDDEN_PAIR": "Paire cachée",
  "HIDDEN_TRIPLE": "Triplet caché",
  "NAKED_QUADRUPLE": "Quadruplet nu",
  "HIDDEN_QUADRUPLE": "Quadruplet caché",
  "REMOTE_PAIR": "Paire distante",
  "SKYSCRAPER": "Gratte-ciel",
  "TWO_STRING_KITE": "Cerf-volant",
  "EMPTY_RECTANGLE": "Rectangle vide",
  "UNIQUENESS_1": "Rectangle unique type 1",
  "UNIQUENESS_2": "Rectangle unique type 2",
  "UNIQUENESS_3": "Rectangle unique type 3",
  "UNIQUENESS_4": "Rectangle unique type 4",
  "UNIQUENESS_5": "Rectangle unique type 5",
  "UNIQUENESS_6": "Rectangle unique type 6",
  "HIDDEN_RECTANGLE": "Rectangle caché",
  "AVOIDABLE_RECTANGLE_1": "Rectangle évitable type 1",
  "AVOIDABLE_RECTANGLE_2": "Rectangle évitable type 2",
  "EXTENDED_RECTANGLE": "Rectangle étendu",
  "FINNED_X_WING": "X-Wing à aileron",
  "SASHIMI_X_WING": "X-Wing sashimi",
  "FINNED_SWORDFISH": "Swordfish à aileron",
  "SASHIMI_SWORDFISH": "Swordfish sashimi",
  "FINNED_JELLYFISH": "Jellyfish à aileron",
  "SASHIMI_JELLYFISH": "Jellyfish sashimi",
  "FINNED_FRANKEN_X_WING": "Franken X-Wing à aileron",
  "FINNED_FRANKEN_SWORDFISH": "Franken Swordfish à aileron",
  "SIMPLE_COLORS": "Coloriage simple",
  "MULTI_COLORS": "Coloriage multiple",
  "MEDUSA_3D": "Medusa 3D",
  "X_CHAIN": "Chaîne X",
  "XY_CHAIN": "Chaîne XY",
  "GROUPED_NICE_LOOP": "Nice Loop groupé",
  "ALS_XY_CHAIN": "Chaîne d’ALS",
  "X_CYCLES": "X-Cycles (boucles)",
  "GROUPED_X_CYCLES": "X-Cycles groupés",
  "AIC_GROUPED": "AIC groupée",
  "AIC_ALS": "AIC avec ALS",
  "DIGIT_FORCING_CHAIN": "Chaîne forcée de chiffre",
  "NISHIO_FORCING_CHAIN": "Chaîne forcée Nishio",
  "CELL_FORCING_CHAIN": "Chaîne forcée de case",
  "UNIT_FORCING_CHAIN": "Chaîne forcée d’unité",
  "FORCING_CHAIN": "Chaîne forcée",
  "FORCING_NET": "Réseau forcé",
  "BRUTE_FORCE": "Force brute"
};

export const levels: Record<LevelPick, string> = {
  "Beginner": "Débutant",
  "Easy": "Facile",
  "Medium": "Moyen",
  "Hard": "Difficile",
  "Unfair": "Diabolique",
  "Extreme": "Extrême",
  "Nightmare": "Cauchemar"
};

export const categoryLabels: Record<Category, string> = {
  "Singles": "Singletons",
  "Intersections": "Intersections",
  "Subsets": "Sous-ensembles",
  "Basic Fish": "Poissons de base",
  "Finned Fish": "Poissons à aileron",
  "Complex Fish": "Poissons complexes",
  "Single Digit Patterns": "Motifs à un chiffre",
  "Wings": "Wings",
  "Uniqueness": "Unicité",
  "Chains and Loops": "Chaînes et boucles",
  "Coloring": "Coloriage",
  "Almost Locked Sets": "Ensembles presque verrouillés",
  "Miscellaneous": "Divers",
  "Last Resort": "Derniers recours"
};
