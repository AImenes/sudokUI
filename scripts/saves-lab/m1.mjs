// M1: a daily that came solved with a copy never sends a time from this device.
import { TODAY, numberOf } from './grids.mjs';

const no = numberOf(TODAY);
const DAILY = `/daily/${TODAY}`;

/** another device solves today's daily and saves a copy */
const dailyCopy = (t) =>
  t.once('daily copy', async () => {
    const donor = t.profile('donor');
    await donor.open('new', DAILY);
    await donor.play();
    const copy = await donor.exported();
    await donor.close();
    if (!copy.daily.includes(TODAY)) throw new Error('LAB: the copy to bring in has no daily');
    return copy;
  });

/** a fresh device with automatic sending on opens the same daily, and brings the copy in before a move */
async function stopped(t) {
  const copy = await dailyCopy(t);
  const p = t.profile('stopped', { auto: true });
  await p.open('new', DAILY);
  const { claimsIn, said } = await p.bringIn(copy);
  if (!claimsIn) throw new Error(`LAB: the copy did not come in: ${said}`);
  return p;
}

/** every chance a waiting time has to go: the page opens, reloads, comes back online, and opens twice more. How many requests each brought */
async function everyChance(t, p, answer) {
  const seen = {};
  const count = async (chance, act) => {
    const before = p.sentBy('new').length;
    await act();
    await p.page.waitForTimeout(600);
    seen[chance] = p.sentBy('new').length - before;
  };
  await count('opened', () => p.open('new', '/', { answer }));
  await t.shot(p, 'back-on-new');
  await count('reloaded', () => p.reload());
  await count('offline and online', async () => {
    await p.setOffline(true);
    await p.setOffline(false);
  });
  await count('opened again', () => p.open('new', '/', { answer }));
  await count('opened at the daily', () => p.open('new', DAILY, { answer }));
  return Object.entries(seen).filter(([, n]) => n).map(([chance, n]) => `${n} ${chance}`).join(', ');
}

async function judgeStopped(t, p) {
  const waits = (await p.save('daily')).pending?.[no];
  if (p.which === 'old') t.note(`the old build ${waits ? `left a time of ${waits.seconds} s waiting` : 'left nothing waiting'}`);
  const when = await everyChance(t, p, 'busy');
  const sent = p.sentBy('new').length;
  t.want(sent === 0, `the new build made ${sent} requests to send the daily (${when})`);
  const left = (await p.save('daily')).pending?.[no];
  t.want(!left, 'the time still waits in the daily save');
  t.note(`${sent} requests from the new build, ${p.sentBy('old').length} from the old`);
}

export default {
  'stopped-offline': {
    wanted: 'no request from the new build after a solve offline on the old one; nothing waits',
    async run(t) {
      const p = await stopped(t);
      await p.open('old', '/', { offline: true });
      await p.play();
      await judgeStopped(t, p);
    }
  },
  'stopped-busy': {
    wanted: 'no request from the new build after the server was busy for the old one; nothing waits',
    async run(t) {
      const p = await stopped(t);
      await p.open('old', '/', { answer: 'busy' });
      await p.play();
      await judgeStopped(t, p);
    }
  },
  'stopped-stay': {
    wanted: 'no request when the new build is never left (control)',
    async run(t) {
      const p = await stopped(t);
      await p.play();
      await judgeStopped(t, p);
    }
  },
  'honest-queue': {
    wanted: 'a time that waited before the copy came in goes exactly once (control)',
    async run(t) {
      const copy = await dailyCopy(t);
      const p = t.profile('honest', { auto: true });
      await p.open('new', DAILY, { offline: true });
      await p.play();
      await p.bringIn(copy);
      t.want((await p.save('daily')).pending?.[no], 'the time no longer waits once the copy is in');
      const when = await everyChance(t, p, 'success');
      const sent = p.sent.length;
      t.want(sent === 1, `${sent} requests instead of 1 (${when || 'none'})`);
      const { pending, submitted } = await p.save('daily');
      t.want(!pending?.[no] && submitted?.[no] !== undefined, 'the daily save does not say that the time went in');
      t.note(`${sent} request (${when})`);
    }
  }
};
