/**
 * The words the Learn pages show for the stored examples that moved when
 * the AIC was filed with the Nice Loops (docs/rating-chains.md), in
 * English, Norwegian and Spanish. tests/chainWords.test.ts and
 * tests/linkHouses.test.ts pin the examples they were written against
 * (tests/examplesBefore.ts); these pin the ones a player reads now
 * (src/content/examples.json): the open chain's ending (M2 of
 * docs/hint-readability-2026-11.md), the loop's closing (H4) and the
 * houses each link names, in the walk and in the chain trainer (M17).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { EXAMPLES } from '../src/content/examples';
import { exampleGrid } from '../src/content/learnLocale';
import { walkFrames, conclusionText, linkText } from '../src/engine/hintFrames';
import { findStep } from '../src/engine/humanSolver';
import { setEngineText } from '../src/engine/text';
import { extend, chainStep, EMPTY_CHAIN } from '../src/engine/chainTrainer';
import type { Chain } from '../src/engine/chainTrainer';
import type { Step } from '../src/engine/steps';
import type { Tech } from '../src/engine/ratings';
import engineNb from '../src/content/locales/engine.nb';
import engineEs from '../src/content/locales/engine.es';

afterEach(() => setEngineText('en', null));

const LANGS = [
  ['en', null],
  ['nb', engineNb],
  ['es', engineEs]
] as const;
type Lang = (typeof LANGS)[number][0];
const inEach = (fn: (lang: Lang) => void) => {
  for (const [lang, loc] of LANGS) {
    setEngineText(lang, loc as never);
    fn(lang);
  }
};

const last = (s: Step) => walkFrames(s).at(-1)!.text;
const closing = (s: Step) => walkFrames(s).find((f) => f.links === s.links!.length && !f.sets)!.text;
/** the example's step as its finder gives it at its position: the step the Learn page walks */
const found = (tech: Tech) => {
  const step = findStep(tech, exampleGrid(EXAMPLES[tech]!))!;
  expect(JSON.stringify(step.links), tech).toBe(JSON.stringify(EXAMPLES[tech]!.step.links));
  return step;
};
const links = (tech: Tech) => {
  const step = found(tech);
  return step.links!.map((l) => linkText(l, step));
};

describe('the stored open chains end on both their ends (M2)', () => {
  const WANT: Record<Lang, Partial<Record<Tech, string>>> = {
    en: {
      AIC: 'Either r4c1 (by the small dot) is 9, or the chain makes r4c8 3. Either way r4c8 is not 9.',
      AIC_ALS: 'Either r2c1 (by the small dot) is 6, or the chain puts a 6 in set A. Each removed 6 sees every 6 of both.',
      AIC_GROUPED: 'Either r1c2 (by the small dot) is 8, or the chain puts 8 in one of r8c6, r9c6. Each removed 8 sees every 8 of both.'
    },
    nb: {
      AIC: 'Enten er r4c1 (ved den lille prikken) 9, eller så gjør kjeden r4c8 til 3. Uansett er r4c8 ikke 9.',
      AIC_ALS: 'Enten er r2c1 (ved den lille prikken) 6, eller så setter kjeden en 6 i mengde A. Hvert 6-tall som fjernes, ser alle 6-tallene i begge.',
      AIC_GROUPED: 'Enten er r1c2 (ved den lille prikken) 8, eller så setter kjeden 8 i en av r8c6, r9c6. Hvert 8-tall som fjernes, ser alle 8-tallene i begge.'
    },
    es: {
      AIC: 'O bien r4c1 (junto al punto pequeño) es 9, o la cadena hace que r4c8 sea 3. En cualquier caso, r4c8 no es 9.',
      AIC_ALS: 'O bien r2c1 (junto al punto pequeño) es 6, o la cadena pone un 6 en el conjunto A. Cada 6 eliminado ve todos los 6 de ambos extremos.',
      AIC_GROUPED: 'O bien r1c2 (junto al punto pequeño) es 8, o la cadena pone el 8 en una de r8c6, r9c6. Cada 8 eliminado ve todos los 8 de ambos extremos.'
    }
  };

  it('in English, Norwegian and Spanish, before the removals', () => {
    inEach((lang) => {
      for (const [tech, words] of Object.entries(WANT[lang]) as [Tech, string][]) {
        const step = EXAMPLES[tech]!.step;
        expect(last(step), `${lang} ${tech}`).toBe(`${words} ${conclusionText(step)}`);
      }
    });
  });
});

