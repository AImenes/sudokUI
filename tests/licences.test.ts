import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Licences } from '../src/ui/Licences';
import { decodeReactText, elementsOf, named } from './htmlText';

const read = (path: string) => new TextDecoder().decode(readFileSync(path));
const html = renderToStaticMarkup(createElement(Licences));
const notices = elementsOf(html, named('pre')).map(e => decodeReactText(e.body));

describe('Licences & source in Settings', () => {
  it('links to the build’s source and archive without guessing a tag', () => {
    const repo = 'https://github.com/AImenes/sudokUI';
    expect(html).toContain(`sudokUI v${__APP_VERSION__}`);
    if (__APP_COMMIT__) {
      expect(html).toContain(`href="${repo}/tree/${__APP_COMMIT__}"`);
      expect(html).toContain(`href="${repo}/archive/${__APP_COMMIT__}.zip"`);
    } else {
      expect(html).toContain(`href="${repo}"`);
      expect(html).not.toContain('/archive/');
    }
  });

  it('carries the full source licence and the OFL with each font’s copyright notice', () => {
    expect(notices).toContain(read('LICENSE'));
    for (const font of ['Bitter', 'DM-Sans', 'Kalam', 'Nunito']) {
      expect(notices).toContain(read(`src/ui/fonts/${font}-OFL.txt`));
    }
  });

  it('keeps the upstream notices distinct from the licence of the TypeScript ports', () => {
    const hodoku = notices.find(n => n.includes('Bernhard Hobiger'));
    expect(hodoku).toContain('Copyright (C) 2008-12  Bernhard Hobiger');
    expect(hodoku).toContain('Copyright (C) 2019-20  PseudoFish');
    expect(hodoku).toContain('(at your option) any later version');
    const header = read('src/explainer/hint.ts').split('// Ported to TypeScript')[0].replace(/^\/\/ ?/gm, '').trim();
    expect(notices.map(n => n.trim())).toContain(header);
    expect(html).toContain('LGPL 2.1');
  });

  it('matches the MIT terms and attributions of the bundled packages', () => {
    const mit = notices.find(n => n.includes('Copyright (c) 2013 pieroxy'))!;
    const libraries = notices.find(n => n.includes('Workbox'))!;
    // The listed packages share the permission notice and warranty text.
    // A dependency update changing either text or a credit needs a review.
    const terms = (s: string) => s.match(/Permission is hereby granted[\s\S]*?THE\s+SOFTWARE\./)![0].replace(/\s+/g, ' ');
    const check = (source: string) => {
      expect(libraries).toContain(source.match(/^Copyright .+$/m)![0]);
      expect(terms(libraries)).toBe(terms(source));
    };
    expect(terms(mit)).toBe(terms(libraries));
    for (const pkg of [
      'react', 'react-dom', 'scheduler', 'use-sync-external-store', 'zustand',
      'workbox-window', 'workbox-core', 'workbox-precaching', 'workbox-routing', 'workbox-strategies',
      'workbox-build', 'vite-plugin-pwa', 'rolldown'
    ]) check(read(`node_modules/${pkg}/LICENSE`));
    check(read('node_modules/vite/LICENSE.md'));
    // The Rollup and Evan Wallace notices accompanying the Rolldown helpers.
    for (const section of read('node_modules/rolldown/THIRD-PARTY-LICENSE').split('---').slice(0, 2)) check(section);
  });
});
