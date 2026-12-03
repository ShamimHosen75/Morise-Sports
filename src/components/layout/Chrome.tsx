import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Grid2x2, Heart, Home, Minus, Plus, Search, Shirt, ShoppingBag, Trash2 } from 'lucide-react';
import { Dialog } from '../ui/Dialog';
import { Logo } from '../ui/Logo';
import { WhatsAppIcon } from '../ui/icons';
import { Placeholder } from '../ui/Placeholder';
import { ProductArt } from '../art/ProductArt';
import { NAV } from '../../data/collections';
import { PRODUCTS, TEAMS, EDITION_LABEL } from '../../data/catalog';
import { useUi } from '../../stores/ui';
import { useCart } from '../../stores/cart';
import { useWishlist } from '../../stores/wishlist';
import { cartTotals, describeCustomization, lineTotal, resolveLines } from '../../lib/cart';
import { taka, cn } from '../../lib/format';
import { STORE, WHATSAPP_NUMBER } from '../../config/business';
import { whatsappUrl } from '../../lib/whatsapp';
import { ThemeToggle } from './Header';

/* ---------- Announcement / preview banner ---------- */
export const TopBar = () => (
  <div className="bg-lime text-navy">
    <p className="container-page py-2 text-center text-[13px] font-bold">
      <span className="md:hidden">Name &amp; number printing · Cash on Delivery</span>
      <span className="hidden md:inline">Name &amp; number printing on selected jerseys · Cash on Delivery across Bangladesh</span>
      {STORE.catalogIsSample && <span className="ml-2 hidden rounded bg-navy/10 px-1.5 py-0.5 text-[11px] font-extrabold md:inline">Preview store: sample products &amp; prices</span>}
    </p>
  </div>
);

/* ---------- Mobile menu ---------- */
export const MobileMenu = () => {
  const open = useUi((s) => s.menuOpen);
  const setOpen = useUi((s) => s.setMenuOpen);
  const setSearchOpen = useUi((s) => s.setSearchOpen);
  const [expanded, setExpanded] = useState<string | null>(null);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname, setOpen]);
  const wa = whatsappUrl('Hello Morise Sports!');
  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Menu" variant="left">
      <div className="p-4">
        <button onClick={() => { setOpen(false); setSearchOpen(true); }} className="field flex items-center gap-2 text-left text-muted">
          <Search className="h-5 w-5" /> Search jerseys, teams, gear
        </button>
      </div>
      <nav aria-label="Mobile" className="px-2">
        <ul>
          <li><Link to="/" className="block rounded-btn px-3 py-3 text-lg font-bold hover:bg-fg/5">Home</Link></li>
          <li><Link to="/c/shop" className="block rounded-btn px-3 py-3 text-lg font-bold hover:bg-fg/5">Shop all</Link></li>
          {NAV.map((item) => (
            <li key={item.label}>
              {item.children ? (
                <>
                  <button className="flex w-full items-center justify-between rounded-btn px-3 py-3 text-lg font-bold hover:bg-fg/5" aria-expanded={expanded === item.label} onClick={() => setExpanded(expanded === item.label ? null : item.label)}>
                    {item.label}
                    <ChevronDown className={cn('h-5 w-5 transition', expanded === item.label && 'rotate-180')} />
                  </button>
                  {expanded === item.label && (
                    <ul className="mb-2 ml-3 border-l-2 border-lime pl-3">
                      <li><Link to={item.to} className="block py-2 font-semibold">All {item.label.toLowerCase()}</Link></li>
                      {item.children.map((c) => <li key={c.label}><Link to={c.to} className="block py-2 font-semibold text-fg/80">{c.label}</Link></li>)}
                    </ul>
                  )}
                </>
              ) : (
                <Link to={item.to} className="block rounded-btn px-3 py-3 text-lg font-bold hover:bg-fg/5">{item.label}</Link>
              )}
            </li>
          ))}
          <li><Link to="/matchday-kit" className="block rounded-btn px-3 py-3 text-lg font-bold hover:bg-fg/5">Build your Matchday Kit</Link></li>
        </ul>
      </nav>
      <div className="mt-4 space-y-3 border-t border-line p-4">
        <div className="flex items-center justify-between">
          <span className="font-semibold">Theme</span>
          <ThemeToggle />
        </div>
        <Link to="/guides/size" className="block text-sm font-semibold">Size guide</Link>
        <Link to="/delivery" className="block text-sm font-semibold">Delivery</Link>
        <Link to="/faq" className="block text-sm font-semibold">Help &amp; FAQ</Link>
        {wa ? (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa w-full"><WhatsAppIcon /> Chat on WhatsApp</a>
        ) : (
          <p className="text-sm text-muted">WhatsApp chat <Placeholder label="number not set" /></p>
        )}
      </div>
    </Dialog>
  );
};

