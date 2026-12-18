// The home page, /, /nb/, /es/, /de/ and /fr/: the app itself, in English,
// Norwegian, Spanish, German and French. This file holds everything on it that changes with the
// language: the <head> (title, description, Open Graph, structured data,
// the language alternates) and the pre-hydration block that crawlers and
// slow connections see before the app mounts.
//
// index.html is the template: each such part is a <!--home:name-->
// placeholder there, and renderHome() fills it. vite.config.ts does that on
// the dev server for every request, and in the build, which also writes
// nb/, es/, de/ and fr/index.html beside index.html for the service worker
// to precache. src/main.tsx starts the app in the language of /nb/, /es/,
// /de/ and /fr/.
//
// Every sentence says what the app really does, and the translations say
// exactly what the English says. tests/home.test.ts holds the numbers to the
// catalogue, the titles to about 60 characters and the descriptions to
// about 155 (what search results show), and the three versions to the same
// structure. Terminology: docs/translations.md and the published glossary.
//
// vite.config.ts bundles this file, so it imports nothing heavier than
// staticRoutes and the quiet line to the advent calendar (adventLine.ts,
// which imports nothing more itself).
import type { Lang } from '../state/settings';
import { RATING_URL } from './staticRoutes';
import { seasonLine } from './adventLine';

export const SITE = 'https://sudokui.app';
const SOURCE = 'https://github.com/AImenes/sudokUI';

export const HOME_LANGS: Lang[] = ['en', 'nb', 'es', 'de', 'fr'];
const OG_LOCALE: Record<Lang, string> = { en: 'en_GB', nb: 'nb_NO', es: 'es_ES', de: 'de_DE', fr: 'fr_FR' };

/** the home page's path in a language: /, /nb/, /es/ (langRoot in i18n.ts) */
export const homePath = (lang: Lang) => (lang === 'en' ? '/' : `/${lang}/`);

/** the social preview card in a language (public/og-card*.png, made by scripts/og-card.ts) */
export const ogCard = (lang: Lang) => `${SITE}/og-card${lang === 'en' ? '' : `.${lang}`}.png`;

/** the language a home address stands for, /nb/ or /es/; null for / (langOfPath in i18n.ts) */
export function homeLangOfPath(path: string): Lang | null {
  const m = /^\/(nb|es|de|fr)\/?$/.exec(path);
  return m ? (m[1] as Lang) : null;
}

/**
 * The navigations the service worker may answer with the app shell: the
 * home page in every language, with or without a query string, and the
 * share addresses, /p/<puzzle>, /daily/<date> and a door of the advent
 * calendar's /advent/<year>/<door>, under every language root (share.ts,
 * dailies.ts, advent.ts). /nb/ and /es/ themselves are answered from
 * the precache with their own page; the shell is the offline fallback
 * when a query string keeps them from matching it. A share address is
 * the app too: the Worker renders it with a preview for crawlers and chat
 * apps, but a player with the app installed gets the shell at once,
 * offline as well, and the app reads the puzzle or the day from the path.
 * Everything else is a real document or a real 404.
 */
export const APP_NAVIGATION = /^\/(?:(?:nb|es|de|fr)\/)?(?:p\/[0-9.]{81}\/?|daily\/\d{4}-\d{2}-\d{2}\/?|advent\/\d{4}\/\d{1,2}\/?)?(?:\?.*)?$/;

/** a page under a language's prefix: /learn/ in English, /nb/learn/ in Norwegian */
const inLang = (lang: Lang, path: string) => (lang === 'en' ? path : `/${lang}${path}`);

/** where the links under the introduction go, in this order, each in the page's own language */
export const BOOT_LINKS = ['/learn/', RATING_URL, '/sudoku-solver/', '/daily-sudoku/', '/hodoku/', '/learn/glossary/'];

export interface HomeCopy {
  /** the tab, and the headline of a search result */
  title: string;
  /** the text of a search result */
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogImageAlt: string;
  /** structured data: what the app is, what it needs and what it does */
  appDescription: string;
  requirements: string;
  features: string[];
  /** the pre-hydration block */
  h1: string;
  intro: string;
  /** the labels of BOOT_LINKS, in its order */
  links: string[];
  loading: string;
  /** shown without JavaScript, followed by the link to the source */
  noscript: string;
}

