// French text of the Learn section (assembled from three parts while it
// is being translated). Keyed exactly like EN in ../learnLocale.ts.
import type { LearnLocale } from '../learnLocale';
import p1 from './fr.p1';
import p2 from './fr.p2';
import p3 from './fr.p3';

const fr: LearnLocale = { ...p1, ...p2, ...p3 };

export default fr;
