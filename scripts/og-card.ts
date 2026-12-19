// npx vite-node scripts/og-card.ts     (five home images plus the press kit)
// npx vite-node scripts/og-card.ts <out.svg> [en|nb|es|de|fr]   (one vector preview)
import { mkdirSync, writeFileSync } from 'node:fs';
import { shareUrl } from '../src/content/share';
import { HOME_LANGS, ogCard } from '../src/content/home';
import { parseGrid } from '../src/engine/board';
import { hasUniqueSolution } from '../src/engine/bruteForce';
import type { Lang } from '../src/state/settings';
import { address, art, board, draw, gold, ink, ivory, label, logo, muted, START, withCanvas } from './brandArt';
import { qrSvg } from './print-poster/qr';

const words: Record<Lang, [string, string, string, number]> = {
  en: ['Sudoku at', 'your pace.', 'Ad-free · Open source · Lightweight', 110],
  nb: ['Sudoku i', 'ditt tempo.', 'Reklamefritt · Åpen kildekode · Lett og raskt', 106],
  es: ['Sudoku a', 'tu ritmo.', 'Sin anuncios · Código abierto · Ligero', 110],
  de: ['Sudoku in', 'deinem Tempo.', 'Werbefrei · Open Source · Schlank', 79],
  fr: ['Sudoku à', 'votre rythme.', 'Sans pub · Open source · Léger', 86]
};
function homeCard(lang: Lang) {
  const [one, two, details, size] = words[lang];
  return art(1200, 630, logo(58, 54, 218) +
    label(52, 301, one, size, ivory, 510, -0.065, 545) +
    label(52, 301 + size, two, size, ivory, 510, -0.065, 545) +
    label(59, 481, details, 22, muted, 420, -0.02, 530) +
    address(58, 570, 30) + board(628, 58, 514));
}

function poster(lang: Lang) {
  const [one, two, details] = words[lang];
  const url = shareUrl({ lang, puzzle: START });
  const qr = qrSvg(url).svg.replace('<svg ', '<svg x="839" y="1300" width="140" height="140" ');
  const play = { en: 'Play this grid online', nb: 'Spill dette brettet på nett', es: 'Juega este sudoku en línea',
    de: 'Dieses Sudoku online spielen', fr: 'Jouer cette grille en ligne' };
  const size = { en: 96, nb: 96, es: 96, fr: 79, de: 75 };
  return art(1050, 1485, logo(77, 78, 238, ink) +
    label(73, 268, `${one} ${two}`, size[lang], ink, 500, -0.06, 910) +
    label(80, 329, details, 28, '#425044', 460) + board(78, 386, 894, START, 'paper') +
    label(78, 1352, play[lang], 30, '#425044') + address(77, 1412, 46, ink) +
    qr, '#cad1c2');
}

if (!hasUniqueSolution(parseGrid(START))) throw new Error('The S puzzle must have one solution.');
const out = 'promo/brand/art';
if (process.argv[2]) {
  const lang = (process.argv[3] ?? 'en') as Lang;
  if (!HOME_LANGS.includes(lang)) throw new Error('Unknown language');
  writeFileSync(process.argv[2], homeCard(lang));
} else {
  mkdirSync(out, { recursive: true });
  await withCanvas(async (page) => {
    for (const lang of HOME_LANGS) {
      await draw(page, homeCard(lang), 'public' + new URL(ogCard(lang)).pathname);
      await draw(page, poster(lang), `${out}/poster-a4-${lang}.pdf`);
    }
    const details = words.en[2];
    await draw(page, art(1600, 900, logo(90, 88, 282) +
      label(81, 383, 'Sudoku at', 144, ivory, 510, -0.066, 657) +
      label(81, 526, 'your pace.', 144, ivory, 510, -0.066, 657) +
      label(91, 636, details, 29, muted, 430, -0.02) +
      address(91, 798, 39) + board(794, 93, 714)), `${out}/banner.png`);

    // Wide crops on GitHub and social profiles. Leave the bottom left clear for an avatar.
    await draw(page, art(1500, 500, logo(102, 103, 288) +
      label(97, 282, 'Sudoku at your pace.', 88, ivory, 510, -0.06, 850) +
      label(101, 351, details, 28, '#bac8b8', 440, -0.02) +
      board(1034, 46, 408, START, 'plain')), `${out}/profile.png`);

    await draw(page, art(1080, 1080, logo(77, 72, 264) + address(775, 124, 34) +
      board(218, 222, 644) +
      label(212, 989, 'Sudoku at your pace.', 71, ivory, 510, -0.055, 665), '#24362f'), `${out}/square.png`);

    await draw(page, art(1080, 1920, logo(91, 222, 304) +
      label(80, 515, 'Sudoku at', 147, ivory, 510, -0.06) +
      label(80, 654, 'your pace.', 147, gold, 510, -0.06) +
      board(93, 760, 894, START, 'plain') +
      address(93, 1744, 42) + label(633, 1744, 'Free · No ads · Offline', 29, muted, 440)), `${out}/story.png`);

    await draw(page, art(1280, 640, logo(76, 70, 250) +
      label(70, 319, 'Play, learn,', 98, ivory, 520, -0.055) +
      label(70, 418, 'solve.', 98, gold, 520, -0.055) +
      label(76, 561, details, 24, muted, 440) + board(709, 73, 494, START, 'plain')), `${out}/repository.png`);
  });
}