export const HOME: Record<Lang, HomeCopy> = {
  en: {
    title: 'Free sudoku online: play and learn the techniques | sudokUI',
    description:
      'Play free sudoku, rate the difficulty of any puzzle (HoDoKu-compatible scores) and practise 62 solving techniques with hints that explain every step.',
    ogTitle: 'sudokUI: free sudoku, technique trainer and difficulty rating',
    ogDescription:
      'Play sudoku, rate the difficulty of any puzzle with HoDoKu-compatible scores, and practise 62 solving techniques with hints that explain every step. Free, works offline, no ads.',
    ogImageAlt: 'sudokUI: play, practise and rate sudoku. A board with an X-Wing pattern highlighted.',
    appDescription:
      'Free open-source sudoku app that rates the difficulty of any puzzle with HoDoKu-compatible scores and teaches 62 named solving techniques with hints that explain every step.',
    requirements: 'Requires JavaScript',
    features: [
      'A HoDoKu rating for any sudoku, with HoDoKu’s five difficulty levels',
      '79 machine-verified solving techniques with step-by-step hints',
      'Practice mode for 62 named techniques, X-Wing to Death Blossom',
      'A step-by-step solver that names and explains every step',
      'A shared daily puzzle, identical worldwide',
      'Shareable puzzle and position links',
      'Offline play, no ads, no account'
    ],
    h1: 'sudokUI',
    intro:
      'A free, open-source sudoku app for playing, practising and rating puzzles. It rates the difficulty of any sudoku with HoDoKu-compatible scores, knows 79 solving techniques with hints that explain every step, and has a practice mode for 62 of them, from X-Wings to Death Blossoms. One shared daily puzzle, no ads, no account, works offline.',
    links: [
      'Sudoku solving techniques explained',
      'Sudoku difficulty checker: rate any puzzle',
      'A sudoku solver that explains every step',
      'Daily sudoku',
      'HoDoKu-compatible ratings in your browser',
      'Sudoku glossary'
    ],
    loading: 'Loading the board…',
    noscript: 'sudokUI needs JavaScript to run. The app is free and open source:'
  },
  nb: {
    title: 'Spill sudoku gratis på nett og lær teknikkene | sudokUI',
    description:
      'Spill sudoku gratis på nett, finn HoDoKu-vanskelighetsgraden til enhver oppgave, og øv på 62 teknikker med hint som forklarer hvert steg.',
    ogTitle: 'sudokUI: gratis sudoku, teknikktrening og vanskelighetsgrad',
    ogDescription:
      'Spill sudoku, finn HoDoKu-vanskelighetsgraden til enhver oppgave, og øv på 62 løsningsteknikker med hint som forklarer hvert steg. Gratis, virker uten nett, ingen reklame.',
    ogImageAlt: 'sudokUI: spill, øv på og vurder sudoku. Et brett der et X-Wing-mønster er uthevet.',
    appDescription:
      'Gratis sudokuapp med åpen kildekode som finner HoDoKu-vanskelighetsgraden til enhver oppgave, og som lærer deg 62 navngitte løsningsteknikker med hint som forklarer hvert steg.',
    requirements: 'Krever JavaScript',
    features: [
      'HoDoKu-vanskelighetsgrad for enhver sudoku, med HoDoKus fem nivåer',
      '79 maskinkontrollerte løsningsteknikker med hint steg for steg',
      'Øvingsmodus for 62 navngitte teknikker, fra X-Wing til Death Blossom',
      'En sudokuløser som går steg for steg og navngir og forklarer hvert steg',
      'Dagens sudoku, den samme for alle i hele verden',
      'Lenker til oppgaver og stillinger som kan deles',
      'Spill uten nett, ingen reklame, ingen konto'
    ],
    h1: 'sudokUI',
    intro:
      'En gratis sudokuapp med åpen kildekode for å spille, øve og vurdere oppgaver. Den finner HoDoKu-vanskelighetsgraden til enhver sudoku, kan 79 løsningsteknikker med hint som forklarer hvert steg, og har øvingsmodus for 62 av dem, fra X-Wing til Death Blossom. Dagens sudoku er den samme for alle. Ingen reklame, ingen konto, og appen virker uten nett.',
    links: [
      'Teknikker for å løse sudoku, forklart',
      'Sjekk vanskelighetsgraden til en sudoku',
      'En sudokuløser som forklarer hvert steg',
      'Dagens sudoku',
      'HoDoKu-kompatibel vanskelighetsgrad i nettleseren din',
      'Ordliste for sudoku'
    ],
    loading: 'Laster inn brettet…',
    noscript: 'sudokUI trenger JavaScript for å kjøre. Appen er gratis og har åpen kildekode:'
  },
  es: {
    title: 'Juega al sudoku gratis online y aprende técnicas | sudokUI',
    description:
      'Juega al sudoku gratis, mide la dificultad HoDoKu de cualquier sudoku y practica 62 técnicas con pistas que explican cada paso.',
    ogTitle: 'sudokUI: sudoku gratis, entrenador de técnicas y cálculo de dificultad',
    ogDescription:
      'Juega al sudoku, mide la dificultad HoDoKu de cualquier sudoku y practica 62 técnicas de resolución con pistas que explican cada paso. Gratis, sin anuncios y funciona sin conexión.',
    ogImageAlt: 'sudokUI: juega, practica y evalúa sudokus. Un tablero con un patrón de X-Wing resaltado.',
    appDescription:
      'App de sudoku gratuita y de código abierto que mide la dificultad HoDoKu de cualquier sudoku y enseña 62 técnicas de resolución con nombre propio, con pistas que explican cada paso.',
    requirements: 'Requiere JavaScript',
    features: [
      'Dificultad HoDoKu de cualquier sudoku, con los cinco niveles de HoDoKu',
      '79 técnicas de resolución verificadas automáticamente, con pistas paso a paso',
      'Modo de práctica para 62 técnicas con nombre propio, del X-Wing al Death Blossom',
      'Un resolvedor paso a paso que nombra y explica cada paso',
      'Un sudoku del día compartido, idéntico en todo el mundo',
      'Enlaces para compartir sudokus y posiciones',
      'Juego sin conexión, sin anuncios y sin cuenta'
    ],
    h1: 'sudokUI',
    intro:
      'Una app de sudoku gratuita y de código abierto para jugar, practicar y evaluar sudokus. Mide la dificultad HoDoKu de cualquier sudoku, conoce 79 técnicas de resolución con pistas que explican cada paso y tiene un modo de práctica para 62 de ellas, del X-Wing al Death Blossom. Un único sudoku del día, igual para todos. Sin anuncios, sin cuenta y funciona sin conexión.',
    links: [
      'Técnicas para resolver sudokus, explicadas',
      'Calcula la dificultad de un sudoku',
      'Un resolvedor de sudokus que explica cada paso',
      'Sudoku diario',
      'Dificultad compatible con HoDoKu en tu navegador',
      'Glosario de sudoku'
    ],
    loading: 'Cargando el tablero…',
    noscript: 'sudokUI necesita JavaScript para funcionar. La app es gratuita y de código abierto:'
  },
  de: {
    title: 'Sudoku kostenlos online spielen, Techniken lernen | sudokUI',
    description:
      'Spiele Sudoku kostenlos, bewerte die Schwierigkeit jedes Sudokus (HoDoKu-kompatibel) und übe 62 Lösungstechniken mit Hinweisen, die jeden Schritt erklären.',
    ogTitle: 'sudokUI: kostenloses Sudoku, Techniktrainer und Schwierigkeitsbewertung',
    ogDescription:
      'Spiele Sudoku, bewerte die Schwierigkeit jedes Sudokus HoDoKu-kompatibel und übe 62 Lösungstechniken mit Hinweisen, die jeden Schritt erklären. Kostenlos, funktioniert ohne Internet, ohne Werbung.',
    ogImageAlt: 'sudokUI: Sudoku spielen, üben und bewerten. Ein Spielfeld mit hervorgehobenem X-Wing-Muster.',
    appDescription:
      'Kostenlose, quelloffene Sudoku-App, die die Schwierigkeit jedes Sudokus HoDoKu-kompatibel bewertet und 62 benannte Lösungstechniken lehrt, mit Hinweisen, die jeden Schritt erklären.',
    requirements: 'Erfordert JavaScript',
    features: [
      'Eine HoDoKu-Bewertung für jedes Sudoku, mit den fünf Schwierigkeitsstufen von HoDoKu',
      '79 maschinell geprüfte Lösungstechniken mit Hinweisen Schritt für Schritt',
      'Übungsmodus für 62 benannte Techniken, vom X-Wing bis zur Death Blossom',
      'Ein Löser, der Schritt für Schritt vorgeht und jeden Schritt benennt und erklärt',
      'Ein gemeinsames Sudoku des Tages, weltweit dasselbe',
      'Sudokus und Positionen per Link teilen',
      'Spielen ohne Internet, ohne Werbung, ohne Konto'
    ],
    h1: 'sudokUI',
    intro:
      'Eine kostenlose, quelloffene Sudoku-App zum Spielen, Üben und Bewerten von Sudokus. Sie bewertet die Schwierigkeit jedes Sudokus HoDoKu-kompatibel, kennt 79 Lösungstechniken mit Hinweisen, die jeden Schritt erklären, und hat einen Übungsmodus für 62 davon, vom X-Wing bis zur Death Blossom. Ein gemeinsames Sudoku des Tages für alle, keine Werbung, kein Konto, funktioniert auch ohne Internet.',
    links: [
      'Lösungsstrategien für Sudoku, erklärt',
      'Sudoku-Schwierigkeit prüfen: jedes Sudoku bewerten',
      'Ein Sudoku-Löser, der jeden Schritt erklärt',
      'Sudoku des Tages',
      'HoDoKu-kompatible Bewertung im Webbrowser',
      'Sudoku-Glossar'
    ],
    loading: 'Spielfeld wird geladen…',
    noscript: 'sudokUI braucht JavaScript, um zu laufen. Die App ist kostenlos und quelloffen:'
  },
  fr: {
    title: 'Sudoku gratuit en ligne\u00a0: jouer et apprendre | sudokUI',
    description:
      'Jouez au sudoku gratuit, mesurez la difficulté HoDoKu de toute grille et entraînez-vous à 62 techniques avec des indices qui expliquent chaque étape.',
    ogTitle: 'sudokUI\u00a0: sudoku gratuit, entraînement aux techniques et mesure de la difficulté',
    ogDescription:
      'Jouez au sudoku, mesurez la difficulté HoDoKu de n’importe quelle grille et entraînez-vous à 62 techniques de résolution avec des indices qui expliquent chaque étape. Gratuit, fonctionne hors ligne, sans publicité.',
    ogImageAlt: 'sudokUI\u00a0: jouer au sudoku, vous exercer et évaluer des grilles. Une grille avec un X-Wing mis en évidence.',
    appDescription:
      'Application de sudoku gratuite et libre qui mesure la difficulté HoDoKu de n’importe quelle grille et enseigne 62 techniques de résolution nommées, avec des indices qui expliquent chaque étape.',
    requirements: 'Nécessite JavaScript',
    features: [
      'La difficulté HoDoKu de n’importe quelle grille, avec les cinq niveaux de difficulté de HoDoKu',
      '79 techniques de résolution vérifiées par machine, avec des indices pas à pas',
      'Entraînement à 62 techniques nommées, du X-Wing au Death Blossom',
      'Un solveur pas à pas qui nomme et explique chaque étape',
      'Une grille du jour commune, identique dans le monde entier',
      'Des liens à partager pour les grilles et les positions',
      'Jeu hors ligne, sans publicité, sans compte'
    ],
    h1: 'sudokUI',
    intro:
      'Une application de sudoku gratuite et libre pour jouer, vous exercer et évaluer des grilles. Elle mesure la difficulté HoDoKu de n’importe quelle grille, connaît 79 techniques de résolution avec des indices qui expliquent chaque étape, et propose un entraînement à 62 d’entre elles, du X-Wing au Death Blossom. Une seule grille du jour, la même pour tous, sans publicité, sans compte, et elle fonctionne hors ligne.',
    links: [
      'Techniques pour résoudre un sudoku, expliquées',
      'Difficulté d’un sudoku\u00a0: évaluez n’importe quelle grille',
      'Un solveur de sudoku qui explique chaque étape',
      'La grille du jour',
      'Difficulté compatible HoDoKu dans votre navigateur',
      'Glossaire du sudoku'
    ],
    loading: 'Chargement de la grille…',
    noscript: 'sudokUI a besoin de JavaScript pour fonctionner. L’application est gratuite et libre\u00a0:'
  }
};

