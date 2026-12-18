/**
 * What the browser tests of New game's "Aim for a rating" share
 * (tests/e2e/aim.spec.ts, aimChart.spec.ts, aimSearch.spec.ts): the app
 * opened with pools of ready puzzles of the test's own, the menu's part,
 * the dial's scale worked out apart from the app, and what of the part
 * reaches past the dialog.
 */
import { expect, Page, Locator } from '@playwright/test';
import { gameOnBoard } from './ready';
import type { PoolEntry } from '../../src/engine/worker';

export const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
export const NEW = { en: 'New game', nb: 'Nytt spill', es: 'Nueva partida' };
export const AIM = { en: 'Aim for a rating', nb: 'Sikt mot en vanskelighetsgrad', es: 'Apunta a una dificultad' };
export type Lang = keyof typeof NEW;

/** the app, an Easy game on the board, with these settings and these pools of ready puzzles stored */
export async function openApp(page: Page, { lang = 'en' as Lang, settings = {} as Record<string, unknown>, pools = {} as Record<string, PoolEntry[]> } = {}) {
  await page.addInitScript(
    ({ state, pools }) => {
      localStorage.setItem('sudokui-welcomed', '1');
      // once: a reload keeps what the test changed since
      if (localStorage.getItem('sudokui-settings-v1')) return;
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state, version: 2 }));
      localStorage.setItem('sudokui-pools-v14', JSON.stringify(pools));
    },
    { state: { lang, theme: 'dark', themePicked: true, ...settings }, pools }
  );
  await page.clock.install({ time: new Date(2026, 11, 15, 12) });
  await page.goto(`${lang === 'en' ? '/' : `/${lang}/`}#p=${EASY}`);
  await gameOnBoard(page);
}

/** the menu opened, and its part in view */
export async function openAim(page: Page, lang: Lang = 'en') {
  await page.locator('.menu-row button').first().click();
  const dialog = page.getByRole('dialog', { name: NEW[lang] });
  await expect(dialog).toBeVisible();
  const aim = dialog.getByRole('region', { name: AIM[lang], exact: true });
  await aim.locator('.aim-dial').scrollIntoViewIfNeeded();
  return { dialog, aim };
}

// the scale, worked out here on its own: logarithmic from 200 to 4000
export const LOW = 200;
export const TOP = 4000;
export const placeOf = (rating: number) => Math.log(rating / LOW) / Math.log(TOP / LOW);

/**
 * Where a rating stands on the dial as it is drawn: the drawing is 300
 * units wide, its hub at 150, 146, the track's radius 106.
 */
export async function onDial(aim: Locator, rating: number, radius = 106) {
  const b = (await aim.locator('.aim-svg').boundingBox())!;
  const k = b.width / 300;
  const t = Math.PI * (1 - placeOf(rating));
  return { x: b.x + (150 + radius * Math.cos(t)) * k, y: b.y + (146 - radius * Math.sin(t)) * k };
}

/** a pixel of the dial is about a hundredth of the rating under it: what a pointer can be held to */
export const near = (rating: number) => Math.max(10, Math.ceil((rating * 0.02) / 10) * 10);

export const slider = (aim: Locator) => aim.getByRole('slider', { name: 'Rating to aim for' });
export const field = (aim: Locator) => aim.getByRole('textbox', { name: 'Rating', exact: true });
export const rating = async (aim: Locator) => Number(await slider(aim).inputValue());
export const level = (aim: Locator, name: string) => aim.getByRole('radio', { name, exact: true });

/** what of the part reaches past the dialog's edge or scrolls it sideways: nothing, where it fits */
export const overflow = (dialog: Locator) =>
  dialog.evaluate((d) => {
    const out: string[] = [];
    const style = getComputedStyle(d);
    const box = d.getBoundingClientRect();
    const left = box.left + parseFloat(style.borderLeftWidth);
    const right = box.right - parseFloat(style.borderRightWidth);
    if (d.scrollWidth > d.clientWidth) out.push(`the dialog scrolls sideways: ${d.scrollWidth} > ${d.clientWidth}`);
    if (document.documentElement.scrollWidth > innerWidth) out.push(`the page scrolls sideways: ${document.documentElement.scrollWidth} > ${innerWidth}`);
    const part = d.querySelector('.aim-dial')!.closest('section')!;
    for (const el of part.querySelectorAll<HTMLElement | SVGElement>('button, h4, p, span, b, label, input, figure, figcaption, svg, text, .aim-dial, .spread-plot, .spread-stretch')) {
      if (el.closest('.sr-only')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.left < left - 0.5 || r.right > right + 0.5) out.push(`${el.getAttribute('class') || el.tagName} "${(el.textContent ?? '').trim().slice(0, 24)}": ${r.left.toFixed(1)} to ${r.right.toFixed(1)} of ${left} to ${right}`);
    }
    // and no word runs out of its own button or chip
    for (const btn of part.querySelectorAll<HTMLElement>('button, .aim-chip-face')) {
      const b = btn.getBoundingClientRect();
      const walk = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) out.push(`"${n.textContent.trim().slice(0, 24)}" out of its button`);
        }
      }
    }
    return out;
  });

