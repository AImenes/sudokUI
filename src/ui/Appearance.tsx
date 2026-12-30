import { controlArt } from './controlArt';
import React, { useLayoutEffect } from 'react';
import { useShowsOwnRating } from '../state/playerRating';
import { HodokuMark } from './HodokuMark';
import { useT } from '../content/i18n';
import { availablePresets, presetName, useSettings, type Mark, type Theme, type ThemeChoice } from '../state/settings';
import { tellDoorLook } from './theme';
import { RatingGauge } from './RatingGauge';
import { TitleIcon } from './titles';
import { useYouChip } from './youChip';

// Only the seven small vector illustrations are bundled. No launcher PNGs.
const artwork = import.meta.glob('../../promo/brand/icons/*/app.svg', {
  query: '?url', eager: true, import: 'default'
}) as Record<string, string>;

const icon = (mark: Mark) => artwork[`../../promo/brand/icons/${mark}/app.svg`];
const markFor = (mark: Mark, theme: ThemeChoice) => mark === 'adaptive' && theme === 'christmas' ? 'winter' : mark;

function SampleMark({ mark, theme }: { mark: Mark, theme: ThemeChoice }) {
  const chosen = markFor(mark, theme);
  return chosen === 'adaptive' ? <i className="sample-mark" /> : <img src={icon(chosen)} alt="" />;
}

export function useAppearance(winter: boolean, shown: Theme) {
  const { mark, buttonStyle, font, appFont, scoreLine } = useSettings();
  // The star follows the green theme when the player chose Match theme.
  // A specific year-round logo always wins, including on an Advent door.
  const active = markFor(mark, shown);
  const image = active === 'winter' && !winter ? undefined : icon(active);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.font = font;
    root.dataset.appFont = appFont;
    root.dataset.buttons = buttonStyle;
    root.toggleAttribute('data-plain-score', !scoreLine);
    root.classList.toggle('custom-mark', !!image);
    if (image) root.style.setProperty('--app-mark', `url("${image}")`);
    else root.style.removeProperty('--app-mark');
    const tab = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
    if (tab) tab.href = image || '/icon.svg';
  }, [image, font, appFont, buttonStyle, scoreLine]);
}

const marks = ['adaptive', 'charcoal', 'ivory', 'graph', 'terminal', 'press', 'draft', 'winter'] as const;
const names = { charcoal: 'Charcoal', ivory: 'Ivory', graph: 'Graph', terminal: 'Terminal', press: 'Press', draft: 'Draft', winter: 'Winter' };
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
  const available = availablePresets(s, winter);
  const current = presetName(s);
  const custom = t('Custom||a combination of appearance settings');
  return (
    <div className="setting-row stack pref-presets" role="group" aria-label={t('Presets')}>
      <div className="setting-text">
        <span>{t('Presets')}</span>
        <output>{current === 'Custom' ? custom : current}</output>
        <small>{t('Presets combine the theme, buttons, fonts and logo. Changes below are saved as Custom.')}</small>
      </div>
      <div className={winter ? 'pref-grid in-season' : 'pref-grid'}>
        {available.map(([name, preset]) => {
          const selected = name === current;
          return (
            <button
              key={name}
              className={name === 'Custom' ? 'personal-preset' : undefined}
              aria-pressed={selected}
              onClick={() => {
                s.choosePreset(name);
                tellDoorLook();
              }}
            >
              <span className="preset-art" data-type={preset.font} data-sample={preset.theme} aria-hidden="true" style={{fontFamily: `var(--font-${preset.font})`}}>
                <SampleMark mark={preset.mark} theme={preset.theme} />
                <span>2<b>4</b>7</span>
              </span>
              <span>{name === 'Custom' ? custom : name}</span>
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
            <span aria-hidden="true" data-icons={style}>
              <i {...controlArt('⌫', style)} />
              <i {...controlArt('🎓', style)} />
              <i {...controlArt('💡', style)} />
            </span>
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
    <details className="pref-marks" open>
      <summary>{t('Logo and tab icon')}</summary>
      <p>{t('Changes the logo in the app and browser tab. The installed icon stays Charcoal.')}</p>
      <div className="pref-grid">
        {marks.map(mark => (!winter && mark === 'winter') ? null :
          <button key={mark} aria-pressed={mark === (s.mark === 'winter' && !winter ? 'adaptive' : s.mark)}
            onClick={() => s.set({ mark })}>
            <SampleMark mark={mark} theme={s.theme} />
            <span>{mark === 'adaptive' ? t('Match theme') : names[mark]}</span>
          </button>)}
      </div>
    </details>
  );
}

export function HeaderSample({ hidden }: { hidden: boolean }) {
  const s = useSettings();
  const own = useShowsOwnRating();
  const chip = useYouChip();
  const t = useT();
  return (
    <div aria-hidden="true" className="pref-header-sample">
      <small className="sample-caption">{t('Example header')}</small>
      <span className="brand-mark" />
      {hidden ? <span className="level-badge level-hidden">{t('hidden||the difficulty, until the puzzle is solved')}</span> : <>
        <span className="level-badge level-easy">{t.level('Easy')}</span>
        {own ? <strong>770</strong> : <strong><HodokuMark />234</strong>}
        {s.showGauge && !own && <RatingGauge level="Easy" score={234} puzzle="preview" />}
      </>}
      {(chip || s.showTimer) && (
        <span className="sample-player">
          {chip && <TitleIcon title={chip.title} />}
          {s.showTimer && <span className="timer">6:42</span>}
        </span>
      )}
    </div>
  );
}
