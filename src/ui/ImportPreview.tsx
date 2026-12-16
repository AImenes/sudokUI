// The board a text gives, drawn small in the Import dialog before Load is
// pressed (Dialogs.tsx, ImportDialog; src/content/importRead.ts,
// previewOf), so a player sees what will load: the givens, the digits a
// position has placed, and its marks, in the board's own colours and
// proportions (Grid.tsx; boardLayout.ts: a cell of 100 units inside a
// margin of 4, a digit 58 units high, a candidate 23 on a 28-unit pitch),
// with lines drawn for the size it is shown at. A picture: nothing in it
// can be pressed. Every mark stands at its digit's place in the cell, as
// the board draws candidates: at this size a corner mark and a centre
// mark are told apart by nothing a reader could see.
import React from 'react';
import type { PreviewCell } from '../content/importRead';

/** the board's own units (boardLayout.ts) */
const SIZE = 100;
const M = 6;
const candX = (d: number) => 22 + ((d - 1) % 3) * 28;
const candY = (d: number) => 30 + Math.floor((d - 1) / 3) * 28;
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function PreviewBoard({ cells, label }: { cells: readonly PreviewCell[]; /** what the picture is, for a screen reader */ label: string }) {
  const side = SIZE * 9 + M * 2;
  return (
    <svg className="import-board" viewBox={`0 0 ${side} ${side}`} role="img" aria-label={label} focusable="false">
      <rect x={M} y={M} width={SIZE * 9} height={SIZE * 9} fill="var(--cell-bg)" />
      {cells.map((cell, i) => {
        const x = M + (i % 9) * SIZE;
        const y = M + Math.floor(i / 9) * SIZE;
        if (cell.value)
          return (
            <text key={i} x={x + SIZE / 2} y={y + SIZE / 2 + 22} textAnchor="middle" fontSize={62} fontWeight={cell.given ? 700 : 500} fill={cell.given ? 'var(--given)' : 'var(--entered)'}>
              {cell.value}
            </text>
          );
        if (!cell.marks) return null;
        return (
          <g key={i} fill="var(--cand)" fontSize={27} fontWeight={500} textAnchor="middle">
            {DIGITS.filter((d) => cell.marks & (1 << (d - 1))).map((d) => (
              <text key={d} x={x + candX(d)} y={y + candY(d) + 1}>
                {d}
              </text>
            ))}
          </g>
        );
      })}
      {/* the boxes' lines and the thin ones inside a box, as the board draws them, each a width that still shows at this size */}
      {Array.from({ length: 10 }, (_, k) => {
        const thick = k % 3 === 0;
        const at = M + k * SIZE;
        const stroke = thick ? 'var(--line)' : 'var(--line-thin, var(--line))';
        return (
          <React.Fragment key={k}>
            <line x1={at} y1={M} x2={at} y2={M + 9 * SIZE} stroke={stroke} strokeWidth={thick ? 12 : 4} strokeLinecap="round" />
            <line x1={M} y1={at} x2={M + 9 * SIZE} y2={at} stroke={stroke} strokeWidth={thick ? 12 : 4} strokeLinecap="round" />
          </React.Fragment>
        );
      })}
    </svg>
  );
}
