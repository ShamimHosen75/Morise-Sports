/**
 * Mock admin data source: localStorage in this browser only.
 * Real shopper orders never reach it and edits here don't change the live shop.
 * Replace with a backend adapter that implements the same AdminApi.
 */
import { PRODUCTS } from '../../../data/catalog';
import { toAdminProduct } from '../productMap';
import type { AdminApi } from '../api';
import { customersFrom, dashboardStats, riskFor } from '../stats';
import type {
  AdminOrder, AdminPrefs, AdminProduct, ApiKey, Campaign, CheckoutLead, Coupon, IntegrationId, IntegrationState, ProductPatch,
  ReturnRequest, StockMap, WebhookEndpoint,
} from '../types';
import { clearAll, load, save } from './storage';
import { CHECK_NEEDS, missingFor } from '../integrationRules';
import { seedCampaigns, seedCoupons, seedLeads, seedMessages, seedOrders, seedReturns, seedSignIns, seedStock, seedWishlist } from './seed';
import {
  defaultAutomations, defaultDelivery, defaultEditions, defaultIntegrations, defaultMenu, defaultNotifications, defaultSiteContent,
  defaultSizeGuides, defaultTemplates,
} from './defaults';

const wait = <T,>(v: T, ms = 60): Promise<T> => new Promise((res) => setTimeout(() => res(structuredClone(v)), ms));

/** Seed time is saved so the sample data doesn't shift on every visit. */
const seededAt = () => new Date(load('seededAt', () => new Date().toISOString()));
const nowIso = () => new Date().toISOString();

const orders = () => load<AdminOrder[]>('orders', () => seedOrders(seededAt()));
const saveOrders = (o: AdminOrder[]) => save('orders', o);

const fromCatalog = (): AdminProduct[] => PRODUCTS.map((p) => toAdminProduct(p));

const products = (): AdminProduct[] => {
  const overrides = load<Record<string, ProductPatch>>('productOverrides', () => ({}));
  const created = load<AdminProduct[]>('productsCreated', () => []);
  const deleted = new Set(load<string[]>('productsDeleted', () => []));
  return [...created, ...fromCatalog().map((p) => ({ ...p, ...overrides[p.id] }))].filter((p) => !deleted.has(p.id));
};

const updateOrder = (id: string, fn: (o: AdminOrder) => void): AdminOrder => {
  const all = orders();
  const o = all.find((x) => x.id === id);
  if (!o) throw new Error(`Order ${id} not found`);
  fn(o);
  saveOrders(all);
  return o;
};

const upsert = <T extends { id: string }>(key: string, init: () => T[], item: T) => {
  const list = load<T[]>(key, init);
  const i = list.findIndex((x) => x.id === item.id);
  if (i >= 0) list[i] = item; else list.unshift(item);
  save(key, list);
};
const removeFrom = <T extends { id: string }>(key: string, init: () => T[], id: string) => save(key, load<T[]>(key, init).filter((x) => x.id !== id));

const randomId = (p: string) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;

