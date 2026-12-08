/** Starting values for admin settings, taken from the shop's current config wherever it exists. */
import { DELIVERY_ZONES, RETURNS, STORE, CUSTOMIZATION_PROCESSING } from '../../../config/business';
import { HERO_PRODUCT_IDS } from '../../../data/catalog';
import { NAV } from '../../../data/collections';
import type {
  AutomationSettings, DeliverySettings, EditionInfo, IntegrationId, IntegrationState, MenuItem,
  NotificationSettings, SiteContent, SizeGuide, WhatsAppTemplates,
} from '../types';

export const defaultSiteContent = (nowIso: string): SiteContent => ({
  announcement: { text: 'Cash on Delivery all over Bangladesh · Name & number printing on most jerseys', visible: true, link: '/delivery' },
  header: { showSearch: true, showWishlist: true, showThemeToggle: true },
  home: {
    heroProductIds: [...HERO_PRODUCT_IDS],
    sections: [
      { id: 'hero', label: 'Stadium hero with 3D jersey', visible: true },
      { id: 'lookbook', label: 'Matchday lookbook', visible: true },
      { id: 'new-arrivals', label: 'New arrivals', visible: true },
      { id: 'teams', label: 'Shop by team', visible: true },
      { id: 'customizer', label: 'Name & number customizer', visible: true },
      { id: 'editions', label: 'Player vs Master vs Fan', visible: true },
      { id: 'trust', label: 'COD, delivery and returns', visible: true },
    ],
  },
  productCards: { showTeam: true, showEditionTag: true, show3dTag: true, showNewTag: true, quickAdd: true },
  about: { title: `About ${STORE.name}`, body: `${STORE.tagline} ${STORE.slogan} We bring club and national team jerseys to fans all over Bangladesh, with name and number printing and Cash on Delivery.` },
  contact: { intro: 'Questions about sizes, printing or your order? Message us on WhatsApp or send the form.', phone: STORE.phone.value, email: STORE.email.value, address: STORE.address.value, hours: STORE.hours.value },
  policies: {
    privacy: { title: 'Privacy Policy', body: 'We only use your name, phone and address to deliver your order and contact you about it.', updatedAt: nowIso },
    returns: { title: 'Returns & Exchanges', body: RETURNS.summary, updatedAt: nowIso },
    delivery: { title: 'Delivery Policy', body: `Inside Dhaka ${DELIVERY_ZONES[0].estimate}, outside Dhaka ${DELIVERY_ZONES[1].estimate}. Printed jerseys need ${CUSTOMIZATION_PROCESSING.value} extra.`, updatedAt: nowIso },
    terms: { title: 'Terms & Conditions', body: 'Prices are in BDT. Orders are confirmed by phone or WhatsApp before dispatch.', updatedAt: nowIso },
  },
  footer: { text: `© ${STORE.name}. ${STORE.tagline}` },
  socials: { facebook: STORE.socials.facebook, instagram: STORE.socials.instagram, tiktok: STORE.socials.tiktok, youtube: '', x: '' },
});

export const defaultMenu = (): MenuItem[] =>
  NAV.map((n, i) => ({
    id: `n${i}`,
    label: n.label,
    to: n.to,
    visible: true,
    children: ('children' in n && n.children ? n.children : []).map((c, j) => ({ id: `n${i}-${j}`, label: c.label, to: c.to, visible: true })),
  }));

export const defaultEditions = (): EditionInfo[] => [
  { id: 'player', label: 'Player Edition', fit: 'Slim athletic cut. Size up for a looser fit.', fabric: 'Ultra-light match fabric with heat-pressed logos.', care: 'Wash cold inside out. Do not iron logos.', fullSleeveFee: 100 },
  { id: 'master', label: 'Master Version', fit: 'Regular fit, true to size.', fabric: 'Premium fan-style fabric with stitched detailing.', care: 'Wash cold inside out.', fullSleeveFee: 100 },
  { id: 'fan', label: 'Fan Edition', fit: 'Relaxed regular fit for everyday wear.', fabric: 'Durable everyday polyester, embroidered or woven logos.', care: 'Machine wash cold.', fullSleeveFee: 100 },
  { id: 'kids', label: 'Kids', fit: 'Sized by age (4–13 years).', fabric: 'Soft, easy-care fabric.', care: 'Machine wash cold.', fullSleeveFee: 0 },
  { id: 'retro', label: 'Retro', fit: 'Regular fit.', fabric: 'Classic designs re-made in modern fabric.', care: 'Wash cold inside out.', fullSleeveFee: 100 },
  { id: 'training', label: 'Training', fit: 'Athletic fit.', fabric: 'Breathable training mesh.', care: 'Machine wash cold.', fullSleeveFee: 0 },
];

