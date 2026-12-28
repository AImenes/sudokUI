/**
 * The help the ⓘ opens (src/ui/SettingsInfo.tsx, InfoDialog, and
 * src/ui/buttonHelp.tsx; the owner, December 2026: "improve the information
 * circle content such that human eye is more intrigued on entry. Not met by
 * wall of text but rather controls and explanations, and should be easily
 * found also on phones"). It opens on the game screen's controls, drawn as
 * they look, each with its name and one short line, in the screen's own
 * order under captions that say where they sit; the rest of what it said
 * is eight parts that open on a tap, each a heading, an icon and a line on
 * what is inside, their text a point to a sentence; and under the title a
 * chip to each part, since the parts stand far down a phone's page.
 *
 * Here: the chips, the legend's groups, captions and entries, each entry's copy a
 * picture that cannot be pressed and is not read out, its line, and what a
 * tap opens; the parts, closed, with their teasers; that every sentence the
 * dialog showed before is still in it (the ledger kept while it was
 * rebuilt), each where a reader looks for it; and the question before the
 * first assist, which reads its words from the same list. How it is drawn,
 * opens and fits a phone is tests/e2e/help.spec.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { decodeReactText, withoutTags } from './htmlText';
import { TOLD_FROM, told } from '../src/personalRating/number';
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
const { useRatingHistory } = await import('../src/state/ratingHistory');
const { InfoDialog } = await import('../src/ui/SettingsInfo');
const { BUTTONS, MENU, MODES, textOf, pauseIcon } = await import('../src/ui/buttonHelp');
const { makeTranslator } = await import('../src/content/i18n');
const DEFAULTS = { ...useSettings.getState(), lang: 'en' as const, theme: 'dark' as const };
const NO_GAME = { ...useGame.getState() };
const NO_HISTORY = { ...useRatingHistory.getState() };
/** puzzles this player has finished, each rated 1730 */
const finished = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `${i}`.repeat(8), puzzle: `${i + 1}`.padStart(81, '0'), day: '2026-12-01', no: i + 1, alone: true, parts: { open: 53, digits: 1_000_000, simple: 0, simpleRounds: 0, hard: 0, hardRounds: 0 } }));
/** a game on the board: a Hard puzzle rated 1348, played in Corner mode */
const GAME = { info: { puzzle: '.'.repeat(81), score: 1348, level: 'Hard' } as never, mode: 'corner' as const };

const plain = (html: string) => decodeReactText(withoutTags(html));

interface Entry {
  name: string;
  /** the name is a button that opens the rest, closed */
  opens: boolean;
  note: string | null;
  line: string;
  more: string[];
  /** the drawn control: its HTML, for the eye only */
  copy: string;
  /** the copy is one of the top bar's, and wears the bar's inks where a look gives the bar its own (.bar-copy) */
  bar: boolean;
}
interface Group {
  caption: string;
  named: boolean;
  note: string | null;
  entries: Entry[];
}
interface Part {
  icon: string;
  heading: string;
  /** the heading's long word may break at a syllable on a zoomed phone */
  broken: boolean;
  teaser: string;
  closed: boolean;
  points: string[];
  html: string;
}

