/**
 * The Settings prompt asking for testers of the app from Google Play
 * (src/ui/testersNote.tsx): who sees it, worked out on the device from the
 * user agent, where the page plays and the date; its link, a plain one to
 * the testers' group on Google Groups that tells Google nothing of the page;
 * and the privacy page's paragraph about it, in each language.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { TESTERS_END, TESTERS_GROUP, TestersNote, onAndroid, showTestersNote, testerSigns, type TesterSigns } from '../src/ui/testersNote';
import { PRIVACY } from '../src/content/privacy';
import nb from '../src/content/locales/ui.nb';
import es from '../src/content/locales/ui.es';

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

  it('links the testers’ group on Google Groups as a plain link in a new tab, with no referrer, and says that joining is on Google Groups with a Google account', () => {
    expect(TESTERS_GROUP).toBe('https://groups.google.com/g/sudokui-testers');
    at('2026-12-08');
    vi.stubGlobal('navigator', { userAgent: UA.androidPhone });
    const html = renderToStaticMarkup(createElement(TestersNote));
    expect(html).toContain(`<a href="${TESTERS_GROUP}" target="_blank" rel="noopener noreferrer">Join the testers’ group</a>`);
    expect(html).toContain('Have an Android phone? Help test sudokUI’s app on Google Play.');
    expect(html).toContain('(on Google Groups, with a Google account)');
    // one link, nothing else to press
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).not.toContain('<button');
  });

  it('is nothing at all on a computer', () => {
    at('2026-12-08');
    vi.stubGlobal('navigator', { userAgent: UA.windows });
    expect(renderToStaticMarkup(createElement(TestersNote))).toBe('');
  });

  it('is nothing at all on an Android phone from 1 March 2027, and still there on 28 February', () => {
    vi.stubGlobal('navigator', { userAgent: UA.androidPhone });
    at('2027-02-28');
    expect(renderToStaticMarkup(createElement(TestersNote))).toContain(TESTERS_GROUP);
    for (const day of ['2027-03-01', '2027-06-15']) {
      at(day);
      expect(renderToStaticMarkup(createElement(TestersNote)), day).toBe('');
    }
  });

  it('says the same in Norwegian and Spanish, naming Google Groups as Google calls it there', () => {
    const tables = { nb: nb as Record<string, string>, es: es as Record<string, string> };
    expect(tables.nb['Join the testers’ group']).toBe('Bli med i testgruppen');
    expect(tables.nb['(on Google Groups, with a Google account)']).toBe('(på Google Grupper, med en Google-konto)');
    expect(tables.es['Join the testers’ group']).toBe('Únete al grupo de pruebas');
    expect(tables.es['(on Google Groups, with a Google account)']).toBe('(en Grupos de Google, con una cuenta de Google)');
    for (const table of Object.values(tables)) expect(table['Have an Android phone? Help test sudokUI’s app on Google Play.']).toContain('Android');
  });
});

describe('the privacy page', () => {
  /** what each language says of the line, in the section on the app from Google Play */
  const SAYS = {
    en: {
      heading: 'The app from Google Play',
      marker: 'and so that it suggests neither installing sudokUI from the browser nor testing the app (below)',
      words: [
        'Until 1 March 2027, sudokui.app shows a line in Settings with a link to the testers’ group on Google Groups',
        'when it is opened in a browser that says it runs on Android, but not in the app from Google Play or in sudokUI installed from the browser',
        'Whether to show it is worked out on your device, from the browser’s user agent, whether sudokUI runs as an app and the date',
        'nothing is sent or kept for it, the link does not tell Google which page you came from',
        'you join on Google’s site, with a Google account and under Google’s own privacy policy'
      ]
    },
    nb: {
      heading: 'Appen fra Google Play',
      marker: 'og for at den verken skal foreslå å installere sudokUI fra nettleseren eller å teste appen (se under)',
      words: [
        'Fram til 1. mars 2027 viser sudokui.app en linje i Innstillinger med en lenke til testgruppen på Google Grupper',
        'når siden er åpnet i en nettleser som oppgir at den kjører på Android, men ikke i appen fra Google Play eller i sudokUI installert fra nettleseren',
        'Om den skal vises, avgjøres på enheten din ut fra nettleserens brukeragent, om sudokUI kjører som app, og datoen',
        'ingenting sendes eller lagres for den, lenken forteller ikke Google hvilken side du kom fra',
        'du blir med på Googles nettsted, med en Google-konto og etter Googles egne personvernregler'
      ]
    },
    es: {
      heading: 'La app de Google Play',
      marker: 'y para no sugerir que instales sudokUI desde el navegador ni que pruebes la app (más abajo)',
      words: [
        'Hasta el 1 de marzo de 2027, sudokui.app muestra en Ajustes una línea con un enlace al grupo de pruebas en Grupos de Google',
        'cuando se abre en un navegador que dice funcionar en Android, pero no en la app de Google Play ni en sudokUI instalado desde el navegador',
        'Si se muestra o no se decide en tu dispositivo, a partir del agente de usuario del navegador, de si sudokUI funciona como app y de la fecha',
        'no se envía ni se guarda nada por ella, el enlace no le dice a Google desde qué página llegaste',
        'te unes en el sitio de Google, con una cuenta de Google y según la política de privacidad de Google'
      ]
    }
  } as const;

  it('says, in each language and in two sentences, where the line shows, what the device reads to choose, that nothing is sent or kept for it, and that joining is Google’s', () => {
    for (const lang of ['en', 'nb', 'es'] as const) {
      const said = SAYS[lang];
      const section = PRIVACY[lang].sections.find((s) => s.heading === said.heading)!;
      expect(section, lang).toBeDefined();
      // The marker is covered first. The two sentences about testers now each have their own paragraph.
      expect(section.paragraphs.slice(0, -2).join(' '), lang).toContain(said.marker);
      const note = section.paragraphs.slice(-2).join(' ');
      for (const words of said.words) expect(note, `${lang}: ${words}`).toContain(words);
      // short: two sentences (a full stop before a capital ends one; not the one in «1. mars»)
      expect(note.split(/\.\s+(?=\p{Lu})/u), lang).toHaveLength(2);
    }
  });
});
