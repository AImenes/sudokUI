/**
 * "Visits from YouTube" on the dashboard (worker/adminYoutube.ts), from
 * version 2.2.3: its one query, its rows (a video of ours, YouTube with no
 * video named, all), the two comparisons, which wait until both of their
 * periods lie after the day YouTube got its own word, the links to copy,
 * and what the page says when the query fails.
 */
import { describe, expect, it } from 'vitest';
import { DATASET, metricsOf, renderAdmin, dashboardChecks, type Row } from '../worker/admin';
import { YOUTUBE_COLUMNS, YOUTUBE_DAYS, YOUTUBE_SPANS, VIDEO_LABELS, videoLink, youtubeBlock, youtubeFor, youtubeOf, youtubeQuery } from '../worker/adminYoutube';
import { dayInWords, sourceComparison, youtubeSince } from '../worker/adminInsights';
import { landingDaysQuery, type MoreRow } from '../worker/adminMore';
import { block } from '../worker/adminHtml';
import { VIDEOS, YOUTUBE_FROM, landingVideo, landingWord, linkVideo, videoTag } from '../worker/telemetry';
import { HOME_LANGS } from '../src/content/home';
import { samplePage, sampleRun, textOf } from './adminSample';

const DAY_MS = 86_400_000;
/** the UTC day so many days after another */
const after = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const at = (day: string, time = '10:00') => new Date(`${day}T${time}:00Z`);
const yt = (day: string, video: string, n: number) => ({ day: `${day} 00:00:00`, video, n }) as unknown as MoreRow;
/** a table row's cells */
const cells = (html: string, name: string) => {
  const row = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td>([\s\S]*?)<\/td>/g)].map((c) => c[1])).find((r) => r[0] === name);
  return row?.slice(1);
};
/** the block without what is folded away */
const inView = (html: string) => html.replace(/<details[\s\S]*?<\/details>/g, '');

/** a day by which both comparisons are long fair */
const LATER = after(YOUTUBE_FROM, 90);

describe('visits from YouTube: the query', () => {
  it('asks one small query of the landings whose word is youtube, per day and video, over the longer span twice', () => {
    const sql = youtubeQuery();
    expect(YOUTUBE_SPANS).toEqual([7, 28]);
    expect(YOUTUBE_DAYS).toBe(56);
    expect(sql).toContain(`FROM ${DATASET}`);
    expect(sql).toContain('blob6 AS video, SUM(_sample_interval * double2) AS n');
    // a day more than the whole days read: today so far, and the first day whole
    expect(sql).toContain("INTERVAL '57' DAY AND index1 = 'landing' AND blob5 = 'youtube'");
    expect(sql.endsWith('GROUP BY day, video ORDER BY day FORMAT JSON')).toBe(true);
  });

  it('is run by /admin?check, after the landings by word, which counts the rows the block reads', () => {
    const checks = dashboardChecks(at(LATER));
    const i = checks.findIndex((c) => c.sql === youtubeQuery());
    expect(checks[i].name).toBe('Visits from YouTube');
    expect(checks[i - 1].sql).toBe(landingDaysQuery());
    expect(YOUTUBE_COLUMNS).toEqual(['day', 'video']);
    expect(checks[i].kept({ data: [{ day: '2027-03-01 00:00:00', video: 'app', n: '2' }, { day: '2027-03-01 00:00:00', video: '', n: 1 }, { day: '2027-03-01 00:00:00', n: 1 }] })).toBe(2);
  });

  it('runs with the token, and gives null when it is refused, unreadable or unreachable', async () => {
    const asked: RequestInit[] = [];
    const ok = (async (_u: string, init?: RequestInit) => {
      asked.push(init!);
      return new Response(JSON.stringify({ data: [{ day: `${after(LATER, -1)} 00:00:00`, video: 'rating', n: '2' }] }));
    }) as unknown as typeof fetch;
    const y = await youtubeFor({ ADMIN_TOKEN: 'secret-token' }, at(LATER), ok, 'https://api.example/sql');
    expect(asked[0].body).toBe(youtubeQuery());
    expect((asked[0].headers as Record<string, string>).authorization).toBe('Bearer secret-token');
    expect(y!.rows.find((r) => r.video === 'rating')!.day).toBe(2);
    for (const answer of [() => new Response('busy', { status: 503 }), () => new Response('<html>'), () => Response.json({}), () => Response.json({ data: null }), () => Response.json({ data: [{ day: LATER, video: '', n: null }] }), () => Promise.reject(new Error('gone'))]) {
      expect(await youtubeFor({ ADMIN_TOKEN: 'x' }, at(LATER), (async () => answer()) as unknown as typeof fetch, 'https://api.example/sql')).toBeNull();
    }
  });
});