/* ---------- Bottom tab bar (mobile) ---------- */
export const BottomBar = () => {
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.qty, 0));
  const wish = useWishlist((s) => s.ids.length);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const item = 'flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-bold';
  const active = ({ isActive }: { isActive: boolean }) => cn(item, isActive ? 'text-fg' : 'text-muted');
  return (
    <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 pb-safe backdrop-blur lg:hidden">
      <div className="flex">
        <NavLink to="/" end className={active}><Home className="h-5 w-5" />Home</NavLink>
        <NavLink to="/c/shop" className={active}><Grid2x2 className="h-5 w-5" />Shop</NavLink>
        <NavLink to="/customize" className={active}><Shirt className="h-5 w-5" />Customize</NavLink>
        <NavLink to="/wishlist" className={active}>
          <span className="relative"><Heart className="h-5 w-5" />{wish > 0 && <span className="absolute -right-2 -top-1 h-2 w-2 rounded-full bg-cyan" />}</span>Wishlist
        </NavLink>
        <button onClick={() => setCartOpen(true)} className={cn(item, 'text-muted')} aria-label={`Bag, ${count} items`}>
          <span className="relative"><ShoppingBag className="h-5 w-5" />{count > 0 && <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-lime px-1 text-[10px] font-extrabold text-navy">{count}</span>}</span>
          Bag
        </button>
      </div>
    </nav>
  );
};

