import { describe, expect, it } from 'vitest';
import { choicesOf, chosenBlock, SHARE_FROM } from '../worker/adminChosen';
import { preferences, shortcuts, videoSummary } from '../worker/adminHighlights';
import type { MoreRow } from '../worker/adminMore';
import { youtubeOf } from '../worker/adminYoutube';
import { OFF, ON, YOUTUBE_FROM } from '../worker/telemetry';

const today = '2027-02-21';
const now = new Date(today + 'T12:00:00Z');
const last = '2027-02-20';
const start = (n: number, fields: Record<string, string> = {}) =>
  ({ day: last, event: 'started', kind: 'new', shown: 'hodoku', personal: OFF, chosen: 'level', ...fields, n } as unknown as MoreRow);
const visit = (day: string, video: string, n: number) => ({ day, video, n } as unknown as MoreRow);

describe('shortcuts on the private report', () => {
  it('distinguishes failed reads, missing reports and measured zeroes', () => {
    expect(shortcuts(undefined, undefined, last)).toBe('');
    expect(shortcuts(null, null, last).match(/Data unavailable/g)).toHaveLength(4);
    const none = shortcuts(choicesOf(now, []), youtubeOf(now, []), last);
    expect(none).toContain('No settings reported');
    expect(none).toContain('No choices reported');
    expect(none.match(/<strong>—/g)).toHaveLength(3);
    expect(none).toContain('YouTube visits</span><strong>0</strong>');
    const known = shortcuts(choicesOf(now, [start(1)]), undefined, last);
    expect(known.match(/<strong>0<\/strong>/g)).toHaveLength(3);
  });

  it('uses only reported starts and new choices, with independent week and month totals', () => {
    const c = choicesOf(now, [
      start(3, { shown: 'sudokui', personal: ON, chosen: 'challenge' }),
      start(2, { kind: 'daily', shown: 'hidden', personal: ON, chosen: '' }),
      start(9, { shown: '', personal: '', chosen: '' }),
      start(7, { day: '2027-02-12' }),
      start(55, { day: today }), start(90, { kind: 'practice' }), start(500, { event: 'completed' })
    ])!;
    const s = shortcuts(c, undefined, last);
    expect(s).toContain('sudokUI selected</span><strong>3</strong><small>of 5 reported starts');
    expect(s).toContain('Personal rating on</span><strong>5</strong>');
    expect(s).toContain('Challenge me</span><strong>3</strong><small>of 3 known choices');
    const cards = preferences(c, today);
    expect(cards).toContain('12 reported · 9 unknown');
    expect(cards).toContain('10 reported · 9 unknown');
    expect(cards).not.toContain('href="#rating-evidence"');
  });

  it('draws shares only for categories with at least 50 reports', () => {
    const few = [start(SHARE_FROM - 1), start(50, { chosen: '', shown: '', personal: '' })];
    const cards = (rows: MoreRow[]) => preferences(choicesOf(now, rows)!, today, true);
    expect(cards(few)).not.toMatch(/%|class="measure"/);
    const enough = cards([...few, start(1, { kind: 'daily', shown: 'sudokui', chosen: '', personal: ON })]);
    expect(enough).toContain('width:2.00%');
    expect(enough).toContain('href="#rating-evidence"');
    expect(enough.split('id="picks"')[1]).not.toMatch(/%|class="measure"/);
  });

  it('rounds a half point consistently in the chart and the exported table', () => {
    const c = choicesOf(now, [start(46, { shown: 'sudokui' }), start(34)])!;
    expect(preferences(c, today)).toContain('<b>46</b><small>58%</small>');
    expect(chosenBlock(c, now).body).toContain('<td>58%</td>');
  });

  it('waits for comparable weeks and keeps visits without a recognised tag separate', () => {
    const launch = new Date(YOUTUBE_FROM + 'T00:00:00Z');
    const yesterday = new Date(+launch - 86400000).toISOString().slice(0,10);
    expect(videoSummary(youtubeOf(launch, [])!, yesterday)).toBe('');
    const first = youtubeOf(new Date(+launch + 86400000), [visit(YOUTUBE_FROM, 'rating', 1)])!;
    expect(videoSummary(first, YOUTUBE_FROM)).toContain('partial week');
    expect(shortcuts(undefined, first, YOUTUBE_FROM)).toContain('Comparison pending');
    const y = youtubeOf(now, [
      visit(last,'rating',3), visit(last,'short',2), visit(last,'',4), visit(last,'retired',2),
      visit(today,'app',25), visit('2027-02-09','app',9)
    ])!;
    const recent = videoSummary(y, last);
    expect(recent).toContain('11 visits');
    expect(recent).toContain('5 with a recognised video tag · 6 without one');
    expect(recent).not.toContain('retired');
    expect(shortcuts(undefined, y, last)).toContain('+2 vs prior week');
  });
});
