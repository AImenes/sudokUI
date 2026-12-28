// The Learn dialog: every technique explained (what it is, why it works,
// how to spot it), the ideas behind them, the glossary of sudoku language,
// and how the rating works, in the player's language. The same content
// feeds the static /learn/ pages.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { describe } from '../engine/hintFrames';
import { engineLang } from '../engine/text';
import { useSettings } from '../state/settings';
import type { Step } from '../engine/steps';
import { LearnModal, CurrentRating } from './Dialogs';
import { YourRatingHere } from './YourRating';
import { BandTable } from './BandTable';
import { TECHS, ALL_TECHS, Tech } from '../engine/ratings';
import { SCAN_TECHS } from '../engine/humanSolver';
import { techStatus, techniquesByFamily } from '../content/categories';
import { KIN } from '../content/kin';
import { INTUITION, INTUITION_URL } from '../content/intuition';
import { intuitionDiagram, DIAGRAM_IDS } from '../content/intuitionDiagrams';
import { GLOSSARY, GLOSSARY_GROUPS } from '../content/glossary';
import { OUR_RATING_URL } from '../content/staticRoutes';
import { techSlug, slugify } from '../content/slugs';
import { linkGlossary, techniqueExclusion } from '../content/glossaryLinks';
import { boardSvg, legendOf, swatchStyle, Example } from '../content/boardSvg';
import { earlierLine } from '../content/earlier';
import type { Piece } from '../content/earlier';
import { share, worth } from '../content/frequency';
import { useProgress } from '../state/history';
import { learnNextScore } from '../state/stats';
import { LearnText, langPrefix, exampleStep, creditLine, exampleSource } from '../content/learnLocale';
import { heldDots, softHyphens, nameIfBroken } from '../content/softHyphens';
import { useShowsOwnRating } from '../state/playerRating';
import { nameTopic } from './tabTitle';
import { useT, msg } from '../content/i18n';
import { points } from '../content/points';
import { HubTabs } from './HubTabs';
import { useTabRow } from './tabRow';
import { headingWords } from './headingWords';
import { useLearnText } from './useLearnText';
import { EngineChips } from './EngineChips';
import { hodokuPrice } from '../engine/published';
import { searchKey } from './techniqueSearch';

type Examples = Partial<Record<Tech, Example>>;

// the examples are a sizeable file: fetched when the guide is first opened,
// never as part of loading the game, and kept for the next opening
let loadedExamples: Examples | undefined;

// each example's step in each language the engine has explained it in
const exampleSteps = new Map<string, Step>();

/**
 * A worked example's step in the language the engine writes in now (it
 * follows the setting, src/content/i18n.ts): the stored step is English,
 * and the engine takes the same step again in another language, once per
 * technique and language.
 */
function localStep(tech: Tech, example: Example): Step {
  const key = `${engineLang()}:${tech}`;
  let step = exampleSteps.get(key);
  if (!step) {
    step = exampleStep(tech, example);
    exampleSteps.set(key, step);
  }
  return step;
}

/**
 * A real position where the technique applies, drawn by the same renderer
 * as the static pages. The drawing goes through an image so that its
 * styles cannot leak into the live board, which is SVG too. The step's own
 * wording comes from the solver, in the player's language.
 */
