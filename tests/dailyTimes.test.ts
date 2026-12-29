/**
 * The daily's times, as the owner decided on 19 December 2026
 * (docs/online-goals.md, "Daily privacy"): the win screen and the share
 * line say how many solved the day unassisted, and from ten of them
 * (PUBLIC_FROM) a rounded typical time, never where a time stands: no place, no
 * tie, no percentile (the words in src/content/dailyLine.ts), in all
 * five languages; the share line is built
 * from the solve the device keeps, so it can be sent again after the win
 * screen has closed; and a time goes in by itself only once the player
 * has switched that on, only for an unassisted solve, and only as the
 * request the button makes (src/state/gameStore.ts, recordDaily).
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { ADVENT_URLS } from '../src/content/staticRoutes';

const storage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};

/** every request the app makes, and what the server answers a result with */
let requests: { url: string; method: string; body: any }[] = [];
let answerCount = 5;
(globalThis as any).fetch = async (url: string, init?: RequestInit) => {
  const body = init?.body ? JSON.parse(String(init.body)) : undefined;
  requests.push({ url, method: init?.method ?? 'GET', body });
  const stats = { no: body?.no ?? 0, count: answerCount, median: answerCount >= 10 ? 600 : null };
  return new Response(JSON.stringify({ ok: true, accepted: true, stats }), { status: 200, headers: { 'content-type': 'application/json' } });
};

const { useGame, dailyResultOf } = await import('../src/state/gameStore');
const { useDailyStats } = await import('../src/state/dailyStats');
const { useSettings } = await import('../src/state/settings');
const { useTelemetry } = await import('../src/state/telemetry');
const { dailyNumber, dailyDate, localDateKey, PUBLIC_FROM, LATE_DAYS } = await import('../src/content/dailies');
const { fieldLine, fieldPhrase, dailyLine, doorLine } = await import('../src/content/dailyLine');
const { makeTranslator } = await import('../src/content/i18n');
const nb = (await import('../src/content/locales/app.nb')).default;
const es = (await import('../src/content/locales/app.es')).default;
const de = (await import('../src/content/locales/app.de')).default;
const fr = (await import('../src/content/locales/app.fr')).default;

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const EMPTY = [...EASY].map((ch, i) => (ch === '.' ? i : -1)).filter((i) => i >= 0);
const T = { en: makeTranslator('en'), nb: makeTranslator('nb', nb), es: makeTranslator('es', es), de: makeTranslator('de', de), fr: makeTranslator('fr', fr) };
const LANGS = ['en', 'nb', 'es', 'de', 'fr'] as const;

const MINE = 40 * 15 + 5;
/** what the server answers for a day (worker/daily.ts): the count, and from ten a rounded typical time */
const field = (count: number, median: number | null = null) => ({ no: 9, count, median });
const BELOW = field(3);
/** twelve in, the snapshot's median 10 minutes (to five minutes below thirty) */
const ABOVE = field(12, 600);

