/**
 * Learn as it is drawn, in a real browser (src/ui/HubTabs.tsx,
 * src/ui/Practice.tsx, src/ui/Learn.tsx; docs/learn.md): by the New game
 * menu's hand, whose properties its two dialogs take.
 *
 * - the top: the switch between Practice and Theory and Theory's five
 *   pages are two kinds of row; no tab's name takes two lines and the
 *   chosen tab is in sight, on a phone in English, Norwegian and Spanish;
 *   no tab changes its size when chosen; and the top keeps its place from
 *   tab to tab, from part to part, and under a search that finds nothing;
 * - the measures: a heading, a box, a row and a card are the menu's own
 *   (read from the menu, open in the same browser), the spaces are the
 *   hand's, the text has its three sizes;
 * - Practice shows more rows on the first screen of a small phone than it
 *   did under its paragraph (four before, five now);
 * - the families are one row, and never more than two;
 * - targets a finger high; nothing sideways at 320 px and on a phone
 *   zoomed to 200% (160 px), on every tab, in the five languages;
 * - the reading pages keep one rhythm and a comfortable measure on a wide
 *   window; the inks pass AA in every look.
 *
 * Run with `npm run test:e2e` after `npm run build`.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { gameOnBoard } from './ready';

type Lang = 'en' | 'nb' | 'es' | 'de' | 'fr';
const LANGS: Lang[] = ['en', 'nb', 'es', 'de', 'fr'];
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const ROOT: Record<Lang, string> = { en: '/', nb: '/nb/', es: '/es/', de: '/de/', fr: '/fr/' };
const LEARN: Record<Lang, string> = { en: 'Learn', nb: 'Lær', es: 'Aprender', de: 'Lernen', fr: 'Apprendre' };
/** the search's hint, which is the guide's own text: Norwegian and Spanish arrive after the dialog */
const SEARCH: Record<Lang, string> = { en: 'Search 82 techniques', nb: 'Søk blant 82 teknikker', es: 'Buscar entre 82 técnicas', de: '82 Techniken durchsuchen', fr: 'Rechercher parmi 82 techniques' };
const PAGES = ['techniques', 'intuition', 'method', 'glossary', 'rating'] as const;

/** a player with a record: a tag on some rows (`big`: one with counts of four and three figures), the way to the record at the top */
const withRecord = (page: Page, big = false) =>
  page.addInitScript((big) => {
    if (localStorage.getItem('sudokui-stats-v1')) return;
    const stat = (unaided: number, hinted: number) => ({ unaided, hinted, lastUsed: '2026-11-30' });
    const band = { solves: 128, unassisted: 100, bestMs: 3_599_000, totalMs: 128 * 3_599_000 };
    localStorage.setItem(
      'sudokui-stats-v1',
      JSON.stringify({
        state: {
          techs: { NAKED_SINGLE: stat(40, 0), HIDDEN_SINGLE: big ? stat(1234, 567) : stat(3, 1), LOCKED_CANDIDATES_1: stat(2, 1), X_WING: stat(2, 1), XY_WING: stat(0, 2) },
          game: { unaided: {}, hinted: {}, errors: 0, beyond: 0 },
          bands: { Easy: band, Medium: band, Hard: band },
          dailyDays: ['2026-11-30', '2026-11-29']
        },
        version: 0
      })
    );
  }, big);

async function game(page: Page, lang: Lang = 'en', theme?: string) {
  await page.addInitScript((theme) => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (theme && !localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme, themePicked: true }, version: 2 }));
  }, theme);
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.goto(`${ROOT[lang]}#p=${EASY}`);
  await gameOnBoard(page, EASY);
}

/** Learn from the menu row: Practice */
async function practice(page: Page, lang: Lang = 'en') {
  await page.locator('.menu-row button').nth(1).click();
  const dialog = page.getByRole('dialog', { name: LEARN[lang] });
  await expect(dialog.locator('.practice-row').first()).toBeVisible();
  return dialog;
}

/** over to Theory, its texts arrived in the page's language */
async function theory(page: Page, dialog: Locator, lang: Lang = 'en') {
  await dialog.locator('.hub-tabs [role=tab]').nth(1).click();
  await expect(dialog.locator('.learn-search')).toHaveAttribute('placeholder', SEARCH[lang]);
}

const tab = (dialog: Locator, k: number) => dialog.locator('.learn-tabs [role=tab]').nth(k);

/** where an element stands, to half a pixel */
const place = (target: Locator) =>
  target.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return [r.left, r.top, r.width, r.height].map((n) => Math.round(n * 2) / 2);
  });

/** the top's parts, each where it stands */
const top = async (dialog: Locator) => ({
  dialog: await place(dialog),
  title: await place(dialog.locator('.modal-head')),
  hub: await place(dialog.locator('.hub-tabs')),
  halves: [await place(dialog.locator('.hub-tabs [role=tab]').nth(0)), await place(dialog.locator('.hub-tabs [role=tab]').nth(1))]
});

/** the lines an element's words stand on */
const lines = (target: Locator) =>
  target.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return new Set([...range.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size;
  });