function WorkedExample({
  tech,
  example,
  onOpen,
  onTech,
  lt
}: {
  tech: Tech;
  example: Example;
  onOpen: (tech: Tech) => void;
  /** open another technique in the list */
  onTech: (tech: Tech) => void;
  lt: LearnText;
}) {
  const jump = useSettings(s => s.practiceFastForward);
  const title = lt.s('{name} example on a sudoku board', { name: lt.techName(tech) });
  const src = useMemo(
    () => `data:image/svg+xml;utf8,${encodeURIComponent(boardSvg(example, title))}`,
    [example, title]
  );
  const step = localStep(tech, example);
  const text = describe(step);
  const source = exampleSource(example);
  // the candidates its digits allow that earlier steps removed, which the
  // board draws faintly struck through (src/content/earlier.ts)
  const earlier = useMemo(() => earlierLine(example.earlier, lt), [example, lt]);
  const piece = (p: Piece, i: number) =>
    typeof p === 'string' ? (
      <React.Fragment key={i}>{p}</React.Fragment>
    ) : (
      // a link, not a button, so the line wraps as text does and never
      // between the name and its opening bracket
      <a
        key={i}
        className="learn-link term"
        href={`#learn=${p.tech}`}
        onClick={(e) => {
          e.preventDefault();
          onTech(p.tech);
        }}
      >
        {lt.techName(p.tech)}
      </a>
    );
  return (
    <figure className="learn-example" aria-label={lt.s('Worked example')}>
      <span className="learn-label">{lt.s('Worked example')}</span>
      {/* The move is readable below. Keep it as the fallback when an
          image fails, without making a screen reader repeat the full move. */}
      <img src={src} alt={`${title}. ${text}`} aria-label={title} />
      <figcaption>
        <span className="learn-legend">
          {legendOf(step, example.values).map((l) => (
            <span key={l.label}>
              {l.kind !== 'note' && <i style={swatchStyle(l)} />}
              {l.label}
            </span>
          ))}
        </span>
        {earlier && (
          <div className="learn-earlier">
            <p>{earlier.line.map(piece)}</p>
            {earlier.more > 0 && (
              <details>
                <summary>{lt.s('and {n} more', { n: earlier.more })}</summary>
                <ul>
                  {earlier.rest.map((r, i) => (
                    <li key={i}>{r.map(piece)}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
        <span>{text}</span>
        {source ? (
          <> <a className="learn-link" href={source} target="_blank" rel="noopener noreferrer">{lt.s('Puzzle source')}</a></>
        ) : example.credit && <span className="learn-see"> {creditLine(lt, example.credit)}</span>}
        {example.afterHarder && (
          <span className="learn-see"> {lt.s('In this puzzle the position comes after harder steps.')}</span>
        )}
      </figcaption>
      <button className="learn-act" onClick={() => onOpen(tech)}>
        {lt.s(jump ? 'Open this position on the board' : 'Play this puzzle from the start')}
      </button>
    </figure>
  );
}

export type LearnTab = 'techniques' | 'intuition' | 'method' | 'glossary' | 'rating';

/** glossary entries by id */
const GLOSSARY_BY_ID = new Map(GLOSSARY.map((e) => [e.id, e]));

/** the entries a glossary entry points on to, the ones that exist */
const seeAlso = (id: string) => (GLOSSARY_BY_ID.get(id)?.see ?? []).filter((s) => GLOSSARY_BY_ID.has(s));

/** a term's plain hover tooltip, for a term inside a term's popover: its name, then the whole definition */
function termTooltip(id: string, lt: LearnText): string {
  const g = lt.glossary(id);
  const see = seeAlso(id).map((s) => lt.glossary(s).term);
  return [
    lt.s('Glossary: {term}', { term: g.term }),
    g.definition,
    ...(see.length > 0 ? [`${lt.s('See')} ${see.join(', ')}.`] : [])
  ].join('\n\n');
}

/** the term popover's controls, given to every glossary link under the Learn dialog */
interface TermPeekApi {
  activeAnchor?: HTMLElement;
  cardId?: string;
  /** the mouse (or keyboard focus) reached a term */
  show(id: string, anchor: HTMLElement): void;
  /** it left a term or the popover: close soon, unless it comes back */
  hide(): void;
  /** it came back: stay open */
  keep(): void;
}
const TermPeekContext = React.createContext<TermPeekApi | null>(null);

/** how long the mouse rests on a term before its popover opens, and lingers off it before it closes */
const PEEK_OPEN_MS = 150;
const PEEK_CLOSE_MS = 180;

/** Shared hover, keyboard and navigation behavior for inline and See-also terms. */
function TermLink({
  id,
  onTerm,
  lt,
  className = 'learn-link',
  children
}: {
  id: string;
  onTerm: (id: string) => void;
  lt: LearnText;
  className?: string;
  children: React.ReactNode;
}) {
  // absent inside a popover: a term there is a plain link, not a second popover
  const peek = React.useContext(TermPeekContext);
  const ref = useRef<HTMLButtonElement>(null);
  const describedBy = peek?.activeAnchor === ref.current ? peek?.cardId : undefined;
  return (
    <button
      ref={ref}
      className={className}
      aria-describedby={describedBy}
      title={describedBy ? undefined : peek ? lt.s('Glossary: {term}', { term: lt.glossary(id).term }) : termTooltip(id, lt)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && peek?.show(id, e.currentTarget)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && peek?.hide()}
      onFocus={(e) => {
        if (!peek) return;
        try {
          if (e.currentTarget.matches(':focus-visible')) peek.show(id, e.currentTarget);
        } catch {
          // Older browsers lack :focus-visible; the term still navigates on click.
        }
      }}
      onBlur={() => peek?.hide()}
      onClick={(e) => {
        // inside a <summary>, the click must not also fold the technique
        e.preventDefault();
        e.stopPropagation();
        onTerm(id);
      }}
    >
      {children}
    </button>
  );
}

/** punctuation that belongs to the word before it */
const CLINGS = /^[.,;:!?)\]»”’…]+/;

/**
 * Running text whose glossary terms open their definition. A term is a
 * button, which a line may end after even when a full stop or a comma
 * follows it, so that punctuation would start the next line on its own;
 * it goes with the term instead, in a span that does not break inside
 * (.term-run), while the term's own words still wrap.
 */
function Linked({
  text,
  onTerm,
  exclude,
  lt
}: {
  text: string;
  /** called with the glossary entry's id */
  onTerm: (id: string) => void;
  exclude?: string;
  lt: LearnText;
}) {
  const segs = linkGlossary(text, exclude, lt.lang, lt.loc.glossary);
  /** the punctuation right after the term at i, if any */
  const clingsTo = (i: number) => {
    const next = segs[i + 1];
    return next && !next.term ? (CLINGS.exec(next.text)?.[0] ?? '') : '';
  };
  return (
    <>
      {segs.map((seg, i) => {
        if (!seg.term) {
          const rest = i > 0 && segs[i - 1].term ? seg.text.slice(clingsTo(i - 1).length) : seg.text;
          return <React.Fragment key={i}>{rest}</React.Fragment>;
        }
        const link = (
          <TermLink id={seg.term} className="learn-link term" onTerm={onTerm} lt={lt}>
            {seg.text}
          </TermLink>
        );
        const cling = clingsTo(i);
        return cling ? (
          <span key={i} className="term-run">
            {link}
            {cling}
          </span>
        ) : (
          <React.Fragment key={i}>{link}</React.Fragment>
        );
      })}
    </>
  );
}

/** " See bilocation, strong link." after a definition, each a link to its entry */
function SeeAlsoList({ id, onTerm, lt }: { id: string; onTerm: (id: string) => void; lt: LearnText }) {
  const see = seeAlso(id);
  if (see.length === 0) return null;
  return (
    <span className="learn-see">
      {' '}
      {lt.s('See')}{' '}
      {see.map((s, i) => (
        // a term and the comma or the full stop after it never part (.term-run), as in running text
        <React.Fragment key={s}>
          {i > 0 && ' '}
          <span className="term-run">
            <TermLink id={s} onTerm={onTerm} lt={lt}>
              {lt.glossary(s).term}
            </TermLink>
            {i < see.length - 1 ? ',' : '.'}
          </span>
        </React.Fragment>
      ))}
    </span>
  );
}

/** a glossary term's definition, floating by the term the mouse rests on */
function TermPeek({
  id,
  anchor,
  api,
  onTerm,
  lt
}: {
  id: string;
  anchor: HTMLElement;
  api: TermPeekApi;
  onTerm: (id: string) => void;
  lt: LearnText;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const g = lt.glossary(id);

  // below the term, or above it when the dialog's bottom is nearer; never past the screen's sides
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const a = anchor.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const below = a.bottom + gap + h <= window.innerHeight - margin || a.top - gap - h < margin;
    setPos({
      left: Math.max(margin, Math.min(a.left, window.innerWidth - w - margin)),
      top: Math.max(margin, Math.min(below ? a.bottom + gap : a.top - gap - h, window.innerHeight - h - margin))
    });
  }, [id, anchor]);

  return (
    <div
      ref={ref}
      className="term-peek"
      id={api.cardId}
      style={pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden', left: 0, top: 0 }}
      onPointerEnter={api.keep}
      onPointerLeave={(e) => e.pointerType === 'mouse' && api.hide()}
      onFocus={api.keep}
      onBlur={api.hide}
    >
      <button className="learn-link term-peek-head" onClick={() => onTerm(id)}>
        {lt.s('Glossary: {term}', { term: g.term })}
      </button>
      <p>
        <Linked text={g.definition} onTerm={onTerm} exclude={id} lt={lt} />
        <SeeAlsoList id={id} onTerm={onTerm} lt={lt} />
      </p>
    </div>
  );
}

export interface LearnTarget {
  tab: LearnTab;
  tech?: Tech;
  /** a glossary entry: its id, or its English term */
  term?: string;
}

/** the glossary entry a link or a #learn=term: address means */
export function glossaryId(term: string | undefined): string | undefined {
  if (!term) return undefined;
  const t = term.toLowerCase();
  return GLOSSARY.find((e) => e.id === t || e.term.toLowerCase() === t || slugify(e.term) === slugify(term))?.id;
}

/** how the HoDoKu rating works: the five levels with their score limits and the two picks inside them */
export function RatingExplainer() {
  const lt = useLearnText();
  const { rating } = lt.loc;
  const t = useT();
  return (
    <>
      <CurrentRating />
      {/* the way from the number in the top bar to the article about our own rating, with either of the two chosen (asked for by the owner, 26 December 2026) */}
      <p className="learn-acts learn-between">
        {/* (the address in the language of the words: Learn's own texts may still be on their way) */}
        <a className="learn-act" href={`${langPrefix(t.lang)}${OUR_RATING_URL}`} target="_blank" rel="noopener" aria-label={nameIfBroken(t('How the sudokUI rating works'))}>
          {softHyphens(t('How the sudokUI rating works'))}
        </a>
      </p>
      <YourRatingHere />
      {/* what follows stands under a button about sudokUI's own rating, so it needs its name whichever of the two the tab is named for */}
      <h4 className="learn-heading">{headingWords(t('HoDoKu rating'))}</h4>
      <p className="learn-lead">{softHyphens(rating.summary)}</p>
      <dl className="learn-points">
        {rating.points.map((p) => (
          <React.Fragment key={p.title}>
            <dt>{softHyphens(p.title)}</dt>
            <dd>{softHyphens(p.text)}</dd>
          </React.Fragment>
        ))}
      </dl>
      <BandTable
        level={lt.level}
        note={(l) => lt.loc.bandNotes[l]}
        upTo={(n) => lt.s('up to {n}', { n })}
        above={(n) => lt.s('above {n}', { n })}
        noLimit={lt.s('no limit')}
      />
    </>
  );
}

/** the orders the technique list can be read in */
export type LearnSort = 'family' | 'easiest' | 'common' | 'worth' | 'next';

/** label: the heading of the sorted list; menu: how the option reads in the closed select */
const sortOptions = (lt: LearnText): { value: LearnSort; label: string; menu: string; note?: string }[] => [
  { value: 'family', label: lt.s('By family'), menu: lt.s('By family') },
  {
    value: 'easiest',
    label: lt.s('Catalogue order'),
    menu: lt.s('Catalogue order'),
    note: lt.s('The catalogue follows sudokUI’s full search order and also lists techniques outside that order.')
  },
  {
    value: 'common',
    label: lt.s('Most often used'),
    menu: lt.s('Most often used first'),
    note: lt.sampleNote()
  },
  {
    value: 'worth',
    label: lt.s('Most worth learning'),
    menu: lt.s('Most worth learning first'),
    note: lt.rankingNote()
  },
  {
    value: 'next',
    label: lt.s('Learn next'),
    menu: lt.s('Learn next first'),
    note: lt.s(
      'The techniques most worth learning that you have used least on your own. Every move you make is credited with the easiest technique that justifies it, and a technique you have played unaided moves down the list. Your play stays on this device.'
    )
  }
];

interface Group {
  key: string;
  title: string;
  note: string;
  techs: Tech[];
}

function TechniqueList({
  focus,
  query,
  setQuery,
  sort: chosen,
  setSort,
  open,
  setOpen,
  onPractice,
  onExample,
  onScan,
  onTerm,
  onTech,
  lt
}: {
  focus?: Tech;
  query: string;
  setQuery: (q: string) => void;
  sort: LearnSort;
  setSort: (s: LearnSort) => void;
  open: Set<Tech>;
  setOpen: React.Dispatch<React.SetStateAction<Set<Tech>>>;
  onPractice: (tech: Tech) => void;
  onExample: (tech: Tech) => void;
  /** look for the technique in the running game; absent when no game is on */
  onScan?: (tech: Tech) => void;
  onTerm: (id: string) => void;
  /** open a technique in the list, unfolded */
  onTech: (tech: Tech) => void;
  lt: LearnText;
}) {
  const [examples, setExamples] = useState<Examples>(() => loadedExamples ?? {});
  useEffect(() => {
    if (loadedExamples) return;
    let live = true;
    import('../content/examples')
      .then((m) => {
        loadedExamples = m.EXAMPLES;
        if (live) setExamples(m.EXAMPLES);
      })
      // without the file the guide reads without its worked examples
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  // what the player has done with each technique, for the mastery line
  // and the "learn next" order (src/state/history.ts), where they want to
  // see it (You, Show my progress)
  const { techs } = useProgress();
  const shows = useSettings((s) => s.showProgress);
  const sorts = useMemo(() => sortOptions(lt).filter((s) => shows || s.value !== 'next'), [lt, shows]);
  const sort = chosen === 'next' && !shows ? 'worth' : chosen;

  const q = searchKey(query);
  const groups = useMemo((): Group[] => {
    // a search matches the name, family, aliases and kin line in the
    // reader's language and in English
    const visible = ALL_TECHS.filter((tech) => {
      if (!q) return true;
      const info = TECHS[tech];
      const words = [
        lt.techName(tech),
        info.name,
        lt.category(info.category),
        info.category,
        ...lt.techAka(tech),
        ...lt.kin(tech),
        ...(KIN[tech] ?? [])
      ];
      return words.some((w) => searchKey(w).includes(q));
    });
    if (sort === 'family') {
      return techniquesByFamily(visible).map(([cat, techs]) => ({
        key: slugify(cat),
        title: lt.category(cat),
        note: lt.categoryNote(cat),
        techs
      }));
    }
    const byIndex = (a: Tech, b: Tech) => TECHS[a].index - TECHS[b].index;
    const order =
      sort === 'common'
        ? (a: Tech, b: Tech) => share(b) - share(a) || byIndex(a, b)
        : sort === 'worth'
          ? (a: Tech, b: Tech) => worth(b) - worth(a) || byIndex(a, b)
          : sort === 'next'
            ? (a: Tech, b: Tech) => learnNextScore(b, techs) - learnNextScore(a, techs) || byIndex(a, b)
            : byIndex;
    const { label, note } = sorts.find((s) => s.value === sort)!;
    return [{ key: sort, title: label, note: note ?? '', techs: [...visible].sort(order) }];
  }, [q, sort, lt, sorts, techs]);
  const matches = groups.reduce((n, g) => n + g.techs.length, 0);
  const expandMatches = !!q && matches <= 3;

  const toggle = (tech: Tech, isOpen: boolean) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (isOpen) next.add(tech);
      else next.delete(tech);
      return next;
    });

  return (
    <>
      {/* the search and the order of the list, one row. On a phone the
          order is a square with an icon, the browser's own list over it,
          and the list's heading says which order is chosen */}
      <div className="learn-toolbar">
        <input
          className="learn-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lt.s('Search {n} techniques', { n: ALL_TECHS.length })}
          aria-label={lt.s('Search techniques')}
        />
        <span className="learn-sort-box">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 5h14M3 10h10M3 15h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <select
            className="learn-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as LearnSort)}
            aria-label={lt.s('Order of the list')}
            title={lt.s('Order of the list')}
          >
            {sorts.map((s) => (
              <option key={s.value} value={s.value}>
                {s.menu}
              </option>
            ))}
          </select>
        </span>
      </div>
      {!q && sort === 'family' && (
        <ChipRow label={lt.s('Technique families')}>
          {groups.map((g) => (
            <button
              key={g.key}
              onClick={() => document.getElementById(`learn-cat-${g.key}`)?.scrollIntoView({ block: 'start' })}
            >
              <span>{g.title}</span>
            </button>
          ))}
        </ChipRow>
      )}
      {matches === 0 && <p className="new-note learn-none">{lt.s('No technique matches “{q}”.', { q: query })}</p>}
      {groups.map((group) => (
        <section key={group.key} className="learn-group" id={`learn-cat-${group.key}`}>
          <h4 className="new-heading">{headingWords(group.title)}</h4>
          {group.note && <p className="learn-cat-note">{group.note}</p>}
          {group.techs.map((tech) => {
            const info = TECHS[tech];
            const doc = lt.techDoc(tech);
            const status = techStatus(tech);
            const price = hodokuPrice(tech);
            const rating = lt.ratingLine(tech);
            const aka = lt.techAka(tech);
            return (
              <details
                key={tech}
                id={`learn-${tech}`}
                className={`learn-tech ${focus === tech ? 'focus' : ''}`}
                open={open.has(tech) || expandMatches}
                onToggle={(e) => toggle(tech, (e.target as HTMLDetailsElement).open)}
              >
                <summary>
                  <span className="learn-name">
                    {status && <span className="learn-mark">{status.mark} </span>}
                    {lt.techName(tech)}
                  </span>
                  <span className={`level-badge level-${info.level.toLowerCase()}`}>{lt.level(info.level)}</span>
                  <span className="learn-score" title={rating}>
                    {price === null ? points(info.score) : `+${points(price)}`}
                  </span>
                  <EngineChips tech={tech} />
                  <span className="learn-what">
                    <Linked text={doc.what} exclude={techniqueExclusion(tech)} onTerm={onTerm} lt={lt} />
                  </span>
                  {lt.kinLine(tech) && <span className="learn-kin">{heldDots(lt.kinLine(tech))}</span>}
                  {sort !== 'family' && (
                    <span className="learn-freq">{lt.frequency(tech)}</span>
                  )}
                  {shows && techs[tech] && (
                    <span className="learn-mastery">
                      {lt.s('Your play: {n} unaided, {h} from hints', { n: techs[tech]!.unaided, h: techs[tech]!.hinted })}
                    </span>
                  )}
                </summary>
                <div className="learn-body">
                  <p>
                    <span className="learn-label">{lt.s('Why it works')}</span>
                    <Linked text={doc.why} exclude={techniqueExclusion(tech)} onTerm={onTerm} lt={lt} />
                  </p>
                  <p>
                    <span className="learn-label">{lt.s('How to spot it')}</span>
                    <Linked text={doc.spot} exclude={techniqueExclusion(tech)} onTerm={onTerm} lt={lt} />
                  </p>
                  {price !== info.score && <p className="learn-aka">{rating}</p>}
                  {examples[tech] && (open.has(tech) || expandMatches) && (
                    <WorkedExample tech={tech} example={examples[tech]!} onOpen={onExample} onTech={onTech} lt={lt} />
                  )}
                  {price === info.score && <p className="learn-aka">{rating}</p>}
                  <p className="learn-aka">{lt.frequencySummary(tech)}</p>
                  {aka.length > 0 && <p className="learn-aka">{lt.s('Also called {list}.', { list: aka.join(', ') })}</p>}
                  {status && <p className="learn-aka">{lt.s(status.note)}</p>}
                  {/* the card's acts, one row and one look */}
                  <div className="learn-acts">
                    {!status && (
                      <button className="learn-act" onClick={() => onPractice(tech)}>
                        {lt.s('Practise this technique')}
                      </button>
                    )}
                    {onScan && SCAN_TECHS.includes(tech) && (
                      <button className="learn-act" onClick={() => onScan(tech)} title={lt.s('Scan the running game for this technique (counts as assistance)')}>
                        {lt.s('Is it on my board?')}
                      </button>
                    )}
                    <a className="learn-act" href={`${langPrefix(lt.lang)}/learn/${techSlug(tech)}/`} target="_blank" rel="noopener">
                      {lt.s('Open as a page ↗')}
                    </a>
                  </div>
                </div>
              </details>
            );
          })}
        </section>
      ))}
    </>
  );
}

function GlossaryList({
  focus,
  restored,
  onTerm,
  lt
}: {
  /** the entry to show, by id */
  focus?: string;
  /** the glossary was open before: keep its scroll position instead of jumping to `focus` */
  restored: boolean;
  onTerm: (id: string) => void;
  lt: LearnText;
}) {
  useEffect(() => {
    if (focus && !restored) {
      document.getElementById(`term-${focus}`)?.scrollIntoView({ block: 'center' });
    }
  }, [focus, restored]);

  return (
    <>
      <p className="new-note learn-about">{lt.s('The words sudoku solvers use, and that the hints in sudokUI use, each defined once.')}</p>
      {GLOSSARY_GROUPS.map((group) => (
        <section key={group} className="learn-group">
          <h4 className="new-heading">{headingWords(lt.loc.glossaryGroups[group] ?? group)}</h4>
          <dl className="learn-glossary">
            {GLOSSARY.filter((e) => e.group === group).map((e) => {
              const g = lt.glossary(e.id);
              // in another language, the English word too: it is what most
              // sources and the hints use
              const labels = lt.glossaryLabels(e.id);
              return (
                <div key={e.id} id={`term-${e.id}`} className={focus === e.id ? 'focus' : ''}>
                  <dt>
                    {g.term}
                    {labels.length > 0 && <span className="learn-aka"> · {labels.join(' · ')}</span>}
                  </dt>
                  <dd>
                    <Linked text={g.definition} onTerm={onTerm} exclude={e.id} lt={lt} />
                    <SeeAlsoList id={e.id} onTerm={onTerm} lt={lt} />
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
    </>
  );
}

/** The practice routine also published at /how-the-best-solve/. */
function MethodGuide({ onTerm, lt }: { onTerm: (id: string) => void; lt: LearnText }) {
  const { method } = lt.loc;
  return (
    <>
      <p className="learn-lead">
        <Linked text={method.lead} onTerm={onTerm} lt={lt} />
      </p>
      {method.sections.map((s) => (
        <section key={s.heading} className="learn-group">
          <h4 className="learn-heading">{headingWords(s.heading)}</h4>
          {s.paragraphs.map((p, i) => (
            <p key={i} className="learn-prose">
              <Linked text={p} onTerm={onTerm} lt={lt} />
            </p>
          ))}
        </section>
      ))}
      <p className="learn-acts learn-end">
        <a className="learn-act" href={`${langPrefix(lt.lang)}/how-the-best-solve/`} target="_blank" rel="noopener">
          {lt.s('Open as a page ↗')}
        </a>
      </p>
    </>
  );
}

/**
 * The few ideas under the catalogue, each explained properly and then
 * "like I'm 12": the same copy as the /learn/intuition/ page.
 */
function IntuitionGuide({ onTerm, onTech, lt }: { onTerm: (id: string) => void; onTech: (tech: Tech) => void; lt: LearnText }) {
  const diagrams = useMemo(
    () =>
      Object.fromEntries(
        DIAGRAM_IDS.map((id) => [id, `data:image/svg+xml;utf8,${encodeURIComponent(intuitionDiagram(id, lt.s))}`])
      ),
    [lt]
  );
  const { intuition } = lt.loc;
  const jump = (id: string) => document.getElementById(`intuition-${id}`)?.scrollIntoView({ block: 'start' });
  return (
    <>
      <p className="learn-lead">
        <Linked text={intuition.lead} onTerm={onTerm} lt={lt} />
      </p>
      <ChipRow label={lt.s('Ideas on this page')}>
        {INTUITION.map((part) => (
          <button key={part.id} onClick={() => jump(part.id)}>
            <span>{intuition.parts[part.id].nav}</span>
          </button>
        ))}
      </ChipRow>
      {INTUITION.map((part) => (
        <section key={part.id} className="learn-group intuition-part" id={`intuition-${part.id}`}>
          <h4 className="new-heading">{headingWords(intuition.parts[part.id].heading)}</h4>
          <p className="learn-cat-note">{intuition.parts[part.id].intro}</p>
          {part.sections.map((s) => {
            const t = intuition.sections[s.id];
            return (
              <section key={s.id} className="intuition-section" id={`intuition-${s.id}`}>
                <h5 className="learn-heading">{headingWords(t.heading)}</h5>
                {t.paragraphs.map((p, i) => (
                  <p key={i} className="learn-prose">
                    <Linked text={p} onTerm={onTerm} lt={lt} />
                  </p>
                ))}
                {t.points && (
                  <dl className="intuition-timeline">
                    {t.points.map((pt) => (
                      <div key={pt.when}>
                        <dt>{pt.when}</dt>
                        <dd>{pt.what}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {s.source && (
                  <p className="intuition-techs">
                    <a className="learn-link" href={s.source.url} target="_blank" rel="noopener noreferrer">{lt.s(s.source.label)}</a>
                  </p>
                )}
                {s.diagram && (
                  <figure className="intuition-figure">
                    <img src={diagrams[s.diagram.id]} alt={t.caption} />
                    <figcaption>{t.caption}</figcaption>
                  </figure>
                )}
                {t.eli12 && (
                  <aside className="intuition-eli12">
                    <span className="learn-label">{lt.s("Explain it like I'm 12")}</span>
                    <p>{t.eli12}</p>
                  </aside>
                )}
                {s.techs && (
                  <p className="intuition-techs">
                    <span className="learn-label">{lt.s('In the catalogue')}</span>
                    {s.techs.map((tech, i) => (
                      <React.Fragment key={tech}>
                        {i > 0 && ' · '}
                        <button className="learn-link" onClick={() => onTech(tech)}>
                          {lt.techName(tech)}
                        </button>
                      </React.Fragment>
                    ))}
                  </p>
                )}
              </section>
            );
          })}
        </section>
      ))}
      <p className="learn-acts learn-end">
        <a className="learn-act" href={`${langPrefix(lt.lang)}${INTUITION_URL}`} target="_blank" rel="noopener">
          {lt.s('Open as a page ↗')}
        </a>
      </p>
    </>
  );
}

/** the last tab holds both ratings, and is named for the one the player has chosen to see (Settings, Rating) */
const RATING_TAB = msg('sudokUI rating');
const TAB_LABELS: Record<LearnTab, string> = {
  techniques: msg('Techniques'),
  intuition: msg('Intuition'),
  method: msg('How to solve'),
  glossary: msg('Glossary'),
  rating: msg('HoDoKu rating')
};

/**
 * A row that scrolls sideways where its parts do not fit (Theory's tabs on
 * a phone, the chips of the families): it says at which ends more wait,
 * for the stylesheet to fade those ends (styles.css, [data-more]), and a
 * mouse's wheel, which only turns up and down, moves it sideways while it
 * has somewhere to go. Returns what stops it.
 */
function sideways(row: HTMLElement, keepSelected?: () => void): () => void {
  const mark = () => {
    const more = row.scrollWidth - row.clientWidth;
    row.dataset.more = [row.scrollLeft > 1 && 'start', row.scrollLeft < more - 1 && 'end'].filter(Boolean).join(' ');
  };
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    const before = row.scrollLeft;
    row.scrollLeft += e.deltaY;
    // at its end the wheel is the dialog's again
    if (row.scrollLeft !== before) e.preventDefault();
  };
  mark();
  row.addEventListener('scroll', mark, { passive: true });
  row.addEventListener('wheel', wheel, { passive: false });
  window.addEventListener('resize', mark);
  // its parts change their width as a language's words arrive
  const seen = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    keepSelected?.();
    mark();
  }) : null;
  if (seen) for (const part of [row, ...row.children]) seen.observe(part);
  return () => {
    row.removeEventListener('scroll', mark);
    row.removeEventListener('wheel', wheel);
    window.removeEventListener('resize', mark);
    seen?.disconnect();
  };
}

/**
 * Theory's row of tabs: the chosen tab is brought into sight, with room
 * for its neighbour to show that there is one, by the row's own scroll
 * (scrollIntoView would scroll the dialog too). Returns the ref of the
 * row's frame.
 */
function useTabsInSight(chosen: LearnTab) {
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = frame.current?.firstElementChild as HTMLElement | null;
    if (!row) return;
    const tab = row.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    const keepSelected = () => {
      if (!tab) return;
      const peek = 32;
      const left = tab.offsetLeft;
      const right = left + tab.offsetWidth;
      let to = row.scrollLeft;
      if (left - peek < to) to = left - peek;
      else if (right + peek > to + row.clientWidth) to = right + peek - row.clientWidth;
      // the tab itself whole before any of its neighbour (a row hardly wider than its tab, on a zoomed phone)
      row.scrollLeft = Math.max(0, Math.min(Math.max(to, right - row.clientWidth), left));
    };
    keepSelected();
    return sideways(row, keepSelected);
  }, [chosen]);
  return frame;
}

/**
 * Chips that jump to a part of the page: one row that scrolls sideways,
 * never a cloud of rows (the fourteen families took a third of a phone's
 * screen before the first technique).
 */
function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  const row = useRef<HTMLElement>(null);
  useLayoutEffect(() => (row.current ? sideways(row.current) : undefined), []);
  return (
    <nav className="learn-chips" aria-label={label} ref={row}>
      {children}
    </nav>
  );
}

/** the guide under the switch between Practice and Theory, where the dialog has the switch: the Theory tab's panel */
function UnderHub({ hub, children }: { hub?: { onPractice: () => void }; children: React.ReactNode }) {
  return hub ? (
    <HubTabs active="theory" onPractice={hub.onPractice}>
      {children}
    </HubTabs>
  ) : (
    <>{children}</>
  );
}

export function LearnDialog({
  target,
  onClose,
  onPractice,
  hub,
  onExample,
  onScan
}: {
  target: LearnTarget;
  onClose: () => void;
  onPractice: (tech: Tech) => void;
  /** the other part of Learn, the practice list */
  hub?: { onPractice: () => void };
  /** put a technique's worked example on the board */
  onExample: (tech: Tech) => void;
  /** scan the running game for a technique; absent when no game is on */
  onScan?: (tech: Tech) => void;
}) {
  const t = useT();
  const lt = useLearnText();
  const [tab, setTab] = useState<LearnTab>(target.tab);
  const own = useShowsOwnRating();
  const tabName = (value: LearnTab) => (value === 'rating' && own ? RATING_TAB : TAB_LABELS[value]);
  const [term, setTerm] = useState(() => glossaryId(target.term));
  const [focusTech, setFocusTech] = useState(target.tech);
  // the tab a glossary term or a technique was looked up from, for the way back
  const [from, setFrom] = useState<LearnTab | null>(null);

  // what the technique list looks like survives a trip to the glossary:
  // the search, the sort order, which techniques are unfolded...
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<LearnSort>('family');
  const [open, setOpen] = useState<Set<Tech>>(() => new Set(target.tech ? [target.tech] : []));
  // A player comparing two techniques can tell their tabs apart. On
  // close, restore the board title only if the tab still belongs to us.
  useEffect(() => {
    const tech = tab === 'techniques' ? Array.from(open)[open.size - 1] : undefined;
    if (!tech) return;
    return nameTopic(`sudokUI | ${t.tech(tech)}`);
  }, [open, tab, t]);
  // ...and how far down each tab was scrolled (the dialog is the scroller)
  const body = useRef<HTMLDivElement>(null);
  const scrolls = useRef<Partial<Record<LearnTab, number>>>({});
  const scroller = () => body.current?.closest('.modal') as HTMLElement | null;
  const leave = () => {
    scrolls.current[tab] = scroller()?.scrollTop ?? 0;
  };
  const switchTab = (next: LearnTab) => {
    if (next === tab) return;
    leave();
    setFrom(null);
    setTab(next);
  };
  // a technique named in the Intuition guide opens unfolded in the list
  const openTech = (tech: Tech) => {
    leave();
    delete scrolls.current.techniques;
    setFrom(tab);
    setQuery('');
    setOpen((prev) => new Set(prev).add(tech));
    setFocusTech(tech);
    setTab('techniques');
  };
  // a glossary term clicked anywhere lands on its definition
  const openTerm = (id: string) => {
    leave();
    delete scrolls.current.glossary;
    if (tab !== 'glossary') setFrom(tab);
    setTerm(id);
    setTab('glossary');
    closePeek();
  };
  useLayoutEffect(() => {
    const saved = scrolls.current[tab];
    const el = scroller();
    if (saved !== undefined && el) el.scrollTop = saved;
  }, [tab]);

  // Run after Modal has focused the dialog. A jump to a technique should
  // put the next Tab inside that card. Returning to the list keeps its place.
  const jumpTech = tab === 'techniques' && scrolls.current.techniques === undefined ? focusTech : undefined;
  useEffect(() => {
    if (!jumpTech) return;
    const card = body.current?.querySelector(`#learn-${jumpTech}`);
    card?.scrollIntoView({ block: 'start' });
    card?.querySelector('summary')?.focus({ preventScroll: true });
  }, [jumpTech]);

  // the term popover: one for the whole dialog, opened by whichever term the mouse rests on
  const [peek, setPeek] = useState<{ id: string; anchor: HTMLElement } | null>(null);
  const peekCardId = React.useId();
  const peekTimer = useRef<number>();
  const closePeek = () => {
    window.clearTimeout(peekTimer.current);
    setPeek(null);
  };
  const peekApi = useMemo<TermPeekApi>(
    () => ({
      show(id, anchor) {
        window.clearTimeout(peekTimer.current);
        // Give the pointer time to cross another term on its way into the card.
        peekTimer.current = window.setTimeout(() => setPeek({ id, anchor }), PEEK_OPEN_MS);
      },
      hide() {
        window.clearTimeout(peekTimer.current);
        peekTimer.current = window.setTimeout(() => setPeek(null), PEEK_CLOSE_MS);
      },
      keep() {
        window.clearTimeout(peekTimer.current);
      }
    }),
    []
  );
  useEffect(() => () => window.clearTimeout(peekTimer.current), []);
  // it is placed against the screen: scrolling the dialog leaves it behind, so it goes
  useEffect(() => {
    if (!peek) return;
    const el = scroller();
    const close = () => setPeek(null);
    el?.addEventListener('scroll', close, { passive: true });
    window.addEventListener('resize', close);
    return () => {
      el?.removeEventListener('scroll', close);
      window.removeEventListener('resize', close);
    };
  }, [peek]);
  useEffect(closePeek, [tab]);

  const tabs = Object.keys(TAB_LABELS) as LearnTab[];
  const tabRow = useTabRow(tabs, tab, switchTab);
  const tabsRule = useTabsInSight(tab);
  return (
    <LearnModal
      title={t('Learn')}
      onClose={onClose}
      onEscape={() => {
        if (!peek) return false;
        closePeek();
        return true;
      }}
      wide
      icon="🎓"
      className="learn-dialog"
    >
      <TermPeekContext.Provider value={{ ...peekApi, activeAnchor: peek?.anchor, cardId: peekCardId }}>
      <div ref={body} lang={lt.lang}>
        {peek && (
          // its own terms are plain links: no popover over a popover
          <TermPeekContext.Provider value={null}>
            <TermPeek id={peek.id} anchor={peek.anchor} api={{ ...peekApi, cardId: peekCardId }} onTerm={openTerm} lt={lt} />
          </TermPeekContext.Provider>
        )}
        <UnderHub hub={hub}>
        {/* Theory's pages: a line of words under the switch, the chosen
            one underlined, on a rule from edge to edge. Where the five do
            not fit (a phone) the row scrolls sideways, the chosen tab kept
            in sight (useTabsInSight) */}
        <div className="learn-tabs-rule" ref={tabsRule}>
          <div className="learn-tabs" {...tabRow.row}>
            {tabs.map((value) => (
              <button key={value} {...tabRow.tab(value)} aria-label={nameIfBroken(t(tabName(value)))} onClick={() => switchTab(value)}>
                {softHyphens(t(tabName(value)))}
              </button>
            ))}
          </div>
        </div>
        <div className="learn-panel" {...tabRow.panel}>
        {from && from !== tab && (
          <button className="learn-link learn-back" aria-label={nameIfBroken(t(tabName(from)))} onClick={() => switchTab(from)}>
            ← {softHyphens(t(tabName(from)))}
          </button>
        )}
        {tab === 'techniques' && (
          <TechniqueList
            focus={focusTech}
            query={query}
            setQuery={setQuery}
            sort={sort}
            setSort={setSort}
            open={open}
            setOpen={setOpen}
            onPractice={onPractice}
            onExample={onExample}
            onScan={onScan}
            onTerm={openTerm}
            onTech={openTech}
            lt={lt}
          />
        )}
        {tab === 'glossary' && (
          <GlossaryList focus={term} restored={scrolls.current.glossary !== undefined} onTerm={openTerm} lt={lt} />
        )}
        {tab === 'intuition' && <IntuitionGuide onTerm={openTerm} onTech={openTech} lt={lt} />}
        {tab === 'method' && <MethodGuide onTerm={openTerm} lt={lt} />}
        {tab === 'rating' && <RatingExplainer />}
        </div>
        </UnderHub>
      </div>
      </TermPeekContext.Provider>
    </LearnModal>
  );
}
