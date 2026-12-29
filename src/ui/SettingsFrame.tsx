import React, { useLayoutEffect, useRef, useState } from 'react';
import { LANGS, useT } from '../content/i18n';
import { useSettings } from '../state/settings';
import { openYou } from '../state/you';
import { headingWords, nameIfHeadingBroken } from './headingWords';
import { Modal } from './Dialogs';
import { HomeScreenHelp } from './HomeScreenHelp';
import { useMedia } from './useMedia';
import { BuildLinks } from './BuildLinks';
import { TestersNote } from './testersNote';
import { partOrStandIn } from './lazyPart';

function LicencesUnavailable() {
  const t = useT();
  return <p role="alert">{t('The licences could not be loaded. Reconnect and reload to try again.')}</p>;
}

// A separate chunk, precached with the app, first read when the page opens.
const Licences = React.lazy(partOrStandIn(() => import('./Licences').then(m => m?.Licences), LicencesUnavailable));

const icons = {
  appearance: 'M13 21a9 9 0 1 1 8-9c0 5-5 2-7 4s3 5-1 5ZM8 9h.3M12 6h.3M16 8h.3M6 13h.3',
  ratings: 'M4 19v-4h3v4zM10.5 19V9h3v10zM17 19V4h3v15z',
  playing: 'M3 3h18v18H3ZM3 10h18M13 10v11',
  highlights: 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 2v5m0 10v5M2 12h5m10 0h5',
  pencil: 'M4 15 16.5 2.5 21.5 7.5 9 20 3 21ZM13.5 5.5 18.5 10.5',
  hints: 'M9 17C9 13 5 13 5 9a7 7 0 1 1 14 0c0 4-4 5-4 8ZM10 21h4',
  practice: 'M1 8 12 3 23 8 12 13ZM6 11v7q6 4 12 0v-7M22 9v7',
  data: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM9 12l2 2 4-5',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
  you: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7'
};
export type Section = Exclude<keyof typeof icons, 'globe' | 'you' | 'back' | 'next'>;

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]} /></svg>;
}

function Language() {
  const t = useT();
  return (
    <label className="pref-language" title={t('The whole app, including hints and everything under Learn')}>
      <Icon name="globe" />
      <select aria-label={t('Language')} value={t.lang} onChange={e => {
        const lang = LANGS.find(l => l.value === e.currentTarget.value);
        if (lang) useSettings.getState().set({ lang: lang.value });
      }}>
        {LANGS.map(l => <option key={l.value} lang={l.tag} value={l.value}>{l.name}</option>)}
      </select>
    </label>
  );
}

type Pane = React.ReactElement<{ section: Section; title: string }>;
type Page = Section | 'licences';

export function SettingsFrame({ onClose, links, children }: {
  onClose: () => void;
  links: React.ReactNode;
  children: Pane[];
}) {
  const t = useT();
  const small = useMedia('(max-width: 730px)');
  const [selected, choose] = useState<Page | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLElement>(null);
  const recent = useRef<Page | null>(null);
  const active = selected ?? (small ? null : 'appearance');
  const items = React.Children.toArray(children) as Pane[];
  const licences = t('Licences & source');
  const pageTitle = active === 'licences' ? licences : items.find(p => p.props.section === active)?.props.title;
  const descriptions: Record<Section, string> = {
    appearance: t('Theme, buttons and typefaces'),
    playing: t('Timer, scrolling and cell selection'),
    ratings: t('Puzzle difficulty, progress and titles'),
    highlights: t('Matching digits, cells and conflicts'),
    pencil: t('Position and automatic candidates'),
    hints: t('Techniques, uniqueness and assist prompts'),
    practice: t('Where a practice puzzle starts'),
    data: t('Daily times and anonymous play counts')
  };

  useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
    if (!small) return;
    if (active) {
      panel.current?.focus({ preventScroll: true });
      recent.current = active;
    } else if (recent.current) {
      list.current?.querySelector<HTMLElement>(`[data-section="${recent.current}"]`)?.focus();
    }
  }, [active, small]);

  const back = () => {
    if (!small || !active) return false;
    choose(null);
    return true;
  };
  const title = t('Settings');
  const heading = small && pageTitle ? pageTitle : title;

  return (
    <Modal title={title} className="settings-dialog" onClose={onClose} header={
      <>
        {small && active && <button className="pref-back" onClick={back} aria-label={title}><Icon name="back" /></button>}
        <h3>{headingWords(heading)}</h3>
        {(!small || !active) && <Language />}
        <button className="close-btn pref-done" onClick={onClose}>{t('Done')}</button>
      </>
    }>
      <div className="pref-body">
        <aside className="pref-index" hidden={small && !!active} ref={list}>
          <HomeScreenHelp />
          <TestersNote />
          <button type="button" className="pref-you" aria-label={nameIfHeadingBroken(`${t('You||the page with your own progress')} ${t('Progress, records and backups')}`)} onClick={() => openYou()}>
            <Icon name="you" />
            <span>
              {t('You||the page with your own progress')}
              <small>{headingWords(t('Progress, records and backups'))}</small>
            </span>
            <Icon name="next" />
          </button>
          <nav className="pref-sections" aria-label={title}>
            {items.map(({ props: { section, title: label } }) => (
              <button type="button" key={section} data-section={section} aria-current={active === section ? 'true' : undefined}
                onClick={() => choose(section)}>
                <Icon name={section} />
                <span>{headingWords(label)}{small && <small>{descriptions[section]}</small>}</span>
                {small && <Icon name="next" />}
              </button>
            ))}
          </nav>
          <nav className="project-links" aria-label="sudokUI">
            {links}
            <button type="button" data-section="licences" aria-current={active === 'licences' ? 'true' : undefined}
              onClick={() => choose('licences')}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h5" /></svg>
              {licences}
            </button>
          </nav>
          <BuildLinks />
        </aside>
        <div className="pref-panel" ref={panel} tabIndex={-1} aria-label={pageTitle} role="region" hidden={!active}>
          {items.map(item => (
            <section key={item.props.section} hidden={item.props.section !== active}>{item}</section>
          ))}
          {active === 'licences' && (
            <section>
              <h4 className="setting-group">{headingWords(licences)}</h4>
              <React.Suspense fallback={<p role="status">{t('Loading…')}</p>}>
                <Licences />
              </React.Suspense>
            </section>
          )}
        </div>
      </div>
    </Modal>
  );
}
