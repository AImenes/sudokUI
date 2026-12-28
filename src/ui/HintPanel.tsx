// Progressive hint disclosure: first only the technique name and what that
// technique is in general (stage 'tech'), then the full explanation with
// board highlights (stage 'full'), then one click applies the step. The
// highlights themselves are rendered by Grid from the Step's
// primary/secondary/fin/elimination data.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useGame, useResting, contractGrid, decodePosition } from '../state/gameStore';
import { hodokuPrice } from '../engine/published';
import { TECHS, Tech } from '../engine/ratings';
import type { Step } from '../engine/steps';
import { TECH_DOCS } from '../content/techniqueDocs';
import { frequencySummary } from '../content/frequency';
import { walkFrames, labelsAt } from '../engine/hintFrames';
import { panelExplanation } from '../content/panelText';
import { stepText } from '../content/eureka';
import { frameMarks, legendKinds, premiseOf, parityLegend, isParity, stemAlone, petalsPart, sharedTile, clashWords } from '../content/hintMarks';
import type { Premise, Role, ParityEntry } from '../content/hintMarks';

interface TruthWords {
  isTrue: string;
  isFalse: string;
  /** a TRUE group, a FALSE group, and a set's true digit of several candidates (docs/hint-drawing-sets.md, decision 18) */
  squaresOnBar: string;
  ringsOnBar: string;
  squaresInSet: string;
  refuted: string;
}
import { copyText } from './send';
import { reliedOn, removalsOf, removalsText, fold } from '../content/earlier';
import type { RemovalWords } from '../content/earlier';
import type { CellDigit } from '../engine/steps';
import { bit } from '../engine/board';
import { useT, rich, Translator } from '../content/i18n';
import { points } from '../content/points';
import { HintText } from './HintLocator';
import { useLearnLocale } from './useLearnLocale';

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
      <path d={back ? 'M13 3l-7 7 7 7' : 'M7 3l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const KEY_SEEN = 'sudokui-cellkey-seen';

/**
 * What a technique is, in the player's language: from the Learn section's
 * translation (useLearnLocale.ts), English until it has arrived and if it
 * cannot be fetched. The fetch starts when the panel mounts, so it has
 * arrived by the time a hint is asked for.
 */
function useTechWhat(): (tech: Tech) => string {
  const loc = useLearnLocale();
  return (tech) => loc?.techDocs[tech]?.what ?? TECH_DOCS[tech].what;
}

/**
 * The legend's words for a chain's true discs and false rings, and for its
 * groups and sets drawn as shapes ("squares joined by a bar", "rings joined
 * by a bar", "squares in a set"; docs/hint-drawing-sets.md, decision 18),
 * under the premise of its first node, the one with the small start dot, a
 * group worded as a group (true: one of its candidates; false: none), a
 * digit of an almost locked set as the set's (true: the set holds it;
 * false: it holds none); and the line that says so when the drawing shows
 * that premise impossible
 */
function truthWords(t: Translator, p: Premise): TruthWords {
  if (p.kind === 'set') {
    const v = { L: p.letter, a: p.digit };
    // the digit with its article, "a 5" or "an 8", where the set holds one
    const w = { L: p.letter, aDigit: t(p.digit === 8 ? 'an {d}' : 'a {d}', { d: p.digit }) };
    return p.assumed
      ? {
          isTrue: t('true, if set {L} holds {aDigit} (by the small dot)', w),
          isFalse: t('false, if set {L} holds {aDigit} (by the small dot)', w),
          squaresOnBar: t('squares joined by a bar: one of them is true, if set {L} holds {aDigit} (by the small dot)', w),
          ringsOnBar: t('rings joined by a bar: none of them is true, if set {L} holds {aDigit} (by the small dot)', w),
          squaresInSet: t('squares in a set: one of them is true, if set {L} holds {aDigit} (by the small dot)', w),
          refuted: t('the chain shows that premise is impossible: set {L} holds no {a} (by the small dot)', v)
        }
      : {
          isTrue: t('true, if set {L} holds no {a} (by the small dot)', v),
          isFalse: t('false, if set {L} holds no {a} (by the small dot)', v),
          squaresOnBar: t('squares joined by a bar: one of them is true, if set {L} holds no {a} (by the small dot)', v),
          ringsOnBar: t('rings joined by a bar: none of them is true, if set {L} holds no {a} (by the small dot)', v),
          squaresInSet: t('squares in a set: one of them is true, if set {L} holds no {a} (by the small dot)', v),
          refuted: t('the chain shows that premise is impossible: set {L} holds {aDigit} (by the small dot)', w)
        };
  }
  if (p.kind === 'group') {
    return p.assumed
      ? {
          isTrue: t('true, if one candidate of the first group (by the small dot) is true'),
          isFalse: t('false, if one candidate of the first group (by the small dot) is true'),
          squaresOnBar: t('squares joined by a bar: one of them is true, if one candidate of the first group (by the small dot) is true'),
          ringsOnBar: t('rings joined by a bar: none of them is true, if one candidate of the first group (by the small dot) is true'),
          squaresInSet: t('squares in a set: one of them is true, if one candidate of the first group (by the small dot) is true'),
          refuted: t('the chain shows that premise is impossible: no candidate of the first group (by the small dot) is true')
        }
      : {
          isTrue: t('true, if no candidate of the first group (by the small dot) is true'),
          isFalse: t('false, if no candidate of the first group (by the small dot) is true'),
          squaresOnBar: t('squares joined by a bar: one of them is true, if no candidate of the first group (by the small dot) is true'),
          ringsOnBar: t('rings joined by a bar: none of them is true, if no candidate of the first group (by the small dot) is true'),
          squaresInSet: t('squares in a set: one of them is true, if no candidate of the first group (by the small dot) is true'),
          refuted: t('the chain shows that premise is impossible: one candidate of the first group (by the small dot) is true')
        };
  }
  return p.assumed
    ? {
        isTrue: t('true, if the first candidate (by the small dot) is true'),
        isFalse: t('false, if the first candidate (by the small dot) is true'),
        squaresOnBar: t('squares joined by a bar: one of them is true, if the first candidate (by the small dot) is true'),
        ringsOnBar: t('rings joined by a bar: none of them is true, if the first candidate (by the small dot) is true'),
        squaresInSet: t('squares in a set: one of them is true, if the first candidate (by the small dot) is true'),
        refuted: t('the chain shows that premise is impossible: the first candidate (by the small dot) is false')
      }
    : {
        isTrue: t('true, if the first candidate (by the small dot) is false'),
        isFalse: t('false, if the first candidate (by the small dot) is false'),
        squaresOnBar: t('squares joined by a bar: one of them is true, if the first candidate (by the small dot) is false'),
        ringsOnBar: t('rings joined by a bar: none of them is true, if the first candidate (by the small dot) is false'),
        squaresInSet: t('squares in a set: one of them is true, if the first candidate (by the small dot) is false'),
        refuted: t('the chain shows that premise is impossible: the first candidate (by the small dot) is true')
      };
}

/** a colouring legend entry's swatch, drawn like its mark (styles.css) */
const paritySwatch = (e: ParityEntry): string =>
  e.kind === 'pair'
    ? `swatch-shades-${e.cluster}`
    : e.kind === 'weakTie'
      ? 'swatch-weak-tie'
      : `swatch-${e.kind}`;

/**
 * Of the candidates a step relies on, those the board already lacked when
 * the game opened (GameInfo.opening: a position link, a Learn example
 * opened on the board, a practice puzzle opened part-way): removals someone
 * else made before the player got there. A game the player built up
 * themselves has no opening, so their own strikes and applied steps never
 * bring the line (the owner's call of 1 December 2026: on a hard puzzle
 * nearly every step relies on earlier removals, and a player who made them
 * knows why).
 */
function fromOpening(cds: CellDigit[], opening: string | undefined, contract: Parameters<typeof contractGrid>[2]): CellDigit[] {
  if (!cds.length || !opening) return [];
  const decoded = decodePosition(opening);
  if (!decoded) return [];
  const then = contractGrid(decoded.cells, decoded.autoCandidates, contract).cands;
  return cds.filter(({ cell, digit }) => !(then[cell] & bit(digit)));
}

/**
 * "This step relies on candidates already removed from your board: 8 from
 * r7c7.", or null: candidates gone from cells the step needs to hold only
 * the digits it names there, though the placed digits allow them
 * (src/content/earlier.ts, reliedOn), the player's doing or a step applied
 * before. A few are named, the rest counted. A player who checks such a
 * cell against its row, column and box alone would otherwise find the
 * step wrong
 */
function reliesLine(t: Translator, cds: readonly CellDigit[]): string | null {
  if (!cds.length) return null;
  const w: RemovalWords = {
    one: (d, cells) => t('{d} from {cells}', { d, cells }),
    many: (digits, cells) => t('{digits} from {cells}', { digits, cells }),
    and: (list, last) => t('{list} and {last}', { list, last })
  };
  const { shown, more } = fold([{ removals: removalsOf(cds) }]);
  const list = removalsText(shown.flatMap((g) => g.removals), w);
  return more
    ? t('This step relies on candidates already removed from your board: {list}, and {n} more.', { list, n: more })
    : t('This step relies on candidates already removed from your board: {list}.', { list });
}

// For a practice chain the count and Close take the places of Show me
// and Build. A standalone chain keeps both in the trainer's header.
export function ChainCount({ n }: { n: number }) {
  const t = useT();
  return <span className="hint-level">{n ? t(n === 1 ? '{n} candidate' : '{n} candidates', { n }) : t('your move')}</span>;
}

export function EndChain() {
  const t = useT();
  const endChain = useGame(s => s.endChain);
  return <button className="chain-done quiet" onClick={endChain} title={t('Leave the trainer (Escape)')}>{t('Close')}</button>;
}

// A walkthrough can start below the fold. Make room for the arrows
// and up to three lines on entry. Changing frames must not move the
// arrows. Closing the walkthrough brings the whole grid back into view.
const usePositionEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
function useWalkPosition(panel: React.RefObject<HTMLElement>, walking: boolean) {
  usePositionEffect(() => {
    if (!walking) return;
    const layout = panel.current?.closest<HTMLElement>('.layout');
    const text = panel.current?.querySelector('.hint-walk-text');
    if (!layout || !text) return;
    const rect = text.getBoundingClientRect();
    const lines = Math.min(rect.height, 3 * parseFloat(getComputedStyle(text).lineHeight));
    const shift = rect.top + lines + 8 - layout.getBoundingClientRect().bottom;
    layout.scrollTop = Math.max(0, Math.ceil(layout.scrollTop + shift));
    return () => { layout.scrollTop = 0; };
  }, [panel, walking]);
}

/** the chain trainer's panel: what each tap did, what the chain proves */
export function ChainPanel({ joined = false }: { joined?: boolean }) {
  const chain = useGame((s) => s.chain);
  const note = useGame((s) => s.chainNote);
  const hint = useGame((s) => s.hint);
  const chainUndo = useGame((s) => s.chainUndo);
  const chainClear = useGame((s) => s.chainClear);
  const chainApply = useGame((s) => s.chainApply);
  const chainSuggest = useGame((s) => s.chainSuggest);
  const chainToggleSuggest = useGame((s) => s.chainToggleSuggest);
  const stage = useGame((s) => s.hintStage);
  const walkIndex = useGame((s) => s.walkIndex);
  const walkHint = useGame((s) => s.walkHint);
  const revealHint = useGame((s) => s.revealHint);
  const cells = useGame((s) => s.cells);
  const resting = useResting();
  const t = useT();
  // the keyboard's way in and out: focus moves into the panel when the
  // trainer opens, and back to where it was (the Chain button, Build it
  // yourself) when it closes from inside the panel, which takes the
  // focused button with it. Build it yourself (the one way in with a
  // goal) is out of reach while the trainer is open, and for good once
  // the technique is found (App.tsx keeps its place in the bar, not
  // drawn and disabled), so the practice bar's first button that can
  // take focus stands in for it: it again, or Next puzzle once the
  // technique is found
  const open = !!chain;
  const box = useRef<HTMLDivElement>(null);
  useWalkPosition(box, stage === 'walk' && open);
  useEffect(() => {
    if (!open) return;
    const at = document.activeElement;
    const back = at instanceof HTMLElement && at !== document.body ? at : null;
    const fromPractice = !!useGame.getState().chainGoal;
    box.current?.focus({ preventScroll: true });
    return () => {
      const now = document.activeElement;
      if (now && now !== document.body) return;
      const there = back?.isConnected && !(back instanceof HTMLButtonElement && back.disabled) ? back : null;
      const to = there ?? (fromPractice ? document.querySelector<HTMLElement>('.practice-actions button:not(:disabled)') : null);
      to?.focus({ preventScroll: true });
    };
  }, [open]);
  if (!chain) return null;
  const elims = hint?.eliminations ?? [];
  const n = chain.nodes.length;
  const frames = hint ? walkFrames(hint) : [];
  const walking = stage === 'walk' && frames.length > 0;
  const frame = walking ? frames[Math.min(walkIndex, frames.length - 1)] : null;
  // the legend names what the board draws (G23), and a chain whose own
  // truths clash shows its premise impossible, and the legend says so
  const legend = hint ? legendKinds(hint, frameMarks(hint, frame, (c) => cells[c].value > 0)) : null;
  const words = truthWords(t, { assumed: false, kind: 'candidate' });
  return (
    <div ref={box} tabIndex={-1} className="hint-panel" data-explanation="chain" data-joined={joined || undefined} role="region" aria-label={t('Build a chain')} aria-live="polite" inert={resting ? '' : undefined}>
      {!joined && <div className="hint-head">
        <strong>{t('Build a chain')}</strong>
        <EndChain />
        <ChainCount n={n} />
      </div>}
      <div className="hint-body">
        <p className="chain-note"><HintText>{note ?? ''}</HintText></p>
        <div className="hint-actions">
          {elims.length > 0 && (
            <button onClick={chainApply}>{t('Apply: remove {n}', { n: elims.length })}</button>
          )}
          {n > 0 && !chain.closed && (
            <button className="ghost" onClick={chainToggleSuggest} title={t('Mark every candidate linked to the last one')}>
              {chainSuggest ? t('Hide links') : t('Show links')}
            </button>
          )}
          {chain.links.length > 0 && frames.length > 1 && (
            <button className="ghost" onClick={walking ? revealHint : () => walkHint()}
              title={walking ? undefined : t('Read your chain one link at a time (← and →)')}>
              {walking ? t('Show all') : t('Walk through it')}
            </button>
          )}
          <button className="ghost" onClick={chainUndo} disabled={!n} title={t('Take the last candidate off (Backspace)')}>
            {t('Undo last')}
          </button>
          <button className="ghost" onClick={chainClear} disabled={!n}>
            {t('Clear||the chain')}
          </button>
        </div>
        {frame ? (
          <div className="hint-walk" aria-live="polite">
            <div className="hint-walk-nav">
              <button className="ghost" onClick={() => walkHint(-1)} disabled={walkIndex === 0} aria-label={t('Previous')}>
                <Arrow back />
              </button>
              <span className="hint-walk-count">
                {t('{i} of {n}', { i: Math.min(walkIndex, frames.length - 1) + 1, n: frames.length })}
              </span>
              <button className="ghost" onClick={() => walkHint(1)} disabled={walkIndex >= frames.length - 1} aria-label={t('Next')}>
                <Arrow />
              </button>
            </div>
            <p className="hint-walk-text"><HintText>{frame.text}</HintText></p>
          </div>
        ) : (
          hint && <p><HintText>{hint.description}</HintText></p>
        )}
        {n > 1 && (
          <ul className="hint-legend">
            {legend?.shown.has('true') && (
              <li>
                <i className="swatch-true" />
                {words.isTrue}
              </li>
            )}
            {legend?.shown.has('false') && (
              <li>
                <i className="swatch-false" />
                {words.isFalse}
              </li>
            )}
            <li>{t('your chain: solid into a candidate it makes true, dashed into one it makes false')}</li>
            {legend?.refuted && <li>{words.refuted}</li>}
            {legend?.shown.has('elim') && (
              <li>
                <i className="swatch-elim" />
                {t('removed by it')}
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
const KEY_VIEWS = 8;
/** how many hints have shown the key on this device; 0 when the storage cannot be read */
function keySeen(): number {
  try {
    return Number(localStorage.getItem(KEY_SEEN) ?? 0) || 0;
  } catch {
    return 0;
  }
}

export function HintPanel({
  joined = false,
  onLearn,
  onReport,
  onShare
}: {
  /** Practice already supplies the technique guide and a Close button. */
  joined?: boolean;
  onLearn: (tech: Tech) => void;
  onReport?: (hint: Step) => void;
  /** opens the Share dialog with this hint drawn on the picture, as the board shows it now */
  onShare?: () => void;
}) {
  const hint = useGame((s) => s.hint);
  const stage = useGame((s) => s.hintStage);
  const revealHint = useGame((s) => s.revealHint);
  const walkHint = useGame((s) => s.walkHint);
  const walkIndex = useGame((s) => s.walkIndex);
  const applyHint = useGame((s) => s.applyHint);
  const dismissHint = useGame((s) => s.dismissHint);
  const cells = useGame((s) => s.cells);
  const autoCandidates = useGame((s) => s.autoCandidates);
  const markContract = useGame((s) => s.markContract);
  const opening = useGame((s) => s.info?.opening);
  const hintWith = useGame((s) => s.hintWith);
  // the full engine's own step beside a hint found HoDoKu's techniques first
  // (gameStore.ts, hintAlso), offered once the hint is shown in full
  const hintAlso = useGame((s) => s.hintAlso);
  const showAlso = useGame((s) => s.showAlso);
  const resting = useResting();
  const t = useT();
  const techWhat = useTechWhat();

  // cell names such as r2c3 are explained under the first few hints only:
  // a newcomer needs the key, a regular would find it noise
  // (storage that cannot be read, site data blocked, shows the key)
  const [showKey] = useState(() => keySeen() < KEY_VIEWS);
  useEffect(() => {
    if (hint && stage === 'full' && showKey) {
      try {
        localStorage.setItem(KEY_SEEN, String(keySeen() + 1));
      } catch {
        // private browsing or blocked storage: the key shows again next time
      }
    }
  }, [hint, stage, showKey]);

  // the step as one line of the forums' notation (src/content/eureka.ts),
  // for a post or a second opinion; the button confirms for a moment, and
  // only when the clipboard took it (src/ui/send.ts)
  const [copied, setCopied] = useState(false);
  const copyStep = () => {
    if (!hint) return;
    void copyText(stepText(hint)).then((outcome) => {
      if (outcome !== 'copied') return;
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // The explanation always sits next to the board, including tall windows.
  const panel = useRef<HTMLDivElement>(null);
  useWalkPosition(panel, stage === 'walk');
  useEffect(() => {
    if (!hint || stage === 'hidden' || stage === 'walk') return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    panel.current?.closest('.layout')?.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  }, [hint, stage]);

  if (!hint || stage === 'hidden') return null;
  const info = TECHS[hint.tech];
  const name = t.tech(hint.tech);
  const level = t.level(info.level);
  const price = hodokuPrice(hint.tech);
  const score = points(price ?? info.score);
  const frames = walkFrames(hint);
  const walking = stage === 'walk';
  const frame = walking ? frames[Math.min(walkIndex, frames.length - 1)] : null;
  const explanation = stage !== 'tech' && !frame ? panelExplanation(hint, name) : '';
  const example = showKey && /r([1-9])c([1-9])/.exec(explanation);
  // the legend names what the board draws in the frame shown, and nothing
  // it does not (G23): a role whose every candidate became a removal or a
  // placement lends its words to that entry
  const marks = frameMarks(hint, frame, (c) => cells[c].value > 0);
  const legend = legendKinds(hint, marks);
  // the candidates the step relies on that the position it was found on
  // lacks though the digits allow them: the board (requestHint), the
  // player's marks where they are the candidates, else the auto candidates
  // less the strikes; for Check's proof, the candidates it was found among
  // (hintWith), so a strike of the player's older than the proof is not
  // taken for one it needs
  const position = contractGrid(cells, autoCandidates, markContract);
  const relies = reliesLine(t, fromOpening(reliedOn(hint, position.values, hintWith?.cands ?? position.cands), opening, markContract));
  // a colouring names its shades, its lines and its proven colours
  // (docs/hint-drawing-colouring.md), in the words the Learn legend uses
  const parity = isParity(hint) ? parityLegend(hint, marks) : null;
  // a cell of two almost locked sets the view draws, as the board draws it (docs/hint-drawing-sets.md, decision 6)
  const shared = sharedTile(hint, marks);
  // the digit a Death Blossom's petals hold, its blue
  const blueDigit = hint.eliminations[0]?.digit ?? 0;
  // a walk frame that draws part of a role names it as it draws it
  const labels = labelsAt(hint, frame);
  const lent = (roles: Role[]) =>
    roles
      .map((r) => (r === 'primary' ? labels?.primary : r === 'secondary' ? labels?.secondary : labels?.fins))
      .filter((s): s is string => !!s);
  // (the colon is each language's own: French sets a space before it)
  const named = (word: string, roles: Role[]) => lent(roles).reduce((lead, note) => t('{lead}: {note}', { lead, note }), word);
  // what a derived chain's truths are under: its first node's premise
  const premise = premiseOf(hint);
  // a swatch is drawn like the role's mark: a disc, the solved digit's
  // outline, or a house band
  const swatch = (role: Role) =>
    `swatch-${role}${legend.onValue.has(role) ? ' on-value' : legend.onBand.has(role) ? ' on-band' : ''}`;

  // While practising, keep the walkthrough within reach under the board.
  // In ordinary play, read the explanation before deciding to apply it.
  const actions = (
    <div className="hint-actions">
      {frames.length > 1 && (
        <button className="ghost" onClick={walking ? revealHint : () => walkHint()}
          title={walking ? t('Show the whole drawing and the explanation') : t('Reveal the drawing one idea at a time (← and → step through it)')}>
          {walking ? t('Show all') : t('Walk through it')}
        </button>
      )}
      <button onClick={applyHint}>{t('Apply step')}</button>
    </div>
  );

  // shown only beside the hint it was found for
  const also = hintAlso && hintAlso.for === hint ? hintAlso.step : null;

  return (
    <div className="hint-panel" data-explanation={stage} data-joined={joined || undefined} ref={panel} role="region" aria-label={t('Hint')} aria-live="polite" inert={resting ? '' : undefined}>
      <div className="hint-head">
        <button
          className="hint-tech"
          onClick={() => onLearn(hint.tech)}
          title={t('What is {name}? Open the technique guide', { name })}
        >
          <span><strong>{name}</strong><span className="mini-i" aria-hidden="true">{' '}ⓘ</span></span>
        </button>
        <span
          className="hint-score"
          title={
            price === null
              ? t('sudokUI values this step at {score} points. HoDoKu’s default rating excludes it.', { score })
              : t('HoDoKu awards {score} points each time this step occurs on its rating path.', { score })
          }
        >
          {t('{level} · {system} {score}', { level, system: price === null ? 'sudokUI' : 'HoDoKu', score })}
        </span>
        <button type="button" className="hint-close" aria-label={t('Close')} title={t('Close')} onClick={dismissHint}>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      {stage === 'tech' ? (
        <div className="hint-body">
          <p>{rich(t('The next step uses {name}.'), { name: <strong>{name}</strong> })}</p>
          <p className="hint-what">{techWhat(hint.tech)}</p>
          <p className="hint-freq">{frequencySummary(hint.tech, t, t.num)}</p>
          <div className="hint-actions">
            <button onClick={revealHint}>{t('Show me')}</button>
          </div>
        </div>
      ) : (
        <div className="hint-body">
          {joined && actions}
          {frame ? (
            <div className="hint-walk" aria-live="polite">
              <div className="hint-walk-nav">
                <button
                  className="ghost"
                  onClick={() => walkHint(-1)}
                  disabled={walkIndex === 0}
                  aria-label={t('Previous step of the explanation (left arrow)')}
                  title={t('Previous (←)')}
                >
                  <Arrow back />
                </button>
                <span className="hint-walk-count">
                  {t('{i} of {n}', { i: Math.min(walkIndex, frames.length - 1) + 1, n: frames.length })}
                </span>
                <button
                  className="ghost"
                  onClick={() => walkHint(1)}
                  disabled={walkIndex >= frames.length - 1}
                  aria-label={t('Next step of the explanation (right arrow)')}
                  title={t('Next (→)')}
                >
                  <Arrow />
                </button>
              </div>
              <p className="hint-walk-text"><HintText>{frame.text}</HintText></p>
            </div>
          ) : (
            <p><HintText>{explanation}</HintText></p>
          )}
          {example && (
            <p className="hint-key"><HintText>{t('{cell} means row {row}, column {column}, counted from the top left.', { cell: example[0], row: example[1], column: example[2] })}</HintText></p>
          )}
          {relies && <p className="hint-relies"><HintText>{relies}</HintText></p>}
          {also && (
            <p className="hint-also">
              {rich(t('sudokUI also sees a step with {name} here.'), { name: <strong>{t.tech(also.tech)}</strong> })}{' '}
              <button className="learn-link" onClick={showAlso}>
                {t('Show it||the step sudokUI also sees, beside a hint')}
              </button>
            </p>
          )}
          {parity ? (
            <ul className="hint-legend">
              {parity.map((e) => (
                <li key={`${e.kind}${e.cluster ?? ''}:${e.label}`}>
                  <i className={paritySwatch(e)} />
                  <HintText>{e.label}</HintText>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="hint-legend">
              {legend.shown.has('place') && (
                <li>
                  <i className="swatch-place" />
                  <HintText>{named(t('place'), legend.intoPlace)}</HintText>
                </li>
              )}
              {legend.shown.has('elim') && (
                <li>
                  <i className="swatch-elim" />
                  <HintText>{legend.removeWords ?? named(t('remove'), legend.intoRemove)}</HintText>
                </li>
              )}
              {premise && legend.shown.has('true') && (
                <li>
                  <i className="swatch-true" />
                  {truthWords(t, premise).isTrue}
                </li>
              )}
              {premise && legend.shown.has('false') && (
                <li>
                  <i className="swatch-false" />
                  {truthWords(t, premise).isFalse}
                </li>
              )}
              {premise && legend.bars.has('oneOf') && (
                <li>
                  <i className="swatch-one-of-bar" />
                  {truthWords(t, premise).squaresOnBar}
                </li>
              )}
              {premise && legend.bars.has('false') && (
                <li>
                  <i className="swatch-false-bar" />
                  {truthWords(t, premise).ringsOnBar}
                </li>
              )}
              {premise && legend.setSquares && (
                <li>
                  <i className="swatch-one-of" />
                  {truthWords(t, premise).squaresInSet}
                </li>
              )}
              {premise && legend.refuted && <li>{truthWords(t, premise).refuted}</li>}
              {legend.shown.has('primary') && (
                <li>
                  <i className={swatch('primary')} />
                  {/* a Death Blossom's blue before every petal's z is drawn: a petal's, by its own branch */}
                  <HintText>{petalsPart(hint, marks)
                    ? t("{z} in a petal: if the stem takes that petal's digit, the petal holds {aDigit}", { z: blueDigit, aDigit: t(blueDigit === 8 ? 'an {d}' : 'a {d}', { d: blueDigit }) })
                    : (clashWords(hint) ?? labels?.primary ?? t('the pattern'))}</HintText>
                </li>
              )}
              {legend.shown.has('secondary') && (
                <li>
                  <i className={swatch('secondary')} />
                  {/* a Death Blossom's gold before any petal's digit is drawn: the stem's candidates alone */}
                  <HintText>{stemAlone(hint, marks) ? t("the stem's candidates") : (labels?.secondary ?? t('supporting cells'))}</HintText>
                </li>
              )}
              {legend.shown.has('fin') && (
                <li>
                  <i className={swatch('fin')} />
                  <HintText>{labels?.fins ?? t('fin')}</HintText>
                </li>
              )}
              {/* a finned fish's fins' box: a small band, dotted, in the fins' colour */}
              {legend.finBox && hint.labels?.finBox && (
                <li>
                  <i className="swatch-fin on-band fin-box" />
                  <HintText>{hint.labels.finBox}</HintText>
                </li>
              )}
              {/* a bar in the pattern's ink (a proof-only view) or the removal's: what a bar is, its swatch in the ink drawn, or one bar in each where both are */}
              {(legend.bars.has('primary') || legend.bars.has('elim')) && (
                <li>
                  <i
                    className={
                      legend.bars.has('primary') && legend.bars.has('elim') ? 'swatch-bars' : legend.bars.has('primary') ? 'swatch-bar-primary' : 'swatch-bar-elim'
                    }
                  />
                  {t("bar: a group (one digit's cells in one box and one row or column), read as one node")}
                </li>
              )}
              {/* an almost locked set's lettered tiles, the swatch a small tile in the first tint drawn, with its tab (docs/hint-drawing-sets.md, decision 18) */}
              {legend.tiles.length > 0 && (
                <li>
                  <i className={`swatch-set-${legend.tiles[0]}`} />
                  {hint.tech === 'DEATH_BLOSSOM'
                    ? t("lettered cells: a petal, an almost locked set for one of the stem's digits")
                    : t('lettered cells: an almost locked set, one digit more than cells; without any one of its digits, the others fill its cells')}
                </li>
              )}
              {/* a cell of two sets: one set's tile with the other's outline dashed inside it, in their tints */}
              {shared && (
                <li>
                  <i className={`swatch-shared tile-${shared.tile} dash-${shared.dashed}`} />
                  {t('dashed outline: a cell of two sets; each letter names one')}
                </li>
              )}
              {/* a Death Blossom's weak ties from its stem to its petals, dashed with no head (docs/hint-drawing-sets.md, decision 15) */}
              {legend.lines.has('weakTie') && (
                <li>
                  <i className="swatch-weak-tie" />
                  {t('dashed line: its two ends see each other, so at most one is true')}
                </li>
              )}
            </ul>
          )}
          {!joined && actions}
          <div className="hint-tools">
            <button
              aria-label={copied ? t('Copied') : t('Copy step')}
              onClick={copyStep}
              title={t('Copy this step as one line of notation (Eureka for a chain), the way the forums write it')}
            >
              {copied ? `✓ ${t('Copied')}` : t('Copy||copy a hint')}
            </button>
            {/* a picture of the board with the hint drawn as shown now, the walk's frame or all of it; no technique named */}
            {onShare && (
              <button aria-label={t('Share this hint')} onClick={onShare} title={t('Share a picture of your board with this hint drawn, without the name of the technique')}>
                {t('Share')}
              </button>
            )}
            {/* a wrong hint teaches something false: the report carries it, the board and the settings it was found under */}
            {onReport && (
              <button onClick={() => onReport(hint)} title={t('Tell the developer this hint looks wrong; it goes with the board')}>
                {t('Looks wrong?')}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
