import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import './admin.css';
import { Toasts } from '../components/ui/Toasts';
import { AdminShell } from './layout/AdminShell';
import { Gate } from './layout/Gate';
import { SettingsLayout } from './layout/SettingsLayout';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/orders/OrdersPage';
import { OrderDetailPage } from './pages/orders/OrderDetailPage';
import { PrintQueuePage } from './pages/sales/PrintQueuePage';
import { LeadsPage } from './pages/sales/LeadsPage';
import { RiskPage } from './pages/sales/RiskPage';
import { ReturnsPage } from './pages/sales/ReturnsPage';
import { CouponsPage } from './pages/sales/CouponsPage';
import { DeliveryPage } from './pages/sales/DeliveryPage';
import { ProductsPage } from './pages/catalog/ProductsPage';
import { ProductEditPage } from './pages/catalog/ProductEditPage';
import { CollectionsPage } from './pages/catalog/CollectionsPage';
import { EditionsPage } from './pages/catalog/EditionsPage';
import { SizeGuidesPage } from './pages/catalog/SizeGuidesPage';
import { InventoryPage } from './pages/catalog/InventoryPage';
import { MediaPage } from './pages/catalog/MediaPage';
import { AboutEditor, AllPages, ContactEditor, FooterEditor, HeaderEditor, HomeEditor, PolicyEditor, ProductCardsEditor } from './pages/site/SitePages';
import { CustomersPage } from './pages/customers/CustomersPage';
import { CustomerDetailPage } from './pages/customers/CustomerDetailPage';
import { MessagesPage } from './pages/customers/MessagesPage';
import { WishlistPage } from './pages/customers/WishlistPage';
import { AppearancePage, NotificationsPage, SecurityPage, SettingsOverview } from './pages/settings/SettingsPages';
import { AutomationsPage, CampaignsPage, MetaAdsPage, MetaLeadsPage, SocialPage, WhatsAppPage } from './pages/marketing/MarketingPages';
import { AiPage, CourierPage, Ga4Page, IntegrationsHub, MetaPixelPage, PaymentsPage, WebhooksPage } from './pages/integrations/IntegrationPages';
import { NotFoundAdmin } from './pages/NotFoundAdmin';

/** Keeps the admin out of search engines (it is never linked from the shop). */
const useNoIndex = () => {
  useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex, nofollow';
    document.head.appendChild(m);
    const prevTitle = document.title;
    document.title = 'Admin · Morise Sports';
    return () => { m.remove(); document.title = prevTitle; };
  }, []);
};

export default function AdminApp() {
  useNoIndex();
  return (
    <Gate>
      <Routes>
        <Route element={<AdminShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="site" element={<AllPages />} />
          <Route path="site/header" element={<HeaderEditor />} />
          <Route path="site/home" element={<HomeEditor />} />
          <Route path="site/cards" element={<ProductCardsEditor />} />
          <Route path="site/about" element={<AboutEditor />} />
          <Route path="site/contact" element={<ContactEditor />} />
          <Route path="site/policy/:policy" element={<PolicyEditor />} />
          <Route path="site/footer" element={<FooterEditor />} />

          <Route path="products" element={<ProductsPage />} />
          <Route path="products/new" element={<ProductEditPage />} />
          <Route path="products/:id" element={<ProductEditPage />} />
          <Route path="collections" element={<CollectionsPage />} />
          <Route path="editions" element={<EditionsPage />} />
          <Route path="size-guides" element={<SizeGuidesPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="media" element={<MediaPage />} />

          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderDetailPage />} />
          <Route path="print" element={<PrintQueuePage />} />
          <Route path="leads" element={<LeadsPage />} />
          <Route path="risk" element={<RiskPage />} />
          <Route path="returns" element={<ReturnsPage />} />
          <Route path="coupons" element={<CouponsPage />} />
          <Route path="delivery" element={<DeliveryPage />} />

          <Route path="customers" element={<CustomersPage />} />
          <Route path="customers/:phone" element={<CustomerDetailPage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="wishlist" element={<WishlistPage />} />

          <Route element={<SettingsLayout />}>
            <Route path="settings" element={<SettingsOverview />} />
            <Route path="settings/appearance" element={<AppearancePage />} />
            <Route path="settings/security" element={<SecurityPage />} />
            <Route path="settings/notifications" element={<NotificationsPage />} />
            <Route path="marketing/social" element={<SocialPage />} />
            <Route path="marketing/campaigns" element={<CampaignsPage />} />
            <Route path="marketing/meta-ads" element={<MetaAdsPage />} />
            <Route path="marketing/meta-leads" element={<MetaLeadsPage />} />
            <Route path="marketing/whatsapp" element={<WhatsAppPage />} />
            <Route path="marketing/automations" element={<AutomationsPage />} />
            <Route path="integrations" element={<IntegrationsHub />} />
            <Route path="integrations/payments" element={<PaymentsPage />} />
            <Route path="integrations/ai" element={<AiPage />} />
            <Route path="integrations/meta-pixel" element={<MetaPixelPage />} />
            <Route path="integrations/ga4" element={<Ga4Page />} />
            <Route path="integrations/courier" element={<CourierPage />} />
            <Route path="integrations/webhooks" element={<WebhooksPage />} />
          </Route>
          <Route path="*" element={<NotFoundAdmin />} />
        </Route>
      </Routes>
      <Toasts />
    </Gate>
  );
}
