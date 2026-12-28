// The way to You from the top bar: the badge alone, or the title beside the
// timer, with the number where sudokUI's score is on the board (App.tsx; when the bar is short of room it is the
// first to go, RatingGauge.tsx, useRatingFit). The help draws it too
// (buttonHelp.tsx).
import { useT } from '../content/i18n';
import { points } from '../content/points';
import { useGame } from '../state/gameStore';
import { useYourRating } from '../state/ratingHistory';
import { useShowsOwnRating } from '../state/playerRating';
import { useSettings } from '../state/settings';
import { titleNames } from './titles';

/** what it says, or null while there is no title yet, it is switched off (You, What is shown), or a practice has its own line in the bar */
export function useYouChip(): { title: number; name: string; number: string; label: string } | null {
  const t = useT();
  const on = useSettings((s) => s.titleInBar);
  const practising = useGame((s) => !!s.info?.practiceTech);
  const you = useYourRating();
  const own = useShowsOwnRating();
  if (!on || practising || !you || you.title === null || you.number === null) return null;
  const name = titleNames(t)[you.title];
  // beside HoDoKu's score the title stands alone: the player's number is on
  // another scale, and the two would be read as one. You names the scale
  if (!own) return { title: you.title, name, number: '', label: t('You: {title}', { title: name }) };
  const number = points(you.number);
  return { title: you.title, name, number, label: t('You: {title}, about {n}', { title: name, n: number }) };
}
