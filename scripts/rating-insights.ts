// Run with npx vite-node scripts/rating-insights.ts when the calendar or
// the sudokUI definition changes. Only published puzzle files go in.
// No player data or network calls. The Worker never runs the solver.
import { writeFileSync } from 'node:fs';
import { answer, VERSION } from '../src/sudokuiRating';
import advent from '../src/content/advent.json';
import daily from '../src/content/dailies.json';
import { dailyNumber } from '../src/content/dailies';
import { adventNo } from '../src/content/advent';

const scores: Record<number, number | null> = {};
const estimates: number[] = [];
const boards = [
  ...daily.map(p => ({ no: dailyNumber(p.date)!, puzzle: p.puzzle })),
  ...advent.map(p => ({ no: adventNo(Number(p.date.slice(0, 4)), p.door), puzzle: p.puzzle }))
];
for (const { no, puzzle } of boards) {
  if (!no || no in scores) throw new Error('Invalid calendar number ' + no);
  const result = answer(puzzle);
  scores[no] = result.status === 'rated' ? result.rating : null;
  if (result.status === 'rated' && result.estimate) estimates.push(no);
}
writeFileSync('worker/calendarRatings.json', JSON.stringify({ version: VERSION, scores, estimates }, null, 2) + '\n');
console.log(boards.length, 'puzzles,', estimates.length, 'estimates,', Object.values(scores).filter(n => n === null).length, 'unrated');
