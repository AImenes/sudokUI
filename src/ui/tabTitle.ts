// The browser tab's title, which two parts of the app name: the board, with
// its puzzle's rating (App.tsx), and Learn, with the technique being read
// (Learn.tsx). The technique's name stands until Learn lets it go, also when
// the board's own name changes meanwhile: a rating worked out in the
// background may arrive while a technique is open.
let board: string | null = null;
let topic: string | null = null;

/** what the tab says of the board */
export function nameTab(title: string): void {
  board = title;
  if (topic === null) document.title = title;
}

/** what the tab says while something is read over the board; call the answer once it is closed */
export function nameTopic(title: string): () => void {
  const before = document.title;
  topic = title;
  document.title = title;
  return () => {
    if (topic !== title) return;
    topic = null;
    // (a tab somebody else has named since keeps that name)
    if (document.title === title) document.title = board ?? before;
  };
}
