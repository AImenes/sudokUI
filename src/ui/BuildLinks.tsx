import React from 'react';
import { useT } from '../content/i18n';

const REPO = 'https://github.com/AImenes/sudokUI';

// The release name comes from package.json. A branch build can be many
// commits ahead of that release, so link the exact revision separately.
export function BuildLinks() {
  const t = useT();
  const version = __APP_VERSION__.split('+')[0];
  const sha = __APP_COMMIT__;
  return (
    <span className="build-links">
      <a href={`${REPO}/releases/tag/v${version}`} target="_blank" rel="noreferrer">v{version}</a>
      {sha && (
        <>
          <span aria-hidden="true"> · </span>
          <a href={`${REPO}/commit/${sha}`} title={t('Open source on GitHub')} target="_blank" rel="noreferrer">{sha.slice(0, 7)}</a>
        </>
      )}
    </span>
  );
}