describe('visits from YouTube: the block', () => {
  it('has a row for each of our videos, one for YouTube with no video named, and all, over the last whole day, 7 days and 28, against as many before', () => {
    const y = youtubeOf(at(LATER), [
      // today so far: in no number
      yt(LATER, 'rating', 100),
      yt(after(LATER, -1), 'rating', 4),
      yt(after(LATER, -1), '', 2),
      // the first and the last day of the 7, and of the 7 before
      yt(after(LATER, -7), 'rating', 1),
      yt(after(LATER, -8), 'rating', 10),
      yt(after(LATER, -14), 'rating', 1),
      yt(after(LATER, -14), 'app', 3),
      // the last day of the 28, the first of the 28 before, its last, and a day past it
      yt(after(LATER, -28), 'app', 20),
      yt(after(LATER, -29), 'app', 5),
      yt(after(LATER, -56), 'app', 1),
      yt(after(LATER, -57), 'app', 900),
      yt(after(LATER, -20), 'short', 1)
    ])!;
    expect(y.since).toBe(YOUTUBE_FROM);
    expect(y.from).toEqual([null, null]);
    const html = block(youtubeBlock(y));
    expect(html).toContain('<h3>Visits from YouTube</h3>');
    const heads = [...html.slice(0, html.indexOf('</thead>')).matchAll(/<th>([^<]*)<\/th>/g)].map((m) => m[1]);
    expect(heads).toEqual(['Video', 'Last whole day', 'Last 7 days', '7 before', 'Change', 'Last 28 days', '28 before', 'Change']);
    expect(cells(html, VIDEO_LABELS.app)).toEqual(['0', '0', '3', '−3', '23', '6', '+17']);
    expect(cells(html, VIDEO_LABELS.rating)).toEqual(['4', '5', '11', '−6', '16', '0', '+16']);
    expect(cells(html, VIDEO_LABELS.short)).toEqual(['0', '0', '0', '0', '1', '0', '+1']);
    expect(cells(html, VIDEO_LABELS.lesson)).toEqual(['0', '0', '0', '0', '0', '0', '0']);
    expect(cells(html, 'YouTube, no video named')).toEqual(['2', '2', '0', '+2', '2', '0', '+2']);
    expect(cells(html, 'All from YouTube')).toEqual(['6', '7', '14', '−7', '42', '6', '+36']);
    // numbers only: no percentage, and nothing left to wait for
    expect(inView(html)).not.toContain('%');
    expect(html).not.toContain('A dash means');
    expect(inView(html)).toContain(`YouTube has had a word of its own since ${dayInWords(YOUTUBE_FROM)}. Before that, its visits were counted with the other social sites.`);
  });

  it('shows zeros with no data, and a name the list does not know as it is, made safe', () => {
    const empty = block(youtubeBlock(youtubeOf(at(LATER), [])));
    for (const name of [...VIDEOS.map((v) => VIDEO_LABELS[v]), 'YouTube, no video named', 'All from YouTube']) expect(cells(empty, name), name).toEqual(['0', '0', '0', '0', '0', '0', '0']);
    const y = youtubeOf(at(LATER), [yt(after(LATER, -1), '<b>old</b>', 3), yt(after(LATER, -2), 'app', 1)])!;
    expect(y.rows.map((r) => r.video)).toEqual([...VIDEOS, '', '<b>old</b>']);
    const html = block(youtubeBlock(y));
    expect(html).not.toContain('<b>old</b>');
    expect(cells(html, '&lt;b&gt;old&lt;/b&gt;')).toEqual(['3', '3', '0', '+3', '3', '0', '+3']);
    expect(cells(html, 'All from YouTube')![1]).toBe('4');
  });

  it('compares nothing with days before the word came, and says from when it does', () => {
    /** three visits each day from the word's day on */
    const daily = Array.from({ length: 60 }, (_, i) => yt(after(YOUTUBE_FROM, i), 'rating', 3));
    const seen = (today: string) => {
      const y = youtubeOf(at(today), daily.filter((r) => r.day.slice(0, 10) <= today))!;
      return { y, html: block(youtubeBlock(y)) };
    };
    // the day after: a whole day of the new word, partly under the old one, and no comparison
    const first = seen(after(YOUTUBE_FROM, 1));
    expect(cells(first.html, 'All from YouTube')).toEqual(['3', '3', '—', '—', '3', '—', '—']);
    const [week, month] = [after(YOUTUBE_FROM, 15), after(YOUTUBE_FROM, 57)];
    expect(first.y.from).toEqual([week, month]);
    expect(inView(first.html)).toContain(
      `A dash means there is no fair comparison yet: the earlier days reach back to ${dayInWords(YOUTUBE_FROM)} or before. The comparison starts on ${dayInWords(week)} for the 7 days and on ${dayInWords(month)} for the 28 days.`
    );
    // the last day the 7 before still take in the word's own day, which began under the old word
    expect(cells(seen(after(week, -1)).html, 'All from YouTube')).toEqual(['3', '21', '—', '—', '42', '—', '—']);
    const fair = seen(week);
    expect(cells(fair.html, 'All from YouTube')).toEqual(['3', '21', '21', '0', '45', '—', '—']);
    expect(fair.y.from).toEqual([null, month]);
    expect(inView(fair.html)).toContain(`The comparison starts on ${dayInWords(month)} for the 28 days.`);
    expect(cells(seen(after(month, -1)).html, 'All from YouTube')!.slice(4)).toEqual(['84', '—', '—']);
    const whole = seen(month);
    expect(cells(whole.html, 'All from YouTube')).toEqual(['3', '21', '21', '0', '84', '84', '0']);
    expect(whole.html).not.toContain('A dash means');
  });

  it('takes an earlier day from the data, should the version go live before the day set', () => {
    const early = after(YOUTUBE_FROM, -2);
    expect(youtubeSince()).toBe(YOUTUBE_FROM);
    expect(youtubeSince(early)).toBe(early);
    expect(youtubeSince(after(YOUTUBE_FROM, 3))).toBe(YOUTUBE_FROM);
    const y = youtubeOf(at(after(early, 15)), [yt(early, '', 1), yt(after(early, 1), 'app', 2)])!;
    expect(y.since).toBe(early);
    expect(y.all.spans[0]).toEqual({ now: 0, before: 2 });
    // a row that counts nothing sets no day
    expect(youtubeOf(at(LATER), [yt(early, '', 0)])!.since).toBe(YOUTUBE_FROM);
  });

  it('says when its query failed, in the open, with the links there all the same', () => {
    const b = youtubeBlock(null);
    expect(b.failed).toBe(true);
    const html = block(b);
    expect(inView(html)).toContain('<h3>Visits from YouTube</h3>');
    expect(inView(html)).toContain('could not be read for this table');
    expect(cells(html, 'All from YouTube')).toBeUndefined();
    expect(html).toContain('https://sudokui.app/?utm_source=youtube-rating');
  });

  it('says what the numbers are and are not, folded away', () => {
    const html = block(youtubeBlock(youtubeOf(at(LATER), [])));
    const note = textOf(html.match(/<details class="about"><summary>How visits from YouTube are counted<\/summary>([\s\S]*?)<\/details>/)![1]);
    for (const words of [
      'the server saw someone open sudokui.app from outside the site',
      'a browser that already holds sudokUI answers a home page or a share page itself',
      'Many apps report nothing',
      'one person can count more than once',
      "Links in a Short's description or comments cannot be tapped on YouTube",
      'Nothing ties a visit to a game',
      "counts as the Short's for anyone who taps it there",
      "a tagged link passed on, in a chat for example, still counts as its video's",
      VIDEOS.map(videoTag).join(', '),
      'counts as that site and names no video'
    ])
      expect(note).toContain(words);
  });
});

