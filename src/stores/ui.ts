import { create } from 'zustand';

export interface Toast {
  id: number;
  text: string;
  tone?: 'default' | 'error';
  action?: { label: string; to: string };
}

interface UiState {
  cartOpen: boolean;
  menuOpen: boolean;
  searchOpen: boolean;
  toasts: Toast[];
  bagPulse: number;
  setCartOpen: (v: boolean) => void;
  setMenuOpen: (v: boolean) => void;
  setSearchOpen: (v: boolean) => void;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismiss: (id: number) => void;
  pulseBag: () => void;
}

let nextId = 1;

export const useUi = create<UiState>()((set) => ({
  cartOpen: false,
  menuOpen: false,
  searchOpen: false,
  toasts: [],
  bagPulse: 0,
  setCartOpen: (cartOpen) => set({ cartOpen }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  toast: (t) => {
    const id = nextId++;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 4000);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
  pulseBag: () => set((s) => ({ bagPulse: s.bagPulse + 1 })),
}));
