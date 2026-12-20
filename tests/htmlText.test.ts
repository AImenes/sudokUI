/**
 * The tests' reader of the site's own HTML and SVG (tests/htmlText.ts):
 * tags and elements found by a walk along the string, a tag read as the
 * tests' patterns read it before, a script's end tag as a browser finds it.
 */
import { describe, it, expect } from 'vitest';
import { decodeReactText, elementsOf, named, scriptsOf, tagsOf, withoutElements, withoutScripts, withoutTags } from './htmlText';

describe('reading the site’s HTML in the tests', () => {
  it('reads React text exactly once, preserving literal entities and tag-shaped text', () => {
    const html = '<b>&lt;span&gt; &amp; &quot;&#x27;</b> &amp;quot; &amp;#x27; &amp;lt; &amp;amp;';
    expect(decodeReactText(withoutTags(html))).toBe('<span> & "\' &quot; &#x27; &lt; &amp;');
  });

  it('takes each tag out, a "<" to the next ">", and leaves the text between as it is', () => {
    expect(withoutTags('<p>a <em>b</em> &lt; c</p>')).toBe('a b &lt; c');
    expect(withoutTags('<p>a</p><p>b</p>', ' ')).toBe(' a  b ');
    expect(withoutTags('<text x="1">4<tspan dy="2">7</tspan></text>')).toBe('47');
    expect(tagsOf('<a href="/x">x</a><br>')).toEqual(['<a href="/x">', '</a>', '<br>']);
    // "<>" and a "<" with no ">" after it are no tags
    expect(withoutTags('a <> b < c')).toBe('a <> b < c');
  });

  it('reads a tag as the patterns before it did, not as a browser: a "<" or a ">" counts in the text, a quoted value or a comment', () => {
    // none of these is on the site's pages; a browser would read <a title="x>y"> whole, "a < b" as text, a comment as a comment and a value as a value
    expect(tagsOf('<a title="x>y">t</a>')).toEqual(['<a title="x>', '</a>']);
    expect(withoutTags('a < b <i>c</i>')).toBe('a c');
    expect(tagsOf('<!-- <b> -->')).toEqual(['<!-- <b>']);
    expect(scriptsOf('<!-- <script>x</script> -->').map((s) => s.whole)).toEqual(['<script>x</script>']);
    expect(scriptsOf('<p title="<script>x</script>">').map((s) => s.whole)).toEqual(['<script>x</script>']);
    expect(scriptsOf('<script x="</script>">y</script>').map((s) => [s.start, s.body])).toEqual([['<script x="</script>', '">y']]);
  });

  it('finds a script whatever the case of its name, and its end tag with space before its ">"', () => {
    const html = '<p>a</p><script>x < y</script><SCRIPT type="module">z</SCRIPT ><p>b</p>';
    expect(scriptsOf(html).map((s) => [s.start, s.body, s.whole])).toEqual([
      ['<script>', 'x < y', '<script>x < y</script>'],
      ['<SCRIPT type="module">', 'z', '<SCRIPT type="module">z</SCRIPT >']
    ]);
    expect(withoutScripts(html)).toBe('<p>a</p><p>b</p>');
    expect(withoutScripts(html, ' ')).toBe('<p>a</p>  <p>b</p>');
  });

  it('reads a script to its first end tag, what it holds unread, and leaves a start tag with no end tag as it is', () => {
    expect(withoutScripts('a<script>"<p>" + "<script>"</script>b')).toBe('ab');
    expect(withoutScripts('a<script>never closed')).toBe('a<script>never closed');
    // a name that only begins with "script" is another element's
    expect(scriptsOf('<scripts>x</scripts><script-x>y</script-x>')).toEqual([]);
  });

  it('picks elements by name or by their start tag', () => {
    const html = '<p>Said once<span class="no-text">, and again</span>.</p><pre class="x no-text">| a repeat |</pre><pre>kept</pre>';
    const noText = (_: string, start: string) => /\bclass="[^"]*\bno-text\b[^"]*"/.test(start);
    expect(withoutElements(html, noText)).toBe('<p>Said once.</p><pre>kept</pre>');
    expect(elementsOf(html, named('pre')).map((e) => [e.name, e.body])).toEqual([
      ['pre', '| a repeat |'],
      ['pre', 'kept']
    ]);
    expect(withoutElements('<style>p{}</style><p>a</p><script>b</script>', named('script', 'style'), ' ')).toBe(' <p>a</p> ');
  });
});
