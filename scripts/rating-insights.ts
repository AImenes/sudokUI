// Run with npx vite-node scripts/rating-insights.ts when the calendar or
// the sudokUI definition changes. Only published puzzle files go in.
// No player data or network calls. The Worker never runs the solver.
// Writes sudokUI's and the SE rating of every daily and door, and keeps
// what earlier versions of sudokUI's gave (scripts/calendarRatings.ts).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import advent from '../src/content/advent.json';
import daily from '../src/content/dailies.json';
import { calendarPuzzles, ratingBook } from './calendarRatings';

const FILE = 'worker/calendarRatings.json';
const old = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : null;
const book = ratingBook(old, calendarPuzzles(daily, advent), new Date().toISOString().slice(0, 10));
writeFileSync(FILE, JSON.stringify(book, null, 2) + '\n');
const { scores, estimates, frozen } = book.versions[book.now];
const unrated = (list: Record<string, number | null>) => Object.values(list).filter(n => n === null).length;
console.log(`${Object.keys(scores).length} puzzles. sudokUI ${book.now}, frozen ${frozen}: ${estimates.length} estimates, ${unrated(scores)} unrated. SE: ${unrated(book.se)} unrated.`);
console.log('Versions kept:', Object.keys(book.versions).join(', '));
