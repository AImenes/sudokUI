// What the daily's win screen and its share line say about the day's
// times (docs/online-goals.md, phase 2): how many solved it unassisted,
// and from ten of them a rounded typical time, never where one time stands (the
// server keeps the times to itself: worker/daily.ts); and the
// spoiler-free line a player sends to friends. One copy for the win
// screen and for the Share dialog, which offers the line again after the
// win screen has closed (src/ui/Dialogs.tsx).
import type { PlayedDaily } from '../state/dailyStats';
import type { Translator } from './i18n';
import { dailyPath, PUBLIC_FROM } from './dailies';
import type { PublicStats } from './dailies';
import { clockOf } from './share';
import { SITE } from './home';
import { adventPath } from './advent';
import { ADVENT_URLS } from './staticRoutes';

/** the typical time as it is said: in whole minutes, all its rounding keeps (dailies.ts, coarseMedian) */
const minutesOf = (t: Translator, seconds: number) => t.num(Math.round(seconds / 60));

/**
 * What the win screen says of the day's times: how many solved it
 * unassisted, and from ten of them (dailies.ts, PUBLIC_FROM: the server
 * sends a median only then) the rounded typical time. Never where a time stands.
 * Null while nobody has sent a time.
 */
export function fieldLine(t: Translator, stats: PublicStats): string | null {
  if (stats.count <= 0) return null;
  const count = t.num(stats.count);
  return stats.median === null || stats.count < PUBLIC_FROM
    ? t('Solved unassisted by {count} so far', { count })
    : t('Solved unassisted by {count} so far, typical time about {minutes} min', { count, minutes: minutesOf(t, stats.median) });
}

/**
 * The same as the share line says it, after the time and "unassisted":
 * the count of unassisted solves, and from ten the rounded typical time. Null
 * while nobody has sent a time.
 */
export function fieldPhrase(t: Translator, stats: PublicStats): string | null {
  if (stats.count <= 0) return null;
  const count = t.num(stats.count);
  if (stats.median !== null && stats.count >= PUBLIC_FROM) return t('{count} unassisted solves so far, typical time about {minutes} min', { count, minutes: minutesOf(t, stats.median) });
  return stats.count === 1 ? t('{count} unassisted solve so far', { count }) : t('{count} unassisted solves so far', { count });
}

/**
 * A daily's share line, the spoiler-free line of docs/online-goals.md:
 * the day's number, band, HoDoKu rating (by its name: sudokUI has a rating
 * of its own too, and what is shared is HoDoKu's whatever the player has
 * chosen to see) and time, assisted or unassisted, and the
 * day's count (from ten times, with the rounded typical time) once that very time
 * is among the day's (an assisted time is in nobody's statistics, and a
 * later solve's time is not the one the server holds). Built from the solve as the device keeps it
 * (src/state/dailyStats.ts, played), so the win screen and the Share
 * dialog say the same. The link is the day's address, with the time to
 * beat. A solve the solution was handed over for has no time to share
 * (src/state/timing.ts): its line is the day's puzzle alone.
 */
export function dailyLine(t: Translator, no: number, played: PlayedDaily, stats: PublicStats | undefined, submitted: number | undefined): string {
  const standing = !played.assisted && stats && submitted === played.seconds ? fieldPhrase(t, stats) : null;
  const vars = {
    no,
    level: t.level(played.level),
    score: played.score,
    time: clockOf(played.seconds),
    standing: standing ?? '',
    link: SITE + dailyPath(t.lang, played.date, played.untimed ? undefined : played.seconds)
  };
  if (played.untimed) return t('sudokUI Daily #{no} · {level} (HoDoKu {score}) · {link}', vars);
  if (played.assisted) return t('sudokUI Daily #{no} · {level} (HoDoKu {score}) · {time} · assisted · {link}', vars);
  return standing
    ? t('sudokUI Daily #{no} · {level} (HoDoKu {score}) · {time} · unassisted · {standing} · {link}', vars)
    : t('sudokUI Daily #{no} · {level} (HoDoKu {score}) · {time} · unassisted · {link}', vars);
}

/**
 * A door of the advent calendar's share line, spoiler-free as the daily's:
 * the door, the time, the band and HoDoKu's rating, assisted or unassisted, and
 * the door's count (from ten times, with the rounded typical time) once that very
 * time is among the door's. The link
 * is the door's address, with the time to beat; a solve the solution was
 * handed over for shares the door alone. Outside its season a friend can
 * still visit the calendar, but cannot start the door or take a challenge.
 */
export function doorLine(
  t: Translator,
  door: { year: number; door: number; open: boolean },
  played: PlayedDaily,
  stats: PublicStats | undefined,
  submitted: number | undefined
): string {
  const standing = !played.assisted && stats && submitted === played.seconds ? fieldPhrase(t, stats) : null;
  const vars = {
    door: door.door,
    level: t.level(played.level),
    score: played.score,
    time: clockOf(played.seconds),
    standing: standing ?? '',
    link: SITE + (door.open ? adventPath(t.lang, door.year, door.door, played.untimed ? undefined : played.seconds) : ADVENT_URLS[t.lang])
  };
  if (played.untimed) return t('I opened door {door} of the sudokUI advent calendar · {level} (HoDoKu {score}) · {link}', vars);
  if (played.assisted) return t('I opened door {door} of the sudokUI advent calendar in {time} · {level} (HoDoKu {score}) · assisted · {link}', vars);
  return standing
    ? t('I opened door {door} of the sudokUI advent calendar in {time} · {level} (HoDoKu {score}) · unassisted · {standing} · {link}', vars)
    : t('I opened door {door} of the sudokUI advent calendar in {time} · {level} (HoDoKu {score}) · unassisted · {link}', vars);
}
