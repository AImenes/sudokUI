// Everything the app says in French outside the Learn section, fetched
// the first time the language is chosen (src/content/i18n.ts).
import type { AppLocale } from '../i18n';
import ui from './ui.fr';
import engine from './engine.fr';
import { techNames, levels, categoryLabels } from './names.fr';

const locale: AppLocale = { ui, engine, techNames, levels, categoryLabels };

export default locale;
