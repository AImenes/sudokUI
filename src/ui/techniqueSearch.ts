// Practice and Theory accept the same spelling variants ("X-Wing", "xwing",
// "x wing") and names typed without accents.
export const searchKey = (text: string) =>
  text.normalize('NFD').toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu, '');
