/**
 * Loads the live catalogue and the owner's settings from the database before the shop renders.
 * Without a backend (or if it doesn't answer in time) the bundled catalogue and defaults are used.
 */
import type { Product } from '../types';
import type { DeliverySettings, MenuItem, SiteContent } from '../admin/services/types';
import { supabase } from './supabase';
import { HERO_PRODUCT_IDS, replaceCatalog } from '../data/catalog';
import { refreshCollections } from '../data/collections';
import {
  CUSTOMIZATION_PROCESSING, DELIVERY_ZONES, FREE_DELIVERY, INSIDE_DHAKA_DISTRICTS, PAYMENT_METHODS, RETURNS, STORE, setWhatsAppNumber,
} from '../config/business';

export interface PublicSettings {
  whatsappNumber?: string;
  pixelId?: string;
  ga4Id?: string;
  bkashNumber?: string;
  nagadNumber?: string;
  payments?: { bkash?: boolean; nagad?: boolean };
}

/** What the shop got from the database. `live` is false when it runs on the bundled data. */
export const SHOP: { live: boolean; site?: SiteContent; public: PublicSettings } = { live: false, public: {} };

const TIMEOUT_MS = 5000;

const withTimeout = <T,>(p: PromiseLike<T>, ms: number) =>
  Promise.race([Promise.resolve(p), new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

const applySettings = (rows: { key: string; value: unknown }[]) => {
  const get = <T,>(k: string) => rows.find((r) => r.key === k)?.value as T | undefined;
  const site = get<SiteContent>('site');
  const delivery = get<DeliverySettings>('delivery');
  const menu = get<MenuItem[]>('menu');
  const pub = get<PublicSettings>('public') ?? {};
  SHOP.public = pub;

  if (site) {
    SHOP.site = site;
    HERO_PRODUCT_IDS.splice(0, HERO_PRODUCT_IDS.length, ...site.home.heroProductIds);
    const c = site.contact;
    const fill = (f: { value: string; placeholder: boolean }, v?: string) => { if (v?.trim() && v.trim() !== f.value) { f.value = v.trim(); f.placeholder = false; } };
    fill(STORE.phone, c.phone); fill(STORE.email, c.email); fill(STORE.address, c.address); fill(STORE.hours, c.hours);
    STORE.socials = { ...STORE.socials, ...site.socials };
    if (site.policies.returns.body.trim()) { RETURNS.summary = site.policies.returns.body.trim(); RETURNS.placeholder = false; }
  }
  if (delivery) {
    delivery.zones.forEach((z) => {
      const zone = DELIVERY_ZONES.find((d) => d.id === z.id);
      if (zone) Object.assign(zone, { label: z.label, fee: z.fee, estimate: z.estimate, placeholder: false });
    });
    INSIDE_DHAKA_DISTRICTS.splice(0, INSIDE_DHAKA_DISTRICTS.length, ...delivery.insideDhakaDistricts);
    FREE_DELIVERY.over = delivery.freeDeliveryOver;
    CUSTOMIZATION_PROCESSING.value = `+${delivery.printExtraDays} day${delivery.printExtraDays === 1 ? '' : 's'}`;
    CUSTOMIZATION_PROCESSING.placeholder = false;
  }
  if (pub.whatsappNumber) setWhatsAppNumber(pub.whatsappNumber);
  const pay = (id: 'bkash' | 'nagad', label: string, num?: string) => {
    if (!pub.payments?.[id] || !num || PAYMENT_METHODS.some((m) => m.id === id)) return;
    PAYMENT_METHODS.push({ id, label: `${label} (Send money)`, description: `Send the total to ${label} ${num}, then enter the transaction ID.`, sendTo: num });
  };
  pay('bkash', 'bKash', pub.bkashNumber);
  pay('nagad', 'Nagad', pub.nagadNumber);
  return menu?.filter((m) => m.visible).map((m) => ({ label: m.label, to: m.to, children: m.children.filter((c) => c.visible).map((c) => ({ label: c.label, to: c.to })) }));
};

export const loadShopData = async (): Promise<void> => {
  if (!supabase) return;
  try {
    const [products, stock, settings] = await withTimeout(Promise.all([
      supabase.from('products').select('id, data').eq('status', 'active').order('position'),
      supabase.from('stock').select('product_id, size, qty'),
      supabase.from('settings').select('key, value').eq('is_public', true),
    ]), TIMEOUT_MS);
    if (products.error || !products.data?.length) throw new Error(products.error?.message ?? 'no products');
    const qty = new Map((stock.data ?? []).map((r) => [`${r.product_id}::${r.size}`, r.qty as number]));
    const list = products.data.map((r) => {
      const p = { ...(r.data as Product), id: r.id as string };
      p.sizes = p.sizes.map((s) => { const q = qty.get(`${p.id}::${s.label}`); return q === undefined ? s : { ...s, inStock: q > 0 }; });
      return p;
    });
    replaceCatalog(list);
    const menu = applySettings((settings.data ?? []) as { key: string; value: unknown }[]);
    refreshCollections(menu);
    STORE.catalogIsSample = false;
    SHOP.live = true;
  } catch (e) {
    console.warn('[shop] using the bundled catalogue:', e instanceof Error ? e.message : e);
  }
};
