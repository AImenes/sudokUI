/**
 * Notices that go once they are no longer true, and one that says why no
 * win comes (src/state/gameStore.ts). "Paused. Press P to resume." goes as
 * the game resumes, since P pressed again for a line still up would pause.
 * What was said of a step (back to the last correct position, a jump in
 * Steps, auto candidates off) goes when Undo takes that step back; what was
 * said of anything else stays. And with "Show conflicts" off, the digit that
 * fills the last cell of a wrong grid says so once, since nothing else on
 * the board would.
 */
import { describe, it, expect, beforeEach } from 'vitest';

const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

const { useGame, PAUSED_KEYS } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { useStats } = await import('../src/state/stats');
const { useTelemetry } = await import('../src/state/telemetry');

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const FULL = 'Every cell is filled, but a digit repeats somewhere. Run Check to find it';
const g = () => useGame.getState();
const right = (cell: number) => Number(g().info!.solution[cell]);
const wrong = (cell: number) => (right(cell) % 9) + 1;
const put = (cell: number, digit: number) => {
  g().select([cell], false);
  g().input(digit);
};
const empties = [...EASY].flatMap((ch, i) => (ch === '.' ? [i] : []));

beforeEach(() => {
  storage.clear();
  useTelemetry.setState({ track: () => {} } as never);
  useStats.setState({ recordSolve: () => {} } as never);
  useSettings.getState().set({ showConflicts: true, autoOffPromptDone: true, autoOffMaterialize: true, materializeLayer: 'center' });
  useGame.setState({ custom: false, customBackup: null, setAside: null, mode: 'digit' });
  g().startGame(EASY, 196, 'Easy');
});

describe('the pause', () => {
  it('resumed, the line that says to press P goes', () => {
    g().togglePause();
    useGame.setState({ notice: PAUSED_KEYS });
    g().togglePause();
    expect(g().paused).toBe(false);
    expect(g().notice).toBeNull();
  });

  it('any other notice stays to be read', () => {
    g().togglePause();
    useGame.setState({ notice: 'Your game on this puzzle, where you left it' });
    g().togglePause();
    expect(g().notice).toBe('Your game on this puzzle, where you left it');
  });
});

describe('what was said of a step goes with it', () => {
  it('back to the last correct position, then Undo', () => {
    put(empties[0], wrong(empties[0]));
    g().check();
    g().revertToValid();
    expect(g().notice).toBe('Back to the last correct position (Undo restores your entries)');
    g().undo();
    expect(g().cells[empties[0]].value).toBe(wrong(empties[0]));
    expect(g().notice).toBeNull();
  });

  it('a jump in Steps, then Undo', () => {
    g().jumpToStep(3);
    expect(g().notice).toMatch(/^Jumped to step 4 of \d+ \(Undo goes back\)$/);
    g().undo();
    expect(g().notice).toBeNull();
  });

  it('auto candidates off, then Undo', () => {
    g().toggleAutoCandidates();
    g().toggleAutoCandidates();
    expect(g().notice).toBe('Auto candidates off. Current state written to centre marks (Undo goes back)');
    g().undo();
    expect(g().autoCandidates).toBe(true);
    expect(g().notice).toBeNull();
  });

  it('an Undo of another step leaves a notice that no step brought', () => {
    put(empties[0], right(empties[0]));
    useGame.setState({ notice: 'Your game on this puzzle, where you left it' });
    g().undo();
    expect(g().notice).toBe('Your game on this puzzle, where you left it');
    // nor does a step from before the notice take it away
    g().fillCandidates();
    g().setMultiSelect(true);
    const said = g().notice;
    expect(said).toContain('Multi-select on');
    g().undo();
    expect(g().notice).toBe(said);
    g().setMultiSelect(false);
  });
});

describe('a full grid with a mistake', () => {
  /** every empty cell but the last filled right, but for one digit */
  const nearlyFull = () => {
    for (const i of empties.slice(1, -1)) put(i, right(i));
    put(empties[0], wrong(empties[0]));
    expect(g().notice).toBeNull();
  };
  const last = empties[empties.length - 1];

  it('says so as the last cell is filled, with Show conflicts off', () => {
    useSettings.getState().set({ showConflicts: false });
    nearlyFull();
    put(last, right(last));
    expect(g().won).toBe(false);
    expect(g().notice).toBe(FULL);
    // it is no help, and Undo makes it untrue
    expect(g().assisted).toBe(false);
    g().undo();
    expect(g().notice).toBeNull();
    // once: a digit changed on a board that is full says nothing
    put(last, right(last));
    useGame.setState({ notice: null });
    put(empties[1], wrong(empties[1]));
    expect(g().notice).toBeNull();
    // and put right, the game is won
    put(empties[1], right(empties[1]));
    put(empties[0], right(empties[0]));
    expect(g().won).toBe(true);
    expect(g().notice).toBeNull();
  });

  it('says nothing with Show conflicts on, where the digits stand in red', () => {
    nearlyFull();
    put(last, right(last));
    expect(g().cells.every((c) => c.value)).toBe(true);
    expect(g().notice).toBeNull();
  });

  it('says nothing of a solved grid, nor of a puzzle being typed in', () => {
    useSettings.getState().set({ showConflicts: false });
    for (const i of empties) put(i, right(i));
    expect(g().won).toBe(true);
    expect(g().notice).toBeNull();
    g().startCustomEntry();
    for (let i = 0; i < 81; i++) put(i, (i % 9) + 1);
    expect(g().cells.every((c) => c.value)).toBe(true);
    expect(g().notice).toBeNull();
  });
});