/** what of the dialog reaches past its sides (the rows that scroll sideways hold their own, and what is spoken and not seen takes no room) */
const sideways = (dialog: Locator) =>
  dialog.evaluate((m) => {
    const out: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth) out.push(`the page is ${document.documentElement.scrollWidth - window.innerWidth} px too wide`);
    if (m.scrollWidth > m.clientWidth + 1) out.push(`the dialog is ${m.scrollWidth - m.clientWidth} px too wide`);
    const box = m.getBoundingClientRect();
    const pad = getComputedStyle(m);
    const left = box.left + parseFloat(pad.paddingLeft);
    const right = box.left + m.clientLeft + m.clientWidth - parseFloat(pad.paddingRight);
    for (const el of m.querySelectorAll<HTMLElement>('*')) {
      if (el.closest('.learn-tabs, .learn-chips, .modal-head, .practice-words, thead, svg, .term-peek') && !el.matches('.learn-tabs, .learn-chips')) continue;
      if (el.matches('.learn-link') && el.closest('.practice-name')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.right > right + 0.5 || r.left < left - 0.5) out.push(`${el.tagName.toLowerCase()}.${el.className} "${(el.textContent ?? '').trim().slice(0, 30)}" by ${Math.round(Math.max(r.right - right, left - r.left))} px`);
    }
    return out.slice(0, 12);
  });

