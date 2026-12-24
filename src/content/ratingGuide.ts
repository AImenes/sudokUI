// Public worked example from src/sudokuiRating/README.md. The two positions
// and the displayed shares are checked against the engine in ratingGuide.test.ts.
// No solver runs on the reader’s device until they open a puzzle in the app.
import type { Lang } from '../state/settings';

const puzzle = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
export const RATING_EXAMPLES = [
  { grid: puzzle, rating: 1730, shares: [40, 6, 54] },
  { grid: '2' + puzzle.slice(1), rating: 780, shares: [100, 0, 0] }
] as const;

interface Guide {
  idea: string;
  options: [string, string];
  readings: [string, string];
  limits: string;
  tryIt: string;
  action: string;
}

export const RATING_GUIDE: Record<Lang, Guide> = {
  en: {
    idea: 'What changes with one extra clue?',
    options: ['Original', 'Add a 2'],
    readings: [
      'One harder round accounts for over half the work. Try adding a 2 in the top left.',
      'That 2 opens a path of singles. Every remaining digit can now be placed without a separate elimination step.'
    ],
    limits: 'The bars divide up the work for each puzzle. A full bar can still mean less work overall. We have little timing data from 2,700 up, so scores from 3,000 appear as 3,000+ during play.',
    tryIt: 'Try your own puzzle',
    action: 'Choose sudokUI in the app. Paste a puzzle under Import and select Reveal rating. Tap the number during play to see the breakdown. HoDoKu still sets the level.'
  },
  nb: {
    idea: 'Hva gjør ett ekstra siffer?',
    options: ['Original', 'Legg til 2'],
    readings: [
      'Én vanskeligere runde står for over halvparten av arbeidet. Prøv å legge til et 2-tall øverst til venstre.',
      'Med 2-tallet på plass kan du fylle inn resten ett siffer om gangen uten egne steg for å utelukke kandidater.'
    ],
    limits: 'Søylene viser fordelingen av arbeidet i hver oppgave. Selv med én full søyle kan det samlede arbeidet være mindre. Fra 2 700 har vi få løsetider. Derfor vises tall fra 3 000 som 3 000+ under spillet.',
    tryIt: 'Prøv din egen oppgave',
    action: 'Velg sudokUI i appen. Lim inn en oppgave under Importer og velg Vis vanskelighetsgrad. Trykk på tallet mens du spiller for å se fordelingen. HoDoKu bestemmer fortsatt nivået.'
  },
  es: {
    idea: '¿Qué cambia con una pista más?',
    options: ['Original', 'Añadir un 2'],
    readings: [
      'Una sola ronda más difícil supone más de la mitad del esfuerzo. Prueba a añadir un 2 arriba a la izquierda.',
      'Con ese 2, puedes colocar los demás dígitos uno a uno sin pasos adicionales para eliminar candidatos.'
    ],
    limits: 'Las barras reparten el esfuerzo de cada sudoku. Una barra llena puede representar menos esfuerzo en total. A partir de 2700 hay pocos tiempos registrados. Por eso, durante la partida, los valores de 3000 en adelante aparecen como 3000+.',
    tryIt: 'Prueba tu propio sudoku',
    action: 'Elige sudokUI en la aplicación. Pega un sudoku en Importar y muestra su dificultad. Toca el número durante la partida para ver el desglose. HoDoKu sigue determinando el nivel.'
  },
  de: {
    idea: 'Was ändert eine zusätzliche Vorgabe?',
    options: ['Original', '2 ergänzen'],
    readings: [
      'Eine einzige schwierigere Runde macht mehr als die Hälfte des Aufwands aus. Setze oben links eine 2 ein.',
      'Mit der 2 reichen nun Singles aus. Alle übrigen Ziffern lassen sich ohne gesonderte Schritte zum Ausschließen von Kandidaten eintragen.'
    ],
    limits: 'Die Balken zeigen die Anteile am Aufwand für das jeweilige Sudoku. Auch bei einem vollen Balken kann der Gesamtaufwand geringer sein. Ab 2.700 gibt es nur wenige Lösungszeiten. Daher erscheinen Werte ab 3.000 im Spiel als 3.000+.',
    tryIt: 'Eigenes Sudoku ausprobieren',
    action: 'Wähle sudokUI in der App. Füge unter Importieren ein Sudoku ein und lass dir die Bewertung anzeigen. Tippe im Spiel auf die Zahl, um die Aufteilung zu sehen. Die Stufe bestimmt weiterhin HoDoKu.'
  },
  fr: {
    idea: 'Que change un chiffre de plus ?',
    options: ['Grille initiale', 'Ajouter un 2'],
    readings: [
      'À elle seule, une étape plus difficile représente plus de la moitié de l’effort. Essayez d’ajouter un 2 en haut à gauche.',
      'Avec ce 2, vous pouvez placer tous les autres chiffres un par un sans étape distincte pour éliminer des candidats.'
    ],
    limits: 'Les barres répartissent l’effort pour chaque grille. Même avec une barre pleine, l’effort total peut être moindre. À partir de 2 700, nous avons peu de temps de résolution. Les scores de 3 000 et plus s’affichent donc sous la forme 3 000+ en jeu.',
    tryIt: 'Essayez votre grille',
    action: 'Choisissez sudokUI dans l’application. Collez une grille dans Importer et affichez sa difficulté. Touchez le nombre en jeu pour voir la répartition. HoDoKu détermine toujours le niveau.'
  }
};
