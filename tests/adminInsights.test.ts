import { describe, expect, it } from 'vitest';
import { metricsOf, renderAdmin, type Row } from '../worker/admin';
import { compareWeeks, platformWeeks, platformActivity, levelFocus, practiceActivity, releaseActivity, sourceComparison, weekOverview } from '../worker/adminInsights';
import { soFarOf } from '../worker/adminToday';
import { moreOf, moreBlocks, TOP_VERSIONS, type MoreRow } from '../worker/adminMore';
import { ALONE, HELPED } from '../worker/telemetry';
import { sampleRun, textOf } from './adminSample';
import { decode } from '../worker/adminText';

const now = new Date('2027-01-04T23:59:59Z');
function row(day: string, n: number, fields: Partial<Row> = {}): Row {
  return { day, n, event: 'started', kind: 'new', source: 'tab', via: 'en', standalone: 0, offline: 0,
    optin: 0, optin_offline: 0, optin_returning: 0, ...fields };
}
const more = (fields: Record<string, string>, n: number) => ({ ...fields, n }) as MoreRow;

describe('comparisons on the private dashboard', () => {
  it('matches weekdays across a year boundary, including zeroes and excluding the partial day', () => {
    const m = metricsOf([
      row('2026-12-20', 200), row('2026-12-21', 9), row('2026-12-27', 3),
      row('2026-12-28', 4), row('2027-01-03', 16, {kind: 'advent'}),
      row('2027-01-03', 33, {kind: 'practice'}), row('2027-01-04', 888)
    ], now);
    const w = compareWeeks(m.days)!;
    expect([w.current, w.prior]).toEqual(['28 Dec–3 Jan', '21–27 Dec']);
    expect(w.metrics[0]).toMatchObject({now: 20, before: 12, delta: 8, higher: 1, lower: 1});
    expect(w.metrics[0].pairs[0]).toEqual({ weekday: 'Mon', now: 4, before: 9 });
    expect(w.metrics[0].pairs[6]).toEqual({ weekday: 'Sun', now: 16, before: 3 });
    expect(w.metrics[0].detail).toContain('4 starts vs 12');
    expect(w.metrics[0].now).toBe(m.week.starts);
    expect(compareWeeks(m.days.slice(-14))).toBeNull();
  });

  it('counts real reported finishes, labels unknown sources, and separates visits, checks and practice', () => {
    const today = '2027-01-03';
    const data = [
      row(today, 7, {event:'completed', kind:'', offline:2, optin:3, optin_offline:2}),
      row(today, 9, {event:'completed', kind:'practice'}),
      row(today, 4, {event:'landing', source:'calendar', kind:'search'}),
      row(today, 5, {event:'landing', source:'home', kind:'search'}),
      row(today, 2, {event:'landing', source:'daily', kind:'ai'}),
      row(today, 11, {event:'landing', source:'home', kind:'none'}),
      row(today, 3, {event:'landing', source:'p', kind:'reddit'}),
      row(today, 3, {event:'rated', kind:'Easy', source:'page'}),
      row(today, 6, {event:'rated', kind:'Hard'}),
      row('2026-12-26', 10, {event:'rated', kind:'Hard'}),
      row('2026-12-26', 12, {event:'started', kind:'old'})
    ];
    const m = metricsOf(data, now);
    const metrics = compareWeeks(m.days)!.metrics;
    expect(metrics.map(v => v.now)).toEqual([0, 7, 21, 9]);
    expect(metrics[1].now).not.toBe(m.week.total);
    expect(metrics[2].parts.map(p => p.now)).toEqual([5,2,11,3]);
    expect(metrics[3].parts.map(p => p.now)).toEqual([3,6]);
    expect(metrics[3].delta).toBe(-1);
    for (const metric of metrics) {
      expect(metric.parts.reduce((s, p) => s + p.now, 0)).toBe(metric.now);
      expect(metric.parts.reduce((s, p) => s + p.before, 0)).toBe(metric.before);
    }
    const report = decode(renderAdmin(m).match(/<textarea id="page-text"[^>]*>([\s\S]*?)<\/textarea>/)![1]);
    expect(report).toContain('Chart: Rating checks, recent/previous.');
    expect(report).toContain('|AI assistants|2|0|+2|');
    expect(report).toContain('|In the app|6|10|−4|');
  });

  it('distinguishes practice starts, whole grids and the partial day without inferring finds', () => {
    const data = [
      row('2026-12-24', 8, { kind: 'practice' }),
      row('2027-01-01', 2, { kind: 'practice' }),
      row('2027-01-02', 4, { kind: 'practice', event: 'completed' }),
      row('2027-01-02', 9, { event: 'completed' }),
      row('2027-01-04', 5, { kind: 'practice' })
    ];
    const text = textOf(practiceActivity(metricsOf(data, now).days));
    expect(text).toContain('First moves 2 8 5 Grids solved 4 0 0');
    expect(text).toContain('technique finds stay on the device');
    expect(text).not.toContain('%');
  });

  it('keeps sources lost this week and counts distinct active days for each source', () => {
    const visit = (day: string, kind: string, n: number) => row(day, n, { event: 'landing', source: 'p', kind });
    const data = [
      visit('2026-12-26', 'github', 9),
      visit('2026-12-29', 'ai', 4),
      visit('2027-01-03', 'ai', 1),
      visit('2027-01-04', 'github', 21)
    ];
    const traffic = textOf(sourceComparison(metricsOf(data, now).days));
    expect(traffic).toContain('GitHub 0 9 −9 0 / 7 AI assistants 5 0 +5 2 / 7');
    expect(sourceComparison(metricsOf([], now).days)).toBe('');
  });

  it('compares only elapsed hours with past whole days, including days without events', () => {
    const readAt = '2027-01-04T01:30:00Z';
    const hours = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [
      new Date(now.getTime() - (i + 1) * 86400000).toISOString().slice(0, 10), [i + 1, 9000]
    ]));
    hours['2027-01-04'] = [5, 8000];
    hours['2026-12-21'] = [8000, 8000];
    expect(soFarOf(hours, readAt, 14)).toMatchObject({ today: 5, yesterday: 1, median: 7, days: 13 });
    delete hours['2026-12-22'];
    expect(soFarOf(hours, readAt, 14)?.median).toBe(6);
    expect(soFarOf({}, readAt, 14)?.median).toBeNull();
  });

  it('avoids invented trends and invalid bar heights for quiet weeks', () => {
    const html = weekOverview(metricsOf([], now).days);
    expect(html).toContain('No starts recorded in either week.');
    expect(html).not.toMatch(/NaN|Infinity|[+-]\d+%|higher on|lower on/);
    expect(html.match(/height:0\.00%/g)).toHaveLength(56);
  });

  it('subtracts practice from plays and known assistance, leaving older completions unknown', () => {
    const play = (kind: string, help: string, n: number, event = 'completed') =>
      more({day:'2027-01-01', band:'Hard', event, kind, help}, n);
    const stats = moreOf(now, [
      play('practice','',8,'started'), play('practice',HELPED,6), play('practice',ALONE,2),
      play('daily','',12,'started'), play('daily',HELPED,3), play('daily',ALONE,4), play('','',3)
    ], [
      more({day:'2027-01-02',band:'Easy',bucket:'50'},10),
      more({day:'2027-01-02',band:'Hard',bucket:'49'},9)
    ], null,null,null);
    const html = levelFocus(stats);
    const hard = html.match(/<td>Hard<\/td>[\s\S]*?<\/tr>/)![0];
    // 10 finishes, 7 with known help status, 3 of those with help.
    expect(textOf(hard)).toBe('Hard 12 10 4 / 7');
    expect(stats.levels!.find(r => r.level === 'Hard')!.helped - stats.practice!.find(r => r.level === 'Hard')!.helped).toBe(3);
    expect(hard).not.toContain('<small>');
    expect(html).toContain('Hard (9)');
    expect(html).not.toContain('Easy (10)');
    expect(levelFocus({ ...stats, times: null })).not.toContain('class="coverage"');
    expect(levelFocus({...stats, levels:null})).toBe('');
  });

  it('counts all versions before limiting the table, groups builds and distinguishes a missing read', () => {
    const version = (version: string, n: number, source = 'tab') => more({version,source}, n);
    const versions = [
      ...Array.from({length:TOP_VERSIONS}, (_,i) => version('1.0.'+i, 10)),
      version('2.0.1+abcdef0',2),version('2.0.1',3),version('2.0.10',2),version('2.0.1+1234567',2,'play')
    ];
    const stats = moreOf(now,null,null,null,versions,null);
    const report = releaseActivity(stats.versions,'2.0.1');
    expect(report).toContain('<td>Browser</td><td>5</td><td>107</td><td>5%');
    expect(report).toContain('<td>Installed web app</td><td>0</td><td>0</td><td>—');
    expect(report).toContain('<td>Google Play</td><td>2</td><td>2</td><td>100%');
    expect(releaseActivity(null,'2.0.1')).toBe('');
    const top = moreBlocks(stats).versions.body;
    expect(top.match(/<tr>/g)).toHaveLength(TOP_VERSIONS + 1);
    expect(top).toContain('<td>9%</td>');
    expect(top).not.toContain('2.0.1+abcdef0');
  });

  it('leaves failed queries visible, with no made-up values in their place', async () => {
    const {html} = await sampleRun(now, {refuse: sql => sql.includes(' AS version') || sql.includes(' AS help')});
    expect(html).toContain('The analytics API could not be read for this table');
    expect(html).not.toContain('Release activity · v');
    expect(html).not.toContain('Games outside practice');
    expect(html).toContain('panel-starts');
  });
});

