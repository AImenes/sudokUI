/**
 * Keeps the top bar in view on an iPhone and an iPad (the owner, 28 December
 * 2026: the phone turned on its side and back, and the bar stands above the
 * screen). The page itself never scrolls, only .layout inside it, so:
 *
 * - An offset of the page is always the system's, left behind when the phone
 *   turned or the keyboard closed. It is put back to 0, except while a text
 *   field has the focus (iOS moves the page to show it) or while the page is
 *   zoomed in. (Only an offset downward: above 0 is the page's own bounce
 *   when it is pulled down, and that is left alone.)
 * - In an app on the Home Screen the page starts under the status bar. After
 *   a turn it may instead reach up behind it, all the way to the top of the
 *   screen, and env(safe-area-inset-top) then ought to say how far. Where it
 *   says 0, --status-cover does (styles.css, .topbar): the status bar's own
 *   height, measured while the page still stood under it.
 *
 * Neither is seen in other browsers, and nothing is done there:
 * navigator.standalone exists on iOS and iPadOS alone.
 */

/** the status bar's height, of what the page leaves free of an upright screen; null: that is not what is there */
export const statusBar = (screenLong: number, innerHeight: number): number | null => {
  const free = screenLong - innerHeight;
  return free >= 15 && free <= 80 ? free : null;
};

/** how much of the page's top lies behind the status bar, on an upright phone: nothing, unless the page is as tall as the screen */
export const statusCover = (screenLong: number, innerHeight: number, measured: number | null): number =>
  innerHeight < screenLong - 1 ? 0 : measured ?? (screenLong >= 780 ? 59 : 20);

/** the turn is drawn over about half a second, and the sizes may settle after it */
const SETTLES = [0, 100, 300, 600, 1000, 2000];

export function holdPageTop(): void {
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === undefined) return;
  let measured: number | null = null;

  const putBack = () => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && (active.matches('input, textarea, select') || active.isContentEditable)) return;
    if ((window.visualViewport?.scale ?? 1) > 1.01) return;
    if (window.scrollX > 0 || window.scrollY > 0) window.scrollTo(0, 0);
    for (const el of [document.scrollingElement, document.body, document.getElementById('root')]) if (el && el.scrollTop > 0) el.scrollTop = 0;
  };
  const cover = () => {
    // a phone held upright, in the app on the Home Screen
    const upright = innerHeight > innerWidth && innerWidth <= 560;
    const long = Math.max(screen.width, screen.height);
    if (nav.standalone && upright) measured ??= statusBar(long, innerHeight);
    const px = nav.standalone && upright ? statusCover(long, innerHeight, measured) : 0;
    const root = document.documentElement.style;
    if (px) root.setProperty('--status-cover', `${px}px`);
    else root.removeProperty('--status-cover');
  };

  let timers: number[] = [];
  const settle = () => {
    timers.forEach(clearTimeout);
    timers = SETTLES.map((ms) => window.setTimeout(() => (cover(), putBack()), ms));
  };
  cover();
  window.addEventListener('resize', settle);
  window.addEventListener('orientationchange', settle);
  window.addEventListener('scroll', putBack, { passive: true });
  // (the keyboard gone: the field has lost the focus, and the page may still stand where it moved it)
  document.addEventListener('focusout', settle);
}
