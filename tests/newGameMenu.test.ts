/**
 * The New game menu (src/ui/Dialogs.tsx, NewGameDialog; the owner,
 * December 2026: "The New menu is not so pretty now. Just a random list.
 * Can this get a natural facelift that is easier to read?"): four parts, five in winter
 * under small headings, Today, Pick a level, sudokUI puzzles, Aim for a rating and Your
 * own puzzle, read from top to bottom.
 *
 * Here, the menu as it is drawn: its parts and their order; the season,
 * pinned through the menu on the days it turns (the calendar there from
 * 1 November to 31 December, its doors locked in November, gone on
 * 1 January, when the S collection moves beside the daily); the two buttons'
 * drawings, which the day chooses, so a day always looks the same; the
 * levels in one list, Beginner under Easy and Nightmare under Extreme,
 * each level wearing a tag that says whose it is, HoDoKu's or sudokUI's
 * own; the four ways in to a puzzle of one's own, three where there is no
 * camera, each a drawn icon and a name; how little the boxes say (a card
 * its name and one short line, a tile its name); and Surprise me's
 * secret, kept by a mark on the game itself. How it looks, fits a phone
 * and is pressed is tests/e2e/newGame.spec.ts.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { decodeReactText, withoutTags } from './htmlText';

const storage = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};
const { useGame, ratingHidden, ratingHiddenNow, kindOf } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { NewGameDialog } = await import('../src/ui/Dialogs');
const { SettingsDialog } = await import('../src/ui/SettingsInfo');
const { InfoDialog } = await import('../src/ui/SettingsInfo');
const { calendarOffer } = await import('../src/content/season');
const { artOf, DAILY_ARTS, ADVENT_ARTS } = await import('../src/ui/TodayArt');
const { useLocales, loadLocale } = await import('../src/content/i18n');

const DEFAULTS = { ...useSettings.getState(), lang: 'en' as const, theme: 'dark' as const };
const NO_GAME = { ...useGame.getState() };
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

/** a server render reads the stores' initial state: give it the one set here (as tests/settingsGroups.test.ts does) */
function stores(settings: Record<string, unknown> = {}, game: Record<string, unknown> = {}) {
  useSettings.setState({ ...DEFAULTS, ...settings });
  Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
  useGame.setState({ ...NO_GAME, ...game });
  Object.assign(useGame.getInitialState() as unknown as Record<string, unknown>, useGame.getState());
  Object.assign(useLocales.getInitialState() as unknown as Record<string, unknown>, useLocales.getState());
}

/** a language's tables, fetched as the app fetches them */
const tables = async (lang: 'nb' | 'es') => {
  await loadLocale(lang);
  expect(useLocales.getState().loaded[lang]).toBeDefined();
};

