/**
 * What the Import dialog draws for a text before Load is pressed
 * (src/content/importRead.ts, previewOf; src/ui/ImportPreview.tsx): the
 * board the text gives, read as Load reads it, text by text; an address
 * that names a day; or why the text reads as no puzzle, in the words Load
 * says it (src/content/importWords.ts, readRefusalText).
 */
import { describe, it, expect } from 'vitest';
import { previewOf } from '../src/content/importRead';
import type { PreviewCell } from '../src/content/importRead';
import { readRefusalText } from '../src/content/importWords';
import { formatPencilGrid, candidateLists } from '../src/content/textGrid';
import { encodePosition } from '../src/state/positionCode';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const HOST = 'localhost:4173';
/** a translator that says the key as it is */
const t = (text: string, vars?: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k) => String(vars?.[k] ?? ''));

const givens = (puzzle: string): PreviewCell[] => [...puzzle].map((ch) => (ch === '.' ? { value: 0, given: false, marks: 0 } : { value: Number(ch), given: true, marks: 0 }));

/** an Easy position: three digits placed, a corner mark and a centre mark, a strike */
const position = () => {
  const cells = [...EASY].map((ch) => ({ given: ch !== '.', value: ch === '.' ? 0 : Number(ch), corner: 0, center: 0, excluded: 0, colors: [] as number[] }));
  cells[0].value = 4;
  cells[1].value = 8;
  cells[3].value = 9;
  cells[5].corner = 0b000000101;
  cells[7].center = 0b100000000;
  cells[8].excluded = 0b000010000;
  return cells;
};

