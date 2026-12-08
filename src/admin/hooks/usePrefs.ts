import { create } from 'zustand';
import { adminApi } from '../services';
import type { AdminPrefs } from '../services/types';

/** Dashboard look for this browser only (sidebar width, text size). */
export const usePrefs = create<{ prefs: AdminPrefs; setPrefs: (p: AdminPrefs) => void }>()((set) => ({
  prefs: adminApi.prefs.get(),
  setPrefs: (p) => { adminApi.prefs.save(p); set({ prefs: p }); },
}));