export const defaultSizeGuides = (): SizeGuide[] => [
  {
    id: 'adult-fan', name: 'Fan & Master jerseys', appliesTo: 'Fan Edition, Master Version, Retro', unit: 'inch', columns: ['Chest', 'Length'],
    rows: [{ size: 'S', values: ['36', '27'] }, { size: 'M', values: ['38', '28'] }, { size: 'L', values: ['40', '29'] }, { size: 'XL', values: ['42', '30'] }, { size: 'XXL', values: ['44', '31'] }],
    note: 'Measured flat around the chest. Sample values until the owner confirms supplier measurements.',
  },
  {
    id: 'adult-player', name: 'Player Edition', appliesTo: 'Player Edition / Player Version', unit: 'inch', columns: ['Chest', 'Length'],
    rows: [{ size: 'S', values: ['35', '26.5'] }, { size: 'M', values: ['37', '27.5'] }, { size: 'L', values: ['39', '28.5'] }, { size: 'XL', values: ['41', '29.5'] }, { size: 'XXL', values: ['43', '30.5'] }],
    note: 'Slim cut: most shoppers size up one.',
  },
  {
    id: 'kids', name: 'Kids', appliesTo: 'Kids jerseys and kits', unit: 'inch', columns: ['Age', 'Chest', 'Length'],
    rows: [{ size: '4–5Y', values: ['4–5', '26', '18'] }, { size: '6–7Y', values: ['6–7', '28', '19.5'] }, { size: '8–9Y', values: ['8–9', '30', '21'] }, { size: '10–11Y', values: ['10–11', '32', '22.5'] }, { size: '12–13Y', values: ['12–13', '34', '24'] }],
  },
];

export const defaultDelivery = (): DeliverySettings => ({
  zones: DELIVERY_ZONES.map((z) => ({ id: z.id as 'inside-dhaka' | 'outside-dhaka', label: z.label, fee: z.fee, estimate: z.estimate })),
  insideDhakaDistricts: ['Dhaka'],
  printExtraDays: 2,
  freeDeliveryOver: undefined,
  codEverywhere: true,
});

export const defaultNotifications = (): NotificationSettings => ({
  teamNumbers: [],
  email: '',
  events: { newOrder: true, printReady: true, lowStock: true, newMessage: true, riskFlag: true, returnRequest: false },
});

export const defaultAutomations = (): AutomationSettings => ({
  whatsappOn: { placed: false, confirmed: false, printing: false, shipped: false, delivered: false, cancelled: false },
  metaPurchase: true,
  aiReplies: false,
});

export const defaultTemplates = (): WhatsAppTemplates => ({
  placed: 'Hi {name}, we got your order {order} ({total}). We will call or message you to confirm it soon. – Morise Sports',
  confirmed: 'Hi {name}, your order {order} is confirmed. Total {total}, Cash on Delivery. Delivery in {estimate}.',
  printProof: 'Hi {name}, here is the print for order {order}: {print}. Reply OK to print, or tell us what to change.',
  shipped: 'Hi {name}, order {order} is on the way with Steadfast. Tracking: {tracking}. Please keep {cod} ready.',
  delivered: 'Hi {name}, order {order} was delivered. Enjoy the jersey! Send us a photo wearing it 🙌',
  cancelled: 'Hi {name}, order {order} was cancelled. Message us if this was a mistake.',
});

const blank = (id: IntegrationId, extra: Partial<IntegrationState> = {}): IntegrationState => ({ id, mode: 'test', fields: {}, secrets: {}, options: {}, ...extra });

export const defaultIntegrations = (nowIso: string): Record<IntegrationId, IntegrationState> => ({
  bkash: blank('bkash'),
  nagad: blank('nagad'),
  sslcommerz: blank('sslcommerz'),
  whatsapp: blank('whatsapp'),
  'meta-pixel': blank('meta-pixel', { options: { serverPurchases: true } }),
  'meta-ads': blank('meta-ads'),
  'meta-leads': blank('meta-leads'),
  ai: blank('ai', { fields: { model: 'claude-sonnet-5-5' }, options: { descriptions: true, replies: true } }),
  ga4: blank('ga4'),
  steadfast: blank('steadfast', { secrets: { apiKey: true, secretKey: true }, options: { booking: true }, lastCheck: { ok: true, at: nowIso, message: 'Keys work (test mode). Balance ৳0.' } }),
  webhooks: blank('webhooks', { lastCheck: { ok: true, at: nowIso, message: 'The API is on. No webhooks yet.' } }),
});
