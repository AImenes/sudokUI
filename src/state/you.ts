// You (src/ui/You.tsx, docs/you.md): which of its pages it was opened at, or
// null while it is closed. It opens over whatever was open, from several
// places: Settings, the top bar, the win screen, the practice list, Theory.
import { create } from 'zustand';

export type YouPage = 'home' | 'ratings' | 'rating' | 'five' | 'records' | 'daily' | 's' | 'finds' | 'copy' | 'found' | 'options';

export const useYou = create<{ at: YouPage | null }>(() => ({ at: null }));
export const openYou = (at: YouPage = 'home'): void => useYou.setState({ at });
export const closeYou = (): void => useYou.setState({ at: null });
