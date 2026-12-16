// French interface strings, keyed by their English text (src/content/i18n.ts).
// The terminology follows docs/translations.md (German and French) and
// docs/glossary_de_fr.md; tests/i18n.test.ts holds this file to the source.
import type { Dictionary } from '../i18n';
import p1 from './ui.fr.p1';
import p2 from './ui.fr.p2';

const ui: Dictionary = { ...p1, ...p2 };

export default ui;