describe('starts by platform', () => {
  it('counts starts, never installations, repeated devices, completions or drills as people', () => {
    const m = metricsOf([
      row('2027-01-03', 9, { source: 'pwa', kind: 'daily', offline: 3, optin: 4, optin_returning: 4 }),
      row('2027-01-03', 5, { source: 'pwa' }),
      row('2026-12-28', 2, { source: 'pwa' }),
      row('2026-12-28', 3, { source: 'play' }),
      row('2026-12-29', 12, { source: 'tab' }),
      row('2026-12-30', 1, { source: '<fake>' }),
      row('2026-12-27', 7, { source: 'pwa' }),
      row('2027-01-04', 15, { source: 'pwa' }),
      row('2027-01-02', 41, { source: 'pwa', kind: 'practice' }),
      row('2027-01-02', 20, { event: 'completed', source: 'pwa', standalone: 20 }),
      row('2027-01-01', 100, { event: 'rated', source: 'pwa' })
    ], now);
    const weeks = platformWeeks(m.days);
    expect(weeks[3].total).toBe(m.week.starts);
    expect(weeks[3].total).toBe(32);
    expect(weeks[3].platforms.map(p => [p.key, p.n, p.active])).toEqual([['pwa',16,2],['play',3,1],['tab',12,1],['unknown',1,1]]);
    expect(weeks[2].platforms[0].n).toBe(7);
    expect(weeks[3].platforms[0].share).toBe(0.5);
    expect(weeks[0].platforms[0].share).toBeNull();
    const seen = platformActivity(m.days);
    expect(seen).toContain('50.0%');
    expect(seen).toContain('2/7');
    expect(seen).not.toMatch(/<fake>|NaN|Infinity/);
    const text = decode(renderAdmin(m).match(/<textarea id="page-text"[^>]*>([\s\S]*?)<\/textarea>/)![1]);
    expect(text).toContain('Where games start');
    expect(text).toContain('|Installed web app|16|7|50.0%|2/7|');
    expect(text).toContain('unique players');
    expect(text).toContain('Installed web app over four weeks');
    expect(text).toContain('|28 Dec–3 Jan|16|32|50.0%|2/7|');
  });
  it('reports no share when a week has no starts, and keeps missing history distinct', () => {
    expect(platformActivity([])).toBe('');
    const html = platformActivity(metricsOf([], now).days);
    expect(html).toContain('<td>—</td>');
    expect(html).not.toMatch(/Unreported|NaN|Infinity|<td>0\.0%/);
  });
});

it('separates New and imports from the scheduled levels and omits unknown help status from the denominator', () => {
  const event = (kind: string, help: string, n: number, action = 'completed') =>
    more({ day:'2027-01-02', band:'Extreme', event:action, kind, help }, n);
  const stats = moreOf(now, [
    event('new','',24,'started'), event('new', ALONE, 8), event('new', HELPED, 2), event('new','',5),
    event('daily','',12,'started'), event('daily', ALONE, 7), event('advent', ALONE, 1),
    event('shared', ALONE, 3), event('practice', HELPED, 99), event('',ALONE, 4)
  ], null,null,null,null);
  expect(stats.newLevels?.find(l => l.level === 'Extreme')).toEqual({ level: 'Extreme', begun:24, solved:15, said:10, helped:2 });
  const block = levelFocus(stats);
  const detail = block.split('New and imported puzzles only</summary>')[1];
  expect(textOf(detail.match(/<td>Extreme<\/td>[\s\S]*?<\/tr>/)![0])).toBe('Extreme 24 15 8 / 10 80.0%');
});
