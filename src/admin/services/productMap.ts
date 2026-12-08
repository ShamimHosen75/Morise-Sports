/** Converts between the shop's Product and the admin's AdminProduct. */
import { teamBySlug } from '../../data/catalog';
import type { Product, ProductType } from '../../types';
import type { AdminProduct, ProductStatus } from './types';

export const toAdminProduct = (p: Product, status: ProductStatus = 'active', createdInAdmin = false): AdminProduct => ({
  id: p.id, slug: p.slug, name: p.name, type: p.type, sport: p.sport, team: p.team, league: teamBySlug(p.team)?.league,
  edition: p.edition, kit: p.kit, season: p.season, price: p.price, regularPrice: p.regularPrice, priceToConfirm: Boolean(p.priceToConfirm),
  sizes: p.sizes, sleeves: p.sleeves ?? [], fullSleeveFee: p.fullSleeveFee, customizable: p.customizable, has3D: p.has3D,
  isNew: Boolean(p.isNew), photo: p.photo, gallery: p.gallery ?? (p.photo ? [p.photo] : []), variantGroup: p.variantGroup,
  description: p.description, status, createdInAdmin,
});

/** Admin fields written back onto a shop Product (fields the admin doesn't edit, like design colours, are kept). */
export const toProduct = (a: Omit<AdminProduct, 'id' | 'status' | 'league' | 'createdInAdmin'>, id: string, base?: Product): Product => {
  const t = teamBySlug(a.team);
  const strip = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as T;
  return strip({
    ...base,
    id, slug: a.slug, name: a.name, type: a.type as ProductType, sport: a.sport, team: a.team, edition: a.edition, kit: a.kit, season: a.season,
    price: a.price, regularPrice: a.regularPrice, priceToConfirm: a.priceToConfirm || undefined, sizes: a.sizes, sleeves: a.sleeves,
    fullSleeveFee: a.fullSleeveFee, customizable: a.customizable, has3D: a.has3D, isNew: a.isNew || undefined, photo: a.photo ?? a.gallery[0],
    gallery: a.gallery, variantGroup: a.variantGroup, description: a.description, details: base?.details ?? [],
    jersey: base?.jersey ?? (a.type === 'jersey' && t ? { base: t.colors[0], secondary: t.colors[1], trim: t.colors[1], pattern: 'plain', collar: 'crew' } : undefined),
  });
};
