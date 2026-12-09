// How a counted line reaches the Worker (worker/telemetry.ts, POST /api/t):
// the app's lines (src/state/telemetry.ts) and the rating page's
// (src/ratePage/ratePage.ts) go the same way. Kept apart from the app's
// stores, so the rating page sends its line without them.
import type { PlayEvent } from './telemetry';

export const TELEMETRY_API = '/api/t';

/**
 * Sends a batch: sendBeacon, which the browser delivers even as the tab
 * closes, else fetch with keepalive. True when the browser took the
 * beacon or the server answered 2xx; a beacon's fate past that is not
 * known, which an estimate can bear.
 */
export async function deliver(events: PlayEvent[]): Promise<boolean> {
  const body = JSON.stringify(events);
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (typeof nav?.sendBeacon === 'function') {
    try {
      if (nav.sendBeacon(TELEMETRY_API, new Blob([body], { type: 'application/json' }))) return true;
    } catch {
      // a browser that refuses the beacon still has fetch
    }
  }
  try {
    const res = await fetch(TELEMETRY_API, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body });
    return res.ok;
  } catch {
    return false;
  }
}
