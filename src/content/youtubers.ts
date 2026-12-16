// YouTubers, the second tab of Why sudokUI? (the owner, 10 December 2026):
// the players who make sudoku videos with sudokUI, a word on each, and an
// invitation to the others. One copy, two places, as Why sudokUI? itself
// (src/content/why.ts): the static page /why/youtubers/ (and
// /nb/why/youtubers/, /es/why/youtubers/), which src/content/learnPages.ts
// builds, and the YouTubers tab of the app's Why dialog
// (src/ui/SettingsInfo.tsx WhyDialog).
//
// A creator is listed only with their OK, and taken off the list whenever
// they ask (docs/online-goals.md, "YouTubers"). Each entry links the
// channel's own address on YouTube, as a plain link: no player, no
// thumbnail, nothing of YouTube's is loaded by the page or the app, so the
// privacy page (src/content/privacy.ts) holds as it is.
import type { Lang } from '../state/settings';
import { YOUTUBERS_URL } from './staticRoutes';

export { YOUTUBERS_URL };

/** where a creator writes in, and asks to come off the list: the site's one public address */
export const CONTACT = 'feedback@sudokui.app';

export interface Creator {
  /** the channel's name, as the channel writes it, the same in every language */
  name: string;
  /** the channel's own address on YouTube */
  channel: string;
  /** the month of the creator's first video with sudokUI: YYYY-MM */
  since: string;
  /** the language the videos are in, as each language names it */
  language: Record<Lang, string>;
  /** credited as the first YouTuber to use sudokUI in a video */
  first?: boolean;
  /** one line about the channel, true to it, in each language, with no pronoun for the creator */
  about: Record<Lang, string>;
}

/**
 * The list, in the order the creators first used sudokUI in a video.
 * Adding a creator, with their OK, is one entry here.
 */
export const CREATORS: Creator[] = [
  {
    // "Herzlich willkommen beim gechilltesten und ehrlichsten Sudoku-Kanal
    // weit und breit": calm, honest solving for learners, mistakes kept
    // in. Its video "Ist das die beste GRATIS Sudoku App?" (December 2026)
    // plays sudokUI, the first by a YouTuber (the owner). Listed with the
    // creator's OK, 10 December 2026, given in a reply on YouTube ("Gerne
    // darfst Du mich erwähnen") to a comment asking to name the channel
    // here as the first YouTuber to play sudokUI (docs/online-goals.md,
    // "YouTubers")
    name: 'Sudoku_Dude_YT',
    channel: 'https://www.youtube.com/@Sudoku_Dude_YT',
    since: '2026-12',
    language: { en: 'German', nb: 'tysk', es: 'alemán', de: 'Deutsch', fr: 'allemand' },
    first: true,
    about: {
      en: 'Calm, honest solving videos for learners, with the mistakes left in.',
      nb: 'Rolige og ærlige videoer for deg som vil lære å løse sudoku, med feil og alt.',
      es: 'Vídeos tranquilos y sinceros para quien aprende a resolver sudokus, sin cortar los errores.',
      de: 'Ruhige, ehrliche Lösungsvideos für Lernende, Fehler inklusive.',
      fr: 'Des vidéos de résolution calmes et honnêtes pour apprendre, sans couper les erreurs.'
    }
  }
];

export interface YoutubersCopy {
  /** the tab's word, and the breadcrumb's */
  name: string;
  /** the browser's tab and a search result's headline: it names the brand already */
  title: string;
  /** a search result's line */
  description: string;
  /** the page's heading, and the tab's in the app: what every creator on the list does, no more */
  heading: string;
  lead: string;
  /** the credit on the first creator's entry */
  first: string;
  /** {month}: the month of the creator's first video with sudokUI, said as that and nothing more (not a tie to sudokUI) */
  since: string;
  /** {language}: the language the videos are in */
  videos: string;
  /** the invitation to the others: its heading, and its words, {mail} the address as a link */
  inviteHeading: string;
  invite: string;
  /** a creator on the list can ask to come off it */
  leave: string;
  /** the subject the invitation's link fills in */
  subject: string;
}