for (const { width, height } of [
  { width: 360, height: 640 },
  { width: 412, height: 839 }
]) {
  for (const lang of LANGS) {
    test.describe(`the top at ${width} by ${height}, ${lang}`, () => {
      test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

      test('no tab’s name takes two lines, the chosen tab is in sight, no tab changes its size when chosen, and the top keeps its place from tab to tab and from part to part', async ({ page }) => {
        await game(page, lang);
        const dialog = await practice(page, lang);
        const inPractice = await top(dialog);
        // the switch: two halves from edge to edge, each a finger high, its name on one line
        for (const k of [0, 1]) expect(await lines(dialog.locator('.hub-tabs [role=tab]').nth(k)), `half ${k + 1}`).toBe(1);
        expect(inPractice.halves[0][3]).toBe(inPractice.halves[1][3]);
        expect(inPractice.halves[0][2]).toBe(inPractice.halves[1][2]);
        await theory(page, dialog, lang);
        const rule = dialog.locator('.learn-tabs-rule');
        const row = dialog.locator('.learn-tabs');
        const ruleAt = await place(rule);
        // the two rows are two kinds: the switch a box, the pages a line of words on a rule, with no box
        expect(await dialog.locator('.hub-tabs').evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe('1px');
        expect(await row.evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe('0px');
        expect(await rule.evaluate((e) => `${getComputedStyle(e).borderBottomWidth} ${getComputedStyle(e).borderTopWidth}`)).toBe('1px 0px');
        const sizes = async () => Promise.all(PAGES.map((_, k) => place(tab(dialog, k)).then((p) => [p[2], p[3]])));
        const before = await sizes();
        for (const [k, name] of PAGES.entries()) {
          await tab(dialog, k).click();
          await expect(tab(dialog, k)).toHaveAttribute('aria-selected', 'true');
          // every name on one line, in a row a finger high
          for (const j of PAGES.keys()) expect(await lines(tab(dialog, j)), `${name}: tab ${j + 1}`).toBe(1);
          expect(await sizes(), `${name}: the tabs' sizes`).toEqual(before);
          for (const size of before) expect(size[1]).toBe(44);
          // the chosen tab whole inside the row
          const [chosen, frame] = [await place(tab(dialog, k)), await place(row)];
          expect(chosen[0], `${name}: its left`).toBeGreaterThanOrEqual(frame[0]);
          // (to the half pixel a place is read to)
          expect(chosen[0] + chosen[2], `${name}: its right`).toBeLessThanOrEqual(frame[0] + frame[2] + 0.5);
          // and the row says where more tabs wait
          const more = await row.evaluate((r) => ({ at: r.dataset.more, left: r.scrollLeft > 1, right: r.scrollLeft < r.scrollWidth - r.clientWidth - 1 }));
          expect(more.at, name).toBe([more.left && 'start', more.right && 'end'].filter(Boolean).join(' '));
          // the top where it was, in Practice and on every page
          expect(await top(dialog), name).toEqual(inPractice);
          expect(await place(rule), name).toEqual(ruleAt);
        }
        // a search that finds nothing leaves the top where it is
        await tab(dialog, 0).click();
        await dialog.locator('.learn-search').fill('zzzz');
        await expect(dialog.locator('.learn-tech')).toHaveCount(0);
        expect(await top(dialog)).toEqual(inPractice);
        expect(await place(rule)).toEqual(ruleAt);
        // and back in Practice
        await dialog.locator('.hub-tabs [role=tab]').nth(0).click();
        await expect(dialog.locator('.practice-row').first()).toBeVisible();
        expect(await top(dialog)).toEqual(inPractice);
      });
    });
  }
}

test.describe('the top, as the texts arrive', () => {
  test.use({ viewport: { width: 412, height: 839 }, hasTouch: true, isMobile: true });

  test('Norwegian: the top stands where it stood before the guide’s Norwegian came', async ({ page }) => {
    await game(page, 'nb');
    const dialog = await practice(page, 'nb');
    const inPractice = await top(dialog);
    await dialog.locator('.hub-tabs [role=tab]').nth(1).click();
    await expect(dialog.locator('.learn-tabs')).toBeVisible();
    const early = { top: await top(dialog), rule: await place(dialog.locator('.learn-tabs-rule')) };
    await expect(dialog.locator('.learn-search')).toHaveAttribute('placeholder', SEARCH.nb);
    expect(early.top).toEqual(inPractice);
    expect({ top: await top(dialog), rule: await place(dialog.locator('.learn-tabs-rule')) }).toEqual(early);
  });
});

/** what the hand's look of an element is: the styles the menu and Learn must share */
const look = (target: Locator, props: string[]) => target.evaluate((el, props) => Object.fromEntries(props.map((p) => [p, getComputedStyle(el).getPropertyValue(p)])), props);

const HAND = ['--gap-1', '--gap-2', '--gap-3', '--gap-4', '--gap-5', '--size-label', '--size-line', '--size-name', '--box-radius', '--box-edge'];
const HEADING = ['font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-transform', 'color', 'padding-top', 'padding-bottom', 'margin-bottom', 'height'];
const BOX = ['border-top-width', 'border-top-style', 'border-top-color', 'border-top-left-radius', 'border-bottom-right-radius', 'background-color'];
const NAME = ['font-size', 'font-weight', 'line-height'];
const LINE = ['font-size', 'line-height', 'color'];

for (const width of [412, 1280]) {
  test.describe(`the measures at ${width} px`, () => {
    test.use(width === 1280 ? { viewport: { width, height: 800 } } : { viewport: { width, height: 839 }, hasTouch: true, isMobile: true });

    test('a heading, a box, a row and a card are the New game menu’s, the spaces the hand’s, the text in its three sizes', async ({ page }) => {
      await withRecord(page);
      await game(page, 'en', 'light');
      // the menu's own, read from the menu
      await page.locator('.menu-row button').nth(0).click();
      const menu = page.locator('.modal.new-dialog');
      await expect(menu.locator('.level-rows')).toBeVisible();
      const theirs = {
        hand: await look(menu, HAND),
        heading: await look(menu.locator('.new-heading').first(), HEADING),
        box: await look(menu.locator('.level-rows'), BOX),
        row: await look(menu.locator('.level-row').first(), ['padding-top', 'padding-bottom', 'padding-left', 'padding-right']),
        name: await look(menu.locator('.level-name strong').first(), NAME),
        line: await look(menu.locator('.level-line').first(), LINE),
        between: await look(menu.locator('.level-rows > li').nth(1), ['border-top-width', 'border-top-style', 'border-top-color']),
        tag: await look(menu.locator('.level-tag').first(), ['font-size', 'font-weight', 'line-height', 'border-top-width', 'border-top-color', 'border-top-left-radius', 'color']),
        note: await look(menu.locator('.new-note').first(), ['font-size', 'line-height', 'color'])
      };
      expect(theirs.hand).toEqual({ '--gap-1': '4px', '--gap-2': '8px', '--gap-3': '12px', '--gap-4': '16px', '--gap-5': '24px', '--size-label': '11px', '--size-line': '13px', '--size-name': '15px', '--box-radius': '12px', '--box-edge': theirs.hand['--box-edge'] });
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();

      // Practice
      const dialog = await practice(page);
      expect(await look(dialog, HAND)).toEqual(theirs.hand);
      const section = dialog.locator('.practice-section').first();
      expect(await look(section.locator('h4'), HEADING)).toEqual(theirs.heading);
      expect(await look(section.locator('.practice-rows'), BOX)).toEqual(theirs.box);
      expect(await look(dialog.locator('.practice-unlisted'), BOX)).toEqual(theirs.box);
      expect(await look(dialog.locator('.hub-tabs'), BOX)).toEqual(theirs.box);
      const row = section.locator('.practice-row').nth(1);
      expect(await look(row, ['padding-top', 'padding-bottom', 'padding-left', 'padding-right'])).toEqual(theirs.row);
      expect(await look(row.locator('.practice-name .learn-link'), NAME)).toEqual(theirs.name);
      expect(await look(row.locator('.practice-freq'), LINE)).toEqual(theirs.line);
      expect(await look(section.locator('.practice-row').nth(1), ['border-top-width', 'border-top-style', 'border-top-color'])).toEqual(theirs.between);
      expect(await look(row.locator('.practice-play'), Object.keys(theirs.tag))).toEqual(theirs.tag);
      expect(await look(dialog.locator('.new-note').first(), Object.keys(theirs.note))).toEqual(theirs.note);
      // the level's dot, in the level's colour as the menu's levels have it, and a row as high as its words
      const spaces = await dialog.evaluate((m) => {
        const r = (el: Element) => el.getBoundingClientRect();
        const round = (n: number) => Math.round(n * 2) / 2;
        const sections = [...m.querySelectorAll('.practice-section')];
        const [h0, h1] = sections.map((s) => r(s.querySelector('h4')!));
        const [b0, b1] = sections.map((s) => r(s.querySelector('.practice-rows')!));
        // (a row's own height, without the hair's line between two rows)
        const rows = [...sections[0].querySelectorAll('.practice-row')].map((q) => ({ height: q.clientHeight }));
        const hub = r(m.querySelector('.hub-tabs')!);
        const dot = sections[0].querySelector('.level-dot')!;
        const jump = m.querySelector('.practice-jump');
        const fold = r(m.querySelector('.practice-unlisted')!);
        const foot = r([...m.querySelectorAll('.practice-section ~ .new-foot')][0]);
        const last = r(sections[sections.length - 1].querySelector('.practice-rows')!);
        const pad = parseFloat(getComputedStyle(m).paddingLeft);
        const left = r(m).left + m.clientLeft + pad;
        return {
          underHub: round(h0.top - (jump ? r(jump).bottom : hub.bottom)),
          heading: round(h0.height),
          underHeading: [round(b0.top - h0.bottom), round(b1.top - h1.bottom)],
          parts: [round(h1.top - b0.bottom), round(fold.top - foot.bottom)],
          note: round(foot.top - last.bottom),
          rows: [...new Set(rows.map((q) => round(q.height)))],
          lefts: [...new Set([hub.left, h0.left, b0.left, fold.left, foot.left].map((x) => round(x - left)))],
          rights: [...new Set([hub.right, b0.right, fold.right].map((x) => round(x - hub.right)))],
          dot: `${getComputedStyle(dot).width} ${getComputedStyle(dot).borderRadius}`,
          dotInk: getComputedStyle(dot).backgroundColor
        };
      });
      expect(spaces).toEqual({
        // (with a record: the way to it stands under the switch, 8 px over the first heading's row)
        underHub: 8,
        heading: 32,
        underHeading: [8, 8],
        parts: [24, 24],
        note: 8,
        rows: [58],
        lefts: [0],
        rights: [0],
        dot: '10px 50%',
        dotInk: 'rgb(60, 154, 70)'
      });

      // the record's table, in You over it
      await dialog.locator('.practice-jump button').click();
      const you = page.locator('.you-dialog');
      expect(await look(you, HAND)).toEqual(theirs.hand);
      expect(await look(you.locator('.practice-record'), BOX)).toEqual(theirs.box);
      await you.locator('.close-btn').click();

      // Theory: the cards
      await theory(page, dialog);
      const card = dialog.locator('.learn-tech').first();
      expect(await look(card, BOX)).toEqual(theirs.box);
      expect(await look(card.locator('summary'), ['padding-top', 'padding-bottom', 'padding-left', 'padding-right'])).toEqual(theirs.row);
      expect(await look(card.locator('.learn-name'), NAME)).toEqual(theirs.name);
      expect(await look(card.locator('.learn-what'), ['font-size'])).toEqual({ 'font-size': '13px' });
      expect(await look(dialog.locator('.learn-group h4').first(), HEADING)).toEqual(theirs.heading);
      expect(await look(card.locator('.learn-score'), ['font-size', 'font-weight', 'line-height', 'border-top-width', 'border-top-color', 'border-top-left-radius', 'color'])).toEqual(theirs.tag);
      expect(await look(card.locator('.level-badge'), ['font-size', 'line-height'])).toEqual({ 'font-size': '11px', 'line-height': '16px' });
      const cards = await dialog.evaluate((m) => {
        const r = (el: Element) => el.getBoundingClientRect();
        const round = (n: number) => Math.round(n * 2) / 2;
        const all = [...m.querySelectorAll('.learn-tech')];
        const group = m.querySelector('.learn-group')!;
        const inGroup = [...group.querySelectorAll('.learn-tech')].map(r);
        const groups = [...m.querySelectorAll('.learn-group')];
        return {
          count: all.length,
          // the level's tag and the score, each at one right edge in every card
          levels: [...new Set(all.map((c) => round(r(c).right - r(c.querySelector('.level-badge')!).right)))],
          scores: [...new Set(all.map((c) => round(r(c).right - r(c.querySelector('.learn-score')!).right)))],
          scoresFit: all.every(c => {
            const score = c.querySelector('.learn-score')!;
            return score.scrollWidth <= score.clientWidth;
          }),
          scoreWidths: [...new Set(all.map((c) => round(r(c.querySelector('.learn-score')!).width)))],
          oneLine: all.every((c) => Math.abs(r(c.querySelector('.level-badge')!).top - r(c.querySelector('.learn-score')!).top) < 1),
          between: [...new Set(inGroup.slice(1).map((q, i) => round(q.top - inGroup[i].bottom)))],
          parts: round(r(groups[1]).top - r(groups[0]).bottom),
          underHeading: round(r(group.querySelector('.learn-cat-note')!).top - r(group.querySelector('h4')!).bottom),
          toolbar: [...new Set([...m.querySelectorAll('.learn-search, .learn-sort-box')].map((e) => `${round(r(e).top)} ${round(r(e).height)}`))].length,
          toolbarHeight: round(r(m.querySelector('.learn-search')!).height)
        };
      });
      await expect(dialog.locator('#learn-BRUTE_FORCE .learn-score')).toHaveText('+10000');
      expect(cards).toEqual({ count: 82, levels: [81], scores: [13], scoresFit: true, scoreWidths: [60], oneLine: true, between: [8], parts: 24, underHeading: 4, toolbar: 1, toolbarHeight: 44 });
      // open: the labels in the label's capitals, the acts one look, and one row where the width allows
      await card.locator('.learn-name').click();
      await expect(card.locator('.learn-example img')).toBeVisible();
      expect(await look(card.locator('.learn-label').first(), ['font-size', 'font-weight', 'text-transform', 'letter-spacing', 'color'])).toEqual(
        Object.fromEntries(['font-size', 'font-weight', 'text-transform', 'letter-spacing', 'color'].map((p) => [p, theirs.heading[p]]))
      );
      const acts = await card.evaluate((c) => {
        const all = [...c.querySelectorAll<HTMLElement>('.learn-acts .learn-act, .learn-example .learn-act')];
        const s = (el: Element) => getComputedStyle(el);
        return {
          names: all.map((a) => a.textContent),
          looks: [...new Set(all.map((a) => [s(a).borderTopWidth, s(a).borderTopStyle, s(a).borderTopLeftRadius, s(a).fontSize, s(a).fontWeight, s(a).backgroundColor, s(a).color, s(a).borderTopColor].join(' ')))].length,
          heights: [...new Set(all.map((a) => a.getBoundingClientRect().height))],
          rows: new Set([...c.querySelectorAll('.learn-acts .learn-act')].map((a) => Math.round(a.getBoundingClientRect().top))).size,
          // one row where the three have the room: their own widths and the 8 px between them, in the row's width
          fits: (() => {
            const row = c.querySelector('.learn-acts')!;
            const three = [...row.querySelectorAll<HTMLElement>('.learn-act')];
            const own = three.map((a) => {
              const range = document.createRange();
              range.selectNodeContents(a);
              return range.getBoundingClientRect().width + parseFloat(s(a).paddingLeft) + parseFloat(s(a).paddingRight) + 2;
            });
            return own.reduce((x, y) => x + y, 0) + 8 * (three.length - 1) <= row.getBoundingClientRect().width;
          })(),
          // from the row's left edge, and on a phone each row of them to its right edge
          left: Math.round(all[1].getBoundingClientRect().left - c.querySelector('.learn-acts')!.getBoundingClientRect().left),
          right: Math.round(c.querySelector('.learn-acts')!.getBoundingClientRect().right - all[all.length - 1].getBoundingClientRect().right),
          radius: s(all[0]).borderTopLeftRadius,
          size: s(all[0]).fontSize
        };
      });
      expect(acts).toMatchObject({
        names: ['Open this position on the board', 'Practise this technique', 'Is it on my board?', 'Open as a page ↗'],
        looks: 1,
        heights: [44],
        left: 0,
        radius: '12px',
        size: '13px'
      });
      // (in a wide typeface the three take two rows at 1280 px, and three on a phone)
      if (acts.fits) expect(acts.rows).toBe(1);
      expect(acts.rows).toBeLessThanOrEqual(width === 1280 ? 2 : 3);
      if (width < 1280) expect(acts.right).toBe(0);

      // the three sizes, on every page (the field is 16 px, as the menu's: a phone zooms the page for less)
      const sizes = new Set<number>();
      for (const [k] of PAGES.entries()) {
        await tab(dialog, k).click();
        await expect(tab(dialog, k)).toHaveAttribute('aria-selected', 'true');
        for (const size of await dialog.evaluate((m) => {
          const found = new Set<number>();
          const walker = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const el = node.parentElement!;
            if (!(node.textContent ?? '').trim() || el.closest('.modal-head, svg, select') || !el.getClientRects().length) continue;
            found.add(parseFloat(getComputedStyle(el).fontSize));
          }
          return [...found];
        }))
          sizes.add(size);
      }
      expect([...sizes].sort((a, b) => a - b)).toEqual([11, 13, 15]);
      await tab(dialog, 0).click();
      expect(await look(dialog.locator('.learn-search'), ['font-size'])).toEqual({ 'font-size': '16px' });
    });
  });
}

test.describe('Practice on a small phone', () => {
  test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });

  for (const lang of LANGS) {
    test(`${lang}: the first screen holds five whole rows (four before), the first of them under the switch, search and one heading`, async ({ page }) => {
      await game(page, lang);
      const dialog = await practice(page, lang);
      const seen = await dialog.evaluate((m) => {
        const box = m.getBoundingClientRect();
        const rows = [...m.querySelectorAll('.practice-row')].map((r) => r.getBoundingClientRect());
        return {
          whole: rows.filter((r) => r.top >= box.top && r.bottom <= box.bottom).length,
          filterFirst: !!m.querySelector('.hub-panel > .practice-filter:first-child + .practice-section'),
          aligned: ['.hub-tabs', '.practice-search'].every(sel => {
            const field = m.querySelector(sel)!.getBoundingClientRect();
            return Math.abs(field.left - rows[0].left) <= 1 && Math.abs(field.right - rows[0].right) <= 1 && field.height >= 44;
          }),
          firstRow: Math.round(rows[0].top - box.top)
        };
      });
      expect(seen.whole).toBe(5);
      expect(seen.filterFirst).toBe(true);
      expect(seen.aligned).toBe(true);
      expect(seen.firstRow).toBeLessThanOrEqual(180);
    });
  }
});

