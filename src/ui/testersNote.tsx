/**
 * The invitation to test sudokUI's app from Google Play
 * (docs/play-store-plan.md). Google lets a new personal developer account
 * publish only after a closed test with at least 12 testers opted in for
 * 14 days without a break, and the test's tester list is a Google Group
 * that anyone may join (promo/play/testers.md).
 *
 * It stands in two places:
 * - Settings, right under "Install app" (SettingsFrame.tsx).
 * - Under the buttons of the win screen (Dialogs.tsx, VictoryDialog), after
 *   the player's fifth finished puzzle and then every 25th (asksAfter). It
 *   waits behind anything the win itself has to say: not after a practice
 *   puzzle, nor when a new title or the line about counting plays is there.
 *   The count is the one You shows, which the device keeps anyway, so
 *   nothing is stored for the invitation, not even that it was seen.
 *
 * REMOVE THIS FILE when the app is in production on Google Play, with the
 * two places above, its strings in src/content/locales/ (tests/i18n.test.ts
 * names them once the source no longer asks for them), its rules in
 * src/ui/appearance.css (.testers-note), the paragraphs about it in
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
 * app out is what keeps the invitation out of the app from Google Play
 * every time; the same people see it whenever they open sudokui.app in a
 * browser tab. The install tips follow the same rule (src/ui/tips.ts).
 *
 * What it reads, it reads on the device: the browser's user agent (and its
 * userAgentData platform, where the browser has one), where the page plays
 * (the marker in memory, and whether it runs as an installed app), the
 * local date and, on the win screen, how many puzzles are finished. None of
 * it is sent, and nothing is kept for it. The link is a plain link to
 * Google Groups in a new tab, with no referrer, so Google is not told which
 * page sent the visitor, and a tap on it sends nothing to sudokui.app. The
 * privacy page says so.
 *
 * The icon is a phone drawn like the other icons here, not Google's
 * Android robot, which may be used only with a credit beside it.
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

/**
 * Whether the win screen asks after this many finished puzzles: the fifth,
 * when somebody has begun to like it here, and every 25th, for the players
 * who had more than five when this came, and who know sudokUI best. The
 * number alone decides, so nothing has to be remembered.
 */
export const asksAfter = (solved: number): boolean => solved === 5 || (solved > 0 && solved % 25 === 0);

/** the invitation, or nothing where it is not for this device */
export function TestersNote({ win = false }: { /** on the win screen, not in Settings */ win?: boolean }) {
  const t = useT();
  // a page left open into TESTERS_END loses the invitation at that midnight
  const today = useToday();
  if (!showTestersNote(testerSigns(today))) return null;
  return (
    <aside className={win ? 'testers-note on-win' : 'testers-note'} aria-label={t('Help bring sudokUI to Google Play')}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2ZM9 12l2 2 4-4M11 19h2" />
      </svg>
      <div>
        <strong>{t('Help bring sudokUI to Google Play')}</strong>
        <p>{t('We’re looking for Android players to test the app for at least 14 days.')}</p>
        <a href={TESTERS_GROUP} target="_blank" rel="noopener noreferrer">
          {t('Join the testing group')}{'\u00a0'}<span aria-hidden="true">↗</span>
        </a>
        <small>{t('Use your Google Play account. A separate invitation to the test follows.')}</small>
      </div>
    </aside>
  );
}
