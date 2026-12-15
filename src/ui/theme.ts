/**
 * The look on screen. The player chooses a theme or Match device
 * (src/state/settings.ts, ThemeChoice); under Match device the look is the
 * app's Daylight while the device is set to light and its Dark while it is
 * set to dark, and it follows the device the moment the device changes,
 * with the app open. Whatever is shown, the browser's bar and an installed
 * app's status bar wear the top bar's own colour (theme-color), so the two
 * never disagree. The shared picture is not a view of the page: it stays
 * light whatever is shown (src/content/boardImage.ts).
 */
import { useSyncExternalStore } from 'react';
import { useSettings, deviceIsLight, onDeviceScheme, shownTheme, type Theme } from '../state/settings';
import { useGame } from '../state/gameStore';
import { translator } from '../content/i18n';

/**
 * The look shown now: the chosen theme, or the device's light or dark.
 * A door of the advent calendar is played in the Christmas look, whatever
 * is chosen and whatever the day (the owner's asking of 23 November 2026),
 * while Settings' "Doors wear the Christmas look" is on, as it is by
 * default; off, a door shows the chosen look, for a player who needs a
 * light one. The choice itself is left as it is either way, and comes
 * back with the next game that is no door.
 */
export function useShownTheme(): Theme {
  const choice = useSettings((s) => s.theme);
  const doorLook = useSettings((s) => s.doorChristmas);
  const light = useSyncExternalStore(onDeviceScheme, deviceIsLight, () => false);
  const door = useGame((s) => !!s.info?.adventDoor);
  return door && doorLook ? 'christmas' : shownTheme(choice, light);
}

/**
 * A theme chosen while a door wears the Christmas look changes nothing on
 * screen, and a button that does nothing looks broken: the toast says why,
 * and where the door's look is switched off. Called once the choice is
 * made (the top bar's button, Settings), which is kept all the same, for
 * after the door. Nothing is said where the choice shows: with "Doors
 * wear the Christmas look" off, in a game that is no door, or when the
 * look chosen is the Christmas one itself.
 */
export function tellDoorLook(): void {
  const { theme, doorChristmas } = useSettings.getState();
  if (!useGame.getState().info?.adventDoor || !doorChristmas) return;
  if (shownTheme(theme, deviceIsLight()) === 'christmas') return;
  const t = translator();
  useGame.setState({
    notice: t('Advent doors are played in the Christmas look. Your theme is kept for after the door: turn off “{setting}” in Settings to see it now', {
      setting: t('Doors wear the Christmas look')
    })
  });
}

/** put a look on the page: its colours (src/ui/styles.css, keyed by
 *  data-theme), and the bar colour that goes with them */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  // the top bar's background, read from the stylesheet so the two cannot drift
  const bar = getComputedStyle(root).getPropertyValue('--bar-bg').trim();
  if (!bar) return;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = bar;
}