describe('what the win screen says of the day’s times', () => {
  it('is the count alone below ten, and from ten the count and the rounded typical time, never a place, in every language', () => {
    expect(PUBLIC_FROM).toBe(10);
    const say = (lang: (typeof LANGS)[number]) => [field(1), BELOW, field(9), ABOVE, field(25, 1500)].map((f) => fieldLine(T[lang], f));
    expect(say('en')).toEqual([
      'Solved unassisted by 1 so far',
      'Solved unassisted by 3 so far',
      'Solved unassisted by 9 so far',
      'Solved unassisted by 12 so far, typical time about 10 min',
      'Solved unassisted by 25 so far, typical time about 25 min'
    ]);
    expect(say('nb')).toEqual([
      'Løst uten hjelp av 1 så langt',
      'Løst uten hjelp av 3 så langt',
      'Løst uten hjelp av 9 så langt',
      'Løst uten hjelp av 12 så langt, typisk tid rundt 10 min',
      'Løst uten hjelp av 25 så langt, typisk tid rundt 25 min'
    ]);
    expect(say('es')).toEqual([
      'Resuelto sin ayuda por 1 hasta ahora',
      'Resuelto sin ayuda por 3 hasta ahora',
      'Resuelto sin ayuda por 9 hasta ahora',
      'Resuelto sin ayuda por 12 hasta ahora, tiempo típico de unos 10 min',
      'Resuelto sin ayuda por 25 hasta ahora, tiempo típico de unos 25 min'
    ]);
    expect(say('de')).toEqual([
      'Bisher von 1 ohne Hilfe gelöst',
      'Bisher von 3 ohne Hilfe gelöst',
      'Bisher von 9 ohne Hilfe gelöst',
      'Bisher von 12 ohne Hilfe gelöst, typische Zeit etwa 10 Min.',
      'Bisher von 25 ohne Hilfe gelöst, typische Zeit etwa 25 Min.'
    ]);
    expect(say('fr')).toEqual([
      'Résolue sans aide 1 fois jusqu’ici',
      'Résolue sans aide 3 fois jusqu’ici',
      'Résolue sans aide 9 fois jusqu’ici',
      'Résolue sans aide 12 fois jusqu’ici, temps habituel d’environ 10 min',
      'Résolue sans aide 25 fois jusqu’ici, temps habituel d’environ 25 min'
    ]);
    // nobody yet: the screen's own line, not this one
    for (const lang of LANGS) expect(fieldLine(T[lang], field(0))).toBeNull();
    // a median that came below ten (a server before these rules) is never said
    expect(fieldLine(T.en, field(9, 420))).toBe('Solved unassisted by 9 so far');
    expect(fieldPhrase(T.en, field(9, 420))).toBe('9 unassisted solves so far');
  });

  it('has its other lines in every language', () => {
    for (const lang of ['nb', 'es', 'de', 'fr'] as const)
      for (const key of [
        'Your time is in',
        'A typical time appears after ten submissions and updates every ten more. Individual times stay private',
        'Send my time',
        'Nobody has sent in a time for this door yet',
        'Nobody has sent in a time for this daily yet'
      ]) {
        expect(T[lang](key), `${lang}: ${key}`).not.toBe(key);
        expect(T[lang](key)).not.toMatch(/\d|%|plass|puesto|Platz|place|rapide|raskere|schneller|rápido/);
      }
    // the words of a place, a tie or a share beaten are gone from every table
    for (const table of [nb.ui, es.ui, de.ui, fr.ui])
      for (const key of Object.keys(table)) expect(key).not.toMatch(/fastest of|faster than \{pct\}|tied for|count as a tie|and compare|where a daily time stands/);
    // the note under the player's own time says it is the day's numbers that show no single time, not the screen
    const NOTE = 'A typical time appears after ten submissions and updates every ten more. Individual times stay private';
    const numbers = { nb: 'Dagens tall viser aldri én enkelt tid', es: 'Las cifras del día nunca muestran', de: 'Die Zahlen des Tages zeigen nie', fr: 'Les chiffres du jour ne montrent jamais' };
    for (const [lang, words] of Object.entries(numbers)) expect(T[lang as keyof typeof numbers](NOTE), lang).toContain(words);
    for (const table of [nb.ui, es.ui, de.ui, fr.ui]) expect(Object.keys(table)).not.toContain('A rounded median shows once ten times are in. No single time is shown, yours included');
  });
});

