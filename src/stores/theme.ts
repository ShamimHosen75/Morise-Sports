import { create } from 'zustand';

export type Theme = 'light' | 'dark';

const read = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

interface ThemeState {
  theme: Theme;
  toggle: () => void;
  set: (t: Theme) => void;
}

const apply = (t: Theme) => {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('morise-theme', t); } catch { /* storage blocked: theme still applies for this visit */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#071526' : '#FFFFFF');
};

export const useTheme = create<ThemeState>()((set, get) => ({
  theme: typeof document !== 'undefined' ? read() : 'light',
  toggle: () => {
    const t: Theme = get().theme === 'dark' ? 'light' : 'dark';
    apply(t);
    set({ theme: t });
  },
  set: (t) => { apply(t); set({ theme: t }); },
}));
