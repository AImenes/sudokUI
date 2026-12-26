// Two copies put side by side: what they say, whatever names and order it stands in.

const sum = (counts) => {
  const out = {};
  for (const line of counts) for (const figure of line.split(' ').slice(1)) {
    const [key, n] = figure.split('=');
    out[key] = (out[key] ?? 0) + Number(n);
  }
  return out;
};
/** the total of a figure over all names and levels: "solved", "alone" */
export const total = (copy, figure) => Object.entries(sum(copy.counts)).filter(([key]) => key.endsWith(`.${figure}`)).reduce((all, [, n]) => all + n, 0);

const inOrder = (value) =>
  Array.isArray(value) ? [...value].sort()
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
  : value;
/** each thing a copy tells: finished puzzles, notes, sums, dates ... ; not the day it was made, nor the random names of counts */
const things = ({ kind, format, app, made, engine, counts, ...rest }) => ({ ...rest, counts: sum(counts) });
/** in what two copies differ, by the names of the file's own fields. Empty: they say the same */
export const differences = (a, b) => {
  const [x, y] = [things(a), things(b)];
  return Object.keys({ ...x, ...y }).filter((key) => JSON.stringify(inOrder(x[key])) !== JSON.stringify(inOrder(y[key])));
};
export const same = (a, b) => !differences(a, b).length;

/** a copy in a few words */
export const inShort = (copy) =>
  [
    `${total(copy, 'solved')} solves`, `${copy.finished.length} rating lines`, `${copy.helped.length} notes`, `title ${copy.title ?? 'none'}`,
    `${copy.daily.length} dailies`, `${copy.helpedDaily.length} daily help`,
    ...(copy.doors.length ? [`${copy.doors.length} doors`] : []), ...(Object.keys(copy.s).length ? [`${Object.keys(copy.s).length} S`] : [])
  ].join(', ');

/** a finished puzzle without its parts, which the app works out in its own time */
export const bare = (line) => line.split(' ').slice(0, 5).join(' ');
/** the puzzle of a line, or of a note */
export const puzzleOf = (line) => line.split(' ')[1].replace(/[a-z]/g, (c) => '0'.repeat(c.charCodeAt(0) - 96));
export const noteFor = (copy, form) => copy.helped.find((note) => note.startsWith(form)) ?? null;
export const lineFor = (copy, form) => copy.finished.find((line) => puzzleOf(line) === form) ?? null;