/* ---------- Cart lines (shared by drawer and cart page) ---------- */
export const CartLines = ({ compact = false }: { compact?: boolean }) => {
  const lines = useCart((s) => s.lines);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const removeGroup = useCart((s) => s.removeGroup);
  const rows = resolveLines(lines);
  const groups = new Set<string>();
  return (
    <ul className="divide-y divide-line">
      {rows.map(({ line, product }) => {
        const firstOfGroup = line.kitGroup && !groups.has(line.kitGroup);
        if (line.kitGroup) groups.add(line.kitGroup);
        const custom = describeCustomization(line.customization);
        return (
          <li key={line.key} className="py-4">
            {firstOfGroup && (
              <div className="mb-3 flex items-center justify-between rounded-btn bg-surface px-3 py-2 text-sm">
                <span className="font-bold">Matchday Kit</span>
                <button onClick={() => removeGroup(line.kitGroup!)} className="text-xs font-bold text-danger underline">Remove kit</button>
              </div>
            )}
            <div className="flex gap-3">
              <Link to={`/product/${product.slug}`} className={cn('image-well shrink-0 overflow-hidden rounded-btn p-1.5', compact ? 'h-20 w-20' : 'h-24 w-24 md:h-28 md:w-28')}>
                <ProductArt product={product} sleeve={line.sleeve} side={line.customization ? 'back' : 'front'}
                  print={line.customization ? { name: line.customization.name, number: line.customization.number, fontFamily: '"Barlow Condensed", Impact, sans-serif', fontWeight: 800, color: '#fff', badge: !!line.customization.badge } : undefined}
                  size={240} />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2">
                  <Link to={`/product/${product.slug}`} className="line-clamp-2 font-bold leading-snug hover:underline">{product.name}</Link>
                  <span className="shrink-0 font-extrabold">{taka(lineTotal(line))}</span>
                </div>
                <p className="mt-0.5 text-[13px] text-muted">
                  {[product.edition && EDITION_LABEL[product.edition], `Size ${line.size}`, line.sleeve && (line.sleeve === 'full' ? 'Full sleeve' : 'Half sleeve')].filter(Boolean).join(' · ')}
                </p>
                {custom && <p className="mt-0.5 text-[13px] font-semibold text-link">{custom} <span className="text-muted">(+{taka(line.customizationFee)})</span></p>}
                <div className="mt-2 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-btn border border-line" role="group" aria-label={`Quantity for ${product.name}`}>
                    <button className="grid h-9 w-9 place-items-center disabled:opacity-40" onClick={() => setQty(line.key, line.qty - 1)} disabled={line.qty <= 1} aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
                    <span className="w-8 text-center text-sm font-bold" aria-live="polite">{line.qty}</span>
                    <button className="grid h-9 w-9 place-items-center disabled:opacity-40" onClick={() => setQty(line.key, line.qty + 1)} disabled={line.qty >= 20} aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
                  </div>
                  <button onClick={() => remove(line.key)} className="inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-danger" aria-label={`Remove ${product.name}`}>
                    <Trash2 className="h-4 w-4" /> Remove
                  </button>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export const EmptyBag = ({ onNavigate }: { onNavigate?: () => void }) => (
  <div className="px-6 py-14 text-center">
    <ShoppingBag className="mx-auto h-12 w-12 text-muted" />
    <h3 className="mt-4 text-3xl">Your bag is empty</h3>
    <p className="mt-2 text-muted">Find your team’s jersey or build a kit for match day.</p>
    <div className="mt-6 flex flex-col gap-2">
      <Link to="/c/jerseys" onClick={onNavigate} className="btn-primary">Shop jerseys</Link>
      <Link to="/customize" onClick={onNavigate} className="btn-outline">Customize a jersey</Link>
    </div>
  </div>
);

/* ---------- Cart drawer ---------- */
export const CartDrawer = () => {
  const open = useUi((s) => s.cartOpen);
  const setOpen = useUi((s) => s.setCartOpen);
  const lines = useCart((s) => s.lines);
  const navigate = useNavigate();
  const t = cartTotals(lines);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname, setOpen]);
  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      title={`Your bag (${t.items})`}
      footer={lines.length ? (
        <div className="space-y-3">
          <div className="flex justify-between text-sm"><span className="text-muted">Subtotal</span><span className="font-extrabold">{taka(t.subtotal)}</span></div>
          <p className="text-[13px] text-muted">Delivery is calculated at checkout.</p>
          <button className="btn-primary w-full" onClick={() => { setOpen(false); navigate('/checkout'); }}>Checkout</button>
          <button className="btn-outline w-full" onClick={() => { setOpen(false); navigate('/cart'); }}>View bag</button>
        </div>
      ) : undefined}
    >
      {lines.length ? <div className="px-5"><CartLines compact /></div> : <EmptyBag onNavigate={() => setOpen(false)} />}
    </Dialog>
  );
};

/* ---------- Search ---------- */
export const searchProducts = (q: string) => {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const words = s.split(/\s+/);
  return PRODUCTS.filter((p) => {
    const team = TEAMS.find((t) => t.slug === p.team);
    const hay = [p.name, team?.name, team?.short, team?.league, p.edition && EDITION_LABEL[p.edition], p.sport, p.type, p.kit, p.season].filter(Boolean).join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
};

export const SearchDialog = () => {
  const open = useUi((s) => s.searchOpen);
  const setOpen = useUi((s) => s.setSearchOpen);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const results = useMemo(() => searchProducts(q).slice(0, 6), [q]);
  const go = (to: string) => { setOpen(false); setQ(''); navigate(to); };
  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Search" variant="center">
      <form className="p-5" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`); }}>
        <label htmlFor="site-search" className="sr-only">Search products</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <input id="site-search" data-autofocus value={q} onChange={(e) => setQ(e.target.value)} className="field pl-11" placeholder="Try “Argentina”, “retro”, “cricket”" autoComplete="off" />
        </div>
        {q && (
          <ul className="mt-4 divide-y divide-line">
            {results.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => go(`/product/${p.slug}`)} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-fg/5">
                  <span className="image-well h-14 w-14 shrink-0 rounded-btn p-1"><ProductArt product={p} size={160} /></span>
                  <span className="flex-1 font-semibold">{p.name}</span>
                  <span className="font-extrabold">{taka(p.price)}</span>
                </button>
              </li>
            ))}
            {!results.length && <li className="py-6 text-center text-muted">No matches yet. Try a team or “jersey”.</li>}
          </ul>
        )}
        {!q && (
          <div className="mt-5">
            <p className="eyebrow text-muted">Popular teams</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TEAMS.slice(0, 8).map((t) => (
                <button key={t.slug} type="button" onClick={() => go(`/team/${t.slug}`)} className="chip">{t.name}</button>
              ))}
            </div>
          </div>
        )}
      </form>
    </Dialog>
  );
};

/* ---------- Footer ---------- */
export const Footer = () => {
  const wa = whatsappUrl('Hello Morise Sports!');
  const [simple, setSimple] = useState(() => { try { return localStorage.getItem('morise-simple') === '1'; } catch { return false; } });
  const toggleSimple = () => {
    const v = !simple;
    try { localStorage.setItem('morise-simple', v ? '1' : '0'); } catch { /* ignore */ }
    setSimple(v);
    window.location.reload();
  };
  const col = 'space-y-2.5 text-sm text-white/75';
  return (
    <footer className="stadium-bg mt-auto pb-20 text-white lg:pb-0">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo onDark />
          <p className="mt-4 max-w-sm font-display text-3xl font-extrabold uppercase leading-none">Your Team. Your Game. <span className="text-lime">Your Identity.</span></p>
          <p className="mt-4 max-w-sm text-sm text-white/70">Jerseys, custom printing and sports gear, delivered with Cash on Delivery across Bangladesh.</p>
          <div className="mt-5">
            {wa ? (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa"><WhatsAppIcon /> Questions about an order? WhatsApp us</a>
            ) : (
              <p className="text-sm text-white/70">Questions about an order? WhatsApp us <Placeholder label="number not set" /></p>
            )}
          </div>
        </div>
        <div>
          <h2 className="mb-4 text-xl">Shop</h2>
          <ul className={col}>
            <li><Link to="/c/football" className="hover:text-white">Football</Link></li>
            <li><Link to="/c/cricket" className="hover:text-white">Cricket</Link></li>
            <li><Link to="/c/retro" className="hover:text-white">Retro jerseys</Link></li>
            <li><Link to="/customize" className="hover:text-white">Customize a jersey</Link></li>
            <li><Link to="/matchday-kit" className="hover:text-white">Matchday Kit</Link></li>
            <li><Link to="/offers" className="hover:text-white">Offers &amp; combos</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-xl">Help</h2>
          <ul className={col}>
            <li><Link to="/guides/size" className="hover:text-white">Size guide</Link></li>
            <li><Link to="/guides/quality" className="hover:text-white">Player vs Fan edition</Link></li>
            <li><Link to="/delivery" className="hover:text-white">Delivery</Link></li>
            <li><Link to="/returns" className="hover:text-white">Returns &amp; exchange</Link></li>
            <li><Link to="/faq" className="hover:text-white">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-xl">Company</h2>
          <ul className={col}>
            <li><Link to="/about" className="hover:text-white">About us</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
            <li><Link to="/privacy" className="hover:text-white">Privacy</Link></li>
            <li><Link to="/terms" className="hover:text-white">Terms</Link></li>
            <li><button onClick={toggleSimple} className="text-left hover:text-white" aria-pressed={simple}>{simple ? 'Turn 3D back on' : 'Simpler view (no 3D)'}</button></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-[13px] text-white/60 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Morise Sports. {STORE.tagline}</p>
          <p>Payment: Cash on Delivery · WhatsApp order</p>
        </div>
      </div>
      {!WHATSAPP_NUMBER && <span className="sr-only">WhatsApp number is not configured yet.</span>}
    </footer>
  );
};
