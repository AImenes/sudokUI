import React from 'react';
import { useT } from '../content/i18n';
import { playedFrom } from '../state/dailyStats';
import { useMedia } from './useMedia';

// iPadOS can request the desktop site and identify itself as a Mac.
// Never suggest installing from inside the installed app.
export function HomeScreenHelp() {
  const t = useT();
  const standalone = useMedia('(display-mode: standalone)');
  if (typeof navigator === 'undefined' || standalone || playedFrom() !== 'tab') return null;
  const nav = navigator as Navigator & { standalone?: boolean };
  const apple = /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  if (!apple || nav.standalone) return null;

  return (
    <details className="home-screen-help">
      <summary>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 15V2m-4 4 4-4 4 4M7 10H4v11h16V10h-3" />
        </svg>
        {t('Add to Home Screen')}
      </summary>
      <ol>
        <li>{t('Open sudokui.app in Safari and tap Share. If needed, tap More (…) first.')}</li>
        <li>{t('Scroll down and tap Add to Home Screen.')}</li>
        <li>{t('If you see Open as Web App, turn it on. Tap Add.')}</li>
      </ol>
    </details>
  );
}