const plain = (html: string) =>
  decodeReactText(withoutTags(html, ' '))
    .replace(/\u00ad/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** the menu as drawn on a day, with a game kept aside or none; `secret`: the game on the board keeps its level secret by Surprise me's mark */
function menu(today: string, { kept = false, secret = false, settings = {} as Record<string, unknown> } = {}) {
  stores(settings);
  const nothing = () => {};
  return renderToStaticMarkup(
    createElement(NewGameDialog, {
      onClose: nothing,
      onStart: nothing,
      onSurprise: nothing,
      onCustom: nothing,
      onDaily: nothing,
      today,
      onAdvent: nothing,
      onKept: kept ? nothing : undefined,
      onImport: nothing,
      onFound: async () => true,
      secret
    })
  );
}

/** the Today part of a menu: its buttons, and what each is drawn over */
function todayOf(html: string) {
  const part = html.slice(html.indexOf('<div class="today-cards'), html.indexOf('</section>'));
  return {
    buttons: [...part.matchAll(/<button class="today-card (\w+)[^"]*"/g)].map((m) => m[1]),
    dailyArt: /<svg class="today-art daily-art" data-art="(\w+)"/.exec(part)?.[1],
    month: /<text class="art-band"[^>]*>(.*?)<\/text>/.exec(part)?.[1],
    day: /<text class="art-day" x="50"[^>]*>(.*?)<\/text>/.exec(part)?.[1],
    motif: /<svg class="today-art advent-motif" data-art="(\w+)"/.exec(part)?.[1],
    door: /<svg class="today-art advent-door-art" data-door="(\w+)"/.exec(part)?.[1],
    words: [...part.matchAll(/<span class="today-text"><strong[^>]*>(.*?)<\/strong><span[^>]*>(.*?)<\/span><\/span>/gs)].map((m) => [plain(m[1]), plain(m[2])])
  };
}

beforeEach(() => stores());
afterEach(() => {
  stores();
  Reflect.deleteProperty(globalThis.navigator ?? {}, 'mediaDevices');
});

describe('the menu’s parts', () => {
  it('are five, each a region named by its heading, in the order they are read: Today, Pick a level, sudokUI puzzles, Aim for a rating, Your own puzzle', () => {
    const html = menu('2026-12-15');
    const sections = [...html.matchAll(/<section class="new-section" aria-labelledby="([^"]+)">/g)].map((m) => m[1]);
    const headings = [...html.matchAll(/<h4 (?:class="new-heading" id|aria-labelledby)="([^"]+)">(.*?)<\/h4>/g)].map((m) => [
      m[1], plain(m[2].replace(/<small.*?<\/small>/, ''))
    ]);
    expect(headings.map((h) => h[1])).toEqual(['Today', 'Pick a level', 'sudokUI puzzles', 'Aim for a rating', 'Your own puzzle']);
    expect(sections).toEqual(headings.map((h) => h[0]));
    expect(new Set(sections).size).toBe(5);
    // and no part that is not a region under a heading
    expect(html.match(/<section\b/g)).toHaveLength(5);
  });

  it('every control in the order of the screen, top to bottom: the daily, the calendar, Surprise me, the seven levels, the S collection, the aim’s ⓘ, its lower and higher and Find a puzzle, the four tiles', () => {
    Object.defineProperty(globalThis.navigator, 'mediaDevices', { value: { getUserMedia: () => {} }, configurable: true });
    const html = menu('2026-12-15', { kept: true });
    const buttons = [...html.matchAll(/<button class="([\w -]+)"[^>]*>(.*?)<\/button>/g)].map((m) => [m[1].split(' ')[0], plain(m[2].replace(/<svg.*?<\/svg>/g, ''))]);
    expect(buttons.map((b) => b[0])).toEqual([
      'close-btn',
      'new-kept',
      'today-card',
      'today-card',
      'surprise-btn',
      ...Array(7).fill('level-row'),
      'logo-toggle',
      'aim-info',
      'aim-step',
      'aim-step',
      'aim-find',
      ...Array(4).fill('own-tile')
    ]);
    expect(buttons[1][1]).toBe('Back to your game in progress Kept as you left it when another game opened over it');
    expect(buttons[4][1]).toBe('🎲 Surprise me');
    // without a game kept aside, the daily is the first thing in the menu
    expect(menu('2026-12-15')).not.toContain('new-kept');
  });
});

