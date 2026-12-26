import { langRoot } from '../content/i18n';
import { LEVELS } from '../engine/ratings';
import { DAILY_HELP_KEY, DAILY_KEY, putPlayMarkerBack, useDailyStats } from './dailyStats';
import { HISTORY_KEY } from './history';
import { logoDrawKey } from './logoPuzzles';
import { play, SAVES } from './play';
import { RATING_KEY } from './ratingHistory';
import { UNDO_KEY } from './savesTogether';
import { useSettings } from './settings';
import { STORAGE_KEY, useTelemetry } from './telemetry';

// Only the app's play records. Keep preferences, the lock, the offline app,
// and the generator's unplayed puzzles. Never clear the whole origin.
const keys = [...SAVES, DAILY_HELP_KEY, UNDO_KEY, ...LEVELS.map(logoDrawKey), STORAGE_KEY];
const signal = 'sudokui-erase-history';

function startFresh(anotherTab: boolean) {
  // Stop writes before pagehide or a late worker answer can save the old
  // board again. Queued messages are discarded, including the live batch.
  play.leave(true);
  useDailyStats.setState({ pending: {} });
  useTelemetry.setState({ pending: [], queue: [], firstSeen: null });
  // A reload at a shared puzzle or a dated URL would reopen the old board.
  // A second tab must not take the play away from the one that erased it.
  const state = anotherTab ? { sudokuiReload: { again: true } } : {};
  window.history.replaceState(state, '', langRoot(useSettings.getState().lang));
  putPlayMarkerBack();
  window.location.reload();
}

export function eraseHistory(): boolean {
  if (!play.mayWrite()) return false;
  try {
    // Probe access before removing anything. Removing the temporary signal
    // last tells the other windows to drop their in-memory copies as well.
    localStorage.setItem(signal, '1');
    for (const key of keys) localStorage.removeItem(key);
    localStorage.removeItem(signal);
  } catch {
    return false;
  }
  startFresh(false);
  return true;
}

export function historyErasedElsewhere(event: StorageEvent) {
  if (event.key !== signal || event.newValue !== null || event.storageArea !== localStorage) return;
  // a tab of an older build erased only the saves it knows
  if (!localStorage.getItem(DAILY_KEY)) for (const key of [DAILY_HELP_KEY, UNDO_KEY, RATING_KEY, HISTORY_KEY]) localStorage.removeItem(key);
  startFresh(true);
}
