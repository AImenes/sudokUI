// The Share dialog's picture of the board (docs/share.md; docs/reach-plan-2026-11.md,
// build item 3): a live preview, three ticks (what the board draws in its
// empty cells, the auto candidates or the player's own pencil marks; the
// player's colours; the line naming the site) and the buttons that hand
// the PNG on, under the dialog's Picture tile and only there.
// The picture is drawn on the device (src/content/boardImage.ts), always
// light, and made into a PNG as soon as the dialog opens or a tick
// changes (src/ui/boardPng.ts), whichever way of sharing is chosen then,
// so a tap hands it to the share sheet before anything is awaited
// (src/ui/send.ts). On a phone or a tablet that shares files, Share opens
// the sheet and Save image saves a file beside it; elsewhere the picture is
// copied or saved as a file. The picture itself never goes to sudokui.app;
// the caller counts that one went, by kind and way only.
import React, { useEffect, useMemo, useState } from 'react';
import type { Step } from '../engine/steps';
import type { Frame } from '../engine/hintFrames';
import { positionSvg, hasMarksToDraw } from '../content/boardImage';
import type { PictureCell } from '../content/boardImage';
import { svgToPng } from './boardPng';
import { sendFile, saveFile, copyImage, canCopyImage } from './send';
import type { Sent } from './send';
import { useT } from '../content/i18n';
import { useSettings } from '../state/settings';

export { IMAGE_KEY, readChoice, keepFooter, canSharePicture } from './imageChoice';
export type { ImageChoice } from './imageChoice';
import { readChoice, keepChoice, canSharePicture } from './imageChoice';
import type { ImageChoice } from './imageChoice';

/**
 * A button's words and, in their place for a moment, what became of the
 * press ("✓ Copied"): both stand in one spot, the one not shown unseen, so
 * the button is as wide and as high as the larger of the two and nothing
 * moves when one gives way to the other. The unseen words are no part of
 * the button's name.
 */
export function Said({ words, told, done }: { words: string; told: string; done: boolean }) {
  return (
    <span className="share-said">
      <span className={done ? 'unseen' : undefined}>{words}</span>
      <span className={done ? undefined : 'unseen'}>{told}</span>
    </span>
  );
}

export function ShareImage({
  cells,
  autoCandidates,
  step,
  frame,
  footer,
  name,
  shown,
  onSent
}: {
  cells: readonly PictureCell[];
  autoCandidates: boolean;
  /** a hint drawn on the board, at the walk's frame shown or in full */
  step?: Step | null;
  frame?: Frame | null;
  /** the line under the board when the tick is on */
  footer: string;
  /** the file's name, without the technique's: 'sudokui-hint.png' */
  name: string;
  /** Picture is the way chosen: the preview, its ticks and its buttons show. Unshown, the PNG is made all the same, so it is at hand when the tile is pressed */
  shown: boolean;
  /** a picture went: shared, copied or saved */
  onSent: (outcome: Sent) => void;
}) {
  const t = useT();
  const [choice, setChoice] = useState(readChoice);
  const coloured = cells.some((c) => c.colors.length > 0);
  // the tick for what the empty cells draw, only when they draw something:
  // named for it, the auto candidates or the player's own marks
  // the marks laid out as the player's board lays them out, and out of
  // sight while "Hide marks" hides them there: the picture is of the
  // board as the player sees it, so the tick has nothing to offer then
  const cornerStyle = useSettings((s) => s.cornerStyle);
  const hideMarks = useSettings((s) => s.hideMarks);
  const marked = !hideMarks && hasMarksToDraw(cells, autoCandidates);
  const svg = useMemo(
    () =>
      positionSvg({
        cells,
        autoCandidates,
        candidates: choice.candidates,
        colours: coloured && choice.colours,
        step,
        frame,
        footer: choice.footer ? footer : undefined,
        title: t('Picture of a sudoku board'),
        cornerStyle,
        hideMarks
      }),
    [cells, autoCandidates, choice, coloured, step, frame, footer, t, cornerStyle, hideMarks]
  );
  const preview = useMemo(() => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, [svg]);
  // the PNG, made as soon as the picture changes, so a tap has it at hand
  const [file, setFile] = useState<File | null>(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    let live = true;
    // a new picture: no file until it is made, and no failure until this one fails
    setFile(null);
    setBroken(false);
    svgToPng(svg)
      .then((png) => live && setFile(new File([png], name, { type: 'image/png' })))
      .catch(() => live && setBroken(true));
    return () => {
      live = false;
    };
  }, [svg, name]);
  // the button that says what became of its press, for a moment
  const [done, setDone] = useState<'' | 'share' | 'copy' | 'save'>('');
  const sheet = useMemo(canSharePicture, []);
  const copyable = useMemo(() => canCopyImage(), []);

  const tick = (key: keyof ImageChoice) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = { ...choice, [key]: e.target.checked };
    setChoice(next);
    keepChoice(next);
  };
  const after = (button: 'share' | 'copy' | 'save') => (outcome: Sent) => {
    onSent(outcome);
    if (outcome !== 'copied' && outcome !== 'saved') return;
    setDone(button);
    setTimeout(() => setDone((d) => (d === button ? '' : d)), 2000);
  };
  // straight from the tap: the file is made, so nothing is awaited before the sheet opens
  const share = () => file && void sendFile(file).then(after('share'));
  const copy = () => file && void copyImage(file).then(after('copy'));
  const save = () => file && after('save')(saveFile(file));

  if (!shown) return null;
  const saved = `✓ ${t('Saved')}`;
  return (
    <>
      <div className="share-image">
        {/* the frame is as high as the picture with its footer, so nothing under it moves when the footer's tick does */}
        <div className="share-image-frame">
          <img className="share-image-preview" src={preview} alt={t('The picture as it will be shared')} />
        </div>
        <div className="share-image-side">
          {marked && (
            <label className="tick-row">
              <input type="checkbox" checked={choice.candidates} onChange={tick('candidates')} />
              <span className="setting-text">
                <span>{autoCandidates ? t('Candidates') : t('Your pencil marks')}</span>
              </span>
            </label>
          )}
          {coloured && (
            <label className="tick-row">
              <input type="checkbox" checked={choice.colours} onChange={tick('colours')} />
              <span className="setting-text">
                <span>{t('Your colours')}</span>
              </span>
            </label>
          )}
          <label className="tick-row">
            <input type="checkbox" checked={choice.footer} onChange={tick('footer')} />
            <span className="setting-text">
              <span>{t('Footer')}</span>
              <small>{footer}</small>
            </span>
          </label>
        </div>
      </div>
      {broken ? (
        <p className="dialog-error share-broken">{t('This browser could not make the picture.')}</p>
      ) : (
        <div className={!sheet && copyable ? 'share-acts even' : 'share-acts'}>
          {sheet ? (
            // a sheet that refuses the file saves it instead (sendFile), and says so
            <button type="button" className="aim-find" onClick={share} disabled={!file}>
              <Said words={t('Share')} told={saved} done={done === 'share'} />
            </button>
          ) : (
            copyable && (
              <button type="button" className="aim-find" onClick={copy} disabled={!file}>
                <Said words={t('Copy image')} told={`✓ ${t('Copied')}`} done={done === 'copy'} />
              </button>
            )
          )}
          <button type="button" className={sheet || copyable ? 'aim-find quiet' : 'aim-find'} onClick={save} disabled={!file}>
            <Said words={t('Save image')} told={saved} done={done === 'save'} />
          </button>
        </div>
      )}
    </>
  );
}