describe('Today, through the season', () => {
  // a card says its name and one short line (the owner, December 2026: "you dont need all the text in the boxes either")
  const DAILY = ['Daily puzzle', 'The same board for everyone today'];
  const COLLECTION = ['sudokUI puzzles', '250 puzzles 50 per level'];
  const SOON = ['Advent calendar', 'Its doors open on 1 December'];
  const OPEN = ['Advent calendar', 'A door a day until Christmas Eve'];
  const ALL = ['Advent calendar', 'All 24 doors are open until 31 December'];

  it.each([
    // the last day with the S card beside the daily
    ['2026-10-31', null, { buttons: ['daily', 'collection'], month: 'OCT', day: '31', door: undefined, words: [DAILY, COLLECTION] }],
    // 1 November: the calendar is there, its first door locked, with the day it opens
    ['2026-11-01', 'soon', { buttons: ['daily', 'advent'], month: 'NOV', day: '1', door: 'soon', words: [DAILY, SOON] }],
    ['2026-11-30', 'soon', { buttons: ['daily', 'advent'], month: 'NOV', day: '30', door: 'soon', words: [DAILY, SOON] }],
    // 1 December: the doors open, and the button shows the day's
    ['2026-12-01', 'open', { buttons: ['daily', 'advent'], month: 'DEC', day: '1', door: '1', words: [DAILY, OPEN] }],
    ['2026-12-24', 'open', { buttons: ['daily', 'advent'], month: 'DEC', day: '24', door: '24', words: [DAILY, OPEN] }],
    // after the last door every door stays open to the year's end: no door is the day's
    ['2026-12-31', 'open', { buttons: ['daily', 'advent'], month: 'DEC', day: '31', door: 'all', words: [DAILY, ALL] }],
    // 1 January: the S card returns
    ['2027-01-01', null, { buttons: ['daily', 'collection'], month: 'JAN', day: '1', door: undefined, words: [DAILY, COLLECTION] }]
  ] as const)('%s', (date, offer, shown) => {
    expect(calendarOffer(date)).toBe(offer);
    const html = menu(date);
    const today = todayOf(html);
    expect(html.match(/\blogo-toggle\b/g)).toHaveLength(1);
    expect(html.indexOf('logo-toggle') < html.indexOf('level-rows')).toBe(!offer);
    expect({ buttons: today.buttons, month: today.month, day: today.day, door: today.door, words: today.words }).toEqual(shown);
    // the motif is the calendar's alone
    expect(today.motif === undefined).toBe(offer === null);
  });

  it('a card is its name and one short line, in Norwegian and Spanish too', async () => {
    const words = (date: string, lang: 'en' | 'nb' | 'es') => todayOf(menu(date, { settings: { lang } })).words;
    await tables('nb');
    expect(words('2026-12-15', 'nb')).toEqual([
      ['Dagens oppgave', 'Samme brett for alle i dag'],
      ['Julekalender', 'Én luke hver dag til julaften']
    ]);
    expect(words('2026-11-20', 'nb')[1]).toEqual(['Julekalender', 'Lukene åpner 1. desember']);
    await tables('es');
    expect(words('2026-12-15', 'es')).toEqual([
      ['Sudoku del día', 'El mismo tablero para todos hoy'],
      ['Calendario de adviento', 'Una casilla al día hasta Nochebuena']
    ]);
    expect(words('2026-11-20', 'es')[1]).toEqual(['Calendario de adviento', 'Sus casillas se abren el 1 de diciembre']);
    // one short line: the longest of them, in any language, is under forty letters
    for (const date of ['2026-12-15', '2026-11-20']) {
      for (const lang of ['en', 'nb', 'es'] as const) for (const [, line] of words(date, lang)) expect(line.length, line).toBeLessThan(40);
    }
  });

  it('a locked first door says the day it opens, 1 and the month, in the player’s language', async () => {
    const door = (html: string) => plain(/<svg class="today-art advent-door-art"[^>]*>(.*?)<\/svg>/.exec(html)![1]);
    expect(door(menu('2026-11-20'))).toBe('1 DEC');
    await tables('nb');
    expect(door(menu('2026-11-20', { settings: { lang: 'nb' } }))).toBe('1 DES');
    expect(todayOf(menu('2026-11-20', { settings: { lang: 'nb' } })).month).toBe('NOV');
    await tables('es');
    expect(door(menu('2026-11-20', { settings: { lang: 'es' } }))).toBe('1 DIC');
    expect(todayOf(menu('2026-12-15', { settings: { lang: 'es' } })).month).toBe('DIC');
  });
});

