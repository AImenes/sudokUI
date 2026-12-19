import { useLayoutEffect, type RefObject } from 'react';

/**
 * Side by side, the menu row and the controls reach down to the board's
 * foot (styles.css, .side-main), so the Assist box ends where the board
 * does. Where the controls are a little taller than the board (a laptop
 * 768 px tall, a 1080p screen at 125% (1536 x 730), an iPad on its side,
 * a longer language or a wider font), the number keys give some of their
 * height to end there all the same: from their own 1.3 times as wide as
 * tall down to 1.8 at most (.side-main[data-give]). Where that would not
 * be enough, they keep their own size, and the column runs on below the
 * board by 60 px or more: plainly the longer, rather than a near miss of
 * a few px. CSS alone cannot weigh the controls' own height against the
 * board's, so this does, before the first paint and again whenever either
 * changes.
 */
const OWN = 1.3;
const FLAT = 1.8;

/**
 * whether a scrollbar keeps its room whether the layout scrolls or not
 * (styles.css, scrollbar-gutter on .layout): only then is that room the
 * same each time it is measured. Where it comes and goes with the
 * scrolling (an older Safari), measured and left out of the reach it
 * could take the scrolling away and bring it back, frame after frame
 */
const stableGutter = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('scrollbar-gutter', 'stable');

export function useKeysGive(main: RefObject<HTMLElement>) {
  useLayoutEffect(() => {
    const el = main.current;
    if (!el) return;
    const layout = el.closest<HTMLElement>('.layout');
    const decide = () => {
      // Below the side-by-side breakpoint there is no column to measure.
      // Avoid forcing a style recalculation at startup on phones.
      if (typeof matchMedia === 'function' && !matchMedia('(min-width: 861px)').matches) {
        el.removeAttribute('data-give');
        return;
      }
      const key = el.querySelector('.num-btn');
      // in one column the block is no box (display: contents), and a
      // puzzle being typed in has no Assist box to line up
      if (getComputedStyle(el).display !== 'flex' || !key || !el.querySelector('.assist-zone')) {
        el.removeAttribute('data-give');
        return;
      }
      // a scrollbar's room beside the column (none where scrollbars lie
      // over the page, as on phones and by default on a Mac), which the
      // board does not have and the column's reach leaves out (--gutter)
      if (layout && stableGutter) {
        const gutter = `${layout.offsetWidth - layout.clientWidth}px`;
        if (layout.style.getPropertyValue('--gutter') !== gutter) layout.style.setProperty('--gutter', gutter);
      }
      // the controls' own height: without the reach to the board's foot
      // and with keys of their own size, for as long as it takes to read it
      el.removeAttribute('data-give');
      const reach = el.style.minHeight;
      el.style.minHeight = '0px';
      const own = el.getBoundingClientRect().height;
      el.style.minHeight = reach;
      const board = parseFloat(getComputedStyle(el).minHeight) || 0;
      const most = 3 * key.getBoundingClientRect().width * (1 / OWN - 1 / FLAT);
      el.toggleAttribute('data-give', own > board + 0.5 && own <= board + most + 0.5);
    };
    decide();
    if (typeof ResizeObserver !== 'function') return;
    // a window resized, a language or a font that sets the controls
    // anew, the Assist box folded: decided again in the next frame, so the
    // change it makes is not one the observer is still reporting
    let frame = 0;
    const seen = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(decide);
    });
    seen.observe(el);
    const pad = el.querySelector('.numpad');
    if (pad) seen.observe(pad);
    if (layout) seen.observe(layout);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
  }, [main]);
}
