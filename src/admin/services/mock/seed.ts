/**
 * SAMPLE DATA for the admin preview. Built from the real catalogue (products, teams, print
 * options, districts) with a fixed random seed, so it looks the same every time. None of these
 * orders, customers or messages are real.
 */
import { PRODUCTS, teamBySlug } from '../../../data/catalog';
import { DIVISIONS } from '../../../data/bangladesh';
import { CUSTOMIZATION, customizationFee } from '../../../config/customization';
import { DELIVERY_ZONES } from '../../../config/business';
import type { Customization, Product } from '../../../types';
import type {
  AdminOrder, AdminOrderLine, Campaign, CheckoutLead, Coupon, InboxMessage, OrderEvent, OrderStatus,
  PaymentMethod, PrintStage, ReturnRequest, SignIn, StockMap,
} from '../types';

/** Small deterministic PRNG (mulberry32). */
export const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Rand = () => number;
const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
const weighted = <T,>(r: Rand, xs: readonly [T, number][]): T => {
  const sum = xs.reduce((s, [, w]) => s + w, 0);
  let n = r() * sum;
  for (const [x, w] of xs) { n -= w; if (n <= 0) return x; }
  return xs[xs.length - 1][0];
};

const FIRST = ['Rahim', 'Karim', 'Tanvir', 'Sakib', 'Tamim', 'Mehedi', 'Arif', 'Nayeem', 'Fahim', 'Rifat', 'Sabbir', 'Imran', 'Jubayer', 'Mahfuz', 'Nusrat', 'Farhana', 'Sadia', 'Tasnim', 'Rakib', 'Hasan', 'Ashik', 'Shuvo', 'Rony', 'Mithun', 'Ayesha', 'Riyad', 'Siam', 'Towhid', 'Labib', 'Ornob'];
const LAST = ['Hossain', 'Ahmed', 'Rahman', 'Islam', 'Chowdhury', 'Khan', 'Uddin', 'Sarker', 'Miah', 'Akter', 'Haque', 'Talukder', 'Biswas', 'Das', 'Roy'];
const AREAS: Record<string, string[]> = {
  Dhaka: ['Mirpur 10', 'Dhanmondi', 'Uttara Sector 7', 'Mohammadpur', 'Banani', 'Badda', 'Jatrabari', 'Bashundhara R/A', 'Motijheel', 'Khilgaon'],
  Chattogram: ['Agrabad', 'GEC Circle', 'Halishahar', 'Panchlaish'],
  Gazipur: ['Tongi', 'Board Bazar', 'Joydebpur'],
  Narayanganj: ['Chashara', 'Fatullah', 'Siddhirganj'],
  Sylhet: ['Zindabazar', 'Ambarkhana', 'Shibganj'],
};
const DISTRICT_WEIGHTS: [string, number][] = [
  ['Dhaka', 42], ['Chattogram', 11], ['Gazipur', 7], ['Narayanganj', 6], ['Sylhet', 5], ['Cumilla', 4], ['Rajshahi', 3],
  ['Khulna', 3], ['Mymensingh', 3], ['Bogura', 2], ['Rangpur', 2], ['Barishal', 2], ["Cox's Bazar", 2], ['Tangail', 2],
  ['Feni', 1], ['Jashore', 1], ['Noakhali', 1], ['Dinajpur', 1], ['Kushtia', 1], ['Pabna', 1],
];
const PRINT_NAMES = ['MESSI', 'RONALDO', 'NEYMAR', 'MBAPPE', 'VINI JR', 'BELLINGHAM', 'YAMAL', 'SALAH', 'HAALAND', 'SAKIB', 'TAMIM', 'MUSHFIQ', 'RAHIM', 'TANVIR', 'NAYEEM', 'ARIF', 'SHUVO', 'RIFAT'];
const PRINT_NUMBERS = ['10', '7', '9', '11', '5', '75', '19', '17', '23', '1', '8', '4', '22'];

export const divisionOf = (district: string) =>
  Object.entries(DIVISIONS).find(([, ds]) => ds.includes(district))?.[0] ?? 'Dhaka';

const phoneFor = (r: Rand) => '01' + pick(r, ['3', '4', '5', '6', '7', '8', '9']) + String(Math.floor(r() * 1e8)).padStart(8, '0');

const iso = (d: Date) => d.toISOString();
const daysAgo = (now: Date, d: number, r: Rand) => {
  const t = new Date(now.getTime() - d * 864e5);
  t.setHours(9 + Math.floor(r() * 14), Math.floor(r() * 60), 0, 0);
  return t > now ? new Date(now.getTime() - 20 * 60e3) : t;
};

const JERSEYS = PRODUCTS.filter((p) => p.type === 'jersey');
const OTHERS = PRODUCTS.filter((p) => p.type !== 'jersey');