/**
 * The level's chips as they stand: the columns the part chose, the columns
 * its rule asks for by the chips' own widths (one row where the six fit
 * side by side, else three equal columns where the widest fits one, else
 * two, else one), and each chip's box with where its dot and its name
 * stand in it.
 */
export const chipGrid = (aim: Locator) =>
  aim.locator('.aim-levels').evaluate((group) => {
    const px = (v: string) => parseFloat(v) || 0;
    const chips = [...group.querySelectorAll<HTMLElement>('.aim-chip-face')].map((face) => {
      const css = getComputedStyle(face);
      const box = face.getBoundingClientRect();
      const dot = face.querySelector<HTMLElement>('.level-dot')!.getBoundingClientRect();
      const word = face.querySelector<HTMLElement>('.aim-chip-name')!;
      const name = word.getBoundingClientRect();
      return {
        name: word.textContent ?? '',
        left: box.left,
        right: box.right,
        top: box.top,
        width: box.width,
        height: box.height,
        dotAt: dot.left - box.left,
        dotWidth: dot.width,
        nameAt: name.left - dot.right,
        dotMid: dot.top + dot.height / 2 - (box.top + box.height / 2),
        nameMid: name.top + name.height / 2 - (box.top + box.height / 2),
        cut: word.scrollWidth > word.clientWidth,
        natural: px(css.paddingLeft) + px(css.paddingRight) + px(css.borderLeftWidth) + px(css.borderRightWidth) + px(css.columnGap) + dot.width + Math.max(name.width, word.scrollWidth)
      };
    });
    const gap = px(getComputedStyle(group).columnGap);
    const room = group.clientWidth;
    const widest = Math.max(...chips.map((c) => c.natural));
    const fits = (n: number) => n * widest + (n - 1) * gap <= room;
    const sideBySide = chips.reduce((a, c) => a + c.natural, 0) + (chips.length - 1) * gap <= room;
    const box = group.getBoundingClientRect();
    return { columns: Number((group as HTMLElement).dataset.columns), rule: sideBySide ? 6 : fits(3) ? 3 : fits(2) ? 2 : 1, gap, left: box.left, right: box.right, chips };
  });

/**
 * The chips hold to their grid: the columns the rule asks for; every row
 * from the part's left edge to its right; equal columns (in the one row
 * of a desk, each chip its name's width and an equal share of what is
 * left over); the dot and the name at one place in every chip; no name
 * cut short.
 */
