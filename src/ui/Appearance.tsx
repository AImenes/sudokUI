import React, { useLayoutEffect } from 'react';
import { useT } from '../content/i18n';
import { CHARCOAL, useSettings, type Appearance, type Mark, type Theme } from '../state/settings';
import { tellDoorLook } from './theme';
import { RatingGauge } from './RatingGauge';

// Only the seven small vector illustrations are bundled. No launcher PNGs.
const artwork = import.meta.glob('../../promo/brand/icons/*/app.svg', {
  query: '?url', eager: true, import: 'default'
}) as Record<string, string>;

const icon = (mark: Mark) => artwork[`../../promo/brand/icons/${mark}/app.svg`];

export function useAppearance(winter: boolean) {
  const { mark, buttonStyle, font, appFont } = useSettings();
  const image = mark === 'winter' && !winter ? undefined : icon(mark);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.font = font;
    root.dataset.appFont = appFont;
    root.dataset.buttons = buttonStyle;
    root.classList.toggle('custom-mark', !!image);
    if (image) root.style.setProperty('--app-mark', `url("${image}")`);
    else root.style.removeProperty('--app-mark');
    const tab = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
    if (tab) tab.href = image || '/icon.svg';
  }, [image, font, appFont, buttonStyle]);
}

const marks = ['adaptive', 'charcoal', 'ivory', 'graph', 'terminal', 'press', 'draft', 'winter'] as const;
const names = { charcoal: 'Charcoal', ivory: 'Ivory', graph: 'Graph', terminal: 'Terminal', press: 'Press', draft: 'Draft', winter: 'Winter' };
const presets: Record<string, Appearance & { theme: Theme }> = {
  Charcoal: CHARCOAL,
  Paper: { theme: 'light', mark: 'adaptive', font: 'bitter', appFont: 'dm', buttonStyle: 'smooth' },
  Terminal: { theme: 'forest', mark: 'terminal', font: 'mono', appFont: 'classic', buttonStyle: 'smooth' },
  Petal: { theme: 'rose', mark: 'adaptive', font: 'rounded', appFont: 'dm', buttonStyle: 'smooth' },
  Original: { theme: 'dark', mark: 'adaptive', font: 'classic', appFont: 'classic', buttonStyle: 'regular' },
  Winter: { theme: 'christmas', mark: 'winter', font: 'hand', appFont: 'dm', buttonStyle: 'smooth' }
};

export function Preview({ theme }: { theme: Theme }) {
  return (
    <span className="pref-sample" data-sample={theme} aria-hidden="true">
      <span>2</span><span /><b>7</b><span /><span>3</span>
    </span>
  );
}

export function Presets({ winter }: { winter: boolean }) {
  const s = useSettings();
  const t = useT();
  const available = Object.entries(presets).filter(([, preset]) => winter || preset.theme !== 'christmas');
  const current = available.find(([, preset]) =>
    (Object.keys(preset) as (keyof typeof preset)[]).every(key => s[key] === preset[key])
  )?.[0];
  return (
    <div className="setting-row stack pref-presets" role="group" aria-label={t('Presets')}>
      <div className="setting-text">
        <span>{t('Presets')}</span>
        <output>{current ?? t('Custom||a combination of appearance settings')}</output>
        <small>{t('Each preset combines a theme, button style, fonts and logo. You can change any of them below.')}</small>
      </div>
      <div className="pref-grid">
        {available.map(([name, preset]) => {
          const selected = name === current;
          return (
            <button key={name} aria-pressed={selected} onClick={() => {
              const { font, mark, appFont, buttonStyle } = s;
              const beforeWinter = preset.theme === 'christmas' ? s.beforeWinter ?? { font, mark, appFont, buttonStyle } : null;
              s.set({ ...preset, beforeWinter });
              tellDoorLook();
            }}>
              <span className="preset-art" data-sample={preset.theme} aria-hidden="true" style={{fontFamily: `var(--font-${preset.font})`}}>
                {preset.mark === 'adaptive' ? <i className="sample-mark" /> : <img src={icon(preset.mark)} alt="" />}
                <span>2<b>4</b>7</span>
              </span>
              <span>{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ButtonChoice() {
  const s = useSettings();
  const t = useT();
  return (
    <div className="setting-row stack choice-row" role="group" aria-label={t('Button style')}>
      <div className="setting-text"><span>{t('Button style')}</span></div>
      <div className="segmented button-choice">
        {(['regular', 'smooth'] as const).map(style => (
          <button key={style} className={style === s.buttonStyle ? 'active' : ''} aria-pressed={style === s.buttonStyle}
            onClick={() => s.set({ buttonStyle: style })}>
            <span aria-hidden="true" data-icons={style}><i data-sign="sun">☀️</i><i data-sign="learn">🎓</i><i data-sign="import">⇅</i></span>
            {style === 'regular' ? t('Regular') : t('Smoothened')}
          </button>
        ))}
      </div>
    </div>
  );
}

export function MarkChoice({ winter }: { winter: boolean }) {
  const s = useSettings();
  const t = useT();
  return (
    <details className="pref-marks">
      <summary>{t('Logo and tab icon')}</summary>
      <p>{t('Changes the logo in the app and browser tab. The installed icon stays Charcoal.')}</p>
      <div className="pref-grid">
        {marks.map(mark => (!winter && mark === 'winter') ? null :
          <button key={mark} aria-pressed={mark === (s.mark === 'winter' && !winter ? 'adaptive' : s.mark)}
            onClick={() => s.set({ mark })}>
            {mark === 'adaptive' ? <i className="sample-mark" /> : <img alt="" src={icon(mark)} />}
            <span>{mark === 'adaptive' ? t('Match theme') : names[mark]}</span>
          </button>)}
      </div>
    </details>
  );
}

export function HeaderSample({ hidden }: { hidden: boolean }) {
  const s = useSettings();
  const t = useT();
  return (
    <div aria-hidden="true" className="pref-header-sample">
      <span className="brand-mark" />
      {hidden ? <span className="level-badge level-hidden">{t('hidden||the difficulty, until the puzzle is solved')}</span> : <>
        <span className="level-badge level-easy">{t.level('Easy')}</span>
        <strong>234</strong>
        {s.showGauge && <RatingGauge level="Easy" score={234} puzzle="preview" />}
      </>}
      {s.showTimer && <span className="timer">6:42</span>}
    </div>
  );
}
