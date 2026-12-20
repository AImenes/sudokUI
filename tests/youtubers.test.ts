/**
 * Why sudokUI?'s YouTubers (src/content/youtubers.ts): one list, in one
 * place, shown as the page /why/youtubers/ (and /nb/, /es/) beside /why/
 * under a row of two tabs, and as the second tab of the app's Why dialog.
 * Each creator links the channel itself, a plain link, and nothing of
 * YouTube's is loaded; the first is credited as the first; the
 * invitation writes to the site's one address; and the head is a sibling
 * page's: a title and a line that fit, canonical, the three languages,
 * the breadcrumb and the structured data, in the sitemap with its day.
 */
import { describe, it, expect } from 'vitest';
import { READER_SCRIPT } from '../src/content/readerTheme';
import { YOUTUBERS, YOUTUBERS_URL, CREATORS, DEVELOPER_CHANNEL, CONTACT, creatorLine, mailto, monthName, nameParts } from '../src/content/youtubers';
import { WHY, WHY_URL } from '../src/content/why';
import { STATIC_ROUTES } from '../src/content/staticRoutes';
import { buildLearnPages, buildSitemap, SITE } from '../src/content/learnPages';
import { contentHashes, lastmodOf, HASHED_RATE_SCRIPT, DAY } from '../src/content/lastmod';
import type { DateTable } from '../src/content/lastmod';
import { SHY } from '../src/content/softHyphens';
import stored from '../src/content/lastmod.json';

const LANGS = ['en', 'nb', 'es', 'de', 'fr'] as const;
const at = (lang: string, url: string) => `${lang === 'en' ? '' : `/${lang}`}${url}`;
const pages = buildLearnPages({ rateScript: HASHED_RATE_SCRIPT });
const pageAt = (url: string) => pages.find((p) => p.url === url)!;
const head = (html: string) => html.slice(0, html.indexOf('</head>'));
const main = (html: string) => html.slice(html.indexOf('<main>'), html.indexOf('</main>'));
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const jsonLd = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