// ---- rendering --------------------------------------------------------------

/** text as HTML; the ellipsis written as index.html always had it */
const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/…/g, '&hellip;');

/** running text in lines of at most 68 characters, as index.html has always been laid out */
function wrap(text: string, width = 68): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * JSON laid out as index.html has always had it: two spaces a level, and a
 * list or object of plain values on one line when that line is short.
 * "<" is escaped, so no string can close the script element.
 */
function layoutJson(value: unknown, indent = ''): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value).replace(/</g, '\\u003c');
  const list = Array.isArray(value);
  const entries: [string | null, unknown][] = list
    ? (value as unknown[]).map((v) => [null, v])
    : Object.entries(value as Record<string, unknown>);
  const show = ([key, v]: [string | null, unknown], at: string) =>
    (key === null ? '' : `${JSON.stringify(key)}: `) + layoutJson(v, at);
  if (entries.every(([, v]) => v === null || typeof v !== 'object')) {
    const inner = entries.map((e) => show(e, indent)).join(', ');
    const flat = list ? `[${inner}]` : `{ ${inner} }`;
    if (flat.length <= 64) return flat;
  }
  const at = indent + '  ';
  return `${list ? '[' : '{'}\n${entries.map((e) => at + show(e, at)).join(',\n')}\n${indent}${list ? ']' : '}'}`;
}

