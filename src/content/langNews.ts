// The one-time note that sudokUI now speaks German and French (version
// 1.1.0, December 2026), for the players who already had it before: a
// player starts in the device's language when it is one the app has
// (settings.ts, deviceLang), so everyone whose device was set to German or
// French before 1.1.0 kept the English it then fell back to. Those players
// are told once, in their own language, with a button that switches to it
// (src/ui/LangNews.tsx). A new player on such a device starts in German or
// French and never sees it, and neither does anyone already playing in it.
//
// The words are the note's own, written in German and French whatever
// language the app is in, so they are not keys of the interface tables.
import { langOfTag, Lang } from '../state/settings';

export type NewsLang = 'de' | 'fr';

export interface LangNewsCopy {
  /** the dialog's title */
  title: string;
  /** what is new */
  text: string;
  /** where the choice is kept */
  later: string;
  /** the button that switches the app to the language */
  switchTo: string;
  /** the button that keeps the app as it is */
  keep: string;
}

export const LANG_NEWS: Record<NewsLang, LangNewsCopy> = {
  de: {
    title: 'sudokUI gibt es jetzt auf Deutsch',
    text: 'Das ganze Spiel, jeder Hinweis und die Erklärungen aller Techniken sind jetzt auf Deutsch zu haben, und auch auf Französisch.',
    later: 'Die Sprache kannst du jederzeit in den Einstellungen ändern.',
    switchTo: 'Auf Deutsch spielen',
    keep: 'Nein, danke'
  },
  fr: {
    title: 'sudokUI parle désormais français',
    text: 'Le jeu, chaque indice et l’explication de toutes les techniques existent maintenant en français, et aussi en allemand.',
    later: 'Vous pouvez changer de langue à tout moment dans les paramètres.',
    switchTo: 'Jouer en français',
    keep: 'Non merci'
  }
};

/**
 * The language to tell a player about, or null: the first of the device's
 * languages (navigator.languages, most preferred first) that the app has,
 * when that one is German or French and the app is in another language,
 * and only until the note has been answered once.
 */
export function newsLang(deviceTags: readonly string[], current: Lang, seen: boolean): NewsLang | null {
  if (seen) return null;
  for (const tag of deviceTags) {
    const lang = langOfTag(tag);
    if (!lang) continue;
    return (lang === 'de' || lang === 'fr') && lang !== current ? lang : null;
  }
  return null;
}

/** the device's languages, most preferred first */
export const deviceTags = (): readonly string[] =>
  typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : navigator.language ? [navigator.language] : [];
