/**
 * The default hint path stays HoDoKu's kind (docs/hodoku-rater.md, 3.76; the
 * owner's decisions of 19 December 2026): on a fixed sample, the crux of the
 * path hints and Steps take with HoDoKu's techniques first agrees with the
 * crux of HoDoKu's own path, the one the rating comes from, and so do the
 * hints from the middle of a game, at the floors below. A change to
 * sudokUI's engine that pulls the default path away from HoDoKu's fails
 * here, rather than drifting quietly. scripts/hint-crux-agreement.ts
 * measures the whole held-out batch (the figures in docs/hodoku-rater.md).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { measure, kindOf, type Row } from '../scripts/cruxAgreement';

const batch: { puzzle: string; sources: string[] }[] = JSON.parse(readFileSync('tests/fixtures/hodoku-batch-2026-12-18-10k.json', 'utf8'));
const dailies: { puzzle: string }[] = JSON.parse(readFileSync('src/content/dailies.json', 'utf8'));

/** the share of rows whose path's crux is HoDoKu's kind, and of mid-game hints that take HoDoKu's kind */
function agreement(rows: Row[]) {
  const same = (p: 'full' | 'first') => rows.filter((r) => kindOf(r.cruxes[p]) === kindOf(r.hodoku)).length / rows.length;
  const positions = rows.reduce((n, r) => n + r.mid.positions, 0);
  const mid = (p: 'full' | 'first') => rows.reduce((n, r) => n + r.mid[p], 0) / positions;
  return { full: same('full'), first: same('first'), midFull: mid('full'), midFirst: mid('first'), n: rows.length };
}

describe("the default hint path against HoDoKu's", () => {
  it('the dailies: the crux of HoDoKu\'s techniques first is HoDoKu\'s on every one of the first 150', () => {
    const rows = dailies.slice(0, 150).map((d) => measure(d.puzzle, 'Dailies', 'Hard')!);
    const a = agreement(rows);
    expect(a.first).toBe(1);
    expect(a.midFirst).toBeGreaterThanOrEqual(0.98);
    // and the full engine, as hints were before: plainly lower
    expect(a.full).toBeLessThan(a.first);
  }, 300_000);

  it('the held-out batch, Unfair and Extreme by HoDoKu: the crux agrees on 95% or more, mid-game hints on 98% or more', () => {
    // every 25th puzzle generated for Unfair or Extreme, by the batch's own labels; grouped by HoDoKu's level
    const sample = batch.filter((b) => b.sources.some((s) => s === 'generated:Unfair' || s === 'generated:Extreme')).filter((_, i) => i % 25 === 0);
    const rows = sample.map((b) => measure(b.puzzle, null, null)).filter((r): r is Row => !!r && r.fit && (r.group === 'Unfair' || r.group === 'Extreme'));
    expect(rows.length).toBeGreaterThan(50);
    const a = agreement(rows);
    expect(a.first).toBeGreaterThanOrEqual(0.95);
    expect(a.midFirst).toBeGreaterThanOrEqual(0.98);
    expect(a.full).toBeLessThan(a.first);
  }, 900_000);
});
