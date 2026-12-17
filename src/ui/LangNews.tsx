/**
 * The one-time note that sudokUI now speaks German and French
 * (src/content/langNews.ts says who sees it and why). It waits until
 * nothing else is on the screen (`blocked`: a dialog, the win screen, a
 * puzzle being generated, a question the app is asking), so it never comes
 * over a game's end or a choice the player is making, and it is shown at
 * most once: either button, the close button, Escape or a tap outside it
 * answers it for good. Its words are in the language it offers (lang on
 * its text, for a screen reader), whatever language the app is in.
 */
import { useState } from 'react';
import { useSettings } from '../state/settings';
import { LANG_NEWS, newsLang, deviceTags, NewsLang } from '../content/langNews';
import { Modal } from './Dialogs';

export function LangNews({ blocked }: { blocked: boolean }) {
  const lang = useSettings((s) => s.lang);
  const seen = useSettings((s) => s.langNewsSeen);
  // read once, as the app starts: a language chosen later in Settings is an answer too (below)
  const [offer] = useState<NewsLang | null>(() => newsLang(deviceTags(), useSettings.getState().lang, useSettings.getState().langNewsSeen));
  if (!offer || seen || lang === offer || blocked) return null;
  const c = LANG_NEWS[offer];
  const answer = (switchTo: boolean) => useSettings.getState().set(switchTo ? { lang: offer, langNewsSeen: true } : { langNewsSeen: true });
  return (
    <Modal title={c.title} onClose={() => answer(false)} className="lang-news">
      <div lang={offer}>
        <p className="dialog-note">{c.text}</p>
        <p className="dialog-note">{c.later}</p>
        <div className="hint-actions">
          <button onClick={() => answer(true)}>{c.switchTo}</button>
          <button className="ghost" onClick={() => answer(false)}>
            {c.keep}
          </button>
        </div>
      </div>
    </Modal>
  );
}
