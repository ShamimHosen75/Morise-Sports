import { describe, expect, it } from 'vitest';
import { taka, savePercent } from '../lib/format';
import { cartTotals, lineKey, unitPriceFor } from '../lib/cart';
import { buildOrderMessage } from '../lib/whatsapp';
import { customizationFee, validateName, validateNumber, CUSTOMIZATION } from '../config/customization';
import { isValidBdPhone, normalizeBdPhone, DIVISIONS } from '../data/bangladesh';
import { productById } from '../data/catalog';
import { zoneForDistrict } from '../config/business';
import type { CartLine } from '../types';

describe('format', () => {
  it('formats taka with Indian grouping', () => {
    expect(taka(1290)).toBe('৳1,290');
    expect(taka(125000)).toBe('৳1,25,000');
  });
  it('rounds save percent down and never invents one', () => {
    expect(savePercent(890, 1000)).toBe(11);
    expect(savePercent(1000, 900)).toBe(0);
  });
});

describe('customization rules', () => {
  it('validates names', () => {
    expect(validateName('RAFI').ok).toBe(true);
    expect(validateName("O'NEIL-JR.").ok).toBe(true);
    expect(validateName('RAFI$').ok).toBe(false);
    expect(validateName('A'.repeat(CUSTOMIZATION.name.maxLength + 1)).ok).toBe(false);
  });
  it('validates numbers', () => {
    expect(validateNumber('').ok).toBe(true);
    expect(validateNumber('0').ok).toBe(true);
    expect(validateNumber('99').ok).toBe(true);
    expect(validateNumber('100').ok).toBe(false);
    expect(validateNumber('7a').ok).toBe(false);
  });
  it('adds fees per option', () => {
    expect(customizationFee({ name: '', number: '', badge: null })).toBe(0);
    expect(customizationFee({ name: 'RAFI', number: '7', badge: 'league' })).toBe(CUSTOMIZATION.name.fee + CUSTOMIZATION.number.fee + 200);
  });
});

describe('Bangladesh data', () => {
  it('accepts local and +880 mobile numbers', () => {
    expect(isValidBdPhone('01712345678')).toBe(true);
    expect(isValidBdPhone('+880 1712-345678')).toBe(true);
    expect(normalizeBdPhone('+8801712345678')).toBe('01712345678');
    expect(isValidBdPhone('01212345678')).toBe(false);
    expect(isValidBdPhone('0171234567')).toBe(false);
  });
  it('has 64 districts in 8 divisions', () => {
    expect(Object.keys(DIVISIONS)).toHaveLength(8);
    expect(Object.values(DIVISIONS).flat()).toHaveLength(64);
  });
  it('maps Dhaka district inside Dhaka, others outside', () => {
    expect(zoneForDistrict('Dhaka').id).toBe('inside-dhaka');
    expect(zoneForDistrict('Gazipur').id).toBe('outside-dhaka');
  });
});

describe('cart', () => {
  const p = productById('p11')!;
  it('charges the full sleeve fee', () => {
    expect(unitPriceFor(p, 'full')).toBe(p.price + (p.fullSleeveFee ?? 0));
  });
  it('keeps different prints on separate lines', () => {
    const a = lineKey('p11', 'L', 'half', { name: 'RAFI', number: '7', font: 'block', color: 'white', badge: null });
    const b = lineKey('p11', 'L', 'half', { name: 'NUSRAT', number: '7', font: 'block', color: 'white', badge: null });
    expect(a).not.toBe(b);
  });
  it('totals merchandise and printing', () => {
    const lines: CartLine[] = [
      { key: 'a', productId: 'p11', size: 'L', qty: 2, unitPrice: 1090, customizationFee: 250 },
      { key: 'b', productId: 'a02', size: 'Free size', qty: 1, unitPrice: 290, customizationFee: 0 },
    ];
    expect(cartTotals(lines)).toEqual({ items: 3, merchandise: 2470, customization: 500, subtotal: 2970 });
  });
});

