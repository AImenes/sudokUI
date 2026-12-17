// German names the whole app shows, not only the Learn section: the
// techniques with an established German name (the Singles and the Subsets;
// everything from the Intersections on stays English, as HoDoKu's German
// guide keeps it: docs/glossary_de_fr.md, section 3), the difficulty bands
// (HoDoKu's own German levels) and the technique families. Shared by the
// Learn locale (de.ts) and the app locale (app.de.ts).
import type { Tech, LevelPick, Category } from '../../engine/ratings';

export const techNames: Partial<Record<Tech, string>> = {
  "NAKED_SINGLE": "Nackter Single",
  "HIDDEN_SINGLE": "Versteckter Single",
  "LOCKED_PAIR": "Gesperrtes Paar",
  "LOCKED_TRIPLE": "Gesperrter Dreier",
  "NAKED_PAIR": "Nacktes Paar",
  "NAKED_TRIPLE": "Nackter Dreier",
  "HIDDEN_PAIR": "Verstecktes Paar",
  "HIDDEN_TRIPLE": "Versteckter Dreier",
  "NAKED_QUADRUPLE": "Nackter Vierer",
  "HIDDEN_QUADRUPLE": "Versteckter Vierer",
  "UNIQUENESS_1": "Unique Rectangle Typ 1",
  "UNIQUENESS_2": "Unique Rectangle Typ 2",
  "UNIQUENESS_3": "Unique Rectangle Typ 3",
  "UNIQUENESS_4": "Unique Rectangle Typ 4",
  "UNIQUENESS_5": "Unique Rectangle Typ 5",
  "UNIQUENESS_6": "Unique Rectangle Typ 6",
  "AVOIDABLE_RECTANGLE_1": "Avoidable Rectangle Typ 1",
  "AVOIDABLE_RECTANGLE_2": "Avoidable Rectangle Typ 2"
};

export const levels: Record<LevelPick, string> = {
  "Beginner": "Anfänger",
  "Easy": "Leicht",
  "Medium": "Mittel",
  "Hard": "Schwer",
  "Unfair": "Unfair",
  "Extreme": "Extrem",
  "Nightmare": "Albtraum"
};

export const categoryLabels: Record<Category, string> = {
  "Singles": "Singles",
  "Intersections": "Schnittmengen",
  "Subsets": "Untermengen",
  "Basic Fish": "Basis-Fische",
  "Finned Fish": "Fische mit Flossen",
  "Complex Fish": "Komplexe Fische",
  "Single Digit Patterns": "Einzelziffer-Muster",
  "Wings": "Wings",
  "Uniqueness": "Eindeutigkeit",
  "Chains and Loops": "Ketten und Schleifen",
  "Coloring": "Färben",
  "Almost Locked Sets": "Almost Locked Sets",
  "Miscellaneous": "Sonstiges",
  "Last Resort": "Letzter Ausweg"
};
