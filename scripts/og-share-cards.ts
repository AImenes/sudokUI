/**
 * The social cards of the share pages (docs/online-goals.md, phase 1): one
 * per difficulty level in each language, 1200 x 630, written to public/og/
 * as <level>.png, <level>.nb.png and the other languages, where share.ts points
 * every share address of that level (ogShareCard). A share page is
 * rendered per puzzle, but its image is one of these twenty-five: a chat
 * app fetches the image once per link, and a board rendered per puzzle
 * would cost the Worker time the free plan does not have.
 *
 * Each card shows the level's name in the language, where the level sits
 * among HoDoKu's five, and a board: a real puzzle of that level, held to
 * the rater here so a card never shows a board of another level. It is
 * the level's example, not the puzzle behind the link.
 *
 * The cards of the eight bands from before the five (beginner, tricky and
 * nightmare among them) stay in public/og, unmade by this script: a chat
 * app may have kept the address of one with an old link's preview.
 *
 *   npx vite-node scripts/og-share-cards.ts [--svg-only]
 *
 * Set PW_CHROMIUM or OG_BROWSER to use a local Chromium. Pass --svg-only
 * to write the self-contained SVGs into a temporary folder.
 */
import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { address, art, board, draw, ivory, label, logo, muted, withCanvas } from './brandArt';
import { LEVELS, Level } from '../src/engine/ratings';
import { publishedRating } from '../src/engine/published';
import { HOME_LANGS } from '../src/content/home';
import { levelName, ogShareCard } from '../src/content/share';
import type { Lang } from '../src/state/settings';

/**
 * The board on each card: a puzzle of the band, givens only, rotationally
 * symmetric where the generator found one. Checked against the rater on
 * every run: when a rating change moves one of them out of its band, the
 * run stops and asks for another puzzle (scripts/bench-generator.ts, or
 * the seed library for the hardest bands). The Hard and the Extreme board
 * changed when the app took HoDoKu's rating (19 December 2026): HoDoKu rates
 * the old ones Unfair 1398 and Hard 1364.
 */
const BOARD: Record<Level, string> = {
  Easy: '.95.4...1.18......7..16..8....6..8....37.21....6..5....6..51..3......71.8...9.64.',
  Medium: '.2...8.......9...5..83.6..7...7..2.4..2...9..5.3..9...1..5.37..6...2.......6...9.',
  Hard: '1.2...6....5..1.7.6.4..7.51...3..1...6..9..3...3..6...38.2..7.5.2.5..4....6...2.8',
  Unfair: '..1.....5..9.12..3..5...4......4.5.8.2..6..4.3.4.2......6...8..4..79.6..9.....1..',
  Extreme: '.2..8...3....3.7..5.97..8..4..2..97.9.......5.87..9..6..4..23.7..5.9....2...6..4.'
};

/** the band's colour, as its badge wears it in the app's dark theme (src/ui/styles.css) */
const BAND_COLOR: Record<Level, string> = {
  Easy: '#7fd486',
  Medium: '#b5d47f',
  Hard: '#e6c74c',
  Unfair: '#e8934a',
  Extreme: '#ef7783'
};

/** the card's words per language; each line fits the space left of the board */
const WORDS: Record<Lang, { rank: (n: number, of: number) => string; lines: [string, string] }> = {
  en: {
    rank: (n, of) => `Difficulty ${n} of ${of}`,
    lines: ['Free, with hints that explain every step.', 'Works offline. No ads, no account.']
  },
  nb: {
    rank: (n, of) => `Nivå ${n} av ${of}`,
    lines: ['Gratis, med hint som forklarer hvert steg.', 'Virker uten nett. Ingen reklame, ingen konto.']
  },
  es: {
    rank: (n, of) => `Nivel ${n} de ${of}`,
    lines: ['Gratis, con pistas que explican cada paso.', 'Funciona sin conexión, sin anuncios ni cuenta.']
  },
  de: {
    rank: (n, of) => `Stufe ${n} von ${of}`,
    lines: ['Kostenlos, mit Hinweisen zu jedem Schritt.', 'Auch offline. Ohne Werbung, ohne Konto.']
  },
  fr: {
    rank: (n, of) => `Niveau ${n} sur ${of}`,
    lines: ['Gratuit, des indices pour chaque étape.', 'Hors ligne, sans pub ni compte.']
  }
};

function card(level: Level, lang: Lang): string {
  const words = WORDS[lang];
  const rank = LEVELS.indexOf(level) + 1;
  const colour = BAND_COLOR[level];
  const title = levelName(level, lang);
  const steps = LEVELS.map((_, i) =>
    `<rect x="${60 + i * 37}" y="180" width="30" height="8" rx="3" fill="${i < rank ? colour : '#494c48'}"/>`
  );
  return art(1200, 630, logo(58, 54, 218) + steps.join('') +
    label(262, 192, words.rank(rank, LEVELS.length), 23, muted) +
    label(52, 327, title, title.length > 9 ? 78 : 105, colour, 540, -0.055, 540) +
    label(59, 414, words.lines[0], 24, ivory, 440, -0.02, 540) +
    label(59, 450, words.lines[1], 24, ivory, 440, -0.02, 540) +
    address(58, 570, 30) + board(628, 58, 514, BOARD[level], 'plain'));
}

/** the file name share.ts asks for, so the two cannot drift */
const fileName = (level: Level, lang: Lang) => ogShareCard(level, lang).split('/og/')[1];

// every board is of its band, today
for (const level of LEVELS) {
  const r = publishedRating(BOARD[level]);
  if (!r || !r.solvable || r.level !== level) {
    throw new Error(`${level}: its board rates ${r ? r.level : 'as unsolvable'} now. Pick another puzzle of the band for BOARD.`);
  }
}

if (process.argv.includes('--svg-only')) {
  const work = mkdtempSync(join(tmpdir(), 'sudokui-og-cards-'));
  for (const level of LEVELS) {
    for (const lang of HOME_LANGS) {
      writeFileSync(join(work, fileName(level, lang).replace(/\.png$/, '.svg')), card(level, lang));
    }
  }
  console.log(`SVGs in ${work}`);
} else {
  mkdirSync('public/og', { recursive: true });
  await withCanvas(async (page) => {
    for (const level of LEVELS) {
      for (const lang of HOME_LANGS) {
        await draw(page, card(level, lang), join('public/og', fileName(level, lang)));
      }
    }
  });
}
