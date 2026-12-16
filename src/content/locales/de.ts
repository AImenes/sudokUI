// German text of the Learn section (assembled from three parts while it
// is being translated). Keyed exactly like EN in ../learnLocale.ts.
import type { LearnLocale } from '../learnLocale';
import p1 from './de.p1';
import p2 from './de.p2';
import p3 from './de.p3';

const de: LearnLocale = { ...p1, ...p2, ...p3 };

export default de;
