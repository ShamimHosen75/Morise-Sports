import { beforeEach, describe, expect, it } from 'vitest';
import { seedOrders, seedStock } from '../admin/services/mock/seed';
import { customersFrom, dashboardStats, isSale, nextStatuses, riskFor } from '../admin/services/stats';
import { mockAdapter } from '../admin/services/mock/adapter';
import { clearAll } from '../admin/services/mock/storage';
import { missingFor } from '../admin/services/integrationRules';
import { fillTemplate } from '../admin/lib';
import { PRODUCTS } from '../data/catalog';
import { isValidBdPhone } from '../data/bangladesh';

const NOW = new Date('2026-12-08T10:00:00Z');

describe('sample data', () => {
  it('is the same every time for the same seed', () => {
    expect(seedOrders(NOW)).toEqual(seedOrders(NOW));
  });

  it('only uses real catalogue products and adds up totals', () => {
    const ids = new Set(PRODUCTS.map((p) => p.id));
    for (const o of seedOrders(NOW)) {
      o.lines.forEach((l) => expect(ids.has(l.productId)).toBe(true));
      const sub = o.lines.reduce((s, l) => s + (l.unitPrice + l.customizationFee) * l.qty, 0);
      expect(o.subtotal).toBe(sub);
      expect(o.total).toBe(sub + o.deliveryFee - o.discount);
      expect(new Date(o.createdAt).getTime()).toBeLessThanOrEqual(NOW.getTime());
    }
  });

  it('only prints on lines that have a name, number or badge', () => {
    for (const o of seedOrders(NOW)) o.lines.forEach((l) => expect(Boolean(l.printStage)).toBe(Boolean(l.customization)));
  });

  it('marks sold-out sizes as zero stock', () => {
    const stock = seedStock();
    PRODUCTS.forEach((p) => p.sizes.filter((s) => !s.inStock).forEach((s) => expect(stock[p.id][s.label]).toBe(0)));
  });
});

describe('order rules', () => {
  const orders = seedOrders(NOW);

  it('skips the printing step for orders with nothing to print', () => {
    const plain = orders.find((o) => o.status === 'confirmed' && !o.lines.some((l) => l.customization));
    const printed = orders.find((o) => o.status === 'confirmed' && o.lines.some((l) => l.customization));
    if (plain) expect(nextStatuses(plain)).toEqual(['packed', 'cancelled']);
    if (printed) expect(nextStatuses(printed)).toEqual(['printing', 'cancelled']);
  });

  it('never counts requested, cancelled or returned orders as sales', () => {
    orders.filter((o) => ['requested', 'cancelled', 'returned'].includes(o.status)).forEach((o) => expect(isSale(o)).toBe(false));
  });

  it('flags an invalid phone number', () => {
    const o = orders.find((x) => x.status === 'requested')!;
    const bad = { ...o, customer: { ...o.customer, phone: '0171234' } };
    expect(isValidBdPhone(bad.customer.phone)).toBe(false);
    expect(riskFor(bad, [bad])?.reasons).toContain('invalid-phone');
  });

  it('groups customers by phone', () => {
    const customers = customersFrom(orders);
    expect(new Set(customers.map((c) => c.phone)).size).toBe(customers.length);
    expect(customers.reduce((s, c) => s + c.orders, 0)).toBe(orders.length);
  });

  it('builds dashboard numbers over 30 days', () => {
    const s = dashboardStats(orders, [], {}, NOW);
    expect(s.salesByDay).toHaveLength(30);
    expect(s.salesByDay.reduce((t, d) => t + d.total, 0)).toBe(s.sales30);
    expect(s.zoneSplit.inside + s.zoneSplit.outside).toBe(s.orders30);
  });
});

describe('mock adapter', () => {
  beforeEach(() => clearAll());

  it('moves an order on and records it in the timeline', async () => {
    const [o] = await mockAdapter.orders.list({ status: 'requested' });
    const updated = await mockAdapter.orders.setStatus(o.id, 'confirmed');
    expect(updated.status).toBe('confirmed');
    expect(updated.history[updated.history.length - 1]?.status).toBe('confirmed');
    expect((await mockAdapter.orders.get(o.id))?.status).toBe('confirmed');
  });

  it('never stores secret values, only that they are set', async () => {
    const all = await mockAdapter.integrations.all();
    const saved = await mockAdapter.integrations.save(all.ai, { apiKey: 'sk-ant-secret' });
    expect(saved.secrets.apiKey).toBe(true);
    expect(JSON.stringify(await mockAdapter.integrations.all())).not.toContain('sk-ant-secret');
  });

  it('only passes a connection check once required keys are in', async () => {
    const all = await mockAdapter.integrations.all();
    expect(missingFor(all.ga4)).toEqual(['measurementId']);
    expect((await mockAdapter.integrations.check('ga4')).lastCheck?.ok).toBe(false);
    await mockAdapter.integrations.save({ ...all.ga4, fields: { measurementId: 'G-TEST123' } });
    expect((await mockAdapter.integrations.check('ga4')).lastCheck?.ok).toBe(true);
  });

  it('saves product edits as overrides without touching the catalogue', async () => {
    const id = PRODUCTS[0].id;
    await mockAdapter.products.update(id, { price: 999 });
    expect((await mockAdapter.products.get(id))?.price).toBe(999);
    expect(PRODUCTS[0].price).not.toBe(999);
  });
});

describe('templates', () => {
  it('fills known placeholders and leaves unknown ones', () => {
    expect(fillTemplate('Hi {name}, {order} {x}', { name: 'Rafi', order: 'MS-1001' })).toBe('Hi Rafi, MS-1001 {x}');
  });
});

describe('product delete', () => {
  it('hides a catalogue product and removes an admin-created one', async () => {
    const before = await mockAdapter.products.list();
    const target = before[0];
    await mockAdapter.products.remove(target.id);
    const after = await mockAdapter.products.list();
    expect(after.length).toBe(before.length - 1);
    expect(after.some((p) => p.id === target.id)).toBe(false);
    expect((await mockAdapter.stock.get())[target.id]).toBeUndefined();

    const { id: _omit, ...rest } = after[0];
    const made = await mockAdapter.products.create({ ...rest, name: 'Temp' });
    await mockAdapter.products.remove(made.id);
    expect((await mockAdapter.products.list()).some((p) => p.id === made.id)).toBe(false);
  });
});
