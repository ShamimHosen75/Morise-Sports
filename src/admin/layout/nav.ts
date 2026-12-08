import {
  BarChart3, Bell, Bot, Brush, CreditCard, FileText, Gauge, Heart, Inbox, KeyRound, LayoutDashboard, LayoutTemplate,
  Megaphone, MessageCircle, Package, Palette, Plug, Printer, Radar, Send, Settings, Shirt, ShieldCheck, Truck, UserPlus, Users, Webhook,
  type LucideIcon,
} from 'lucide-react';

export interface NavLeaf { label: string; to: string; badge?: string; children?: NavLeaf[] }
export interface NavGroup { label: string; icon: LucideIcon; to?: string; children?: NavLeaf[] }

/** Main sidebar. Mirrors the reference admin's sections, adapted to a jersey shop. */
export const NAV: NavGroup[] = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin' },
  {
    label: 'Storefront editor', icon: LayoutTemplate, children: [
      { label: 'All pages', to: '/admin/site' },
      { label: 'Header & announcement', to: '/admin/site/header' },
      { label: 'Home page', to: '/admin/site/home' },
      { label: 'Product cards', to: '/admin/site/cards' },
      { label: 'About', to: '/admin/site/about' },
      { label: 'Contact', to: '/admin/site/contact' },
      { label: 'Privacy Policy', to: '/admin/site/policy/privacy' },
      { label: 'Returns Policy', to: '/admin/site/policy/returns' },
      { label: 'Delivery Policy', to: '/admin/site/policy/delivery' },
      { label: 'Terms', to: '/admin/site/policy/terms' },
      { label: 'Footer & social links', to: '/admin/site/footer' },
    ],
  },
  {
    label: 'Catalogue', icon: Shirt, children: [
      { label: 'All products', to: '/admin/products' },
      { label: 'Add product', to: '/admin/products/new' },
      { label: 'Collections & menu', to: '/admin/collections' },
      { label: 'Editions & fabrics', to: '/admin/editions' },
      { label: 'Size guides', to: '/admin/size-guides' },
      { label: 'Inventory', to: '/admin/inventory' },
      { label: 'Media library', to: '/admin/media' },
    ],
  },
  {
    label: 'Sales & delivery', icon: Truck, children: [
      { label: 'Orders', to: '/admin/orders' },
      { label: 'Print queue', to: '/admin/print', badge: 'Jersey' },
      { label: 'Checkout leads', to: '/admin/leads' },
      { label: 'Risk review', to: '/admin/risk' },
      { label: 'Returns & exchanges', to: '/admin/returns' },
      { label: 'Coupons', to: '/admin/coupons' },
      { label: 'Delivery zones', to: '/admin/delivery' },
    ],
  },
  {
    label: 'Customers', icon: Users, children: [
      { label: 'All customers', to: '/admin/customers' },
      { label: 'Messages', to: '/admin/messages' },
      { label: 'Wishlist demand', to: '/admin/wishlist' },
    ],
  },
  { label: 'Settings', icon: Settings, to: '/admin/settings' },
];

/** Settings has its own inner menu, like the reference. */
export const SETTINGS_NAV: { heading?: string; items: { label: string; to: string; icon: LucideIcon; badge?: string }[] }[] = [
  {
    items: [
      { label: 'Overview', to: '/admin/settings', icon: Gauge },
      { label: 'Appearance', to: '/admin/settings/appearance', icon: Palette },
      { label: 'Login security', to: '/admin/settings/security', icon: ShieldCheck },
      { label: 'Notifications', to: '/admin/settings/notifications', icon: Bell },
    ],
  },
  {
    heading: 'Marketing',
    items: [
      { label: 'Social overview', to: '/admin/marketing/social', icon: Radar },
      { label: 'Campaigns', to: '/admin/marketing/campaigns', icon: Megaphone },
      { label: 'Meta Ads', to: '/admin/marketing/meta-ads', icon: BarChart3 },
      { label: 'Meta Leads', to: '/admin/marketing/meta-leads', icon: UserPlus },
      { label: 'WhatsApp', to: '/admin/marketing/whatsapp', icon: MessageCircle, badge: 'Core' },
      { label: 'Automations', to: '/admin/marketing/automations', icon: Send },
    ],
  },
  {
    heading: 'Integrations',
    items: [
      { label: 'Integrations', to: '/admin/integrations', icon: Plug },
      { label: 'Payment gateways', to: '/admin/integrations/payments', icon: CreditCard },
      { label: 'AI automation', to: '/admin/integrations/ai', icon: Bot },
      { label: 'Meta Pixel', to: '/admin/integrations/meta-pixel', icon: Radar },
      { label: 'Google Analytics 4', to: '/admin/integrations/ga4', icon: BarChart3 },
      { label: 'Steadfast courier', to: '/admin/integrations/courier', icon: Truck },
      { label: 'API & Webhooks', to: '/admin/integrations/webhooks', icon: Webhook },
    ],
  },
];

/** Icons reused on hub pages. */
export const ICONS = { Brush, FileText, Heart, Inbox, KeyRound, Package, Printer };