for (const width of [360, 412, 1280]) {
  test.describe(`the families at ${width} px`, () => {
    test.use(width === 1280 ? { viewport: { width, height: 800 } } : { viewport: { width, height: 800 }, hasTouch: true, isMobile: true });

    for (const lang of LANGS) {
      test(`${lang}: fourteen chips in one row that scrolls sideways, a finger high, and the first technique on the first screen`, async ({ page }) => {
        await game(page, lang);
        const dialog = await practice(page, lang);
        await theory(page, dialog, lang);
        const chips = dialog.locator('.learn-chips');
        const seen = await chips.evaluate((row) => {
          const all = [...row.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
          const m = row.closest('.modal')!;
          return {
            count: all.length,
            rows: new Set(all.map((b) => Math.round(b.top))).size,
            heights: [...new Set(all.map((b) => b.height))],
            narrowest: Math.min(...all.map((b) => b.width)),
            height: row.getBoundingClientRect().height,
            scrolls: row.scrollWidth > row.clientWidth,
            more: row.dataset.more,
            dialogSideways: m.scrollWidth > m.clientWidth,
            firstCard: m.querySelector('.learn-tech')!.getBoundingClientRect().top < m.getBoundingClientRect().bottom
          };
        });
        expect(seen).toEqual({ count: 14, rows: 1, heights: [44], narrowest: seen.narrowest, height: 44, scrolls: true, more: 'end', dialogSideways: false, firstCard: true });
        expect(seen.narrowest).toBeGreaterThanOrEqual(44);
        // a chip out of sight is reached by the row's own scroll, and takes the player to its family
        const last = chips.locator('button').last();
        await chips.evaluate((row) => (row.scrollLeft = row.scrollWidth));
        await expect.poll(() => chips.getAttribute('data-more')).toBe('start');
        await last.click();
        await expect(dialog.locator('.learn-group').last().locator('h4')).toBeInViewport();
      });
    }
  });
}

test.describe('targets', () => {
  test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });

  test('every control of Learn is 44 px or more, high and wide, and a row of the practice list is its technique’s way into Theory', async ({ page }) => {
    await withRecord(page);
    await game(page);
    const dialog = await practice(page);
    const small = (sel: string) =>
      dialog.evaluate(
        (m, sel) =>
          [...m.querySelectorAll<HTMLElement>(sel)]
            .filter((e) => e.getClientRects().length)
            .map((e) => ({ e, r: e.getBoundingClientRect() }))
            .filter(({ r }) => r.width < 44 || r.height < 44)
            .map(({ e, r }) => `${e.className} "${(e.textContent ?? '').trim().slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)}`),
        sel
      );
    expect(await small('.hub-tabs button, .practice-go, .practice-unlisted summary, .practice-jump .learn-link, .close-btn')).toEqual([]);
    // the act's pill is 32 px high in its target
    expect(await dialog.locator('.practice-go-face').first().evaluate((f) => f.getBoundingClientRect().height)).toBe(32);
    // the row around a name is the name's button: a press on the row's line, or on its tag, opens the technique's theory
    const row = dialog.locator('.practice-row', { hasText: 'Naked Single' });
    const reach = await row.evaluate((r) => {
      const box = r.getBoundingClientRect();
      const at = (x: number, y: number) => document.elementFromPoint(x, y)?.closest('button')?.className ?? '';
      const go = r.querySelector('.practice-go')!.getBoundingClientRect();
      const tag = r.querySelector('.practice-play')!.getBoundingClientRect();
      return { line: at(box.left + 40, box.bottom - 12), tag: at(tag.left + tag.width / 2, tag.top + tag.height / 2), act: at(go.left + go.width / 2, go.top + 4) };
    });
    expect(reach).toEqual({ line: 'learn-link', tag: 'learn-link', act: 'practice-go' });
    // a row is as high as its two lines, a finger's height and more
    expect(await dialog.locator('.practice-row', { hasText: 'Full House' }).evaluate((r) => r.clientHeight)).toBe(58);
    // on a phone the tag is its figures, "✓ 40 · 0": the words are spoken, not seen
    await expect(row.locator('.practice-play')).toHaveText('✓40 unaided · 0 hinted');
    expect(await row.locator('.practice-words').evaluateAll((all) => all.map((w) => w.getBoundingClientRect().width))).toEqual([1, 1]);
    expect(await row.locator('.practice-play').evaluate((t) => t.getBoundingClientRect().width)).toBeLessThan(70);
    const freq = (await row.locator('.practice-freq').boundingBox())!;
    await page.touchscreen.tap(freq.x + 20, freq.y + freq.height / 2);
    await expect(dialog.locator('.learn-tech[open] .learn-name')).toHaveText('Naked Single');
    expect(await small('.learn-tabs button, .learn-chips button, .learn-search, .learn-sort-box, .learn-tech summary, .learn-act')).toEqual([]);
    // the way back from a term's entry
    await dialog.locator('.learn-tech[open] .learn-what .term').first().click();
    await expect(dialog.locator('.learn-back')).toBeVisible();
    expect(await small('.learn-back')).toEqual([]);
  });
});

