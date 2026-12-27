import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FIRST_PUZZLE } from '../src/content/firstPuzzle';
import { useGame } from '../src/state/gameStore';

vi.hoisted(() => {
  const saves = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saves.get(key) ?? null,
    setItem: (key: string, text: string) => void saves.set(key, text),
    removeItem: (key: string) => void saves.delete(key)
  });
});

const game = useGame.getState;
const start = () => game().startGame(FIRST_PUZZLE.puzzle, FIRST_PUZZLE.score, FIRST_PUZZLE.level);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  start();
  game().setMode('digit');
  game().setMultiSelect(false);
  game().select([0], false);
  game().input(Number(game().info!.solution[0]));
});
afterEach(() => vi.useRealTimers());

it('a failed check, another scan and Clear preserve the original running game until Cancel', async () => {
  game().setMode('center');
  game().setMultiSelect(true);
  game().select([1, 7], false);
  game().setTempMode('corner');
  vi.advanceTimersByTime(5000);
  const before = game();
  game().startCustomEntry();
  expect(game()).toMatchObject({ history: [], future: [], mode: 'digit', tempMode: null, selection: [] });
  game().select([0], false);
  game().input(2);
  expect(await game().finishCustomEntry()).toBeTruthy();
  game().loadScan([9, 8], [1], 'data:,');
  game().restart();
  game().setMultiSelect(false);
  game().armDigit(8);
  game().setTempMode('color');
  vi.advanceTimersByTime(30000);
  game().cancelCustomEntry();
  expect(game()).toMatchObject({
    cells: before.cells, history: before.history, selection: [1, 7], mode: 'center', multiSelect: true,
    armedDigit: null, tempMode: null, scanPreview: null, paused: false
  });
  expect(game().elapsedMs()).toBe(5000);
  vi.advanceTimersByTime(2000);
  expect(game().elapsedMs()).toBe(7000);
  game().undo();
  expect(game().cells[0].value).toBe(0);
});

it('a previous game’s warning cannot cover manual entry or the scanner’s review', () => {
  useGame.setState({ notice: 'Old notice', letGo: 'Game dropped' });
  game().startCustomEntry();
  expect(game()).toMatchObject({ notice: null, letGo: null });
  game().cancelCustomEntry();
  expect(game()).toMatchObject({ notice: null, letGo: null });

  useGame.setState({ letGo: 'Game dropped' });
  game().loadScan([9, 8], [1], 'data:,');
  expect(game().letGo).toBeNull();
  expect(game().notice).toBeTruthy();
  game().cancelCustomEntry();
  expect(game()).toMatchObject({ notice: null, letGo: null });
});

it('Cancel restores a hint to the original board only', () => {
  game().requestHint();
  game().revealHint();
  const { hint, hintWith } = game();
  expect(hint).toBeTruthy();
  game().startCustomEntry();
  expect(game()).toMatchObject({ hint: null, hintStage: 'hidden', hintWith: null });
  game().cancelCustomEntry();
  expect(game()).toMatchObject({ hint, hintWith, hintStage: 'full' });
});

it('a rehydrated backup restores the cells without retaining the old page’s view or undo steps', async () => {
  game().setMode('corner');
  game().startCustomEntry();
  const saved = JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.customBackup;
  for (const key of ['mode', 'selection', 'history', 'future', 'hint', 'paused']) expect(saved).not.toHaveProperty(key);
  await useGame.persist.rehydrate();
  game().cancelCustomEntry();
  expect(game().cells[0].value).toBe(Number(game().info!.solution[0]));
  expect(game()).toMatchObject({ mode: 'digit', selection: [], history: [], future: [], hint: null });
});

it('starting the same puzzle again cannot recover a stale selection or history', () => {
  game().startCustomEntry();
  start();
  game().startCustomEntry();
  game().cancelCustomEntry();
  expect(game()).toMatchObject({ selection: [], history: [], future: [] });
  expect(game().cells[0].value).toBe(0);
});

it('a cancelled Check & play cannot open a second scan containing the same digits', async () => {
  const digits = [...'..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..'].map(d => Number(d) || 0);
  game().loadScan(digits, [], 'data:,');
  const pending = game().finishCustomEntry();
  game().cancelCustomEntry();
  game().loadScan(digits, [], 'data:,');
  expect(await pending).toBeUndefined();
  expect(game().custom).toBe(true);
  game().cancelCustomEntry();
  expect(game().history).toHaveLength(1);
});
