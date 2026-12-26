// The player's record by level (src/state/stats.ts), as a page of You shows
// it (You.tsx). It is kept on the device, and in the copy the player saves.
import React from 'react';
import { TIMED_SINCE, timedOf } from '../state/stats';
import type { Progress } from '../state/history';
import { LEVELS } from '../engine/ratings';
import { useT } from '../content/i18n';

const clock = (ms: number) => {
  const secs = Math.floor(ms / 1000);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
};

export function Records({ bands }: { bands: Progress['bands'] }) {
  const t = useT();
  const played = LEVELS.filter((l) => bands[l]);
  // a best kept before the record kept timed solves apart (stats.ts,
  // TIMED_SINCE): shown under its own name, never as the timed best
  const earlier = played.some((l) => bands[l]!.bestMs > 0);
  return (
    <>
      {/* the roles spelled out: on a phone the table is laid out as blocks
          (styles.css), and some browsers then drop a table's own roles */}
      <table className="practice-record" role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader">{t('Level')}</th>
            <th role="columnheader">{t('Solves')}</th>
            <th role="columnheader">{t('Unassisted')}</th>
            <th role="columnheader">{t('Best')}</th>
            <th role="columnheader">{t('Average')}</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {played.map((l) => {
            const b = bands[l]!;
            // the timed games alone (src/state/timing.ts): none yet is a
            // dash, not a time of zero
            const timed = timedOf(b);
            const none = t('No timed solve yet');
            return (
              <tr key={l} role="row" data-level={l}>
                <td role="cell">
                  <span className="level-dot" aria-hidden="true" />
                  {t.level(l)}
                </td>
                {/* each figure carries its column's name, which a phone shows beside it */}
                <td role="cell" data-label={t('Solves')}>{t.num(b.solves)}</td>
                <td role="cell" data-label={t('Unassisted')}>{t.num(b.unassisted)}</td>
                <td role="cell" data-label={t('Best')}>
                  {timed.solves ? clock(timed.bestMs) : <span title={none} aria-label={none}>–</span>}
                  {b.bestMs > 0 && (
                    <span className="record-earlier">{t('Best before {version}: {time}', { version: TIMED_SINCE, time: clock(b.bestMs) })}</span>
                  )}
                </td>
                <td role="cell" data-label={t('Average')}>
                  {timed.solves ? clock(timed.totalMs / timed.solves) : <span title={none} aria-label={none}>–</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>{t('Best and Average count timed solves only. Viewing Steps during play leaves a solve untimed.')}</p>
      {earlier && <p>{t('Earlier records may include solution walkthroughs.')}</p>}
    </>
  );
}
