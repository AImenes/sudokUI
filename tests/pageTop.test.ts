/** What the page works out on an iPhone that was turned on its side and back (src/ui/pageTop.ts). How it acts is in tests/e2e/installedLayout.spec.ts */
import { describe, expect, it } from 'vitest';
import { statusBar, statusCover } from '../src/ui/pageTop';

describe('the status bar of an app on the Home Screen', () => {
  it('is what the page leaves free of an upright screen, and nothing else is taken for it', () => {
    expect(statusBar(852, 793)).toBe(59); // iPhone 15 Pro
    expect(statusBar(667, 647)).toBe(20); // iPhone SE
    expect(statusBar(852, 852)).toBeNull(); // the page is behind it
    expect(statusBar(852, 500)).toBeNull(); // the keyboard is up
  });
  it('covers the page only where the page is as tall as the screen', () => {
    expect(statusCover(852, 793, 59)).toBe(0);
    expect(statusCover(852, 852, 59)).toBe(59);
    // opened on its side: nothing was measured
    expect(statusCover(852, 852, null)).toBe(59);
    expect(statusCover(667, 667, null)).toBe(20);
  });
});
