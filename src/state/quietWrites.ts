import type { StateStorage } from 'zustand/middleware';

/**
 * A storage whose refused writes stop nothing: for saves written in the
 * middle of something else (a move, a win, a drawing of the page). What a
 * browser has no room for, or keeps closed to the page, stands on this page
 * alone, and the next write that finds room has it all.
 */
export const quietWrites = (storage: StateStorage): StateStorage => ({
  getItem: (name) => storage.getItem(name),
  removeItem: (name) => storage.removeItem(name),
  setItem: (name, value) => {
    try {
      storage.setItem(name, value);
    } catch {
      /* (as above) */
    }
  }
});
