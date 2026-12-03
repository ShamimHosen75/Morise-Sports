import { useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { PRODUCTS, productById } from '../data/catalog';
import { ProductArt } from '../components/art/ProductArt';
import { useAddToCart, useDocumentTitle } from '../lib/hooks';
import { useUi } from '../stores/ui';
import { unitPriceFor } from '../lib/cart';
import { taka, cn } from '../lib/format';
import type { Product, Sleeve } from '../types';

const SPORTS = [
  { id: 'football', label: 'Football', match: (p: Product) => p.type === 'jersey' && p.sport === 'football' },
  { id: 'cricket', label: 'Cricket', match: (p: Product) => p.type === 'jersey' && p.sport === 'cricket' },
  { id: 'training', label: 'Training', match: (p: Product) => p.type === 'jersey' && p.sport === 'training' },
] as const;

const ADDONS: Record<string, string[]> = {
  football: ['a01', 'a02', 'a04', 'a03', 'a05', 'a06'],
  cricket: ['a07', 'a08', 'a05', 'a06'],
  training: ['a01', 'a09', 'a06', 'a05'],
};

interface KitState {
  sport: string;
  jerseyId: string | null;
  size: string;
  sleeve: Sleeve;
  addons: Record<string, { size: string; qty: number }>;
}

const EMPTY: KitState = { sport: 'football', jerseyId: null, size: '', sleeve: 'half', addons: {} };
const KEY = 'morise-kit-draft';

export const KitBuilderPage = () => {
  useDocumentTitle('Build your Matchday Kit');
  const addToCart = useAddToCart();
  const [s, setS] = useState<KitState>(() => {
    try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return EMPTY; }
  });
  const [tried, setTried] = useState(false);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } }, [s]);

  const sport = SPORTS.find((x) => x.id === s.sport) ?? SPORTS[0];
  const jerseys = PRODUCTS.filter(sport.match);
  const jersey = s.jerseyId ? productById(s.jerseyId) : undefined;
  const addons = (ADDONS[s.sport] ?? []).map((id) => productById(id)!).filter(Boolean);
  const selectedAddons = Object.entries(s.addons).map(([id, v]) => ({ product: productById(id)!, ...v })).filter((x) => x.product);

  const lines = useMemo(() => {
    const out: Array<{ label: string; price: number; qty: number }> = [];
    if (jersey) out.push({ label: `${jersey.name} (${s.size || 'size?'}${jersey.sleeves && jersey.sleeves.length > 1 ? `, ${s.sleeve}` : ''})`, price: unitPriceFor(jersey, s.sleeve), qty: 1 });
    selectedAddons.forEach((a) => out.push({ label: `${a.product.name} (${a.size})`, price: a.product.price, qty: a.qty }));
    return out;
  }, [jersey, s.size, s.sleeve, selectedAddons]);
  const total = lines.reduce((n, l) => n + l.price * l.qty, 0);

  const toggleAddon = (p: Product) =>
    setS((st) => {
      const next = { ...st.addons };
      if (next[p.id]) delete next[p.id];
      else next[p.id] = { size: p.sizes.find((x) => x.inStock)?.label ?? p.sizes[0].label, qty: 1 };
      return { ...st, addons: next };
    });

  const missingSize = !!jersey && !s.size;
  const addKit = () => {
    setTried(true);
    if (!jersey || missingSize) return;
    const group = `kit-${Date.now().toString(36)}`;
    addToCart({ productId: jersey.id, size: s.size, sleeve: jersey.sleeves ? s.sleeve : undefined, kitGroup: group }, { silent: true });
    selectedAddons.forEach((a) => addToCart({ productId: a.product.id, size: a.size, qty: a.qty, kitGroup: group }, { silent: true }));
    useUi.getState().setCartOpen(true);
    setS(EMPTY);
    setTried(false);
  };

  return (
    <div className="pb-28 lg:pb-0">
      <div className="stadium-bg text-white">
        <div className="container-page py-8 lg:py-12">
          <p className="eyebrow text-cyan">Matchday Kit builder</p>
          <h1 className="mt-1 text-[40px] md:text-[60px]">Build your <span className="text-lime">matchday kit</span></h1>
          <p className="mt-2 max-w-lg text-white/75">Choose a jersey, add the gear around it and see the whole kit before it goes in your bag. Your progress is saved on this device.</p>
        </div>
      </div>
      <div className="container-page grid [&>*]:min-w-0 gap-8 py-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-8">
          <section aria-labelledby="k1">
            <h2 id="k1" className="text-2xl">1 · Sport</h2>
            <div className="mt-3 flex gap-2" role="radiogroup">
              {SPORTS.map((x) => (
                <button key={x.id} role="radio" aria-checked={s.sport === x.id} onClick={() => setS({ ...EMPTY, sport: x.id })} className="chip px-5">{x.label}</button>
              ))}
            </div>
          </section>

          <section aria-labelledby="k2">
            <h2 id="k2" className="text-2xl">2 · Jersey</h2>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
              {jerseys.map((p) => (
                <button key={p.id} onClick={() => setS({ ...s, jerseyId: p.id, size: '', sleeve: p.sleeves?.[0] ?? 'half' })} aria-pressed={s.jerseyId === p.id} aria-label={`${p.name}, ${taka(p.price)}`}
                  className={cn('image-well relative aspect-square rounded-opt border-2 p-1.5', s.jerseyId === p.id ? 'border-navy dark:border-lime' : 'border-transparent hover:border-line')}>
                  <ProductArt product={p} size={200} alt="" />
                  {s.jerseyId === p.id && <Check className="absolute right-1 top-1 h-5 w-5 rounded-full bg-lime p-0.5 text-navy" />}
                </button>
              ))}
            </div>
            {jersey && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <fieldset>
                  <legend className="field-label">Size</legend>
                  <div className="flex flex-wrap gap-2" role="radiogroup">
                    {jersey.sizes.map((x) => <button key={x.label} role="radio" aria-checked={s.size === x.label} disabled={!x.inStock} onClick={() => setS({ ...s, size: x.label })} className="chip">{x.label}</button>)}
                  </div>
                  {tried && missingSize && <p className="field-error">Please choose a jersey size.</p>}
                </fieldset>
                {jersey.sleeves && jersey.sleeves.length > 1 && (
                  <fieldset>
                    <legend className="field-label">Sleeve</legend>
                    <div className="flex gap-2" role="radiogroup">
                      {jersey.sleeves.map((x) => <button key={x} role="radio" aria-checked={s.sleeve === x} onClick={() => setS({ ...s, sleeve: x })} className="chip px-4">{x === 'half' ? 'Half' : 'Full'}</button>)}
                    </div>
                  </fieldset>
                )}
              </div>
            )}
          </section>

          <section aria-labelledby="k3">
            <h2 id="k3" className="text-2xl">3 · Add-ons</h2>
            <ul className="mt-3 grid gap-2 md:grid-cols-2 [&>*]:min-w-0">
              {addons.map((p) => {
                const on = s.addons[p.id];
                return (
                  <li key={p.id} className={cn('card flex items-center gap-3 p-3', on && 'border-navy ring-1 ring-navy dark:border-lime dark:ring-lime')}>
                    <div className="image-well h-14 w-14 shrink-0 rounded-btn p-1"><ProductArt product={p} size={160} alt="" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{p.name}</p>
                      <p className="text-sm">{taka(p.price)}</p>
                      {on && p.sizes.length > 1 && (
                        <select aria-label={`${p.name} size`} value={on.size} onChange={(e) => setS({ ...s, addons: { ...s.addons, [p.id]: { ...on, size: e.target.value } } })} className="field mt-1 min-h-[36px] py-0 text-sm">
                          {p.sizes.map((x) => <option key={x.label} disabled={!x.inStock}>{x.label}</option>)}
                        </select>
                      )}
                    </div>
                    <button onClick={() => toggleAddon(p)} aria-pressed={!!on} className={cn('btn-sm btn', on ? 'bg-navy text-white dark:bg-lime dark:text-navy' : 'border border-line')}>{on ? 'Added' : 'Add'}</button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* Presentation + summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="stadium-bg rounded-panel p-4 text-white">
            <p className="eyebrow text-cyan">Your kit</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="col-span-3 grid aspect-[3/2] place-items-center rounded-opt bg-white/5 ring-1 ring-white/10">
                {jersey ? <div key={jersey.id} className="h-full w-2/3 animate-rise p-2"><ProductArt product={jersey} sleeve={s.sleeve} size={480} alt={jersey.name} /></div> : <span className="text-sm text-white/50">Choose a jersey</span>}
              </div>
              {Array.from({ length: 6 }).map((_, i) => {
                const a = selectedAddons[i];
                return (
                  <div key={i} className={cn('grid aspect-square place-items-center rounded-opt ring-1', a ? 'bg-white/10 ring-white/20' : 'ring-dashed ring-white/10')}>
                    {a ? <div key={a.product.id} className="h-full w-full p-2 [animation:rise_.45s_cubic-bezier(.34,1.56,.64,1)_both]"><ProductArt product={a.product} size={200} alt={a.product.name} /></div> : <span className="h-3 w-3 rounded-full ring-1 ring-white/20" aria-hidden />}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="card mt-4 p-4">
            <h2 className="text-2xl">Summary</h2>
            {lines.length ? (
              <ul className="mt-2 space-y-1.5 text-sm">
                {lines.map((l) => <li key={l.label} className="flex justify-between gap-3"><span>{l.label}{l.qty > 1 ? ` × ${l.qty}` : ''}</span><span className="font-semibold">{taka(l.price * l.qty)}</span></li>)}
              </ul>
            ) : <p className="mt-2 text-sm text-muted">Nothing yet.</p>}
            <div className="mt-3 flex justify-between border-t border-line pt-3 text-lg font-extrabold"><span>Estimated total</span><span>{taka(total)}</span></div>
            <p className="mt-1 text-[12px] text-muted">No bundle discount is applied unless a combo offer is active. Delivery is added at checkout.</p>
            <div className="mt-4 hidden gap-2 lg:flex">
              <button className="btn-primary flex-1" onClick={addKit} disabled={!jersey}>Add kit to bag</button>
              <button className="btn-ghost" onClick={() => setS(EMPTY)} aria-label="Reset kit"><RotateCcw className="h-4 w-4" /> Reset</button>
            </div>
            {tried && !jersey && <p className="field-error">Choose a jersey first.</p>}
          </div>
        </aside>
      </div>
      <div className="fixed inset-x-0 bottom-[60px] z-30 flex gap-2 border-t border-line bg-bg/95 p-3 backdrop-blur lg:hidden">
        <button className="btn-primary flex-1" onClick={addKit} disabled={!jersey}>Add kit · {taka(total)}</button>
        <button className="btn-outline" onClick={() => setS(EMPTY)} aria-label="Reset kit"><RotateCcw className="h-4 w-4" /></button>
      </div>
    </div>
  );
};
