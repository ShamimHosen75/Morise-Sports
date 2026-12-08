/**
 * Meta Pixel and Google Analytics 4, switched on by the IDs saved in the admin (Integrations).
 * Nothing loads until an ID is set. `track` is safe to call either way.
 */
import { SHOP } from './shopData';

type Params = Record<string, unknown>;
type Fbq = ((...a: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
declare global { interface Window { fbq?: Fbq; _fbq?: Fbq; dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void } }

let pixel = false;
let ga = false;

const addScript = (src: string) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };

const startPixel = (id: string) => {
  const f: Fbq = function (...a: unknown[]) { if (f.callMethod) f.callMethod(...a); else f.queue!.push(a); } as Fbq;
  f.queue = []; f.loaded = true; f.version = '2.0'; f.push = f;
  window.fbq = f; window._fbq = f;
  addScript('https://connect.facebook.net/en_US/fbevents.js');
  f('init', id);
  pixel = true;
};

const startGa = (id: string) => {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function (...a: unknown[]) { window.dataLayer!.push(a); };
  window.gtag('js', new Date());
  window.gtag('config', id, { send_page_view: false });
  addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`);
  ga = true;
};

const pageView = () => {
  if (pixel) window.fbq!('track', 'PageView');
  if (ga) window.gtag!('event', 'page_view', { page_location: location.href, page_title: document.title });
};

export const startTracking = () => {
  const { pixelId, ga4Id } = SHOP.public;
  if (pixelId && /^\d{6,20}$/.test(pixelId)) startPixel(pixelId);
  if (ga4Id && /^G-[A-Z0-9]+$/i.test(ga4Id)) startGa(ga4Id);
  if (!pixel && !ga) return;
  pageView();
  let last = location.pathname;
  const onNav = () => { if (location.pathname !== last) { last = location.pathname; setTimeout(pageView, 50); } };
  for (const m of ['pushState', 'replaceState'] as const) {
    const orig = history[m].bind(history);
    history[m] = (...a: Parameters<History['pushState']>) => { orig(...a); onNav(); };
  }
  window.addEventListener('popstate', onNav);
};

const META: Record<string, string> = {
  view_item: 'ViewContent', add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', customize_jersey: 'CustomizeProduct', whatsapp_order: 'Contact', place_order: 'Lead',
};

/** One call for both: GA4 event names, mapped to the matching Meta standard event. */
export const track = (event: keyof typeof META, params: { value?: number; currency?: string; ids?: string[]; name?: string; orderNumber?: string } = {}) => {
  const value = params.value, currency = 'BDT';
  if (pixel) {
    const p: Params = { currency, value, content_ids: params.ids, content_type: 'product', content_name: params.name };
    window.fbq!('track', META[event], p, params.orderNumber ? { eventID: params.orderNumber } : undefined);
  }
  if (ga) window.gtag!('event', event, { currency, value, transaction_id: params.orderNumber, items: params.ids?.map((id) => ({ item_id: id })) });
};
