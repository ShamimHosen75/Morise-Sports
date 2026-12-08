/**
 * Live admin data source: the Supabase database. Row-level security only lets signed-in admins
 * (emails in `admin_users`) read or change anything here. Secret keys go to a table the browser can't read.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Product } from '../../../types';
import type { PublicSettings } from '../../../lib/shopData';
import type { AdminApi } from '../api';
import { customersFrom, dashboardStats, riskFor } from '../stats';
import { CHECK_NEEDS, missingFor } from '../integrationRules';
import { toAdminProduct, toProduct } from '../productMap';
import { defaultIntegrations } from '../mock/defaults';
import type {
  AdminOrder, AdminPrefs, ApiKey, AutomationSettings, Campaign, CheckoutLead, Coupon, CourierBooking, DeliverySettings,
  EditionInfo, InboxMessage, IntegrationId, IntegrationState, MenuItem, NotificationSettings, ProductStatus, ReturnRequest, SignIn,
  SiteContent, SizeGuide, StockMap, WebhookEndpoint, WhatsAppTemplates,
} from '../types';

type Row = Record<string, unknown>;
type RecordKind = 'lead' | 'return' | 'coupon' | 'campaign' | 'message' | 'webhook' | 'apikey' | 'signin';

const nowIso = () => new Date().toISOString();
const randomId = (p: string) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

export const createSupabaseAdapter = (db: SupabaseClient): AdminApi => {
  const ok = <T,>(r: { data: T; error: { message: string } | null }): NonNullable<T> => { if (r.error) throw new Error(r.error.message); return r.data as NonNullable<T>; };
  const okMaybe = <T,>(r: { data: T; error: { message: string } | null }): T | null => { if (r.error) throw new Error(r.error.message); return r.data ?? null; };

  /* ---------- settings ---------- */
  const getSetting = async <T,>(key: string, fallback: () => T): Promise<T> => {
    const r = okMaybe(await db.from('settings').select('value').eq('key', key).maybeSingle());
    return (r?.value as T | undefined) ?? fallback();
  };
  const PUBLIC_KEYS = new Set(['site', 'delivery', 'menu', 'editions', 'sizeGuides', 'public']);
  const setSetting = async (key: string, value: unknown) => {
    ok(await db.from('settings').upsert({ key, value, is_public: PUBLIC_KEYS.has(key) }));
  };

  /* ---------- records (leads, coupons, ...) ---------- */
  const listRecords = async <T,>(kind: RecordKind): Promise<T[]> =>
    ok(await db.from('records').select('data').eq('kind', kind).order('created_at', { ascending: false }).limit(2000)).map((r) => r.data as T);
  const putRecord = async (kind: RecordKind, id: string, data: unknown) => { ok(await db.from('records').upsert({ kind, id, data })); };
  const removeRecord = async (kind: RecordKind, id: string) => { ok(await db.from('records').delete().eq('kind', kind).eq('id', id)); };
  const patchRecord = async <T extends object>(kind: RecordKind, id: string, patch: Partial<T>) => {
    const r = okMaybe(await db.from('records').select('data').eq('kind', kind).eq('id', id).maybeSingle());
    if (r) await putRecord(kind, id, { ...(r.data as T), ...patch });
  };

  /* ---------- orders ---------- */
  const toOrder = (r: Row): AdminOrder => ({ ...(r.data as Omit<AdminOrder, 'id' | 'number' | 'createdAt' | 'status'>), id: r.id as string, number: r.number as string, createdAt: r.created_at as string, status: r.status as AdminOrder['status'] });
  const allOrders = async () => ok(await db.from('orders').select('*').order('created_at', { ascending: false }).limit(5000)).map(toOrder);
  const getOrder = async (idOrNumber: string) => {
    const isUuid = /^[0-9a-f-]{36}$/i.test(idOrNumber);
    const r = okMaybe(await db.from('orders').select('*').eq(isUuid ? 'id' : 'number', isUuid ? idOrNumber : idOrNumber.toUpperCase()).maybeSingle());
    return r ? toOrder(r) : undefined;
  };
  const saveOrder = async (o: AdminOrder) => {
    const { id, number: _n, createdAt: _c, status, ...data } = o;
    ok(await db.from('orders').update({ status, total: o.total, data }).eq('id', id));
    return o;
  };
  const updateOrder = async (id: string, fn: (o: AdminOrder) => void) => {
    const o = await getOrder(id);
    if (!o) throw new Error('Order not found');
    fn(o);
    return saveOrder(o);
  };

  /* ---------- products ---------- */
  const productRows = async () => ok(await db.from('products').select('id, data, status, created_in_admin').order('position'));
  const toAdmin = (r: Row) => toAdminProduct({ ...(r.data as Product), id: r.id as string }, r.status as ProductStatus, Boolean(r.created_in_admin));
  const allProducts = async () => (await productRows()).map(toAdmin);
  const stockMap = async (): Promise<StockMap> => {
    const map: StockMap = {};
    ok(await db.from('stock').select('product_id, size, qty')).forEach((r) => { (map[r.product_id] ??= {})[r.size] = r.qty; });
    return map;
  };

  /* ---------- integrations ---------- */
  const integrationsAll = async () => {
    const saved = await getSetting<Record<IntegrationId, IntegrationState>>('integrations', () => defaultIntegrations(nowIso()));
    const flags = ok(await db.rpc('integration_secret_flags')) as { integration: string; name: string }[];
    const all = { ...defaultIntegrations(nowIso()), ...saved };
    (Object.keys(all) as IntegrationId[]).forEach((id) => {
      all[id] = { ...all[id], secrets: Object.fromEntries(flags.filter((f) => f.integration === id).map((f) => [f.name, true])) };
    });
    return all;
  };
  /** Mirrors the ids the shop needs (Pixel, GA4) into the public settings, only while that integration is live. */
  const syncPublic = async (all: Record<IntegrationId, IntegrationState>) => {
    const pub = await getSetting<PublicSettings>('public', () => ({}));
    const pixel = all['meta-pixel'], ga = all.ga4;
    await setSetting('public', {
      ...pub,
      pixelId: pixel.mode === 'live' ? pixel.fields.pixelId?.trim() ?? '' : '',
      ga4Id: ga.mode === 'live' ? ga.fields.measurementId?.trim() ?? '' : '',
    });
  };

  /** Server-side actions (keys never reach the browser). */
  const action = async <T,>(body: Record<string, unknown>): Promise<T> => {
    const { data, error } = await db.functions.invoke('admin-actions', { body });
    if (error) {
      let msg = error.message;
      try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error; } catch { /* keep message */ }
      throw new Error(msg);
    }
    return data as T;
  };

  return {
    source: 'remote',
    dashboard: async () => {
      const [o, p, s] = await Promise.all([allOrders(), allProducts(), stockMap()]);
      return dashboardStats(o, p, s, new Date());
    },

    orders: {
      list: async (q = {}) => {
        const s = q.search?.trim().toLowerCase();
        return (await allOrders()).filter((o) =>
          (!q.status || q.status === 'all' || o.status === q.status) &&
          (!q.zone || q.zone === 'all' || o.zone === q.zone) &&
          (!q.printOnly || o.lines.some((l) => l.customization)) &&
          (!s || [o.number, o.customer.name, o.customer.phone, o.customer.district, ...o.lines.map((l) => l.name)].some((x) => x.toLowerCase().includes(s))));
      },
      get: getOrder,
      setStatus: (id, status, note) => updateOrder(id, (o) => {
        o.status = status;
        o.history.push({ status, at: nowIso(), note });
        if (status === 'printing') o.lines.forEach((l) => { if (l.customization && l.printStage === 'todo') l.printStage = 'printing'; });
      }),
      setPrintStage: (id, i, stage) => updateOrder(id, (o) => {
        o.lines[i].printStage = stage;
        if (stage !== 'todo' && o.status === 'confirmed') { o.status = 'printing'; o.history.push({ status: 'printing', at: nowIso() }); }
      }),
      addNote: (id, note) => updateOrder(id, (o) => { o.notes = [o.notes, note].filter(Boolean).join('\n'); }),
      bookCourier: async (id) => {
        const o = await getOrder(id);
        if (!o) throw new Error('Order not found');
        return action<CourierBooking>({ action: 'book-courier', orderId: o.id });
      },
    },

    risk: {
      list: async () => {
        const all = await allOrders();
        return all.map((order) => ({ order, flag: riskFor(order, all) }))
          .filter((x): x is { order: AdminOrder; flag: NonNullable<typeof x.flag> } => Boolean(x.flag))
          .sort((a, b) => b.flag.score - a.flag.score);
      },
    },
    leads: { list: () => listRecords<CheckoutLead>('lead'), setStatus: (id, status) => patchRecord<CheckoutLead>('lead', id, { status }) },
    returns: { list: () => listRecords<ReturnRequest>('return'), setStatus: (id, status) => patchRecord<ReturnRequest>('return', id, { status }) },
    coupons: {
      list: () => listRecords<Coupon>('coupon'),
      save: async (c) => { const id = c.id || randomId('c'); await putRecord('coupon', id, { ...c, id, code: c.code.toUpperCase() }); },
      remove: (id) => removeRecord('coupon', id),
    },
    delivery: { get: () => getSetting<DeliverySettings>('delivery', () => { throw new Error('Delivery settings missing'); }), save: (d) => setSetting('delivery', d) },

    products: {
      list: allProducts,
      get: async (id) => {
        const r = okMaybe(await db.from('products').select('id, data, status, created_in_admin').eq('id', id).maybeSingle());
        return r ? toAdmin(r) : undefined;
      },
      update: async (id, patch) => {
        const r = ok(await db.from('products').select('id, data, status, created_in_admin').eq('id', id).single());
        const current = toAdmin(r);
        const next = { ...current, ...patch };
        ok(await db.from('products').update({ data: toProduct(next, id, r.data as Product), status: next.status }).eq('id', id));
        // New sizes get a stock row so Inventory can count them.
        const sizes = next.sizes.map((s) => ({ product_id: id, size: s.label, qty: 0 }));
        if (sizes.length) ok(await db.from('stock').upsert(sizes, { onConflict: 'product_id,size', ignoreDuplicates: true }));
        return next;
      },
      create: async (p) => {
        const id = randomId('a');
        const max = ok(await db.from('products').select('position').order('position', { ascending: false }).limit(1));
        ok(await db.from('products').insert({ id, data: toProduct(p, id), status: p.status, created_in_admin: true, position: (max[0]?.position as number | undefined ?? 0) + 1 }));
        if (p.sizes.length) ok(await db.from('stock').insert(p.sizes.map((s) => ({ product_id: id, size: s.label, qty: 0 }))));
        return { ...p, id, createdInAdmin: true };
      },
      remove: async (id) => { ok(await db.from('products').delete().eq('id', id)); },
    },
    stock: {
      get: stockMap,
      set: async (product_id, size, qty) => { ok(await db.from('stock').upsert({ product_id, size, qty: Math.max(0, Math.round(qty)) })); },
    },
    menu: { get: () => getSetting<MenuItem[]>('menu', () => []), save: (m) => setSetting('menu', m) },
    editions: { list: () => getSetting<EditionInfo[]>('editions', () => []), save: (e) => setSetting('editions', e) },
    sizeGuides: { list: () => getSetting<SizeGuide[]>('sizeGuides', () => []), save: (g) => setSetting('sizeGuides', g) },

    customers: {
      list: async () => customersFrom(await allOrders()),
      get: async (phone) => {
        const orders = (await allOrders()).filter((o) => o.customer.phone === phone);
        const customer = customersFrom(orders).find((c) => c.phone === phone);
        return customer ? { customer, orders } : undefined;
      },
    },
    messages: {
      list: () => listRecords<InboxMessage>('message'),
      markRead: (id) => patchRecord<InboxMessage>('message', id, { read: true }),
      markReplied: (id) => patchRecord<InboxMessage>('message', id, { read: true, replied: true }),
    },
    wishlist: {
      counts: async () => Object.fromEntries(ok(await db.from('wishlist_counts').select('product_id, count')).map((r) => [r.product_id, r.count])),
    },

    site: { get: () => getSetting<SiteContent>('site', () => { throw new Error('Site content missing'); }), save: (s) => setSetting('site', s) },

    campaigns: {
      list: () => listRecords<Campaign>('campaign'),
      save: async (c) => { const id = c.id || randomId('cp'); await putRecord('campaign', id, { ...c, id }); },
      remove: (id) => removeRecord('campaign', id),
    },
    integrations: {
      all: integrationsAll,
      save: async (s, secrets = {}) => {
        const entries = Object.entries(secrets).filter(([, v]) => v.trim());
        for (const [name, value] of entries) ok(await db.rpc('set_integration_secret', { p_integration: s.id, p_name: name, p_value: value }));
        const saved = await getSetting<Record<IntegrationId, IntegrationState>>('integrations', () => defaultIntegrations(nowIso()));
        const next = { ...defaultIntegrations(nowIso()), ...saved, [s.id]: { ...s, secrets: {}, lastCheck: entries.length ? undefined : s.lastCheck } };
        await setSetting('integrations', next);
        await syncPublic(next);
        return (await integrationsAll())[s.id];
      },
      check: async (id) => {
        const s = (await integrationsAll())[id];
        const missing = missingFor(s);
        let lastCheck: IntegrationState['lastCheck'];
        if (missing.length) lastCheck = { ok: false, at: nowIso(), message: `Still needed: ${missing.join(', ')}.` };
        else {
          try { lastCheck = { ok: true, at: nowIso(), message: (await action<{ message: string }>({ action: 'check', id })).message || CHECK_NEEDS[id]?.ok || 'Connection works.' }; }
          catch (e) { lastCheck = { ok: false, at: nowIso(), message: e instanceof Error ? e.message : 'Check failed.' }; }
        }
        const saved = await getSetting<Record<IntegrationId, IntegrationState>>('integrations', () => defaultIntegrations(nowIso()));
        await setSetting('integrations', { ...defaultIntegrations(nowIso()), ...saved, [id]: { ...s, secrets: {}, lastCheck } });
        return { ...s, lastCheck };
      },
    },
    webhooks: {
      list: () => listRecords<WebhookEndpoint>('webhook'),
      add: async (e) => { const id = randomId('w'); await putRecord('webhook', id, { ...e, id, createdAt: nowIso() }); },
      remove: (id) => removeRecord('webhook', id),
      keys: () => listRecords<ApiKey>('apikey'),
      makeKey: async (name, scopes) => action<{ key: ApiKey; secret: string }>({ action: 'make-key', name, scopes }),
    },
    notifications: { get: () => getSetting<NotificationSettings>('notifications', () => { throw new Error('missing'); }), save: (n) => setSetting('notifications', n) },
    automations: { get: () => getSetting<AutomationSettings>('automations', () => { throw new Error('missing'); }), save: (a) => setSetting('automations', a) },
    templates: { get: () => getSetting<WhatsAppTemplates>('templates', () => { throw new Error('missing'); }), save: (t) => setSetting('templates', t) },
    security: { signIns: async () => (await listRecords<SignIn>('signin')).slice(0, 50) },
    ai: { write: async (kind, context) => (await action<{ text: string }>({ action: 'ai', kind, context })).text },
    publicSettings: {
      get: () => getSetting<PublicSettings>('public', () => ({})),
      save: async (p) => { await setSetting('public', { ...(await getSetting<PublicSettings>('public', () => ({}))), ...p }); },
    },
    media: {
      canUpload: true,
      upload: async (file) => {
        if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) throw new Error('Use a JPG, PNG, WebP or AVIF photo.');
        if (file.size > 5 * 1024 * 1024) throw new Error('Photos must be 5 MB or smaller.');
        const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const path = `uploads/${new Date().toISOString().slice(0, 7)}/${randomId('img')}.${ext}`;
        ok(await db.storage.from('product-images').upload(path, file, { cacheControl: '31536000', contentType: file.type }));
        return db.storage.from('product-images').getPublicUrl(path).data.publicUrl;
      },
    },
    prefs: {
      get: () => { try { return { sidebar: 'full', textSize: 'standard', ...JSON.parse(localStorage.getItem('morise-admin-prefs') ?? '{}') } as AdminPrefs; } catch { return { sidebar: 'full', textSize: 'standard' }; } },
      save: (p) => { try { localStorage.setItem('morise-admin-prefs', JSON.stringify(p)); } catch { /* ignore */ } },
    },
    resetSampleData: async () => { throw new Error('Live data can’t be reset from here.'); },
  };
};