/** the dialog as drawn over a game, with these settings, on a day outside the Christmas look's season unless one is given */
function help(settings: Record<string, unknown> = {}, game: Record<string, unknown> = GAME, today: [number, number, number] = [2026, 10, 6]) {
  vi.setSystemTime(new Date(today[0], today[1] - 1, today[2], 12));
  useSettings.setState({ ...DEFAULTS, ...settings });
  // a server render reads the stores' initial state: give it the one set here (as tests/settingsGroups.test.ts does)
  Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
  useGame.setState({ ...NO_GAME, ...game });
  Object.assign(useGame.getInitialState() as unknown as Record<string, unknown>, useGame.getState());
  Object.assign(useRatingHistory.getInitialState(), useRatingHistory.getState());
  const html = renderToStaticMarkup(createElement(InfoDialog, { onClose: () => {}, onLearn: () => {}, onFeedback: () => {} }));
  const [head, ...groupParts] = html.split('<div class="legend-group"');
  const legendEnd = groupParts[groupParts.length - 1].indexOf('<div class="help-parts">');
  const after = groupParts[groupParts.length - 1].slice(legendEnd);
  groupParts[groupParts.length - 1] = groupParts[groupParts.length - 1].slice(0, legendEnd);
  const groups = groupParts.map((g): Group => {
    const cap = /^ role="group" aria-labelledby="([^"]+)"><h5 class="legend-caption" id="([^"]+)">(.*?)<\/h5>(?:<p class="legend-note">(.*?)<\/p>)?<dl class="button-help">/.exec(g);
    const entries = g
      .split('<div class="legend-entry')
      .slice(1)
      .map((e): Entry => {
        const m = /^([^"]*)" data-entry="[^"]+"><dt><span class="key-copy( bar-copy)?" aria-hidden="true">([^]*?)<\/span>(<button class="legend-name" aria-expanded="false" aria-controls="([^"]+)">|<span class="legend-name">)(.*?)<\/(?:button|span)>(?:<span class="zone-note">(.*?)<\/span>)?(?:<svg class="help-chevron".*?<\/svg>)?<\/dt><dd id="([^"]+)"><p class="legend-line">(.*?)<\/p>(?:<div class="legend-more" hidden="">(.*?)<\/div>)?<\/dd><\/div>/.exec(e);
        if (!m) throw new Error(`an entry not drawn as expected: ${e.slice(0, 200)}`);
        const opens = m[4].startsWith('<button');
        // the button says which box it opens: the entry's own
        if (opens) expect(m[5]).toBe(m[8]);
        expect(m[1].trim()).toBe(opens ? 'opens' : '');
        return { name: plain(m[6]), opens, note: m[7] ? plain(m[7]) : null, line: plain(m[9]), more: [...(m[10] ?? '').matchAll(/<p>(.*?)<\/p>/g)].map((p) => plain(p[1])), copy: m[3].replace(/ data-sign="[^"]+"/g, ''), bar: !!m[2] };
      });
    return { caption: plain(cap?.[3] ?? ''), named: !!cap && cap[1] === cap[2], note: cap?.[4] ? plain(cap[4]) : null, entries };
  });
  const [, ...partParts] = after.split('<section class="help-part"');
  const parts = partParts.map((p): Part => {
    const m = /^><div class="help-part-row"><span class="help-part-icon" aria-hidden="true">(.*?)<\/span><h4 class="help-part-title"><button aria-expanded="false" aria-controls="([^"]+)" aria-describedby="([^"]+)"(?: aria-label="([^"]+)")?>(.*?)<\/button><\/h4><p class="help-part-teaser" id="([^"]+)">(.*?)<\/p><svg class="help-chevron".*?<\/svg><\/div><div class="help-part-body" id="([^"]+)"( hidden="")?><div class="help-part-text">/.exec(p);
    if (!m) throw new Error(`a part not drawn as expected: ${p.slice(0, 300)}`);
    // the button opens its own box and is described by its own teaser
    expect(m[2]).toBe(m[8]);
    expect(m[3]).toBe(m[6]);
    // a heading whose long word may break on a zoomed phone shows it with soft hyphens, in a box of its own, and the button is then named by the plain words; any other is drawn plain and named by what it shows
    const heading = plain(m[5]).split('\u00AD').join('');
    if (m[4] === undefined) expect(m[5], heading).not.toMatch(/\u00AD|<span/);
    else {
      expect(decodeReactText(m[4])).toBe(heading);
      // Captures at odd indices are the wrapped words. Every other piece must be plain text.
      const parts = m[5].split(/<span class="lw">([^<]*)<\/span>/);
      expect(parts.length, heading).toBeGreaterThan(1);
      parts.forEach((part, i) => {
        if (i % 2) expect(part, heading).toContain('\u00AD');
        else expect(part, heading).not.toMatch(/[<\u00AD]/);
      });
    }
    return { icon: m[1], heading, broken: m[4] !== undefined, teaser: plain(m[7]), closed: !!m[9], points: [...p.matchAll(/<li>(.*?)<\/li>/g)].map((li) => plain(li[1])), html: p };
  });
  // the chips under the title: the row's name, and each chip's icon (for the eye only) and word
  const nav = /<nav class="help-chips" aria-label="([^"]+)">(.*?)<\/nav>/.exec(head);
  const chips = [...(nav?.[2] ?? '').matchAll(/<button class="help-chip"><span class="help-chip-icon" aria-hidden="true">(.*?)<\/span>(.*?)<\/button>/g)].map((c) => ({ icon: c[1], word: plain(c[2]) }));
  return { html, head, groups, parts, chips: { name: nav?.[1], row: nav?.[2] ?? '', chips }, text: plain(html) };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  useSettings.setState(DEFAULTS);
  useGame.setState(NO_GAME);
  useRatingHistory.setState(NO_HISTORY);
});

