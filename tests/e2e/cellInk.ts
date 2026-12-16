/**
 * What a cell of the board draws, measured in a real browser: shared by
 * the browser tests of the pencil marks' layouts
 * (src/content/pencilLayout.ts).
 */
import type { Page } from '@playwright/test';

/**
 * How far apart the closest two things a cell draws are, in the board's
 * units: each digit's ink, as the browser's font draws it (measured on a
 * canvas in the same font, at 200 px, and scaled to the digit's size), and
 * each frame round a lit digit, its stroke and all; a frame and its own
 * digit aside, and the digits of one centre line beside each other and
 * beside its frame, which are the line's own design. Negative: two overlap
 */
export const closest = (page: Page, cell: number) =>
  page.locator('svg.board').evaluate((svg, cell) => {
    const x0 = 4 + (cell % 9) * 100;
    const y0 = 4 + Math.floor(cell / 9) * 100;
    const inCell = (x: number, y: number) => x >= x0 && x < x0 + 100 && y >= y0 && y < y0 + 100;
    const ctx = document.createElement('canvas').getContext('2d')!;
    type Box = { x0: number; y0: number; x1: number; y1: number; text: number; frame: boolean };
    const boxes: Box[] = [];
    const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('mask') && Number(t.getAttribute('font-size')) < 50 && inCell(Number(t.getAttribute('x')), Number(t.getAttribute('y'))));
    texts.forEach((t, ti) => {
      const size = Number(t.getAttribute('font-size'));
      const base = Number(t.getAttribute('y'));
      const spans = [...t.querySelectorAll('tspan')];
      [...t.textContent!].forEach((ch, i) => {
        const el = spans[i] ?? t;
        ctx.font = `${el.getAttribute('font-weight') ?? t.getAttribute('font-weight') ?? 400} 200px ${getComputedStyle(t).fontFamily}`;
        const m = ctx.measureText(ch);
        const k = size / 200;
        const x = t.getExtentOfChar(i).x;
        boxes.push({ x0: x - m.actualBoundingBoxLeft * k, x1: x + m.actualBoundingBoxRight * k, y0: base - m.actualBoundingBoxAscent * k, y1: base + m.actualBoundingBoxDescent * k, text: ti, frame: false });
      });
    });
    for (const r of svg.querySelectorAll('rect')) {
      if (r.closest('mask') || r.getAttribute('fill') !== 'none' || r.getAttribute('stroke') !== 'var(--accent)') continue;
      const b = r.getBBox();
      if (!inCell(b.x + b.width / 2, b.y + b.height / 2)) continue;
      const half = Number(r.getAttribute('stroke-width')) / 2;
      // the frame's own text: the one whose lit digit it holds
      const owner = boxes.find((o) => !o.frame && o.x0 >= b.x && o.x1 <= b.x + b.width && o.y0 >= b.y && o.y1 <= b.y + b.height);
      boxes.push({ x0: b.x - half, y0: b.y - half, x1: b.x + b.width + half, y1: b.y + b.height + half, text: owner ? owner.text : -1, frame: true });
    }
    let least = Infinity;
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        if (a.text === b.text) continue;
        least = Math.min(least, Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1));
      }
    return { least, boxes: boxes.length, frames: boxes.filter((b) => b.frame).length };
  }, cell);
