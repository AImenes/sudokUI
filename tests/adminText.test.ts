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
import { version } from '../package.json';

/** the text the page holds, as the owner copies it: the read-only field's, its characters read */
const textIn = (html: string) => decode(html.match(/<textarea id="page-text"[^>]*>([\s\S]*?)<\/textarea>/)![1]);

/** the page without the text field: the page the text is made from */
const withoutText = (html: string) => html.replace(/<p><button type="button" id="copy-page">[\s\S]*?<\/script>\n/, '');

/**
 * Every piece of text the page shows, closed boxes included, as textContent
 * reads it, but for what the text leaves out: the title (its first line says
 * it), the contents line, buttons, the "more columns" cues, the long notes
 * and the scripts. Each is a run of text between two tags.
 */
function shown(html: string): string[] {
  const body = withoutText(html)
    .slice(html.indexOf('<body>'))
    .replace(/<script[\s\S]*?<\/script>/g, '')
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
  it('sits at the top: a button that copies it, and a closed box with the text in a read-only field to select by hand', async () => {
    const html = await samplePage(new Date('2026-12-07T10:00:00Z'));
    const top = html.indexOf('<p><button type="button" id="copy-page">Copy the whole page as text</button>');
    expect(top).toBeGreaterThan(html.indexOf('<h1>'));
    expect(top).toBeLessThan(html.indexOf('<nav class="toc"'));
    expect(html).toContain('<details id="page-text-box" class="text"><summary>The whole page as text: Markdown, ');
    expect(html).not.toMatch(/<details id="page-text-box"[^>]* open/);
    expect(html).toMatch(/<textarea id="page-text" readonly [^>]*>sudokUI \/admin, generated /);
    // the script copies the field's own text: the clipboard, else the browser's copy command, else the box opened and the text selected
    const script = html.slice(html.indexOf("document.getElementById('copy-page')"), html.indexOf('</script>', html.indexOf("document.getElementById('copy-page')")));
    for (const step of ['navigator.clipboard.writeText(text)', "document.execCommand('copy')", "document.getElementById('page-text-box').open = true", 'area.select()']) expect(script).toContain(step);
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
    expect(lines.find((l) => l.startsWith('- Completed, all time: '))).toMatch(/^- Completed, all time: [\d,]+ \(since 2026-10-14; Analytics Engine holds nothing earlier; sent live, practice apart; today's 22 so far included\)$/);
    const tilesOnPage = [...html.matchAll(/<dt>/g)].length;
    // ("Begun by 10:00 UTC" has a colon of its own)
    expect(lines.filter((l) => /^- .+?: /.test(l))).toHaveLength(tilesOnPage);
    expect(lines).toContain('- Begun by 10:00 UTC: 16 (yesterday 14; practice included; 24% of a day\'s games are begun by then, the most at 18:00–19:00)');
    // every table: its header row, the rule, a row per row, unpadded, nothing aligned
    const tables = [...html.matchAll(/<table[\s\S]*?<\/table>/g)];
    const rules = lines.filter((l) => /^\|(-\|)+$/.test(l));
    expect(rules).toHaveLength(tables.length);
    const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => `|${[...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => textOf(c[1])).join('|')}|`);
    for (const r of rows) expect(lines).toContain(r);
    expect(lines).toContain('|Day|Starts|Completed|Offline|In installed app|Shares|Landings|On a home page|New|Returning|');
    expect(lines[lines.indexOf('|Day|Starts|Completed|Offline|In installed app|Shares|Landings|On a home page|New|Returning|') + 1]).toBe('|-|-|-|-|-|-|-|-|-|-|');
    // no cell padded or aligned (the launch log's row, a line of its own as the page shows it, is not a table)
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

  it('gives a chart as what it shows and the labels on it, never drawn', async () => {
    const text = textIn(await samplePage(new Date('2026-12-07T10:00:00Z')));
    expect(text).toMatch(/^Chart: completed games per day, 30 days \(peak \d+ on 2026-1\d-\d\d\)$/m);
    expect(text).toContain("Chart: games begun a day, 7-day average, against the owner's line to 100 by 2027-01-31 (0; 100; 76.9; 2026-11-13; 2027-01-31)");
    expect(text).not.toMatch(/<svg|polyline|viewBox/);
  });

  it("holds the launch log's reading, the Christmas section, the countries, help, levels, practice and all time", async () => {
    const text = textIn(await samplePage(new Date('2026-12-07T10:00:00Z')));
    for (const part of [
      '### The launch log\'s reading',
      '2026-12-07, 7-day averages a day: completed ',
      '| 2026-12-07 | | ',
      '## Christmas: the advent calendar 2026',
      'Doors 8–24, not open yet: their days and ratings',
      '|24|24 Dec|',
      '### Countries, last 30 days',
      '### Help used in solved games',
      '### By level, last 30 days',
      '### Practice by level, last 30 days',
      '### All time',
      '### Every day, last 30 days',
      '### Games begun per day, by kind and language',
      '### Landings per day by word, last 28 days',
      '### Daily times sent',
      '### App versions, last 7 days',
      '### When games begin, last 14 days'
    ])
      expect(text, part).toContain(part);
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
        'Chart: (A chart with a title; top 9)',
        'Read as its text',
        '',
        LEFT_OUT
      ].join('\n')
    );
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