describe('the help opens on the controls', () => {
  it('the legend is the first thing under the title, in groups whose captions say where the controls sit, in the screen’s order (beside the board, the menu row is the first row)', () => {
    const { head, groups, html } = help();
    // (between the title and the legend's heading, only the chips to the parts: below)
    expect(head).toMatch(/<h3>How to play sudokUI<\/h3><button class="close-btn" aria-label="Close dialog">✕<\/button><\/div><nav class="help-chips" aria-label="The parts of this page">.*<\/nav><h4 class="setting-group">What the buttons do<\/h4><div class="legend">$/);
    expect(groups.map((g) => g.caption)).toEqual([
      'At the top of the screen',
      'The first row beside the board',
      'Entry modes, over the number keys',
      'Number keys',
      'Under the number keys',
      'The Assist box'
    ]);
    // each a group named by its caption, a level-5 heading under "What the buttons do"
    for (const g of groups) expect(g.named, g.caption).toBe(true);
    expect(groups.map((g) => g.note)).toEqual([null, null, null, null, null, 'everything in this box counts as help']);
    expect(groups.map((g) => g.entries.map((e) => e.name))).toEqual([
      ['Level and rating', 'Timer and pause', 'Presets', 'How to play', 'Settings'],
      ['New', 'Learn', 'Import', 'Share', 'Restart'],
      ['Digit', 'Corner', 'Centre', 'Colour'],
      ['Number keys'],
      ['Undo', 'Redo', 'Erase', 'Swap', 'Hide marks'],
      ['Check', 'Hint', 'Scan', 'Steps', 'Chain', 'Auto candidates', 'Fill once']
    ]);
    // the legend comes before every part
    expect(html.indexOf('class="legend-group"')).toBeLessThan(html.indexOf('class="help-part"'));
    expect(html.lastIndexOf('class="legend-group"')).toBeLessThan(html.indexOf('class="help-part"'));
  });

  it('every entry has its name, one line, and the rest a tap away; an assist says that it counts as help', () => {
    const entries = help().groups.flatMap((g) => g.entries);
    const said = Object.fromEntries(entries.map((e) => [e.name, [e.line, ...e.more]]));
    expect(said).toEqual({
      // the level's badge opens New game (App.tsx, .level-chip), and the help says so at both ends
      'Level and rating': ['How hard the puzzle is: its level and its HoDoKu rating. Higher is harder.', 'Tap the level to open New game.', 'Tap the number to compare sudokUI, HoDoKu and SE for this puzzle. Choose which score to show on the board.'],
      'Timer and pause': ['Pause stops the clock and covers the board.', 'Press it again, or P, to go on.'],
      Presets: ['Cycle through appearance presets, including your saved custom settings.'],
      'How to play': ['Opens this page.'],
      Settings: ['Language, look, highlights, pencil marks and more.'],
      New: ['Another puzzle: the daily one, or a level you choose.', 'The level at the top of the screen opens it too.', 'There, "Aim for a rating" finds a puzzle of the level and the rating you set.'],
      Learn: ['Practice and the theory of every technique.'],
      Import: ['Loads a puzzle from pasted text or a link.'],
      // what the Share dialog's boxes no longer say of a position and of the picture is said here (docs/share.md)
      Share: [
        'This puzzle as a link, as text or as a picture.',
        'From the start, or exactly as it stands, for a second opinion or a race from the same spot.',
        'The picture is for a post or a chat.'
      ],
      Restart: ['Resets this puzzle and the timer.'],
      Digit: ['Places big numbers in the selected cells.'],
      Corner: ['Pencil marks, each digit at its fixed spot in the cell.'],
      Centre: ['Pencil marks, listed in the middle of the cell.'],
      Colour: ['Paints cells from a nine-colour palette.'],
      'Number keys': [
        'A dot under a key’s digit: all nine of that digit are on the board.',
        'It counts them, and does not check that they are right.',
        'In Digit mode, hold a number key for a moment to enter it as a corner mark.'
      ],
      Undo: ['Takes back your last action.'],
      Redo: ['Brings back what Undo took away.'],
      Erase: ['Clears the selected cells.', 'The digit first, then pencil marks (with auto candidates on, the struck candidates come back instead), then colours.'],
      Swap: [
        'Moves corner marks to the centre and centre marks to the corner.',
        'In the selected cells or the whole board.',
        'Held in Corner or Centre mode, it gathers those marks into that mode’s layer instead; Shift+S gathers in any mode, into the layer Fill uses.',
        'Notation only.'
      ],
      'Hide marks': [
        'Hides every pencil mark and candidate on the board, and erases nothing.',
        'Press it again and they are back.',
        'Writing or erasing a mark, Fill, switching Auto on, Swap or opening Chain shows them again, and a hint still shows the digits it points at.'
      ],
      Check: ['Marks wrong digits, and pencil marks that have lost the true digit.'],
      Hint: ['Names the technique for the next step.', 'It shows the step itself only if you ask.'],
      Scan: ['Shows one example of each technique found in this position.'],
      Steps: ['Lists every step of one complete solution.', 'You can jump to any of them.'],
      Chain: ['You build a chain on the board, candidate by candidate.', 'The engine checks each link and says what the chain proves.'],
      'Auto candidates': ['Works out the candidates of every cell and keeps them up to date as you play.'],
      'Fill once': ['Writes every candidate into the empty cells as pencil marks, once.']
    });
    for (const e of entries) {
      // one line: a sentence, not a paragraph
      expect(e.line.length, e.name).toBeLessThanOrEqual(80);
      // where there is more, the name is the button that opens it, closed at first; where there is none, plain words
      expect(e.opens, e.name).toBe(e.more.length > 0);
    }
    expect(entries.filter((e) => e.note !== null).map((e) => [e.name, e.note])).toEqual(
      ['Check', 'Hint', 'Scan', 'Steps', 'Chain', 'Auto candidates', 'Fill once'].map((n) => [n, 'counts as help'])
    );
  });

  it('a control is drawn as the screen draws it: its own icon and word, in the real control’s class, a picture that cannot be pressed', () => {
    const { groups } = help();
    const copy = Object.fromEntries(groups.flatMap((g) => g.entries).map((e) => [e.name, e.copy]));
    // the top bar's copies are marked as the bar's (a look that gives the bar inks of its own gives them to these: styles.css, .bar-copy), and no other is
    expect(groups.map((g) => [...new Set(g.entries.map((e) => e.bar))])).toEqual([[true], [false], [false], [false], [false], [false]]);
    for (const [name, html] of Object.entries(copy)) {
      // nothing in it can be pressed, focused or followed
      expect(html, name).not.toMatch(/<(button|a|input|select)\b|tabindex|role=|onclick/i);
      expect(html.length, name).toBeGreaterThan(0);
    }
    // the top bar: the level's own badge and the rating, the clock and pause, the theme's button, ⓘ and the gear
    // (HoDoKu's number with its H, as on a phone)
    expect(copy['Level and rating'].replace(/<svg class="hodoku-mark"[^>]*aria-hidden="true"[^>]*><path [^>]*><\/path><\/svg>/, '[H]')).toBe(
      '<span class="copy-meta"><span class="level-badge level-hard">Hard</span><span class="score-btn">[H]<strong>1348</strong> <span class="mini-i" aria-hidden="true"></span></span></span>'
    );
    expect(copy['Timer and pause']).toBe('<span class="timer">0:00</span><span class="icon-btn">⏸</span>');
    expect(copy.Presets).toBe('<span class="icon-btn">🎨</span>');
    expect(copy['How to play']).toBe('<span class="icon-btn">ⓘ</span>');
    expect(copy.Settings).toBe('<span class="icon-btn gear">⚙</span>');
    // the modes with their keys, the one in use filled
    expect(MODES.map((m) => copy[m.label])).toEqual([
      '<span class="mode-btn">Digit<span class="key-hint">Z</span></span>',
      '<span class="mode-btn active">Corner<span class="key-hint">X</span></span>',
      '<span class="mode-btn">Centre<span class="key-hint">C</span></span>',
      '<span class="mode-btn">Colour<span class="key-hint">V</span></span>'
    ]);
    // a number key, and one whose nine are all placed: the dot is the key's own (styles.css, .num-btn.all-placed)
    expect(copy['Number keys']).toBe('<span class="num-btn">4</span><span class="num-btn all-placed">5</span>');
    // the rows' buttons: the icon over the word, the icon the button itself wears
    const row = (kind: string, icon: string, word: string, variant = '') =>
      `<span class="copy-btn ${kind}${variant}"><span class="${kind === 'edit' ? 'edit-icon' : kind === 'assist' ? 'btn-icon' : 'menu-icon'}">${icon}</span><span>${word}</span></span>`;
    expect(copy.Undo).toBe(row('edit', '↩', 'Undo'));
    expect(copy.Redo).toBe(row('edit', '↪', 'Redo'));
    expect(copy.Erase).toBe(row('edit', '⌫', 'Erase'));
    expect(copy.Swap).toMatch(/^<span class="copy-btn edit"><span class="edit-icon"><svg class="swap-icon".*<\/svg><\/span><span>Swap<\/span><\/span>$/);
    // Hide marks' button says Hide, under the eye
    expect(copy['Hide marks']).toMatch(/^<span class="copy-btn edit"><span class="edit-icon"><svg class="eye-icon".*<\/svg><\/span><span>Hide<\/span><\/span>$/);
    expect(BUTTONS.filter((b) => b.assist).map((b) => copy[b.name])).toEqual([
      row('assist', '✓', 'Check'),
      row('assist', '💡', 'Hint'),
      row('assist', '🔎', 'Scan'),
      row('assist', '≡', 'Steps'),
      row('assist', '⛓', 'Chain'),
      row('assist', '⌗', 'Auto candidates', ' auto-candidates'),
      row('assist', '✎', 'Fill once', ' fill-once')
    ]);
    expect(MENU.map((m) => copy[m.name])).toEqual([row('menu', '▦', 'New'), row('menu', '🎓', 'Learn'), row('menu', '⇅', 'Import'), row('menu', '🔗', 'Share'), row('menu', '↺', 'Restart')]);
  });

  it('follows the screen it is opened over: a hidden difficulty stays hidden, a clock switched off is not drawn, the preset button is explained in season', () => {
    const hidden = help({ hideRating: true }).groups[0].entries[0];
    expect(hidden.copy).toBe('<span class="copy-meta"><span class="level-badge level-hidden">🎲 hidden</span></span>');
    expect(hidden.copy).not.toContain('1348');
    // (the 🎲 of a hidden level opens New game as the badge does)
    expect([hidden.line, ...hidden.more]).toEqual([
      'How hard the puzzle is: its level and its HoDoKu rating. Higher is harder.',
      'Tap the level to open New game.',
      'Difficulty is hidden until you solve the puzzle. Change this in Settings'
    ]);
    // solved, the level is told again
    expect(help({ hideRating: true }, { ...GAME, won: true }).groups[0].entries[0].copy).toContain('1348');
    const noClock = help({ showTimer: false }).groups[0].entries[1];
    expect(noClock.name).toBe('Pause');
    expect(noClock.copy).toBe('<span class="icon-btn">⏸</span>');
    // over a paused game the pause button shows the sign to go on, as the bar's does; a solved game's clock has stopped for good, and its button says pause
    expect(help({}, { ...GAME, paused: true }).groups[0].entries[1].copy).toBe('<span class="timer">0:00</span><span class="icon-btn">⏵</span>');
    expect(help({ showTimer: false }, { ...GAME, paused: true }).groups[0].entries[1].copy).toBe('<span class="icon-btn">⏵</span>');
    expect(help({}, { ...GAME, paused: true, won: true }).groups[0].entries[1].copy).toBe('<span class="timer">0:00</span><span class="icon-btn">⏸</span>');
    expect(pauseIcon(false, false) + pauseIcon(true, false) + pauseIcon(true, true) + pauseIcon(false, true)).toBe('⏸⏵⏸⏸');
    // no game on the board, no level in the bar
    expect(help({}, {}).groups[0].entries.map((e) => e.name)).toEqual(['Timer and pause', 'Presets', 'How to play', 'Settings']);
    // the look a press goes to, as the top bar's button shows it
    expect(help({ theme: 'light' }).groups[0].entries[2].copy).toBe('<span class="icon-btn">🎨</span>');
    expect(help({ theme: 'forest' }).groups[0].entries[2].copy).toBe('<span class="icon-btn">🎨</span>');
    // the help text is stable through December
    const season = help({ theme: 'forest' }, GAME, [2026, 12, 2]).groups[0].entries[2];
    expect([season.copy, season.line]).toEqual(['<span class="icon-btn">🎨</span>', 'Cycle through appearance presets, including your saved custom settings.']);
  });
});

