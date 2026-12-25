// The way to You from the top bar of a wide screen: the player's title and
// number beside the timer (App.tsx; when the bar is short of room it is the
// first to go, RatingGauge.tsx, useRatingFit). The help draws it too
// (buttonHelp.tsx).
import { useT } from '../content/i18n';
import { points } from '../content/points';
import { useGame } from '../state/gameStore';
import { useYourRating } from '../state/ratingHistory';
import { useSettings } from '../state/settings';
import { titleNames } from './titles';

/** what it says, or null while there is no title yet, it is switched off (You, What is shown), or a practice has its own line in the bar */
export function useYouChip(): { title: number; name: string; number: string; label: string } | null {
  const t = useT();
  const on = useSettings((s) => s.titleInBar);
  const practising = useGame((s) => !!s.info?.practiceTech);
  const you = useYourRating();
  if (!on || practising || !you || you.title === null || you.number === null) return null;
  const [name, number] = [titleNames(t)[you.title], points(you.number)];
  return { title: you.title, name, number, label: t('You: {title}, about {n}', { title: name, n: number }) };
}