const randomLine = (r: Rand): AdminOrderLine => {
  const product: Product = r() < 0.88 || !OTHERS.length ? pick(r, JERSEYS) : pick(r, OTHERS);
  const inStock = product.sizes.filter((s) => s.inStock);
  const size = weighted(r, (inStock.length ? inStock : product.sizes).map((s) => [s.label, s.label === 'M' || s.label === 'L' ? 4 : s.label === 'XL' ? 3 : 1.5] as [string, number]));
  const sleeve = product.sleeves?.length ? (product.sleeves.includes('full') && r() < 0.22 ? 'full' : product.sleeves[0]) : undefined;
  let customization: Customization | undefined;
  if (product.customizable && r() < 0.45) {
    const withName = r() < 0.9;
    customization = {
      name: withName ? pick(r, PRINT_NAMES) : '',
      number: r() < 0.92 || !withName ? pick(r, PRINT_NUMBERS) : '',
      font: pick(r, CUSTOMIZATION.fonts).label,
      color: pick(r, CUSTOMIZATION.colors).label,
      badge: r() < 0.15 ? pick(r, CUSTOMIZATION.badges).id : null,
    };
  }
  const unitPrice = product.price + (sleeve === 'full' ? product.fullSleeveFee ?? 0 : 0);
  return {
    productId: product.id,
    name: product.name,
    team: teamBySlug(product.team)?.name,
    size,
    sleeve,
    qty: r() < 0.85 ? 1 : 2,
    unitPrice,
    customization,
    customizationFee: customization ? customizationFee(customization) : 0,
  };
};

const statusForAge = (r: Rand, ageDays: number): OrderStatus => {
  if (ageDays < 0.6) return weighted(r, [['requested', 6], ['confirmed', 2], ['cancelled', 0.3]]);
  if (ageDays < 2) return weighted(r, [['requested', 1], ['confirmed', 3], ['printing', 3], ['packed', 2], ['cancelled', 0.4]]);
  if (ageDays < 4) return weighted(r, [['printing', 1], ['packed', 2], ['shipped', 5], ['cancelled', 0.5]]);
  if (ageDays < 6) return weighted(r, [['shipped', 4], ['delivered', 4], ['cancelled', 0.5]]);
  return weighted(r, [['delivered', 86], ['cancelled', 8], ['returned', 4]]);
};

const FLOW: OrderStatus[] = ['requested', 'confirmed', 'printing', 'packed', 'shipped', 'delivered'];

const historyFor = (created: Date, status: OrderStatus, hasPrint: boolean): OrderEvent[] => {
  const steps = status === 'cancelled' ? ['requested', 'cancelled'] as OrderStatus[]
    : status === 'returned' ? [...FLOW, 'returned'] as OrderStatus[]
      : FLOW.slice(0, FLOW.indexOf(status) + 1);
  return steps
    .filter((s) => hasPrint || s !== 'printing')
    .map((s, i) => ({ status: s, at: iso(new Date(created.getTime() + i * 9 * 36e5)) }));
};

const printStageFor = (status: OrderStatus, r: Rand): PrintStage => {
  if (status === 'requested' || status === 'cancelled') return 'todo';
  if (status === 'confirmed') return r() < 0.7 ? 'todo' : 'printing';
  if (status === 'printing') return weighted(r, [['printing', 3], ['qc', 2]]);
  return 'done';
};

export const CAMPAIGN_TAGS = ['eid-jersey-drop-2026', 'ucl-nights', 'bpl-cricket-26'];

