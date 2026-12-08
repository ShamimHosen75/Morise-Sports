/** Pure helpers that turn orders, products and stock into the numbers the admin shows. Easy to test and reuse with a real backend. */
import { teamBySlug, EDITION_LABEL } from '../../data/catalog';
import { isValidBdPhone } from '../../data/bangladesh';
import type { AdminOrder, AdminProduct, Customer, DashboardStats, OrderStatus, RiskFlag, RiskReason, StockMap } from './types';

export const LOW_STOCK = 3;

/** Orders that count as a sale: confirmed or later, not cancelled or returned. */
export const COUNTS_AS_SALE: OrderStatus[] = ['confirmed', 'printing', 'packed', 'shipped', 'delivered'];
export const isSale = (o: AdminOrder) => COUNTS_AS_SALE.includes(o.status);

/** Next steps staff can move an order to. Printing is skipped for orders with nothing to print. */
export const nextStatuses = (o: AdminOrder): OrderStatus[] => {
  const hasPrint = o.lines.some((l) => l.customization);
  switch (o.status) {
    case 'requested': return ['confirmed', 'cancelled'];
    case 'confirmed': return hasPrint ? ['printing', 'cancelled'] : ['packed', 'cancelled'];
    case 'printing': return ['packed', 'cancelled'];
    case 'packed': return ['shipped', 'cancelled'];
    case 'shipped': return ['delivered', 'returned'];
    case 'delivered': return ['returned'];
    default: return [];
  }
};

const dhakaDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

export const riskFor = (order: AdminOrder, all: AdminOrder[]): RiskFlag | null => {
  if (order.status !== 'requested' && order.status !== 'confirmed') return null;
  const reasons: RiskReason[] = [];
  const samePhone = all.filter((o) => o.customer.phone === order.customer.phone && o.id !== order.id);
  if (samePhone.filter((o) => o.status === 'cancelled' || o.status === 'returned').length >= 1) reasons.push('past-cancels');
  if (!isValidBdPhone(order.customer.phone)) reasons.push('invalid-phone');
  if (order.payment === 'cod' && order.total >= 5000) reasons.push('high-cod');
  if ((order.customer.address + order.customer.area).replace(/\s/g, '').length < 12) reasons.push('short-address');
  if (samePhone.some((o) => Math.abs(new Date(o.createdAt).getTime() - new Date(order.createdAt).getTime()) < 36e5)) reasons.push('duplicate');
  if (!reasons.length) return null;
  const weights: Record<RiskReason, number> = { 'past-cancels': 35, 'invalid-phone': 40, 'high-cod': 20, 'short-address': 25, duplicate: 30 };
  return { orderId: order.id, reasons, score: Math.min(100, reasons.reduce((s, r) => s + weights[r], 0)) };
};

