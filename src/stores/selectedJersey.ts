import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '../types';
import { PRODUCTS, productBySlug } from '../data/catalog';
import { hasBackPhoto } from '../components/art/JerseyTurn';

/** A jersey can be shown in the customizer when it takes name & number printing and has a real back photo. */
export const canCustomize = (p: Product | undefined): p is Product => Boolean(p?.customizable && hasBackPhoto(p));

/** Jerseys the customizer can show, in catalogue order. */
export const CUSTOMIZABLE = PRODUCTS.filter(canCustomize);
const DEFAULT_SLUG = 'arsenal-home-player-version-26-27';
export const defaultCustomizable = () => CUSTOMIZABLE.find((p) => p.slug === DEFAULT_SLUG) ?? CUSTOMIZABLE[0];

interface SelectedJerseyState {
  /** Slug of the jersey the shopper last picked (product card, product page, lookbook or customizer). */
  slug: string | null;
  select: (p: Product | undefined) => void;
}

/** Remembers the last jersey the shopper picked so the customizer preview can show it. Saved across visits. */
export const useSelectedJersey = create<SelectedJerseyState>()(
  persist(
    (set) => ({
      slug: null,
      select: (p) => { if (canCustomize(p)) set({ slug: p.slug }); },
    }),
    { name: 'morise-selected-jersey' },
  ),
);

/** The jersey the customizer should show: the shopper's last pick, or the default one. */
export const useCustomizerJersey = (): Product => {
  const slug = useSelectedJersey((s) => s.slug);
  const picked = slug ? productBySlug(slug) : undefined;
  return canCustomize(picked) ? picked : defaultCustomizable();
};
