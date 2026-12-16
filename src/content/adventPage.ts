// The advent calendar's public page (the owner's decision 5 of 12 November
// 2026, docs/advent-calendar.md): /advent/ in English, /nb/julekalender/
// in Norwegian and /es/calendario-de-adviento/ in Spanish, for search
// engines and for anyone a link brings, live all year. It shows the 24
// doors of the latest published calendar, each with its day, its level
// and its HoDoKu rating; src/content/learnPages.ts builds it with the
// other static pages, from advent.json.
//
// The page is the same file for everyone, so it cannot know the visitor's
// date: every door is written locked, with its day, and a small inline
// script (doorScript, no file to fetch) opens the doors whose day has come
// by the visitor's own clock, each a link to its address in the app
// (/advent/2026/5, under /nb/ and /es/ in those languages), the app being
// where a door is really opened or refused (src/ui/links.ts, startDoor).
// Without JavaScript every door reads as locked, with its day. The rule is
// the season's own (src/content/season.ts, doorOpen): door n from n
// December to 31 December of its year, every door closed after;
// tests/adventPage.test.ts runs the script against doorOpen day by day.
//
// The home pages and /learn/ carry one quiet line to the page in November
// and December, shown by the same kind of script (adventLine.ts).
import type { Lang } from '../state/settings';
import { ADVENT_URLS } from './staticRoutes';

export { ADVENT_URLS };

/** the page's words in one language; {year} is the calendar's, {door} a door's number */
export interface AdventPageCopy {
  /** the breadcrumb's and the footer's name for the page */
  name: string;
  /** the tab and a search result's headline: at most 60 characters */
  title: string;
  /** a search result's line: at most 160 characters */
  description: string;
  h1: string;
  lead: string;
  /** what the status line says before the script has run, or without one: true on every day */
  statusStatic: string;
  /** the status line by the visitor's date: before 1 December, on door {door}'s day, from 25 to 31 December, from 1 January */
  status: { before: string; day: string; all: string; over: string };
  doorsHeading: string;
  doorsNote: string;
  /** a door's name before its number, for a screen reader */
  door: string;
  /** the word on a door: locked (and how every door is written), open, today's, and closed after 31 December */
  state: { locked: string; open: string; today: string; closed: string };
  howHeading: string;
  /**
   * {top}: door 24's rating target, 1000, in the language's numbers;
   * {easy}: the last door that is Easy, and {medium}: the first that is
   * Medium, as the calendar's own doors have them
   */
  how: string[];
  play: string;
  daily: string;
  /** where the calendar is in the app */
  inApp: string;
  /** the Open Graph card's description */
  imageAlt: string;
  /** a door in the structured data: {door}, {date}, {level}, {score} */
  item: string;
}

