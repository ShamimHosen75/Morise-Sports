import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Banknote, MessageCircle, RefreshCw, Shirt } from 'lucide-react';
import { COMBOS, PRODUCTS, TEAMS, productById } from '../data/catalog';
import { ProductArt } from '../components/art/ProductArt';
import { ProductGrid } from '../components/commerce/ProductCard';
import { ThreeBoundary, use3D } from '../components/three/JerseyStage';
import { CUSTOMIZATION, validateName, validateNumber } from '../config/customization';
import { RETURNS } from '../config/business';
import { Placeholder } from '../components/ui/Placeholder';
import { prefersReducedMotion } from '../lib/capabilities';
import { useInView, useMediaQuery } from '../lib/hooks';
import { taka, cn } from '../lib/format';

const ShowcaseScene = lazy(() => import('../components/three/ShowcaseScene'));

const SectionHead = ({ eyebrow, title, to, cta }: { eyebrow: string; title: string; to?: string; cta?: string }) => (
  <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
    <div>
      <p className="eyebrow text-link">{eyebrow}</p>
      <h2 className="mt-1.5 text-[34px] md:text-[52px]">{title}</h2>
    </div>
    {to && <Link to={to} className="hidden shrink-0 items-center gap-1.5 font-bold text-fg hover:underline md:inline-flex">{cta} <ArrowRight className="h-4 w-4" /></Link>}
  </div>
);

/* ---------- Shop by sport ---------- */
const SPORTS = [
  { title: 'Football', to: '/c/football', productId: 'p02', copy: 'Clubs, nations, retro' },
  { title: 'Cricket', to: '/c/cricket', productId: 'p19', copy: 'Bangladesh & more' },
  { title: 'Sportswear', to: '/c/sportswear', productId: 'p23', copy: 'Training & tracksuits' },
  { title: 'Accessories', to: '/c/accessories', productId: 'a03', copy: 'Balls, socks, bags' },
];

export const ShopBySport = () => (
  <section id="shop-by-sport" className="container-page scroll-mt-24 py-12 md:py-16">
    <SectionHead eyebrow="Shop by sport" title="Pick your game" to="/c/shop" cta="Shop all" />
    <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
      {SPORTS.map((s) => {
        const p = productById(s.productId)!;
        return (
          <Link key={s.title} to={s.to} className="group relative overflow-hidden rounded-card bg-navy p-4 text-white md:p-6">
            <div aria-hidden className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-cyan/20 blur-2xl transition group-hover:bg-lime/25" />
            <div className="relative mx-auto aspect-square w-[80%] transition duration-300 group-hover:-translate-y-1 group-hover:scale-105">
              <ProductArt product={p} size={360} alt="" />
            </div>
            <h3 className="relative mt-2 text-[26px] md:text-3xl">{s.title}</h3>
            <p className="relative pr-6 text-sm text-white/70">{s.copy}</p>
            <ArrowRight className="absolute bottom-5 right-5 h-5 w-5 text-lime transition group-hover:translate-x-1" />
          </Link>
        );
      })}
    </div>
  </section>
);

/* ---------- Shop by club & country ---------- */
const TEAM_TABS = [
  { id: 'clubs', label: 'Clubs', filter: (t: (typeof TEAMS)[number]) => t.kind === 'club' },
  { id: 'nations', label: 'Nations', filter: (t: (typeof TEAMS)[number]) => t.kind === 'nation' && t.sport === 'football' },
  { id: 'cricket', label: 'Cricket', filter: (t: (typeof TEAMS)[number]) => t.sport === 'cricket' },
];