export const customersFrom = (orders: AdminOrder[]): Customer[] => {
  const map = new Map<string, Customer & { teams: Record<string, number> }>();
  for (const o of [...orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const c = map.get(o.customer.phone) ?? {
      phone: o.customer.phone, name: o.customer.name, district: o.customer.district, division: o.customer.division,
      orders: 0, delivered: 0, cancelled: 0, spent: 0, firstOrderAt: o.createdAt, lastOrderAt: o.createdAt, teams: {},
    };
    c.orders += 1;
    if (o.status === 'delivered') { c.delivered += 1; c.spent += o.total; }
    if (o.status === 'cancelled' || o.status === 'returned') c.cancelled += 1;
    c.lastOrderAt = o.createdAt;
    c.name = o.customer.name;
    o.lines.forEach((l) => { if (l.team) c.teams[l.team] = (c.teams[l.team] ?? 0) + l.qty; });
    map.set(o.customer.phone, c);
  }
  return [...map.values()].map(({ teams, ...c }) => ({
    ...c,
    favouriteTeam: Object.entries(teams).sort((a, b) => b[1] - a[1])[0]?.[0],
  })).sort((a, b) => b.lastOrderAt.localeCompare(a.lastOrderAt));
};

const bump = (m: Map<string, { total: number; pieces: number }>, k: string, total: number, pieces: number) => {
  const v = m.get(k) ?? { total: 0, pieces: 0 };
  v.total += total; v.pieces += pieces;
  m.set(k, v);
};

export const dashboardStats = (orders: AdminOrder[], products: AdminProduct[], stock: StockMap, now: Date): DashboardStats => {
  const today = dhakaDay(now.toISOString());
  const since30 = now.getTime() - 30 * 864e5;
  const sales = orders.filter(isSale);
  const last30 = sales.filter((o) => new Date(o.createdAt).getTime() >= since30);

  const days: DashboardStats['salesByDay'] = [];
  for (let i = 29; i >= 0; i--) {
    const d = dhakaDay(new Date(now.getTime() - i * 864e5).toISOString());
    days.push({ date: d, total: 0, orders: 0 });
  }
  const dayIndex = new Map(days.map((d, i) => [d.date, i]));
  last30.forEach((o) => {
    const i = dayIndex.get(dhakaDay(o.createdAt));
    if (i !== undefined) { days[i].total += o.total; days[i].orders += 1; }
  });

  const league = new Map<string, { total: number; pieces: number }>();
  const edition = new Map<string, { total: number; pieces: number }>();
  const teams = new Map<string, number>();
  const sizes = new Map<string, { half: number; full: number }>();
  let printLines = 0, allLines = 0;
  const byId = new Map(products.map((p) => [p.id, p]));
  last30.forEach((o) => o.lines.forEach((l) => {
    const p = byId.get(l.productId);
    const amount = (l.unitPrice + l.customizationFee) * l.qty;
    const team = teamBySlug(p?.team);
    bump(league, team?.league ?? (team?.kind === 'nation' ? 'National teams' : 'Other'), amount, l.qty);
    bump(edition, p?.edition ? EDITION_LABEL[p.edition] : 'Gear & accessories', amount, l.qty);
    if (l.team) teams.set(l.team, (teams.get(l.team) ?? 0) + l.qty);
    if (p?.type === 'jersey') {
      const s = sizes.get(l.size) ?? { half: 0, full: 0 };
      s[l.sleeve === 'full' ? 'full' : 'half'] += l.qty;
      sizes.set(l.size, s);
    }
    allLines += 1;
    if (l.customization) printLines += 1;
  }));

  const districts = new Map<string, number>();
  let inside = 0, outside = 0;
  last30.forEach((o) => {
    districts.set(o.customer.district, (districts.get(o.customer.district) ?? 0) + 1);
    if (o.zone === 'inside-dhaka') inside += 1; else outside += 1;
  });

  let low = 0, soldOut = 0, pieces = 0, value = 0;
  products.filter((p) => p.status === 'active').forEach((p) => {
    Object.values(stock[p.id] ?? {}).forEach((n) => {
      if (n === 0) soldOut += 1; else if (n <= LOW_STOCK) low += 1;
      pieces += n; value += n * p.price;
    });
  });

  const todays = orders.filter((o) => dhakaDay(o.createdAt) === today);
  const sizeOrder = ['S', 'M', 'L', 'XL', 'XXL'];
  const sortMap = (m: Map<string, { total: number; pieces: number }>) => [...m.entries()].map(([label, v]) => ({ label, ...v })).sort((a, b) => b.total - a.total);

  return {
    activeProducts: products.filter((p) => p.status === 'active').length,
    draftProducts: products.filter((p) => p.status === 'draft').length,
    lowStockSizes: low,
    soldOutSizes: soldOut,
    ordersAllTime: orders.length,
    salesToday: todays.filter(isSale).reduce((s, o) => s + o.total, 0),
    confirmedToday: todays.filter(isSale).length,
    placedToday: todays.length,
    sales30: last30.reduce((s, o) => s + o.total, 0),
    orders30: last30.length,
    piecesInStock: pieces,
    stockValue: value,
    toConfirm: orders.filter((o) => o.status === 'requested').length,
    flagged: orders.filter((o) => riskFor(o, orders)).length,
    printWaiting: orders.filter((o) => !['cancelled', 'requested'].includes(o.status)).flatMap((o) => o.lines).filter((l) => l.printStage && l.printStage !== 'done').length,
    salesByDay: days,
    byLeague: sortMap(league).slice(0, 6),
    byEdition: sortMap(edition),
    topTeams: [...teams.entries()].map(([label, pieces]) => ({ label, pieces })).sort((a, b) => b.pieces - a.pieces).slice(0, 6),
    sizeDemand: sizeOrder.map((size) => ({ size, ...(sizes.get(size) ?? { half: 0, full: 0 }) })),
    topDistricts: [...districts.entries()].map(([label, n]) => ({ label, orders: n })).sort((a, b) => b.orders - a.orders).slice(0, 6),
    zoneSplit: { inside, outside },
    printShare: allLines ? Math.round((printLines / allLines) * 100) : 0,
  };
};
