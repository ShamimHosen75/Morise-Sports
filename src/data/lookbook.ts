/**
 * The "Matchday Club" lookbook: 11 jerseys shown one at a time on a turntable (front and back photos),
 * with a collection view of all of them. Only products with a real front AND back photo can be a look.
 */
import { EDITION_LABEL, PRODUCTS, kitLabel, teamBySlug } from './catalog';
import type { Product } from '../types';

export interface Look {
  product: Product;
  /** Big display name, e.g. "Real Madrid". */
  name: string;
  front: string;
  back: string;
  edition: string;
  kit: string;
  /** Team colour used for the little swatch next to the product name. */
  swatch: string;
}

/** Preferred looks, by front photo, in display order. Missing ones are skipped and the list is topped up. */
const PREFERRED = [
  '/products/kits/rm-home-1.webp',
  '/products/kits/fcb-home-1.webp',
  '/products/jn/liverpool-home-player-1.webp',
  '/products/jn/arsenal-home-player-1.webp',
  '/products/jn/ac-milan-home-player-1.webp',
  '/products/jn/manchester-city-home-player-1.webp',
  '/products/jn/juventus-home-player-1.webp',
  '/products/jn/chelsea-home-player-1.webp',
  '/products/jn/bayern-munich-home-player-1.webp',
  '/products/jn/inter-milan-home-player-1.webp',
  '/products/jn/manchester-united-home-player-1.webp',
];

export const LOOK_COUNT = 11;

const hasTurn = (p: Product) => (p.gallery?.length ?? 0) >= 2 && p.type === 'jersey';

const toLook = (p: Product): Look => {
  const team = teamBySlug(p.team);
  return {
    product: p,
    name: team?.name ?? p.name,
    front: p.gallery![0],
    back: p.gallery![1],
    edition: (p.edition && EDITION_LABEL[p.edition]) || 'Jersey',
    kit: [kitLabel(p.kit), p.season].filter(Boolean).join(' '),
    swatch: team?.colors[0] === '#FFFFFF' ? team.colors[1] : team?.colors[0] ?? '#071526',
  };
};

const pick = (): Look[] => {
  const turnable = PRODUCTS.filter(hasTurn);
  const chosen: Product[] = [];
  for (const src of PREFERRED) {
    const p = turnable.find((x) => x.gallery![0] === src);
    if (p) chosen.push(p);
  }
  // Top up with other teams (one look per team) if any preferred photo is gone.
  for (const p of turnable) {
    if (chosen.length >= LOOK_COUNT) break;
    if (!chosen.some((c) => c.team === p.team)) chosen.push(p);
  }
  return chosen.slice(0, LOOK_COUNT).map(toLook);
};

export const LOOKS: Look[] = pick();
