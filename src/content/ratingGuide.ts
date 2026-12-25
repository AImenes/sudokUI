// Public worked example from src/sudokuiRating/README.md. The two positions
// and the displayed shares are checked against the engine in ratingGuide.test.ts.
// `work` is the whole estimate in percent of the original's, so that the bars
// shrink with the number; `shares` divide up the work of the one puzzle.
// No solver runs on the reader’s device until they open a puzzle in the app.
import type { Lang } from '../state/settings';

const puzzle = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
export const RATING_EXAMPLES = [
  { grid: puzzle, rating: 1730, work: 100, shares: [40, 6, 54] },
  { grid: '2' + puzzle.slice(1), rating: 780, work: 19, shares: [100, 0, 0] }
] as const;

interface Guide {
  idea: string;
  options: [string, string];
  /** the name of the first bar: all the work, against the original's */
  total: string;
  readings: [string, string];
  limits: string;
  tryIt: string;
  action: string;
}

export const RATING_GUIDE: Record<Lang, Guide> = {
  en: {
    idea: 'What changes with one more given?',
    options: ['Original', 'Add a 2'],
    total: 'Total work',
    readings: [
      'Here the harder steps take over half the work. Try adding a 2 in the top left.',
      'That 2 opens a path of singles. Every remaining digit can now be placed without a separate elimination step, for about a fifth of the work.'
    ],
    limits: 'The first bar compares the total work of the two puzzles. The other three divide up the work in the puzzle you chose. We have little timing data from 2700 up, so scores from 3000 appear as 3000+ during play.',
    tryIt: 'Try your own puzzle',
    action: 'Choose sudokUI in the app. Paste a puzzle under Import and select Reveal rating. Load it, then tap the number to see the breakdown. HoDoKu still sets the level.'
  },
  nb: {
    idea: 'Hva gjør ett ekstra siffer?',
    options: ['Original', 'Legg til 2'],
    total: 'Samlet arbeid',
    readings: [
      'Her står de vanskeligere stegene for over halvparten av arbeidet. Prøv å legge til et 2-tall øverst til venstre.',
      'Med 2-tallet på plass kan du fylle inn resten ett siffer om gangen uten egne steg for å utelukke kandidater. Arbeidet faller til omtrent en femdel.'
    ],
    limits: 'Den øverste søylen sammenligner det samlede arbeidet i de to oppgavene. De tre andre viser hvordan arbeidet fordeler seg i oppgaven du har valgt. Fra 2700 har vi få løsetider. Derfor vises tall fra 3000 som 3000+ under spillet.',
    tryIt: 'Prøv din egen oppgave',
    action: 'Velg sudokUI i appen. Lim inn en oppgave under Importer og velg Vis vanskelighetsgrad. Last den inn, og trykk på tallet for å se fordelingen. HoDoKu bestemmer fortsatt nivået.'
  },
  es: {
    idea: '¿Qué cambia con un número dado más?',
    options: ['Original', 'Añadir un 2'],
    total: 'Esfuerzo total',
    readings: [
      'Aquí los pasos más difíciles suponen más de la mitad del esfuerzo. Prueba a añadir un 2 arriba a la izquierda.',
      'Con ese 2, puedes colocar las demás cifras una a una sin pasos adicionales para eliminar candidatos. El esfuerzo baja a cerca de una quinta parte.'
    ],
    limits: 'La primera barra compara el esfuerzo total de los dos sudokus. Las otras tres muestran cómo se reparte el esfuerzo en el sudoku elegido. A partir de 2700 hay pocos tiempos registrados. Por eso, durante la partida, los valores de 3000 en adelante aparecen como 3000+.',
    tryIt: 'Prueba tu propio sudoku',
    action: 'Elige sudokUI en la app. Pega un sudoku en Importar y pulsa Ver dificultad. Cárgalo y toca el número para ver el desglose. HoDoKu sigue determinando el nivel.'
  },
  de: {
    idea: 'Was ändert eine zusätzliche Vorgabe?',
    options: ['Original', '2 ergänzen'],
    total: 'Gesamtaufwand',
    readings: [
      'Hier machen die schwereren Schritte mehr als die Hälfte des Aufwands aus. Ergänze oben links eine 2.',
      'Mit der 2 reichen nun Singles aus. Alle übrigen Ziffern lassen sich ohne gesonderte Schritte zum Ausschließen von Kandidaten eintragen. Der Aufwand sinkt auf etwa ein Fünftel.'
    ],
    limits: 'Der erste Balken vergleicht den Gesamtaufwand der beiden Sudokus. Die anderen drei zeigen, wie er sich im gewählten Sudoku verteilt. Ab 2700 gibt es nur wenige Lösungszeiten. Daher erscheinen Werte ab 3000 im Spiel als 3000+.',
    tryIt: 'Eigenes Sudoku ausprobieren',
    action: 'Wähle sudokUI in der App. Füge unter Importieren ein Sudoku ein und tippe auf „Bewertung zeigen“. Lade es und tippe dann auf die Zahl, um die Aufteilung zu sehen. Die Stufe bestimmt weiterhin HoDoKu.'
  },
  fr: {
    idea: 'Que change un chiffre de plus ?',
    options: ['Grille initiale', 'Ajouter un 2'],
    total: 'Effort total',
    readings: [
      'Ici, les étapes plus difficiles représentent plus de la moitié de l’effort. Essayez d’ajouter un 2 en haut à gauche.',
      'Avec ce 2, vous pouvez placer tous les autres chiffres un par un sans étape distincte pour éliminer des candidats. L’effort tombe à environ un cinquième.'
    ],
    limits: 'La première barre compare l’effort total des deux grilles. Les trois autres montrent comment il se répartit dans la grille choisie. À partir de 2700, les temps mesurés sont rares. Pendant la partie, les scores de 3000 et plus s’affichent donc 3000+.',
    tryIt: 'Essayez votre grille',
    action: 'Choisissez sudokUI dans l’application. Collez une grille dans Importer et touchez « Voir la difficulté ». Chargez-la, puis touchez le nombre pour voir la répartition. HoDoKu détermine toujours le niveau.'
  }
};
