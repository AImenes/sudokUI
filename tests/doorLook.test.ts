/**
 * A theme that cannot show says why (src/ui/theme.ts, tellDoorLook). A
 * door of the advent calendar is played in the Christmas look while
 * Settings' "Doors wear the Christmas look" is on, so the top bar's theme
 * button and a theme picked in Settings change nothing on screen there.
 * Here: the toast then says that doors are played in the Christmas look,
 * that the theme is kept for after the door, and which setting shows it
 * now, by that setting's own name in each language; the choice is kept;
 * and nothing is said where the choice shows: with the setting off, in a
 * game that is no door, and when the look chosen is the Christmas one.
 */
import { describe, it, expect, beforeEach } from 'vitest';

const storage = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};
const { useGame } = await import('../src/state/gameStore');
const { useSettings, nextPreset, PRESETS } = await import('../src/state/settings');
const { loadLocale } = await import('../src/content/i18n');
const { tellDoorLook } = await import('../src/ui/theme');
/** the settings a new player starts with, before any test changes them */
const DEFAULTS = { ...useSettings.getState() };

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** a day in the season, when the Christmas look can be chosen */
const DAY = '2026-12-10';
const WHY =
  'Advent doors are played in the Christmas look. Your theme is kept for after the door: turn off “Doors wear the Christmas look” in Settings to see it now';

/** a game on the board: door 5 of the calendar, or a game that is no door */
function play(door: boolean) {
  useGame.getState().startGame(EASY, 196, 'Easy');
  if (door) useGame.setState((s) => ({ info: { ...s.info!, adventYear: 2026, adventDoor: 5 } }));
  useGame.setState({ notice: null });
}
const notice = () => useGame.getState().notice;

beforeEach(() => {
  useSettings.setState({ ...DEFAULTS, lang: 'en', ...PRESETS.Original, themePicked: true });
});

describe('a theme chosen on a door in the Christmas look', () => {
  it('says why it does not show, with the top bar’s button and in Settings, and is kept', () => {
    play(true);
    // the top bar's button: Dark goes on to Daylight
    useSettings.getState().choosePreset(nextPreset(useSettings.getState(), true), DAY);
    tellDoorLook();
    expect(notice()).toBe(WHY);
    expect(useSettings.getState()).toMatchObject({ theme: 'light', themePicked: true, doorChristmas: true });
    // Settings: Rosé, then Match device, which is never the Christmas look
    for (const theme of ['rose', 'device'] as const) {
      useGame.setState({ notice: null });
      useSettings.getState().set({ theme });
      tellDoorLook();
      expect(notice(), theme).toBe(WHY);
      expect(useSettings.getState().theme).toBe(theme);
    }
  });

  it('is said anew each time, so the toast is heard and timed again', () => {
    play(true);
    tellDoorLook();
    const first = useGame.getState().noticeId;
    tellDoorLook();
    expect(notice()).toBe(WHY);
    expect(useGame.getState().noticeId).toBe(first + 1);
  });

  it('says nothing with "Doors wear the Christmas look" off: the theme shows', () => {
    play(true);
    useSettings.getState().set({ doorChristmas: false });
    useSettings.getState().choosePreset(nextPreset(useSettings.getState(), true), DAY);
    tellDoorLook();
    expect(notice()).toBeNull();
    expect(useSettings.getState().theme).toBe('light');
  });

  it('says nothing in a game that is no door', () => {
    play(false);
    useSettings.getState().choosePreset(nextPreset(useSettings.getState(), true), DAY);
    tellDoorLook();
    expect(notice()).toBeNull();
  });

  it('says nothing when the look chosen is the Christmas one, which is what the door shows', () => {
    play(true);
    useSettings.getState().set({ theme: 'christmas' });
    tellDoorLook();
    expect(notice()).toBeNull();
  });

  it('names the setting as Settings does, in Norwegian and Spanish', async () => {
    await loadLocale('nb');
    await loadLocale('es');
    const ui = { nb: (await import('../src/content/locales/ui.nb')).default, es: (await import('../src/content/locales/ui.es')).default } as Record<string, Record<string, string>>;
    play(true);
    for (const [lang, said] of [
      ['nb', 'Lukene i julekalenderen spilles i juleutseendet. Temaet ditt er tatt vare på til etter luken: slå av «Lukene får juleutseendet» i Innstillinger for å se det nå'],
      ['es', 'Las casillas del calendario de adviento se juegan con el aspecto de Navidad. Tu tema se guarda para después de la casilla: desactiva «Las casillas llevan el aspecto de Navidad» en Ajustes para verlo ahora']
    ] as const) {
      useSettings.getState().set({ lang });
      useGame.setState({ notice: null });
      tellDoorLook();
      expect(notice(), lang).toBe(said);
      // the switch's own label, word for word
      expect(said, lang).toContain(`«${ui[lang]['Doors wear the Christmas look']}»`);
    }
  });
});
