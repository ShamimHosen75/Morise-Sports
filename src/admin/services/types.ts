/**
 * Admin data types. Pages only ever talk to `adminApi` (services/index.ts) with these types,
 * so swapping the localStorage mock for a real backend later doesn't touch any page.
 */
import type { Customization, Edition, KitType, Sleeve, SizeOption, Sport } from '../../types';

export type OrderStatus = 'requested' | 'confirmed' | 'printing' | 'packed' | 'shipped' | 'delivered' | 'cancelled' | 'returned';
export type PrintStage = 'todo' | 'printing' | 'qc' | 'done';
export type PaymentMethod = 'cod' | 'whatsapp' | 'bkash' | 'nagad';
export type ZoneId = 'inside-dhaka' | 'outside-dhaka';

export interface OrderCustomer {
  name: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  address: string;
}

export interface AdminOrderLine {
  productId: string;
  name: string;
  team?: string;
  size: string;
  sleeve?: Sleeve;
  qty: number;
  unitPrice: number;
  customization?: Customization;
  customizationFee: number;
  /** Only set on lines with a name, number or badge to print. */
  printStage?: PrintStage;
}

export interface CourierBooking {
  provider: 'steadfast' | 'pathao' | 'redx';
  consignmentId: string;
  trackingCode: string;
  bookedAt: string;
  codAmount: number;
  test: boolean;
}

export interface OrderEvent {
  at: string;
  status: OrderStatus;
  note?: string;
}

export interface AdminOrder {
  id: string;
  /** Short number shown to staff and customers, e.g. MS-1042. */
  number: string;
  createdAt: string;
  status: OrderStatus;
  customer: OrderCustomer;
  lines: AdminOrderLine[];
  zone: ZoneId;
  deliveryFee: number;
  payment: PaymentMethod;
  subtotal: number;
  discount: number;
  total: number;
  couponCode?: string;
  campaign?: string;
  notes?: string;
  /** bKash / Nagad Send money transaction ID typed by the customer. */
  trxId?: string;
  email?: string;
  landmark?: string;
  /** Set when an online payment went through. */
  paid?: { provider: string; amount: number; reference: string; at: string };
  courier?: CourierBooking;
  history: OrderEvent[];
}

export type RiskReason = 'past-cancels' | 'invalid-phone' | 'high-cod' | 'short-address' | 'duplicate';
export interface RiskFlag {
  orderId: string;
  reasons: RiskReason[];
  score: number;
}

export interface Customer {
  phone: string;
  name: string;
  district: string;
  division: string;
  orders: number;
  delivered: number;
  cancelled: number;
  spent: number;
  firstOrderAt: string;
  lastOrderAt: string;
  favouriteTeam?: string;
}

export type LeadStatus = 'new' | 'contacted' | 'converted' | 'lost';
export interface CheckoutLead {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  district: string;
  items: { productId: string; name: string; size: string; qty: number; price: number }[];
  value: number;
  status: LeadStatus;
}

export type ReturnType = 'exchange' | 'refund';
export type ReturnStatus = 'requested' | 'approved' | 'received' | 'resolved' | 'rejected';
export interface ReturnRequest {
  id: string;
  orderId: string;
  orderNumber: string;
  createdAt: string;
  customer: string;
  phone: string;
  productName: string;
  size: string;
  newSize?: string;
  personalised: boolean;
  type: ReturnType;
  reason: 'too-small' | 'too-large' | 'wrong-item' | 'print-fault' | 'defect' | 'changed-mind';
  status: ReturnStatus;
}

export interface Coupon {
  id: string;
  code: string;
  kind: 'percent' | 'fixed' | 'free-delivery';
  value: number;
  minOrder: number;
  uses: number;
  limit?: number;
  startsAt?: string;
  endsAt: string;
  active: boolean;
  note?: string;
}

export interface Campaign {
  id: string;
  name: string;
  channel: 'facebook' | 'instagram' | 'tiktok' | 'whatsapp' | 'youtube' | 'other';
  tag: string;
  landing: string;
  coupon?: string;
  budget?: number;
  startsAt?: string;
  endsAt?: string;
  running: boolean;
  notes?: string;
}

export interface InboxMessage {
  id: string;
  createdAt: string;
  channel: 'whatsapp' | 'contact-form' | 'messenger';
  name: string;
  phone?: string;
  topic: 'size' | 'delivery' | 'print' | 'stock' | 'order' | 'other';
  text: string;
  read: boolean;
  replied: boolean;
}

/** Stock per size, keyed by product id then size label. */
export type StockMap = Record<string, Record<string, number>>;