describe('the daily’s share line', () => {
  const today = localDateKey();
  const no = dailyNumber(today)!;
  const played = { date: today, level: 'Hard' as const, score: 1100, seconds: MINE, assisted: false };

  it('says the day’s count once that very time is in, the rounded typical time from ten, never a place, and nothing otherwise', () => {
    const link = `https://sudokui.app/daily/${today}?vs=${MINE}`;
    const lead = { en: `sudokUI Daily #${no} · Hard (HoDoKu 1100) · 10:05 · unassisted`, nb: `Dagens sudokUI #${no} · ${T.nb.level('Hard')} (HoDoKu 1100) · 10:05 · uten hjelp`, es: `sudokUI diario n.º ${no} · ${T.es.level('Hard')} (HoDoKu 1100) · 10:05 · sin ayuda`, de: `sudokUI · Sudoku des Tages #${no} · ${T.de.level('Hard')} (HoDoKu 1100) · 10:05 · ohne Hilfe`, fr: `Grille du jour sudokUI n°\u00a0${no} · ${T.fr.level('Hard')} (HoDoKu 1100) · 10:05 · sans aide` };
    const below = { en: '3 unassisted solves so far', nb: '3 løsninger uten hjelp så langt', es: '3 resoluciones sin ayuda hasta ahora', de: 'bisher 3 Lösungen ohne Hilfe', fr: '3 résolutions sans aide jusqu’ici' };
    const above = {
      en: '12 unassisted solves so far, typical time about 10 min',
      nb: '12 løsninger uten hjelp så langt, typisk tid rundt 10 min',
      es: '12 resoluciones sin ayuda hasta ahora, tiempo típico de unos 10 min',
      de: 'bisher 12 Lösungen ohne Hilfe, typische Zeit etwa 10 Min.',
      fr: '12 résolutions sans aide jusqu’ici, temps habituel d’environ 10 min'
    };
    const one = { en: '1 unassisted solve so far', nb: '1 løsning uten hjelp så langt', es: '1 resolución sin ayuda hasta ahora', de: 'bisher 1 Lösung ohne Hilfe', fr: '1 résolution sans aide jusqu’ici' };
    for (const lang of LANGS) {
      const at = `https://sudokui.app/${lang === 'en' ? '' : lang + '/'}daily/${today}?vs=${MINE}`;
      expect(dailyLine(T[lang], no, played, BELOW, MINE)).toBe(`${lead[lang]} · ${below[lang]} · ${at}`);
      expect(dailyLine(T[lang], no, played, ABOVE, MINE)).toBe(`${lead[lang]} · ${above[lang]} · ${at}`);
      expect(dailyLine(T[lang], no, played, field(1), MINE)).toBe(`${lead[lang]} · ${one[lang]} · ${at}`);
      expect(fieldPhrase(T[lang], field(0))).toBeNull();
    }
    // not sent: no count
    expect(dailyLine(T.en, no, played, BELOW, undefined)).toBe(`sudokUI Daily #${no} · Hard (HoDoKu 1100) · 10:05 · unassisted · ${link}`);
    // a later solve of the same day is not the time the server holds
    expect(dailyLine(T.en, no, { ...played, seconds: MINE - 100 }, BELOW, MINE)).toBe(`sudokUI Daily #${no} · Hard (HoDoKu 1100) · 8:25 · unassisted · https://sudokui.app/daily/${today}?vs=${MINE - 100}`);
    // an assisted solve is in nobody's statistics, and says it had help
    expect(dailyLine(T.en, no, { ...played, assisted: true }, BELOW, MINE)).toBe(`sudokUI Daily #${no} · Hard (HoDoKu 1100) · 10:05 · assisted · ${link}`);
  });
});

