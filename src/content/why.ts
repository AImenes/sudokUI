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
      "sudokUI is for playing sudoku without the clutter, and for getting better at it. When you're stuck, a hint shows the technique on your own grid, one step at a time, and says why it works. Next time you'll see it yourself. Want to learn something specific? Pick a technique and you get a puzzle that needs it.",
    sections: [
      {
        heading: "What's in it",
        paragraphs: [
          'All the techniques human solvers use, found and rated the way HoDoKu does it (thanks to its author, Bernhard Hobiger). A learning path from your own games, a chain trainer, a daily puzzle and a guide to every technique. In English, Norwegian, Spanish, German and French.'
        ]
      },
      {
        heading: 'What stays true',
        paragraphs: [
          "Free: no ads, no paywall, no account. Your games stay on your device. We count games started and finished, with no ID and nothing that tells you apart ({privacy}). It's a web app you can install, and it works offline: load it once and it keeps working, even through a seven-hour flight. Only the website's articles and the daily's global times need a connection."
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
      'sudokUI er for å spille sudoku uten rot og fyll, og for å bli bedre til det. Når du står fast, viser et hint teknikken på ditt eget brett, ett steg om gangen, og forklarer hvorfor den virker. Neste gang ser du den selv. Vil du lære noe bestemt? Velg en teknikk, så får du en oppgave som trenger den.',
    sections: [
      {
        heading: 'Hva du får',
        paragraphs: [
          'Alle teknikkene menneskelige løsere bruker, funnet og vurdert slik HoDoKu gjør det (takk til forfatteren, Bernhard Hobiger). En læringssti bygget på dine egne spill, en kjedetrener, dagens oppgave og en guide til hver teknikk. På engelsk, norsk, spansk, tysk og fransk.'
        ]
      },
      {
        heading: 'Det som alltid gjelder',
        paragraphs: [
          'Gratis: ingen reklame, ingen betalingsmur, ingen konto. Spillene dine blir på enheten din. Vi teller spill som startes og fullføres, uten ID og uten noe som skiller deg fra andre ({privacy}). Det er en nettapp du kan installere, og den virker uten nett: last den inn én gang, så fortsetter den å virke, også gjennom en flytur på sju timer. Bare artiklene på nettstedet og de globale tidene for dagens oppgave trenger nett.'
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
      'sudokUI es para jugar al sudoku sin estorbos y para mejorar. Cuando te atascas, una pista muestra la técnica en tu propio tablero, paso a paso, y explica por qué funciona. La próxima vez la verás tú. ¿Quieres aprender algo concreto? Elige una técnica y tendrás un sudoku que la necesita.',
    sections: [
      {
        heading: 'Qué incluye',
        paragraphs: [
          'Todas las técnicas que usan los resolutores humanos, encontradas y valoradas como lo hace HoDoKu (gracias a su autor, Bernhard Hobiger). Un camino de aprendizaje a partir de tus propias partidas, un entrenador de cadenas, un sudoku diario y una guía de cada técnica. En inglés, noruego, español, alemán y francés.'
        ]
      },
      {
        heading: 'Lo que no cambia',
        paragraphs: [
          'Gratis: sin anuncios, sin muro de pago, sin cuenta. Tus partidas se quedan en tu dispositivo. Contamos las partidas empezadas y terminadas, sin identificador y sin nada que te distinga ({privacy}). Es una aplicación web que puedes instalar y funciona sin conexión: cárgala una vez y sigue funcionando, incluso durante un vuelo de siete horas. Solo los artículos de la web y los tiempos globales del diario necesitan conexión.'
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
      'sudokUI ist dafür da, Sudoku ohne Ballast zu spielen und darin besser zu werden. Wenn du feststeckst, zeigt dir ein Hinweis die Technik auf deinem eigenen Spielfeld, Schritt für Schritt, und sagt, warum sie funktioniert. Beim nächsten Mal siehst du sie selbst. Willst du etwas Bestimmtes lernen? Wähle eine Technik, und du bekommst ein Sudoku, das sie braucht.',
    sections: [
      {
        heading: 'Was drin ist',
        paragraphs: [
          'Alle Techniken, mit denen Menschen Sudokus lösen, gefunden und bewertet, wie HoDoKu es tut (danke an seinen Autor, Bernhard Hobiger). Ein Lernpfad aus deinen eigenen Spielen, ein Kettentrainer, ein Sudoku des Tages und eine Anleitung zu jeder Technik. Auf Englisch, Norwegisch, Spanisch, Deutsch und Französisch.'
        ]
      },
      {
        heading: 'Was immer gilt',
        paragraphs: [
          'Kostenlos: keine Werbung, keine Bezahlschranke, kein Konto. Deine Spiele bleiben auf deinem Gerät. Wir zählen begonnene und beendete Spiele, ohne ID und ohne irgendetwas, das dich von anderen unterscheidet ({privacy}). Es ist eine Web-App, die du installieren kannst, und sie funktioniert offline: Einmal geladen, läuft sie weiter, sogar während eines siebenstündigen Flugs. Nur die Artikel der Website und die weltweiten Zeiten des Sudokus des Tages brauchen eine Verbindung.'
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
      'sudokUI sert à jouer au sudoku sans fioritures, et à progresser. Quand vous bloquez, un indice montre la technique sur votre propre grille, une étape à la fois, et explique pourquoi elle fonctionne. La prochaine fois, vous la verrez vous-même. Vous voulez apprendre quelque chose de précis\u202f? Choisissez une technique et vous obtenez une grille qui en a besoin.',
    sections: [
      {
        heading: 'Ce qu’on y trouve',
        paragraphs: [
          'Toutes les techniques qu’utilisent les joueurs humains, trouvées et évaluées comme le fait HoDoKu (merci à son auteur, Bernhard Hobiger). Un parcours d’apprentissage tiré de vos propres parties, un entraîneur de chaînes, une grille du jour et un guide de chaque technique. En anglais, en norvégien, en espagnol, en allemand et en français.'
        ]
      },
      {
        heading: 'Ce qui ne change pas',
        paragraphs: [
          'Gratuit\u00a0: pas de publicité, pas de contenu payant, pas de compte. Vos parties restent sur votre appareil. Nous comptons les parties commencées et terminées, sans identifiant et sans rien qui vous distingue ({privacy}). C’est une application web que vous pouvez installer, et elle fonctionne hors ligne\u00a0: chargez-la une fois et elle continue de fonctionner, même pendant un vol de sept heures. Seuls les articles du site et les temps mondiaux de la grille du jour nécessitent une connexion.'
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