export const seedOrders = (now: Date, count = 124, seed = 7): AdminOrder[] => {
  const r = rng(seed);
  const repeatPool: { name: string; phone: string; district: string; area: string }[] = [];
  const out: AdminOrder[] = [];
  for (let i = 0; i < count; i++) {
    // More orders recently, a long tail back to ~60 days.
    const ageDays = Math.pow(r(), 1.6) * 60;
    const created = daysAgo(now, ageDays, r);
    let who = repeatPool.length > 8 && r() < 0.22 ? pick(r, repeatPool) : null;
    if (!who) {
      const district = weighted(r, DISTRICT_WEIGHTS);
      who = {
        name: `${pick(r, FIRST)} ${pick(r, LAST)}`,
        phone: phoneFor(r),
        district,
        area: pick(r, AREAS[district] ?? ['Sadar', 'Station Road', 'College Road', 'Bus Stand']),
      };
      repeatPool.push(who);
    }
    const lines = Array.from({ length: r() < 0.8 ? 1 : r() < 0.7 ? 2 : 3 }, () => randomLine(r));
    const status = statusForAge(r, ageDays);
    const hasPrint = lines.some((l) => l.customization);
    lines.forEach((l) => { if (l.customization) l.printStage = printStageFor(status, r); });
    const zone = who.district === 'Dhaka' ? DELIVERY_ZONES[0] : DELIVERY_ZONES[1];
    const subtotal = lines.reduce((s, l) => s + (l.unitPrice + l.customizationFee) * l.qty, 0);
    const campaign = r() < 0.18 ? pick(r, CAMPAIGN_TAGS) : undefined;
    const couponCode = campaign && r() < 0.5 ? 'MATCHDAY100' : undefined;
    const discount = couponCode ? 100 : 0;
    const payment: PaymentMethod = r() < 0.82 ? 'cod' : 'whatsapp';
    const number = `MS-${1001 + i}`;
    const order: AdminOrder = {
      id: `o${1001 + i}`,
      number,
      createdAt: iso(created),
      status,
      customer: { name: who.name, phone: who.phone, division: divisionOf(who.district), district: who.district, area: who.area, address: `House ${1 + Math.floor(r() * 120)}, Road ${1 + Math.floor(r() * 30)}` },
      lines,
      zone: zone.id as AdminOrder['zone'],
      deliveryFee: zone.fee,
      payment,
      subtotal,
      discount,
      total: subtotal + zone.fee - discount,
      couponCode,
      campaign,
      history: historyFor(created, status, hasPrint),
    };
    if (['shipped', 'delivered', 'returned'].includes(status)) {
      order.courier = {
        provider: 'steadfast',
        consignmentId: String(100000000 + Math.floor(r() * 9e8)),
        trackingCode: `SF${Math.floor(r() * 1e8).toString(36).toUpperCase()}`,
        bookedAt: order.history.find((h) => h.status === 'shipped')?.at ?? order.createdAt,
        codAmount: payment === 'cod' ? order.total : 0,
        test: true,
      };
    }
    out.push(order);
  }
  // A couple of obvious risk examples among the newest requests.
  const fresh = out.filter((o) => o.status === 'requested');
  if (fresh[0]) { fresh[0].customer.address = 'Mirpur'; fresh[0].customer.area = ''; }
  if (fresh[1]) fresh[1].customer.phone = '0171234';
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

export const seedStock = (seed = 11): StockMap => {
  const r = rng(seed);
  const map: StockMap = {};
  for (const p of PRODUCTS) {
    map[p.id] = {};
    for (const s of p.sizes) {
      map[p.id][s.label] = !s.inStock ? 0 : r() < 0.08 ? 0 : r() < 0.15 ? 1 + Math.floor(r() * 3) : 4 + Math.floor(r() * 22);
    }
  }
  return map;
};

export const seedLeads = (now: Date, seed = 21): CheckoutLead[] => {
  const r = rng(seed);
  return Array.from({ length: 16 }, (_, i) => {
    const items = Array.from({ length: r() < 0.75 ? 1 : 2 }, () => {
      const p = pick(r, JERSEYS);
      return { productId: p.id, name: p.name, size: pick(r, ['M', 'L', 'XL']), qty: 1, price: p.price };
    });
    const district = weighted(r, DISTRICT_WEIGHTS);
    return {
      id: `l${i + 1}`,
      createdAt: iso(daysAgo(now, r() * 10, r)),
      name: `${pick(r, FIRST)} ${pick(r, LAST)}`,
      phone: phoneFor(r),
      district,
      items,
      value: items.reduce((s, x) => s + x.price * x.qty, 0),
      status: weighted(r, [['new', 5], ['contacted', 3], ['converted', 2], ['lost', 2]]),
    } satisfies CheckoutLead;
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

export const seedReturns = (orders: AdminOrder[], now: Date, seed = 31): ReturnRequest[] => {
  const r = rng(seed);
  const pool = orders.filter((o) => o.status === 'returned' || (o.status === 'delivered' && r() < 0.06));
  return pool.slice(0, 9).map((o, i) => {
    const line = o.lines[0];
    const personalised = Boolean(line.customization);
    const reason = personalised ? pick(r, ['print-fault', 'defect'] as const) : pick(r, ['too-small', 'too-large', 'too-small', 'wrong-item', 'changed-mind'] as const);
    const type = reason === 'too-small' || reason === 'too-large' ? 'exchange' : 'refund';
    const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
    const idx = sizes.indexOf(line.size);
    return {
      id: `r${i + 1}`,
      orderId: o.id,
      orderNumber: o.number,
      createdAt: iso(new Date(Math.min(now.getTime(), new Date(o.createdAt).getTime() + 5 * 864e5))),
      customer: o.customer.name,
      phone: o.customer.phone,
      productName: line.name,
      size: line.size,
      newSize: type === 'exchange' && idx >= 0 ? sizes[Math.max(0, Math.min(4, idx + (reason === 'too-small' ? 1 : -1)))] : undefined,
      personalised,
      type,
      reason,
      status: o.status === 'returned' ? 'resolved' : pick(r, ['requested', 'approved', 'received'] as const),
    } satisfies ReturnRequest;
  });
};

export const seedCoupons = (now: Date): Coupon[] => {
  const inDays = (d: number) => iso(new Date(now.getTime() + d * 864e5));
  return [
    { id: 'c1', code: 'MATCHDAY100', kind: 'fixed', value: 100, minOrder: 1000, uses: 14, limit: 200, endsAt: inDays(20), active: true, note: 'Matchday posts on Facebook' },
    { id: 'c2', code: 'FREEDHAKA', kind: 'free-delivery', value: 0, minOrder: 1500, uses: 6, endsAt: inDays(9), active: true, note: 'Inside Dhaka only' },
    { id: 'c3', code: 'SQUAD10', kind: 'percent', value: 10, minOrder: 5000, uses: 2, limit: 50, endsAt: inDays(45), active: true, note: 'Team orders of 5+ printed jerseys' },
    { id: 'c4', code: 'EID150', kind: 'fixed', value: 150, minOrder: 1200, uses: 41, limit: 100, endsAt: inDays(-12), active: false },
  ];
};

export const seedCampaigns = (now: Date): Campaign[] => {
  const d = (n: number) => iso(new Date(now.getTime() + n * 864e5)).slice(0, 10);
  return [
    { id: 'cp1', name: 'Eid jersey drop', channel: 'facebook', tag: CAMPAIGN_TAGS[0], landing: '/c/new-arrivals', coupon: 'MATCHDAY100', budget: 8000, startsAt: d(-30), endsAt: d(5), running: true },
    { id: 'cp2', name: 'Champions League nights', channel: 'instagram', tag: CAMPAIGN_TAGS[1], landing: '/c/clubs', budget: 5000, startsAt: d(-20), endsAt: d(25), running: true },
    { id: 'cp3', name: 'BPL cricket season', channel: 'facebook', tag: CAMPAIGN_TAGS[2], landing: '/c/cricket', startsAt: d(-45), endsAt: d(-5), running: false },
  ];
};

export const seedMessages = (now: Date, seed = 41): InboxMessage[] => {
  const r = rng(seed);
  const texts: [InboxMessage['topic'], string][] = [
    ['size', 'Bhai, I am 5\'9" and 72 kg. Which size for the Player Version, L or XL?'],
    ['print', 'Can you print BANGLADESH on the back with number 75?'],
    ['delivery', 'How many days to deliver to Sylhet? Is cash on delivery available?'],
    ['stock', 'Real Madrid away XXL stock ache?'],
    ['order', 'I ordered yesterday (MS order), when will it be confirmed?'],
    ['print', 'Is the name print heat press or embroidery? Will it last after washing?'],
    ['size', 'Kids size for a 9 year old?'],
    ['other', 'Do you take team orders for 15 jerseys with names? Need a price.'],
    ['delivery', 'Can I pick up from your shop in Dhaka?'],
    ['stock', 'When will Argentina home come back in M?'],
    ['order', 'Please change my size from L to XL before shipping.'],
    ['print', 'Can I see a preview of the print before you send it?'],
  ];
  return texts.map(([topic, text], i) => ({
    id: `m${i + 1}`,
    createdAt: iso(daysAgo(now, i * 0.7 + r() * 0.5, r)),
    channel: pick(r, ['whatsapp', 'whatsapp', 'contact-form', 'messenger'] as const),
    name: `${pick(r, FIRST)} ${pick(r, LAST)}`,
    phone: phoneFor(r),
    topic,
    text,
    read: i > 3,
    replied: i > 5,
  }));
};

export const seedWishlist = (seed = 51): Record<string, number> => {
  const r = rng(seed);
  const out: Record<string, number> = {};
  for (const p of PRODUCTS) if (r() < 0.55) out[p.id] = 1 + Math.floor(Math.pow(r(), 2) * 60);
  return out;
};

export const seedSignIns = (now: Date): SignIn[] => [
  { at: iso(new Date(now.getTime() - 5 * 60e3)), device: 'Chrome on Windows', place: 'Dhaka, BD', ok: true },
  { at: iso(new Date(now.getTime() - 26 * 36e5)), device: 'Safari on iPhone', place: 'Dhaka, BD', ok: true },
  { at: iso(new Date(now.getTime() - 3 * 864e5)), device: 'Chrome on Android', place: 'Gazipur, BD', ok: true },
  { at: iso(new Date(now.getTime() - 4 * 864e5)), device: 'Unknown browser', place: 'Singapore', ok: false },
];
