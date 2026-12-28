/**
 * The whole dashboard as text (worker/adminText.ts): at the top of /admin,
 * a button that copies it and a closed box with it in a read-only field;
 * compact Markdown for a language model to read; and all of the page, the
 * tables in closed boxes too, by reading the page's own HTML, so a section
 * added later is in it with nothing to remember. Read here over the real
 * handleAdmin and the made-up month (tests/adminSample.ts).
 */
import { describe, expect, it } from 'vitest';
import { metricsOf, renderAdmin } from '../worker/admin';
import { LEFT_OUT, decode, pageText, pageTextBlock } from '../worker/adminText';
import { block, refBlock, section, tile, tiles } from '../worker/adminHtml';
import { samplePage, textOf } from './adminSample';
import { withoutElements, withoutScripts } from './htmlText';
import { version } from '../package.json';

/** the text the page holds, as the owner copies it: the read-only field's, its characters read */
const textIn = (html: string) => decode(html.match(/<textarea id="page-text"[^>]*>([\s\S]*?)<\/textarea>/)![1]);

/** the page without the text field: the page the text is made from */
const withoutText = (html: string) => html.replace(/<div class="copy"><button type="button" id="copy-page">[\s\S]*?<\/script>\n/, '');

/** the page without what it marks no-text: a repeat of what the text says elsewhere */
const withoutRepeats = (html: string) => withoutElements(html, (_, start) => /\bclass="[^"]*\bno-text\b[^"]*"/.test(start));

/**
 * Every piece of text the page shows, closed boxes included, as textContent
 * reads it, but for what the text leaves out: the title (its first line says
 * it), the contents line, buttons, the "more columns" cues, the long notes
 * and the scripts. Each is a run of text between two tags.
 */
