/**
 * A text as a regular expression that matches it and nothing else: every
 * character a pattern reads specially, the backslash too, escaped. For a
 * pattern built around words or keys (glossaryLinks.ts, a glossary term's
 * label; scripts/liveCheck.ts, a <meta>'s name).
 */
export const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
