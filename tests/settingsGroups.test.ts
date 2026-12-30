/**
 * Settings in parts (src/ui/SettingsInfo.tsx, SettingsDialog; the owner,
 * December 2026: "Now the settings are just a random list of stuff. Sort
 * them into more logical parts"). Seven sections, each a group named by its
 * heading, in the order and with the rows the owner approved.
 *
 * Here: the parts, their order and each part's rows by label; every row
 * the dialog had before the sorting (main at c8e9513, read from that
 * dialog as it was drawn) still in it exactly once, and nothing new; the
 * rows that show on a condition still showing on it, beside the row they
 * belong to; each card a group named by its own heading; and the headings
 * in Norwegian and Spanish. How a card looks and fits a phone is
 * tests/e2e/settingsGroups.spec.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { decodeReactText } from './htmlText';
import nb from '../src/content/locales/ui.nb';
import es from '../src/content/locales/ui.es';

const storage = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};
const { useGame } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { SettingsDialog } = await import('../src/ui/SettingsInfo');
/** the settings a new player starts with, before any test changes them */
const DEFAULTS = { ...useSettings.getState(), lang: 'en' as const, theme: 'dark' as const };
const NO_GAME = { ...useGame.getState() };

/** the parts in their order, each with its rows in theirs: every row the dialog can show */
const PARTS: [heading: string, rows: string[]][] = [
  ['Appearance', ['Presets', 'Theme', 'Button style', 'Board typeface', 'App typeface', 'Doors wear the Christmas look', 'Nutella the poodle', 'Celebrate a solved puzzle']],
  ['Playing', ['Show timer', 'Scroll by swiping over the board', 'Track two sets of cells', 'The two colours']],
  ['Ratings', ['Puzzle rating', 'Dotted line under the rating', 'Show rating gauge', 'Hide difficulty while playing', 'Show my progress', 'Personal rating']],
  [
    'Highlights',
    [
      'Highlight row, column and box',
      'Highlight matching digits',
      'Frame highlighted pencil marks',
      'Highlight cells with two candidates',
      'Tint digits by value',
      'Tint strength',
      'Show conflicts'
    ]
  ],
  ['Pencil marks', ['Corner marks', 'Candidates go in', 'Keep candidates when Auto is switched off']],
  // the owner's regrouping of 19 December 2026 (docs/hodoku-rater.md): the
  // engine behind hints and Steps beside uniqueness; Practice a part of its
  // own; the daily's part gone, its row in Data and Privacy
  ['Hints and Steps', ['Hints and Steps use', 'Use uniqueness in hints', 'Ask before the first assist']],
  ['Practice', ['Jump to the technique']],
  ['Data and Privacy', ['Send my daily times automatically', 'Help count plays, including offline ones', 'Leave this device out of the counts']]
];

/** the rows added since main's dialog: the techniques hints and Steps take (19 December 2026), whose rating is shown (24 December 2026), the player's own (25 December 2026), the line under the number (30 December 2026) */
const ADDED = ['Show my progress', 'Puzzle rating', 'Personal rating', 'Dotted line under the rating', 'Hints and Steps use', 'App typeface', 'Show rating gauge', 'Button style', 'Presets'];

/**
 * Every row of the dialog on main before the sorting (c8e9513), in the
 * order it had there: read from that dialog drawn in its season with the
 * set tracker and the digit tints on, so with every row it could show.
 */
const ON_MAIN = [
  'Theme',
  'Doors wear the Christmas look',
  'Board typeface',
  'Scroll by swiping over the board',
  'Highlight row, column and box',
  'Highlight matching digits',
  'Frame highlighted pencil marks',
  'Corner marks keep their place',
  'Highlight cells with two candidates',
  'Track two sets of cells',
  'The two colours',
  'Show conflicts',
  'Tint digits by value',
  'Tint strength',
  'Show timer',
  'Celebrate a solved puzzle',
  'Hide difficulty while playing',
  'Nutella the poodle',
  'Ask before the first assist',
  'Use uniqueness in hints',
  'Jump to the technique',
  'Keep candidates when Auto is switched off',
  'Candidates go in',
  'Send my daily times automatically',
  'Help count plays, including offline ones',
  'Leave this device out of the counts'
];

