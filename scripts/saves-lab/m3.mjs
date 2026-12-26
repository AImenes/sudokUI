// M3: a browser that keeps nothing for the site is never told that a copy is in.
import { FIVE, easy, solve } from './grids.mjs';
import { inShort } from './copies.mjs';

/** what You says on the way of a copy in an ordinary browser: anything else it says is about this one */
const ordinary = (t) =>
  t.once('ordinary words', async () => {
    const p = t.profile('ordinary', { untouched: true });
    await p.open('new', `/#p=${easy(0)}`);
    const page = await p.lines();
    await p.copyPage();
    page.push(...(await p.sentences()));
    const { sentences } = await p.choose(FIVE);
    const told = await p.press();
    await p.close();
    return new Set([...page, ...sentences, ...told.sentences]);
  });
/** it says that things are not kept here */
const saysNotKept = (s) => /\b(no|not|nothing|never|cannot|can.t|won.t|doesn.t|isn.t|gone|lost|block(s|ed)?)\b/i.test(s) && /\b(keep|keeps|kept|save|saves|saved|stor(e|es|ed|age)|remembers?|site data|closes?)\b/i.test(s) && !/no room/i.test(s);

/** the copy is brought in as far as the page lets it. What it said, and whether it claimed anything */
async function bringFive(t, p) {
  const known = await ordinary(t);
  const page = await p.lines();
  await p.copyPage();
  page.push(...(await p.sentences()));
  const { sentences, asked } = await p.choose(FIVE);
  const told = asked ? await p.press() : { said: '', claimsIn: false, sentences: [] };
  const news = [...new Set([...page, ...sentences, ...told.sentences])].filter((s) => !known.has(s) && !/^[+\d.,]*$/.test(s));
  t.want(!told.claimsIn, `the page says "${told.said}"`);
  return { news, told, asked };
}

export default {
  blocked: {
    wanted: 'site data blocked: no claim that the copy is in, a word that nothing is kept here, and the board still plays',
    async run(t) {
      const p = t.profile('blocked', { blocked: true });
      const [first, short] = [easy(0), easy(1)];
      await p.open('new', `/#p=${first}`);
      const access = await p.page.evaluate(() => {
        try {
          return `${localStorage.length} keys`;
        } catch (e) {
          return e.name;
        }
      });
      if (access !== 'SecurityError') throw new Error(`LAB: the storage is not blocked: ${access}`);
      const { news } = await bringFive(t, p);
      await t.shot(p, 'pressed', p.you);
      const word = news.find(saysNotKept);
      t.want(word, `no word that this browser keeps nothing for the site${news.length ? ` (new words: ${news.join(' | ').slice(0, 300)})` : ''}`);
      const home = await p.home();
      t.want(!/Solved/.test(home), `You shows the solves as if they were there: ${home.slice(0, 80)}`);
      await p.dismiss();
      // the board, in memory
      const digits = () => p.page.locator('svg.board').evaluate((svg) => svg.textContent.replace(/\D/g, '').length);
      const before = await digits();
      await p.play({ puzzle: first, solution: solve(first), cells: 1 });
      t.want((await digits()) > before, 'a digit cannot be entered');
      await p.go(`/#p=${short}`);
      await p.play({ puzzle: short, solution: solve(short) }).catch(() => t.want(false, 'a short puzzle cannot be solved'));
      await p.reload();
      const later = await p.home();
      t.note(`it says: ${word ? `"${word}"` : 'nothing of it'}; You after a reload: ${later.slice(0, 60)}`);
    }
  },
  'quiet-storage': {
    wanted: 'a storage that drops every write without an error: no claim that the copy is in',
    async run(t) {
      const quiet = () => {
        Storage.prototype.setItem = () => {};
        Storage.prototype.removeItem = () => {};
      };
      // from the start, and from the moment before the copy
      for (const [when, script] of [['from the start', quiet], ['from the copy on', undefined]]) {
        const p = t.profile('quiet');
        await p.open('new', '/', { script });
        if (await p.cover.isVisible()) {
          await p.cover.click();
          await p.page.waitForTimeout(1500);
        }
        if (await p.cover.isVisible()) {
          await t.shot(p, 'covered');
          t.note(`${when}: the page stays behind the cover "open in another tab", also after Play here, so nothing can be brought in (nor played)`);
          await p.close();
          continue;
        }
        if (!script) await p.page.evaluate(quiet);
        const { told, asked } = await bringFive(t, p);
        await t.shot(p, when.replaceAll(' ', '-'), p.you);
        await p.open('new');
        const copy = await p.exported();
        t.want(!told.claimsIn, `${when}: and after reopening there are ${inShort(copy)}`);
        t.note(`${when}: "${told.said || (asked ? 'nothing said' : 'not asked')}"`);
        await p.close();
      }
    }
  }
};
