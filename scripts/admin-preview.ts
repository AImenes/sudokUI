/** Offline dashboard for review. Uses the tests' fake Access, Analytics and D1.
 * npx vite-node scripts/admin-preview.ts /tmp/sudokui-insights.html */
import { writeFileSync } from 'node:fs';
import { version } from '../package.json';
import { sampleRun } from '../tests/adminSample';

const out = process.argv[2];
if (!out?.endsWith('.html')) throw new Error('Provide a new .html filename outside dist and public.');
const { status, html } = await sampleRun(new Date('2027-02-25T15:25:00Z'), { release: version, comparison: true });
if (status !== 200) throw new Error(`Sample dashboard returned ${status}`);
writeFileSync(out, html
  .replace('<title>sudokUI admin</title>', '<title>sudokUI insights · Sample data</title>')
  .replace('<header>', '<p style="font-size:13px;color:var(--accent);margin:0 0 4px">Sample data · Offline preview</p><header>')
  .replace('<a href="/admin?check">Check every query against the real data</a>.', 'Query checks are available on the live dashboard.')
  .replace('sudokUI /admin, generated ', 'Sample data · sudokUI /admin, generated '), { flag: 'wx' });