describe('visits from YouTube: the links to copy', () => {
  it('lists the home page in every language for each video, closed until opened, as text a tap selects, with no script and no link to follow', () => {
    const html = block(youtubeBlock(youtubeOf(at(LATER), [])));
    const box = html.match(/<details class="rest no-text"><summary>Links to copy, for each video and language<\/summary>([\s\S]*?)<\/details>/)![1];
    const links = [...box.matchAll(/<code class="pick">([^<]*)<\/code>/g)].map((m) => m[1]);
    expect(links).toHaveLength(VIDEOS.length * HOME_LANGS.length);
    expect(links).toEqual(VIDEOS.flatMap((v) => HOME_LANGS.map((lang) => videoLink(v, lang))));
    expect(links).toContain('https://sudokui.app/?utm_source=youtube-rating');
    expect(links).toContain('https://sudokui.app/nb/?utm_source=youtube-rating');
    expect(links).toContain('https://sudokui.app/fr/?utm_source=youtube-lesson');
    expect(html).not.toContain('<script');
    expect(box).not.toContain('<a ');
    // each one gives the word and the video it stands for, as the server reads it
    for (const v of VIDEOS)
      for (const lang of HOME_LANGS) {
        const request = new Request(videoLink(v, lang));
        expect(linkVideo(request.url)).toBe(v);
        expect(landingWord(request)).toBe('youtube');
        expect(landingVideo(request, landingWord(request))).toBe(v);
      }
  });
});

