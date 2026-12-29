import React from 'react';
import { useT } from '../content/i18n';

export const REPO = 'https://github.com/AImenes/sudokUI';

// A build can go live before its tag exists. The version opens the
// published tags and the short hash opens this exact source revision.
export function BuildLinks() {
  const t = useT();
  const version = __APP_VERSION__.split('+')[0];
  const sha = __APP_COMMIT__;
  return (
    <span className="build-links">
      <a href={`${REPO}/tags`} title={t('Version tags on GitHub')} target="_blank" rel="noreferrer">v{version}</a>
      {sha && (
        <>
          <span aria-hidden="true"> · </span>
          <a href={`${REPO}/commit/${sha}`} title={t('Open source on GitHub')} target="_blank" rel="noreferrer">{sha.slice(0, 7)}</a>
        </>
      )}
    </span>
  );
}
