import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/layout/Header';
import { BottomBar, CartDrawer, Footer, MobileMenu, SearchDialog, TopBar } from './components/layout/Chrome';
import { Toasts } from './components/ui/Toasts';
import { HomePage } from './pages/HomePage';
import { CollectionPage, SearchPage, TeamPage } from './pages/CollectionPage';
import { ProductPage } from './pages/ProductPage';
import { CustomizePage } from './pages/CustomizePage';
import { CartPage, CheckoutPage, OrderRequestPage } from './pages/CheckoutPages';
import { OffersPage, WishlistPage } from './pages/ShopPages';
import { AboutPage, ContactPage, DeliveryPage, FaqPage, NotFound, PrivacyPage, QualityGuidePage, ReturnsPage, SizeGuidePage, TermsPage } from './pages/ContentPages';

const ScrollToTop = () => {
  const { pathname, state } = useLocation();
  const keep = Boolean((state as { keepScroll?: boolean } | null)?.keepScroll);
  // Switching kit (Home / Away / Third) on a product page keeps the shopper where they are.
  useEffect(() => { if (!keep) window.scrollTo(0, 0); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
};

/** The admin is its own bundle, so shoppers never download it. */
const AdminApp = lazy(() => import('./admin/AdminApp'));

const AdminLoading = () => <div className="grid min-h-screen place-items-center text-muted" aria-busy="true">Loading admin…</div>;

export const App = () => (
  <BrowserRouter>
    <ScrollToTop />
    <Routes>
      <Route path="/admin/*" element={<Suspense fallback={<AdminLoading />}><AdminApp /></Suspense>} />
      <Route path="*" element={<Storefront />} />
    </Routes>
  </BrowserRouter>
);

const Storefront = () => (
  <>
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-btn focus:bg-lime focus:px-4 focus:py-2 focus:font-bold focus:text-navy">Skip to content</a>
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <Header />
      <main id="main" className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/c/:slug" element={<CollectionPage />} />
          <Route path="/shop" element={<CollectionPage />} />
          <Route path="/team/:slug" element={<TeamPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/customize" element={<CustomizePage />} />
          <Route path="/customize/:slug" element={<CustomizePage />} />
          <Route path="/matchday-kit" element={<Navigate to="/c/fan-edition" replace />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order/request" element={<OrderRequestPage />} />
          <Route path="/guides/size" element={<SizeGuidePage />} />
          <Route path="/guides/quality" element={<QualityGuidePage />} />
          <Route path="/delivery" element={<DeliveryPage />} />
          <Route path="/returns" element={<ReturnsPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
    <BottomBar />
    <MobileMenu />
    <CartDrawer />
    <SearchDialog />
    <Toasts />
  </>
);
