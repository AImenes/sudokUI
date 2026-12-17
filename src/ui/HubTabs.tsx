// Learn is one place with two parts: Practice (every technique that can be
// practised, and the player's record) and Theory (the guide). Each lives in
// its own dialog, and this switch at the top of both moves between them:
// a tab row, with the rest of the dialog as the chosen tab's panel
// (tabRow.ts: its keys, and the focus a key carries to the dialog it opens).
// It is drawn as the Share dialog's switch is, one box with two halves,
// the chosen one in the heavier edge (docs/learn.md, "The top"): which
// part, where Theory's own row under it, a line of words, says which page.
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
  const tabs: { key: Hub; label: string; go?: () => void }[] = [
    { key: 'practice', label: msg('Practice||the Learn tab'), go: onPractice },
    { key: 'theory', label: msg('Theory'), go: onTheory }
  ];
  const row = useTabRow(['practice', 'theory'] as const, active, (key) => tabs.find((tab) => tab.key === key)?.go?.(), 'hub');
  return (
    <>
      <div className="hub-tabs" aria-label={t('Learn')} {...row.row}>
        {tabs.map((tab) => (
          <button key={tab.key} {...row.tab(tab.key)} onClick={tab.key === active ? undefined : tab.go}>
            {t(tab.label)}
          </button>
        ))}
      </div>
      <div className="hub-panel" {...row.panel}>
        {children}
      </div>
    </>
  );
}