function shown(html: string): string[] {
  const body = withoutScripts(withoutRepeats(withoutText(html)).slice(html.indexOf('<body>')))
    .replace(/<details class="about">[\s\S]*?<\/details>/g, '')
    .replace(/<button[\s\S]*?<\/button>/g, '')
    .replace(/<p class="swipe[^"]*"[^>]*>[\s\S]*?<\/p>/g, '')
    .replace(/<nav[\s\S]*?<\/nav>/g, '')
    .replace(/<h1>[\s\S]*?<\/h1>/g, '');
  return body
    .split(/<[^>]+>/)
    .map((t) => decode(t).replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

const AT = ['2026-11-20T15:00:00Z', '2026-12-01T10:00:00Z', '2026-12-07T10:00:00Z', '2027-03-01T12:00:00Z'];

describe('the whole page as text', () => {
  it('sits at the top, on one line: a button that copies it, and a closed box with the text in a read-only field to select by hand', async () => {
    const html = await samplePage(new Date('2026-12-07T10:00:00Z'));
    const top = html.indexOf('<div class="copy"><button type="button" id="copy-page">Copy the whole page as text</button><span id="copy-page-said" class="meta" role="status"></span>');
    expect(top).toBeGreaterThan(html.indexOf('<h1>'));
    expect(top).toBeLessThan(html.indexOf('<nav class="toc"'));
    const kb = Math.round(new TextEncoder().encode(textIn(html)).length / 100) / 10;
    expect(html).toContain(`<details id="page-text-box"><summary>The whole page as text, to select by hand (${kb} KB)</summary>`);
    expect(html).not.toMatch(/<details id="page-text-box"[^>]* open/);
    expect(html).toMatch(/<textarea id="page-text" readonly [^>]*>sudokUI \/admin, generated /);
    // the button and the box's line side by side; the box open takes a line of its own; on a touch screen the field's
    // text is 16 px, so a phone does not zoom in when it is focused
    for (const rule of ['.copy{display:flex;flex-wrap:wrap;', '.copy details[open]{flex-basis:100%}', '@media (pointer:coarse){summary{padding:8px 0}textarea{font-size:16px}}']) expect(html).toContain(rule);
    // the script copies the field's own text: the clipboard, else the browser's copy command, else the box opened and the
    // text selected, by select() and by setSelectionRange too, which a phone's Safari heeds where it may not heed select()
    const script = html.slice(html.indexOf("document.getElementById('copy-page')"), html.indexOf('</script>', html.indexOf("document.getElementById('copy-page')")));
    for (const step of ['navigator.clipboard.writeText(text)', "document.execCommand('copy')", "document.getElementById('page-text-box').open = true", 'area.select()', 'area.setSelectionRange(0, text.length)']) expect(script).toContain(step);
    // the text is the page's, made from the page as built
    const m = metricsOf([], new Date('2026-12-07T10:00:00Z'));
    const bare = renderAdmin(m);
    expect(textIn(bare)).toBe(pageText(withoutText(bare).slice(bare.indexOf('<body>')), { generatedAt: m.generatedAt, oslo: '11:00 in Oslo', build: version }));
  });

  it("starts with what, when, in UTC and in Oslo, and which build, and ends with what it leaves out, once", async () => {
    const text = textIn(await samplePage(new Date('2026-12-07T10:00:00Z')));
    const lines = text.split('\n');
    expect(lines[0]).toBe(`sudokUI /admin, generated 2026-12-07 10:00 UTC (11:00 in Oslo), build ${version}`);
    expect(lines.at(-1)).toBe(LEFT_OUT);
    expect(text.split(LEFT_OUT)).toHaveLength(2);
    // the day in Oslo when it is another
    expect(textIn(await samplePage(new Date('2026-12-01T23:30:00Z'))).split('\n')[0]).toBe(`sudokUI /admin, generated 2026-12-01 23:30 UTC (00:30 in Oslo, Wednesday 2 December), build ${version}`);
  });

  for (const at of AT) {
    it(`holds every piece of text the page shows, the closed tables included, ${at}`, async () => {
      const html = await samplePage(new Date(at));
      const text = textIn(html);
      const flat = text.replace(/\s+/g, ' ');
      const pieces = shown(html);
      expect(pieces.length).toBeGreaterThan(1500);
      for (const p of pieces) expect(flat, p).toContain(p);
      // and the long notes are not in it, nor the buttons and cues
      for (const note of [...html.matchAll(/<details class="about"><summary>[^<]*<\/summary>([\s\S]*?)<\/details>/g)].map((m) => textOf(m[1]))) {
        expect(flat).not.toContain(note.slice(0, 80));
      }
      for (const out of ['More columns to the right', 'Copy as a row', 'Copy the whole page', 'How today is counted', 'How these numbers are counted']) expect(text).not.toContain(out);
      // nor what the page marks as a repeat: the header's time (the first line says it) and its link, the launch log's row
      // (the reading line again), the box line that names that row, and the week's verdict at the top (Toward 100 a day says it)
      for (const out of ['Generated 20', 'Check every query', '| 20', 'the row to copy by hand', 'Toward 100 a day: ']) expect(text).not.toContain(out);
      // shorter than the page's own text, whose long notes and markup it leaves out
      expect(text.length).toBeLessThan(textOf(withoutText(html)).length);
    });
  }

  it('has a heading for each section and table, a line per tile, and each table as Markdown with its header row', async () => {
    const html = await samplePage(new Date('2026-12-07T10:00:00Z'));
    const text = textIn(html);
    const lines = text.split('\n');
    for (const [, h] of html.matchAll(/<h2>([^<]*)<\/h2>/g)) expect(lines).toContain(`## ${decode(h)}`);
    for (const [, h] of html.matchAll(/<h3>([^<]*)<\/h3>/g)) expect(lines).toContain(`### ${decode(h)}`);
    // every tile: "- Label: value (the lines under it)"
    expect(lines).toContain("- Completed, last 7 days: 335 (sent live, online)");
    expect(lines).toContain('- Completion: 63% (yesterday 66%)');
    expect(lines.find((l) => l.startsWith('- Completed, all time: '))).toMatch(
      /^- Completed, all time: [\d,]+ \(since 2026-10-22; the days before counted every game opened and are left out; sent live, practice apart; \+\d+ kept offline; today's 22 so far included\)$/
    );
    const tilesOnPage = [...html.matchAll(/<dt>/g)].length;
    // ("Begun by 10:00 UTC" has a colon of its own)
    expect(lines.filter((l) => /^- .+?: /.test(l))).toHaveLength(tilesOnPage);
    expect(lines).toContain('- Begun by 10:00 UTC: 16 (yesterday by 10:00, 14; 13-day median 16 · practice included; 24% by then · peak 18:00–19:00 UTC)');
    // every table: its header row, the rule, a row per row, unpadded, nothing aligned; a long table's column that is 0 or —
    // on every row named once instead, after the table (the doors still to come, every column but their days and ratings)
    // (but the links to copy under Visits from YouTube, which the page marks no-text)
    const tables = [...withoutRepeats(html).matchAll(/<table[\s\S]*?<\/table>/g)];
    const rules = lines.filter((l) => /^\|(-\|)+$/.test(l));
    expect(rules).toHaveLength(tables.length);
    let quietTables = 0;
    for (const [t] of tables) {
      const rows = [...t.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => textOf(c[1])));
      const [head, ...body] = rows;
      const quiet = body.length >= 10 ? head.flatMap((name, i) => (i > 0 && body.every((r) => r[i] === '0' || r[i] === '—') ? [i] : [])) : [];
      const md = (cells: string[]) => `|${cells.filter((_, i) => !quiet.includes(i)).join('|')}|`;
      for (const r of rows) expect(lines, r.join('|')).toContain(md(r));
      if (!quiet.length) continue;
      quietTables++;
      const at = lines.indexOf(md(body.at(-1)!));
      expect(lines.slice(at + 1, at + 3)).toEqual(['', `Left out, 0 or — on every row: ${quiet.map((i) => head[i]).join(', ')}.`]);
    }
    expect(quietTables).toBeGreaterThanOrEqual(1);
    expect(text).toContain('|Door|Day|Rating|\n|-|-|-|\n|8|8 Dec|Easy 330|');
    expect(text).toContain('|24|24 Dec|Hard 1018|\n\nLeft out, 0 or — on every row: Begun, Completed, Completion, Times sent, Median time, Landings, Shares.');
    // the made-up month has games from the Play app since 2 December (adminSample.ts, PLAY_FROM): its column, among the others
    expect(lines).toContain('|Day|Starts|Completed|Offline|In installed app|In Play app|Shares|Landings|On a home page|New|Returning|');
    expect(lines[lines.indexOf('|Day|Starts|Completed|Offline|In installed app|In Play app|Shares|Landings|On a home page|New|Returning|') + 1]).toBe('|-|-|-|-|-|-|-|-|-|-|-|');
    expect(text).toContain("- Solved in the Play app: 14% (49 of 348, played in sudokUI's app from Google Play; not a count of installs)");
    expect(text).not.toContain('Left out, 0 or — on every row: In Play app.');
    // and on a page from before the Play app's first game the column is 0 on every row: left out, and named once
    const before = textIn(await samplePage(new Date('2026-12-01T10:00:00Z')));
    expect(before).toContain('|Day|Starts|Completed|Offline|In installed app|Shares|Landings|On a home page|New|Returning|\n|-|-|-|-|-|-|-|-|-|-|');
    expect(before).toContain('\n\nLeft out, 0 or — on every row: In Play app.');
    expect(before).toContain("- Solved in the Play app: 0% (0 of ");
    // no cell padded or aligned
    const tableLines = lines.flatMap((l, i) => {
      if (!/^\|(-\|)+$/.test(l)) return [];
      const end = lines.indexOf('', i);
      return lines.slice(i - 1, end < 0 ? undefined : end);
    });
    expect(tableLines.length).toBeGreaterThan(200);
    for (const l of tableLines) expect(l).not.toMatch(/\| | \||:-|-:/);
    // a blank line before each table, so it reads as one
    for (const [i, l] of lines.entries()) if (/^\|(-\|)+$/.test(l)) expect(lines[i - 2]).toBe('');
  });

  it('gives a chart as what it shows, the numbers drawn on it named for what they are, never drawn', async () => {
    const html = await samplePage(new Date('2026-12-07T10:00:00Z'));
    const text = textIn(html);
    // the 30 days' line is every completion, live and kept offline, as its peak says: the Every day table's Completed is the live ones
    const [, peak, day] = text.match(/^Chart: completed games per day, live and kept offline, 30 days, 2026-11-07 to 2026-12-06; peak (\d+) on (2026-1\d-\d\d)$/m)!;
    const [, live, offline] = html.match(new RegExp(`<tr><td>${day}</td><td>[\\d,]+</td><td>([\\d,]+)</td><td>([\\d,]+)</td>`))!;
    expect(Number(live) + Number(offline)).toBe(Number(peak));
    expect(html).toContain(`<text class="label" x="596" y="15" text-anchor="end" fill="#9aa0b3" font-size="15">peak ${peak} on ${day}</text>`);
    // the goal's chart: its days, its last value and the owner's line, not the ticks bare
    expect(text).toContain("Chart: games begun a day, 7-day average, 2026-11-13 to 2026-12-06, the last 76.9; against the owner's line to 100 by 2027-01-31");
    expect(text).not.toMatch(/\(0; 100;/);
    expect(text).not.toMatch(/<svg|polyline|viewBox/);
  });

  it("holds the launch log's reading, the Christmas section, the countries, help, levels, practice and all time", async () => {
    const text = textIn(await samplePage(new Date('2026-12-07T10:00:00Z')));
    for (const part of [
      '### The launch log\'s reading\n2026-12-07, 7-day averages a day: completed ',
      '## Christmas: the advent calendar 2026',
      'Counted from 2026-11-01 (landings) and 2026-11-30 (door games and shares), UTC days, so far.',
      'Doors 8–24, not open yet: their days and ratings',
      '|24|24 Dec|',
      '### Countries, last 30 days',
      '### Help used in solved games\nWhole UTC days before today: the solves that say whether help was used, from the builds of 17 November 2026 on.',
      '### By level, last 30 days\nEvery kind of game together, whole UTC days before today. Solved is every solve; the times are an estimate of their own, below.\n\n|Level|Begun|Solved|Completion|With help|',
      // the solve times, an estimate apart from the solves counted: each median with its count, Extreme's few with the count alone
      '### Solve times by level, last 30 days: an estimate\nAn estimate, not the players’ timed records: the solves with no help of a new game, the daily and the doors, whole UTC days before today. A median from 10 solves; below, the count alone.\n\n|Level|Solves read|Median time|',
      '|Extreme|4|—|',
      '### Practice boards\n',
      'Jumping to the technique turns on Auto candidates and counts as help.',
      '|Help status known|With help|Help share|',
      '|Activity|Recent|Prior|Today|',
      '### Practice by level, last 30 days\nFirst moves, full grids solved and help used by board difficulty.\nWhole UTC days before today. Begun counts first moves. Solved counts whole grids.',
      '### All time',
      '### Every day, last 30 days',
      '### Games begun per day, by kind and language',
      '### Landings per day by word, last 28 days',
      "### Daily times sent\nEach day's daily solves beside the times sent for it, and the share sent, newest first.\n\n|Day (UTC)|",
      '### App versions, last 7 days\nStarts and solves by the build that sent them: how fast an update reaches the devices that play.\n\n|Version|',
      '### When games begin, last 14 days\nGames begun by hour of the day and by weekday, both in UTC: Oslo is one hour ahead in winter and two in summer.\n\n|00|'
    ])
      expect(text, part).toContain(part);
    // all time, right under today's games
    expect(text).toMatch(/### Games\n(- .*\n){4}\n### All time\n- Completed, all time: /);
  });

  it('takes in a section added later with nothing to remember: its tiles, its tables open and closed, its lists and anything else', () => {
    const later = section(
      'later',
      [
        '    <h2>A section of the future</h2>',
        tiles([tile('Puzzles printed', '1,204', 'on paper, 7 days'), tile('Ratio', '—')]),
        block({ title: 'In the open', body: '    <div class="wide"><table><thead><tr><th>A</th><th>B &amp; C</th></tr></thead><tbody><tr><td>x|y</td><td>&rarr; 3</td></tr><tr><td colspan="2">None yet</td></tr></tbody></table></div>', note: 'A short note.', about: 'A long note that stays on the page.' }),
        refBlock({ title: 'Closed until a click', body: '    <div class="wide"><table><thead><tr><th>Day</th><th>n</th></tr></thead><tbody><tr><td>2027-05-01</td><td>9</td></tr></tbody></table></div>' }, 'What is inside.'),
        '    <ul><li>one item</li><li>another</li></ul>',
        '    <svg viewBox="0 0 10 10" role="img"><title>A chart with a title</title><polyline points="0,0 10,10" /><text x="1" y="1">top 9</text></svg>',
        '    <svg viewBox="0 0 10 10" role="img" aria-label="prints a day, 2027-05-01 to 2027-05-07; peak 9 on 2027-05-03"><text x="1" y="1">0</text><text x="1" y="9">9</text></svg>',
        `    <table><thead><tr><th>Day</th><th>Printed</th><th>Lost</th><th>Median</th></tr></thead><tbody>${Array.from({ length: 10 }, (_, i) => `<tr><td>${i + 1} May</td><td>${i}</td><td>0</td><td>—</td></tr>`).join('')}</tbody></table>`,
        '    <p>Said once<span class="no-text">, and again</span>.</p><pre class="no-text">| a repeat |</pre>',
        '    <figure><custom-thing>Read as its text</custom-thing></figure>'
      ].join('\n')
    );
    const text = pageText(`<body>${later}</body>`, { generatedAt: 'g', oslo: 'o', build: 'b' });
    expect(text).toBe(
      [
        'sudokUI /admin, generated g (o), build b',
        '',
        '## A section of the future',
        '- Puzzles printed: 1,204 (on paper, 7 days)',
        '- Ratio: —',
        '',
        '### In the open',
        'A short note.',
        '',
        '|A|B & C|',
        '|-|-|',
        '|x\\|y|→ 3|',
        '|None yet||',
        '',
        '### Closed until a click',
        'What is inside.',
        '',
        '|Day|n|',
        '|-|-|',
        '|2027-05-01|9|',
        '',
        '- one item',
        '- another',
        // a chart with no label of its own: the words drawn on it; with one, the label alone, which names what is drawn
        'Chart: A chart with a title; top 9',
        'Chart: prints a day, 2027-05-01 to 2027-05-07; peak 9 on 2027-05-03',
        '',
        // ten rows or more: a column that is 0 or — on every row is named, not shown
        '|Day|Printed|',
        '|-|-|',
        ...Array.from({ length: 10 }, (_, i) => `|${i + 1} May|${i}|`),
        '',
        'Left out, 0 or — on every row: Lost, Median.',
        'Said once.',
        'Read as its text',
        '',
        LEFT_OUT
      ].join('\n')
    );
  });

  it('escapes a backslash in a table cell as it does a pipe, so each cell reads as written and stays in its column', () => {
    const cells = ['a|b', 'a\\|b', 'ends\\'];
    const body = cells.map((c) => `<tr><td>${c}</td><td>x</td></tr>`).join('');
    const text = pageText(`<body>${section('t', `    <table><thead><tr><th>Head</th><th>Next</th></tr></thead><tbody>${body}</tbody></table>`)}</body>`, { generatedAt: 'g', oslo: 'o', build: 'b' });
    expect(text).toContain(['|Head|Next|', '|-|-|', '|a\\|b|x|', '|a\\\\\\|b|x|', '|ends\\\\|x|'].join('\n'));
  });

  it("holds the rating checks, in Import and on the rating page, today so far and the last 7 days by the level shown, and the rating gauge's pictures among what was shared", async () => {
    // the made-up month has them from 3 December, the rating page's from 9 December (adminSample.ts, RATED_FROM, PAGE_RATED_FROM): fixed numbers a day, today's scaled by the hours gone
    const text = textIn(await samplePage(new Date('2026-12-07T10:00:00Z')));
    expect(text).toContain(
      [
        '### Rating checks',
        "A pasted puzzle's rating shown, once per puzzle while the page is open: in Import after Reveal rating, on the rating page after Rate this puzzle. No game, in none of the games' numbers.",
        '',
        '|Level shown|Import, today so far|Import, last 7 days|Rating page, today so far|Rating page, last 7 days|',
        '|-|-|-|-|-|',
        '|Easy|1|10|0|0|',
        '|Medium|1|14|0|0|',
        '|Hard|3|25|0|0|',
        '|Unfair|1|10|0|0|',
        '|Extreme|2|18|0|0|',
        '|All|8|77|0|0|'
      ].join('\n')
    );
    expect(text).toContain('|Picture of the rating gauge (Import)|0|0|6|6|');
    // the rating page's, from the day it began rating
    const later = textIn(await samplePage(new Date('2026-12-10T10:00:00Z')));
    expect(later).toMatch(/\|Hard\|\d+\|\d+\|1\|3\|/);
    expect(later).toMatch(/\|All\|\d+\|\d+\|2\|8\|/);
    // how it is counted is on the page, folded, and left out of the text as every such note is
    expect(text).not.toContain('A rating check is no start and no game');
    // it counts each puzzle once: an edit that leaves the same puzzle counts nothing more, one that makes another counts that one
    const html = await samplePage(new Date('2026-12-07T10:00:00Z'));
    expect(html).toContain('How rating checks are counted');
    expect(html).toContain('an edit of the box that leaves the same puzzle, the same puzzle pasted again or the dialog opened again counts nothing more (an edit that makes another puzzle counts that one)');
    // before them, the block is there with its zeros
    expect(textIn(await samplePage(new Date('2026-12-01T10:00:00Z')))).toContain('|All|0|0|0|0|');
  });

  it('is escaped in the field, so nothing in it is read as markup, and the page keeps its other script', async () => {
    const text = 'a <b>bold</b> & "quoted" </textarea> $& $1';
    const block = pageTextBlock(text);
    expect(block).toContain('a &lt;b&gt;bold&lt;/b&gt; &amp; &quot;quoted&quot; &lt;/textarea&gt; $&amp; $1</textarea>');
    expect(decode(block.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)![1])).toBe(text);
    const html = await samplePage(new Date('2026-12-07T10:00:00Z'));
    expect(html.match(/<textarea/g)).toHaveLength(1);
    expect(html).toContain("document.getElementById('copy-reading')");
  });
});
