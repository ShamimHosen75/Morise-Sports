import { WHATSAPP_NUMBER } from '../config/business';
import { EDITION_LABEL, teamBySlug } from '../data/catalog';
import type { CartLine, Product } from '../types';
import { cartTotals, lineTotal } from './cart';
import { taka } from './format';

export interface OrderCustomer {
  name: string;
  phone: string;
  email?: string;
  division: string;
  district: string;
  area: string;
  address: string;
  landmark?: string;
  notes?: string;
}

export interface OrderDraft {
  customer: OrderCustomer;
  lines: Array<{ line: CartLine; product: Product }>;
  deliveryLabel: string;
  deliveryFee: number;
  paymentLabel: string;
  /** Set when the order was saved to the database. */
  orderNumber?: string;
  discount?: number;
}

const SLEEVE = { half: 'Half sleeve', full: 'Full sleeve' } as const;

/** Builds the order message from actual cart state (brief §37). */
export const buildOrderMessage = (o: OrderDraft): string => {
  const c = o.customer;
  const totals = cartTotals(o.lines.map((x) => x.line));
  const out: string[] = [
    'Hello Morise Sports!',
    o.orderNumber ? `I just placed order ${o.orderNumber} on the website.` : 'I would like to place the following order.',
    '',
    `Customer Name: ${c.name}`,
    `Phone: ${c.phone}`,
    ...(c.email ? [`Email: ${c.email}`] : []),
    `Delivery Address: ${[c.address, c.area, c.district, c.division].filter(Boolean).join(', ')}`,
    ...(c.landmark ? [`Landmark: ${c.landmark}`] : []),
    '',
    'ORDER DETAILS',
  ];
  o.lines.forEach(({ line, product }, i) => {
    const team = teamBySlug(product.team)?.name;
    out.push('');
    out.push(`${i + 1}. Product: ${product.name}`);
    if (team) out.push(`Team: ${team}`);
    if (product.edition) out.push(`Edition: ${EDITION_LABEL[product.edition]}`);
    out.push(`Size: ${line.size}`);
    if (line.sleeve) out.push(`Sleeve: ${SLEEVE[line.sleeve]}`);
    const cz = line.customization;
    if (cz?.name) out.push(`Custom Name: ${cz.name}`);
    if (cz?.number) out.push(`Custom Number: ${cz.number}`);
    if (cz && (cz.name || cz.number)) out.push(`Print: ${cz.font} font, ${cz.color}`);
    if (cz?.badge) out.push(`Badge: ${cz.badge}`);
    if (line.kitGroup) out.push('Part of: Matchday Kit');
    out.push(`Quantity: ${line.qty}`);
    out.push(`Unit Price: ${taka(line.unitPrice)}`);
    if (line.customizationFee) out.push(`Customization Fee: ${taka(line.customizationFee)} each`);
    out.push(`Line Total: ${taka(lineTotal(line))}`);
  });
  out.push(
    '',
    `Subtotal: ${taka(totals.subtotal)}`,
    ...(o.discount ? [`Discount: -${taka(o.discount)}`] : []),
    `Delivery Charge (${o.deliveryLabel}): ${taka(o.deliveryFee)}`,
    `${o.orderNumber ? 'Total' : 'Estimated Total'}: ${taka(totals.subtotal - (o.discount ?? 0) + o.deliveryFee)}`,
    `Payment Method: ${o.paymentLabel}`,
  );
  if (c.notes) out.push(`Notes: ${c.notes}`);
  out.push('', 'Please confirm my order and delivery availability.', 'Thank you!');
  return out.join('\n');
};

/** Product-page quick question (no customer details). */
export const buildProductMessage = (p: Product, size: string, sleeve?: string): string =>
  [
    'Hello Morise Sports!',
    `I'm interested in: ${p.name}`,
    `Size: ${size || 'not chosen yet'}`,
    ...(sleeve ? [`Sleeve: ${sleeve}`] : []),
    `Listed price: ${taka(p.price)}`,
    'Is it available?',
  ].join('\n');

export const whatsappUrl = (text: string, number = WHATSAPP_NUMBER): string | null =>
  number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null;