describe('visits from YouTube: on the page', () => {
  it('stands with the other landing blocks, under Where people come from, and the page as text has its numbers without the links', async () => {
    const html = await samplePage(at(after(YOUTUBE_FROM, 20)));
    const here = html.indexOf('<h3>Visits from YouTube</h3>');
    expect(here).toBeGreaterThan(html.indexOf('<h3>Where landings came from, last 7 days</h3>'));
    expect(here).toBeGreaterThan(html.indexOf('<h2>Where people come from</h2>'));
    expect(here).toBeLessThan(html.indexOf('<h2>What they play</h2>'));
    // the same visits in the 7-day table, under YouTube's own label
    const all = cells(html.slice(here), 'All from YouTube')!;
    expect(Number(all[1])).toBeGreaterThan(0);
    expect(cells(html, "YouTube (sudokUI's own videos included)")).toEqual([all[1], '0', all[1], expect.stringContaining('%')]);
    const text = html.match(/<textarea id="page-text"[^>]*>([\s\S]*?)<\/textarea>/)![1];
    expect(text).toContain('### Visits from YouTube');
    expect(text).toContain(`|All from YouTube|${all.join('|')}|`);
    expect(text).not.toContain('Links to copy');
    expect(text).not.toContain('?utm_source=youtube-');
    // still the two copy scripts alone
    expect(html.match(/<script/g)).toHaveLength(2);
  });

  it('keeps the page’s ways while the comparisons wait: every line in view short, and no two long notes under the same summary', async () => {
    const html = await samplePage(at(after(YOUTUBE_FROM, 5)));
    expect(inView(html)).toContain('A dash means there is no fair comparison yet');
    expect(inView(html)).toContain('YouTube was counted under Social until');
    for (const m of inView(html).matchAll(/<p class="(?:meta|lead|note)"[^>]*>([\s\S]*?)<\/p>/g)) expect(textOf(m[1]).length, textOf(m[1]).slice(0, 60)).toBeLessThanOrEqual(200);
    const abouts = [...html.matchAll(/<details class="about"><summary>([^<]*)<\/summary>/g)].map((m) => m[1]);
    expect(abouts).toContain('How visits from YouTube are counted');
    expect(new Set(abouts).size).toBe(abouts.length);
    for (const summary of abouts) expect(summary.length, summary).toBeLessThan(40);
  });

  it('keeps the page when only its query fails', async () => {
    const { html } = await sampleRun(at(LATER), { refuse: (sql) => sql === youtubeQuery() });
    expect(inView(html).match(/could not be read for this table/g)).toHaveLength(1);
    expect(inView(html)).toMatch(/<h3>Visits from YouTube<\/h3>\s*<p class="meta">The analytics API could not be read for this table\.<\/p>/);
  });
});

describe('visits from YouTube: changes in traffic', () => {
  const landing = (day: string, kind: string, n: number): Row => ({ day, event: 'landing', source: 'home', kind, via: '', n, standalone: 0, offline: 0, optin: 0, optin_offline: 0, optin_returning: 0 });
  const changes = (today: string, rows: Row[]) => sourceComparison(metricsOf(rows, at(today)).days);

  it('says that a rise of YouTube or a fall of Social may be only the new word, until both weeks lie after its day', () => {
    const fair = after(YOUTUBE_FROM, 15);
    const line = `YouTube was counted under Social until ${dayInWords(YOUTUBE_FROM)}. Before ${dayInWords(fair)}, a change in either may be only the new word.`;
    const rows = (today: string) => [landing(after(today, -9), 'social', 8), landing(after(today, -2), 'youtube', 8)];
    const early = after(YOUTUBE_FROM, 5);
    const html = changes(early, rows(early));
    expect(html).toContain('<tr><td>YouTube</td><td>8</td><td>0</td><td>+8</td>');
    expect(html).toContain('<tr><td>Social</td><td>0</td><td>8</td><td>−8</td>');
    expect(html).toContain(line);
    expect(changes(after(fair, -1), rows(after(fair, -1)))).toContain(line);
    // over: both weeks after the day; not begun: both before it; and nothing to say with neither in the table
    expect(changes(fair, rows(fair))).not.toContain('the new word');
    const before = after(YOUTUBE_FROM, -3);
    expect(changes(before, [landing(after(before, -2), 'social', 3)])).not.toContain('the new word');
    expect(changes(early, [landing(after(early, -2), 'search', 3)])).not.toContain('the new word');
  });

  it('is on the page as a landing word like the others', () => {
    const html = renderAdmin(metricsOf([landing(after(LATER, -1), 'youtube', 5), landing(after(LATER, -1), 'social', 5)], at(LATER)));
    expect(cells(html, "YouTube (sudokUI's own videos included)")).toEqual(['5', '0', '5', '50%']);
    expect(cells(html, 'Another social site or app (X, Instagram, Threads, LinkedIn, Bluesky and the like)')).toEqual(['5', '0', '5', '50%']);
  });
});