describe('a door’s share line', () => {
  const today = localDateKey();
  const door = { year: 2026, door: 5, open: true };
  const played = { date: today, level: 'Easy' as const, score: 258, seconds: MINE, assisted: false };

  it('keeps a closed door’s result but links to the local calendar without a challenge', () => {
    for (const lang of LANGS)
      for (const over of [{}, { assisted: true }, { untimed: true as const, assisted: true }]) {
        const line = doorLine(T[lang], { ...door, open: false }, { ...played, ...over }, BELOW, MINE);
        expect(line.split(' ').at(-1), lang).toBe('https://sudokui.app' + ADVENT_URLS[lang]);
      }
  });

  it('says, as the daily’s does, the door’s count once that very time is among the door’s, from ten the rounded typical time, in every language', () => {
    expect(doorLine(T.en, door, played, BELOW, MINE)).toBe(
      `I opened door 5 of the sudokUI advent calendar in 10:05 · Easy (HoDoKu 258) · unassisted · 3 unassisted solves so far · https://sudokui.app/advent/2026/5?vs=${MINE}`
    );
    expect(doorLine(T.en, door, played, ABOVE, MINE)).toBe(
      `I opened door 5 of the sudokUI advent calendar in 10:05 · Easy (HoDoKu 258) · unassisted · 12 unassisted solves so far, typical time about 10 min · https://sudokui.app/advent/2026/5?vs=${MINE}`
    );
    expect(doorLine(T.nb, door, played, BELOW, MINE)).toBe(
      `Jeg åpnet luke 5 i julekalenderen i sudokUI på 10:05 · ${T.nb.level('Easy')} (HoDoKu 258) · uten hjelp · 3 løsninger uten hjelp så langt · https://sudokui.app/nb/advent/2026/5?vs=${MINE}`
    );
    expect(doorLine(T.es, door, played, ABOVE, MINE)).toBe(
      `Abrí la casilla 5 del calendario de adviento de sudokUI en 10:05 · ${T.es.level('Easy')} (HoDoKu 258) · sin ayuda · 12 resoluciones sin ayuda hasta ahora, tiempo típico de unos 10 min · https://sudokui.app/es/advent/2026/5?vs=${MINE}`
    );
    expect(doorLine(T.de, door, played, BELOW, MINE)).toBe(
      `Ich habe Türchen 5 des sudokUI-Adventskalenders in 10:05 geöffnet · ${T.de.level('Easy')} (HoDoKu 258) · ohne Hilfe · bisher 3 Lösungen ohne Hilfe · https://sudokui.app/de/advent/2026/5?vs=${MINE}`
    );
    expect(doorLine(T.fr, door, played, ABOVE, MINE)).toBe(
      `J’ai ouvert la porte 5 du calendrier de l’Avent de sudokUI en 10:05 · ${T.fr.level('Easy')} (HoDoKu 258) · sans aide · 12 résolutions sans aide jusqu’ici, temps habituel d’environ 10 min · https://sudokui.app/fr/advent/2026/5?vs=${MINE}`
    );
    // not sent: no count
    expect(doorLine(T.en, door, played, BELOW, undefined)).toBe(`I opened door 5 of the sudokUI advent calendar in 10:05 · Easy (HoDoKu 258) · unassisted · https://sudokui.app/advent/2026/5?vs=${MINE}`);
    // a later solve of the same door is not the time the server holds
    expect(doorLine(T.en, door, { ...played, seconds: MINE - 100 }, BELOW, MINE)).not.toContain('so far');
    // an assisted solve is in nobody's statistics, and says it had help
    expect(doorLine(T.en, door, { ...played, assisted: true }, BELOW, MINE)).toBe(`I opened door 5 of the sudokUI advent calendar in 10:05 · Easy (HoDoKu 258) · assisted · https://sudokui.app/advent/2026/5?vs=${MINE}`);
  });

  it('names HoDoKu beside the rating in every form of both lines, in every language, and leaves the number and the address as they were', () => {
    // sudokUI has a rating of its own too (24 December 2026): a bare number would not say whose it is
    const no = dailyNumber(today)!;
    for (const lang of LANGS)
      for (const over of [{}, { assisted: true }, { untimed: true as const, assisted: true }])
        for (const stats of [undefined, BELOW, ABOVE]) {
          const solve = { ...played, level: 'Unfair' as const, score: 1348, ...over };
          for (const line of [dailyLine(T[lang], no, solve, stats, MINE), doorLine(T[lang], door, solve, stats, MINE)]) {
            expect(line, lang).toContain(` · ${T[lang].level('Unfair')} (HoDoKu 1348) · `);
            expect(line.match(/1348/g), lang).toHaveLength(1);
            expect(line.split(' ').at(-1), lang).toMatch(/^https:\/\/sudokui\.app\/((nb|es|de|fr)\/)?(daily\/\d{4}-\d\d-\d\d|advent\/2026\/5)(\?vs=605)?$/);
          }
        }
  });

  it('has the win screen’s count and median in every language, for a door as for a daily', () => {
    for (const t of [T.nb, T.es, T.de, T.fr]) {
      expect(t('Solved unassisted by {count} so far', { count: '3' })).not.toBe('Solved unassisted by 3 so far');
      expect(t('Solved unassisted by {count} so far', { count: '3' })).toMatch(/3/);
      expect(t('Solved unassisted by {count} so far, typical time about {minutes} min', { count: '12', minutes: '7' })).toMatch(/12.*7/);
      expect(t('Nobody has sent in a time for this door yet')).not.toBe('Nobody has sent in a time for this door yet');
    }
  });
});