export const YOUTUBERS: Record<Lang, YoutubersCopy> = {
  en: {
    name: 'YouTubers',
    title: 'YouTubers who make sudoku videos with sudokUI',
    description:
      'The YouTubers who make sudoku videos with sudokUI, the free sudoku app. The first was Sudoku_Dude_YT. Make videos with it too? Ask to be on the list.',
    heading: 'YouTubers who make videos with sudokUI',
    lead: 'These players use sudokUI in their videos. Watching someone solve and explain each step out loud is one of the best ways to learn.',
    first: 'The first YouTuber to use sudokUI in a video',
    since: 'First video with sudokUI: {month}',
    videos: 'Videos in {language}',
    inviteHeading: 'Are you a YouTuber?',
    invite: 'Do you use sudokUI in your videos and want to be on the list? Write to {mail} with a link to your channel.',
    leave: 'On the list and want to come off? Write to the same address at any time.',
    subject: 'The sudokUI YouTubers list'
  },
  nb: {
    name: 'YouTubere',
    title: 'YouTubere som lager sudokuvideoer med sudokUI',
    description:
      'YouTuberne som lager sudokuvideoer med sudokUI. Den første var Sudoku_Dude_YT. Lager du også videoer med sudokUI? Be om å komme på listen.',
    heading: 'YouTubere som lager videoer med sudokUI',
    lead: 'Disse spillerne bruker sudokUI i videoene sine. Å se noen løse og forklare hvert steg er en av de beste måtene å lære på.',
    first: 'Den første YouTuberen som brukte sudokUI i en video',
    since: 'Første video med sudokUI: {month}',
    videos: 'Videoer på {language}',
    inviteHeading: 'Er du YouTuber?',
    invite: 'Bruker du sudokUI i videoene dine og vil stå på listen? Skriv til {mail} med en lenke til kanalen din.',
    leave: 'Står du på listen og vil bli fjernet? Skriv til samme adresse når som helst.',
    subject: 'YouTuber-listen på sudokUI'
  },
  es: {
    name: 'YouTubers',
    title: 'YouTubers que hacen vídeos de sudoku con sudokUI',
    description:
      'Los YouTubers que hacen vídeos de sudoku con sudokUI. El primer canal fue Sudoku_Dude_YT. ¿Haces vídeos con sudokUI? Pide estar en la lista.',
    heading: 'YouTubers que hacen vídeos con sudokUI',
    lead: 'Estos jugadores usan sudokUI en sus vídeos. Ver a alguien resolver y explicar cada paso en voz alta es una de las mejores formas de aprender.',
    first: 'El primer canal de YouTube que usó sudokUI en un vídeo',
    since: 'Primer vídeo con sudokUI: {month}',
    videos: 'Vídeos en {language}',
    inviteHeading: '¿Eres YouTuber?',
    invite: '¿Usas sudokUI en tus vídeos y quieres estar en la lista? Escribe a {mail} con un enlace a tu canal.',
    leave: '¿Estás en la lista y quieres salir? Escribe a la misma dirección cuando quieras.',
    subject: 'La lista de YouTubers de sudokUI'
  },
  de: {
    name: 'YouTuber',
    title: 'YouTuber, die Sudoku-Videos mit sudokUI machen',
    description:
      'YouTuber, die Sudoku-Videos mit sudokUI machen, der kostenlosen Sudoku-App. Der erste Kanal war Sudoku_Dude_YT. Du auch? Frag nach einem Platz auf der Liste.',
    heading: 'YouTuber, die Videos mit sudokUI machen',
    lead: 'Diese Spieler nutzen sudokUI in ihren Videos. Jemandem zuzusehen, der löst und jeden Schritt laut erklärt, ist eine der besten Arten zu lernen.',
    first: 'Der erste YouTube-Kanal, der sudokUI in einem Video genutzt hat',
    since: 'Erstes Video mit sudokUI: {month}',
    videos: 'Videos auf {language}',
    inviteHeading: 'Bist du YouTuber?',
    invite: 'Nutzt du sudokUI in deinen Videos und möchtest auf die Liste? Schreib an {mail} mit einem Link zu deinem Kanal.',
    leave: 'Du stehst auf der Liste und möchtest wieder runter? Schreib jederzeit an dieselbe Adresse.',
    subject: 'Die YouTuber-Liste von sudokUI'
  },
  fr: {
    name: 'YouTubeurs',
    title: 'Les YouTubeurs qui font des vidéos de sudoku avec sudokUI',
    description:
      'Les YouTubeurs qui font des vidéos de sudoku avec sudokUI, l’app de sudoku gratuite. La première chaîne : Sudoku_Dude_YT. Vous aussi ? Demandez à figurer sur la liste.',
    heading: 'YouTubeurs qui font des vidéos avec sudokUI',
    lead: 'Ces joueurs utilisent sudokUI dans leurs vidéos. Regarder quelqu’un résoudre une grille en expliquant chaque étape à voix haute est l’une des meilleures façons d’apprendre.',
    first: 'La première chaîne YouTube à utiliser sudokUI dans une vidéo',
    since: 'Première vidéo avec sudokUI : {month}',
    videos: 'Vidéos en {language}',
    inviteHeading: 'Vous faites des vidéos sur YouTube ?',
    invite: 'Vous utilisez sudokUI dans vos vidéos et souhaitez figurer sur la liste ? Écrivez à {mail} avec un lien vers votre chaîne.',
    leave: 'Vous figurez sur la liste et voulez la quitter ? Écrivez à la même adresse, à tout moment.',
    subject: 'La liste des YouTubeurs de sudokUI'
  }
};

/** the language's own way of writing a month */
const LOCALE: Record<Lang, string> = { en: 'en-GB', nb: 'nb-NO', es: 'es-ES', de: 'de-DE', fr: 'fr-FR' };

/** a month, YYYY-MM, as the language writes it: December 2026, desember 2026, diciembre de 2026 */
export function monthName(month: string, lang: Lang): string {
  const d = new Date(`${month}-01T00:00:00Z`);
  if (!/^\d{4}-\d{2}$/.test(month) || Number.isNaN(d.getTime())) return month;
  return new Intl.DateTimeFormat(LOCALE[lang], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
}

/** the line under a creator's words: since when, and in which language */
export function creatorLine(creator: Creator, lang: Lang): string {
  const c = YOUTUBERS[lang];
  return `${c.since.replace('{month}', monthName(creator.since, lang))} · ${c.videos.replace('{language}', creator.language[lang])}`;
}

/** the invitation's link: a mail to the site's address, its subject filled in */
export const mailto = (lang: Lang) => `mailto:${CONTACT}?subject=${encodeURIComponent(YOUTUBERS[lang].subject)}`;

/**
 * Where a channel's name may break on a narrow screen: after each of its
 * underscores (Sudoku_Dude_YT is wider than a 160 px column), as the
 * pieces to put a line-break opportunity between
 */
export const nameParts = (name: string): string[] =>
  name
    .split('_')
    .map((part, i, all) => (i < all.length - 1 ? `${part}_` : part))
    .filter(Boolean);
