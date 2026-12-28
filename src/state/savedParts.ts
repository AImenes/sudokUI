// The parts of a save, read one by one (stats.ts, dailyStats.ts,
// history.ts): what is not as it should be is left out and the rest read, so
// one damaged part never takes down the page that draws it.

export const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export const isText = (value: unknown): value is string => typeof value === 'string';
export const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** what of a list is as it should be; `otherwise` where it is no list */
export const list = <T,>(value: unknown, is: (one: unknown) => boolean, otherwise: T[] = []): T[] => (Array.isArray(value) ? value.filter(is) : otherwise);

/** what of a record is as it should be; `otherwise` where it is no record */
export const record = <T,>(value: unknown, is: (one: unknown, key: string) => boolean, otherwise: Partial<Record<string, T>> = {}): Record<string, T> =>
  (isObject(value) ? Object.fromEntries(Object.entries(value).filter(([key, one]) => is(one, key))) : otherwise) as Record<string, T>;