export async function expectChipGrid(aim: Locator) {
  const grid = await chipGrid(aim);
  expect(grid.chips).toHaveLength(6);
  expect(grid.columns, `columns for chips of ${grid.chips.map((c) => Math.round(c.natural))} in ${Math.round(grid.right - grid.left)}`).toBe(grid.rule);
  const tops = [...new Set(grid.chips.map((c) => Math.round(c.top)))];
  expect(tops).toHaveLength(6 / grid.columns);
  for (const top of tops) {
    const row = grid.chips.filter((c) => Math.round(c.top) === top);
    expect(row).toHaveLength(grid.columns);
    expect(Math.abs(row[0].left - grid.left), 'a row starts at the part’s left edge').toBeLessThanOrEqual(0.5);
    expect(Math.abs(row[row.length - 1].right - grid.right), 'a row ends at the part’s right edge').toBeLessThanOrEqual(0.5);
    for (let i = 1; i < row.length; i++) expect(Math.abs(row[i].left - row[i - 1].right - grid.gap), 'one gap between chips').toBeLessThanOrEqual(0.5);
  }
  if (grid.columns === 6) {
    // what is left over is shared evenly: every chip as much wider than its words
    const spare = grid.chips.map((c) => c.width - c.natural);
    for (const s of spare) expect(Math.abs(s - spare[0])).toBeLessThanOrEqual(1.5);
    expect(spare[0]).toBeGreaterThanOrEqual(-0.5);
  } else {
    for (const c of grid.chips) expect(Math.abs(c.width - grid.chips[0].width), `${c.name}: one width`).toBeLessThanOrEqual(0.5);
  }
  for (const c of grid.chips) {
    expect(Math.abs(c.height - grid.chips[0].height), `${c.name}: one height`).toBeLessThanOrEqual(0.5);
    // the dot and the name stand alike in every chip: at its left, in the middle of its height
    expect(Math.abs(c.dotAt - grid.chips[0].dotAt), `${c.name}: its dot`).toBeLessThanOrEqual(0.5);
    expect(Math.abs(c.nameAt - grid.chips[0].nameAt), `${c.name}: its name`).toBeLessThanOrEqual(0.5);
    expect(c.dotWidth).toBe(grid.chips[0].dotWidth);
    expect(Math.abs(c.dotMid)).toBeLessThanOrEqual(0.75);
    expect(Math.abs(c.nameMid)).toBeLessThanOrEqual(0.75);
    expect(c.cut, `${c.name}: whole`).toBe(false);
  }
  expect(grid.chips[0].dotAt).toBeGreaterThanOrEqual(8);
  expect(grid.chips[0].dotAt).toBeLessThanOrEqual(13);
  return grid;
}

/**
 * The dial's figures and ticks as they are drawn, in the drawing's own
 * units (300 wide, the hub at 150, 146): each figure's box, how near the
 * hub its nearest point comes, and the ticks' ends.
 */
export const dialMarks = (aim: Locator) =>
  aim.locator('.aim-svg').evaluate((svg) => {
    const s = svg.getBoundingClientRect();
    const k = 300 / s.width;
    const unit = (r: DOMRect) => ({ left: (r.left - s.left) * k, top: (r.top - s.top) * k, right: (r.right - s.left) * k, bottom: (r.bottom - s.top) * k });
    const figures = [...svg.querySelectorAll<SVGTextElement>('.aim-figure')]
      .filter((f) => f.getBoundingClientRect().width > 0)
      .map((f) => {
        const b = unit(f.getBoundingClientRect());
        // the point of the box nearest the hub
        const nx = Math.min(Math.max(150, b.left), b.right);
        const ny = Math.min(Math.max(146, b.top), b.bottom);
        return { text: f.textContent ?? '', end: f.classList.contains('end'), ...b, hub: Math.hypot(nx - 150, ny - 146), x: Number(f.getAttribute('x')), y: Number(f.getAttribute('y')), anchor: f.getAttribute('text-anchor') };
      });
    const ticks = [...svg.querySelectorAll<SVGLineElement>('.aim-tick')].map((t) => ({ x1: Number(t.getAttribute('x1')), y1: Number(t.getAttribute('y1')), x2: Number(t.getAttribute('x2')), y2: Number(t.getAttribute('y2')) }));
    const outline = getComputedStyle(svg);
    return { figures, ticks, height: s.height * k, box: { left: s.left, top: s.top, right: s.right, bottom: s.bottom }, ring: { style: outline.outlineStyle, offset: parseFloat(outline.outlineOffset) || 0 } };
  });

