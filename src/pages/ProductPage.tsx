import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Box, ChevronLeft, ChevronRight, Minus, Plus, Ruler, Shirt, Truck } from 'lucide-react';
import { EDITION_LABEL, PRODUCTS, kitLabel, productBySlug, teamBySlug, variantsOf } from '../data/catalog';
import { DELIVERY_ZONES, CUSTOMIZATION_PROCESSING, STORE, WHATSAPP_IS_DEMO } from '../config/business';
import { ProductArt } from '../components/art/ProductArt';
import { ProductGrid, WishButton } from '../components/commerce/ProductCard';
import { JerseyStage } from '../components/three/JerseyStage';
import { Dialog } from '../components/ui/Dialog';
import { Price } from '../components/ui/Price';
import { Placeholder } from '../components/ui/Placeholder';
import { WhatsAppIcon } from '../components/ui/icons';
import { SizeTable } from './ContentPages';
import { useAddToCart, useDocumentTitle } from '../lib/hooks';
import { useCart, MAX_QTY } from '../stores/cart';
import { unitPriceFor } from '../lib/cart';
import { buildProductMessage, whatsappUrl } from '../lib/whatsapp';
import { taka, cn } from '../lib/format';
import type { Sleeve } from '../types';
import { NotFound } from './ContentPages';

