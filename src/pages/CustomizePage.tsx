import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Info, Minus, Plus } from 'lucide-react';
import { EDITION_LABEL, PRODUCTS, productBySlug, teamBySlug } from '../data/catalog';
import { CUSTOMIZATION, customizationFee, validateName, validateNumber, type FontId } from '../config/customization';
import { ProductArt } from '../components/art/ProductArt';
import { JerseyTurn, hasBackPhoto } from '../components/art/JerseyTurn';
import { Placeholder } from '../components/ui/Placeholder';
import { useAddToCart, useDocumentTitle } from '../lib/hooks';
import { unitPriceFor } from '../lib/cart';
import { MAX_QTY } from '../stores/cart';
import { taka, cn } from '../lib/format';
import type { Sleeve } from '../types';

/** Jerseys offered in the picker: those with a real back photo to print the preview on. */
const customizable = PRODUCTS.filter((p) => p.customizable && hasBackPhoto(p));
const DEFAULT_SLUG = 'arsenal-home-player-version-26-27';

export const CustomizePage = () => {
  useDocumentTitle('Customize your jersey');
  const { slug } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const addToCart = useAddToCart();
  const product = (slug && productBySlug(slug)?.customizable ? productBySlug(slug) : undefined) ?? (customizable.find((p) => p.slug === DEFAULT_SLUG) ?? customizable[0]);

  const [size, setSize] = useState('');
  const [sleeve, setSleeve] = useState<Sleeve>(product.sleeves?.[0] ?? 'half');
  const [name, setName] = useState((params.get('name') ?? '').toUpperCase());
  const [number, setNumber] = useState(params.get('number') ?? '');
  const [font, setFont] = useState<FontId>('block');
  const [color, setColor] = useState<string>(product.jersey && isLight(product.jersey.base) ? 'navy' : 'white');
  const [badge, setBadge] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState<'front' | 'back'>('back');
  const [tried, setTried] = useState(false);

  useEffect(() => {
    setSleeve(product.sleeves?.[0] ?? 'half');
    setSize('');
    setColor(product.jersey && isLight(product.jersey.base) ? 'navy' : 'white');
  }, [product]);

  const nameCheck = validateName(name);
  const numCheck = validateNumber(number);
  const fontSpec = CUSTOMIZATION.fonts.find((f) => f.id === font)!;
  const colorSpec = CUSTOMIZATION.colors.find((c) => c.id === color)!;
  // Invalid input never reaches the preview (brief: "texture unchanged").
  const [shownName, setShownName] = useState(nameCheck.ok ? name : '');
  const [shownNumber, setShownNumber] = useState(numCheck.ok ? number : '');
  useEffect(() => { if (nameCheck.ok) { const t = setTimeout(() => setShownName(name), 60); return () => clearTimeout(t); } }, [name, nameCheck.ok]);
  useEffect(() => { if (numCheck.ok) setShownNumber(number); }, [number, numCheck.ok]);

  const print = useMemo(() => ({ name: shownName.trim(), number: shownNumber, fontFamily: fontSpec.family, fontWeight: fontSpec.weight, color: colorSpec.hex, badge: !!badge }), [shownName, shownNumber, fontSpec, colorSpec, badge]);

  const unit = unitPriceFor(product, sleeve);
  const fee = customizationFee({ name: name.trim(), number, badge });
  const total = (unit + fee) * qty;
  const turnToBack = () => setView('back');

  const add = () => {
    setTried(true);
    if (!size || !nameCheck.ok || !numCheck.ok) return;
    addToCart({ productId: product.id, size, sleeve, qty, customization: { name: name.trim(), number, font, color, badge } });
  };

  return (
    <div className="pb-28 lg:pb-0">
      <div className="stadium-bg text-white">
        <div className="container-page py-6 lg:py-10">
          <p className="eyebrow text-cyan">Jersey customizer</p>
          <h1 className="mt-1 text-[40px] md:text-[60px]">Your name. Your number. <span className="text-lime">Your game.</span></h1>
        </div>
      </div>
      <div className="container-page grid [&>*]:min-w-0 gap-6 py-6 lg:grid-cols-[1.2fr_1fr] lg:gap-10 lg:py-10">
        {/* Stage */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="stadium-bg overflow-hidden rounded-panel text-white">
            <div className="relative h-[min(68vh,560px)] p-6 md:p-10">
              <div aria-hidden className="absolute left-1/2 top-1/2 h-[60%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(198,255,50,.18),rgba(0,207,234,.1)_45%,transparent_70%)] blur-2xl" />
              <div className="relative mx-auto aspect-square h-full max-w-full" role="img" aria-label={`Preview of the ${view} of the ${product.name}${print.name || print.number ? ` with ${print.name} ${print.number}` : ''}`}>
                <JerseyTurn key={product.id} product={product} side={view} print={print} showPrintZone={!shownName && !shownNumber} draggable onSideChange={setView} />
              </div>
              <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
                {(['front', 'back'] as const).map((s) => (
                  <button key={s} onClick={() => setView(s)} aria-pressed={view === s}
                    className={cn('min-h-[40px] rounded-full px-5 text-sm font-bold capitalize transition', view === s ? 'bg-lime text-navy' : 'bg-white/10 text-white hover:bg-white/20')}>{s}</button>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-[13px] text-muted"><Info className="mt-0.5 h-4 w-4 shrink-0" />{CUSTOMIZATION.disclaimer}</p>
        </div>

        {/* Controls */}
        <div className="space-y-6">
          <fieldset>
            <legend className="field-label">1. Jersey</legend>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
              {customizable.map((p) => (
                <button key={p.id} onClick={() => navigate(`/customize/${p.slug}?name=${encodeURIComponent(name)}&number=${number}`, { replace: true })} aria-pressed={p.id === product.id} aria-label={p.name}
                  className={cn('image-well h-16 w-16 shrink-0 rounded-opt border-2 p-1', p.id === product.id ? 'border-navy dark:border-lime' : 'border-transparent hover:border-line')}>
                  <ProductArt product={p} size={160} alt="" />
                </button>
              ))}
            </div>
            <p className="mt-2 font-bold">{product.name}</p>
            <p className="text-sm text-muted">{[teamBySlug(product.team)?.name, product.edition && EDITION_LABEL[product.edition]].filter(Boolean).join(' · ')}</p>
            <p className="mt-1 text-[12px] text-muted">Base colours and design of team jerseys can’t be changed. Only the print options below are offered.</p>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset>
              <legend className="field-label">2. Size</legend>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
                {product.sizes.map((s) => (
                  <button key={s.label} role="radio" aria-checked={size === s.label} disabled={!s.inStock} onClick={() => setSize(s.label)} className="chip">{s.label}</button>
                ))}
              </div>
              {tried && !size && <p className="field-error">Please choose a size.</p>}
            </fieldset>
            {product.sleeves && product.sleeves.length > 1 && (
              <fieldset>
                <legend className="field-label">Sleeve</legend>
                <div className="flex gap-2" role="radiogroup" aria-label="Sleeve">
                  {product.sleeves.map((s) => (
                    <button key={s} role="radio" aria-checked={sleeve === s} onClick={() => setSleeve(s)} className="chip px-4">{s === 'half' ? 'Half' : `Full${product.fullSleeveFee ? ` +${taka(product.fullSleeveFee)}` : ''}`}</button>
                  ))}
                </div>
              </fieldset>
            )}
          </div>

          <div className="grid grid-cols-[1fr_110px] gap-3">
            <div>
              <label htmlFor="c-name" className="field-label">3. Name <span className="font-semibold text-muted">(+{taka(CUSTOMIZATION.name.fee)})</span></label>
              <input id="c-name" value={name} onFocus={turnToBack} onChange={(e) => { setName(e.target.value.toUpperCase()); turnToBack(); }} maxLength={CUSTOMIZATION.name.maxLength + 4}
                aria-invalid={!nameCheck.ok} aria-describedby="c-name-help" className="field uppercase" placeholder="e.g. RAFI" autoComplete="off" />
              <p id="c-name-help" className={cn('mt-1.5 text-[13px]', nameCheck.ok ? 'text-muted' : 'font-semibold text-danger')}>
                {nameCheck.ok ? `${name.length}/${CUSTOMIZATION.name.maxLength} · letters, space . ' -` : nameCheck.message}
              </p>
            </div>
            <div>
              <label htmlFor="c-num" className="field-label">Number <span className="font-semibold text-muted">(+{taka(CUSTOMIZATION.number.fee)})</span></label>
              <input id="c-num" value={number} inputMode="numeric" onFocus={turnToBack} onChange={(e) => { setNumber(e.target.value.trim()); turnToBack(); }} maxLength={3}
                aria-invalid={!numCheck.ok} aria-describedby="c-num-help" className="field" placeholder="0–99" autoComplete="off" />
              <p id="c-num-help" className={cn('mt-1.5 text-[13px]', numCheck.ok ? 'text-muted' : 'font-semibold text-danger')}>{numCheck.ok ? `${CUSTOMIZATION.number.min}–${CUSTOMIZATION.number.max}` : numCheck.message}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset>
              <legend className="field-label">4. Print font</legend>
              <div className="flex gap-2" role="radiogroup">
                {CUSTOMIZATION.fonts.map((f) => (
                  <button key={f.id} role="radio" aria-checked={font === f.id} onClick={() => setFont(f.id)} className="chip px-4" style={{ fontFamily: f.family, fontWeight: f.weight }}>{f.label}</button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="field-label">Print colour <span className="font-semibold text-muted">· {colorSpec.label}</span></legend>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {CUSTOMIZATION.colors.map((c) => (
                  <button key={c.id} role="radio" aria-checked={color === c.id} aria-label={c.label} onClick={() => setColor(c.id)}
                    className={cn('h-10 w-10 rounded-full ring-1 ring-black/15 transition', color === c.id && 'ring-[3px] ring-offset-2 ring-offset-bg ring-cyan')} style={{ background: c.hex }} />
                ))}
              </div>
            </fieldset>
          </div>

          <fieldset>
            <legend className="field-label">5. Sleeve badge (optional)</legend>
            <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
              <button role="radio" aria-checked={badge === null} onClick={() => setBadge(null)} className="opt">No badge</button>
              {CUSTOMIZATION.badges.map((b) => (
                <button key={b.id} role="radio" aria-checked={badge === b.id} onClick={() => setBadge(b.id)} className="opt justify-between">
                  <span>{b.label}</span><span className="text-muted">+{taka(b.fee)}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex items-center gap-3">
            <span className="field-label mb-0">Quantity</span>
            <div className="inline-flex items-center rounded-btn border border-line" role="group" aria-label="Quantity">
              <button className="grid h-11 w-11 place-items-center disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease"><Minus className="h-4 w-4" /></button>
              <span className="w-10 text-center font-bold">{qty}</span>
              <button className="grid h-11 w-11 place-items-center disabled:opacity-40" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY} aria-label="Increase"><Plus className="h-4 w-4" /></button>
            </div>
          </div>
          <p className="-mt-3 text-[13px] text-muted">Ordering for a team with different names? Add each player as a separate jersey.</p>

          <div className="rounded-card bg-surface p-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between"><dt>Jersey{sleeve === 'full' ? ' (full sleeve)' : ''}</dt><dd>{taka(unit)}</dd></div>
              {name.trim() && <div className="flex justify-between"><dt>Name print</dt><dd>+{taka(CUSTOMIZATION.name.fee)}</dd></div>}
              {number && <div className="flex justify-between"><dt>Number print</dt><dd>+{taka(CUSTOMIZATION.number.fee)}</dd></div>}
              {badge && <div className="flex justify-between"><dt>Badge</dt><dd>+{taka(CUSTOMIZATION.badges.find((b) => b.id === badge)!.fee)}</dd></div>}
              {qty > 1 && <div className="flex justify-between"><dt>Quantity</dt><dd>× {qty}</dd></div>}
              <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold"><dt>Total</dt><dd>{taka(total)}</dd></div>
            </dl>
            <p className="mt-2 text-[12px] text-muted">Print fees<Placeholder show={CUSTOMIZATION.placeholder} /></p>
          </div>
          <button className="btn-primary hidden w-full lg:flex" onClick={add}>Add customized jersey · {taka(total)}</button>
          <Link to={`/product/${product.slug}`} className="block text-center text-sm font-bold underline underline-offset-2">View product details</Link>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-[60px] z-30 border-t border-line bg-bg/95 p-3 backdrop-blur lg:hidden">
        <button className="btn-primary w-full" onClick={add}>Add customized jersey · {taka(total)}</button>
      </div>
    </div>
  );
};

function isLight(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160;
}
