/**
 * Where the Norwegian name of the HoDoKu rating, "vanskelighetsgrad", may
 * break (src/content/softHyphens.ts): at its syllables, with soft hyphens
 * the screen adds to the words a reader sees, and only on a screen
 * narrower than 360 px. The translation tables keep the word whole, so a
 * page's head, its structured data, a tooltip, an aria-label and a
 * control's name never carry a soft hyphen; the static pages' text does,
 * and their stylesheets turn it off from 360 px.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { softHyphens, softHyphensInHtml, withoutSoftHyphens, nameIfBroken, headingHyphens, headingPieces, headingHtml, LONG_WORD, SHY } from '../src/content/softHyphens';
import { headingWords, nameIfHeadingBroken } from '../src/ui/headingWords';
import { buildLearnPages } from '../src/content/learnPages';
import { scriptsOf, tagsOf, withoutScripts, withoutTags } from './htmlText';
import uiNb from '../src/content/locales/ui.nb';
import uiEs from '../src/content/locales/ui.es';
import nb from '../src/content/locales/nb';
import es from '../src/content/locales/es';

const shy = (s: string) => s.replace(/\u00AD/g, '~');

describe('softHyphens', () => {
  it('breaks "vanskelighetsgrad" and the rating explanation’s and Load’s other long words at their syllables, in every form, and nothing else', () => {
    expect(shy(softHyphens('HoDoKu-vanskelighetsgrad'))).toBe('HoDoKu-vanske~lig~hets~grad');
    expect(shy(softHyphens('Poengsummen og løsningen som bestemmer poengsummen.'))).toBe('Poeng~sum~men og løsningen som bestemmer poeng~sum~men.');
    expect(shy(softHyphens('Vanskelighetsgradene til lukene og vanskelighetsgraden'))).toBe('Vanske~lig~hets~gradene til lukene og vanske~lig~hets~graden');
    expect(shy(softHyphens('med entydighetsteknikker slått av; Entydighetsteknikk'))).toBe('med entydig~hets~teknikker slått av; Entydig~hets~teknikk');
    expect(shy(softHyphens('En mye brukt vurderingsskala, vurderingsskalaen'))).toBe('En mye brukt vurderings~skala, vurderings~skalaen');
    expect(shy(softHyphens('HoDoKu er referanseverktøyet'))).toBe('HoDoKu er referanse~verktøyet');
    expect(shy(softHyphens('fra delings- eller eksportmenyen; Eksportmeny'))).toBe('fra delings- eller eksport~menyen; Eksport~meny');
    // the names of You's pages; the results of any other kind stay whole
    expect(shy(softHyphens('Sikkerhetskopi, sikkerhetskopier, Dagsoppgaver, dagsoppgavene'))).toBe('Sikkerhets~kopi, sikkerhets~kopier, Dags~opp~gaver, dags~opp~gavene');
    expect(shy(softHyphens('Resultados por nivel; tus resultados'))).toBe('Resul~tados por nivel; tus resultados');
    // the titles of a player's rating, and not the words that begin as they do
    expect(shy(softHyphens('Großmeister, Stormester, Grandmaster, Apprentice, Apprenti, Apprentissage'))).toBe('Groß~meis~ter, Stor~mes~ter, Grand~mas~ter, Ap~pren~tice, Ap~pren~ti, Apprentissage');
    expect(softHyphens('Dificultad HoDoKu 1420, HoDoKu rating, vanskelighet, tilleggsteknikkene')).toBe('Dificultad HoDoKu 1420, HoDoKu rating, vanskelighet, tilleggsteknikkene');
    // the public checker's own, and the SE rating known only as "at least"
    expect(shy(softHyphens('søkerekkefølgen, løsningsrekkefølgen, Suchreihenfolge, Gesamtaufwand, mindestens 11,1'))).toBe('søke~rekke~følgen, løsnings~rekke~følgen, Such~reihen~folge, Gesamt~aufwand, mindes~tens 11,1');
    expect(withoutSoftHyphens(softHyphens('Slik regnes HoDoKu-vanskelighetsgraden ut'))).toBe('Slik regnes HoDoKu-vanskelighetsgraden ut');
    expect(SHY).toBe('\u00AD');
  });

  it('names a control by its plain words only when its visible words break', () => {
    expect(nameIfBroken('HoDoKu-vanskelighetsgrad')).toBe('HoDoKu-vanskelighetsgrad');
    expect(nameIfBroken('Dificultad HoDoKu')).toBeUndefined();
  });

  it('in a page, touches only its text: never a tag, an attribute, a script or a style, and names a link by its plain words', () => {
    const html =
      '<h2 title="vanskelighetsgrad">I en oppgaves HoDoKu-vanskelighetsgrad</h2>' +
      '<script type="application/ld+json">{"headline":"vanskelighetsgrad"}</script><style>.vanskelighetsgrad{}</style>' +
      '<p>Se <a class="cta" href="/nb/sudoku-difficulty-rating/">Slik regnes HoDoKu-<em>vanskelighetsgraden</em> ut</a>.</p>' +
      '<a href="/x" aria-label="Egen">vanskelighetsgrad</a><a href="/y">Nivå</a>';
    expect(shy(softHyphensInHtml(html))).toBe(
      // (in a heading the word stands in a box of its own: below)
      '<h2 title="vanskelighetsgrad">I en oppgaves HoDoKu-<span class="lw">vanske~lig~hets~grad</span></h2>' +
        '<script type="application/ld+json">{"headline":"vanskelighetsgrad"}</script><style>.vanskelighetsgrad{}</style>' +
        '<p>Se <a class="cta" href="/nb/sudoku-difficulty-rating/" aria-label="Slik regnes HoDoKu-vanskelighetsgraden ut">Slik regnes HoDoKu-<em>vanske~lig~hets~graden</em> ut</a>.</p>' +
        '<a href="/x" aria-label="Egen">vanske~lig~hets~grad</a><a href="/y">Nivå</a>'
    );
  });
});

/*
 * A heading on a zoomed phone (a 320 px phone at 200%: 160 px). Its size
 * steps down there, and a word still wider than its line gets soft
 * hyphens, in a heading only, and a box of its own, so it breaks only
 * where it is wider than the line. How it is drawn, in every page and
 * dialog in the three languages, is tests/e2e/headings.spec.ts.
 */
