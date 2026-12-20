/**
 * One of the Easy opening puzzles. Its givens draw the S in the artwork.
 * Check the score and uniqueness in the test suite so opening the app
 * doesn't need to wait for generation or ask the worker for a rating.
 */
export const FIRST_PUZZLE = {
  puzzle: '..9347.1..24......57........4627......75.46......6914........75......89..9.1254..',
  score: 234,
  level: 'Easy'
} as const;