/** the schema.org description of the page: the site in this language, and the app */
export function structuredData(lang: Lang) {
  const c = HOME[lang];
  const url = SITE + homePath(lang);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${url}#website`,
        name: 'sudokUI',
        alternateName: ['sudokui'],
        url,
        inLanguage: lang
      },
      {
        '@type': 'WebApplication',
        name: 'sudokUI',
        url,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any',
        browserRequirements: c.requirements,
        isAccessibleForFree: true,
        inLanguage: lang,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        sameAs: [SOURCE],
        isPartOf: { '@id': `${url}#website` },
        featureList: c.features,
        description: c.appDescription
      }
    ]
  };
}

/** the placeholders' contents in a language; a part that spans lines is indented relative to its first line */
function parts(lang: Lang): Record<string, string> {
  const c = HOME[lang];
  const url = SITE + homePath(lang);
  return {
    lang,
    title: esc(c.title),
    description: esc(c.description),
    // the page itself, the same page in every language, and the one for
    // everyone else (English)
    links: [
      `<link rel="canonical" href="${url}" />`,
      ...HOME_LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${homePath(l)}" />`),
      `<link rel="alternate" hreflang="x-default" href="${SITE}${homePath('en')}" />`
    ].join('\n'),
    'og-title': esc(c.ogTitle),
    'og-description': esc(c.ogDescription),
    url,
    'og-locale': [
      `<meta property="og:locale" content="${OG_LOCALE[lang]}" />`,
      ...HOME_LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l]}" />`)
    ].join('\n'),
    'og-image': ogCard(lang),
    'og-image-alt': esc(c.ogImageAlt),
    'json-ld': layoutJson(structuredData(lang)),
    boot: [
      `<h1>${esc(c.h1)}</h1>`,
      '<p>',
      ...wrap(esc(c.intro)).map((l) => `  ${l}`),
      '</p>',
      '<ul>',
      ...BOOT_LINKS.map((path, i) => `  <li><a href="${inLang(lang, path)}">${esc(c.links[i])}</a></li>`),
      '</ul>',
      // the advent calendar's page, a quiet line in November and December (adventLine.ts)
      ...seasonLine(lang),
      `<p>${esc(c.loading)}</p>`,
      '<noscript>',
      '  <p>',
      ...wrap(esc(c.noscript)).map((l) => `    ${l}`),
      `    <a href="${SOURCE}">${SOURCE.replace('https://', '')}</a>`,
      '  </p>',
      '</noscript>'
    ].join('\n')
  };
}

