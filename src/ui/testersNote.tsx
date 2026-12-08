/**
 * A quiet line at the top of the footer asking for testers of sudokUI's
 * app on Google Play (docs/play-store-plan.md): Google lets a new personal
 * developer account publish only after a closed test with at least 12
 * testers opted in for 14 days, and the test's tester list is a Google
 * Group that anyone may join (promo/play/testers.md).
 *
 * REMOVE THIS FILE when the app is in production on Google Play, with the
 * line in src/ui/App.tsx that shows it, its strings in
 * src/content/locales/ui.nb.ts and ui.es.ts (tests/i18n.test.ts names
 * them once the source no longer asks for them), its rules in
 * src/ui/styles.css (.testers-note), the paragraph about it in
 * src/content/privacy.ts ("The app from Google Play", in each language)
 * and the one about that in promo/play/console-answers.md ("The call for
 * testers"), tests/testersNote.test.ts and tests/e2e/testersNote.spec.ts;
 * the privacy page's sentence on what the marker is for then names
 * installing from the browser alone. Until then it ends by itself: from
 * TESTERS_END on it never shows, and its tests hold their own date, so
 * nobody has to remember it.
 *
 * Who sees it: only someone who could be a tester, in a browser tab on an
 * Android phone or tablet whose browser says Android (not one that asks for
 * the desktop site, as Chrome does on large tablets: onAndroid). Not on an
 * iPhone or an iPad, which cannot install the app from Google Play, nor on
 * a computer. Not in the app from Google Play itself (its marker,
 * src/content/googlePlay.ts, kept in memory by src/state/dailyStats.ts,
 * playedFrom). Not in sudokUI installed from the browser either: after a
 * reload the browser makes itself (Chrome bringing the page back after
 * Android closed it in the background), the app from Google Play has lost
 * its marker and plays as the installed app does, so leaving the installed
 * app out is what keeps the line out of the app from Google Play every
 * time; the same people see it whenever they open sudokui.app in a browser
 * tab. The install tips follow the same rule (src/ui/tips.ts).
 *
 * What it reads, it reads on the device: the browser's user agent (and its
 * userAgentData platform, where the browser has one), where the page plays
 * (the marker in memory, and whether it runs as an installed app) and the
 * local date. None of it is sent or kept, and the line keeps nothing
 * either: it sits in the footer's small print, below the board and the
 * keys, never over them, so it has no button to put it away. The link
 * is a plain link to Google Groups in a new tab, with no referrer, so
 * Google is not told which page sent the visitor, and a tap on it sends
 * nothing to sudokui.app. The privacy page says so.
 */
import { useT } from '../content/i18n';
import { localDateKey } from '../content/dailies';
import { playedFrom, PlayedFrom } from '../state/dailyStats';
import { useToday } from './useToday';

/** the testers' group on Google Groups: public, anyone may join; Play Console's closed test lists its address, sudokui-testers@googlegroups.com */
export const TESTERS_GROUP = 'https://groups.google.com/g/sudokui-testers';

/** the first day the line is never shown, by the player's local date: 1 March 2027 */
export const TESTERS_END = '2027-03-01';

/** what the choice reads of the device, all of it on the device */
export interface TesterSigns {
  /** navigator.userAgent */
  userAgent: string;
  /** navigator.userAgentData.platform, where the browser has it (Chrome, Edge and Samsung Internet do; Firefox and Safari do not) */
  platform?: string;
  /** where the page plays (src/state/dailyStats.ts, playedFrom) */
  from: PlayedFrom;
  /** the local date, YYYY-MM-DD (src/content/dailies.ts, localDateKey) */
  today: string;
}

/**
 * An Android phone or tablet, as the browser says: Android's browsers name
 * Android in their user agent, and Chromium's userAgentData platform says it
 * too. Except when the browser asks for the desktop site: Chrome does so by
 * default on large tablets (about 10 inches and up), and any Android browser
 * does with "Desktop site" on. It then says "X11; Linux x86_64" and the
 * platform "Linux", exactly as a Linux computer does, so such a tablet is
 * left out. Accepted: guessing from a touch screen would take in touch
 * computers too, and the line is for people who could be testers only.
 */
export const onAndroid = (signs: Pick<TesterSigns, 'userAgent' | 'platform'>): boolean =>
  signs.platform === 'Android' || /\bAndroid\b/.test(signs.userAgent);

/** the line is shown: before TESTERS_END, in a browser tab (not the app from Google Play, not the app installed from the browser), on Android */
export const showTestersNote = (signs: TesterSigns): boolean =>
  signs.today < TESTERS_END && signs.from === 'tab' && onAndroid(signs);

/** the signs of this device, now */
export function testerSigns(today = localDateKey()): TesterSigns {
  const nav: (Navigator & { userAgentData?: { platform?: string } }) | undefined = typeof navigator === 'undefined' ? undefined : navigator;
  return { userAgent: nav?.userAgent ?? '', platform: nav?.userAgentData?.platform, from: playedFrom(), today };
}

/** the footer's line, or nothing where it is not for this device */
export function TestersNote() {
  const t = useT();
  // a page left open into TESTERS_END loses the line at that midnight
  const today = useToday();
  if (!showTestersNote(testerSigns(today))) return null;
  return (
    <p className="testers-note">
      {t('Have an Android phone? Help test sudokUI’s app on Google Play.')}{' '}
      <a href={TESTERS_GROUP} target="_blank" rel="noopener noreferrer">
        {t('Join the testers’ group')}
      </a>{' '}
      <span className="testers-where">{t('(on Google Groups, with a Google account)')}</span>
    </p>
  );
}