export const ADVENT_PAGE: Record<Lang, AdventPageCopy> = {
  en: {
    name: 'Advent calendar',
    title: 'Sudoku advent calendar {year}: a little harder each day',
    description:
      'A sudoku behind each of 24 doors, one opening each day from 1 to 24 December. Very easy at first, a little harder each day, up to Medium. Free, no account.',
    h1: 'Sudoku advent calendar {year}',
    lead:
      '24 doors, one for each day from 1 to 24 December, and a sudoku behind each. Door 1 is very easy, and each door is a little harder than the one before; the last ones are a good Medium. Everyone gets the same puzzle behind the same door.',
    statusStatic: 'Door 1 opens on 1 December {year}, and door 24 on 24 December.',
    status: {
      before: 'The calendar opens on 1 December {year}. Until then every door is locked.',
      day: 'Door {door} opened today. Every open door stays open until 31 December.',
      all: 'All 24 doors are open until 31 December.',
      over: 'The {year} calendar has closed. A door you started stays in the app, and you can finish it.'
    },
    doorsHeading: 'The 24 doors',
    doorsNote: 'Each door shows its day, its level and its HoDoKu rating. An open door takes you to its puzzle in sudokUI.',
    door: 'Door',
    state: { locked: 'Locked', open: 'Open', today: 'Today', closed: 'Closed' },
    howHeading: 'How it works',
    how: [
      'A door opens on its day, at midnight by your own clock, and stays open until 31 December, so a day you missed can be caught up. A door whose day has not come is locked: no link or address opens it early.',
      'Behind door 1 is a puzzle rated about 100 on HoDoKu’s scale, behind door 24 one rated about {top}, and every door is rated higher than the one before. Doors 1 to {easy} are Easy: singles only. Doors {medium} to 24 are Medium: they also take locked candidates, pairs or triples. Every door shows its level and rating, so you know what is coming.',
      'Solve a door without anything from the Assist box, such as hints, checks or automatic candidates, and you can send your time from the win screen and see where it stands among everyone’s, on the door’s day and up to a week late.',
      'From 1 January the calendar is closed. A door you have started stays in the app, and you can finish it.'
    ],
    play: 'Open sudokUI',
    daily: 'Play today’s daily',
    inApp: 'From 1 November the calendar is in sudokUI itself too, under New. Its doors open from 1 December.',
    imageAlt: 'The sudokUI advent calendar {year}: 24 doors, a little harder each day.',
    item: 'Door {door}, {date}: {level}, HoDoKu rating {score}'
  },
  nb: {
    name: 'Julekalender',
    title: 'Sudoku-julekalender {year}: litt vanskeligere hver dag',
    description:
      'En sudoku bak hver av 24 luker, én åpner hver dag fra 1. til 24. desember. Veldig lett først, litt vanskeligere hver dag, opp til Middels. Gratis, uten konto.',
    h1: 'Sudoku-julekalender {year}',
    lead:
      '24 luker, én for hver dag fra 1. til 24. desember, og en sudoku bak hver. Luke 1 er veldig lett, og hver luke er litt vanskeligere enn den forrige; de siste er på nivået Middels. Alle får den samme oppgaven bak den samme luken.',
    statusStatic: 'Luke 1 åpner 1. desember {year}, og luke 24 den 24. desember.',
    status: {
      before: 'Kalenderen åpner 1. desember {year}. Til da er alle lukene låst.',
      day: 'Luke {door} åpnet i dag. Alle åpne luker står åpne til 31. desember.',
      all: 'Alle de 24 lukene er åpne til 31. desember.',
      over: 'Kalenderen for {year} er stengt. En luke du har begynt på, blir værende i appen, og du kan fullføre den.'
    },
    doorsHeading: 'De 24 lukene',
    doorsNote: 'Hver luke viser dagen sin, nivået og HoDoKu-vanskelighetsgraden. En åpen luke tar deg til oppgaven sin i sudokUI.',
    door: 'Luke',
    state: { locked: 'Låst', open: 'Åpen', today: 'I dag', closed: 'Stengt' },
    howHeading: 'Slik virker den',
    how: [
      'En luke åpner på dagen sin, ved midnatt etter din egen klokke, og står åpen til 31. desember, så en dag du gikk glipp av, kan tas igjen. En luke som ikke har fått dagen sin ennå, er låst: ingen lenke eller adresse åpner den før tiden.',
      'Bak luke 1 er en oppgave med HoDoKu-vanskelighetsgrad rundt 100, bak luke 24 en med rundt {top}, og hver luke har høyere vanskelighetsgrad enn den forrige. Luke 1 til {easy} er Lett: bare singler. Luke {medium} til 24 er Middels: der trengs også låste kandidater, par eller tripler. Hver luke viser nivået og vanskelighetsgraden sin, så du vet hva som kommer.',
      'Løser du en luke uten noe fra Hjelp-boksen, som hint, sjekk eller autokandidater, kan du sende inn tiden din fra seiersskjermen og se hvor den står blant alles, på lukens dag og opptil en uke etter.',
      'Fra 1. januar er kalenderen stengt. En luke du har begynt på, blir værende i appen, og du kan fullføre den.'
    ],
    play: 'Åpne sudokUI',
    daily: 'Spill dagens sudoku',
    inApp: 'Fra 1. november finner du kalenderen også i selve sudokUI, under Ny. Lukene åpner fra 1. desember.',
    imageAlt: 'Julekalenderen {year} i sudokUI: 24 luker, litt vanskeligere hver dag.',
    item: 'Luke {door}, {date}: {level}, HoDoKu-vanskelighetsgrad {score}'
  },
  es: {
    name: 'Calendario de adviento',
    title: 'Calendario de adviento de sudoku {year}: de menos a más',
    description:
      '24 casillas con un sudoku en cada una, del 1 al 24 de diciembre. Muy fácil al principio, algo más difícil cada día, hasta el nivel Medio. Gratis, sin cuenta.',
    h1: 'Calendario de adviento de sudoku {year}',
    lead:
      '24 casillas, una para cada día del 1 al 24 de diciembre, con un sudoku en cada una. La casilla 1 es muy fácil, y cada casilla es algo más difícil que la anterior; las últimas son de nivel Medio. Todo el mundo recibe el mismo sudoku en la misma casilla.',
    statusStatic: 'La casilla 1 se abre el 1 de diciembre de {year}, y la casilla 24 el 24 de diciembre.',
    status: {
      before: 'El calendario se abre el 1 de diciembre de {year}. Hasta entonces todas las casillas están bloqueadas.',
      day: 'Hoy se ha abierto la casilla {door}. Las casillas abiertas siguen abiertas hasta el 31 de diciembre.',
      all: 'Las 24 casillas están abiertas hasta el 31 de diciembre.',
      over: 'El calendario de {year} se ha cerrado. Una casilla que hayas empezado se queda en la app, y puedes terminarla.'
    },
    doorsHeading: 'Las 24 casillas',
    doorsNote: 'Cada casilla muestra su día, su nivel y su dificultad HoDoKu. Una casilla abierta te lleva a su sudoku en sudokUI.',
    door: 'Casilla',
    state: { locked: 'Bloqueada', open: 'Abierta', today: 'Hoy', closed: 'Cerrada' },
    howHeading: 'Cómo funciona',
    how: [
      'Una casilla se abre en su día, a medianoche según tu propio reloj, y sigue abierta hasta el 31 de diciembre, así que puedes recuperar un día que te hayas saltado. Una casilla cuyo día no ha llegado está bloqueada: ningún enlace ni dirección la abre antes de tiempo.',
      'En la casilla 1 hay un sudoku con una dificultad HoDoKu de unos 100, y en la casilla 24 uno de unos {top}; cada casilla tiene una dificultad más alta que la anterior. Las casillas 1 a {easy} son de nivel Fácil: solo únicos. Las casillas {medium} a 24 son de nivel Medio: piden además candidatos bloqueados, parejas o ternas. Cada casilla muestra su nivel y su dificultad, así que sabes lo que viene.',
      'Si resuelves una casilla sin usar nada del cuadro Ayuda, como las pistas, las revisiones o los candidatos automáticos, puedes enviar tu tiempo desde la pantalla de victoria y ver qué lugar ocupa entre los de todos, el día de su casilla y hasta una semana después.',
      'A partir del 1 de enero el calendario está cerrado. Una casilla que hayas empezado se queda en la app, y puedes terminarla.'
    ],
    play: 'Abre sudokUI',
    daily: 'Juega al sudoku del día',
    inApp: 'A partir del 1 de noviembre, el calendario también está en sudokUI, en Nuevo. Sus casillas se abren a partir del 1 de diciembre.',
    imageAlt: 'El calendario de adviento {year} de sudokUI: 24 casillas, algo más difícil cada día.',
    item: 'Casilla {door}, {date}: {level}, dificultad HoDoKu {score}'
  },
  de: {
    name: 'Adventskalender',
    title: 'Sudoku-Adventskalender {year}: jeden Tag etwas schwieriger',
    description:
      'Hinter jedem der 24 Türchen ein Sudoku, eines öffnet sich pro Tag vom 1. bis 24. Dezember. Anfangs sehr leicht, jeden Tag etwas schwieriger, bis Mittel. Kostenlos, ohne Konto.',
    h1: 'Sudoku-Adventskalender {year}',
    lead:
      '24 Türchen, eines für jeden Tag vom 1. bis 24. Dezember, und hinter jedem ein Sudoku. Türchen 1 ist sehr leicht, und jedes Türchen ist etwas schwieriger als das vorige; die letzten sind solide auf der Stufe Mittel. Alle bekommen dasselbe Sudoku hinter demselben Türchen.',
    statusStatic: 'Türchen 1 öffnet sich am 1. Dezember {year}, Türchen 24 am 24. Dezember.',
    status: {
      before: 'Der Kalender öffnet sich am 1. Dezember {year}. Bis dahin sind alle Türchen gesperrt.',
      day: 'Türchen {door} hat sich heute geöffnet. Jedes offene Türchen bleibt bis zum 31. Dezember offen.',
      all: 'Alle 24 Türchen sind bis zum 31. Dezember offen.',
      over: 'Der Kalender {year} ist geschlossen. Ein Türchen, das du angefangen hast, bleibt in der App, und du kannst es zu Ende spielen.'
    },
    doorsHeading: 'Die 24 Türchen',
    doorsNote: 'Jedes Türchen zeigt seinen Tag, seine Stufe und seine HoDoKu-Bewertung. Ein offenes Türchen führt dich zu seinem Sudoku in sudokUI.',
    door: 'Türchen',
    state: { locked: 'Gesperrt', open: 'Offen', today: 'Heute', closed: 'Geschlossen' },
    howHeading: 'So funktioniert es',
    how: [
      'Ein Türchen öffnet sich an seinem Tag, um Mitternacht nach deiner eigenen Uhr, und bleibt bis zum 31. Dezember offen, sodass du einen verpassten Tag nachholen kannst. Ein Türchen, dessen Tag noch nicht gekommen ist, ist gesperrt: Kein Link und keine Adresse öffnet es früher.',
      'Hinter Türchen 1 steckt ein Sudoku mit einer HoDoKu-Bewertung von etwa 100, hinter Türchen 24 eines mit etwa {top}, und jedes Türchen ist höher bewertet als das vorige. Die Türchen 1 bis {easy} haben die Stufe Leicht: nur Singles. Die Türchen {medium} bis 24 haben die Stufe Mittel: Hier kommen Locked Candidates, Paare oder Dreier dazu. Jedes Türchen zeigt seine Stufe und Bewertung, damit du weißt, was kommt.',
      'Löst du ein Türchen ohne etwas aus den Hilfen, etwa Hinweise, Prüfen oder Auto-Kandidaten, kannst du deine Zeit auf dem Siegesbildschirm einsenden und sehen, wo sie unter den Zeiten aller steht, am Tag des Türchens und bis zu einer Woche danach.',
      'Ab dem 1. Januar ist der Kalender geschlossen. Ein Türchen, das du angefangen hast, bleibt in der App, und du kannst es zu Ende spielen.'
    ],
    play: 'sudokUI öffnen',
    daily: 'Sudoku des Tages spielen',
    inApp: 'Ab dem 1. November ist der Kalender auch in sudokUI selbst, unter Neu. Seine Türchen öffnen sich ab dem 1. Dezember.',
    imageAlt: 'Der sudokUI-Adventskalender {year}: 24 Türchen, jeden Tag etwas schwieriger.',
    item: 'Türchen {door}, {date}: {level}, HoDoKu-Bewertung {score}'
  },
  fr: {
    name: 'Calendrier de l’Avent',
    title: 'Calendrier de l’Avent sudoku {year} : plus dur chaque jour',
    description:
      'Une grille derrière chacune des 24 portes, une porte par jour du 1er au 24 décembre. Très facile au début, un peu plus difficile chaque jour, jusqu’au niveau Moyen. Gratuit, sans compte.',
    h1: 'Calendrier de l’Avent sudoku {year}',
    lead:
      '24 portes, une pour chaque jour du 1er au 24 décembre, et une grille derrière chacune. La porte 1 est très facile, et chaque porte est un peu plus difficile que la précédente ; les dernières sont d’un bon niveau Moyen. Tout le monde a la même grille derrière la même porte.',
    statusStatic: 'La porte 1 s’ouvre le 1er décembre {year}, et la porte 24 le 24 décembre.',
    status: {
      before: 'Le calendrier s’ouvre le 1er décembre {year}. D’ici là, toutes les portes sont verrouillées.',
      day: 'La porte {door} s’est ouverte aujourd’hui. Toute porte ouverte le reste jusqu’au 31 décembre.',
      all: 'Les 24 portes sont ouvertes jusqu’au 31 décembre.',
      over: 'Le calendrier {year} est fermé. Une grille que vous avez commencée reste dans l’app, et vous pouvez la terminer.'
    },
    doorsHeading: 'Les 24 portes',
    doorsNote: 'Chaque porte indique son jour, son niveau et sa difficulté HoDoKu. Une porte ouverte vous mène à sa grille dans sudokUI.',
    door: 'Porte',
    state: { locked: 'Verrouillée', open: 'Ouverte', today: 'Aujourd’hui', closed: 'Fermée' },
    howHeading: 'Comment ça marche',
    how: [
      'Une porte s’ouvre le jour venu, à minuit selon votre propre horloge, et reste ouverte jusqu’au 31 décembre : vous pouvez donc rattraper un jour manqué. Une porte dont le jour n’est pas encore venu est verrouillée : aucun lien ni aucune adresse ne l’ouvre avant l’heure.',
      'Derrière la porte 1 se trouve une grille d’une difficulté HoDoKu d’environ 100, derrière la porte 24 une grille d’environ {top}, et chaque porte a une difficulté plus élevée que la précédente. Les portes 1 à {easy} sont de niveau Facile : uniquement des singletons. Les portes {medium} à 24 sont de niveau Moyen : elles demandent aussi des candidats verrouillés, des paires ou des triplets. Chaque porte affiche son niveau et sa difficulté : vous savez ce qui vous attend.',
      'Résolvez la grille d’une porte sans rien utiliser des Aides, comme les indices, les vérifications ou les candidats automatiques, et vous pourrez envoyer votre temps depuis l’écran de victoire et voir où il se situe parmi ceux de tous les joueurs, le jour de la porte et jusqu’à une semaine plus tard.',
      'À partir du 1er janvier, le calendrier est fermé. Une grille que vous avez commencée reste dans l’app, et vous pouvez la terminer.'
    ],
    play: 'Ouvrir sudokUI',
    daily: 'Jouer la grille du jour',
    inApp: 'Dès le 1er novembre, le calendrier est aussi dans sudokUI, sous Nouveau. Ses portes s’ouvrent à partir du 1er décembre.',
    imageAlt: 'Le calendrier de l’Avent {year} de sudokUI : 24 portes, un peu plus difficiles chaque jour.',
    item: 'Porte {door}, {date} : {level}, difficulté HoDoKu {score}'
  }
};