describe('the drawings', () => {
  it('a day chooses its drawing, the same at every opening, and the next day draws the next of the round', () => {
    expect(DAILY_ARTS).toEqual(['leaf', 'wall', 'pad']);
    expect(ADVENT_ARTS).toEqual(['firs', 'lights', 'flakes']);
    // pinned: these days draw these, now and in any later year of the app
    expect(['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'].map((d) => artOf(DAILY_ARTS, d))).toEqual(['leaf', 'wall', 'pad', 'leaf']);
    expect(['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'].map((d) => artOf(ADVENT_ARTS, d, 1))).toEqual(['lights', 'flakes', 'firs', 'lights']);
    // across a month's and a year's end as on any other night
    expect(['2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01'].map((d) => artOf(DAILY_ARTS, d))).toEqual(['leaf', 'wall', 'wall', 'pad']);
    // every drawing of each round comes up, and no day is left without one
    for (const [arts, shift] of [
      [DAILY_ARTS, 0],
      [ADVENT_ARTS, 1]
    ] as const) {
      const year = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
      const drawn = year.map((d) => artOf<string>(arts, d, shift));
      expect(new Set(drawn)).toEqual(new Set(arts));
      for (let i = 1; i < drawn.length; i++) expect(drawn[i], year[i]).not.toBe(drawn[i - 1]);
    }
    // a key that names no day still draws
    expect(artOf(DAILY_ARTS, 'no day')).toBe('leaf');
  });

  it('the menu wears the day’s drawings, and two openings on a day are the same picture', () => {
    for (const [date, daily, motif] of [
      ['2026-12-15', 'leaf', 'lights'],
      ['2026-12-16', 'wall', 'flakes'],
      ['2026-12-17', 'pad', 'firs']
    ]) {
      const first = menu(date);
      expect([todayOf(first).dailyArt, todayOf(first).motif], date).toEqual([daily, motif]);
      // (React's ids aside, which are the render's own)
      const drawings = (html: string) => [...html.matchAll(/<svg class="today-art.*?<\/svg>/g)].map((m) => m[0]);
      expect(drawings(menu(date))).toEqual(drawings(first));
      expect(drawings(first)).toHaveLength(3);
    }
  });

  it('are the app’s own inline drawings, for the eye only: no outside image, hidden from a screen reader', () => {
    const html = menu('2026-12-17');
    expect(html).not.toMatch(/<img\b|url\(|href=|xlink/);
    for (const svg of html.match(/<svg class="today-art[^>]*>/g)!) expect(svg).toMatch(/aria-hidden="true" focusable="false"/);
  });
});

/** the two lines under the list of levels, the part's foot */
const footOf = (html: string) => {
  const foot = /<\/ul><div class="new-foot">(.*?)<\/div><\/section>/.exec(html);
  if (!foot) throw new Error('no foot under the list of levels');
  return [...foot[1].matchAll(/<p class="new-note"[^>]*>(.*?)<\/p>/g)].map((m) => plain(m[1]));
};

describe('Pick a level', () => {
  /** a row's tag: whose the level is, the word the eye reads and what a screen reader is told */
  const TAG = '<span class="level-tag" data-by="(HoDoKu|sudokUI)"><span aria-hidden="true">(.*?)</span><span class="tag-said">(.*?)</span></span>';

  it('is one list of HoDoKu’s five levels, Beginner under Easy and Nightmare under Extreme, every level tagged with whose it is: HoDoKu on the five, sudokUI on the two', () => {
    const html = menu('2026-12-15');
    const list = html.slice(html.indexOf('<ul class="level-rows">'), html.indexOf('</ul><div class="new-foot">'));
    const top = list.split(/<li(?: class="has-own")?><button class="level-row" /).slice(1);
    const rowOf = (s: string) => {
      const m = new RegExp(`^data-level="(\\w+)"><span class="level-dot" aria-hidden="true"></span><span class="level-name"><strong>(.*?)</strong>${TAG}</span><span class="level-range">(.*?)</span><span class="level-line">(.*?)</span></button>`).exec(s);
      if (!m) throw new Error(`a row not drawn as expected: ${s.slice(0, 200)}`);
      // one tag a row, and the word in it is whose the level is
      expect(m[4], m[1]).toBe(m[3]);
      return { level: m[1], name: m[2], tag: m[4], said: m[5], range: m[6], line: plain(m[7]) };
    };
    const rows = top.map((s) => {
      const nested = s.split('<ul><li><button class="level-row nested" ').slice(1);
      return { ...rowOf(s), under: nested.map(rowOf) };
    });
    // the two tags: one shape (one class), told apart by the word, and a screen reader hears what the word means there
    const HODOKU = { tag: 'HoDoKu', said: 'HoDoKu’s level' };
    const OWN = { tag: 'sudokUI', said: 'sudokUI’s own range' };
    expect(rows).toEqual([
      {
        level: 'Easy',
        name: 'Easy',
        ...HODOKU,
        range: 'up to 800',
        line: 'Relaxed: singles only',
        under: [{ level: 'Beginner', name: 'Beginner', ...OWN, range: 'up to 400', line: 'Shown as Easy · full houses and easy singles' }]
      },
      { level: 'Medium', name: 'Medium', ...HODOKU, range: 'up to 1000', line: 'Pencil marks help: locked candidates and subsets', under: [] },
      { level: 'Hard', name: 'Hard', ...HODOKU, range: 'up to 1600', line: 'One trick or several: fish, wings, kites and unique rectangles', under: [] },
      { level: 'Unfair', name: 'Unfair', ...HODOKU, range: 'up to 1800', line: 'Expert: chains, ALS and finned fish', under: [] },
      {
        level: 'Extreme',
        name: 'Extreme',
        ...HODOKU,
        range: 'no limit',
        line: 'Expert and long: forcing chains, forcing nets or a total above 1800',
        under: [{ level: 'Nightmare', name: 'Nightmare', ...OWN, range: 'above 3000', line: 'Shown as Extreme · no specific technique required' }]
      }
    ]);
    // seven rows, seven tags, and no row without one
    expect(list.match(/class="level-tag"/g)).toHaveLength(7);
    // the levels that hold a range of sudokUI's own are the two joined to it
    expect([...list.matchAll(/<li class="has-own"><button class="level-row" data-level="(\w+)"/g)].map((m) => m[1])).toEqual(['Easy', 'Extreme']);
    // and under the list the part's foot, two lines: what the tags leave unsaid, where sudokUI's two ranges lie, and what Surprise me does
    expect(footOf(html)).toEqual(['Beginner and Nightmare are sudokUI’s own ranges inside HoDoKu’s Easy and Extreme', 'Surprise me: any level, kept secret']);
  });

  it('a row is read out whole: its name, whose level it is in words, its range and its line, in the player’s language', async () => {
    const read = (html: string, level: string) => plain(new RegExp(`<button class="level-row[^"]*" data-level="${level}">(.*?)</button>`).exec(html)![1].replace(/<span aria-hidden="true">.*?<\/span>/g, ''));
    const en = menu('2026-12-15');
    expect(read(en, 'Easy')).toBe('Easy HoDoKu’s level up to 800 Relaxed: singles only');
    expect(read(en, 'Nightmare')).toBe('Nightmare sudokUI’s own range above 3000 Shown as Extreme · no specific technique required');
    await tables('nb');
    const nb = menu('2026-12-15', { settings: { lang: 'nb' } });
    expect(read(nb, 'Hard')).toContain('Vanskelig HoDoKus nivå opptil 1600');
    expect(read(nb, 'Beginner')).toContain('Nybegynner sudokUIs eget område opptil 400');
    expect(footOf(nb)).toEqual(['Nybegynner og Mareritt er sudokUIs egne områder innenfor HoDoKus Lett og Ekstrem', 'Overrask meg: et hemmelig nivå']);
    await tables('es');
    const es = menu('2026-12-15', { settings: { lang: 'es' } });
    expect(read(es, 'Unfair')).toContain('Injusto nivel de HoDoKu hasta 1800');
    expect(read(es, 'Nightmare')).toContain('Pesadilla rango propio de sudokUI más de 3000');
    expect(footOf(es)).toEqual(['Principiante y Pesadilla son rangos propios de sudokUI dentro de los niveles Fácil y Extremo de HoDoKu', 'Sorpréndeme: un nivel secreto']);
    // the word in the tag is a name, the same in every language
    for (const html of [en, nb, es]) expect([...html.matchAll(/<span class="level-tag" data-by="\w+"><span aria-hidden="true">(.*?)<\/span>/g)].map((m) => m[1])).toEqual(['HoDoKu', 'sudokUI', 'HoDoKu', 'HoDoKu', 'HoDoKu', 'HoDoKu', 'sudokUI']);
  });

  it("a player without uniqueness is told what a Hard puzzle is, the same as everyone: the puzzles are the same for every player (the owner's decision of 19 December 2026)", () => {
    const hard = (html: string) => plain(/data-level="Hard">.*?<span class="level-line">(.*?)<\/span>/.exec(html)![1]);
    expect(hard(menu('2026-12-15', { settings: { useUniqueness: false } }))).toBe(hard(menu('2026-12-15')));
    expect(hard(menu('2026-12-15', { settings: { useUniqueness: false } }))).toContain('unique rectangles');
  });

  it('Surprise me stands in the heading’s row above the scale and list. Its brief description comes last and is read with the button', () => {
    const html = menu('2026-12-15');
    // Only the scale belongs between the heading and the list.
    const row = /<div class="new-heading-row"><h4 class="new-heading" id="[^"]+">Pick a level<\/h4><button class="surprise-btn" aria-describedby="([^"]+)">(.*?)<\/button><\/div><p class="new-note level-scale">All ranges use HoDoKu points\.<\/p><ul class="level-rows">/.exec(html);
    expect(row).not.toBeNull();
    expect(plain(row![2])).toBe('🎲 Surprise me');
    // what it does, and no more: any level, kept secret
    const line = 'Surprise me: any level, kept secret';
    expect(footOf(html)[1]).toBe(line);
    expect(plain(new RegExp(`<p class="new-note" id="${row![1]}">(.*?)</p>`).exec(html)![1])).toBe(line);
    // the line is in the foot once, and nowhere over the list
    expect(html.match(/kept secret/g)).toHaveLength(1);
    expect(html.indexOf('kept secret')).toBeGreaterThan(html.indexOf('</ul><div class="new-foot">'));
  });

  it('how to see a secret level is told where the secret is met: first of all in the menu, while the game on the board keeps its level secret', async () => {
    const note = (html: string) => /<p class="new-note new-secret">(.*?)<\/p>/.exec(html)?.[1];
    // no such game: no such line, and nothing of Settings in the menu
    const without = menu('2026-12-15');
    expect(note(without)).toBeUndefined();
    expect(without).not.toContain('Hide difficulty while playing');
    const html = menu('2026-12-15', { secret: true });
    expect(plain(note(html)!)).toBe('This game’s level is secret. Switch off "Hide difficulty while playing" in Settings to see it');
    // over every part: the first thing read after the dialog's title
    expect(html.indexOf('new-secret')).toBeLessThan(html.indexOf('<section'));
    expect(html.match(/<section\b/g)).toHaveLength(5);
    await tables('nb');
    const nb = note(menu('2026-12-15', { secret: true, settings: { lang: 'nb' } }))!;
    // its long word may break at its syllables on a narrow phone
    expect(nb).toContain('vanske­lig­hets­graden');
    expect(plain(nb).split('­').join('')).toBe('Nivået på dette spillet er hemmelig. Slå av «Skjul vanskelighetsgraden under spillet» i Innstillinger for å se det');
    await tables('es');
    expect(plain(note(menu('2026-12-15', { secret: true, settings: { lang: 'es' } }))!)).toBe('El nivel de esta partida es secreto. Desactiva «Ocultar la dificultad durante la partida» en Ajustes para verlo');
  });

  it('in Norwegian and Spanish the aim’s heading may break its long word at its syllables for the eye, in a box of its own, and the part is named by its plain words', async () => {
    await tables('nb');
    const html = menu('2026-12-15', { settings: { lang: 'nb' } });
    // the aim's heading has the long word too: broken at its syllables for the eye, and the part named by its plain words
    expect([...html.matchAll(/<h4 class="new-heading" id="[^"]+">(.*?)<\/h4>/g)].map((m) => m[1])).toEqual(['I dag', 'Velg et nivå', 'Sikt mot en <span class="lw">vanske­lig­hets­grad</span>', 'Din egen oppgave']);
    expect(html).toContain('<section class="new-section" aria-label="Sikt mot en vanskelighetsgrad">');
    expect(html.match(/<section class="new-section" aria-labelledby=/g)).toHaveLength(4);
    await tables('es');
    const es = menu('2026-12-15', { settings: { lang: 'es' } });
    expect([...es.matchAll(/<h4 class="new-heading" id="[^"]+">(.*?)<\/h4>/g)].map((m) => m[1])).toEqual(['Hoy', 'Elige un nivel', 'Apunta a una <span class="lw">di­fi­cul­tad</span>', 'Tu propio sudoku']);
    // (Spanish "dificultad" is a hair wider than the heading's room beside the ⓘ on a zoomed phone, in a wide typeface: the same there)
    expect(es).toContain('<section class="new-section" aria-label="Apunta a una dificultad">');
    expect(es.match(/<section class="new-section" aria-labelledby=/g)).toHaveLength(4);
    // and in English, whose heading has no such word, the part is named by its heading
    const en = menu('2026-12-15');
    expect([...en.matchAll(/<h4 class="new-heading" id="[^"]+">(.*?)<\/h4>/g)].map((m) => m[1])).toEqual(['Today', 'Pick a level', 'Aim for a rating', 'Your own puzzle']);
    expect(en.match(/<section class="new-section" aria-labelledby=/g)).toHaveLength(5);
  });
});

describe('Aim for a rating, as it is drawn', () => {
  it('its six chips are a radio group, Any first, each a dot and a name standing alike: Any’s dot without a level’s colour', () => {
    const html = menu('2026-12-15');
    const group = /<div class="aim-levels" data-columns="3" role="radiogroup" aria-label="Level">(.*?)<\/div><div class="aim-set">/.exec(html);
    expect(group).not.toBeNull();
    const chips = [...group![1].matchAll(/<label class="aim-chip"( data-level="(\w+)")?><input type="radio" name="[^"]+"( checked="")?\/><span class="aim-chip-face"><i class="level-dot" aria-hidden="true"><\/i><span class="aim-chip-name">(.*?)<\/span><\/span><\/label>/g)];
    expect(chips.map((m) => [m[2], m[4], !!m[3]])).toEqual([
      [undefined, 'Any', true],
      ['Easy', 'Easy', false],
      ['Medium', 'Medium', false],
      ['Hard', 'Hard', false],
      ['Unfair', 'Unfair', false],
      ['Extreme', 'Extreme', false]
    ]);
    // and nothing in the group but its six chips
    expect(group![1].match(/<label/g)).toHaveLength(6);
  });

  it('the chart behind the ⓘ is not drawn until it is asked for, and the ⓘ says so', () => {
    const html = menu('2026-12-15');
    expect(html).toMatch(/<button class="aim-info" aria-label="Where each level’s ratings lie" aria-expanded="false" aria-controls="[^"]+">/);
    expect(html).not.toContain('aim-chart');
  });
});

describe('Your own puzzle', () => {
  const tilesOf = (html: string) => {
    const part = html.slice(html.indexOf('<div class="own-tiles"'));
    return {
      count: /^<div class="own-tiles" data-tiles="(\d)">/.exec(part)?.[1],
      // a tile, whole: its icon, its name, and nothing after the name
      tiles: [...part.matchAll(/<button class="own-tile"[^>]*><svg class="own-icon"[^>]*aria-hidden="true" focusable="false">.*?<\/svg><strong>(.*?)<\/strong><\/button>/g)].map((m) => m[1]),
      buttons: part.match(/<button class="own-tile"/g)?.length
    };
  };

  it('is four tiles, each a drawn icon and its name and no more, where the device has a camera to offer', async () => {
    Object.defineProperty(globalThis.navigator, 'mediaDevices', { value: { getUserMedia: () => {} }, configurable: true });
    expect(tilesOf(menu('2026-12-15'))).toEqual({ count: '4', tiles: ['Type it in', 'Paste', 'Photo or file', 'Camera'], buttons: 4 });
    await tables('nb');
    expect(tilesOf(menu('2026-12-15', { settings: { lang: 'nb' } })).tiles).toEqual(['Skriv den inn', 'Lim inn', 'Bilde eller fil', 'Kamera']);
    await tables('es');
    expect(tilesOf(menu('2026-12-15', { settings: { lang: 'es' } })).tiles).toEqual(['Escribirlo', 'Pegar', 'Foto o archivo', 'Cámara']);
  });

  it('and three where there is none: the camera’s tile is left out, as the Import dialog leaves its button out', () => {
    const three = tilesOf(menu('2026-12-15'));
    expect(three.count).toBe('3');
    expect(three.tiles).toEqual(['Type it in', 'Paste', 'Photo or file']);
    expect(three.buttons).toBe(3);
  });

  it('says once, under the tiles, what becomes of a puzzle brought in, checked for exactly one solution and rated, and what a photo must show', async () => {
    const note = (html: string) => plain(html.slice(html.lastIndexOf('<p class="new-note">')));
    const html = menu('2026-12-15');
    expect(note(html)).toBe('sudokUI checks that your puzzle has exactly one solution and rates it before you play. A photo must show a printed puzzle');
    await tables('nb');
    expect(note(menu('2026-12-15', { settings: { lang: 'nb' } }))).toBe('sudokUI sjekker at oppgaven din har nøyaktig én løsning, og vurderer den før du spiller. Et bilde må vise en trykt oppgave');
    await tables('es');
    expect(note(menu('2026-12-15', { settings: { lang: 'es' } }))).toBe(
      'sudokUI comprueba que tu sudoku tiene exactamente una solución y calcula su dificultad antes de que juegues. Una foto debe mostrar un sudoku impreso'
    );
    // one box for the file, the tile its button
    expect(html.match(/<input type="file" accept="image\/\*" hidden=""\/>/g)).toHaveLength(1);
  });
});

describe('Surprise me keeps the level secret, for that game only', () => {
  const start = () => useGame.getState().startGame(EASY, 196, 'Easy');
  const info = () => useGame.getState().info!;
  const hideSwitch = () => {
    Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
    Object.assign(useGame.getInitialState() as unknown as Record<string, unknown>, useGame.getState());
    const html = renderToStaticMarkup(createElement(SettingsDialog, { onClose: () => {}, onWhy: () => {}, onFeedback: () => {} }));
    const row = html.slice(html.indexOf('Hide difficulty while playing'));
    return /^.*?<button role="switch"[^>]*aria-checked="(true|false)"/.exec(row)![1] === 'true';
  };

  it('by a mark of the game’s own: the setting stays as the player left it, and everything that hides the difficulty reads the two as one', () => {
    start();
    expect(info().secret).toBeUndefined();
    expect(ratingHiddenNow()).toBe(false);
    expect(hideSwitch()).toBe(false);
    useGame.getState().keepSecret();
    expect(info().secret).toBe(true);
    expect(useSettings.getState().hideRating).toBe(false);
    expect(ratingHiddenNow()).toBe(true);
    // the one rule: the setting, or the mark
    expect([ratingHidden(false, null), ratingHidden(false, {}), ratingHidden(false, { secret: true }), ratingHidden(true, {}), ratingHidden(true, { secret: true })]).toEqual([false, false, true, true, true]);
    // in Settings the switch shows as on
    expect(hideSwitch()).toBe(true);
  });

  it('the mark is saved with the game, so a reload keeps the secret, and Restart keeps it too', () => {
    start();
    useGame.getState().keepSecret();
    const saved = JSON.parse(JSON.stringify(useGame.persist.getOptions().partialize!(useGame.getState()))) as { info: { secret?: boolean } };
    expect(saved.info.secret).toBe(true);
    useGame.getState().restart();
    expect(info().secret).toBe(true);
    expect(info().puzzle).toBe(EASY);
  });

  it('the help’s legend does not tell the level of a marked game, and tells it once the game is solved', () => {
    const level = () => {
      Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
      Object.assign(useGame.getInitialState() as unknown as Record<string, unknown>, useGame.getState());
      const html = renderToStaticMarkup(createElement(InfoDialog, { onClose: () => {}, onLearn: () => {}, onFeedback: () => {} }));
      return /<span class="copy-meta">(.*?)<\/span><\/span>/.exec(html)![1];
    };
    start();
    expect(level()).toContain('196');
    useGame.getState().keepSecret();
    expect(level()).toContain('🎲 hidden');
    expect(level()).not.toContain('196');
    useGame.setState({ won: true });
    expect(level()).toContain('196');
  });

  it('switching the setting off reveals this game and leaves the setting off; the next game shows its rating as usual', () => {
    start();
    useGame.getState().keepSecret();
    useGame.getState().revealRating();
    expect('secret' in info()).toBe(false);
    expect(useSettings.getState().hideRating).toBe(false);
    expect(ratingHiddenNow()).toBe(false);
    // a mark put on one game is not on the next, however it starts
    useGame.getState().keepSecret();
    start();
    expect(info().secret).toBeUndefined();
    expect(ratingHiddenNow()).toBe(false);
    // and revealing a game that keeps no secret changes nothing
    const before = info();
    useGame.getState().revealRating();
    expect(info()).toBe(before);
  });

  it('a player whose own setting is on keeps it: the difficulty stays hidden on the next game too', () => {
    useSettings.setState({ hideRating: true });
    start();
    useGame.getState().keepSecret();
    expect(ratingHiddenNow()).toBe(true);
    start();
    expect(info().secret).toBeUndefined();
    expect(ratingHiddenNow()).toBe(true);
  });

  it('is counted as any new game is: the mark makes no kind of its own', () => {
    start();
    const plainKind = kindOf(info());
    useGame.getState().keepSecret();
    expect(kindOf(info())).toBe(plainKind);
    expect(plainKind).toBe('new');
  });
});