/**
 * A row since renamed, by what it became: "Corner marks keep their place",
 * a switch, became the choice of three "Corner marks" (19 December 2026),
 * in the same card
 */
const RENAMED: Record<string, string> = { 'Corner marks keep their place': 'Corner marks' };
const NOW_ON_MAIN = ON_MAIN.map((row) => RENAMED[row] ?? row);

/** the rows that show on a condition, and the row each stands right after */
const CONDITIONAL = { 'Doors wear the Christmas look': 'App typeface', 'Tint strength': 'Tint digits by value', 'The two colours': 'Track two sets of cells' };

interface Card {
  heading: string;
  /** the card is a group, and its name is its heading's words */
  named: boolean;
  rows: string[];
  html: string;
}

/** the dialog as drawn on a day, with these settings, and a door of the calendar on the board or not */
function dialog(today: [number, number, number], settings: Record<string, unknown> = {}, door = false): { cards: Card[]; before: string; html: string } {
  vi.setSystemTime(new Date(today[0], today[1] - 1, today[2], 12));
  useSettings.setState({ ...DEFAULTS, ...settings });
  // a server render reads the stores' initial state: give it the one set here (as tests/keepCorners.test.ts does)
  Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
  useGame.setState({ ...NO_GAME, info: door ? ({ adventYear: 2026, adventDoor: 5 } as never) : null });
  Object.assign(useGame.getInitialState() as unknown as Record<string, unknown>, useGame.getState());
  const html = renderToStaticMarkup(createElement(SettingsDialog, { onClose: () => {}, onWhy: () => {}, onFeedback: () => {} }));
  const [before, ...parts] = html.split('<div class="setting-card"');
  const cards = parts.map((part) => {
    const head = /^ role="group" aria-labelledby="([^"]+)"><h4 class="setting-group" id="([^"]+)">(.*?)<\/h4>/.exec(part);
    const heading = decodeReactText(head?.[3] ?? '');
    // a row with no label of its own is the whole of its card, named by the card's heading (the language choice)
    const rows = part
      .split(/class="setting-row[ "]/)
      .slice(1)
      .map((row) => {
        const label = /^[^>]*><div class="setting-text(?: [^"]+)?"><span>(.*?)<\/span>/.exec(row);
        return label ? decodeReactText(label[1]) : heading;
      });
    return { heading, named: !!head && head[1] === head[2], rows, html: part };
  });
  return { cards, before, html };
}

/** every row it can show: its season, the tints and the set tracker on */
const full = () => dialog([2026, 12, 2], { digitTints: true, setTracker: true });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  useSettings.setState(DEFAULTS);
  useGame.setState(NO_GAME);
});

