import type { OrderStatus, PaymentMethod, PrintStage } from './services/types';

const dt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
const d = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric' });

/** "8 Dec, 2:41 pm" in Bangladesh time. */
export const when = (iso: string) => dt.format(new Date(iso)).replace(' at ', ', ');
export const day = (iso: string) => d.format(new Date(iso));

export const ago = (iso: string, now = Date.now()) => {
  const m = Math.round((now - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  requested: 'To confirm', confirmed: 'Confirmed', printing: 'Printing', packed: 'Packed',
  shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', returned: 'Returned',
};
export const STATUS_TONE: Record<OrderStatus, Tone> = {
  requested: 'warn', confirmed: 'info', printing: 'brand', packed: 'info', shipped: 'info', delivered: 'ok', cancelled: 'bad', returned: 'muted',
};
export const PRINT_LABEL: Record<PrintStage, string> = { todo: 'To print', printing: 'Printing', qc: 'Quality check', done: 'Done' };
export const PAYMENT_LABEL: Record<PaymentMethod, string> = { cod: 'Cash on Delivery', whatsapp: 'Agreed on WhatsApp', bkash: 'bKash', nagad: 'Nagad' };

export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'brand' | 'muted';

/** Greeting by the hour in Dhaka. */
export const greeting = (now = new Date()) => {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: 'numeric', hour12: false }).format(now));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

/** Fill {placeholders} in a WhatsApp template. */
export const fillTemplate = (t: string, vars: Record<string, string>) => t.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);

export const downloadCsv = (name: string, rows: (string | number)[][]) => {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};