describe('the way to You in the top bar', () => {
  const names = (settings: Record<string, unknown> = {}) => help({ ratingShown: 'sudokui', ...settings }).groups[0].entries.map((e) => e.name);
  const WITHOUT = ['Level and rating', 'Timer and pause', 'Presets', 'How to play', 'Settings'];

  it('is explained where the bar has it, beside the timer, and drawn with the icon of the player’s own title and their number', () => {
    useRatingHistory.setState({ lines: finished(TOLD_FROM) });
    const { groups, text } = help({ ratingShown: 'sudokui' });
    expect(groups[0].entries.map((e) => e.name)).toEqual(['Level and rating', 'You', 'Timer and pause', 'Presets', 'How to play', 'Settings']);
    const you = groups[0].entries[1];
    expect([you.line, ...you.more]).toEqual([
      'Your title and your rating. Opens your records, your progress and backups.',
      'It steps aside when the bar is short of room. Settings has the same page, under You.'
    ]);
    expect(you.line.length).toBeLessThanOrEqual(80);
    expect(you.copy.replace(/<svg[^]*?<\/svg>\s*/, '[icon]')).toBe(`<span class="you-chip"><span class="title-icon" aria-hidden="true">[icon]</span><strong>${told(1730)}</strong></span>`);
    // a picture as the others are: nothing in it can be pressed
    expect(you.copy).not.toMatch(/<(button|a|input|select)\b|tabindex|role=|onclick/i);
    expect([you.bar, you.opens, you.note]).toEqual([true, true, null]);
    // the context after the bars is for translators, and never shown
    expect(text).not.toContain('||');
  });

  it('is not spoken of while the bar has none: no number yet, HoDoKu’s rating chosen, or something of it switched off', () => {
    useRatingHistory.setState({ lines: finished(TOLD_FROM - 1) });
    expect(names()).toEqual(WITHOUT);
    useRatingHistory.setState({ lines: finished(TOLD_FROM) });
    expect(names()).toContain('You');
    for (const off of [{ ratingShown: 'hodoku' }, { personalRating: false }, { showProgress: false }, { titleInBar: false }]) expect(names(off), JSON.stringify(off)).toEqual(WITHOUT);
  });
});

