/** Motion preferences: the system setting, or "Less motion" chosen in the site footer. */

/** Users can switch the animations off from the footer ("Less motion"). */
export const simpleViewForced = (): boolean => {
  try { return localStorage.getItem('morise-simple') === '1'; } catch { return false; }
};

export const prefersReducedMotion = (): boolean =>
  (typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)) || simpleViewForced();