describe('the stored Grouped Nice Loop says it closed (H4)', () => {
  // the example of 17 December 2026 (docs/hint-drawing-sets.md, decision 22, again): it closes
  // at a dashed weak link, where the one before closed inside its start cell
  it('in English, Norwegian and Spanish, at its closing weak link', () => {
    const want: Record<Lang, string> = {
      en: 'Weak link on 1 in box 1: r1c3, r2c3 and r1c2 all see each other, so if one of r1c3, r2c3 is 1, r1c2 is not. The chain is back at r1c2, as it began: the loop holds whichever way round it is read, so each weak link, dashed or inside a cell, has exactly one end that is true.',
      nb: 'Svak lenke på 1 i boks 1: r1c3, r2c3 og r1c2 ser alle hverandre, så hvis en av r1c3, r2c3 er 1, er r1c2 det ikke. Kjeden er tilbake ved r1c2, akkurat slik den begynte: sløyfen holder uansett hvilken vei den leses, så hver svak lenke, stiplet eller inne i en rute, har nøyaktig én ende som er sann.',
      es: 'Enlace débil en el 1, en la caja 1: r1c3, r2c3 y r1c2 se ven todas entre sí, así que si una de r1c3, r2c3 es 1, r1c2 no lo es. La cadena ha vuelto a r1c2, tal como empezó: el bucle es válido sea cual sea el sentido en que se lea, así que cada enlace débil, discontinuo o dentro de una casilla, tiene exactamente un extremo verdadero.'
    };
    inEach((lang) => {
      const step = EXAMPLES.GROUPED_NICE_LOOP!.step;
      expect(closing(step), lang).toBe(want[lang]);
      // said once, and the conclusion stays the removals
      expect(walkFrames(step).filter((f) => f.text.includes(lang === 'en' ? 'The chain is back at' : lang === 'nb' ? 'Kjeden er tilbake ved' : 'La cadena ha vuelto a'))).toHaveLength(1);
      expect(last(step), lang).toBe(conclusionText(step));
    });
  });
});

