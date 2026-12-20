// Offline design exercise. Nothing in the app or Worker imports this module.
import { LOGO_COUNT, logoKey, logoNumber, numberedLogoPuzzle } from '../../src/content/logoPuzzles';
import { BUCKET_SECONDS } from '../../src/content/dailies';
import { LEVELS } from '../../src/engine/ratings';
import type { GameInfo } from '../../src/state/gameStore';
import { isTimed } from '../../src/state/timing';
import { medianSeconds } from '../../worker/adminMore';

export const boards = LEVELS.flatMap(level => Array.from({ length: LOGO_COUNT }, (_, i) => ({
  id: logoKey(level, i + 1), level, number: i + 1, rating: numberedLogoPuzzle(level, i + 1).score
})));
const ids = new Set(boards.map(b => b.id));
export const overflow = 24 * 3600 / BUCKET_SECONDS;
export const minimum = 10;

type Board = Pick<GameInfo, 'puzzle' | 'level' | 'practiceTech' | 'fromPosition' | 'opening' | 'adventDoor' | 'dailyKey'>;
export interface Attempt {
  info: Board;
  optedIn: boolean;
  dontCount: boolean;
  started: boolean; // actual play, not opening the page
  alreadyRecorded: boolean; // Undo/Redo on a solved board
  first: 'yes' | 'no' | 'unknown'; // before the first move, local only
  assisted: boolean;
  untimed: boolean;
  elapsedMs: number;
}

type Entry = { id: string; event: 'start' } | { id: string; event: 'finish'; bucket?: number };

// Model the client decision separately from counting. An attempt begins
// only on a fresh board with the choice already on. No opt-in backfill.
export function entry(a: Attempt, event: Entry['event']): Entry | null {
  const g = a.info;
  if (!a.optedIn || a.dontCount || !a.started || a.alreadyRecorded ||
      g.opening !== undefined || g.fromPosition || g.practiceTech || g.dailyKey || g.adventDoor) return null;
  const n = logoNumber(g.level, g.puzzle);
  if (!n) return null;
  const id = logoKey(g.level, n);
  if (event === 'start') return { id, event };
  if (a.first !== 'yes' || a.assisted || !isTimed(g, a.untimed) ||
      !Number.isSafeInteger(a.elapsedMs) || a.elapsedMs <= 0) return { id, event };
  return { id, event, bucket: Math.min(overflow, Math.floor(a.elapsedMs / (BUCKET_SECONDS * 1000))) };
}

interface Counts { starts: number; finishes: number; eligible: number }
export interface Snapshot { n: number; seconds: number }
export type Row = typeof boards[number] & Counts & { median: Snapshot | null };

// Simulate a first publication and successive batches. No date-range
// queries or arbitrary differences of partly overlapping populations.
export function snapshot(bins: Map<number, number>, previous: Snapshot | null): Snapshot | null {
  const n = [...bins.values()].reduce((sum, count) => sum + count, 0);
  if (n < (previous?.n ?? 0) + minimum) return previous;
  return { n, seconds: Math.min(medianSeconds(bins)!, overflow * BUCKET_SECONDS) };
}

// Test fixture only. A receipt represents one event, never a player or a
// game. In particular, a finish and its start do not share a receipt.
export class ExampleReport {
  private receipts = new Set<string>();
  private stats = new Map<string, Counts & { bins: Map<number, number>; median: Snapshot | null }>();

  add(receipt: string, item: Entry): boolean {
    if (!receipt || this.receipts.has(receipt) || !ids.has(item.id)) return false;
    if (item.event !== 'start' && item.event !== 'finish') return false;
    if (Object.keys(item).some(k => k !== 'id' && k !== 'event' && k !== 'bucket')) return false;
    if ('bucket' in item) {
      const value = item.bucket;
      if (item.event !== 'finish' || typeof value !== 'number' || !Number.isInteger(value) ||
          value < 0 || value > overflow) return false;
    }
    this.receipts.add(receipt);
    const row = this.stats.get(item.id) ?? { starts: 0, finishes: 0, eligible: 0, median: null, bins: new Map<number, number>() };
    if (item.event === 'start') row.starts++;
    else {
      row.finishes++;
      if (item.bucket !== undefined) {
        row.eligible++;
        row.bins.set(item.bucket, (row.bins.get(item.bucket) ?? 0) + 1);
        row.median = snapshot(row.bins, row.median);
      }
    }
    this.stats.set(item.id, row);
    return true;
  }

  rows(): Row[] {
    return boards.map(board => {
      const r = this.stats.get(board.id);
      return { ...board, starts: r?.starts ?? 0, finishes: r?.finishes ?? 0,
        eligible: r?.eligible ?? 0, median: r?.median ?? null };
    });
  }
}