/**
 * The page's social card, a year's calendar in a language, in public/
 * beside the site's own card (made by scripts/og-advent-card.ts):
 * /og-advent-2026.png, /og-advent-2026.nb.png, /og-advent-2026.es.png
 */
export const adventCardPath = (lang: Lang, year: number) => `/og-advent-${year}${lang === 'en' ? '' : `.${lang}`}.png`;

/** the date formats a door's day is written in (the app's own, src/content/i18n.ts LANGS) */
export const ADVENT_LOCALE: Record<Lang, string> = { en: 'en-GB', nb: 'nb-NO', es: 'es-ES', de: 'de-DE', fr: 'fr-FR' };

/** {name} placeholders filled */
export const fillAdvent = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

/** the id of the list of doors the script reads, and of the status line it writes */
export const DOORS_ID = 'advent-doors';
export const STATUS_ID = 'advent-status';

/** what the door script writes, in the page's language */
export interface DoorWords {
  locked: string;
  open: string;
  today: string;
  closed: string;
  before: string;
  /** {door}: today's door */
  day: string;
  all: string;
  over: string;
}

/** the words the script writes on a page, out of its copy */
export const doorWords = (c: AdventPageCopy, year: number): DoorWords => ({
  locked: c.state.locked,
  open: c.state.open,
  today: c.state.today,
  closed: c.state.closed,
  before: fillAdvent(c.status.before, { year }),
  day: c.status.day,
  all: c.status.all,
  over: fillAdvent(c.status.over, { year })
});