describe('sending a daily time', () => {
  const today = localDateKey();
  const todayNo = dailyNumber(today)!;
  const play = (cell: number, digit: number) => {
    useGame.getState().select([cell], false);
    useGame.getState().input(digit);
  };
  /** today's daily (on the EASY board), solved; help taken first if asked */
  const solveDaily = (opts: { no?: number; assisted?: boolean } = {}) => {
    const no = opts.no ?? todayNo;
    useGame.getState().startGame(EASY, 196, 'Easy', null, dailyDate(no));
    useGame.setState((s) => ({ info: s.info && { ...s.info, dailyNo: no } }));
    if (opts.assisted) useGame.getState().markAssisted();
    const solution = useGame.getState().info!.solution;
    for (const cell of EMPTY) play(cell, Number(solution[cell]));
    expect(useGame.getState().won).toBe(true);
  };
  const posts = () => requests.filter((r) => r.method === 'POST');
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    storage.clear();
    requests = [];
    answerCount = 5;
    useSettings.setState({ autoSendDaily: false, dontCount: true });
    useTelemetry.setState({ track: () => {} } as never);
    useDailyStats.setState({ tokens: {}, submitted: {}, pending: {}, stats: {}, played: {}, helped: {}, inFlight: {} });
    useGame.setState({ info: null, counted: false, solved: false, won: false, history: [], future: [] });
  });

  it('is off until the player turns it on: a solve sends nothing, and is kept on the device for its share line', async () => {
    expect(useSettings.getInitialState().autoSendDaily).toBe(false);
    solveDaily();
    await settle();
    expect(requests).toEqual([]);
    const kept = useDailyStats.getState().played[todayNo];
    expect(kept).toEqual({ date: today, level: 'Easy', score: 196, seconds: Math.floor(useGame.getState().elapsedMs() / 1000), assisted: false });
    // only the solve, never anything sent: the store keeps it under its own key, next to the tokens
    expect(JSON.parse(storage.get('sudokui-daily-v1')!).state.played[todayNo]).toEqual(kept);
  });

  it('on, sends an unassisted solve by itself: the same request the button makes, once', async () => {
    useSettings.setState({ autoSendDaily: true });
    solveDaily();
    expect(useDailyStats.getState().inFlight[todayNo]).toBe(true);
    await settle();
    expect(posts()).toHaveLength(1);
    const [post] = posts();
    expect(post.url).toBe(`/api/daily/${todayNo}/send`);
    const { token, ...sent } = post.body;
    expect(sent).toEqual(dailyResultOf(useGame.getState()));
    expect(Object.keys(post.body).sort()).toEqual(['grid', 'hints', 'no', 'seconds', 'token', 'unassisted']);
    expect(post.body.unassisted).toBe(true);
    expect(token).toBe(useDailyStats.getState().tokens[todayNo]);
    expect(useDailyStats.getState().submitted[todayNo]).toBe(sent.seconds);
    expect(useDailyStats.getState().inFlight[todayNo]).toBeUndefined();
    // the solve undone and made again is the same solve: nothing more goes
    useGame.getState().undo();
    useGame.getState().redo();
    await settle();
    expect(posts()).toHaveLength(1);
  });

  it('never sends an assisted solve, a day the server has closed, or a day already sent', async () => {
    useSettings.setState({ autoSendDaily: true });
    solveDaily({ assisted: true });
    await settle();
    expect(requests).toEqual([]);
    expect(useDailyStats.getState().played[todayNo].assisted).toBe(true);
    solveDaily({ no: todayNo - LATE_DAYS - 1 });
    await settle();
    expect(requests).toEqual([]);
    useDailyStats.setState({ submitted: { [todayNo]: 300 } });
    solveDaily();
    await settle();
    expect(requests).toEqual([]);
  });

  it('keeps at most 31 days of solves on the device, whatever order they were solved in (the review of the reach batch)', () => {
    const played = (no: number) => ({ date: dailyDate(no), level: 'Easy' as const, score: 196, seconds: 600, assisted: false });
    // newest first, as a player opening friends' links to older dailies would
    for (let no = 100; no >= 40; no--) useDailyStats.getState().recordPlayed(no, played(no));
    const kept = Object.keys(useDailyStats.getState().played).map(Number).sort((a, b) => a - b);
    expect(kept).toHaveLength(31);
    expect(kept[0]).toBe(70);
    // a month of dailies, then one older one: still 31, the oldest dropped
    useDailyStats.setState({ played: {} });
    for (let no = 30; no <= 60; no++) useDailyStats.getState().recordPlayed(no, played(no));
    useDailyStats.getState().recordPlayed(20, played(20));
    expect(Object.keys(useDailyStats.getState().played)).toHaveLength(31);
  });

  it('drops a time the switch queued offline once the switch is off; a tapped one still goes', async () => {
    const base = { grid: '1'.repeat(81), seconds: 600, hints: 0, unassisted: true };
    useDailyStats.setState({ pending: { [todayNo]: { no: todayNo, ...base, auto: true }, [todayNo - 1]: { no: todayNo - 1, ...base } } });
    useSettings.setState({ autoSendDaily: false });
    await useDailyStats.getState().flushPending();
    expect(posts().map((r) => r.body.no)).toEqual([todayNo - 1]);
    expect(useDailyStats.getState().pending).toEqual({});
    // and the flag never leaves the device
    expect(Object.keys(posts()[0].body).sort()).toEqual(['grid', 'hints', 'no', 'seconds', 'token', 'unassisted']);
    // with the switch on, a queued time goes
    requests = [];
    useDailyStats.setState({ pending: { [todayNo]: { no: todayNo, ...base, auto: true } } });
    useSettings.setState({ autoSendDaily: true });
    await useDailyStats.getState().flushPending();
    expect(posts().map((r) => r.body.no)).toEqual([todayNo]);
  });

  it('rechecks automatic sending after each queued result, even if the previous request is still pending when switched off', async () => {
    const base = { grid: '1'.repeat(81), seconds: 600, hints: 0, unassisted: true, auto: true };
    useSettings.setState({ autoSendDaily: true });
    useDailyStats.setState({ pending: {
      [todayNo - 1]: { no: todayNo - 1, ...base },
      [todayNo]: { no: todayNo, ...base }
    } });
    const sending = useDailyStats.getState().flushPending();
    expect(posts().map((r) => r.body.no)).toEqual([todayNo - 1]);
    useSettings.setState({ autoSendDaily: false });
    await sending;
    expect(posts().map((r) => r.body.no)).toEqual([todayNo - 1]);
    expect(useDailyStats.getState().pending).toEqual({});
  });

  it('leaves the next queued result to the page that took over during the previous send', async () => {
    const { play } = await import('../src/state/play');
    const base = { grid: '1'.repeat(81), seconds: 600, hints: 0, unassisted: true };
    useDailyStats.setState({ pending: {
      [todayNo - 1]: { no: todayNo - 1, ...base },
      [todayNo]: { no: todayNo, ...base }
    } });
    const role = play.role;
    try {
      const sending = useDailyStats.getState().flushPending();
      play.role = 'view';
      await sending;
      expect(posts().map((r) => r.body.no)).toEqual([todayNo - 1]);
      expect(useDailyStats.getState().pending[todayNo]).toEqual({ no: todayNo, ...base });
    } finally {
      play.role = role;
    }
    await useDailyStats.getState().flushPending();
    expect(posts().map((r) => r.body.no)).toEqual([todayNo - 1, todayNo]);
    expect(useDailyStats.getState().pending).toEqual({});
  });

  it('sends nothing for a game that is no published daily', async () => {
    useSettings.setState({ autoSendDaily: true });
    useGame.getState().startGame(EASY, 196, 'Easy');
    const solution = useGame.getState().info!.solution;
    for (const cell of EMPTY) play(cell, Number(solution[cell]));
    await settle();
    expect(requests).toEqual([]);
    expect(useDailyStats.getState().played).toEqual({});
  });
});

