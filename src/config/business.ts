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
  phone: { value: '', placeholder: true },
  address: { value: 'Dhaka, Bangladesh', placeholder: true },
  hours: { value: 'Every day, 10 AM – 10 PM', placeholder: true },
  socials: {
    facebook: '',
    instagram: '',
    tiktok: '',
  },
};

/**
 * WhatsApp business number, digits only with country code (e.g. 8801XXXXXXXXX).
 * Set VITE_WHATSAPP_NUMBER in the environment. Empty means "not configured":
 * the Open WhatsApp button is disabled and customers can still copy their order.
 */
export const WHATSAPP_NUMBER: string = (import.meta.env.VITE_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');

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

/** Which zone a district falls in. Only Dhaka district is "inside Dhaka" for now. */
export const zoneForDistrict = (district: string): DeliveryZone =>
  district === 'Dhaka' ? DELIVERY_ZONES[0] : DELIVERY_ZONES[1];

/** Extra production time for printed jerseys (placeholder). */
export const CUSTOMIZATION_PROCESSING = { value: '+2 days', placeholder: true };

export const RETURNS = {
  placeholder: true,
  summary: 'Exchange for size within a set number of days if unworn with tags. Personalised jerseys can’t be returned unless faulty.',
};

export const PAYMENT_METHODS = [
  { id: 'cod', label: 'Cash on Delivery', description: 'Pay the rider when your order arrives.' },
  { id: 'whatsapp', label: 'Order on WhatsApp', description: 'Send your order to us on WhatsApp and we confirm it there.' },
] as const;
export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]['id'];