/**
 * The inline script that opens the doors whose day has come by the
 * visitor's own clock. The list (DOORS_ID) names its year (data-year) and
 * the address a door's number goes after (data-app, /advent/2026/); each
 * door is an <a> without an address, data-door its number, with a
 * .state word. Door n of year Y is open from Y-12-n to Y-12-31 (advent.ts,
 * doorOpen): it gets its address, the class open (and today on its own
 * day) and its word; after 31 December every door is closed. The status
 * line (STATUS_ID) says where the calendar stands. It paints again, every
 * door from as it was written, a moment after each local midnight and
 * whenever the page is shown again or gets the focus (as the app's
 * src/ui/useToday.ts), so a page left open follows the date: the door
 * that opens at midnight becomes a link, and on 1 January the links go.
 * Plain ES5, no file to fetch, nothing stored and nothing sent: it reads
 * the device's date only.
 */
export function doorScript(words: DoorWords): string {
  // "<" in a string must not close the script element
  const json = JSON.stringify(words).replace(/</g, '\\u003c');
  return `(function () {
  var list = document.getElementById('${DOORS_ID}');
  if (!list) return;
  var words = ${json};
  var timer = 0;
  function paint() {
    var now = new Date();
    var today = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    var december = Number(list.getAttribute('data-year')) * 10000 + 1200;
    var doors = list.getElementsByTagName('a');
    for (var i = 0; i < doors.length; i++) {
      var door = doors[i];
      var n = Number(door.getAttribute('data-door'));
      var state = door.querySelector('.state');
      door.removeAttribute('href');
      if (today > december + 31) {
        door.className = 'door closed';
        state.textContent = words.closed;
      } else if (today >= december + n) {
        door.setAttribute('href', list.getAttribute('data-app') + n);
        door.className = today === december + n ? 'door open today' : 'door open';
        state.textContent = today === december + n ? words.today : words.open;
      } else {
        door.className = 'door';
        state.textContent = words.locked;
      }
    }
    var status = document.getElementById('${STATUS_ID}');
    if (status) {
      status.textContent =
        today <= december ? words.before : today <= december + 24 ? words.day.replace('{door}', String(today - december)) : today <= december + 31 ? words.all : words.over;
    }
  }
  function arm() {
    var now = new Date();
    var midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    clearTimeout(timer);
    timer = setTimeout(function () {
      paint();
      arm();
    }, midnight.getTime() - now.getTime() + 1000);
  }
  function again() {
    if (document.visibilityState === 'hidden') return;
    paint();
    arm();
  }
  paint();
  arm();
  if (document.addEventListener) document.addEventListener('visibilitychange', again);
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('focus', again);
})();`;
}
