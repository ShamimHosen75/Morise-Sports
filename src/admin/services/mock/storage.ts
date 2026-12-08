/** localStorage wrapper for the mock admin data. Everything sits under one prefix so "Reset sample data" can clear it. */
export const PREFIX = 'morise-admin-v1:';

const memory = new Map<string, string>();

const store = (): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> => {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch { /* blocked storage: fall back to memory */ }
  return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v), removeItem: (k) => void memory.delete(k) };
};

export const load = <T,>(key: string, init: () => T): T => {
  const s = store();
  const raw = s.getItem(PREFIX + key);
  if (raw) {
    try { return JSON.parse(raw) as T; } catch { /* corrupt: re-seed */ }
  }
  const value = init();
  save(key, value);
  return value;
};

export const save = <T,>(key: string, value: T) => {
  try { store().setItem(PREFIX + key, JSON.stringify(value)); } catch { /* quota: keep going in memory */ }
};

export const clearAll = () => {
  const s = store();
  try {
    if (typeof localStorage !== 'undefined' && s === localStorage) {
      Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
      return;
    }
  } catch { /* ignore */ }
  memory.clear();
};
