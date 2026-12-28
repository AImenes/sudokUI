/**
 * The invitation to test the app from Google Play
 * (src/ui/testersNote.tsx): who sees it, worked out on the device from the
 * user agent, where the page plays and the date; its link, a plain one to
 * the testers' group on Google Groups that tells Google nothing of the page;
 * and the privacy page's paragraph about it, in each language.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { TESTERS_END, TESTERS_GROUP, TestersNote, asksAfter, onAndroid, showTestersNote, testerSigns, type TesterSigns } from '../src/ui/testersNote';
import { PRIVACY } from '../src/content/privacy';
import nb from '../src/content/locales/ui.nb';
import es from '../src/content/locales/ui.es';
import de from '../src/content/locales/ui.de';
import fr from '../src/content/locales/ui.fr';

const UA = {
  androidPhone: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36',
  androidTablet: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
  firefoxAndroid: 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0',
  samsung: 'Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36',
  iPhone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  iPhoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  iPad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
  linux: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
  /** Chrome on an Android tablet asking for the desktop site (its default from about 10 inches): word for word a Linux computer's */
  androidTabletDesktopSite: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
  chromebook: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'
};

/** an Android phone in a browser tab, today: the one who sees it */
const android: TesterSigns = { userAgent: UA.androidPhone, platform: 'Android', from: 'tab', today: '2026-12-08' };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('who sees the call for testers', () => {
  it('an Android phone or tablet in a browser tab, in any Android browser', () => {
    expect(showTestersNote(android)).toBe(true);
    for (const userAgent of [UA.androidPhone, UA.androidTablet, UA.firefoxAndroid, UA.samsung]) {
      // Firefox has no userAgentData: the user agent alone is enough
      expect(showTestersNote({ ...android, userAgent, platform: undefined }), userAgent).toBe(true);
    }
    // and the platform alone, where a browser gives one
    expect(onAndroid({ userAgent: UA.linux, platform: 'Android' })).toBe(true);
  });

  it('never an iPhone, an iPad or a computer', () => {
    for (const [userAgent, platform] of [
      [UA.iPhone, undefined],
      [UA.iPhoneChrome, undefined],
      [UA.iPad, undefined],
      [UA.windows, 'Windows'],
      [UA.mac, 'macOS'],
      [UA.linux, 'Linux'],
      [UA.chromebook, 'Chrome OS'],
      ['', undefined]
    ] as const) {
      expect(showTestersNote({ ...android, userAgent, platform }), userAgent).toBe(false);
    }
  });

  it('not on an Android tablet whose browser asks for the desktop site: it says Linux as a computer does, and is left out (a known gap, not a guess from the touch screen)', () => {
    expect(UA.androidTabletDesktopSite).not.toMatch(/Android/);
    // Chromium's desktop-site override says the platform is Linux too
    expect(showTestersNote({ ...android, userAgent: UA.androidTabletDesktopSite, platform: 'Linux' })).toBe(false);
    expect(showTestersNote({ ...android, userAgent: UA.androidTabletDesktopSite, platform: undefined })).toBe(false);
  });

  it('never in the app from Google Play, nor in sudokUI installed from the browser, which the Play app plays as once a reload by the browser has lost its marker', () => {
    expect(showTestersNote({ ...android, from: 'play' })).toBe(false);
    expect(showTestersNote({ ...android, from: 'pwa' })).toBe(false);
  });

  it('ends by itself: the last day is 28 February 2027, and from 1 March 2027 it never shows', () => {
    expect(TESTERS_END).toBe('2027-03-01');
    expect(showTestersNote({ ...android, today: '2027-02-28' })).toBe(true);
    for (const today of ['2027-03-01', '2027-03-02', '2027-12-24', '2028-01-01']) expect(showTestersNote({ ...android, today }), today).toBe(false);
  });

  it('reads this device: the user agent, the userAgentData platform where there is one, and where the page plays', () => {
    vi.stubGlobal('navigator', { userAgent: UA.firefoxAndroid });
    expect(testerSigns('2026-12-08')).toEqual({ userAgent: UA.firefoxAndroid, platform: undefined, from: 'tab', today: '2026-12-08' });
    vi.stubGlobal('navigator', { userAgent: UA.androidPhone, userAgentData: { platform: 'Android', mobile: true } });
    expect(testerSigns('2026-12-08')).toEqual(android);
  });
});