for (const width of [320, 160]) {
  for (const lang of LANGS) {
    test.describe(`nothing sideways at ${width} px, ${lang}`, () => {
      test.use({ viewport: { width, height: 640 }, hasTouch: true, isMobile: true });

      test('Practice with a record and its fold open, and every page of Theory with a card open, keep inside the dialog', async ({ page }) => {
        test.setTimeout(90_000);
        await withRecord(page, true);
        await game(page, lang);
        const dialog = await practice(page, lang);
        await dialog.locator('details.practice-unlisted summary').click();
        expect(await sideways(dialog), 'Practice').toEqual([]);
        await theory(page, dialog, lang);
        await dialog.locator('.learn-tech .learn-name').first().click();
        await expect(dialog.locator('.learn-tech[open] .learn-example img')).toBeVisible();
        for (const [k, name] of PAGES.entries()) {
          await tab(dialog, k).click();
          await expect(tab(dialog, k)).toHaveAttribute('aria-selected', 'true');
          expect(await sideways(dialog), name).toEqual([]);
          // the chosen tab is whole in its row, also where its word had to break
          const [chosen, frame] = [await place(tab(dialog, k)), await place(dialog.locator('.learn-tabs'))];
          expect(chosen[0], name).toBeGreaterThanOrEqual(frame[0] - 0.5); // half a pixel either side: a scrolled row lands on a whole pixel, a word need not
          expect(chosen[0] + chosen[2], name).toBeLessThanOrEqual(frame[0] + frame[2] + 0.5);
        }
      });
    });
  }
}