export const mockAdapter: AdminApi = {
  source: 'mock',
  dashboard: async () => wait(dashboardStats(orders(), products(), load<StockMap>('stock', () => seedStock()), new Date())),

  orders: {
    list: async (q = {}) => {
      const s = q.search?.trim().toLowerCase();
      return wait(orders().filter((o) =>
        (!q.status || q.status === 'all' || o.status === q.status) &&
        (!q.zone || q.zone === 'all' || o.zone === q.zone) &&
        (!q.printOnly || o.lines.some((l) => l.customization)) &&
        (!s || [o.number, o.customer.name, o.customer.phone, o.customer.district, ...o.lines.map((l) => l.name)].some((x) => x.toLowerCase().includes(s)))));
    },
    get: async (id) => wait(orders().find((o) => o.id === id || o.number.toLowerCase() === id.toLowerCase())),
    setStatus: async (id, status, note) => wait(updateOrder(id, (o) => {
      o.status = status;
      o.history.push({ status, at: nowIso(), note });
      if (status === 'printing') o.lines.forEach((l) => { if (l.customization && l.printStage === 'todo') l.printStage = 'printing'; });
    })),
    setPrintStage: async (id, i, stage) => wait(updateOrder(id, (o) => {
      o.lines[i].printStage = stage;
      if (stage !== 'todo' && o.status === 'confirmed') { o.status = 'printing'; o.history.push({ status: 'printing', at: nowIso() }); }
    })),
    addNote: async (id, note) => wait(updateOrder(id, (o) => { o.notes = [o.notes, note].filter(Boolean).join('\n'); })),
    bookCourier: async (id) => {
      const o = updateOrder(id, (x) => {
        const test = load<Record<IntegrationId, IntegrationState>>('integrations', () => defaultIntegrations(nowIso())).steadfast.mode === 'test';
        x.courier = {
          provider: 'steadfast', consignmentId: `MOCK-${Date.now().toString().slice(-8)}`, trackingCode: `SF${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
          bookedAt: nowIso(), codAmount: x.payment === 'cod' ? x.total : 0, test,
        };
      });
      return wait(o.courier!);
    },
  },

  risk: {
    list: async () => {
      const all = orders();
      return wait(all.map((order) => ({ order, flag: riskFor(order, all) })).filter((x): x is { order: AdminOrder; flag: NonNullable<typeof x.flag> } => Boolean(x.flag)).sort((a, b) => b.flag.score - a.flag.score));
    },
  },
  leads: {
    list: async () => wait(load<CheckoutLead[]>('leads', () => seedLeads(seededAt()))),
    setStatus: async (id, s) => { const l = load<CheckoutLead[]>('leads', () => seedLeads(seededAt())); const x = l.find((y) => y.id === id); if (x) x.status = s; save('leads', l); },
  },
  returns: {
    list: async () => wait(load<ReturnRequest[]>('returns', () => seedReturns(orders(), seededAt()))),
    setStatus: async (id, s) => { const l = load<ReturnRequest[]>('returns', () => seedReturns(orders(), seededAt())); const x = l.find((y) => y.id === id); if (x) x.status = s; save('returns', l); },
  },
  coupons: {
    list: async () => wait(load<Coupon[]>('coupons', () => seedCoupons(seededAt()))),
    save: async (c) => upsert('coupons', () => seedCoupons(seededAt()), c),
    remove: async (id) => removeFrom<Coupon>('coupons', () => seedCoupons(seededAt()), id),
  },
  delivery: { get: async () => wait(load('delivery', defaultDelivery)), save: async (d) => save('delivery', d) },

  products: {
    list: async () => wait(products()),
    get: async (id) => wait(products().find((p) => p.id === id)),
    update: async (id, patch) => {
      const created = load<AdminProduct[]>('productsCreated', () => []);
      const c = created.find((p) => p.id === id);
      if (c) { Object.assign(c, patch); save('productsCreated', created); return wait(c); }
      const o = load<Record<string, ProductPatch>>('productOverrides', () => ({}));
      o[id] = { ...o[id], ...patch };
      save('productOverrides', o);
      return wait(products().find((p) => p.id === id)!);
    },
    create: async (p) => {
      const created = load<AdminProduct[]>('productsCreated', () => []);
      const item: AdminProduct = { ...p, id: randomId('a'), createdInAdmin: true };
      created.unshift(item);
      save('productsCreated', created);
      const stock = load<StockMap>('stock', () => seedStock());
      stock[item.id] = Object.fromEntries(item.sizes.map((s) => [s.label, 0]));
      save('stock', stock);
      return wait(item);
    },
    remove: async (id) => {
      const created = load<AdminProduct[]>('productsCreated', () => []);
      if (created.some((p) => p.id === id)) save('productsCreated', created.filter((p) => p.id !== id));
      else save('productsDeleted', [...new Set([...load<string[]>('productsDeleted', () => []), id])]);
      const stock = load<StockMap>('stock', () => seedStock());
      delete stock[id];
      save('stock', stock);
      await wait(undefined);
    },
  },
  stock: {
    get: async () => wait(load<StockMap>('stock', () => seedStock())),
    set: async (pid, size, qty) => { const s = load<StockMap>('stock', () => seedStock()); s[pid] = { ...s[pid], [size]: Math.max(0, Math.round(qty)) }; save('stock', s); },
  },
  menu: { get: async () => wait(load('menu', defaultMenu)), save: async (m) => save('menu', m) },
  editions: { list: async () => wait(load('editions', defaultEditions)), save: async (e) => save('editions', e) },
  sizeGuides: { list: async () => wait(load('sizeGuides', defaultSizeGuides)), save: async (g) => save('sizeGuides', g) },

  customers: {
    list: async () => wait(customersFrom(orders())),
    get: async (phone) => {
      const all = orders();
      const customer = customersFrom(all).find((c) => c.phone === phone);
      return wait(customer ? { customer, orders: all.filter((o) => o.customer.phone === phone) } : undefined);
    },
  },
  messages: {
    list: async () => wait(load('messages', () => seedMessages(seededAt()))),
    markRead: async (id) => { const m = load('messages', () => seedMessages(seededAt())); m.forEach((x) => { if (x.id === id) x.read = true; }); save('messages', m); },
    markReplied: async (id) => { const m = load('messages', () => seedMessages(seededAt())); m.forEach((x) => { if (x.id === id) { x.read = true; x.replied = true; } }); save('messages', m); },
  },
  wishlist: { counts: async () => wait(load('wishlist', () => seedWishlist())) },

  site: { get: async () => wait(load('site', () => defaultSiteContent(nowIso()))), save: async (s) => save('site', s) },

  campaigns: {
    list: async () => wait(load<Campaign[]>('campaigns', () => seedCampaigns(seededAt()))),
    save: async (c) => upsert('campaigns', () => seedCampaigns(seededAt()), c),
    remove: async (id) => removeFrom<Campaign>('campaigns', () => seedCampaigns(seededAt()), id),
  },
  integrations: {
    all: async () => wait(load('integrations', () => defaultIntegrations(nowIso()))),
    save: async (s, secrets = {}) => {
      const all = load('integrations', () => defaultIntegrations(nowIso()));
      // Secret values are dropped here: a real backend stores them server-side; the browser only learns "set".
      const setNow = Object.fromEntries(Object.entries(secrets).filter(([, v]) => v.trim()).map(([k]) => [k, true]));
      all[s.id] = { ...s, secrets: { ...all[s.id].secrets, ...s.secrets, ...setNow }, lastCheck: Object.keys(setNow).length ? undefined : s.lastCheck };
      save('integrations', all);
      return wait(all[s.id]);
    },
    check: async (id) => {
      const all = load('integrations', () => defaultIntegrations(nowIso()));
      const s = all[id];
      const missing = missingFor(s);
      s.lastCheck = missing.length
        ? { ok: false, at: nowIso(), message: `Still needed: ${missing.join(', ')}.` }
        : { ok: true, at: nowIso(), message: CHECK_NEEDS[id]?.ok ?? 'Connection works.' };
      save('integrations', all);
      return wait(s, 500);
    },
  },
  webhooks: {
    list: async () => wait(load<WebhookEndpoint[]>('webhooks', () => [])),
    add: async (e) => upsert<WebhookEndpoint>('webhooks', () => [], { ...e, id: randomId('w'), createdAt: nowIso() }),
    remove: async (id) => removeFrom<WebhookEndpoint>('webhooks', () => [], id),
    keys: async () => wait(load<ApiKey[]>('apiKeys', () => [])),
    makeKey: async (name, scopes) => {
      const secret = `msk_${crypto.getRandomValues(new Uint32Array(4)).reduce((s, n) => s + n.toString(36), '')}`;
      const key: ApiKey = { id: randomId('k'), name, prefix: secret.slice(0, 8), scopes, createdAt: nowIso() };
      upsert('apiKeys', () => [], key);
      return wait({ key, secret });
    },
  },
  notifications: { get: async () => wait(load('notifications', defaultNotifications)), save: async (n) => save('notifications', n) },
  automations: { get: async () => wait(load('automations', defaultAutomations)), save: async (a) => save('automations', a) },
  templates: { get: async () => wait(load('templates', defaultTemplates)), save: async (t) => save('templates', t) },
  security: { signIns: async () => wait(seedSignIns(new Date())) },
  ai: {
    write: async (kind, context) => wait(kind === 'description'
      ? `${context}. Name and number printing available. (Sample text: connect the backend and AI automation for real Claude writing.)`
      : 'Thanks for your message! (Sample reply: connect the backend and AI automation for real Claude drafts.)', 400),
  },
  publicSettings: { get: async () => wait(load('public', () => ({}))), save: async (p) => save('public', p) },
  media: { canUpload: false, upload: async () => { throw new Error('Uploading needs the backend.'); } },
  prefs: {
    get: () => load<AdminPrefs>('prefs', () => ({ sidebar: 'full', textSize: 'standard' })),
    save: (p) => save('prefs', p),
  },

  resetSampleData: async () => { clearAll(); },
};