describe('Settings in parts', () => {
  it('eight sections in the owner’s order, each with its rows in theirs', () => {
    const { cards } = full();
    expect(cards.map((c) => [c.heading, c.rows])).toEqual(PARTS);
  });

  it('every row is in a card, and every heading heads one: nothing stands loose in the dialog', () => {
    const { cards, before, html } = full();
    expect(before).not.toContain('setting-row');
    expect(before).not.toContain('setting-group');
    expect(html.split('class="setting-group"').length - 1).toBe(cards.length);
    // each card is a group, named by its own heading
    expect(cards.map((c) => c.named)).toEqual(cards.map(() => true));
    expect(new Set(cards.map((c) => /aria-labelledby="([^"]+)"/.exec(c.html)![1])).size).toBe(cards.length);
  });

  it('every row main had is still there exactly once, and no other', () => {
    const rows = full().cards.flatMap((c) => c.rows);
    for (const label of [...NOW_ON_MAIN, ...ADDED]) expect(rows.filter((r) => r === label), label).toHaveLength(1);
    expect([...rows].sort()).toEqual([...NOW_ON_MAIN, ...ADDED].sort());
    // the language choice stays available once in the Settings header
    expect(full().html.match(/<select aria-label="Language"/g)).toHaveLength(1);
  });

  it('the old headings are gone, and none of the rows changed its words', () => {
    const { cards, html } = full();
    const headings = cards.map((c) => c.heading);
    // (Practice is a part again since 19 December 2026, the owner's call; the daily's part and Privacy alone are gone)
    for (const old of ['Look', 'Assist', 'Candidates', 'Counting plays', 'Hints & practice', 'Daily puzzle', 'Privacy']) expect(headings, old).not.toContain(old);
    expect(html).not.toContain('>Look<');
    expect(html).not.toContain('>Counting plays<');
  });

  it('a row that shows on a condition shows on it as before, right after the row it belongs to', () => {
    // a new player in July, no door on the board: none of the three
    const plainDay = dialog([2026, 7, 1]).cards;
    expect(plainDay.map((c) => [c.heading, c.rows])).toEqual(PARTS.map(([h, rows]) => [h, rows.filter((r) => !(r in CONDITIONAL))]));
    const rowsOf = (cards: Card[]) => cards.flatMap((c) => c.rows);
    const after = (cards: Card[], row: keyof typeof CONDITIONAL) => {
      const rows = cards.find((c) => c.rows.includes(row))!.rows;
      return rows[rows.indexOf(row) - 1];
    };
    // the tint's slider with the tints, the two colours with the tracker
    const tints = dialog([2026, 7, 1], { digitTints: true }).cards;
    expect(rowsOf(tints).filter((r) => r in CONDITIONAL)).toEqual(['Tint strength']);
    expect(after(tints, 'Tint strength')).toBe('Tint digits by value');
    const tracker = dialog([2026, 7, 1], { setTracker: true }).cards;
    expect(rowsOf(tracker).filter((r) => r in CONDITIONAL)).toEqual(['The two colours']);
    expect(after(tracker, 'The two colours')).toBe('Track two sets of cells');
    // the doors' switch: in the look's season, while Christmas is the theme, and while a door is on the board
    for (const cards of [dialog([2026, 11, 1]).cards, dialog([2026, 12, 31]).cards, dialog([2027, 1, 2], { theme: 'christmas' }).cards, dialog([2027, 1, 2], {}, true).cards]) {
      expect(rowsOf(cards).filter((r) => r in CONDITIONAL)).toEqual(['Doors wear the Christmas look']);
      expect(after(cards, 'Doors wear the Christmas look')).toBe('App typeface');
    }
    expect(rowsOf(dialog([2027, 1, 2]).cards)).not.toContain('Doors wear the Christmas look');
  });

  it('the privacy page’s link is the last line of Data and Privacy, and Data and Privacy the last card', () => {
    const { cards } = full();
    const last = cards[cards.length - 1];
    expect(last.heading).toBe('Data and Privacy');
    expect(last.html).toContain('<p class="dialog-note"><a href="/privacy/" target="_blank" rel="noreferrer">What is sent, exactly</a></p>');
    expect(cards.filter((c) => c.html.includes('What is sent, exactly'))).toHaveLength(1);
    // after both of its switches
    expect(last.html.indexOf('What is sent, exactly')).toBeGreaterThan(last.html.indexOf('Leave this device out of the counts'));
  });

  it('the headings in Norwegian and Spanish', () => {
    // (Practice's key carries its context, apart from the Practice button's)
    const headings = PARTS.map(([h]) => (h === 'Practice' ? 'Practice||a part of Settings' : h));
    expect(headings.map((h) => (nb as Record<string, string>)[h])).toEqual(['Utseende', 'Under spillet', 'Ratinger', 'Fremheving', 'Notater', 'Hint og steg', 'Øving', 'Data og personvern']);
    expect(headings.map((h) => (es as Record<string, string>)[h])).toEqual(['Aspecto', 'Durante la partida', 'Puntuaciones', 'Resaltado', 'Anotaciones', 'Pistas y pasos', 'Práctica', 'Datos y privacidad']);
    // the headings that went are in neither table
    for (const table of [nb, es] as Record<string, string>[]) {
      for (const old of ['Look', 'Counting plays', 'Practice||the settings heading']) expect(table[old], old).toBeUndefined();
    }
  });
});