export type ProductStatus = 'active' | 'draft' | 'hidden';
export interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  type: string;
  sport: Sport;
  team?: string;
  league?: string;
  edition?: Edition;
  kit?: KitType;
  season?: string;
  price: number;
  regularPrice?: number;
  priceToConfirm: boolean;
  sizes: SizeOption[];
  sleeves: Sleeve[];
  fullSleeveFee?: number;
  customizable: boolean;
  has3D: boolean;
  isNew: boolean;
  photo?: string;
  gallery: string[];
  variantGroup?: string;
  description: string;
  status: ProductStatus;
  /** true for products added in the admin (not in the code catalogue). */
  createdInAdmin?: boolean;
}

export type ProductPatch = Partial<Omit<AdminProduct, 'id'>>;

export interface EditionInfo {
  id: Edition;
  label: string;
  fit: string;
  fabric: string;
  care: string;
  fullSleeveFee: number;
}

export interface SizeGuide {
  id: string;
  name: string;
  appliesTo: string;
  unit: 'inch' | 'cm';
  columns: string[];
  rows: { size: string; values: string[] }[];
  note?: string;
}

export interface MenuItem {
  id: string;
  label: string;
  to: string;
  visible: boolean;
  children: { id: string; label: string; to: string; visible: boolean }[];
}

export interface DeliverySettings {
  zones: { id: ZoneId; label: string; fee: number; estimate: string }[];
  insideDhakaDistricts: string[];
  printExtraDays: number;
  freeDeliveryOver?: number;
  codEverywhere: boolean;
}

export interface SiteContent {
  announcement: { text: string; visible: boolean; link?: string };
  header: { showSearch: boolean; showWishlist: boolean; showThemeToggle: boolean };
  home: { heroProductIds: string[]; sections: { id: string; label: string; visible: boolean }[] };
  productCards: { showTeam: boolean; showEditionTag: boolean; show3dTag: boolean; showNewTag: boolean; quickAdd: boolean };
  about: { title: string; body: string };
  contact: { intro: string; phone: string; email: string; address: string; hours: string };
  policies: Record<'privacy' | 'returns' | 'delivery' | 'terms', { title: string; body: string; updatedAt: string }>;
  footer: { text: string };
  socials: Record<'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'x', string>;
}

export type IntegrationId =
  | 'bkash' | 'nagad' | 'sslcommerz'
  | 'whatsapp'
  | 'meta-pixel' | 'meta-ads' | 'meta-leads'
  | 'ai'
  | 'ga4'
  | 'steadfast'
  | 'webhooks';

export interface IntegrationState {
  id: IntegrationId;
  mode: 'test' | 'live';
  /** Plain settings (ids, numbers). */
  fields: Record<string, string>;
  /** Which secrets are saved. Secret values never come back to the browser. */
  secrets: Record<string, boolean>;
  options: Record<string, boolean>;
  lastCheck?: { ok: boolean; at: string; message: string };
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  description?: string;
  events: string[];
  createdAt: string;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: { orders: boolean; products: boolean };
  createdAt: string;
}

export interface NotificationSettings {
  teamNumbers: string[];
  email: string;
  events: Record<'newOrder' | 'printReady' | 'lowStock' | 'newMessage' | 'riskFlag' | 'returnRequest', boolean>;
}

export interface AutomationSettings {
  whatsappOn: Record<'placed' | 'confirmed' | 'printing' | 'shipped' | 'delivered' | 'cancelled', boolean>;
  metaPurchase: boolean;
  aiReplies: boolean;
}

export interface WhatsAppTemplates {
  placed: string;
  confirmed: string;
  printProof: string;
  shipped: string;
  delivered: string;
  cancelled: string;
}

export interface AdminPrefs {
  sidebar: 'full' | 'icons';
  textSize: 'standard' | 'larger';
}

export interface SignIn {
  at: string;
  device: string;
  place: string;
  ok: boolean;
}

export interface DashboardStats {
  activeProducts: number;
  draftProducts: number;
  lowStockSizes: number;
  soldOutSizes: number;
  ordersAllTime: number;
  salesToday: number;
  confirmedToday: number;
  placedToday: number;
  sales30: number;
  orders30: number;
  piecesInStock: number;
  stockValue: number;
  toConfirm: number;
  flagged: number;
  printWaiting: number;
  salesByDay: { date: string; total: number; orders: number }[];
  byLeague: { label: string; total: number; pieces: number }[];
  byEdition: { label: string; total: number; pieces: number }[];
  topTeams: { label: string; pieces: number }[];
  sizeDemand: { size: string; half: number; full: number }[];
  topDistricts: { label: string; orders: number }[];
  zoneSplit: { inside: number; outside: number };
  printShare: number;
}