/** no tick strikes through a figure, every figure stands one distance from the track and inside the drawing the keyboard's ring is drawn around, and the two ends' figures are mirror images */
export async function expectDialMarks(aim: Locator) {
  const { figures, ticks, height } = await dialMarks(aim);
  expect(figures.length).toBeGreaterThanOrEqual(3);
  for (const f of figures) {
    // inside the drawing: the ring is drawn around it
    expect(f.left, `${f.text}: left`).toBeGreaterThanOrEqual(0);
    expect(f.right, `${f.text}: right`).toBeLessThanOrEqual(300);
    expect(f.top, `${f.text}: top`).toBeGreaterThanOrEqual(0);
    expect(f.bottom, `${f.text}: bottom`).toBeLessThanOrEqual(height + 0.5);
    // no tick inside its box, nor within a unit of it
    for (const t of ticks) {
      for (const [x, y] of [[t.x1, t.y1], [t.x2, t.y2], [(t.x1 + t.x2) / 2, (t.y1 + t.y2) / 2]]) {
        expect(x > f.left - 1 && x < f.right + 1 && y > f.top - 1 && y < f.bottom + 1, `a tick at ${Math.round(x)}, ${Math.round(y)} in the box of ${f.text}`).toBe(false);
      }
    }
  }
  // beside the track: held where the track's edge and 14 units put it, the box's nearest point never nearer the hub than the ticks' ends
  const beside = figures.filter((f) => !f.end);
  for (const f of beside) {
    expect(Math.abs(Math.hypot(f.x - 150, f.y - 146) - 127), `${f.text}: on the figures' circle`).toBeLessThanOrEqual(0.05);
    expect(f.hub, `${f.text}: clear of the ticks`).toBeGreaterThan(122);
    expect(f.hub, `${f.text}: no farther than the others`).toBeLessThan(128.5);
  }
  // the two ends: under the ends of the track, as far under each, as far from the middle each
  const ends = figures.filter((f) => f.end);
  expect(ends.map((f) => f.text)).toEqual(['200', '4000+']);
  const [low, top] = ends;
  expect(low.y).toBe(top.y);
  expect(low.y).toBe(160);
  expect(150 - low.x).toBe(top.x - 150);
  expect(low.x).toBe(44);
  expect(Math.abs(low.top - top.top)).toBeLessThanOrEqual(0.5);
  expect(Math.abs((low.left + low.right) / 2 - 44)).toBeLessThanOrEqual(0.75);
  expect(Math.abs((top.left + top.right) / 2 - 256)).toBeLessThanOrEqual(0.75);
  // under the knob standing at an end, which reaches 12 units under the hub's line (a figure's box begins a little over its ink, which hangs from 160)
  expect(low.top).toBeGreaterThanOrEqual(156);
  return { figures, ticks };
}

/**
 * A search of the test's own in place of the generator's, for the tests
 * that need one that goes on: every aim the menu allows is one a real
 * search finds within its minute, often within seconds, so a search that
 * has not hit yet cannot be had from the worker by asking for a rare
 * rating. The page's side of the worker's line is stood in for: a request
 * of the kind `aim` is not handed to the worker; in its place this answers
 * as the worker's search does (src/engine/worker.ts, serveAim), four
 * times a second on the page's clock: the puzzles of `nearer` one after
 * another, each filed as a candidate and told as the closest so far, and
 * how many it has tried, without ever hitting. A cancel ends it. Every
 * other request goes to the worker as it is. What was asked and what was
 * cancelled is kept for the test (aimsAsked).
 */
export async function standInSearch(page: Page, { nearer = [] as PoolEntry[], wait = 0 } = {}) {
  await page.addInitScript(
    ({ nearer, wait }) => {
      const kept = { asked: [] as { level: string | null; rating: number; noUniqueness: boolean }[], cancelled: 0, running: 0 };
      (window as unknown as { __aims: typeof kept }).__aims = kept;
      const timers = new Map<number, ReturnType<typeof setInterval>>();
      const real = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (this: Worker, msg: { id: number; kind?: string; level?: string | null; rating?: number; noUniqueness?: boolean }, ...rest: unknown[]) {
        if (msg?.kind === 'aim') {
          kept.asked.push({ level: msg.level ?? null, rating: msg.rating!, noUniqueness: !!msg.noUniqueness });
          kept.running++;
          const say = (data: Record<string, unknown>) => this.dispatchEvent(new MessageEvent('message', { data: { id: msg.id, ...data } }));
          const next = [...nearer];
          let ticks = 0;
          timers.set(
            msg.id,
            setInterval(() => {
              ticks++;
              const entry = ticks > wait ? next.shift() : undefined;
              if (entry) {
                say({ type: 'candidates', entries: [entry] });
                say({ type: 'closest', entry });
              }
              say({ type: 'progress', attempts: ticks * 9 });
            }, 250)
          );
          return;
        }
        if (msg?.kind === 'cancel' && timers.has(msg.id)) {
          clearInterval(timers.get(msg.id));
          timers.delete(msg.id);
          kept.cancelled++;
          kept.running--;
          return;
        }
        return (real as (...args: unknown[]) => void).call(this, msg, ...rest);
      } as typeof Worker.prototype.postMessage;
    },
    { nearer, wait }
  );
}

/** the searches the menu asked the stand-in for, how many of them it cancelled, and how many still run */
export const aimsAsked = (page: Page) => page.evaluate(() => (window as unknown as { __aims: { asked: { level: string | null; rating: number; noUniqueness: boolean }[]; cancelled: number; running: number } }).__aims);

