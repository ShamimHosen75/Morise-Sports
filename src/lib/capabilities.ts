/** Feature checks that decide whether 3D runs or the 2D fallback is shown. */
let webgl: boolean | null = null;

export const hasWebGL = (): boolean => {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement('canvas');
    webgl = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    webgl = false;
  }
  return webgl;
};

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Users can force the lightweight 2D mode from the footer ("Simpler view"). */
export const simpleViewForced = (): boolean => {
  try { return localStorage.getItem('morise-simple') === '1'; } catch { return false; }
};

/** Skip the auto-loaded hero scene on data-saver or low-memory phones (brief SB-01). */
export const canAutoload3D = (): boolean => {
  if (!hasWebGL() || simpleViewForced()) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return false;
  return true;
};