describe('a heading’s long words', () => {
  it('get soft hyphens at their syllables, in English, Norwegian and Spanish, whatever their capitals; a word is matched whole', () => {
    expect(shy(headingHyphens('Unique Rectangle Type 1 in sudoku'))).toBe('Unique Rect~an~gle Type 1 in sudoku');
    expect(shy(headingHyphens('Intersections, Uniqueness and miscellaneous'))).toBe('In~ter~sec~tions, Unique~ness and mis~cel~la~neous');
    expect(shy(headingHyphens('Det grunnleggende: Låste kandidater (hevdende)'))).toBe('Det grunn~leg~gende: Låste kan~di~da~ter (hev~dende)');
    expect(shy(headingHyphens('Sudoku-julekalender, INNSTILLINGER'))).toBe('Sudoku-jule~kalender, INN~STIL~LIN~GER');
    expect(shy(headingHyphens('Candidatos bloqueados (reclamante): Rectángulo único'))).toBe('Can~di~da~tos blo~quea~dos (re~cla~mante): Rec~tán~gulo único');
    // with the long words every text breaks
    expect(shy(headingHyphens('HoDoKu-vanskelighetsgrad'))).toBe('HoDoKu-vanske~lig~hets~grad');
    // the rating page's heading for sudokUI's own rating
    expect(shy(headingHyphens('en forhåndsversjon'))).toBe('en for~hånds~ver~sjon');
    expect(shy(headingHyphens('eine Vorabversion'))).toBe('eine Vor~ab~ver~si~on');
    // a longer or a shorter word that holds a listed one is another word, and a word no heading has is left whole
    for (const whole of ['Rectangles', 'Skyscrapers and Kites', 'kandidat', 'Candidato', 'The basics', 'HoDoKu rating', 'Cómo jugar a sudokUI', ''])
      expect(headingHyphens(whole), whole).toBe(whole);
    expect(withoutSoftHyphens(headingHyphens('Slik spiller sudokuløserne'))).toBe('Slik spiller sudokuløserne');
  });

  it('each stands in a box of its own with what stands against it, the part of a compound before a hard hyphen outside it', () => {
    const pieces = (text: string) => headingPieces(text).map((p) => (p.long ? `[${shy(p.text)}]` : shy(p.text)));
    expect(pieces('Låste kandidater (hevdende)')).toEqual(['Låste ', '[kan~di~da~ter]', ' ', '[(hev~dende)]']);
    expect(pieces('HoDoKu-vanskelighetsgrad, forklart')).toEqual(['HoDoKu-', '[vanske~lig~hets~grad,]', ' forklart']);
    expect(pieces('Locked Candidates: Subsets')).toEqual(['Locked ', '[Can~di~dates:]', ' Subsets']);
    expect(pieces('The basics')).toEqual(['The basics']);
    expect(pieces('')).toEqual([]);
    // the pieces are the text, nothing lost and nothing added but the soft hyphens
    for (const text of ['Låste kandidater (hevdende)', 'HoDoKu-vanskelighetsgrad, forklart', '  Rectangle  ', 'Sudoku-julekalender 2026'])
      expect(withoutSoftHyphens(headingPieces(text).map((p) => p.text).join(''))).toBe(text);
    expect(LONG_WORD).toBe('lw');
    expect(shy(headingHtml('Sudoku-julekalender 2026'))).toBe('Sudoku-<span class="lw">jule~kalender</span> 2026');
    expect(headingHtml('Why sudokUI?')).toBe('Why sudokUI?');
  });

  it('in a page, in its h1, h2 and h3 alone: a paragraph keeps the word whole, an attribute too, and a link in a heading is named by its plain words', () => {
    const html =
      '<h1 id="rectangle">Unique Rectangle</h1><p>A Rectangle of candidates</p>' +
      '<h2><a href="/learn/#intersections">Intersections</a></h2><h3>Delmengder: <em>skjulte</em></h3><h4>Rectangle</h4>';
    expect(shy(softHyphensInHtml(html))).toBe(
      '<h1 id="rectangle">Unique <span class="lw">Rect~an~gle</span></h1><p>A Rectangle of candidates</p>' +
        '<h2><a href="/learn/#intersections" aria-label="Intersections"><span class="lw">In~ter~sec~tions</span></a></h2>' +
        '<h3><span class="lw">Del~mengder:</span> <em>skjulte</em></h3><h4>Rectangle</h4>'
    );
  });

  it('in the app: a title’s long word in its box, a title without one as it is written, and a control named by its plain words only when its heading breaks', () => {
    const drawn = (text: string) => shy(renderToStaticMarkup(createElement('h3', null, headingWords(text))));
    expect(drawn('Innstillinger')).toBe('<h3><span class="lw">Inn~stil~lin~ger</span></h3>');
    expect(drawn('Det grunnleggende')).toBe('<h3>Det <span class="lw">grunn~leg~gende</span></h3>');
    expect(drawn('Apunta a una dificultad')).toBe('<h3>Apunta a una <span class="lw">di~fi~cul~tad</span></h3>');
    expect(headingWords('Settings')).toBe('Settings');
    expect(headingWords('Hints & practice')).toBe('Hints & practice');
    expect(nameIfHeadingBroken('Candidates')).toBe('Candidates');
    expect(nameIfHeadingBroken('HoDoKu-vanskelighetsgrad')).toBe('HoDoKu-vanskelighetsgrad');
    expect(nameIfHeadingBroken('Keyboard')).toBeUndefined();
  });

  it('every page the build writes boxes a long word in a heading and nowhere else, and each box holds one word that may break', () => {
    const pages = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' });
    let boxes = 0;
    for (const p of pages) {
      const body = withoutScripts(p.html.split('<body>')[1]);
      const inHeadings = [...body.matchAll(/<(h[123])\b[^>]*>[\s\S]*?<\/\1>/g)].map((m) => m[0]).join('');
      const all = [...body.matchAll(/<span class="lw">([^<]*)<\/span>/g)];
      expect(all.length, p.url).toBe([...inHeadings.matchAll(/<span class="lw">/g)].length);
      for (const [, word] of all) {
        expect(word, p.url).toMatch(/^\S+$/);
        expect(word.includes(SHY), `${p.url} ${word}`).toBe(true);
      }
      boxes += all.length;
    }
    expect(boxes).toBeGreaterThan(300);
  });

  it('a heading’s size steps down under 360 px, and the box is an inline block no wider than its line, in both stylesheets', () => {
    const page = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' }).find((p) => p.url === '/learn/')!;
    expect(page.html).toContain('@media (max-width:359.98px){h1{font-size:clamp(20px,8vw,32px)}h2{font-size:clamp(18px,6.5vw,21px)}}\n.lw{display:inline-block;max-width:100%}');
    expect(page.html).toContain('h3{font-size:18px;line-height:1.35;margin:26px 0 6px}\n@media (max-width:359.98px){h3{font-size:clamp(17px,5.6vw,18px)}}');
    expect(readFileSync('src/ui/styles.css', 'utf8')).toMatch(/\n\.lw \{\s*display: inline-block;\s*max-width: 100%;\s*\}/);
  });
});