describe('the board a text gives, before Load', () => {
  it('a puzzle string, with dots, zeros or in nine lines: its givens and nothing else', () => {
    for (const text of [EASY, EASY.replace(/\./g, '0'), `  ${EASY}\n`]) expect(previewOf(text, HOST)).toEqual({ kind: 'board', format: 'string', cells: givens(EASY) });
    // nine lines of nine are a grid without candidates: the same board
    expect(previewOf((EASY.match(/.{9}/g) ?? []).join('\n'), HOST)).toEqual({ kind: 'board', format: 'string', cells: givens(EASY) });
  });

  it('a pencil-mark grid: its givens, and each empty cell’s candidates as its marks', () => {
    const cells = position().map((c) => (c.given ? c : { ...c, value: 0, corner: 0, center: 0, excluded: 0 }));
    const cands = candidateLists(cells, true, 'unknown');
    const read = previewOf(formatPencilGrid(cells, true, 'unknown'), HOST);
    // (a cell with one candidate left is written as one digit, which the grid's readers, Load among them, take as a digit placed)
    const single = (mask: number) => (mask && !(mask & (mask - 1)) ? Math.log2(mask) + 1 : 0);
    expect(cands.some(single)).toBe(true);
    expect(read).toEqual({
      kind: 'board',
      format: 'grid',
      cells: cells.map((c, i) => (c.value || single(cands[i]) ? { value: c.value || single(cands[i]), given: true, marks: 0 } : { value: 0, given: false, marks: cands[i] }))
    });
  });

  it('another site’s link: its givens; one that carries no puzzle: why', () => {
    expect(previewOf(`https://sudokuexchange.com/play/?s=${EASY.replace(/\./g, '0')}`, HOST)).toEqual({ kind: 'board', format: 'site', cells: givens(EASY) });
    const short = previewOf('https://sudokupad.app/6dP4FN27HB', HOST);
    expect(short).toEqual({ kind: 'refused', why: { link: { reason: 'short-id', source: 'sudokupad' } } });
    expect(short.kind === 'refused' && readRefusalText(short.why, t)).toMatch(/^This short link only works on the site it came from\./);
  });

  it('a link of the app’s own: a puzzle’s givens; a position’s givens, entries and marks; with auto candidates on, the candidates the board would draw', () => {
    const puzzle = previewOf(`https://sudokui.app/p/${EASY}`, HOST);
    expect(puzzle).toMatchObject({ kind: 'board', format: 'app', cells: givens(EASY) });
    // this copy's own host is the app's too
    expect(previewOf(`http://${HOST}/#p=${EASY}`, HOST)).toMatchObject({ kind: 'board', format: 'app', cells: givens(EASY) });
    const cells = position();
    const own = previewOf(`https://sudokui.app/p/${EASY}#s=${encodePosition(cells, false)}`, HOST);
    expect(own).toMatchObject({ kind: 'board', format: 'app', cells: cells.map((c) => ({ value: c.value, given: c.given && !!c.value, marks: c.value ? 0 : c.corner | c.center })) });
    const auto = candidateLists(cells, true, 'unknown');
    // (the strike is taken off the candidates, as the board draws them)
    expect(auto[8] & 0b000010000).toBe(0);
    expect(previewOf(`https://sudokui.app/p/${EASY}#s=${encodePosition(cells, true)}`, HOST)).toMatchObject({
      kind: 'board',
      cells: cells.map((c, i) => ({ value: c.value, given: c.given && !!c.value, marks: auto[i] }))
    });
    // the address the board came by rides along, for the caller to ask a day's lock of
    expect(own.kind === 'board' && own.link?.puzzle?.cells).toBe(EASY);
  });

  it('a position cut short leaves the puzzle under it; with none under it, why', () => {
    const cut = encodePosition(position(), false).slice(0, 20);
    expect(previewOf(`https://sudokui.app/p/${EASY}#s=${cut}`, HOST)).toMatchObject({ kind: 'board', format: 'app', cells: givens(EASY) });
    const alone = previewOf(`https://sudokui.app/#s=${cut}`, HOST);
    expect(alone).toEqual({ kind: 'refused', why: { position: 'cut' } });
    expect(alone.kind === 'refused' && readRefusalText(alone.why, t)).toBe('This link looks cut off, so the entries and marks it shared could not be loaded');
    expect(previewOf('https://sudokui.app/#s=!!!!', HOST)).toEqual({ kind: 'refused', why: { position: 'unreadable' } });
  });

  it('a daily’s or a door’s address names a day, not a board; a position shared on it is a board', () => {
    expect(previewOf('https://sudokui.app/daily/2026-11-13', HOST)).toEqual({ kind: 'day', format: 'app', link: { daily: { date: '2026-11-13' } } });
    expect(previewOf('https://sudokui.app/advent/2026/3', HOST)).toMatchObject({ kind: 'day', link: { advent: { year: 2026, door: 3 } } });
    const cells = position();
    const shared = previewOf(`https://sudokui.app/daily/2026-11-13#s=${encodePosition(cells, false)}`, HOST);
    expect(shared).toMatchObject({ kind: 'board', format: 'app', link: { daily: { date: '2026-11-13' } } });
    // cut short, the day is what is left
    expect(previewOf(`https://sudokui.app/daily/2026-11-13#s=${encodePosition(cells, false).slice(0, 20)}`, HOST)).toMatchObject({ kind: 'day' });
  });

  it('a text that reads as nothing: why, as a grid that does not read or as no puzzle at all', () => {
    const words = previewOf('the hardest one I could find', HOST);
    expect(words).toEqual({ kind: 'refused', why: { unread: 'the hardest one I could find' } });
    expect(words.kind === 'refused' && readRefusalText(words.why, t)).toMatch(/^A puzzle needs exactly 81 characters/);
    const short = previewOf(EASY.slice(1), HOST);
    expect(short.kind === 'refused' && readRefusalText(short.why, t)).toMatch(/^A puzzle needs exactly 81 characters/);
    const rows = previewOf(`${(EASY.match(/.{9}/g) ?? []).slice(0, 8).join('\n')}\n12`, HOST);
    expect(rows.kind === 'refused' && readRefusalText(rows.why, t)).toMatch(/^The pencil-mark grid could not be read/);
  });
});