/**
 * A template with every <!--home:name--> placeholder filled. A part that
 * spans lines takes the indentation of the line it starts on, and the
 * template's line endings. Throws on a placeholder it does not know and
 * on one the template lacks, so the template and the fill cannot drift.
 * The home pages fill index.html this way, and so does the share page
 * (share.ts), from the built copy of it the build keeps as share.tpl.
 */
export function fillTemplate(template: string, fill: Record<string, string>): string {
  const newline = template.includes('\r\n') ? '\r\n' : '\n';
  const used = new Set<string>();
  const html = template.replace(/<!--home:([\w-]+)-->/g, (_, name: string, offset: number) => {
    if (!(name in fill)) throw new Error(`index.html: unknown placeholder <!--home:${name}-->`);
    used.add(name);
    const indent = /^[ \t]*/.exec(template.slice(template.lastIndexOf('\n', offset) + 1))![0];
    return fill[name].replace(/\n/g, newline + indent);
  });
  const missing = Object.keys(fill).filter((name) => !used.has(name));
  if (missing.length) throw new Error(`index.html lacks ${missing.map((m) => `<!--home:${m}-->`).join(', ')}`);
  return html;
}

/** index.html in a language */
export const renderHome = (template: string, lang: Lang): string => fillTemplate(template, parts(lang));