export const TeamRail = () => {
  const [tab, setTab] = useState('clubs');
  const teams = TEAMS.filter(TEAM_TABS.find((t) => t.id === tab)!.filter);
  return (
    <section className="bg-surface py-12 md:py-16">
      <div className="container-page">
        <SectionHead eyebrow="Shop by club & country" title="Find your team" />
        <div className="mb-5 inline-flex rounded-full border border-line bg-surface-2 p-1" role="tablist" aria-label="Team type">
          {TEAM_TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={cn('min-h-[40px] rounded-full px-5 text-sm font-bold transition', tab === t.id ? 'bg-navy text-white dark:bg-lime dark:text-navy' : 'text-fg/70 hover:text-fg')}>
              {t.label}
            </button>
          ))}
        </div>
        <ul key={tab} className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0 lg:grid-cols-6">
          {teams.map((t, i) => {
            const count = PRODUCTS.filter((p) => p.team === t.slug).length;
            return (
              <li key={t.slug} className="w-[42%] shrink-0 snap-start animate-rise sm:w-[32%] md:w-auto" style={{ animationDelay: `${i * 40}ms` }}>
                <Link to={`/team/${t.slug}`} className="card flex flex-col items-center gap-3 p-5 text-center transition hover:-translate-y-0.5 hover:border-fg/40">
                  <span aria-hidden className="grid h-16 w-16 place-items-center rounded-full font-display text-xl font-extrabold ring-1 ring-black/10"
                    style={{ background: `linear-gradient(135deg, ${t.colors[0]} 50%, ${t.colors[1]} 50%)` }}>
                    <span className="rounded bg-white/90 px-1 text-sm text-navy">{t.short}</span>
                  </span>
                  <span className="font-bold leading-tight">{t.name}</span>
                  <span className="text-[12px] text-muted">{count} item{count === 1 ? '' : 's'}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

/* ---------- New arrivals ---------- */
export const NewArrivals = () => (
  <section className="container-page py-12 md:py-16">
    <SectionHead eyebrow="New arrivals" title="Fresh for the season" to="/c/new-arrivals" cta="See all new" />
    <ProductGrid products={PRODUCTS.filter((p) => p.isNew).slice(0, 8)} />
  </section>
);

/* ---------- Scroll showcase (SB-02) ---------- */
const STEPS = [
  { title: 'More than just a jersey.', copy: 'Every jersey can be turned around, zoomed and checked before you buy.' },
  { title: 'Pick your cut.', copy: 'Player Edition is slim and light for playing. Fan Edition is relaxed for every day.', link: { to: '/guides/quality', label: 'Compare editions' } },
  { title: 'Your name here.', copy: `Add a name up to ${CUSTOMIZATION.name.maxLength} letters and a number from ${CUSTOMIZATION.number.min} to ${CUSTOMIZATION.number.max}, printed in approved zones.` },
  { title: 'Made for match day.', copy: 'See it live in 3D, then order with Cash on Delivery.', link: { to: '/customize', label: 'Customize your jersey' } },
];

export const Showcase = () => {
  const trigger = useRef<HTMLElement>(null);
  const desktop = useMediaQuery('(min-width: 1024px)');
  const [ref, near] = useInView<HTMLDivElement>('300px', true);
  const product = productById('p22')!;
  const print = useMemo(() => ({ name: 'YOUR NAME', number: '10', fontFamily: '"Barlow Condensed", Impact, sans-serif', fontWeight: 800, color: '#C6FF32' }), []);
  const show3D = desktop && use3D() && !prefersReducedMotion();

  if (!desktop || !show3D) {
    // Mobile / reduced motion: static frames in a snap scroller.
    return (
      <section className="stadium-bg py-12 text-white">
        <div className="container-page">
          <p className="eyebrow text-cyan">The Morise jersey</p>
          <h2 className="mt-1.5 text-[34px] md:text-[52px]">More than just a jersey.</h2>
        </div>
        <ul className="no-scrollbar container-page mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
          {STEPS.map((s, i) => (
            <li key={s.title} className="w-[78%] shrink-0 snap-center rounded-card bg-navy-raised p-4 sm:w-[60%] md:w-[45%] lg:w-[24%]">
              <div className="aspect-square p-4">
                <ProductArt product={product} side={i >= 2 ? 'back' : 'front'} print={i >= 2 ? print : undefined} size={480} alt="" />
              </div>
              <h3 className="text-2xl">{s.title}</h3>
              <p className="mt-1 text-sm text-white/75">{s.copy}</p>
              {s.link && <Link to={s.link.to} className="mt-3 inline-flex font-bold text-lime underline underline-offset-2">{s.link.label}</Link>}
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section ref={trigger} className="stadium-bg relative text-white" style={{ height: '250vh' }} aria-label="Jersey showcase">
      <a href="#after-showcase" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-lime focus:px-3 focus:py-2 focus:text-navy">Skip showcase</a>
      <div ref={ref} className="sticky top-[72px] grid h-[calc(100vh-72px)] grid-cols-2 items-center">
        <div className="h-full">
          {near && (
            <ThreeBoundary fallback={<div className="grid h-full place-items-center p-16"><ProductArt product={product} size={720} /></div>}>
              <Suspense fallback={null}>
                <ShowcaseScene trigger={trigger} design={product.jersey!} print={print} />
              </Suspense>
            </ThreeBoundary>
          )}
        </div>
        <div className="pr-12" />
      </div>
      <ol className="absolute inset-0 left-1/2 pr-[max(2rem,calc((100vw-1376px)/2))]">
        {STEPS.map((s) => (
          <li key={s.title} className="flex h-[62.5vh] flex-col justify-center pl-8">
            <h3 className="text-[clamp(44px,5vw,72px)]">{s.title}</h3>
            <p className="mt-3 max-w-md text-[17px] text-white/80">{s.copy}</p>
            {s.link && <Link to={s.link.to} className={cn('mt-5 w-fit', s.link.to === '/customize' ? 'btn-primary' : 'font-bold text-lime underline underline-offset-4')}>{s.link.label}</Link>}
          </li>
        ))}
      </ol>
      <span id="after-showcase" className="absolute bottom-0" />
    </section>
  );
};

/* ---------- Customizer teaser with live 2D preview ---------- */
export const CustomizerTeaser = () => {
  const product = productById('p22')!;
  const [name, setName] = useState('RAFI');
  const [num, setNum] = useState('7');
  const nameOk = validateName(name).ok;
  const numOk = validateNumber(num).ok;
  const print = useMemo(() => ({ name: nameOk ? name : '', number: numOk ? num : '', fontFamily: '"Barlow Condensed", Impact, sans-serif', fontWeight: 800, color: '#C6FF32' }), [name, num, nameOk, numOk]);
  return (
    <section className="bg-navy py-12 text-white md:py-20">
      <div className="container-page grid items-center gap-8 lg:grid-cols-2">
        <div className="order-2 lg:order-1">
          <p className="eyebrow text-cyan">Jersey customizer</p>
          <h2 className="mt-2 text-[44px] leading-[0.92] md:text-[72px]">Your name.<br />Your number.<br /><span className="text-lime">Your game.</span></h2>
          <p className="mt-4 max-w-md text-white/75">Type it here and watch it print. Open the full customizer for 3D, fonts, colours and badges.</p>
          <div className="mt-6 grid max-w-md grid-cols-[1fr_96px] gap-3">
            <div>
              <label htmlFor="teaser-name" className="field-label text-white">Name</label>
              <input id="teaser-name" value={name} maxLength={CUSTOMIZATION.name.maxLength + 2} onChange={(e) => setName(e.target.value.toUpperCase())} aria-invalid={!nameOk} className="field border-white/20 bg-navy-raised text-white" />
            </div>
            <div>
              <label htmlFor="teaser-num" className="field-label text-white">Number</label>
              <input id="teaser-num" value={num} inputMode="numeric" maxLength={2} onChange={(e) => setNum(e.target.value)} aria-invalid={!numOk} className="field border-white/20 bg-navy-raised text-white" />
            </div>
          </div>
          {(!nameOk || !numOk) && <p className="mt-2 text-sm font-semibold text-red-300">{validateName(name).message ?? validateNumber(num).message}</p>}
          <Link to={`/customize/${product.slug}?name=${encodeURIComponent(nameOk ? name : '')}&number=${numOk ? num : ''}`} className="btn-primary mt-6">Open the customizer <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="order-1 mx-auto aspect-square w-full max-w-[480px] lg:order-2">
          <ProductArt product={product} side="back" print={print} size={720} alt={`Preview: ${name || 'no name'} ${num}`} />
        </div>
      </div>
    </section>
  );
};

/* ---------- Player vs Fan ---------- */
export const EditionCompare = () => (
  <section className="container-page py-12 md:py-16">
    <SectionHead eyebrow="Know before you buy" title="Player or Fan edition?" to="/guides/quality" cta="Full quality guide" />
    <div className="grid gap-4 md:grid-cols-2">
      {[
        { t: 'Player Edition', p: productById('p01')!, points: ['Slim athletic cut', 'Lightweight, breathable match fabric', 'Heat-applied details', 'Size up if you prefer a looser fit'], to: '/c/player-edition' },
        { t: 'Fan Edition', p: productById('p02')!, points: ['Relaxed regular fit', 'Soft, durable everyday fabric', 'Stitched or printed details', 'True to size'], to: '/c/fan-edition' },
      ].map((e) => (
        <div key={e.t} className="card grid grid-cols-[110px_1fr] items-center gap-4 p-5 md:grid-cols-[160px_1fr] md:p-6">
          <div className="image-well aspect-square rounded-opt p-2"><ProductArt product={e.p} size={320} alt="" /></div>
          <div>
            <h3 className="text-[28px]">{e.t}</h3>
            <ul className="mt-2 space-y-1 text-sm text-fg/85">{e.points.map((x) => <li key={x}>• {x}</li>)}</ul>
            <Link to={e.to} className="mt-3 inline-flex font-bold text-link underline underline-offset-2">Shop {e.t}</Link>
          </div>
        </div>
      ))}
    </div>
    <p className="mt-3 text-[13px] text-muted">General guidance. Exact fabric and fit depend on the supplier of each jersey.</p>
  </section>
);

/* ---------- Matchday kit + combos ---------- */
export const KitAndOffers = () => {
  const today = new Date().toISOString().slice(0, 10);
  const active = COMBOS.filter((c) => c.endsAt >= today).slice(0, 2);
  return (
    <section className="bg-surface py-12 md:py-16">
      <div className="container-page grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Link to="/matchday-kit" className="group relative overflow-hidden rounded-panel bg-navy p-6 text-white md:p-10">
          <p className="eyebrow text-cyan">Build your matchday kit</p>
          <h2 className="mt-2 max-w-sm text-[40px] md:max-w-[55%] md:text-[56px]">Jersey, shorts, socks. Sorted.</h2>
          <p className="mt-3 max-w-sm text-white/75 md:max-w-[52%]">Pick a jersey and add the gear around it. Every item and price is shown before you add the kit to your bag.</p>
          <span className="btn-primary mt-6">Start building <ArrowRight className="h-4 w-4" /></span>
          <div aria-hidden className="pointer-events-none absolute -bottom-6 right-4 hidden w-[38%] max-w-[300px] grid-cols-2 gap-2 opacity-90 transition group-hover:-translate-y-1 md:grid">
            {['p22', 'a01', 'a02', 'a03'].map((id) => <div key={id} className="aspect-square rounded-opt bg-navy-raised p-2"><ProductArt product={productById(id)!} size={240} alt="" /></div>)}
          </div>
        </Link>
        <div className="flex flex-col gap-4">
          <h2 className="text-[34px]">Combo offers</h2>
          {active.map((c) => (
            <Link key={c.slug} to="/offers" className="card flex items-center gap-4 p-4 hover:border-fg/40">
              <div className="flex -space-x-6">
                {c.productIds.slice(0, 3).map((id) => <div key={id} className="image-well h-16 w-16 rounded-opt p-1 ring-2 ring-surface-2"><ProductArt product={productById(id)!} size={160} alt="" /></div>)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{c.title}</p>
                <p className="text-sm text-muted">Ends {new Date(c.endsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
              </div>
              <span className="font-extrabold">{taka(c.price)}</span>
            </Link>
          ))}
          <Link to="/offers" className="font-bold text-link underline underline-offset-2">All offers</Link>
        </div>
      </div>
    </section>
  );
};

/* ---------- Trust strip ---------- */
export const TrustStrip = () => (
  <section className="container-page py-12">
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {[
        { icon: Banknote, t: 'Cash on Delivery', c: 'Pay when it arrives, across Bangladesh.' },
        { icon: MessageCircle, t: 'Order on WhatsApp', c: 'Talk to a real person before you pay.' },
        { icon: Shirt, t: 'Name & number printing', c: 'Live preview before you order.' },
        { icon: RefreshCw, t: 'Size exchange', c: RETURNS.summary.split('.')[0] + '.', placeholder: RETURNS.placeholder },
      ].map(({ icon: Icon, t, c, placeholder }) => (
        <li key={t} className="flex flex-col gap-2 rounded-card border border-line p-4 md:flex-row md:p-5">
          <Icon className="h-7 w-7 shrink-0 text-link" />
          <div>
            <p className="font-bold">{t}{placeholder && <Placeholder />}</p>
            <p className="text-sm text-muted">{c}</p>
          </div>
        </li>
      ))}
    </ul>
  </section>
);
