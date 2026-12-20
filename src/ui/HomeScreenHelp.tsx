import React from 'react';
import { useT } from '../content/i18n';
import { playedFrom } from '../state/dailyStats';
import { useMedia } from './useMedia';

// Keep both sets of instructions available, even when helping someone
// on another device. Installed copies don't need an invitation to install.
export function HomeScreenHelp() {
  const t = useT();
  const standalone = useMedia('(display-mode: standalone)');
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || standalone || playedFrom() !== 'tab') return null;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone) return null;

  const ios = (
    <div>
      <strong>{t('iPhone or iPad')}</strong>
      <ol>
        <li>{t('Open sudokui.app in Safari and tap Share. If needed, tap More (…) first.')}</li>
        <li>{t('Scroll down and tap Add to Home Screen.')}</li>
        <li>{t('If you see Open as Web App, turn it on. Tap Add.')}</li>
      </ol>
    </div>
  );
  const android = (
    <div>
      <strong>Android</strong>
      <ol>
        <li>{t('Open sudokui.app in Chrome and tap ⋮.')}</li>
        <li>{t('Tap Add to Home screen or Install app.')}</li>
        <li>{t('Tap Install to confirm.')}</li>
      </ol>
    </div>
  );
  const androidFirst = /Android/i.test(nav.userAgent);
  const appleMobile = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  return (
    <details className="home-screen-help">
      <summary>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
        </svg>
        {t('Install app')}
      </summary>
      {!androidFirst && !appleMobile && (
        <div>
          <strong>{t('Computer')}</strong>
          <p>{t('In Chrome or Edge, select the install icon in the address bar if available.')}</p>
        </div>
      )}
      {androidFirst ? android : ios}
      {androidFirst ? ios : android}
    </details>
  );
}
