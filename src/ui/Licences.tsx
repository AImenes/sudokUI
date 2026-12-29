// Keep these texts in the page's own JS chunk. The service worker precaches
// it, including the exact GPL and the four notices beside the local fonts.
import React from 'react';
import { useT } from '../content/i18n';
import { REPO } from './BuildLinks';
import gpl from '../../LICENSE?raw';
import hodoku from './licences/HoDoKu.txt?raw';
import explainer from './licences/SudokuExplainer.txt?raw';
import lzString from './licences/lz-string.txt?raw';
import libraries from './licences/libraries.txt?raw';
import bitter from './fonts/Bitter-OFL.txt?raw';
import dmSans from './fonts/DM-Sans-OFL.txt?raw';
import kalam from './fonts/Kalam-OFL.txt?raw';
import nunito from './fonts/Nunito-OFL.txt?raw';
import './licences.css';

// HoDoKu.txt reproduces the notice in Options.java and Sudoku2.java.
// The solver classes carry Hobiger's line alone. This is a reference
// for the notices. The port's exact parent commit is not recorded.
const HODOKU = 'https://github.com/PseudoFish/Hodoku/blob/c37fe90bf1da7a95485d8f32a79060fa27dae47b/src/sudoku/Options.java';
// The port's own notices are in src/explainer/hint.ts, including serate.
const SUKAKU = 'https://github.com/SudokuMonster/SukakuExplainer/tree/362854eea4e983017726d406ac9ee8a28909bcc7';
const LZ_STRING = 'https://github.com/pieroxy/lz-string/blob/1.5.0/LICENSE';

function Link({ href, caption }: { href: string; caption: string }) {
  return <a href={href} target="_blank" rel="noreferrer">{caption}</a>;
}

function Notice({ subject, terms, children }: { subject: string; terms: string; children?: React.ReactNode }) {
  return (
    <details>
      <summary>{subject}</summary>
      {children}
      <pre lang="en">{terms}</pre>
    </details>
  );
}

export function Licences() {
  const t = useT();
  // As in BuildLinks, don't assume a tag already exists. When building
  // from a source archive there's no commit, so link to the repository.
  const sha = __APP_COMMIT__;
  return (
    <div className="licences">
      <div className="licence-source">
        <strong>sudokUI v{__APP_VERSION__}</strong>
        <Link href={sha ? `${REPO}/tree/${sha}` : REPO} caption={t('Source code on GitHub')} />
        {sha && <Link href={`${REPO}/archive/${sha}.zip`} caption={t('Download source (ZIP)')} />}
      </div>
      <p>{t('sudokUI is free software. You can share and modify it under the GNU GPL v3. It comes without warranty.')}</p>
      <Notice subject="GNU General Public License v3" terms={gpl} />

      <h5>{t('Puzzle ratings')}</h5>
      <p>{t('In December 2026 we adapted these two rating engines for sudokUI in TypeScript.')}</p>
      <Notice subject="HoDoKu 2.2" terms={hodoku}>
        <p>{t('The notice below appears in Options.java and Sudoku2.java in the PseudoFish fork of Bernhard Hobiger’s HoDoKu.')}</p>
        <p>
          <Link href="https://hodoku.sourceforge.net/" caption="HoDoKu" /> ·{' '}
          <Link href="https://github.com/yoki123/hodoku" caption="yoki123/hodoku" /> ·{' '}
          <Link href={HODOKU} caption="PseudoFish/Hodoku" />
        </p>
      </Notice>
      <Notice subject="Sudoku Explainer" terms={explainer}>
        <p>{t('Our port uses the work of Nicolas Juillerat, gsf and the SukakuExplainer contributors. Section 3 of the LGPL 2.1 allows us to distribute this copy under the GPL v3.')}</p>
        <p><Link href={SUKAKU} caption="SukakuExplainer 1.18.1 · 362854e" /></p>
      </Notice>

      <h5>{t('Software libraries')}</h5>
      <Notice subject="lz-string 1.5.0 · MIT" terms={lzString}>
        <p>{t('The link importer uses a port of the Base64 decoder from lz-string.')} <Link href={LZ_STRING} caption="pieroxy/lz-string" /></p>
      </Notice>
      <Notice subject={t('App and offline support · MIT')} terms={libraries} />

      <h5>{t('Typefaces')}</h5>
      <p>{t('DM Sans is bundled unchanged. Bitter, Kalam and Nunito include only the digits.')}</p>
      <Notice subject="DM Sans · SIL OFL 1.1" terms={dmSans} />
      <Notice subject="Bitter · SIL OFL 1.1" terms={bitter} />
      <Notice subject="Kalam · SIL OFL 1.1" terms={kalam} />
      <Notice subject="Nunito · SIL OFL 1.1" terms={nunito} />
    </div>
  );
}
