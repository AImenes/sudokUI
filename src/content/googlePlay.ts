// sudokUI's app on Google Play (docs/play-store-plan.md): a Trusted Web
// Activity, the phone's browser opening https://sudokui.app in a window of
// its own, with no code of its own beyond the Android shell. Every address
// it opens carries one fixed marker, the same for every phone, so that the
// app can say "the app from Google Play" on its lines (src/state/
// dailyStats.ts, playedFrom) and the Worker can leave the app's own
// openings out of the landings (worker/telemetry.ts, isLanding). What both
// read of it is here, once. The Android shell is PLAY_PACKAGE and opens
// PLAY_START (android/twa-manifest.json, its packageId and startUrl), and
// a sudokui.app link tapped in another app, which Android hands to it,
// with the marker added (LauncherActivity.java, a hand edit:
// android/README.md); tests/android.test.ts holds all three to what is
// here. The privacy page (src/content/privacy.ts) names the marker and
// what each side reads it for.

/** the app's package name on Google Play, which never changes; Chrome names the app that opened a page as android-app://<package> in its referrer */
export const PLAY_PACKAGE = 'app.sudokui';

/** the start address's one parameter, written exactly so */
export const PLAY_MARKER = 'from=play';

/** the address the app from Google Play opens: the English home page, which follows the phone's language on a first open (src/state/settings.ts) */
export const PLAY_START = `/?${PLAY_MARKER}`;

/** a query's parameters as written: location.search or URL.search, without its ? */
const paramsOf = (search: string) => search.replace(/^\?/, '').split('&');

/** true when a query (location.search, URL.search) carries the marker, exactly as written */
export const hasPlayMarker = (search: string): boolean => paramsOf(search).includes(PLAY_MARKER);

/**
 * The query without the marker, every other parameter exactly as written
 * and in its order: '' when none is left, else with its ?. Null when the
 * query carries no marker, so the address need not change.
 */
export function withoutPlayMarker(search: string): string | null {
  if (!hasPlayMarker(search)) return null;
  const rest = paramsOf(search).filter((p) => p !== '' && p !== PLAY_MARKER);
  return rest.length ? `?${rest.join('&')}` : '';
}

/**
 * The query with the marker at its end, every other parameter exactly as
 * written and in its order, with its ?: for a page the app from Google
 * Play opened that reloads itself, so the page that comes up reads it
 * again (src/state/dailyStats.ts, putPlayMarkerBack). A query that carries
 * it already is given back as it is.
 */
export function withPlayMarker(search: string): string {
  if (hasPlayMarker(search)) return search.startsWith('?') ? search : `?${search}`;
  const rest = paramsOf(search).filter((p) => p !== '');
  return `?${[...rest, PLAY_MARKER].join('&')}`;
}
