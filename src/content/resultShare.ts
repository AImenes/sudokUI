// What the win screen's share button sends (src/ui/Dialogs.tsx,
// VictoryDialog), kept apart from the screen so the rule can be read and
// tested on its own (src/state/timing.ts):
//
// - a daily's or a door's result as the device keeps it (dailyLine,
//   doorLine): its time, assisted or unassisted, the day's count (from
//   ten times, with a rounded typical time) once it is among the day's, and the
//   day's address with that time to beat; a
//   kept result the solution was handed over for is the day's puzzle alone
// - another game whose time counts: its time, assisted or not said in
//   words, and the puzzle's share address with the time to beat (?vs=)
// - a game whose time does not count: the puzzle's share address alone,
//   which previews in a chat and names its band and score. No time, no
//   time to beat, and the button says Share puzzle
import type { Translator } from './i18n';
import type { GameInfo } from '../state/gameStore';
import type { PlayedDaily } from '../state/dailyStats';
import type { PublicStats } from './dailies';
import { shareUrl, clockOf } from './share';
import { dailyLine, doorLine } from './dailyLine';
import { isTimed } from '../state/timing';

export interface ResultShare {
  /** the line sent to a friend */
  text: string;
  /** what it shares is the puzzle alone, with no time: the button says Share puzzle */
  puzzleOnly: boolean;
}

export interface ResultShareIn {
  info: Pick<GameInfo, 'puzzle' | 'level' | 'score' | 'dailyNo' | 'dailyKey' | 'practiceTech' | 'fromPosition' | 'opening'>;
  /** the solve's time, whole seconds */
  secs: number;
  assisted: boolean;
  /** the solution was handed over during play (gameStore.ts, untimed) */
  untimed: boolean;
  /** a daily's or a door's result as kept (gameStore.ts, recordDaily); absent for any other game */
  kept?: PlayedDaily;
  /** the door, for a game that is one, with its date and whether a friend can open it */
  door?: { year: number; door: number; date: string; open: boolean };
  /** the day's or the door's statistics, and the time sent for it */
  stats?: PublicStats;
  submitted?: number;
}

export function resultShare(t: Translator, p: ResultShareIn): ResultShare {
  const { info, secs, assisted, untimed, kept, door } = p;
  if (kept && door) return { text: doorLine(t, door, kept, p.stats, p.submitted), puzzleOnly: !!kept.untimed };
  if (kept && info.dailyNo) return { text: dailyLine(t, info.dailyNo, kept, p.stats, p.submitted), puzzleOnly: !!kept.untimed };
  const timed = isTimed(info, untimed);
  const link = shareUrl({
    lang: t.lang,
    puzzle: info.puzzle,
    level: info.level,
    score: info.score,
    // a time that does not count sets no time to beat
    vs: timed ? secs : undefined
  });
  if (!timed) return { text: link, puzzleOnly: true };
  const vars = { level: t.level(info.level), score: info.score, time: clockOf(secs), link };
  return {
    text: assisted
      ? t('I solved this {level} sudoku (HoDoKu rating {score}) in {time} with assistance on sudokUI. Can you beat that? {link}', vars)
      : info.opening
      ? t('I solved this {level} sudoku (HoDoKu rating {score}) in {time} on sudokUI with imported pencil marks. Can you beat that? {link}', vars)
      : t('I solved this {level} sudoku (HoDoKu rating {score}) in {time}, no assists, every mark my own on sudokUI. Can you beat that? {link}', vars),
    puzzleOnly: false
  };
}
