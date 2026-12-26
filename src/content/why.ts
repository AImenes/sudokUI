// Why sudokUI?, in the owner's words (2 November 2026): what the app is for
// and what it promises, in the three languages. One copy, two places: the
// static page /why/ (and /nb/why/, /es/why/), which search engines read
// (src/content/learnPages.ts builds it, like the privacy page), and the
// dialog the app opens from its footer and its win screen
// (src/ui/SettingsInfo.tsx WhyDialog). Never shown on its own.
//
// {privacy} is the link to the privacy page, {feedback} the way to send
// feedback: a link to the app on the page, the report dialog in the app.
import type { Lang } from '../state/settings';
import { WHY_URL } from './staticRoutes';

export { WHY_URL };

export interface WhyCopy {
  /** the footers' word for it, and the dialog's title */
  name: string;
  /** the tab and a search result's headline */
  title: string;
  /** a search result's line: the teaching first, in 155 characters or fewer */
  description: string;
  lead: string;
  sections: { heading: string; paragraphs: string[] }[];
  /** the words {privacy} and {feedback} stand for */
  privacyLink: string;
  feedbackLink: string;
}

export const WHY: Record<Lang, WhyCopy> = {
  en: {
    name: 'Why sudokUI?',
    title: 'Why sudokUI? A free sudoku app that teaches',
    description:
      'A free sudoku app whose hints draw each technique on your own grid and explain it. HoDoKu ratings, a learning path, offline play, no ads, no account.',
    lead:
      "sudokUI is for playing sudoku without the clutter, and for getting better at it. When you're stuck, a hint shows the technique on your own grid, one step at a time, and says why it works. Next time you'll see it yourself. Want to learn something specific? Pick a technique in Practice to open a puzzle where you can use it.",
    sections: [
      {
        heading: "What's in it",
        paragraphs: [
          'Explore the technique guide, practise chains and play a daily puzzle. Your own games shape your learning path. Puzzle ratings follow the rules of HoDoKu, created by Bernhard Hobiger. sudokUI also has a rating of its own, a preview you can switch on in Settings. Available in English, Norwegian, Spanish, German and French.'
        ]
      },
      {
        heading: 'What stays true',
        paragraphs: [
          "Free: no ads, no paywall, no account. Games are saved on your device. By default, when you play online, the app reports game starts and completions without a player ID. You can turn these counts off in Settings ({privacy}). You can install the app or play in your browser. Once the browser has cached the app, you can play offline. Daily and Advent results, sending feedback and most website articles need a connection."
        ]
      },
      {
        heading: "What we're aiming for",
        paragraphs: [
          'The best solver engine and the best board to play on, on a phone, a tablet or a computer, with highlighting that shows what matters. Light and quick, and out of your way: no feeds, no followers, no streak guilt.'
        ]
      },
      {
        heading: 'Who makes it',
        paragraphs: [
          "AImenes on GitHub, with Claude. It's never finished, and every message gets read: tap “Looks wrong?” under a hint, or {feedback}."
        ]
      }
    ],
    privacyLink: 'see the privacy page',
    feedbackLink: 'send feedback from the app'
  },
  nb: {
    name: 'Hvorfor sudokUI?',
    title: 'Hvorfor sudokUI? En gratis sudoku-app som lærer deg',
    description:
      'Gratis sudoku-app: hintene tegner og forklarer teknikken på ditt eget brett. HoDoKu-vanskelighetsgrad, læringssti, virker uten nett, uten reklame og konto.',
    lead:
      'sudokUI er for å spille sudoku uten rot og fyll, og for å bli bedre til det. Når du står fast, viser et hint teknikken på ditt eget brett, ett steg om gangen, og forklarer hvorfor den virker. Neste gang ser du den selv. Vil du lære noe bestemt? Velg en teknikk under Øving, så får du en oppgave der du kan bruke den.',
    sections: [
      {
        heading: 'Hva du får',
        paragraphs: [
          'Utforsk teknikkguiden, øv på kjeder og løs dagens oppgave. Spillene dine former læringsstien din. Vi beregner vanskelighetsgraden etter reglene i HoDoKu, laget av Bernhard Hobiger. sudokUI har også en egen vanskelighetsgrad, en forhåndsversjon du kan slå på i Innstillinger. Tilgjengelig på engelsk, norsk, spansk, tysk og fransk.'
        ]
      },
      {
        heading: 'Det som alltid gjelder',
        paragraphs: [
          'Gratis: ingen reklame, ingen betalingsmur, ingen konto. Spillene dine lagres på enheten din. Når du spiller på nett, melder appen som standard fra om spill som startes og fullføres, uten spiller-ID. Du kan slå av tellingen i Innstillinger ({privacy}). Du kan installere appen eller spille i nettleseren. Når nettleseren har lagret appen, kan du spille uten nett. Du trenger nett for å se resultatene for dagens oppgave og julekalenderen, sende tilbakemeldinger og lese de fleste artiklene på nettstedet.'
        ]
      },
      {
        heading: 'Det vi sikter mot',
        paragraphs: [
          'Den beste løsningsmotoren og det beste brettet å spille på, på mobil, nettbrett eller datamaskin, med markering som viser det som betyr noe. Lett og rask, og den står ikke i veien: ingen strømmer, ingen følgere, ingen dårlig samvittighet for en brutt rekke.'
        ]
      },
      {
        heading: 'Hvem som lager den',
        paragraphs: [
          'AImenes på GitHub, sammen med Claude. Den blir aldri ferdig, og hver melding blir lest: trykk «Ser det feil ut?» under et hint, eller {feedback}.'
        ]
      }
    ],
    privacyLink: 'se personvernsiden',
    feedbackLink: 'send en tilbakemelding fra appen'
  },
  es: {
    name: '¿Por qué sudokUI?',
    title: '¿Por qué sudokUI? Una app de sudoku gratis que enseña',
    description:
      'App de sudoku gratis: sus pistas dibujan y explican la técnica en tu tablero. Dificultad HoDoKu, ruta de aprendizaje, sin conexión, sin anuncios ni cuenta.',
    lead:
      'sudokUI es para jugar al sudoku sin estorbos y para mejorar. Cuando te atascas, una pista muestra la técnica en tu propio tablero, paso a paso, y explica por qué funciona. La próxima vez la verás tú. ¿Quieres aprender algo concreto? Elige una técnica en Práctica y tendrás un sudoku en el que podrás aplicarla.',
    sections: [
      {
        heading: 'Qué incluye',
        paragraphs: [
          'Explora la guía de técnicas, practica cadenas y resuelve el sudoku del día. Tus partidas definen tu ruta de aprendizaje. La dificultad se calcula según las reglas de HoDoKu, creado por Bernhard Hobiger. sudokUI también tiene una dificultad propia, en versión preliminar, que puedes activar en Ajustes. Disponible en inglés, noruego, español, alemán y francés.'
        ]
      },
      {
        heading: 'Lo que no cambia',
        paragraphs: [
          'Gratis: sin anuncios, sin muro de pago, sin cuenta. Tus partidas se guardan en tu dispositivo. Por defecto, cuando juegas en línea, la aplicación informa del inicio y del final de las partidas sin un identificador de jugador. Puedes desactivar el recuento en Ajustes ({privacy}). Puedes instalar la aplicación o jugar en el navegador. Una vez que el navegador la guarda en caché, puedes jugar sin conexión. Necesitas conexión para consultar los resultados del sudoku diario y del calendario de adviento, enviar comentarios y leer la mayoría de los artículos de la web.'
        ]
      },
      {
        heading: 'A qué aspiramos',
        paragraphs: [
          'El mejor motor de resolución y el mejor tablero para jugar, en el móvil, la tableta o el ordenador, con un resaltado que muestra lo que importa. Ligera, rápida y sin estorbar: sin muros de publicaciones, sin seguidores, sin la culpa de romper una racha.'
        ]
      },
      {
        heading: 'Quién la hace',
        paragraphs: [
          'AImenes en GitHub, con Claude. Nunca está terminada y leemos cada mensaje: toca «¿Parece incorrecta?» bajo una pista o {feedback}.'
        ]
      }
    ],
    privacyLink: 'consulta la página de privacidad',
    feedbackLink: 'envía tus comentarios desde la app'
  },
  de: {
    name: 'Warum sudokUI?',
    title: 'Warum sudokUI? Eine kostenlose Sudoku-App zum Lernen',
    description:
      'Kostenlose Sudoku-App: Ihre Hinweise zeigen und erklären jede Technik in deinem eigenen Sudoku. HoDoKu-Bewertung, Lernpfad, offline, werbefrei, ohne Konto.',
    lead:
      'sudokUI ist dafür da, Sudoku ohne Ballast zu spielen und darin besser zu werden. Wenn du feststeckst, zeigt dir ein Hinweis die Technik auf deinem eigenen Spielfeld, Schritt für Schritt, und sagt, warum sie funktioniert. Beim nächsten Mal siehst du sie selbst. Willst du etwas Bestimmtes lernen? Wähle unter „Übung“ eine Technik. Du bekommst ein Sudoku, in dem du sie anwenden kannst.',
    sections: [
      {
        heading: 'Was drin ist',
        paragraphs: [
          'Entdecke den Technikleitfaden, übe Ketten und löse das Sudoku des Tages. Deine Spiele bestimmen deinen Lernpfad. Für die Bewertung gelten die Regeln von HoDoKu, dem Programm von Bernhard Hobiger. sudokUI hat auch eine eigene Bewertung, eine Vorabversion, die du in den Einstellungen einschalten kannst. Verfügbar auf Englisch, Norwegisch, Spanisch, Deutsch und Französisch.'
        ]
      },
      {
        heading: 'Was immer gilt',
        paragraphs: [
          'Kostenlos: keine Werbung, keine Bezahlschranke, kein Konto. Deine Spiele werden auf deinem Gerät gespeichert. Wenn du online spielst, meldet die App standardmäßig den Beginn und den Abschluss einer Partie ohne Spieler-ID. Du kannst die Zählung in den Einstellungen ausschalten ({privacy}). Du kannst die App installieren oder im Browser spielen. Sobald dein Browser die App zwischengespeichert hat, kannst du offline spielen. Für die Ergebnisse des täglichen Sudokus und des Adventskalenders, für Feedback und für die meisten Artikel auf der Website brauchst du eine Internetverbindung.'
        ]
      },
      {
        heading: 'Worauf wir hinarbeiten',
        paragraphs: [
          'Der beste Löser und das beste Spielfeld zum Spielen, auf dem Handy, dem Tablet oder dem Computer, mit Hervorhebungen, die zeigen, worauf es ankommt. Leicht, schnell und unaufdringlich: keine Feeds, keine Follower, kein schlechtes Gewissen wegen einer gerissenen Serie.'
        ]
      },
      {
        heading: 'Wer sie macht',
        paragraphs: [
          'AImenes auf GitHub, mit Claude. Sie wird nie fertig, und jede Nachricht wird gelesen: Tippe unter einem Hinweis auf „Sieht falsch aus?“, oder {feedback}.'
        ]
      }
    ],
    privacyLink: 'siehe die Datenschutzseite',
    feedbackLink: 'sende Feedback aus der App'
  },
  fr: {
    name: 'Pourquoi sudokUI\u202f?',
    title: 'Pourquoi sudokUI\u202f? Une appli de sudoku gratuite qui enseigne',
    description:
      'Sudoku gratuit dont les indices tracent et expliquent chaque technique sur votre grille. Difficulté HoDoKu, parcours guidé, hors ligne, sans pub ni compte.',
    lead:
      'sudokUI sert à jouer au sudoku sans fioritures, et à progresser. Quand vous bloquez, un indice montre la technique sur votre propre grille, une étape à la fois, et explique pourquoi elle fonctionne. La prochaine fois, vous la verrez vous-même. Vous voulez apprendre quelque chose de précis\u202f? Choisissez une technique dans Entraînement pour ouvrir une grille où vous pouvez l’appliquer.',
    sections: [
      {
        heading: 'Ce qu’on y trouve',
        paragraphs: [
          'Explorez le guide des techniques, entraînez-vous aux chaînes et résolvez la grille du jour. Vos parties orientent votre parcours d’apprentissage. La difficulté est calculée selon les règles de HoDoKu, créé par Bernhard Hobiger. sudokUI a aussi sa propre difficulté, en version préliminaire, que vous pouvez activer dans les Paramètres. Disponible en anglais, en norvégien, en espagnol, en allemand et en français.'
        ]
      },
      {
        heading: 'Ce qui ne change pas',
        paragraphs: [
          'Gratuit\u00a0: pas de publicité, pas de contenu payant, pas de compte. Vos parties sont enregistrées sur votre appareil. Par défaut, quand vous jouez en ligne, l’application signale le début et la fin des parties sans identifiant de joueur. Vous pouvez désactiver le comptage dans les Paramètres ({privacy}). Vous pouvez installer l’application ou jouer dans votre navigateur. Dès que le navigateur a mis l’application en cache, vous pouvez jouer hors ligne. Il faut une connexion pour consulter les résultats du sudoku du jour et du calendrier de l’Avent, envoyer un commentaire ou lire la plupart des articles du site.'
        ]
      },
      {
        heading: 'Ce que nous visons',
        paragraphs: [
          'Le meilleur solveur et la meilleure grille pour jouer, sur téléphone, tablette ou ordinateur, avec une mise en évidence qui montre ce qui compte. Légère, rapide et discrète\u00a0: pas de fil d’actualité, pas d’abonnés, pas de culpabilité pour une série interrompue.'
        ]
      },
      {
        heading: 'Qui la fait',
        paragraphs: [
          'AImenes sur GitHub, avec Claude. Elle n’est jamais finie, et chaque message est lu\u00a0: touchez «\u202fSemble faux\u202f?\u202f» sous un indice, ou {feedback}.'
        ]
      }
    ],
    privacyLink: 'voir la page de confidentialité',
    feedbackLink: 'envoyez vos commentaires depuis l’application'
  }
};
