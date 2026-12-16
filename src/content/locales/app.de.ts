// Everything the app says in German outside the Learn section, fetched
// the first time the language is chosen (src/content/i18n.ts).
import type { AppLocale } from '../i18n';
import ui from './ui.de';
import engine from './engine.de';
import { techNames, levels, categoryLabels } from './names.de';

const locale: AppLocale = { ui, engine, techNames, levels, categoryLabels };

export default locale;
