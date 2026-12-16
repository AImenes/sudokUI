// Learn is one place with two parts: Practice (every technique that can be
// practised, and the player's record) and Theory (the guide). Each lives in
// its own dialog, and this switch at the top of both moves between them:
// a tab row, with the rest of the dialog as the chosen tab's panel
// (tabRow.ts: its keys, and the focus a key carries to the dialog it opens).
import React from 'react';
import { useT, msg } from '../content/i18n';
import { useTabRow } from './tabRow';

export type Hub = 'practice' | 'theory';

export function HubTabs({
  active,
  onPractice,
  onTheory,
  children
}: {
  active: Hub;
  onPractice?: () => void;
  onTheory?: () => void;
  /** the part that shows: the rest of the dialog */
  children: React.ReactNode;
}) {
  const t = useT();
  // the drill, then the reading behind it. The first tab names a part, like
  // Theory, not the Practice button's action: its own key, so a language
  // can use a noun
  const tabs: { key: Hub; icon: string; label: string; go?: () => void }[] = [
    { key: 'practice', icon: '🎯', label: msg('Practice||the Learn tab'), go: onPractice },
    { key: 'theory', icon: '📖', label: msg('Theory'), go: onTheory }
  ];
  const row = useTabRow(['practice', 'theory'] as const, active, (key) => tabs.find((tab) => tab.key === key)?.go?.(), 'hub');
  return (
    <>
      <div className="segmented hub-tabs" aria-label={t('Learn')} {...row.row}>
        {tabs.map((tab) => (
          <button key={tab.key} {...row.tab(tab.key)} className={tab.key === active ? 'active' : ''} onClick={tab.key === active ? undefined : tab.go}>
            <span aria-hidden="true">{tab.icon}</span> {t(tab.label)}
          </button>
        ))}
      </div>
      <div {...row.panel}>{children}</div>
    </>
  );
}
