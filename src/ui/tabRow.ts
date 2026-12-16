// The keyboard of a tab row (role="tablist"), one for the three the app
// has: Learn's tabs, the switch between Practice and Theory over both of
// Learn's dialogs, and the two tabs of "Why sudokUI?".
//
// A tab row is one stop in the Tab order, the chosen tab. From it Left and
// Right go to the neighbour and choose it, around the ends, and Home and
// End go to the first and the last: the way a tab row answers wherever a
// keyboard user has met one. Each tab says which panel it controls
// (aria-controls), and the panel which tab names it. A press chooses as
// before.
//
// These rows stand in dialogs, where the board's own arrow keys rest
// (src/ui/App.tsx acts on no key but N while a dialog is open). A key the
// row answers to is the row's alone and goes no further: choosing Theory
// closes Practice's dialog before the guide's has arrived, and the same
// press, going on to the board's listener with no dialog on the page in
// that moment, moved the selection or a walked hint a step behind it.
import React from 'react';

/**
 * The row whose chosen tab should take the focus when the row is drawn
 * anew: choosing Practice or Theory closes one dialog and opens the other,
 * each with its own copy of the row, and a key must leave the focus on the
 * tab it chose, as it does in a row that stays.
 */
let carried: string | null = null;

/**
 * A tab row's attributes: `row` for the row itself, `tab(key)` for each
 * tab and `panel` for what the chosen tab shows. `keys` are the tabs in the
 * row's order, `chosen` the one that shows, and `choose` what a press on
 * another does. `carry` names a row that is drawn anew by its own choice
 * (above).
 */
export function useTabRow<K extends string>(keys: readonly K[], chosen: K, choose: (key: K) => void, carry?: string) {
  const id = React.useId();
  const tabId = (key: K) => `${id}tab-${key}`;
  const panelId = `${id}panel`;
  const row = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!carry || carried !== carry) return;
    carried = null;
    // once the dialog that opened has taken the focus for itself, as every dialog does (Dialogs.tsx, useDialog)
    void Promise.resolve().then(() => row.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus());
  }, [carry]);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const at = keys.indexOf(chosen);
    const last = keys.length - 1;
    const to = e.key === 'ArrowRight' ? (at === last ? 0 : at + 1) : e.key === 'ArrowLeft' ? (at === 0 ? last : at - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1;
    if (to < 0) return;
    // (Home and End would scroll the dialog; the board behind hears none of the four)
    e.preventDefault();
    e.stopPropagation();
    if (to === at) return;
    if (carry) {
      carried = carry;
      // (a row that was not drawn anew after all asks for nothing later)
      window.setTimeout(() => void (carried = null), 1000);
    }
    document.getElementById(tabId(keys[to]))?.focus();
    choose(keys[to]);
  };
  return {
    row: { role: 'tablist', ref: row, onKeyDown },
    tab: (key: K) => ({ role: 'tab', id: tabId(key), 'aria-selected': key === chosen, 'aria-controls': panelId, tabIndex: key === chosen ? 0 : -1 }),
    panel: { role: 'tabpanel', id: panelId, 'aria-labelledby': tabId(chosen) }
  };
}