describe('WhatsApp order message', () => {
  it('is built from cart state and says it needs confirmation', () => {
    const product = productById('p11')!;
    const line: CartLine = { key: 'k', productId: 'p11', size: 'L', sleeve: 'half', qty: 1, unitPrice: 1090, customizationFee: 250,
      customization: { name: 'RAFI', number: '7', font: 'block', color: 'white', badge: null } };
    const msg = buildOrderMessage({
      customer: { name: 'Rafi', phone: '01712345678', division: 'Dhaka', district: 'Dhaka', area: 'Mirpur', address: 'House 1' },
      lines: [{ line, product }], deliveryLabel: 'Inside Dhaka', deliveryFee: 70, paymentLabel: 'Cash on Delivery',
    });
    expect(msg).toContain('Custom Name: RAFI');
    expect(msg).toContain('Custom Number: 7');
    expect(msg).toContain('Estimated Total: ৳1,410');
    expect(msg).toContain('Please confirm my order');
  });
});

describe('kit families', () => {
  it('links Home, Away and Third kits with their own photos', async () => {
    const { productBySlug, variantsOf } = await import('../data/catalog');
    const rm = productBySlug('real-madrid-away-player-version-26-27')!;
    expect(rm.name).toBe('Real Madrid Away Player Version 26/27');
    expect(variantsOf(rm).map((v) => v.kit)).toEqual(['home', 'away', 'third']);
    expect(rm.gallery).toHaveLength(3);
    const fcb = productBySlug('barcelona-home-player-version-26-27')!;
    expect(variantsOf(fcb).map((v) => v.name)).toEqual([
      'FC Barcelona Home Player Version 26/27', 'FC Barcelona Away Player Version 26/27', 'FC Barcelona Third Player Version 26/27',
    ]);
    for (const v of [...variantsOf(rm), ...variantsOf(fcb)]) expect(v.photo).toBe(v.gallery![0]);
  });
});

describe('Jersey Nation 26/27 range', () => {
  it('adds every club kit with photos, converted BDT prices and no duplicate slugs', async () => {
    const { PRODUCTS, productBySlug, variantsOf, teamBySlug } = await import('../data/catalog');
    const jn = PRODUCTS.filter((p) => p.id.startsWith('jn'));
    expect(jn.length).toBe(106);
    expect(new Set(PRODUCTS.map((p) => p.slug)).size).toBe(PRODUCTS.length);
    for (const p of jn) {
      expect(teamBySlug(p.team)).toBeDefined();
      expect(p.priceToConfirm).toBe(true);
      expect(p.photo).toBe(p.gallery![0]);
    }
    const ars = productBySlug('arsenal-home-master-version-26-27')!;
    expect(ars.price).toBe(990);
    expect(ars.fullSleeveFee).toBe(200);
    expect(variantsOf(ars).map((v) => v.kit)).toEqual(['home', 'away', 'third']);
    expect(productBySlug('chelsea-away-fan-kit-26-27')!.price).toBe(890);
    expect(productBySlug('napoli-home-player-version-26-27')!.price).toBe(1190);
    // Real Madrid and Barcelona Player Version come from the owner's own photos, not this import.
    expect(jn.some((p) => p.team === 'real-madrid' && p.edition === 'player')).toBe(false);
  });
});

describe('real photos only', () => {
  it('lists only products that have a real photo', async () => {
    const { PRODUCTS, TEAMS, HERO_PRODUCT_IDS, COMBOS } = await import('../data/catalog');
    expect(PRODUCTS.length).toBeGreaterThan(100);
    expect(PRODUCTS.every((p) => p.photo && !p.photo.startsWith('data:'))).toBe(true);
    expect(PRODUCTS.some((p) => p.id === 'p22' || p.sport === 'cricket' || p.sport === 'accessories')).toBe(false);
    expect(TEAMS.every((t) => PRODUCTS.some((p) => p.team === t.slug))).toBe(true);
    // Hero jerseys turn around, so each needs a back photo.
    expect(HERO_PRODUCT_IDS.every((id) => (PRODUCTS.find((p) => p.id === id)?.gallery?.length ?? 0) >= 2)).toBe(true);
    expect(COMBOS.every((c) => c.productIds.every((id) => PRODUCTS.some((p) => p.id === id)))).toBe(true);
  });

  it('hides collections and menu links that would be empty', async () => {
    const { COLLECTIONS, NAV } = await import('../data/collections');
    const slugs = COLLECTIONS.map((c) => c.slug);
    expect(slugs).not.toContain('cricket');
    expect(slugs).not.toContain('accessories');
    expect(slugs).toContain('master-version');
    const links = NAV.flatMap((n) => ['children' in n && n.children ? n.children.map((c) => c.to) : [], n.to]).flat();
    expect(links.filter((to) => to.startsWith('/c/')).every((to) => slugs.includes(to.slice(3)))).toBe(true);
  });
});