describe('the rest of the help is eight parts that open', () => {
  /** the parts in their order, each with its heading and explanation */
  const PARTS: [heading: string, teaser: string][] = [
    ['The basics', 'The one rule, and where every word is explained.'],
    ['Entry modes', 'Big digits, two kinds of pencil marks, and colours.'],
    ['Candidates', 'Filling in, updating, swapping and checking pencil marks.'],
    ['HoDoKu rating', 'How a puzzle gets its number, and the levels.'],
    ['Hints & practice', 'What a hint shows, and what counts as help.'],
    ['Touch', 'Tap, drag and hold: selecting and writing with a finger.'],
    ['Keyboard', 'Every key and what it does, in one table.'],
    ['Offline and install', 'Play without a connection, install the app, send feedback.']
  ];

  it('each is a row with its heading, a small icon and a line on what is inside, closed at first; the heading stays a heading and holds the button', () => {
    const { parts, html } = help();
    expect(parts.map((p) => [p.heading, p.teaser])).toEqual(PARTS);
    expect(new Set(parts.map(p => p.icon)).size).toBe(8);
    for (const part of parts) expect(part.icon).toMatch(/^<svg .*<path d="M/);
    for (const p of parts) expect(p.closed, p.heading).toBe(true);
    // one heading's word is wider than its column on a zoomed phone in a wide typeface, and may break there at a syllable
    expect(parts.filter((p) => p.broken).map((p) => p.heading)).toEqual(['Candidates']);
    expect(html).toContain('aria-label="Candidates"><span class="lw">Can\u00ADdi\u00ADdates</span></button>');
    // the dialog's level-4 headings: the legend's, then the eight parts', as before
    expect([...html.matchAll(/<h4[^>]*>(.*?)<\/h4>/g)].map((m) => plain(m[1]).split('\u00AD').join(''))).toEqual(['What the buttons do', ...PARTS.map((p) => p[0])]);
    // the version and its link stay in sight, under the parts
    expect(plain(html.slice(html.lastIndexOf('</section>')))).toMatch(/^sudokUI v\S+ · what's new$/);
    expect(html).toContain('<a href="https://github.com/AImenes/sudokUI/releases" target="_blank" rel="noreferrer">what&#x27;s new</a>');
  });

  it('a teaser is a line of 60 letters at the most, in English too', () => {
    for (const [heading, teaser] of PARTS) expect(teaser.length, heading).toBeLessThanOrEqual(60);
  });

  it('under the title, before the legend, a chip to each part: the part’s own heading and icon, in the parts’ order, in a row with a name', () => {
    const { chips, parts, head } = help();
    expect(chips.name).toBe('The parts of this page');
    expect(chips.chips.map(c => c.word)).toEqual(PARTS.map(([heading]) => heading));
    expect(chips.chips.map((c) => [c.icon, c.word])).toEqual(parts.map((p) => [p.icon, p.heading]));
    // the row holds its eight chips and nothing else: no new wording
    expect(chips.row.replace(/<button class="help-chip">.*?<\/button>/g, '')).toBe('');
    // each a button (a tap, Enter or Space), none a heading: the headings stay the parts' own
    expect(head).not.toMatch(/<h4[^>]*>(?!What the buttons do)/);
    // in Norwegian and Spanish the row has its name, and the chips say the parts' headings as those tables have them
    for (const [lang, table, name, words] of [
      ['nb', nb, 'Delene av denne siden', ['Det grunnleggende', 'Skrivemoduser', 'Kandidater', 'HoDoKu-vanskelighetsgrad', 'Hint og øving', 'Berøringsskjerm', 'Tastatur', 'Installering og bruk uten nett']],
      ['es', es, 'Las partes de esta página', ['Lo básico', 'Modos de entrada', 'Candidatos', 'Dificultad HoDoKu', 'Pistas y práctica', 'Pantalla táctil', 'Teclado', 'Instalación y uso sin conexión']]
    ] as const) {
      expect(table['The parts of this page'], lang).toBe(name);
      expect(chips.chips.map((c) => table[c.word]), lang).toEqual(words);
    }
  });

  it('a teaser and a caption are in Norwegian and Spanish, each a line', () => {
    for (const [lang, table] of [['nb', nb], ['es', es]] as const) {
      for (const [, teaser] of PARTS) {
        expect(table[teaser], `${lang}: ${teaser}`).toBeTruthy();
        // short enough for two lines of a 360 px phone's row (measured there: tests/e2e/help.spec.ts)
        expect(table[teaser].length, `${lang}: ${teaser}`).toBeLessThanOrEqual(56);
      }
      for (const caption of ['At the top of the screen', 'The first row beside the board', 'The last row, under the Assist box', 'Entry modes, over the number keys', 'Under the number keys', 'The Assist box'])
        expect(table[caption], `${lang}: ${caption}`).toBeTruthy();
    }
    // the ⓘ is "How to play" in each: in Norwegian and Spanish "help" is the Assist box's own name
    expect([nb['How to play'], es['How to play']]).toEqual(['Slik spiller du', 'Cómo jugar']);
    expect([nb['The Assist box'], es['The Assist box']]).toEqual(['Hjelp-boksen', 'El cuadro Ayuda']);
  });

  it('inside, the text is a point to a sentence, with its links and buttons, and the keys are a table', () => {
    const { parts } = help();
    const points = Object.fromEntries(parts.map((p) => [p.heading, p.points]));
    expect(points['The basics']).toEqual([
      'Fill the grid so that every row, every column and every 3×3 box holds the digits 1 to 9 once each.',
      'Select a cell, then type or tap a digit.',
      'Pencil marks, also called candidates, are small notes of the digits a cell could still hold.',
      'New to a word or a technique? Every technique explained and the glossary live under Learn → Theory, below the board.'
    ]);
    expect(parts[0].html).toContain('<button class="learn-link">Every technique explained</button>');
    expect(parts[0].html).toContain('<button class="learn-link">glossary</button>');
    expect(points['Entry modes']).toEqual([
      'Digit places big numbers: the digit goes into every selected cell you can write in, but if two of those share a row, column or box, nothing goes in.',
      'Corner and Centre are two places to write pencil marks.',
      "Corner marks sit at each digit's fixed spot in a 3×3 layout, and move round the edge in a cell that also has centre marks; under “Corner marks” in Settings they can stand in the corners first, or in two rows, in every cell.",
      'Centre marks are listed in the middle of the cell.',
      'Use either or both; what they mean is yours to decide.',
      'Colour paints cells from a nine-colour palette (a cell can hold several colours).'
    ]);
    expect(points.Candidates).toEqual([
      'Fill once writes every candidate into the empty cells, or only the empty cells selected: in Corner or Centre mode into that mode’s marks, in Digit or Colour mode into the layer set in Settings (Candidates go in).',
      "Auto computes and maintains candidates for you; when you turn it on, the eliminations in your candidate lists are kept (your centre marks, and corner marks in a cell without centre marks once your marks are declared complete; it asks, if you have not said), and pencil input strikes candidates through while it's active.",
      'Turning it off can hand the state back as marks, in the layer Fill uses (see Settings); otherwise its strikes go with it.',
      'New games start with Auto off, so switching it on is a per-game choice and the daily is a fair race.',
      'A practice puzzle that jumps straight to its technique is the exception: it starts with Auto on.',
      'Swap exchanges corner and centre layers, in the selected cells or the whole board; held in Corner or Centre mode, or with Shift+S, it gathers those marks into the layer Fill uses instead, leaving a cell with marks in both as it is.',
      'Taking off a digit you placed gives back the pencil marks it took from its cell and from the cells it sees.',
      'Check flags wrong digits and candidate lists that lost the true digit.'
    ]);
    // the rating: its summary a point to a sentence, the link to the whole of it, and the levels' table
    expect(points['HoDoKu rating']).toEqual([
      'The HoDoKu rating adds up the points for each step in HoDoKu’s solution.',
      'The score and the hardest technique determine the level.',
      'Your hints may follow a different path.',
      'How the HoDoKu rating works, in full',
      'How the sudokUI rating works',
      // (the number on the board may be sudokUI's, and the table under this is not on its scale)
      'All ranges use HoDoKu points. The level is always HoDoKu’s.'
    ]);
    expect(parts[3].html).toContain('<button class="learn-link">How the HoDoKu rating works, in full</button>');
    expect([...parts[3].html.matchAll(/<tr[^>]*><td>(.*?)<\/td><td>(.*?)<\/td><\/tr>/g)].map((r) => `${plain(r[1])}: ${plain(r[2])}`)).toEqual([
      'Easy: up to 800: singles only',
      'Beginner: Easy, up to 400: full houses and easy singles',
      'Medium: up to 1000: locked candidates and subsets',
      'Hard: up to 1600: fish, wings, kites and unique rectangles',
      'Unfair: up to 1800: chains, ALS and finned fish',
      'Extreme: no limit: forcing chains, forcing nets or a total above 1800',
      'Nightmare: Extreme, above 3000: no specific technique required'
    ]);
    expect(points['Hints & practice']).toEqual([
      'Hint first names the next technique, then shows and explains it on the board, then applies it if you want.',
      'Steps shows one solution path, and Scan shows one example of each technique it finds in your current position.',
      'By default, Practice opens a puzzle where you can use the chosen technique right away. To play from the beginning, turn off “Jump to the technique” in Settings. Press N for the next puzzle.',
      'In a practice puzzle, ✓ found means a move of your own needed the technique. One is enough, and any example of it on the board counts; each further one is counted beside the mark (×2, ×3). A move an easier technique explains does not count, nor does a move a hint made.',
      'An unassisted solve means finishing without anything from the Assist box: no hint, check, steps, scan, chain, auto candidates or fill.',
      'Hints name cells by row and column: r2c3 is row 2, column 3, counted from the top left.',
      'A missing pencil mark can mean "eliminated" or just "not written yet", and only you know which, so the first time Hint or Scan meets your manual marks it asks once, and remembers for the rest of the puzzle.',
      'Check and Auto ask too, when your corner marks would change what they do, and so does Position as text in the Share dialog, since the tools it goes into read every list as complete.',
      'Say your marks are your remaining candidates and hints continue from exactly where you are.',
      'Corner or centre makes no difference, since those are positions, not meanings (Snyder notation is a method: partial corner marks, which is the other answer).',
      'A whole-board Fill answers the question automatically, and so does switching Auto off with its candidates kept as your marks.',
      'Before showing a hint, sudokUI checks its placements and eliminations against the solution.'
    ]);
    // the six points on the player's own marks stand under their lead, in bold
    expect(parts[4].html).toMatch(/<\/ul><p class="help-lead"><strong>Hints follow your own play\.<\/strong><\/p><ul class="help-points"><li>A missing pencil mark/);
    expect(points.Touch).toEqual([
      'Tap to select, and use the on-screen mode and number buttons.',
      'To select several cells, drag across them.',
      'The page scrolls from beside the board; or turn on Scroll by swiping over the board in Settings, and on a phone a quick swipe up or down over the board scrolls it instead (rest your finger on the first cell for a moment, then drag in any direction).',
      'Or turn on Multi: then a tap adds a cell or takes it out, a drag paints cells in or out whichever way it goes, and the page scrolls from beside the board.',
      'In Digit mode, hold a number key for a moment to enter it as a corner mark.',
      'In Corner or Centre mode, hold Swap to gather the marks (selected cells, or the whole board) into that layer.',
      'Tap the selected cell again, or any empty space outside the board, to clear the selection.',
      'With Multi on, its switch shows how many cells are selected, and the ✕ under the number clears them all.',
      'Long-press a digit on the board to highlight all of its cells.'
    ]);
    // the keys: a table of twenty-nine rows, key and what it does, none of them a point
    expect(points.Keyboard).toEqual([]);
    const keys = [...parts[6].html.matchAll(/<tr><td><kbd>(.*?)<\/kbd><\/td><td>(.*?)<\/td><\/tr>/g)].map((r) => [plain(r[1]), plain(r[2])]);
    expect(keys).toHaveLength(29);
    expect(keys.map((k) => k[0])).toEqual([
      '1–9',
      '1–9 with nothing selected',
      'Hold Shift',
      'Hold Ctrl or Alt',
      'Hold Shift + Ctrl/Alt',
      'Space',
      'Z / X / C / V',
      'Arrow keys',
      'Click + drag',
      'Touch: drag',
      'Touch: hold a number',
      'Alt + drag',
      'Ctrl/Cmd + click',
      'Ctrl/Cmd + drag',
      'M',
      'B',
      'E',
      'Double-click / long-press a digit',
      'Backspace / Delete',
      'W',
      'Ctrl/Cmd + A',
      'Ctrl/Cmd + Z · Y',
      'H',
      'L',
      'S',
      'Shift + S',
      'N',
      'P',
      'D or Escape'
    ]);
    expect(Object.fromEntries(keys)).toMatchObject({
      '1–9': 'Enter digit / mark / colour, depending on the mode',
      '1–9 with nothing selected':
        'Arm the digit: every cell and pencil mark of it lights up, and a tap on a cell enters it. While a digit is armed the number keys choose it: the same digit again puts it down, whatever is selected, and another arms that one. Escape puts it down too',
      'Hold Shift': 'Corner-mark mode while held',
      'Hold Ctrl or Alt': 'Centre-mark mode while held',
      'Hold Shift + Ctrl/Alt': 'Colour mode while held',
      Space: 'Cycle through the modes',
      'Z / X / C / V': 'Switch mode: Digit / Corner / Centre / Colour',
      'Arrow keys': 'Move the selection (Shift extends it)',
      'Click + drag': 'Select multiple cells',
      'Touch: drag':
        'Select a run of cells (with Scroll by swiping over the board on, in Settings, a vertical swipe on a phone scrolls the page: rest a moment first to drag in any direction)',
      'Touch: hold a number': 'In Digit mode, enter it as a corner mark in the selected cells (not while a digit is armed)',
      'Alt + drag': 'Select a rectangle, from the first cell to the one under the pointer (Option on a Mac)',
      'Ctrl/Cmd + click': 'Add a cell to the selection, or remove one that is already selected',
      'Ctrl/Cmd + drag': 'Add cells to the selection',
      M: 'Multi-select on or off: a tap adds or removes a cell, a drag paints',
      B: 'Highlight cells with two candidates on or off',
      E: 'Hide every pencil mark and candidate, or show them again (nothing is erased)',
      'Double-click / long-press a digit': 'Select every cell with that digit',
      'Backspace / Delete': 'Erase the active layer: hold Shift for corner marks, Ctrl for centre, both for colours',
      W: 'Wipe the selected cells completely',
      'Ctrl/Cmd + A': 'Select every cell (Erase and W then act board-wide)',
      'Ctrl/Cmd + Z · Y': 'Undo · Redo',
      H: 'Hint: names the technique; again shows it on the board; again applies it',
      L: 'Learn: every technique explained, glossary, HoDoKu rating',
      S: 'Swap corner ↔ centre marks (selection, or the whole board)',
      'Shift + S': 'Gather the marks (selection, or the whole board) into one layer: in Corner or Centre mode that mode’s, else the one set in Settings',
      N: 'Next practice puzzle (in practice mode)',
      P: 'Pause',
      'D or Escape': 'Clear the selection (D works in fullscreen, where Escape leaves fullscreen)'
    });
    expect(Object.keys(Object.fromEntries(keys))).toHaveLength(29);
    expect(points['Offline and install']).toEqual([
      'Everything works offline once the app has loaded.',
      'sudokUI is open source at github.com/AImenes/sudokUI. Found a problem, or have an idea? Send feedback, or open an issue there.'
    ]);
    expect(parts[7].html).toContain('<a href="https://github.com/AImenes/sudokUI" target="_blank" rel="noreferrer">github.com/AImenes/sudokUI</a>');
    expect(parts[7].html).toContain('<button class="link-button">Send feedback</button>');
  });

  it('no point of a part is a wall: the long sentences the dialog had are the only long ones, and no part is a paragraph', () => {
    const { parts } = help();
    for (const p of parts) {
      // the text is lists and tables: the one paragraph a part may hold is a lead of a few words
      for (const para of [...p.html.matchAll(/<p class="(?!help-part-teaser)[^"]*">(.*?)<\/p>/g)].map((m) => plain(m[1]))) expect(para.length, `${p.heading}: ${para}`).toBeLessThanOrEqual(40);
      expect(p.html, p.heading).not.toContain('class="dialog-note"');
    }
  });
});

describe('the question before the first assist', () => {
  it('reads an assist’s line and the rest of it from the help’s list, as one text, in each language', () => {
    const en = makeTranslator('en', undefined);
    expect(BUTTONS.filter((b) => b.assist).map((b) => [b.name, textOf(en, b.name)])).toEqual([
      ['Check', 'Marks wrong digits, and pencil marks that have lost the true digit.'],
      ['Hint', 'Names the technique for the next step. It shows the step itself only if you ask.'],
      ['Scan', 'Shows one example of each technique found in this position.'],
      ['Steps', 'Lists every step of one complete solution. You can jump to any of them.'],
      ['Chain', 'You build a chain on the board, candidate by candidate. The engine checks each link and says what the chain proves.'],
      ['Auto candidates', 'Works out the candidates of every cell and keeps them up to date as you play.'],
      ['Fill once', 'Writes every candidate into the empty cells as pencil marks, once.']
    ]);
    // the words as they were reviewed, a sentence each
    expect(nb['Names the technique for the next step.'] + ' ' + nb['It shows the step itself only if you ask.']).toBe('Nevner teknikken for neste steg. Selve steget vises bare hvis du ber om det.');
    expect(es['Names the technique for the next step.'] + ' ' + es['It shows the step itself only if you ask.']).toBe('Nombra la técnica del siguiente paso. Solo muestra el paso en sí si se lo pides.');
  });
});
