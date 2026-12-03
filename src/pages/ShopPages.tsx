import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { COMBOS, PRODUCTS, productById } from '../data/catalog';
import { ProductGrid } from '../components/commerce/ProductCard';
import { ProductArt } from '../components/art/ProductArt';
import { Placeholder } from '../components/ui/Placeholder';
import { useWishlist } from '../stores/wishlist';
import { useAddToCart, useDocumentTitle } from '../lib/hooks';
import { STORE } from '../config/business';
import { taka, cn } from '../lib/format';
import { useUi } from '../stores/ui';

export const WishlistPage = () => {
  useDocumentTitle('Wishlist');
  const ids = useWishlist((s) => s.ids);
  const products = ids.map((id) => PRODUCTS.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <div className="container-page py-8 md:py-12">
      <h1 className="text-[40px] md:text-[56px]">Wishlist</h1>
      <p className="mt-1 text-sm text-muted">Saved on this device.</p>
      <div className="mt-6">
        {products.length ? <ProductGrid products={products} /> : (
          <div className="py-14 text-center">
            <Heart className="mx-auto h-12 w-12 text-muted" />
            <h2 className="mt-4 text-3xl">Nothing saved yet</h2>
            <p className="mt-2 text-muted">Tap the heart on any product to keep it here.</p>
            <Link to="/c/jerseys" className="btn-primary mt-6">Browse jerseys</Link>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Combos add their items to the bag at regular prices: Option A has no server to
 * enforce a combo price, so the combo price is shown and applied by the team on WhatsApp.
 */
export const OffersPage = () => {
  useDocumentTitle('Offers & combos');
  const today = new Date().toISOString().slice(0, 10);
  const addToCart = useAddToCart();
  return (
    <div>
      <div className="stadium-bg text-white">
        <div className="container-page py-10 md:py-14">
          <p className="eyebrow text-cyan">Offers &amp; combos</p>
          <h1 className="mt-1 text-[40px] md:text-[64px]">Bundle up for <span className="text-lime">match day</span></h1>
          <p className="mt-2 max-w-lg text-white/75">Every offer shows its end date. Combo prices are confirmed by our team when you send your order.</p>
        </div>
      </div>
      {COMBOS.length === 0 && (
        <div className="container-page py-12">
          <p className="text-lg">No combo offers right now.</p>
          <p className="mt-1 text-muted">Every Fan Kit already comes with the matching shorts.</p>
          <Link to="/c/fan-edition" className="btn-primary mt-5">Shop Fan Kits</Link>
        </div>
      )}
      <div className="container-page grid gap-5 py-10 md:grid-cols-2 lg:grid-cols-3">
        {COMBOS.map((c) => {
          const ended = c.endsAt < today;
          const items = c.productIds.map(productById).filter((p): p is NonNullable<typeof p> => !!p);
          const regular = items.reduce((n, p) => n + p.price, 0);
          return (
            <article key={c.slug} className={cn('card flex flex-col p-5', ended && 'opacity-60')}>
              <div className="image-well grid grid-cols-3 gap-1 rounded-opt p-3">
                {items.slice(0, 3).map((p) => <div key={p.id} className="aspect-square"><ProductArt product={p} size={200} alt={p.name} /></div>)}
              </div>
              <div className="mt-4 flex items-center gap-2">
                <h2 className="text-[28px]">{c.title}</h2>
                {ended ? <span className="tag-sale">Ended</span> : <span className="tag-new">Active</span>}
              </div>
              <p className="mt-1 text-sm text-fg/85">{c.description}</p>
              <ul className="mt-2 text-sm text-muted">{items.map((p) => <li key={p.id}>• {p.name}</li>)}</ul>
              <div className="mt-auto pt-4">
                <p className="text-sm text-muted">{ended ? 'Ended' : 'Ends'} {new Date(c.endsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <p className="mt-1 flex flex-wrap items-baseline gap-2"><span className="text-2xl font-extrabold">{taka(c.price)}</span><span className="text-sm text-muted">items separately {taka(regular)}</span>{STORE.catalogIsSample && <Placeholder label="Sample offer" />}</p>
                <button className="btn-primary mt-3 w-full" disabled={ended}
                  onClick={() => {
                    items.forEach((p) => addToCart({ productId: p.id, size: p.sizes.find((s) => s.inStock)?.label ?? p.sizes[0].label, sleeve: p.sleeves?.[0] }, { silent: true }));
                    useUi.getState().toast({ text: `${c.title} items added. Mention the combo in your WhatsApp order.`, action: { label: 'View bag', to: '/cart' } });
                  }}>
                  {ended ? 'Offer ended' : 'Add combo items'}
                </button>
                {!ended && <p className="mt-2 text-[12px] text-muted">Items are added at regular price in default sizes. To change a size, remove it from your bag and add it from its product page. The combo price is applied when we confirm your order.</p>}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