describe('the line', () => {
  // the line reads today's date, so these hold their own day: they pass on
  // and after TESTERS_END as on the day they were written
  const at = (day: string) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(`${day}T12:00:00`));
  };
  afterEach(() => {
    vi.useRealTimers();
  });

  it('links the testers’ group on Google Groups as a plain link in a new tab, with no referrer, and says which Google account to use and that the test’s own invitation comes later', () => {
    expect(TESTERS_GROUP).toBe('https://groups.google.com/g/sudokui-testers');
    at('2026-12-08');
    vi.stubGlobal('navigator', { userAgent: UA.androidPhone });
    for (const win of [false, true]) {
      const html = renderToStaticMarkup(createElement(TestersNote, { win }));
      expect(html).toContain(`<a href="${TESTERS_GROUP}" target="_blank" rel="noopener noreferrer">Join the testing group\u00a0<span aria-hidden="true">↗</span></a>`);
      expect(html).toContain('Help bring sudokUI to Google Play');
      expect(html).toContain('We’re looking for Android players to test the app for at least 14 days.');
      expect(html).toContain('Use your Google Play account. A separate invitation to the test follows.');
      // one link, nothing else to press, and an icon a screen reader passes by
      expect(html.match(/<a /g)).toHaveLength(1);
      expect(html).not.toContain('<button');
      expect(html).toContain('<svg viewBox="0 0 24 24" aria-hidden="true">');
    }
  });

  it('is nothing at all on a computer', () => {
    at('2026-12-08');
    vi.stubGlobal('navigator', { userAgent: UA.windows });
    expect(renderToStaticMarkup(createElement(TestersNote, {}))).toBe('');
  });

  it('is nothing at all on an Android phone from 1 March 2027, and still there on 28 February', () => {
    vi.stubGlobal('navigator', { userAgent: UA.androidPhone });
    at('2027-02-28');
    expect(renderToStaticMarkup(createElement(TestersNote, {}))).toContain(TESTERS_GROUP);
    for (const day of ['2027-03-01', '2027-06-15']) {
      at(day);
      expect(renderToStaticMarkup(createElement(TestersNote, {})), day).toBe('');
    }
  });

  it('is said in every language: a sentence of its own for each, with Google Play, Android and the 14 days in it', () => {
    for (const [lang, table] of Object.entries({ nb, es, de, fr } as Record<string, Record<string, string>>)) {
      expect(table['Help bring sudokUI to Google Play'], lang).toMatch(/sudokUI.*Google Play/);
      expect(table['We’re looking for Android players to test the app for at least 14 days.'], lang).toMatch(/Android.*14/);
      expect(table['Use your Google Play account. A separate invitation to the test follows.'], lang).toMatch(/Google.Play.*\. /);
    }
    expect((nb as Record<string, string>)['Join the testing group']).toBe('Bli med i testgruppen');
    expect((es as Record<string, string>)['Join the testing group']).toBe('Únete al grupo de pruebas');
  });
});

describe('when the win screen asks', () => {
  it('after the fifth finished puzzle and every 25th, by the number alone', () => {
    const asked = Array.from({ length: 101 }, (_, n) => n).filter(asksAfter);
    expect(asked).toEqual([5, 25, 50, 75, 100]);
  });
});