describe('the stored examples name the house of each link (M17)', () => {
  it('the Grouped Nice Loop and the AIC, in English, Norwegian and Spanish', () => {
    const gnl: Record<Lang, string[]> = {
      en: [
        'In r1c2: if it is not 1, it must be 8 (the cell has only these two).',
        'Weak link on 8 in row 1: r1c2 and r1c4 see each other, so if r1c2 is 8, r1c4 is not.',
        'Strong link on 8 in column 4: r1c4 and r2c4 are its only 8s, so if r1c4 is not 8, r2c4 is.',
        'In r2c4: if it is 8, it cannot be 4.',
        'Strong link on 4 in column 4: r2c4, r4c4, r5c4 and r6c4 are its only 4s, so if r2c4 is not 4, one of r4c4, r5c4, r6c4 is.',
        'Weak link on 4 in box 5: r4c4, r5c4, r6c4 and r6c6 all see each other, so if one of r4c4, r5c4, r6c4 is 4, r6c6 is not.',
        'In r6c6: if it is not 4, it must be 1 (the cell has only these two).',
        'Weak link on 1 in row 6: r6c6 and r6c3 see each other, so if r6c6 is 1, r6c3 is not.',
        'Strong link on 1 in column 3: r6c3, r1c3 and r2c3 are its only 1s, so if r6c3 is not 1, one of r1c3, r2c3 is.',
        'Weak link on 1 in box 1: r1c3, r2c3 and r1c2 all see each other, so if one of r1c3, r2c3 is 1, r1c2 is not.'
      ],
      nb: [
        'I r1c2: hvis den ikke er 1, må den være 8 (ruten har bare disse to).',
        'Svak lenke på 8 i rad 1: r1c2 og r1c4 ser hverandre, så hvis r1c2 er 8, er r1c4 det ikke.',
        'Sterk lenke på 8 i kolonne 4: r1c4 og r2c4 er de eneste 8-erne der, så hvis r1c4 ikke er 8, er r2c4 det.',
        'I r2c4: hvis den er 8, kan den ikke være 4.',
        'Sterk lenke på 4 i kolonne 4: r2c4, r4c4, r5c4 og r6c4 er de eneste 4-erne der, så hvis r2c4 ikke er 4, er en av r4c4, r5c4, r6c4 det.',
        'Svak lenke på 4 i boks 5: r4c4, r5c4, r6c4 og r6c6 ser alle hverandre, så hvis en av r4c4, r5c4, r6c4 er 4, er r6c6 det ikke.',
        'I r6c6: hvis den ikke er 4, må den være 1 (ruten har bare disse to).',
        'Svak lenke på 1 i rad 6: r6c6 og r6c3 ser hverandre, så hvis r6c6 er 1, er r6c3 det ikke.',
        'Sterk lenke på 1 i kolonne 3: r6c3, r1c3 og r2c3 er de eneste 1-erne der, så hvis r6c3 ikke er 1, er en av r1c3, r2c3 det.',
        'Svak lenke på 1 i boks 1: r1c3, r2c3 og r1c2 ser alle hverandre, så hvis en av r1c3, r2c3 er 1, er r1c2 det ikke.'
      ],
      es: [
        'En r1c2: si no es 1, debe ser 8 (la casilla solo tiene estos dos).',
        'Enlace débil en el 8, en la fila 1: r1c2 y r1c4 se ven, así que si r1c2 es 8, r1c4 no lo es.',
        'Enlace fuerte en el 8, en la columna 4: r1c4 y r2c4 son sus únicos 8, así que si r1c4 no es 8, r2c4 sí lo es.',
        'En r2c4: si es 8, no puede ser 4.',
        'Enlace fuerte en el 4, en la columna 4: r2c4, r4c4, r5c4 y r6c4 son sus únicos 4, así que si r2c4 no es 4, una de r4c4, r5c4, r6c4 sí lo es.',
        'Enlace débil en el 4, en la caja 5: r4c4, r5c4, r6c4 y r6c6 se ven todas entre sí, así que si una de r4c4, r5c4, r6c4 es 4, r6c6 no lo es.',
        'En r6c6: si no es 4, debe ser 1 (la casilla solo tiene estos dos).',
        'Enlace débil en el 1, en la fila 6: r6c6 y r6c3 se ven, así que si r6c6 es 1, r6c3 no lo es.',
        'Enlace fuerte en el 1, en la columna 3: r6c3, r1c3 y r2c3 son sus únicos 1, así que si r6c3 no es 1, una de r1c3, r2c3 sí lo es.',
        'Enlace débil en el 1, en la caja 1: r1c3, r2c3 y r1c2 se ven todas entre sí, así que si una de r1c3, r2c3 es 1, r1c2 no lo es.'
      ]
    };
    const aic: Record<Lang, string[]> = {
      en: [
        'Strong link on 9 in box 4: r4c1 and r6c2 are its only 9s, so if r4c1 is not 9, r6c2 is.',
        'In r6c2: if it is 9, it cannot be 3.',
        'Strong link on 3 in row 6: r6c2 and r6c5 are its only 3s, so if r6c2 is not 3, r6c5 is.',
        'Weak link on 3 in column 5: r6c5 and r4c5 see each other, so if r6c5 is 3, r4c5 is not.',
        'Strong link on 3 in row 4: r4c5 and r4c8 are its only 3s, so if r4c5 is not 3, r4c8 is.'
      ],
      nb: [
        'Sterk lenke på 9 i boks 4: r4c1 og r6c2 er de eneste 9-erne der, så hvis r4c1 ikke er 9, er r6c2 det.',
        'I r6c2: hvis den er 9, kan den ikke være 3.',
        'Sterk lenke på 3 i rad 6: r6c2 og r6c5 er de eneste 3-erne der, så hvis r6c2 ikke er 3, er r6c5 det.',
        'Svak lenke på 3 i kolonne 5: r6c5 og r4c5 ser hverandre, så hvis r6c5 er 3, er r4c5 det ikke.',
        'Sterk lenke på 3 i rad 4: r4c5 og r4c8 er de eneste 3-erne der, så hvis r4c5 ikke er 3, er r4c8 det.'
      ],
      es: [
        'Enlace fuerte en el 9, en la caja 4: r4c1 y r6c2 son sus únicos 9, así que si r4c1 no es 9, r6c2 sí lo es.',
        'En r6c2: si es 9, no puede ser 3.',
        'Enlace fuerte en el 3, en la fila 6: r6c2 y r6c5 son sus únicos 3, así que si r6c2 no es 3, r6c5 sí lo es.',
        'Enlace débil en el 3, en la columna 5: r6c5 y r4c5 se ven, así que si r6c5 es 3, r4c5 no lo es.',
        'Enlace fuerte en el 3, en la fila 4: r4c5 y r4c8 son sus únicos 3, así que si r4c5 no es 3, r4c8 sí lo es.'
      ]
    };
    inEach((lang) => {
      expect(links('GROUPED_NICE_LOOP'), lang).toEqual(gnl[lang]);
      expect(links('AIC'), lang).toEqual(aic[lang]);
    });
  });

  it("the AIC built in the chain trainer, in English, Norwegian and Spanish", () => {
    const want: Record<Lang, string[]> = {
      en: [
        'If the 9 in r4c1 is false, the 9 in r6c2 is true (strong link: they are the only 9s in box 4).',
        'If the 9 in r6c2 is true, the 3 in r6c2 is false (weak link).',
        'If the 3 in r6c2 is false, the 3 in r6c5 is true (strong link: they are the only 3s in row 6).',
        'If the 3 in r6c5 is true, the 3 in r4c5 is false (a strong link in column 5, used here as a weak one).',
        'If the 3 in r4c5 is false, the 3 in r4c8 is true (strong link: they are the only 3s in row 4).'
      ],
      nb: [
        'Hvis 9-tallet i r4c1 er usant, er 9-tallet i r6c2 sant (sterk lenke: de er de eneste 9-erne i boks 4).',
        'Hvis 9-tallet i r6c2 er sant, er 3-tallet i r6c2 usant (svak lenke).',
        'Hvis 3-tallet i r6c2 er usant, er 3-tallet i r6c5 sant (sterk lenke: de er de eneste 3-erne i rad 6).',
        'Hvis 3-tallet i r6c5 er sant, er 3-tallet i r4c5 usant (en sterk lenke i kolonne 5, brukt her som en svak).',
        'Hvis 3-tallet i r4c5 er usant, er 3-tallet i r4c8 sant (sterk lenke: de er de eneste 3-erne i rad 4).'
      ],
      es: [
        'Si el 9 de r4c1 es falso, el 9 de r6c2 es verdadero (enlace fuerte: son los únicos 9 de la caja 4).',
        'Si el 9 de r6c2 es verdadero, el 3 de r6c2 es falso (enlace débil).',
        'Si el 3 de r6c2 es falso, el 3 de r6c5 es verdadero (enlace fuerte: son los únicos 3 de la fila 6).',
        'Si el 3 de r6c5 es verdadero, el 3 de r4c5 es falso (un enlace fuerte en la columna 5, usado aquí como débil).',
        'Si el 3 de r4c5 es falso, el 3 de r4c8 es verdadero (enlace fuerte: son los únicos 3 de la fila 4).'
      ]
    };
    const ex = EXAMPLES.AIC!;
    inEach((lang) => {
      const g = exampleGrid(ex);
      let chain: Chain = EMPTY_CHAIN;
      for (const node of [ex.step.links![0].from[0], ...ex.step.links!.map((l) => l.to[0])]) chain = extend(g, chain, node).chain;
      expect(chainStep(g, chain).links!.map((l) => l.text), lang).toEqual(want[lang]);
    });
  });
});
