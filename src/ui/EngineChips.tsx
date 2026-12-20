// Which engines have a technique (src/engine/published.ts, enginesOf): the
// labels beside each technique in Learn and Practice (the owner, 19 December
// 2026). Every technique of the catalogue is sudokUI's; "HoDoKu" stands
// beside it where HoDoKu's rating uses it, dimmed where HoDoKu has it but
// leaves it out of its rating by default. Neither label ranks the other.
import { enginesOf } from '../engine/published';
import type { Tech } from '../engine/ratings';
import { useT } from '../content/i18n';

export function EngineChips({ tech }: { tech: Tech }) {
  const t = useT();
  const engines = enginesOf(tech);
  return (
    <span className="engine-chips">
      {engines !== 'own' && (
        <span
          className={`engine-chip hodoku${engines === 'off' ? ' off' : ''}`}
          title={engines === 'off' ? t('In HoDoKu, but off in its rating by default') : t("In HoDoKu's rating")}
        >
          HoDoKu
          {engines === 'off' && <span className="sr-only"> {t('(off by default)||HoDoKu leaves the technique out of its rating')}</span>}
        </span>
      )}
      <span className="engine-chip sudokui" title={t('Listed in the sudokUI guide')}>
        sudokUI
      </span>
    </span>
  );
}