describe('the words stay whole where no one reads them on a narrow screen', () => {
  it('in the translation tables, written or escaped', () => {
    for (const [name, table] of Object.entries({ uiNb, uiEs, nb, es })) expect(JSON.stringify(table).includes(SHY), name).toBe(false);
    for (const file of ['ui.nb', 'ui.es', 'nb', 'es', 'app.nb', 'app.es', 'engine.nb', 'engine.es', 'names.nb', 'names.es'])
      expect(readFileSync(`src/content/locales/${file}.ts`, 'utf8'), file).not.toMatch(/\u00AD|\\u00ad/i);
  });

  it('in every page the build writes: its head, its structured data and its attributes are plain, its Norwegian text breaks', () => {
    const pages = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' });
    let broken = 0;
    for (const p of pages) {
      const [head, body] = p.html.split('<body>');
      expect(head.includes(SHY), `${p.url} head`).toBe(false);
      // no attribute, no script in the body (a page's words for its script) carries one
      for (const piece of [...tagsOf(body), ...scriptsOf(body).map((s) => s.whole)]) expect(piece.includes(SHY), `${p.url} ${piece.slice(0, 80)}`).toBe(false);
      // and the word, wherever a reader sees it, may break
      const text = withoutTags(withoutScripts(body), ' ');
      expect(text.match(/vanskelighetsgrad/gi), p.url).toBeNull();
      broken += (text.match(/vanske\u00ADlig\u00ADhets\u00ADgrad/gi) ?? []).length;
    }
    expect(broken).toBeGreaterThan(300);
  });

  it('on a screen 360 px or wider, where both stylesheets turn the soft hyphens off (a page’s heading: 480 px)', () => {
    const page = buildLearnPages({ rateScript: '/assets/ratePage-TEST.js' }).find((p) => p.url === '/nb/hodoku/')!;
    expect(page.html).toContain(
      'html{-webkit-hyphens:none;hyphens:none}\n@media (max-width:359.98px){html{-webkit-hyphens:manual;hyphens:manual}}\n' +
        // but a 32 px heading, where the word can be wider than a phone's line, may break it below 480 px
        '@media (max-width:479.98px){h1{-webkit-hyphens:manual;hyphens:manual}}'
    );
    const css = readFileSync('src/ui/styles.css', 'utf8');
    expect(css).toMatch(/html \{\s*-webkit-hyphens: none;\s*hyphens: none;\s*\}\s*@media \(max-width: 359\.98px\) \{\s*html \{\s*-webkit-hyphens: manual;\s*hyphens: manual;\s*\}\s*\}/);
  });
});
