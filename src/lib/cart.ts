import { productById } from '../data/catalog';
import { CUSTOMIZATION } from '../config/customization';
import type { CartLine, Customization, Product, Sleeve } from '../types';

/** Same product + size + sleeve + print = same line. Different names/numbers = separate lines. */
export const lineKey = (productId: string, size: string, sleeve?: Sleeve, c?: Customization, kitGroup?: string): string =>
  [productId, size, sleeve ?? '-', c ? `${c.name}|${c.number}|${c.font}|${c.color}|${c.badge ?? ''}` : 'plain', kitGroup ?? ''].join('::');

export const unitPriceFor = (p: Product, sleeve?: Sleeve): number =>
  p.price + (sleeve === 'full' && p.fullSleeveFee ? p.fullSleeveFee : 0);

export const lineTotal = (l: CartLine): number => (l.unitPrice + l.customizationFee) * l.qty;

export interface Totals {
  items: number;
  merchandise: number;
  customization: number;
  subtotal: number;
}

export const cartTotals = (lines: CartLine[]): Totals => {
  let items = 0, merchandise = 0, customization = 0;
  for (const l of lines) {
    items += l.qty;
    merchandise += l.unitPrice * l.qty;
    customization += l.customizationFee * l.qty;
  }
  return { items, merchandise, customization, subtotal: merchandise + customization };
};

export const describeCustomization = (c?: Customization): string | null => {
  if (!c) return null;
  const parts: string[] = [];
  if (c.name) parts.push(`Name: ${c.name}`);
  if (c.number) parts.push(`No. ${c.number}`);
  const font = CUSTOMIZATION.fonts.find((f) => f.id === c.font)?.label;
  const color = CUSTOMIZATION.colors.find((f) => f.id === c.color)?.label;
  if (c.name || c.number) parts.push(`${font ?? c.font}, ${color ?? c.color}`);
  if (c.badge) parts.push(CUSTOMIZATION.badges.find((b) => b.id === c.badge)?.label ?? c.badge);
  return parts.join(' · ');
};

export const resolveLines = (lines: CartLine[]) =>
  lines
    .map((l) => ({ line: l, product: productById(l.productId) }))
    .filter((x): x is { line: CartLine; product: Product } => !!x.product);