export const ProductPage = () => {
  const { slug = '' } = useParams();
  const product = productBySlug(slug);
  const navigate = useNavigate();
  const addToCart = useAddToCart();
  const setBuyNow = useCart((s) => s.setBuyNow);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [shot, setShot] = useState(0);
  const [size, setSize] = useState('');
  const [sleeve, setSleeve] = useState<Sleeve | undefined>(product?.sleeves?.[0]);
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [viewer, setViewer] = useState(false);
  const [guide, setGuide] = useState(false);
  useDocumentTitle(product?.name ?? 'Product');

  useEffect(() => {
    // Keep the chosen size when switching between kits of the same jersey.
    setSize((prev) => {
      if (product?.variantGroup && prev && product.sizes.some((s) => s.label === prev && s.inStock)) return prev;
      return product?.sizes.filter((s) => s.inStock).length === 1 ? product.sizes.find((s) => s.inStock)!.label : '';
    });
    setShot(0);
    setSleeve(product?.sleeves?.[0]);
    setQty(1);
    setSide('front');
    setSizeError(false);
  }, [product]);

  if (!product) return <NotFound />;
  const team = teamBySlug(product.team);
  const allOut = product.sizes.every((s) => !s.inStock);
  const unit = unitPriceFor(product, sleeve);
  const variants = variantsOf(product);
  const gallery = product.gallery ?? [];
  const related = PRODUCTS.filter((p) => p.id !== product.id && (!p.variantGroup || p.variantGroup !== product.variantGroup) && (p.team === product.team || p.edition === product.edition) && p.type === product.type).slice(0, 4);
  const wa = whatsappUrl(buildProductMessage(product, size, sleeve === 'full' ? 'Full sleeve' : sleeve === 'half' ? 'Half sleeve' : undefined));

  const requireSize = () => {
    if (!size) { setSizeError(true); document.getElementById('size-group')?.focus(); return false; }
    return true;
  };
  const onAdd = () => { if (requireSize()) addToCart({ productId: product.id, size, sleeve, qty }); };
  const onBuyNow = () => {
    if (!requireSize()) return;
    setBuyNow({ productId: product.id, size, sleeve, qty });
    navigate('/checkout?buy=now');
  };

  return (
    <div className="pb-28 lg:pb-0">
      <div className="container-page pt-4">
        <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
          <ol className="flex flex-wrap gap-1.5">
            <li><Link to="/" className="hover:underline">Home</Link> /</li>
            <li><Link to="/c/shop" className="hover:underline">Shop</Link> /</li>
            {team && <li><Link to={`/team/${team.slug}`} className="hover:underline">{team.name}</Link> /</li>}
            <li aria-current="page" className="font-semibold text-fg">{product.name}</li>
          </ol>
        </nav>
      </div>
      <div className="container-page grid [&>*]:min-w-0 gap-8 py-6 lg:grid-cols-[1.15fr_1fr] lg:gap-12 lg:py-8">
        {/* Gallery */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="image-well relative aspect-square overflow-hidden rounded-panel">
            {gallery.length > 0 ? (
              <>
                <img src={gallery[shot]} alt={`${product.name}, photo ${shot + 1} of ${gallery.length}`} width={900} height={900} className="absolute inset-0 h-full w-full object-contain" draggable={false} />
                {gallery.length > 1 && (
                  <>
                    <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-[12px] font-bold text-navy shadow-e1" aria-live="polite">{shot + 1} / {gallery.length}</span>
                    <div className="absolute bottom-3 right-3 flex gap-2">
                      <button onClick={() => setShot((i) => (i - 1 + gallery.length) % gallery.length)} className="grid h-11 w-11 place-items-center rounded-full bg-white text-navy shadow-e1 hover:bg-white/90" aria-label="Previous photo"><ChevronLeft className="h-5 w-5" /></button>
                      <button onClick={() => setShot((i) => (i + 1) % gallery.length)} className="grid h-11 w-11 place-items-center rounded-full bg-white text-navy shadow-e1 hover:bg-white/90" aria-label="Next photo"><ChevronRight className="h-5 w-5" /></button>
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="absolute inset-[7%]"><ProductArt product={product} side={side} size={900} eager /></div>
            )}
            <div className="absolute left-3 top-3 flex flex-col items-start gap-1">
              {product.isNew && <span className="tag-new">New</span>}
              {product.customizable && <span className="tag-neutral">Customizable</span>}
            </div>
            <WishButton product={product} className="absolute right-3 top-3" />
            {product.has3D && product.jersey && gallery.length === 0 && (
              <button onClick={() => setViewer(true)} className="absolute bottom-3 left-1/2 inline-flex min-h-[44px] -translate-x-1/2 items-center gap-2 rounded-full bg-navy px-5 text-sm font-bold text-white shadow-e1 hover:bg-navy-raised">
                <Box className="h-4 w-4 text-cyan" /> 360° 3D view
              </button>
            )}
          </div>
          {gallery.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-3" role="group" aria-label="Photos">
              {gallery.map((g, i) => (
                <button key={g} onClick={() => setShot(i)} aria-pressed={shot === i} aria-label={`Photo ${i + 1}`} className={cn('image-well h-20 w-20 overflow-hidden rounded-opt border-2', shot === i ? 'border-navy dark:border-lime' : 'border-transparent')}>
                  <img src={g} alt="" width={160} height={160} loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
              {product.has3D && product.jersey && (
                <button onClick={() => setViewer(true)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-navy px-5 text-sm font-bold text-white shadow-e1 hover:bg-navy-raised">
                  <Box className="h-4 w-4 text-cyan" /> 360° 3D view
                </button>
              )}
            </div>
          ) : product.type === 'jersey' && (
            <div className="mt-3 flex gap-3" role="group" aria-label="Image view">
              {(['front', 'back'] as const).map((s) => (
                <button key={s} onClick={() => setSide(s)} aria-pressed={side === s} className={cn('image-well h-20 w-20 rounded-opt border-2 p-1.5', side === s ? 'border-navy dark:border-lime' : 'border-transparent')}>
                  <ProductArt product={product} side={s} size={200} alt={`${s} view`} />
                </button>
              ))}
            </div>
          )}
          {!product.photo && <p className="mt-2 text-[12px] text-muted">Illustration generated from the product’s colours. Photos coming soon.</p>}
        </div>

        {/* Buy box */}
        <div>
          <p className="eyebrow text-link">{[team?.name, product.edition && EDITION_LABEL[product.edition], product.season].filter(Boolean).join(' · ')}</p>
          <h1 className="mt-2 text-[34px] md:text-[48px]">{product.name}</h1>
          <div className="mt-3 flex items-center gap-2">
            <Price price={unit} regular={product.regularPrice} size="l" />
            {product.priceToConfirm ? <Placeholder /> : STORE.catalogIsSample && <Placeholder label="Sample price" />}
          </div>
          <p className="mt-3 text-fg/85">{product.description}</p>
          {product.edition && ['player', 'fan'].includes(product.edition) && (
            <Link to="/guides/quality" className="mt-1 inline-block text-sm font-bold text-link underline underline-offset-2">Player or Fan? Compare editions</Link>
          )}

          {variants.length > 1 && (
            <fieldset className="mt-6">
              <legend className="field-label">Edition <span className="font-semibold text-muted">{kitLabel(product.kit)}</span></legend>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Edition">
                {variants.map((v) => {
                  const on = v.id === product.id;
                  return (
                    <button key={v.id} role="radio" aria-checked={on} onClick={() => { if (!on) navigate(`/product/${v.slug}`, { replace: true, state: { keepScroll: true } }); }}
                      className={cn('overflow-hidden rounded-opt border bg-surface-2 text-center transition hover:border-fg/50', on ? 'border-navy ring-2 ring-navy dark:border-lime dark:ring-lime' : 'border-line')}>
                      <span className="image-well block aspect-square"><img src={v.photo} alt="" width={240} height={240} loading="lazy" className="h-full w-full object-contain" /></span>
                      <span className="block border-t border-line py-2.5 text-[13px] font-bold uppercase tracking-wide">{kitLabel(v.kit)}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {product.sleeves && product.sleeves.length > 1 && (
            <fieldset className="mt-6">
              <legend className="field-label">Sleeve</legend>
              <div className="grid grid-cols-2 gap-2" role="radiogroup">
                {product.sleeves.map((s) => (
                  <button key={s} role="radio" aria-checked={sleeve === s} onClick={() => setSleeve(s)} className="opt justify-between">
                    <span>{s === 'half' ? 'Half sleeve' : 'Full sleeve'}</span>
                    <span className="text-muted">{s === 'full' && product.fullSleeveFee ? `+${taka(product.fullSleeveFee)}` : ''}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="mt-6">
            <div className="mb-1.5 flex items-center justify-between">
              <legend className="field-label mb-0">Size {size && <span className="font-semibold text-muted">· {size}</span>}</legend>
              <button onClick={() => setGuide(true)} className="inline-flex items-center gap-1 text-sm font-bold underline underline-offset-2"><Ruler className="h-4 w-4" /> Size guide</button>
            </div>
            <div id="size-group" tabIndex={-1} className="flex flex-wrap gap-2 outline-none" role="radiogroup" aria-label="Size" aria-invalid={sizeError} aria-describedby={sizeError ? 'size-err' : undefined}>
              {product.sizes.map((s) => (
                <button key={s.label} role="radio" aria-checked={size === s.label} disabled={!s.inStock} onClick={() => { setSize(s.label); setSizeError(false); }} className="chip" title={s.inStock ? undefined : 'Out of stock'}>
                  {s.label}
                </button>
              ))}
            </div>
            {sizeError && <p id="size-err" className="field-error">Please choose a size.</p>}
          </fieldset>

          <div className="mt-6 flex items-center gap-3">
            <span className="field-label mb-0">Quantity</span>
            <div className="inline-flex items-center rounded-btn border border-line" role="group" aria-label="Quantity">
              <button className="grid h-11 w-11 place-items-center disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease"><Minus className="h-4 w-4" /></button>
              <span className="w-10 text-center font-bold" aria-live="polite">{qty}</span>
              <button className="grid h-11 w-11 place-items-center disabled:opacity-40" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY} aria-label="Increase"><Plus className="h-4 w-4" /></button>
            </div>
          </div>

          {allOut ? (
            <p className="mt-6 rounded-opt bg-danger/10 p-4 font-semibold text-danger">Out of stock in all sizes. Ask us on WhatsApp about restocks.</p>
          ) : (
            <div className="mt-6 hidden gap-3 lg:grid lg:grid-cols-2">
              <button className="btn-primary" onClick={onAdd}>Add to bag · {taka(unit * qty)}</button>
              <button className="btn-dark" onClick={onBuyNow}>Buy now</button>
            </div>
          )}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {product.customizable && (
              <Link to={`/customize/${product.slug}`} className="btn-outline"><Shirt className="h-4 w-4" /> Add name &amp; number</Link>
            )}
            {wa ? (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa"><WhatsAppIcon /> Ask on WhatsApp{WHATSAPP_IS_DEMO && <span className="sr-only"> (demo number)</span>}</a>
            ) : (
              <button className="btn-wa" disabled title="WhatsApp number not configured yet"><WhatsAppIcon /> Ask on WhatsApp</button>
            )}
          </div>

          <div className="mt-6 rounded-card border border-line p-4">
            <p className="flex items-center gap-2 font-bold"><Truck className="h-5 w-5 text-link" /> Delivery &amp; payment</p>
            <ul className="mt-2 space-y-1 text-sm">
              {DELIVERY_ZONES.map((z) => <li key={z.id}>{z.label}: {taka(z.fee)} · {z.estimate}<Placeholder show={z.placeholder} /></li>)}
              {product.customizable && <li>Printed jerseys: {CUSTOMIZATION_PROCESSING.value} for printing<Placeholder show={CUSTOMIZATION_PROCESSING.placeholder} /></li>}
              <li>Cash on Delivery or order on WhatsApp.</li>
            </ul>
            <Link to="/delivery" className="mt-2 inline-block text-sm font-bold underline underline-offset-2">Delivery details</Link>
          </div>

          <details className="group mt-4 rounded-card border border-line p-4" open>
            <summary className="cursor-pointer list-none font-bold">Product details</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-fg/85">{product.details.map((d) => <li key={d}>{d}</li>)}</ul>
          </details>
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-page border-t border-line py-12">
          <h2 className="mb-6 text-[34px]">You may also like</h2>
          <ProductGrid products={related} />
        </section>
      )}

      {/* Mobile sticky buy bar */}
      {!allOut && (
        <div className="fixed inset-x-0 bottom-[60px] z-30 border-t border-line bg-bg/95 p-3 backdrop-blur lg:hidden">
          <div className="flex gap-2">
            <button className="btn-primary flex-1" onClick={onAdd}>Add · {taka(unit * qty)}</button>
            <button className="btn-dark" onClick={onBuyNow}>Buy now</button>
          </div>
        </div>
      )}

      <Dialog open={viewer} onClose={() => setViewer(false)} title={`${product.name} · 3D view`} variant="full" className="bg-navy text-white">
        <div className="stadium-bg flex h-full flex-col">
          <JerseyStage product={product} sleeve={sleeve ?? 'half'} className="h-full" autoRotateDefault />
          <p className="px-4 pb-4 text-center text-[12px] text-white/60">3D preview built from the product colours (placeholder model). Drag to rotate · pinch or +/− to zoom · Esc to close.</p>
        </div>
      </Dialog>

      <Dialog open={guide} onClose={() => setGuide(false)} title="Size guide">
        <div className="p-5"><SizeTable kids={product.edition === 'kids'} /></div>
      </Dialog>
    </div>
  );
};
