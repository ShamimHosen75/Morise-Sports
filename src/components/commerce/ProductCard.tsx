import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus } from 'lucide-react';
import type { Product } from '../../types';
import { ProductArt } from '../art/ProductArt';
import { Price } from '../ui/Price';
import { Placeholder } from '../ui/Placeholder';
import { EDITION_LABEL, teamBySlug } from '../../data/catalog';
import { useWishlist } from '../../stores/wishlist';
import { useUi } from '../../stores/ui';
import { useAddToCart } from '../../lib/hooks';
import { cn } from '../../lib/format';

export const WishButton = ({ product, className }: { product: Product; className?: string }) => {
  const on = useWishlist((s) => s.ids.includes(product.id));
  const toggle = useWishlist((s) => s.toggle);
  const toast = useUi((s) => s.toast);
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        const added = toggle(product.id);
        toast({ text: added ? 'Saved to wishlist' : 'Removed from wishlist', action: added ? { label: 'View', to: '/wishlist' } : undefined });
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
      className={cn('grid h-10 w-10 place-items-center rounded-full bg-white/90 text-navy shadow-sm transition hover:scale-105', className)}
    >
      <Heart className={cn('h-5 w-5', on && 'fill-[#E11D48] text-[#E11D48]')} />
    </button>
  );
};

export const ProductCard = ({ product, index = 0 }: { product: Product; index?: number }) => {
  const [hover, setHover] = useState(false);
  const [picking, setPicking] = useState(false);
  const addToCart = useAddToCart();
  const team = teamBySlug(product.team);
  const allOut = product.sizes.every((s) => !s.inStock);
  const hoverPhoto = product.gallery?.[1];
  const meta = [team?.name, product.edition && EDITION_LABEL[product.edition]].filter(Boolean).join(' · ');

  const quickAdd = (size: string) => {
    addToCart({ productId: product.id, size, sleeve: product.sleeves?.[0] }, { openDrawer: false });
    setPicking(false);
  };

  return (
    <article
      className="group relative flex animate-rise flex-col"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => { setHover(false); setPicking(false); }}
    >
      <Link to={`/product/${product.slug}`} className="image-well relative block aspect-square overflow-hidden rounded-card" aria-label={product.name}>
        {product.photo ? (
          // Real photo: gentle zoom on hover, cross-fading to the second photo (usually the back) when there is one.
          <div className={cn('absolute inset-[8%] transition-transform duration-300 ease-ui', hover && 'scale-105')}>
            <img src={product.photo} alt="" width={480} height={480} loading="lazy" decoding="async" draggable={false}
              className={cn('absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ease-ui', hover && hoverPhoto && 'opacity-0')} />
            {hoverPhoto && (
              <img src={hoverPhoto} alt="" width={480} height={480} loading="lazy" decoding="async" draggable={false}
                className={cn('absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-300 ease-ui', hover && 'opacity-100')} />
            )}
          </div>
        ) : (
          <div className={cn('absolute inset-[8%] transition-transform duration-300 ease-ui', hover && 'scale-105')}>
            <ProductArt product={product} side={hover && product.type === 'jersey' ? 'back' : 'front'} size={480}
              print={product.type === 'jersey' && hover ? { name: 'MORISE', number: '10', fontFamily: '"Barlow Condensed", Impact, sans-serif', fontWeight: 800, color: '#FFFFFF' } : undefined} alt="" />
          </div>
        )}
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
          {product.isNew && <span className="tag-new">New</span>}
          {product.has3D && <span className="tag-3d">3D view</span>}
          {allOut && <span className="tag-sale">Out of stock</span>}
        </div>
      </Link>
      <WishButton product={product} className="absolute right-2.5 top-2.5" />
      <div className="mt-3 flex flex-1 flex-col">
        {meta && <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">{meta}</p>}
        <h3 className="mt-0.5 font-body text-[15px] font-bold normal-case leading-snug tracking-normal">
          <Link to={`/product/${product.slug}`} className="hover:underline">{product.name}</Link>
        </h3>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span><Price price={product.price} regular={product.regularPrice} />{product.priceToConfirm && <Placeholder label="TBC" />}</span>
          {!allOut && (
            <button onClick={() => setPicking((v) => !v)} className="grid h-9 w-9 place-items-center rounded-full border border-line hover:bg-navy hover:text-white dark:hover:bg-lime dark:hover:text-navy" aria-label={`Quick add ${product.name}`} aria-expanded={picking}>
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>
        {product.customizable && <p className="mt-1 text-[12px] font-semibold text-link">Name &amp; number printing</p>}
        {picking && (
          <div className="mt-2 animate-rise rounded-opt border border-line bg-surface-2 p-2" role="group" aria-label="Choose a size">
            <p className="mb-1.5 text-[12px] font-bold">Choose size</p>
            <div className="flex flex-wrap gap-1.5">
              {product.sizes.map((s) => (
                <button key={s.label} disabled={!s.inStock} onClick={() => quickAdd(s.label)} className="chip min-h-[36px] min-w-[40px] px-2 text-[13px]">{s.label}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
};

export const ProductGrid = ({ products }: { products: Product[] }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
    {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
  </div>
);