for (const lang of LANGS) {
  test(`desktop Practice keeps the record, engines and action centred in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await withRecord(page);
    await game(page, lang, 'charcoal');
    const dialog = await practice(page, lang);
    await page.evaluate(() => document.fonts.ready);
    const rows = dialog.locator('.practice-section').first().locator('.practice-row:has(.practice-play)');
    await expect(rows).toHaveCount(2);
    for (const row of await rows.all()) {
      const centres = await row.evaluate(el => {
        const middle = (selector: string) => {
          const r = el.querySelector(selector)!.getBoundingClientRect();
          return r.top + r.height / 2;
        };
        return ['.practice-description', '.practice-play', '.engine-chips', '.practice-go-face'].map(middle);
      });
      expect(Math.max(...centres) - Math.min(...centres)).toBeLessThanOrEqual(0.5);
      expect(await row.evaluate(el => el.clientHeight)).toBe(58);
    }
    const before = await top(dialog);
    await theory(page, dialog, lang);
    expect(await top(dialog)).toEqual(before);
  });
}

test.describe('the reading pages on a wide window', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('one rhythm: 24 px between parts, 8 under a heading, the hand’s box, and lines of prose of about 75 characters at the most', async ({ page }) => {
    await game(page);
    const dialog = await practice(page);
    await theory(page, dialog);
    const read = () =>
      dialog.evaluate((m) => {
        const r = (el: Element) => el.getBoundingClientRect();
        const round = (n: number) => Math.round(n * 2) / 2;
        const s = (el: Element) => getComputedStyle(el);
        /** the longest line of an element's words, in characters */
        const longest = (el: Element) => {
          const byLine = new Map<number, number>();
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const text = node.textContent ?? '';
            for (let i = 0; i < text.length; i++) {
              const range = document.createRange();
              range.setStart(node, i);
              range.setEnd(node, i + 1);
              const box = range.getClientRects()[0];
              if (!box) continue;
              const line = Math.round(box.top / 4);
              byLine.set(line, (byLine.get(line) ?? 0) + 1);
            }
          }
          return Math.max(0, ...byLine.values());
        };
        const groups = [...m.querySelectorAll('.learn-panel .learn-group')];
        const prose = [...m.querySelectorAll('.learn-lead, .learn-prose, .learn-points dd, .intuition-eli12 p')];
        const lines13 = [...m.querySelectorAll('.learn-glossary dd, .learn-cat-note, .intuition-figure figcaption, .new-note')];
        const boxes = [...m.querySelectorAll('.learn-glossary, .intuition-eli12, .intuition-timeline, .learn-panel .band-table')];
        const headings = [...m.querySelectorAll('.learn-panel .learn-heading, .learn-panel .new-heading, .learn-points dt')];
        return {
          parts: [...new Set(groups.map((g) => s(g).marginTop))],
          underHeadings: [...new Set(headings.map((h) => s(h).marginBottom))],
          headingSizes: [...new Set(headings.map((h) => s(h).fontSize))].sort(),
          prose: [...new Set(prose.map((p) => `${s(p).fontSize} ${s(p).lineHeight}`))],
          longest: Math.max(0, ...prose.slice(0, 12).map(longest)),
          longest13: Math.max(0, ...lines13.slice(0, 12).map(longest)),
          boxes: [...new Set(boxes.map((b) => `${s(b).borderTopWidth} ${s(b).borderTopStyle} ${s(b).borderTopLeftRadius}`))],
          lefts: [...new Set([...groups, ...boxes].map((e) => round(r(e).left - r(m.querySelector('.hub-tabs')!).left)))],
          rights: [...new Set(boxes.map((e) => round(r(m.querySelector('.hub-tabs')!).right - r(e).right)))]
        };
      });
    const want = { parts: ['24px'], underHeadings: ['8px'], prose: ['15px 24px'], lefts: [0] };
    // Intuition: parts under the menu's heading, sections under a name, "like I'm 12" and the dates in the hand's box
    await tab(dialog, 1).click();
    await expect(dialog.locator('.intuition-eli12').first()).toBeVisible();
    let page1 = await read();
    expect(page1).toMatchObject({ ...want, headingSizes: ['11px', '15px'], boxes: ['1px solid 12px'], rights: [0] });
    expect(page1.longest).toBeGreaterThan(50);
    expect(page1.longest).toBeLessThanOrEqual(80);
    expect(page1.longest13).toBeLessThanOrEqual(80);
    // How to solve: sections of prose, each under a name
    await tab(dialog, 2).click();
    await expect(dialog.locator('.learn-prose').first()).toBeVisible();
    page1 = await read();
    expect(page1).toMatchObject({ ...want, headingSizes: ['15px'] });
    expect(page1.longest).toBeLessThanOrEqual(80);
    // the glossary: a group is a heading over one box of rows
    await tab(dialog, 3).click();
    await expect(dialog.locator('.learn-glossary').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    page1 = await read();
    expect(page1).toMatchObject({ parts: ['24px'], underHeadings: ['8px'], headingSizes: ['11px'], boxes: ['1px solid 12px'], lefts: [0], rights: [0] });
    expect(page1.longest13).toBeLessThanOrEqual(80);
    expect(await look(dialog.locator('.learn-glossary dt').first(), NAME)).toEqual({ 'font-size': '15px', 'font-weight': '700', 'line-height': '20px' });
    expect(await look(dialog.locator('.learn-glossary dd').first(), ['font-size', 'line-height'])).toEqual({ 'font-size': '13px', 'line-height': '20px' });
    // the rating: points under a name each, the level table in the hand's box
    await tab(dialog, 4).click();
    await expect(dialog.locator('.learn-points').first()).toBeVisible();
    page1 = await read();
    expect(page1).toMatchObject({ underHeadings: ['8px'], headingSizes: ['15px'], prose: ['15px 24px'], boxes: ['1px solid 12px'], rights: [0] });
    expect(page1.longest).toBeLessThanOrEqual(80);
    expect(await look(dialog.locator('.learn-points dt').nth(1), ['margin-top'])).toEqual({ 'margin-top': '24px' });
  });
});

/** WCAG's contrast of two colours as the browser gives them */
const ratio = (a: string, b: string) => {
  const lum = (c: string) => {
    const [r, g, bl] = (c.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
      const x = Number(v) / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Sample one view in a single round trip, so the browser spends the
 * test measuring contrast instead of resolving the dialog for every word. */
const inks = (dialog: Locator, selectors: string[]) =>
  dialog.evaluate((root, selectors) => {
    // CSS color-mix() computes to color(srgb ...) with channels in 0..1.
    // Have the browser composite each translucent badge on its ancestors
    // before comparing it with its text. The canvas returns 8-bit sRGB.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const paint = (color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
    };
    const pixel = () => {
      const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data;
      if (alpha !== 255) throw Error('Missing opaque background in Learn');
      return `rgb(${r}, ${g}, ${b})`;
    };
    return selectors.map(sel => ({
      sel,
      samples: [...root.querySelectorAll(sel)].slice(0, 6).map(el => {
        const layers: string[] = [];
        for (let p = el.parentElement; p; p = p.parentElement) {
          layers.push(getComputedStyle(p).backgroundColor);
          if (p === root) break;
        }
        ctx.clearRect(0, 0, 1, 1);
        layers.reverse().forEach(paint);
        const outside = pixel();
        const style = getComputedStyle(el);
        paint(style.backgroundColor);
        const behind = pixel();
        paint(style.color);
        const ink = pixel();
        return { ink, edge: style.borderTopColor, behind, outside, words: (el.textContent ?? '').trim().slice(0, 24) };
      })
    }));
  }, selectors);

for (const theme of ['light', 'charcoal', 'dark', 'rose', 'forest', 'christmas', 'night']) {
  test.describe(`the inks, ${theme}`, () => {
    test.use({ viewport: { width: 412, height: 839 }, hasTouch: true, isMobile: true });

    test('every word of the top, a row, a card and a page passes AA on what lies behind it, and the chosen ones wear an edge of 3:1', async ({ page }) => {
      // (17 December: the season's look can be chosen)
      await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
      await withRecord(page);
      await game(page, 'en', theme);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const dialog = await practice(page);
      const words = async (selectors: string[], root = dialog) => {
        for (const { sel, samples } of await inks(root, selectors)) {
          expect(samples.length, sel).toBeGreaterThan(0);
          for (const c of samples)
            expect(ratio(c.ink, c.behind), `${sel} "${c.words}": ${c.ink} on ${c.behind}`).toBeGreaterThanOrEqual(4.5);
        }
      };
      await words(['.hub-tabs button', '.practice-jump', '.practice-level-name', '.practice-lead', '.practice-name .learn-link', '.practice-freq', '.practice-rare', '.practice-play', '.practice-mark', '.practice-go-face', '.new-note', '.practice-unlisted summary']);
      // the record, in You over it
      await dialog.locator('.practice-jump button').click();
      const you = page.locator('.you-dialog');
      await words(['.practice-record td', '.you-panel p', '.modal-head h3'], you);
      await you.locator('.close-btn').click();
      await theory(page, dialog);
      await dialog.locator('.learn-tech .learn-name').first().click();
      await words(['.learn-tabs button', '.learn-chips button span', '.learn-group h4', '.learn-cat-note', '.learn-name', '.learn-kin', '.learn-what', '.learn-score', '.learn-label', '.learn-body p', '.learn-act']);
      // the field's hint
      const field = dialog.locator('.learn-search');
      const hint = await field.evaluate((f) => ({ ink: getComputedStyle(f, '::placeholder').color, behind: getComputedStyle(f).backgroundColor }));
      expect(ratio(hint.ink, hint.behind), `the hint: ${hint.ink} on ${hint.behind}`).toBeGreaterThanOrEqual(4.5);
      // the chosen half and the chosen tab: an edge in the text's ink, 3:1 on the dialog
      const [{ samples: halves }] = await inks(dialog, ['.hub-tabs [aria-selected=true]']);
      expect(halves).toHaveLength(1);
      const half = halves[0];
      expect(ratio(half.edge, half.outside), `the chosen half's edge: ${half.edge} on ${half.outside}`).toBeGreaterThanOrEqual(3);
      const chosen = await dialog.locator('.learn-tabs [aria-selected=true]').evaluate((t) => ({ edge: getComputedStyle(t).borderBottomColor, behind: getComputedStyle(t.closest('.modal')!).backgroundColor }));
      expect(ratio(chosen.edge, chosen.behind), `the chosen tab's edge: ${chosen.edge} on ${chosen.behind}`).toBeGreaterThanOrEqual(3);
      for (const k of [1, 2, 3, 4]) {
        await tab(dialog, k).click();
        await expect(tab(dialog, k)).toHaveAttribute('aria-selected', 'true');
        await words([['.learn-lead', '.learn-heading', '.learn-prose', '.intuition-eli12 p', '.learn-label'], ['.learn-lead', '.learn-heading', '.learn-prose'], ['.learn-about', '.learn-glossary dt', '.learn-glossary dd', '.learn-see'], ['.learn-lead', '.learn-points dt', '.learn-points dd', '.band-table td']][k - 1]);
      }
    });
  });
}

