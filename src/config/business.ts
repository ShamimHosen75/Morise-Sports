/**
 * Business configuration.
 *
 * ⚠️ Everything marked `placeholder: true` is DEMO DATA that the owner has not confirmed yet.
 * The UI shows a small "To be confirmed" tag wherever a placeholder value is displayed,
 * so nobody mistakes it for a real promise. Replace the values and flip the flags to go live.
 * See docs/OWNER_CONFIG.md for the full list.
 */

export const STORE = {
  name: 'Morise Sports',
  tagline: 'Born to Play. Built to Win.',
  slogan: 'Your Team. Your Game. Your Identity.',
  /** Shows the thin "preview store" banner and sample tags on prices. */
  catalogIsSample: true,
  currency: 'BDT',
  email: { value: 'hello@morisesports.com', placeholder: true },
  phone: { value: '01700-000000', placeholder: true },
  address: { value: 'Dhaka, Bangladesh', placeholder: true },
  hours: { value: 'Every day, 10 AM – 10 PM', placeholder: true },
  socials: {
    facebook: '',
    instagram: '',
    tiktok: '',
  },
};

/**
 * DUMMY number used until the owner gives the real one, so the WhatsApp flow works end to end.
 * ⚠️ Not a Morise Sports number. Replace it by setting VITE_WHATSAPP_NUMBER (digits with
 * country code, e.g. 8801XXXXXXXXX) or by editing this constant, before going live.
 */
export const DEMO_WHATSAPP_NUMBER = '8801700000000';

const envNumber = (import.meta.env.VITE_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');

/** WhatsApp business number, digits only with country code. The admin setting wins over the env var. */
export let WHATSAPP_NUMBER: string = envNumber || DEMO_WHATSAPP_NUMBER;

/** true while the dummy number is in use; the UI then tags WhatsApp actions "Demo number". */
export let WHATSAPP_IS_DEMO = WHATSAPP_NUMBER === DEMO_WHATSAPP_NUMBER;

export const setWhatsAppNumber = (raw: string) => {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('01')) digits = `88${digits}`;
  if (digits.length < 11) return;
  WHATSAPP_NUMBER = digits;
  WHATSAPP_IS_DEMO = digits === DEMO_WHATSAPP_NUMBER;
};

export interface DeliveryZone {
  id: string;
  label: string;
  fee: number;
  estimate: string;
  placeholder: boolean;
}

/** Delivery zones. Fees and estimates are placeholders until the owner confirms them. */
export const DELIVERY_ZONES: DeliveryZone[] = [
  { id: 'inside-dhaka', label: 'Inside Dhaka', fee: 70, estimate: '1–2 days', placeholder: true },
  { id: 'outside-dhaka', label: 'Outside Dhaka', fee: 130, estimate: '2–4 days', placeholder: true },
];

/** Districts charged the inside-Dhaka fee (set in the admin under Delivery). */
export const INSIDE_DHAKA_DISTRICTS: string[] = ['Dhaka'];

/** Free delivery from this subtotal, when the admin sets one. */
export const FREE_DELIVERY = { over: undefined as number | undefined };

/** Which zone a district falls in. */
export const zoneForDistrict = (district: string): DeliveryZone =>
  INSIDE_DHAKA_DISTRICTS.includes(district) ? DELIVERY_ZONES[0] : DELIVERY_ZONES[1];

/** Extra production time for printed jerseys (placeholder). */
export const CUSTOMIZATION_PROCESSING = { value: '+2 days', placeholder: true };

export const RETURNS = {
  placeholder: true,
  summary: 'Exchange for size within a set number of days if unworn with tags. Personalised jerseys can’t be returned unless faulty.',
};

export type PaymentMethodId = 'cod' | 'whatsapp' | 'bkash' | 'nagad';
export interface PaymentMethod { id: PaymentMethodId; label: string; description: string; sendTo?: string }

/** Checkout payment options. bKash and Nagad "Send money" are added when the owner turns them on in the admin. */
export const PAYMENT_METHODS: PaymentMethod[] = [
  { id: 'cod', label: 'Cash on Delivery', description: 'Pay the rider when your order arrives.' },
  { id: 'whatsapp', label: 'Order on WhatsApp', description: 'Send your order to us on WhatsApp and we confirm it there.' },
];