describe('the privacy page', () => {
  /** what each language says of the line, in the section on the app from Google Play */
  const SAYS = {
    en: {
      heading: 'The app from Google Play',
      marker: 'and so that it suggests neither installing sudokUI from the browser nor testing the app (below)',
      words: [
        'Until 1 March 2027, sudokui.app invites players to help test that app, with a link to the testers’ group on Google Groups',
        'in Settings, and at the end of the win screen after your fifth finished puzzle and every 25th',
        'only when sudokui.app is opened in a browser that says it runs on Android, not in the app from Google Play or in sudokUI installed from the browser',
        'worked out on your device, from the browser’s user agent, whether sudokUI runs as an app, the date and how many puzzles you have finished',
        'nothing is sent or kept for it, and the link does not tell Google which page you came from',
        'You join on Google’s site, with a Google account and under Google’s own privacy policy',
        'sudokUI’s developer runs the group and can see who has joined; the other members cannot'
      ]
    },
    nb: {
      heading: 'Appen fra Google Play',
      marker: 'og for at den verken skal foreslå å installere sudokUI fra nettleseren eller å teste appen (se under)',
      words: [
        'Fram til 1. mars 2027 inviterer sudokui.app spillere til å hjelpe til med å teste appen, med en lenke til testgruppen på Google Grupper',
        'i Innstillinger, og nederst på seiersskjermen etter det femte sudokuet du har løst og deretter hvert 25',
        'bare når sudokui.app er åpnet i en nettleser som oppgir at den kjører på Android, ikke i appen fra Google Play eller i sudokUI installert fra nettleseren',
        'avgjøres på enheten din ut fra nettleserens brukeragent, om sudokUI kjører som app, datoen og hvor mange sudokuer du har løst',
        'ingenting sendes eller lagres for den, og lenken forteller ikke Google hvilken side du kom fra',
        'Du blir med på Googles nettsted, med en Google-konto og etter Googles egne personvernregler',
        'kan se hvem som er med; det kan ikke de andre medlemmene'
      ]
    },
    es: {
      heading: 'La app de Google Play',
      marker: 'y para no sugerir que instales sudokUI desde el navegador ni que pruebes la app (más abajo)',
      words: [
        'Hasta el 1 de marzo de 2027, sudokui.app invita a los jugadores a ayudar a probar esa app, con un enlace al grupo de pruebas en Grupos de Google',
        'en Ajustes, y al final de la pantalla de victoria tras tu quinto sudoku terminado y después cada 25',
        'Solo aparece cuando sudokui.app se abre en un navegador que dice funcionar en Android, no en la app de Google Play ni en sudokUI instalado desde el navegador',
        'del agente de usuario del navegador, de si sudokUI funciona como app, de la fecha y de cuántos sudokus has terminado',
        'no se envía ni se guarda nada por ella, y el enlace no le dice a Google desde qué página llegaste',
        'Te unes en el sitio de Google, con una cuenta de Google y según la política de privacidad de Google',
        'puede ver quién se ha unido; los demás miembros no'
      ]
    },
    de: {
      heading: 'Die App aus Google Play',
      marker: '',
      words: [
        'Bis zum 1. März 2027',
        'nach deinem fünften gelösten Sudoku und danach nach jedem 25',
        'aus dem Datum und aus der Zahl deiner gelösten Sudokus',
        'dafür wird nichts gesendet oder aufbewahrt',
        'kann sehen, wer beigetreten ist; die anderen Mitglieder können das nicht'
      ]
    },
    fr: {
      heading: 'L’application Google Play',
      marker: '',
      words: [
        'mars 2027, sudokui.app invite à aider à tester cette application',
        'après votre cinquième sudoku terminé, puis tous les 25',
        'de la date et du nombre de sudokus que vous avez terminés',
        'rien n’est envoyé ni conservé pour cela',
        'peut voir qui l’a rejoint'
      ]
    }
  } as const;

  it('says, in each language and in its last two paragraphs, where the invitation shows, what the device reads to choose, that nothing is sent or kept for it, and who sees that you joined', () => {
    for (const lang of ['en', 'nb', 'es', 'de', 'fr'] as const) {
      const said = SAYS[lang];
      const section = PRIVACY[lang].sections.find((s) => s.paragraphs.at(-2)?.includes('2027') && s.paragraphs.some((p) => p.includes('from=play')))!;
      expect(section?.heading, lang).toBe(said.heading);
      // The marker is covered first; the invitation has the last two paragraphs.
      expect(section.paragraphs.slice(0, -2).join(' '), lang).toContain(said.marker);
      const note = section.paragraphs.slice(-2).join(' ');
      for (const words of said.words) expect(note, `${lang}: ${words}`).toContain(words);
    }
  });
});