test('the Practice search accepts names without punctuation and survives reading the matching theory', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await game(page);
  const dialog = await practice(page);
  const find = dialog.getByRole('searchbox', { name: 'Search techniques' });
  const rows = dialog.locator('.practice-row');
  const all = await rows.count();
  await find.fill('x wing');
  await expect(rows.first().locator('.practice-name')).toHaveText('X-Wing');
  const count = await rows.count();
  expect(count).toBeLessThan(all);
  await rows.first().locator('.practice-name button').click();
  await expect(dialog.locator('.learn-tabs')).toBeVisible();
  await dialog.locator('.hub-tabs button').first().click();
  await expect(find).toHaveValue('x wing');
  await expect(rows).toHaveCount(count);
  await find.fill('zzzz');
  await expect(dialog.getByRole('status')).toHaveText('No technique matches “zzzz”.');
  await find.press('Escape');
  await expect(find).toHaveValue('');
  await expect(rows).toHaveCount(all);
  await find.press('Escape');
  await expect(dialog).toHaveCount(0);
  await practice(page);
  await expect(find).toHaveValue('');
});

test('a translated Practice list can be searched by either local or English name', async ({ page }) => {
  await game(page, 'fr');
  const dialog = await practice(page, 'fr');
  const search = dialog.locator('.practice-search');
  const names = dialog.locator('.practice-name button');
  const first = (await names.first().innerText()).trim();
  await search.fill(first);
  await expect(names.first()).toHaveText(first);
  await search.fill('fullhouse');
  await expect(names.first()).toHaveText(first);
});
