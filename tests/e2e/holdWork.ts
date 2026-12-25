import type { Page } from '@playwright/test';

/** holds back what the page asks its workers for, where the asking has `what` in it (a puzzle to be rated, a level to be made), until `go` is called */
export async function holdWork(page: Page, what: string) {
  await page.addInitScript((what) => {
    const w = window as unknown as { held?: Record<string, (() => void)[] | null> };
    (w.held ??= {})[what] = [];
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, ...args: unknown[]) {
      const go = () => Reflect.apply(send, this, args);
      const waiting = w.held![what];
      if (waiting && JSON.stringify(args[0]).includes(what)) waiting.push(go);
      else go();
    } as typeof send;
  }, what);
  type Held = { held: Record<string, (() => void)[] | null> };
  return {
    asked: () => page.waitForFunction((what) => !!(window as unknown as Held).held[what]?.length, what),
    go: () =>
      page.evaluate((what) => {
        const { held } = window as unknown as Held;
        const waiting = held[what] ?? [];
        held[what] = null;
        for (const go of waiting) go();
      }, what)
  };
}
