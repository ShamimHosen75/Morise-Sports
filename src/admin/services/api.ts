/** The contract every admin data source implements. Pages use only this. */
import type {
  AdminOrder, AdminPrefs, AdminProduct, ApiKey, AutomationSettings, Campaign, CheckoutLead, Coupon, CourierBooking, Customer,
  DashboardStats, DeliverySettings, EditionInfo, InboxMessage, IntegrationId, IntegrationState, LeadStatus, MenuItem,
  NotificationSettings, OrderStatus, PrintStage, ProductPatch, ReturnRequest, ReturnStatus, RiskFlag, SignIn, SiteContent,
  SizeGuide, StockMap, WebhookEndpoint, WhatsAppTemplates,
} from './types';
import type { PublicSettings } from '../../lib/shopData';

export interface OrderQuery {
  status?: OrderStatus | 'all';
  search?: string;
  zone?: 'inside-dhaka' | 'outside-dhaka' | 'all';
  printOnly?: boolean;
}

export interface AdminApi {
  /** 'mock' shows the Sample data badge. */
  source: 'mock' | 'remote';
  dashboard(): Promise<DashboardStats>;

  orders: {
    list(q?: OrderQuery): Promise<AdminOrder[]>;
    get(id: string): Promise<AdminOrder | undefined>;
    setStatus(id: string, status: OrderStatus, note?: string): Promise<AdminOrder>;
    setPrintStage(id: string, lineIndex: number, stage: PrintStage): Promise<AdminOrder>;
    addNote(id: string, note: string): Promise<AdminOrder>;
    bookCourier(id: string): Promise<CourierBooking>;
  };
  risk: { list(): Promise<{ order: AdminOrder; flag: RiskFlag }[]> };
  leads: { list(): Promise<CheckoutLead[]>; setStatus(id: string, s: LeadStatus): Promise<void> };
  returns: { list(): Promise<ReturnRequest[]>; setStatus(id: string, s: ReturnStatus): Promise<void> };
  coupons: { list(): Promise<Coupon[]>; save(c: Coupon): Promise<void>; remove(id: string): Promise<void> };
  delivery: { get(): Promise<DeliverySettings>; save(d: DeliverySettings): Promise<void> };

  products: {
    list(): Promise<AdminProduct[]>;
    get(id: string): Promise<AdminProduct | undefined>;
    update(id: string, patch: ProductPatch): Promise<AdminProduct>;
    create(p: Omit<AdminProduct, 'id'>): Promise<AdminProduct>;
    /** Products added in the admin are removed; catalogue products are hidden from the admin list. */
    remove(id: string): Promise<void>;
  };
  stock: { get(): Promise<StockMap>; set(productId: string, size: string, qty: number): Promise<void> };
  menu: { get(): Promise<MenuItem[]>; save(m: MenuItem[]): Promise<void> };
  editions: { list(): Promise<EditionInfo[]>; save(e: EditionInfo[]): Promise<void> };
  sizeGuides: { list(): Promise<SizeGuide[]>; save(g: SizeGuide[]): Promise<void> };

  customers: { list(): Promise<Customer[]>; get(phone: string): Promise<{ customer: Customer; orders: AdminOrder[] } | undefined> };
  messages: { list(): Promise<InboxMessage[]>; markRead(id: string): Promise<void>; markReplied(id: string): Promise<void> };
  wishlist: { counts(): Promise<Record<string, number>> };

  site: { get(): Promise<SiteContent>; save(s: SiteContent): Promise<void> };

  campaigns: { list(): Promise<Campaign[]>; save(c: Campaign): Promise<void>; remove(id: string): Promise<void> };
  integrations: {
    all(): Promise<Record<IntegrationId, IntegrationState>>;
    save(s: IntegrationState, secrets?: Record<string, string>): Promise<IntegrationState>;
    check(id: IntegrationId): Promise<IntegrationState>;
  };
  webhooks: {
    list(): Promise<WebhookEndpoint[]>; add(e: Omit<WebhookEndpoint, 'id' | 'createdAt'>): Promise<void>; remove(id: string): Promise<void>;
    keys(): Promise<ApiKey[]>; makeKey(name: string, scopes: ApiKey['scopes']): Promise<{ key: ApiKey; secret: string }>;
  };
  notifications: { get(): Promise<NotificationSettings>; save(n: NotificationSettings): Promise<void> };
  automations: { get(): Promise<AutomationSettings>; save(a: AutomationSettings): Promise<void> };
  templates: { get(): Promise<WhatsAppTemplates>; save(t: WhatsAppTemplates): Promise<void> };
  security: { signIns(): Promise<SignIn[]> };
  /** Claude, through the saved key (server side). Throws when AI isn't connected. */
  ai: { write(kind: 'description' | 'reply', context: string): Promise<string> };
  /** Values the shop reads: order WhatsApp number, bKash/Nagad "Send money" numbers, Pixel and GA4 ids. */
  publicSettings: { get(): Promise<PublicSettings>; save(p: PublicSettings): Promise<void> };
  /** Product photo storage. `upload` returns the public address of the file. */
  media: { canUpload: boolean; upload(file: File): Promise<string> };
  prefs: { get(): AdminPrefs; save(p: AdminPrefs): void };

  resetSampleData(): Promise<void>;
}