describe('the privacy page on the daily’s times', () => {
  it('says, in every language, that a time goes when tapped, or by itself only once the player has switched that on', async () => {
    const { PRIVACY } = await import('../src/content/privacy');
    const label = { en: 'Send my daily times automatically', nb: nb.ui['Send my daily times automatically'], es: es.ui['Send my daily times automatically'] };
    const sendLabel = { en: 'Send my time', nb: nb.ui['Send my time'], es: es.ui['Send my time'] };
    const off = { en: 'It is off until you turn it on.', nb: 'Den er av til du slår den på.', es: 'Está apagado hasta que lo enciendes.' };
    const never = { en: 'It skips assisted solves', nb: 'aldri en løsning der du har fått hjelp', es: 'nunca una partida en la que hayas usado ayuda' };
    for (const lang of ['en', 'nb', 'es'] as const) {
      const section = PRIVACY[lang].sections[3];
      expect(section.heading).toBe(PRIVACY[lang].sections.find((s) => s.paragraphs.join(' ').includes(sendLabel[lang]))!.heading);
      const automaticStart = section.paragraphs.findIndex((p) => p.includes(label[lang]));
      expect(automaticStart).toBeGreaterThan(0);
      const automatic = section.paragraphs.slice(automaticStart).join(' ');
      expect(section.paragraphs[0]).toContain(sendLabel[lang]);
      expect(automatic).toContain(label[lang]);
      expect(automatic).toContain(off[lang]);
      expect(automatic).toContain(never[lang]);
      expect(automatic).toContain('31');
      // nor does it say any more that the app shows where a time stands
      expect(automatic).not.toMatch(/where your time stands|hvor tiden din står|cómo queda tu tiempo/);
      // and the switch that leaves the device out of the counts says daily times are not its business
      expect(PRIVACY[lang].sections[2].paragraphs.join(' ')).toContain(lang === 'en' ? 'or by themselves once you have switched that on' : lang === 'nb' ? 'eller av seg selv når du har slått det på' : 'o por sí solos si lo has activado');
    }
  });
});
