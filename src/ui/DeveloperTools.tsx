import React, { useEffect, useState } from 'react';
import { useT } from '../content/i18n';
import { clueCount } from '../engine/generator';
import type { DeveloperRating, WorkerRequest, WorkerResponse } from '../engine/worker';
import type { GameInfo } from '../state/gameStore';
import { Modal } from './Dialogs';

// Off or hidden means no work. Reuse the offline worker bundle in an
// isolated instance so this cannot queue ahead of imports or generation.
export function useDeveloperRating(puzzle: string | undefined) {
  const [answer, setAnswer] = useState<{ puzzle: string; result: DeveloperRating | null }>();
  useEffect(() => {
    if (!puzzle) {
      setAnswer(undefined);
      return;
    }
    let worker: Worker | undefined;
    let ended = false;
    const finish = (result: DeveloperRating | null) => {
      if (ended) return;
      ended = true;
      worker?.terminate();
      setAnswer({ puzzle, result });
    };
    try {
      worker = new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
        if (data.type === 'developerRating') finish(data.result);
      };
      worker.onerror = worker.onmessageerror = () => finish(null);
      worker.postMessage({ id: 1, kind: 'developerRating', puzzle } satisfies WorkerRequest);
    } catch {
      finish(null);
    }
    return () => {
      ended = true;
      worker?.terminate();
    };
  }, [puzzle]);

  // A fast change of boards can paint before the new effect runs.
  return answer && answer.puzzle === puzzle ? answer.result : undefined;
}

type Result = DeveloperRating | null | undefined;
const scoreText = (rating: Result) => rating === undefined ? '…' : rating?.score ?? '—';
const dev = '(dev)';

export function DeveloperButton({ rating, compare, onOpen }: { rating: Result; compare: boolean; onOpen: () => void }) {
  const t = useT();
  return (
    <button type="button" className="dev-button" onClick={onOpen} aria-haspopup="dialog" title={t('Puzzle details')}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18" /></svg>
      {compare ? <span>sudokUI <strong>{scoreText(rating)}</strong> {dev}</span> : t('Developer tools')}
    </button>
  );
}

export function DeveloperDialog({ info, rating, compare, onClose }: {
  info: GameInfo; rating: Result; compare: boolean; onClose: () => void;
}) {
  const t = useT();
  const ms = (n: number) => t('{n} ms', { n: n.toLocaleString(t.locale, { maximumFractionDigits: 1 }) });
  const generation = info.generation;
  const difference = rating && rating.score - info.score;
  return (
    <Modal className="dev-dialog" title={t('Puzzle details')} onClose={onClose}>
      {compare && (
        <div className="dev-comparison" role="status">
          <div>HoDoKu<strong>{info.score}</strong></div>
          <div>sudokUI {dev}<strong>{scoreText(rating)}</strong></div>
          {difference != null && (
            <div className="dev-delta">
              <span>sudokUI − HoDoKu</span>
              <b>{difference.toLocaleString(t.locale, { signDisplay: 'exceptZero', useGrouping: false })}</b>
            </div>
          )}
          {rating === null && <div className="dev-delta">{t('No sudokUI rating available')}</div>}
        </div>
      )}
      <dl>
        <div><dt>{t('Givens')}</dt><dd>{clueCount(info.puzzle)} / 81</dd></div>
        <div>
          <dt>{generation?.seeded ? t('Seed shuffle + rating') : t('Generation + rating')}</dt>
          <dd>{generation ? ms(generation.ms) : t('Not measured')}</dd>
        </div>
        {compare && rating && (
          <>
            <div><dt>{t('sudokUI steps')}</dt><dd>{rating.steps}</dd></div>
            <div><dt>{t('sudokUI rating time')}</dt><dd>{ms(rating.ms)}</dd></div>
          </>
        )}
      </dl>
      {compare && <p>{t('The comparison uses the original givens. HoDoKu remains the official rating.')}</p>}
    </Modal>
  );
}
