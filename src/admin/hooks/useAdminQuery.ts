import { useCallback, useEffect, useState } from 'react';
import { create } from 'zustand';

/** Bumped after every change so open pages read fresh data. */
export const useRevision = create<{ rev: number; bump: () => void }>()((set) => ({ rev: 0, bump: () => set((s) => ({ rev: s.rev + 1 })) }));

/** Load data from adminApi and reload whenever anything changes. */
export const useAdminQuery = <T,>(load: () => Promise<T>, deps: unknown[] = []) => {
  const rev = useRevision((s) => s.rev);
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    load().then((d) => { if (live) { setData(d); setError(null); } }).catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : 'Could not load.'); });
    return () => { live = false; };
  }, [rev, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, error, loading: data === undefined && !error };
};

/** Run a change, then refresh every query on screen. */
export const useMutate = () => {
  const bump = useRevision((s) => s.bump);
  const [busy, setBusy] = useState(false);
  const run = useCallback(async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true);
    try { const r = await fn(); bump(); return r; } finally { setBusy(false); }
  }, [bump]);
  return { run, busy };
};