describe('the YouTubers page', () => {
  it('exists in every language, under Why sudokUI?’s address, for the service worker to leave alone', () => {
    expect(YOUTUBERS_URL).toBe('/why/youtubers/');
    for (const lang of LANGS) {
      const page = pageAt(at(lang, YOUTUBERS_URL));
      expect(page, lang).toBeDefined();
      expect(page.lang).toBe(lang);
      expect(page.path).toBe(`${at(lang, YOUTUBERS_URL).slice(1)}index.html`);
      expect(page.alternateOf).toBe(YOUTUBERS_URL);
      expect(STATIC_ROUTES.test(page.url), page.url).toBe(true);
    }
  });

  it('has a sibling’s head: a title and a line that fit, canonical, its three languages, and no soft hyphen', () => {
    for (const lang of LANGS) {
      const c = YOUTUBERS[lang];
      const html = pageAt(at(lang, YOUTUBERS_URL)).html;
      const h = head(html);
      expect(c.title.length, lang).toBeLessThanOrEqual(60);
      expect(c.description.length, lang).toBeLessThanOrEqual(155);
      expect(c.description.length, lang).toBeGreaterThanOrEqual(50);
      expect(h).toContain(`<title>${c.title}</title>`);
      expect(unescape(h.match(/<meta name="description" content="([^"]*)"/)![1])).toBe(c.description);
      expect(h).toContain(`<link rel="canonical" href="${SITE}${at(lang, YOUTUBERS_URL)}" />`);
      const hreflang = [...h.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>/g)].map((m) => `${m[1]} ${m[2]}`);
      expect(hreflang).toEqual([
        `en ${SITE}/why/youtubers/`,
        `nb ${SITE}/nb/why/youtubers/`,
        `es ${SITE}/es/why/youtubers/`,
        `de ${SITE}/de/why/youtubers/`,
        `fr ${SITE}/fr/why/youtubers/`,
        `x-default ${SITE}/why/youtubers/`
      ]);
      expect(h, lang).not.toContain(SHY);
      if (lang !== 'en') {
        expect(c.title).not.toBe(YOUTUBERS.en.title);
        expect(c.description).not.toBe(YOUTUBERS.en.description);
      }
    }
  });

  it('carries the breadcrumb through Why sudokUI? and an article, as structured data that parses and holds no soft hyphen', () => {
    for (const lang of LANGS) {
      const html = pageAt(at(lang, YOUTUBERS_URL)).html;
      const ld = jsonLd(html);
      expect(ld.map((o) => o['@type'])).toEqual(['Article', 'BreadcrumbList']);
      const [article, crumbs] = ld;
      expect(article.headline).toBe(YOUTUBERS[lang].heading);
      expect(article.description).toBe(YOUTUBERS[lang].description);
      expect(article.inLanguage).toBe(lang);
      expect(article.url).toBe(`${SITE}${at(lang, YOUTUBERS_URL)}`);
      expect(crumbs.itemListElement.map((i: { name: string; item: string }) => [i.name, i.item])).toEqual([
        ['sudokUI', `${SITE}${at(lang, '/')}`],
        [WHY[lang].name, `${SITE}${at(lang, WHY_URL)}`],
        [YOUTUBERS[lang].name, `${SITE}${at(lang, YOUTUBERS_URL)}`]
      ]);
      expect(JSON.stringify(ld)).not.toContain(SHY);
      // and the reader's own breadcrumb says the same
      expect(html).toContain(`<p class="crumbs"><a href="${at(lang, '/')}">sudokUI</a> › <a href="${at(lang, WHY_URL)}">${WHY[lang].name}</a> › ${YOUTUBERS[lang].name}</p>`);
    }
  });

  it('is in the sitemap with its language versions and the day the table holds for it', async () => {
    const table = stored as DateTable;
    const { dates, stale } = lastmodOf(table, await contentHashes(pages));
    for (const lang of LANGS) {
      const url = at(lang, YOUTUBERS_URL);
      expect(stale, `${url}: npm run lastmod`).not.toContain(url);
      expect(dates[url]).toMatch(DAY);
    }
    const sitemap = buildSitemap(pages, dates);
    expect(sitemap).toContain(
      `<url><loc>${SITE}/nb/why/youtubers/</loc><lastmod>${dates['/nb/why/youtubers/']}</lastmod>` +
        `<xhtml:link rel="alternate" hreflang="en" href="${SITE}/why/youtubers/"/>` +
        `<xhtml:link rel="alternate" hreflang="nb" href="${SITE}/nb/why/youtubers/"/>` +
        `<xhtml:link rel="alternate" hreflang="es" href="${SITE}/es/why/youtubers/"/>` +
        `<xhtml:link rel="alternate" hreflang="de" href="${SITE}/de/why/youtubers/"/>` +
        `<xhtml:link rel="alternate" hreflang="fr" href="${SITE}/fr/why/youtubers/"/>` +
        `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/why/youtubers/"/></url>`
    );
    for (const lang of LANGS) expect(sitemap).toContain(`<loc>${SITE}${at(lang, YOUTUBERS_URL)}</loc>`);
  });

  it('loads nothing from another site: the channel is a plain link, no player, no picture, no script', () => {
    for (const lang of LANGS) {
      const html = pageAt(at(lang, YOUTUBERS_URL)).html;
      expect(html).not.toMatch(/<(iframe|img|video|embed|object)\b/);
      expect(html).not.toMatch(/\bsrc="https?:/);
      expect(html).not.toMatch(/<link\b[^>]*href="https?:\/\/(?!sudokui\.app\/)/);
      expect(html.replace(READER_SCRIPT, '')).not.toMatch(/<script\b(?![^>]*type="application\/ld\+json")/);
      expect([...html.matchAll(/youtube\.com[^"]*/g)].map((m) => m[0])).toEqual([...CREATORS, DEVELOPER_CHANNEL].map((c) => c.channel.replace('https://www.', '')));
    }
  });
});

describe('the list', () => {
  it('is kept in one place, each entry whole in every language', () => {
    expect(CREATORS.length).toBeGreaterThan(0);
    for (const creator of CREATORS) {
      expect(creator.channel, creator.name).toMatch(/^https:\/\/www\.youtube\.com\/@[\w.-]+$/);
      expect(creator.since).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
      for (const lang of LANGS) {
        expect(creator.about[lang], `${creator.name} ${lang}`).toBeTruthy();
        expect(creator.language[lang], `${creator.name} ${lang}`).toBeTruthy();
      }
    }
    // one first, and only one
    expect(CREATORS.filter((c) => c.first)).toHaveLength(1);
  });

  it('credits Sudoku_Dude_YT, as the first channel featured here, in December 2026, in German', () => {
    const [dude] = CREATORS;
    expect(dude).toMatchObject({ name: 'Sudoku_Dude_YT', channel: 'https://www.youtube.com/@Sudoku_Dude_YT', since: '2026-12', first: true });
    // the month is the first video's, said as that: not "with sudokUI since", which reads as a tie to the app
    expect(creatorLine(dude, 'en')).toBe('First video with sudokUI: December 2026 · Videos in German');
    expect(creatorLine(dude, 'nb')).toBe('Første video med sudokUI: desember 2026 · Videoer på tysk');
    expect(creatorLine(dude, 'es')).toBe('Primer vídeo con sudokUI: diciembre de 2026 · Vídeos en alemán');
    expect(YOUTUBERS.en.first).toBe('First creator featured here');
  });

  it('reads as reviewed in Norwegian and Spanish, and says no more than the list holds', () => {
    // the line about the channel: for learners ("for deg som lærer" would be "for you, a teacher");
    // German and French are held to the rules of every language above, not to reviewed words
    expect(CREATORS[0].about).toMatchObject({
      en: 'Calm, honest solving videos for learners, with the mistakes left in.',
      nb: 'Rolige og ærlige videoer for deg som vil lære å løse sudoku, med feil og alt.',
      es: 'Vídeos tranquilos y sinceros para quien aprende a resolver sudokus, sin cortar los errores.'
    });
    const read = (lang: (typeof LANGS)[number]) => {
      const { heading, lead, description, leave, subject } = YOUTUBERS[lang];
      return { heading, lead, description, leave, subject };
    };
    expect(read('en')).toEqual({
      heading: 'YouTubers who make videos with sudokUI',
      lead: 'Solve along at your own pace. Pause the video and see if you can spot the next move.',
      description: 'Watch Sudoku_Dude_YT solve puzzles step by step or take a tour of sudokUI with the developers on Gnist Tools.',
      leave: 'On the list and want to come off? Write to the same address at any time.',
      subject: 'The sudokUI YouTubers list'
    });
    expect(read('nb')).toEqual({
      heading: 'YouTubere som lager videoer med sudokUI',
      lead: 'Løs oppgaven i ditt eget tempo. Sett videoen på pause og se om du finner neste trekk.',
      description: 'Se Sudoku_Dude_YT løse sudoku steg for steg, eller bli med utviklerne på en omvisning i sudokUI på Gnist Tools.',
      leave: 'Står du på listen og vil bli fjernet? Skriv til samme adresse når som helst.',
      subject: 'YouTuber-listen på sudokUI'
    });
    expect(read('es')).toEqual({
      heading: 'YouTubers que hacen vídeos con sudokUI',
      lead: 'Resuelve el sudoku a tu ritmo. Pausa el vídeo e intenta encontrar el siguiente paso.',
      description: 'Mira cómo Sudoku_Dude_YT resuelve sudokus paso a paso o descubre sudokUI de la mano de sus desarrolladores en Gnist Tools.',
      leave: '¿Estás en la lista y quieres salir? Escribe a la misma dirección cuando quieras.',
      subject: 'La lista de YouTubers de sudokUI'
    });
    for (const lang of LANGS) {
      const c = YOUTUBERS[lang];
      // the heading says what every creator on it does (makes videos with sudokUI), not how
      expect(c.heading, lang).not.toMatch(/\b(play|solve|løser|resuelven)\b/iu);
      // and the lead under it does not say its last words again
      expect(c.lead.toLowerCase(), lang).not.toContain(c.heading.split(' ').slice(-4).join(' ').toLowerCase());
    }
  });

  it('writes about a creator with no he or she', () => {
    // whole words, accented letters counted as letters
    const word = (list: string) => new RegExp(`(?<!\\p{L})(${list})(?!\\p{L})`, 'iu');
    // (German sie and French il also say they and it: the words that can only be a he or a she)
    const PRONOUNS = {
      en: word('he|she|him|her|his|hers'),
      nb: word('han|hun|ham|henne|hans|hennes'),
      es: word('él|ella'),
      de: word('er|ihn|ihm|seine?[mnrs]?'),
      fr: word('elle|elles')
    };
    expect('Lo hizo él.').toMatch(PRONOUNS.es);
    expect('Elle').not.toMatch(PRONOUNS.es);
    for (const lang of LANGS) {
      const words = [YOUTUBERS[lang].first, ...CREATORS.map((c) => c.about[lang])].join(' ');
      expect(words, lang).not.toMatch(PRONOUNS[lang]);
    }
  });

  it('shows each entry on the page: the channel linked by its name, the credit, the line about it, since when and in which language', () => {
    for (const lang of LANGS) {
      const html = main(pageAt(at(lang, YOUTUBERS_URL)).html);
      for (const creator of CREATORS) {
        // the name may break after its underscores on a narrow phone, and reads whole
        expect(html).toContain(`<a class="name" href="${creator.channel}" rel="noopener">${nameParts(creator.name).join('<wbr>')}</a>`);
        expect(nameParts(creator.name).join('')).toBe(creator.name);
        expect(html).toContain(`<span class="about">${creator.about[lang]}</span>`);
        expect(html).toContain(`<span class="meta">${creatorLine(creator, lang)}</span>`);
      }
      expect(html).toContain(`<span class="first">${YOUTUBERS[lang].first}</span>`);
      expect(nameParts('Sudoku_Dude_YT')).toEqual(['Sudoku_', 'Dude_', 'YT']);
    }
  });

  it('credits Gnist Tools separately after the player list and before the invitation', () => {
    const link = '<a href="https://www.youtube.com/channel/UC5AZyUMKjQLsBa-2juFaNqA" rel="noopener">Gnist Tools</a>';
    for (const lang of LANGS) {
      const c = YOUTUBERS[lang];
      const html = main(pageAt(at(lang, YOUTUBERS_URL)).html);
      const section = html.slice(html.indexOf('</ul>'), html.indexOf(`<h2>${c.inviteHeading}</h2>`));
      expect(section).toContain(`<h2>${c.developerHeading}</h2>`);
      expect(section).toContain(link);
      expect(section).toContain(`<p>${c.developerTour.replace('{channel}', link)}</p>`);
      expect(c.description).toContain('Gnist Tools');
    }
  });

  it('ends with the invitation: write to feedback@sudokui.app with a link to the channel, and a way off the list', () => {
    expect(CONTACT).toBe('feedback@sudokui.app');
    for (const lang of LANGS) {
      const c = YOUTUBERS[lang];
      const html = main(pageAt(at(lang, YOUTUBERS_URL)).html);
      expect(mailto(lang)).toBe(`mailto:feedback@sudokui.app?subject=${encodeURIComponent(c.subject)}`);
      expect(html).toContain(`<h2>${c.inviteHeading}</h2>`);
      expect(html).toContain(`<p>${c.invite.replace('{mail}', `<a href="${mailto(lang)}">feedback@<wbr>sudokui.app</a>`)}</p>`);
      expect(html).toContain(`<p>${c.leave}</p>`);
      // the invitation comes after the list
      expect(html.indexOf(c.inviteHeading)).toBeGreaterThan(html.indexOf('class="creators"'));
    }
    // no other address anywhere a reader or a crawler sees (the finder takes a sentence's full stop after it along)
    for (const page of pages) for (const m of page.html.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)) expect(m[0], page.url).toMatch(/^feedback@sudokui\.app\.?$/);
  });

  it('names its month as each language writes one', () => {
    expect(monthName('2026-12', 'en')).toBe('December 2026');
    expect(monthName('2026-12', 'nb')).toBe('desember 2026');
    expect(monthName('2026-12', 'es')).toBe('diciembre de 2026');
    expect(monthName('2027-01', 'en')).toBe('January 2027');
  });
});

describe('Why sudokUI?’s tabs on the static pages', () => {
  it('lead both pages, each tab its own page, the one shown marked as the current page', () => {
    for (const lang of LANGS) {
      const tabs = (current: 'why' | 'youtubers') =>
        `<nav class="tabs" aria-label="${WHY[lang].name}"><a href="${at(lang, WHY_URL)}"${current === 'why' ? ' aria-current="page"' : ''}>${WHY[lang].name}</a><a href="${at(lang, YOUTUBERS_URL)}"${
          current === 'youtubers' ? ' aria-current="page"' : ''
        }>${YOUTUBERS[lang].name}</a></nav>`;
      const why = pageAt(at(lang, WHY_URL)).html;
      const youtubers = pageAt(at(lang, YOUTUBERS_URL)).html;
      expect(why).toContain(tabs('why'));
      expect(youtubers).toContain(tabs('youtubers'));
      // above the heading
      expect(why.indexOf('<nav class="tabs"')).toBeLessThan(why.indexOf('<h1>'));
      expect(youtubers.indexOf('<nav class="tabs"')).toBeLessThan(youtubers.indexOf('<h1>'));
    }
    expect(YOUTUBERS.en.name).toBe('YouTubers');
    expect(YOUTUBERS.nb.name).toBe('YouTubere');
    expect(YOUTUBERS.es.name).toBe('YouTubers');
  });

  it('are linked from no footer: the YouTubers page is a tab of Why sudokUI?, which every footer links', () => {
    for (const page of pages) {
      // (past the language line, which names the page's own versions)
      const footer = page.html.slice(page.html.indexOf('</nav>', page.html.indexOf('<footer>')));
      expect(footer, page.url).not.toContain('/why/youtubers/');
      expect(footer, page.url).toContain(`href="${at(page.lang, WHY_URL)}"`);
    }
    // only the two Why pages link it
    expect(pages.filter((p) => p.html.includes(`href="${at(p.lang, YOUTUBERS_URL)}"`)).map((p) => p.url).sort()).toEqual(
      LANGS.flatMap((l) => [at(l, WHY_URL), at(l, YOUTUBERS_URL)]).sort()
    );
  });
});
