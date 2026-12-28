/**
 * Settings follow each other across open windows (src/state/settings.ts):
 * a switch turned on in one tab, or in the installed app's window, holds
 * in the others at once, and their next write does not put the old value
 * back. "Leave this device out of the counts" is the one that must.
 */
import { describe, it, expect } from 'vitest';

const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};
/** the page's storage listeners: what another tab's write fires here */
const listeners: ((e: { key: string | null }) => void)[] = [];
(globalThis as any).window = {
  addEventListener: (type: string, fn: (e: { key: string | null }) => void) => {
    if (type === 'storage') listeners.push(fn);
  }
};

const { useSettings } = await import('../src/state/settings');
const KEY = 'sudokui-settings-v1';

/** another tab writes its settings, and the browser tells this one */
const otherTabWrites = (change: Record<string, unknown>) => {
  const saved = JSON.parse(storage.get(KEY)!);
  storage.set(KEY, JSON.stringify({ ...saved, state: { ...saved.state, ...change } }));
  for (const fn of listeners) fn({ key: KEY });
};

describe('settings across open windows', () => {
  it('takes a switch turned on in another tab, and keeps it through this tab’s next write', async () => {
    useSettings.getState().set({ countPlaysAsked: false });
    expect(useSettings.getState().dontCount).toBe(false);
    otherTabWrites({ dontCount: true, countPlays: false });
    await Promise.resolve();
    expect(useSettings.getState().dontCount).toBe(true);
    // this tab writes an unrelated setting, as the win screen does
    useSettings.getState().set({ countPlaysAsked: true });
    expect(JSON.parse(storage.get(KEY)!).state.dontCount).toBe(true);
  });

  // While an update comes out, a tab may still be open on the version before. Both take the other's writes, and each
  // writes back what it has to migrate, so a version of the save that only one of them knows would have the two write
  // to each other without end (found before 2.2.3 went out, which had raised it to 4)
  it('a save by 2.2.2 in another tab is taken without a write back, so the two never answer each other', async () => {
    expect(useSettings.persist.getOptions().version).toBe(3);
    let writes = 0;
    const write = localStorage.setItem;
    localStorage.setItem = (k: string, v: string) => (writes++, write(k, v));
    const { personalOffered: _, ...old } = JSON.parse(storage.get(KEY)!).state;
    for (const theme of ['light', 'dark']) {
      storage.set(KEY, JSON.stringify({ state: { ...old, ratingShown: 'sudokui', theme }, version: 3 }));
      for (const fn of listeners) fn({ key: KEY });
      await Promise.resolve();
      expect(useSettings.getState().theme).toBe(theme);
    }
    localStorage.setItem = write;
    expect(writes).toBe(0);
  });

  it('ignores storage events for other keys', () => {
    useSettings.getState().set({ showTimer: true });
    storage.set(KEY, JSON.stringify({ state: { showTimer: false }, version: 0 }));
    for (const fn of listeners) fn({ key: 'sudokui-game-v1' });
    expect(useSettings.getState().showTimer).toBe(true);
  });
});
