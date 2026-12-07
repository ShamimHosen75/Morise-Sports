import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Banknote, MessageCircle, RefreshCw, Shirt } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { COMBOS, EDITION_LABEL, PRODUCTS, TEAMS, productById, productBySlug, teamBySlug } from '../data/catalog';
import { CUSTOMIZABLE, useCustomizerJersey, useSelectedJersey } from '../stores/selectedJersey';
import type { Product } from '../types';
import { ProductArt, PrintOverlay, photoFor, type PrintSpec } from '../components/art/ProductArt';
import { JerseyFaces, JerseyTurn, hasBackPhoto } from '../components/art/JerseyTurn';
import { ProductGrid } from '../components/commerce/ProductCard';
import { CUSTOMIZATION, validateName, validateNumber } from '../config/customization';
import { RETURNS } from '../config/business';
import { Placeholder } from '../components/ui/Placeholder';
import { prefersReducedMotion } from '../lib/capabilities';
import { useMediaQuery } from '../lib/hooks';
import { taka, cn, isLightColor } from '../lib/format';

gsap.registerPlugin(ScrollTrigger);

const SectionHead = ({ eyebrow, title, to, cta }: { eyebrow: string; title: string; to?: string; cta?: string }) => (
  <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
    <div>
      <p className="eyebrow text-link">{eyebrow}</p>
      <h2 className="mt-1.5 text-[34px] md:text-[52px]">{title}</h2>
    </div>
    {to && <Link to={to} className="hidden shrink-0 items-center gap-1.5 font-bold text-fg hover:underline md:inline-flex">{cta} <ArrowRight className="h-4 w-4" /></Link>}
  </div>
);

/* ---------- Shop by range ---------- */
/** First listed product among the slugs (falls back to any product with a photo). */
const pick = (...slugs: string[]) => slugs.map(productBySlug).find(Boolean) ?? PRODUCTS[0];

const RANGES = [
  { title: 'Club jerseys', to: '/c/clubs', product: () => pick('arsenal-home-player-version-26-27', 'liverpool-home-player-version-26-27'), copy: '20 clubs, 26/27 kits' },
  { title: 'National teams', to: '/c/national-teams', product: () => pick('argentina-home-26-player', 'brazil-away-26-player'), copy: 'World Cup 2026' },
  { title: 'Player Version', to: '/c/player-edition', product: () => pick('barcelona-home-player-version-26-27', 'real-madrid-home-player-version-26-27'), copy: 'Slim match cut' },
  { title: 'Fan Kits', to: '/c/fan-edition', product: () => pick('liverpool-home-fan-kit-26-27', 'arsenal-home-fan-kit-26-27'), copy: 'Jersey + shorts' },
];

export const ShopBySport = () => (
  <section id="shop-by-sport" className="container-page scroll-mt-24 py-12 md:py-16">
    <SectionHead eyebrow="Shop by range" title="Pick your kit" to="/c/shop" cta="Shop all" />
    <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
      {RANGES.map((s) => {
        const p = s.product();
        const back = p.gallery?.[1];
        return (
          <Link key={s.title} to={s.to} className="group relative overflow-hidden rounded-card bg-navy p-4 text-white md:p-6">
            <div aria-hidden className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-cyan/20 blur-2xl transition duration-500 group-hover:scale-150 group-hover:bg-lime/25" />
            <div className="relative mx-auto aspect-square w-[80%] transition duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.06]">
              <ProductArt product={p} size={360} alt="" className={cn('absolute inset-0 transition-opacity duration-500', back && 'group-hover:opacity-0')} />
              {back && <img src={back} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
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

const LIVE_TABS = TEAM_TABS.filter((t) => TEAMS.some(t.filter));

export const TeamRail = () => {
  const [tab, setTab] = useState('clubs');
  const teams = TEAMS.filter(TEAM_TABS.find((t) => t.id === tab)!.filter);
  return (
    <section className="bg-surface py-12 md:py-16">
      <div className="container-page">
        <SectionHead eyebrow="Shop by club & country" title="Find your team" />
        <div className="mb-5 inline-flex rounded-full border border-line bg-surface-2 p-1" role="tablist" aria-label="Team type">
          {LIVE_TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={cn('min-h-[40px] rounded-full px-5 text-sm font-bold transition', tab === t.id ? 'bg-navy text-white dark:bg-lime dark:text-navy' : 'text-fg/70 hover:text-fg')}>
              {t.label}
            </button>
          ))}
        </div>
        <ul key={tab} className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0 lg:grid-cols-6">
          {teams.map((t, i) => {
            const items = PRODUCTS.filter((p) => p.team === t.slug);
            const count = items.length;
            const shirt = items.find((p) => p.edition === 'player') ?? items[0];
            return (
              <li key={t.slug} className="w-[42%] shrink-0 snap-start animate-rise sm:w-[32%] md:w-auto" style={{ animationDelay: `${i * 40}ms` }}>
                <Link to={`/team/${t.slug}`} className="group card flex flex-col items-center gap-3 p-5 text-center transition hover:-translate-y-0.5 hover:border-fg/40">
                  <span aria-hidden className="image-well grid h-20 w-20 place-items-center overflow-hidden rounded-full p-2 ring-2 transition duration-300 group-hover:scale-110" style={{ ['--tw-ring-color' as string]: t.colors[0] }}>
                    <ProductArt product={shirt} size={160} alt="" className="transition duration-500 group-hover:rotate-[-6deg]" />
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
  { title: 'More than just a jersey.', copy: 'Real photos of every jersey, front and back, so you see exactly what arrives.' },
  { title: 'Pick your cut.', copy: 'Player Version is slim and light for playing. Fan and Master Versions are relaxed for every day.', link: { to: '/guides/quality', label: 'Compare editions' } },
  { title: 'Your name here.', copy: `Add a name up to ${CUSTOMIZATION.name.maxLength} letters and a number from ${CUSTOMIZATION.number.min} to ${CUSTOMIZATION.number.max}, printed in approved zones.` },
  { title: 'Made for match day.', copy: 'Crests and details up close. Preview your print, then order with Cash on Delivery.', link: { to: '/customize', label: 'Customize your jersey' } },
];

const SHOWCASE_PRINT: PrintSpec = { name: 'YOUR NAME', number: '10', fontFamily: '"Barlow Condensed", Impact, sans-serif', fontWeight: 800, color: '#F5D547' };
const showcaseProduct = () => productById('p33') ?? PRODUCTS.find(hasBackPhoto) ?? PRODUCTS[0];

export const Showcase = () => {
  const trigger = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const faces = useRef<HTMLDivElement>(null);
  const printLayer = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const desktop = useMediaQuery('(min-width: 1024px)');
  const still = prefersReducedMotion();
  const product = showcaseProduct();
  const back = photoFor(product, 'back');
  const crest = product.gallery?.[2];
  const animated = desktop && !still;

  // One scrubbed timeline over the pinned section: the real photos turn, get printed and zoom to the crest.
  useLayoutEffect(() => {
    if (!animated) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: { trigger: trigger.current, start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
      tl.fromTo(stage.current, { scale: 0.78, rotateY: -28, yPercent: 8 }, { scale: 1, rotateY: 0, yPercent: 0, duration: 1 })
        .fromTo(glow.current, { scale: 0.6, autoAlpha: 0.3 }, { scale: 1, autoAlpha: 1, duration: 1 }, 0)
        .to(faces.current, { rotateY: 180, duration: 1 })
        .fromTo(printLayer.current, { autoAlpha: 0, scale: 1.35 }, { autoAlpha: 1, scale: 1, duration: 0.7, ease: 'back.out(2)' })
        .to({}, { duration: 0.3 })
        .to(faces.current, { rotateY: 360, duration: 1 })
        .fromTo(detail.current, { autoAlpha: 0, scale: 0.4, rotate: -25 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.8, ease: 'back.out(1.6)' }, '-=0.4')
        .to(stage.current, { xPercent: -8, scale: 0.92, duration: 0.8 }, '<');
      gsap.utils.toArray<HTMLElement>('[data-step]', trigger.current).forEach((el) => {
        gsap.fromTo(el, { autoAlpha: 0.25, y: 30 }, { autoAlpha: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 45%', scrub: true } });
      });
    }, trigger);
    return () => ctx.revert();
  }, [animated]);

  if (!animated) {
    // Mobile / reduced motion: the same story as photo frames in a snap scroller.
    const frames = [
      <ProductArt key="f" product={product} size={480} alt="" />,
      <ProductArt key="b" product={product} side="back" size={480} alt="" />,
      <ProductArt key="p" product={product} side="back" print={SHOWCASE_PRINT} size={480} alt="" />,
      crest ? <img key="c" src={crest} alt="" loading="lazy" decoding="async" className="h-full w-full rounded-full object-cover" /> : <ProductArt key="c" product={product} size={480} alt="" />,
    ];
    return (
      <section className="stadium-bg py-12 text-white">
        <div className="container-page">
          <p className="eyebrow text-cyan">The Morise jersey</p>
          <h2 className="mt-1.5 text-[34px] md:text-[52px]">More than just a jersey.</h2>
        </div>
        <ul className="no-scrollbar container-page mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
          {STEPS.map((s, i) => (
            <li key={s.title} className="w-[78%] shrink-0 snap-center rounded-card bg-navy-raised p-4 sm:w-[60%] md:w-[45%] lg:w-[24%]">
              <div className="aspect-square p-4">{frames[i]}</div>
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
    <section ref={trigger} className="stadium-bg relative text-white" style={{ height: '300vh' }} aria-label="Jersey showcase">
      <a href="#after-showcase" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-lime focus:px-3 focus:py-2 focus:text-navy">Skip showcase</a>
      <div className="sticky top-[72px] grid h-[calc(100vh-72px)] grid-cols-2 items-center">
        <div className="relative grid h-full place-items-center [perspective:1600px]">
          <div ref={glow} aria-hidden className="absolute h-[60%] w-[60%] rounded-full bg-[radial-gradient(circle,rgba(198,255,50,.2),rgba(0,207,234,.12)_45%,transparent_70%)] blur-2xl" />
          <div ref={stage} className="relative h-[72%] w-[72%] max-w-[600px] [transform-style:preserve-3d]">
            <JerseyFaces ref={faces} product={product}
              backExtra={back && <div ref={printLayer} className="absolute inset-0 opacity-0"><PrintOverlay print={SHOWCASE_PRINT} /></div>} />
          </div>
          {crest && (
            <div ref={detail} className="absolute bottom-[12%] right-[6%] h-[34%] w-[34%] max-w-[260px] overflow-hidden rounded-full opacity-0 shadow-2xl ring-4 ring-lime/80">
              <img src={crest} alt={`${product.name}, crest close-up`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </div>
          )}
        </div>
        <div className="pr-12" />
      </div>
      <ol className="absolute inset-0 left-1/2 pr-[max(2rem,calc((100vw-1376px)/2))]">
        {STEPS.map((s) => (
          <li key={s.title} data-step className="flex h-[75vh] flex-col justify-center pl-8">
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

/* ---------- Customizer teaser with live preview on the real back photo ---------- */
interface TeaserProps {
  /** Show this jersey. Without it the teaser shows the jersey the shopper last picked anywhere on the site. */
  product?: Product;
  /** Let the shopper switch jerseys right here (homepage). */
  picker?: boolean;
  id?: string;
}

export const CustomizerTeaser = ({ product: fixed, picker = !fixed, id = 'customizer' }: TeaserProps) => {
  const remembered = useCustomizerJersey();
  const select = useSelectedJersey((s) => s.select);
  const product = fixed ?? remembered;
  const [name, setName] = useState('RAFI');
  const [num, setNum] = useState('7');
  const [side, setSide] = useState<'front' | 'back'>('back');
  // A newly picked jersey turns to its back so the print shows straight away.
  useEffect(() => setSide('back'), [product.id]);
  const nameOk = validateName(name).ok;
  const numOk = validateNumber(num).ok;
  const print = useMemo(() => ({ name: nameOk ? name : '', number: numOk ? num : '', fontFamily: '"Barlow Condensed", Impact, sans-serif', fontWeight: 800, color: product.jersey && isLightColor(product.jersey.base) ? '#071526' : '#FFFFFF' }), [name, num, nameOk, numOk, product]);
  const meta = [teamBySlug(product.team)?.name, product.edition && EDITION_LABEL[product.edition]].filter(Boolean).join(' · ');
  return (
    <section id={id} className="scroll-mt-20 bg-navy py-12 text-white md:py-20">
      <div className="container-page grid items-center gap-8 lg:grid-cols-2">
        <div className="order-2 min-w-0 lg:order-1">
          <p className="eyebrow text-cyan">Jersey customizer</p>
          <h2 className="mt-2 text-[44px] leading-[0.92] md:text-[72px]">Your name.<br />Your number.<br /><span className="text-lime">Your game.</span></h2>
          <p className="mt-4 max-w-md text-white/75">Type it here and watch it print on the real jersey. Open the full customizer for fonts, colours and badges.</p>
          <div className="mt-5 max-w-md">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-white/55">{fixed ? 'This jersey' : 'Your jersey'}</p>
            <p className="font-bold" aria-live="polite">{product.name}</p>
            {meta && <p className="text-sm text-white/60">{meta}</p>}
            {picker && (
              <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" role="group" aria-label="Choose a jersey">
                {[product, ...CUSTOMIZABLE.filter((p) => p.id !== product.id).slice(0, 11)].map((p) => (
                  <button key={p.id} onClick={() => select(p)} aria-pressed={p.id === product.id} aria-label={p.name} title={p.name}
                    className={cn('h-14 w-14 shrink-0 rounded-opt border-2 bg-white/95 p-1 transition', p.id === product.id ? 'border-lime' : 'border-transparent opacity-70 hover:opacity-100')}>
                    <ProductArt product={p} size={120} alt="" />
                  </button>
                ))}
                <Link to={`/customize/${product.slug}`} className="grid h-14 shrink-0 place-items-center rounded-opt border-2 border-white/15 px-3 text-[12px] font-bold text-white/80 hover:border-lime hover:text-white">All {CUSTOMIZABLE.length}</Link>
              </div>
            )}
          </div>
          <div className="mt-6 grid max-w-md grid-cols-[1fr_96px] gap-3">
            <div>
              <label htmlFor={`${id}-name`} className="field-label text-white">Name</label>
              <input id={`${id}-name`} value={name} maxLength={CUSTOMIZATION.name.maxLength + 2} onFocus={() => setSide('back')} onChange={(e) => { setName(e.target.value.toUpperCase()); setSide('back'); }} aria-invalid={!nameOk} className="field border-white/20 bg-navy-raised text-white" />
            </div>
            <div>
              <label htmlFor={`${id}-num`} className="field-label text-white">Number</label>
              <input id={`${id}-num`} value={num} inputMode="numeric" maxLength={2} onFocus={() => setSide('back')} onChange={(e) => { setNum(e.target.value); setSide('back'); }} aria-invalid={!numOk} className="field border-white/20 bg-navy-raised text-white" />
            </div>
          </div>
          {(!nameOk || !numOk) && <p className="mt-2 text-sm font-semibold text-red-300">{validateName(name).message ?? validateNumber(num).message}</p>}
          <Link to={`/customize/${product.slug}?name=${encodeURIComponent(nameOk ? name : '')}&number=${numOk ? num : ''}`} className="btn-primary mt-6">Open the customizer <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="order-1 mx-auto w-full max-w-[480px] lg:order-2">
          <div key={product.id} className="aspect-square w-full animate-rise" role="img" aria-label={`Preview: ${name || 'no name'} ${num} on the back of the ${product.name}`}>
            <JerseyTurn product={product} side={side} print={print} draggable onSideChange={setSide} />
          </div>
          <div className="mt-3 flex justify-center gap-2">
            {(['front', 'back'] as const).map((s) => (
              <button key={s} onClick={() => setSide(s)} aria-pressed={side === s}
                className={cn('min-h-[40px] rounded-full px-5 text-sm font-bold capitalize transition', side === s ? 'bg-lime text-navy' : 'bg-white/10 text-white hover:bg-white/20')}>{s}</button>
            ))}
          </div>
          <p className="mt-2 text-center text-[12px] text-white/50">Drag the jersey to turn it around.</p>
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

/* ---------- Fan Kits (jersey + shorts) + combos ---------- */
const fanKits = () => PRODUCTS.filter((p) => p.edition === 'fan' && p.variantGroup).slice(0, 3);

export const KitAndOffers = () => {
  const today = new Date().toISOString().slice(0, 10);
  const active = COMBOS.filter((c) => c.endsAt >= today).slice(0, 2);
  const kits = fanKits();
  return (
    <section className="bg-surface py-12 md:py-16">
      <div className={cn('container-page grid gap-5', active.length > 0 && 'lg:grid-cols-[1.2fr_1fr]')}>
        <Link to="/c/fan-edition" className="group relative overflow-hidden rounded-panel bg-navy p-6 text-white md:min-h-[380px] md:p-10">
          <p className="eyebrow text-cyan">Fan Kits</p>
          <h2 className="mt-2 max-w-sm text-[40px] md:max-w-[48%] md:text-[56px]">Jersey and shorts. Sorted.</h2>
          <p className="mt-3 max-w-sm text-white/75 md:max-w-[46%]">Every Fan Kit comes as a set with the matching shorts, for 20 clubs.</p>
          <span className="btn-primary mt-6">Shop Fan Kits <ArrowRight className="h-4 w-4" /></span>
          <div aria-hidden className="pointer-events-none relative mt-8 h-44 md:absolute md:bottom-6 md:right-6 md:mt-0 md:h-[78%] md:w-[48%]">
            {kits.map((k, i) => (
              <div key={k.id}
                className="absolute bottom-0 left-1/2 aspect-square h-full -translate-x-1/2 transition duration-500 ease-out"
                style={{ transform: `translateX(calc(-50% + ${(i - 1) * 34}%)) rotate(${(i - 1) * 8}deg) scale(${i === 1 ? 1 : 0.86})`, zIndex: i === 1 ? 2 : 1 }}>
                <div className={cn('h-full w-full transition duration-500 ease-out', i === 0 && 'group-hover:-translate-x-[18%] group-hover:-rotate-6', i === 2 && 'group-hover:translate-x-[18%] group-hover:rotate-6', i === 1 && 'group-hover:-translate-y-[6%] group-hover:scale-105')}>
                  <ProductArt product={k} size={480} alt="" />
                </div>
              </div>
            ))}
          </div>
        </Link>
        {active.length > 0 && (
          <div className="flex flex-col gap-4">
            <h2 className="text-[34px]">Combo offers</h2>
            {active.map((c) => (
              <Link key={c.slug} to="/offers" className="card flex items-center gap-4 p-4 hover:border-fg/40">
                <div className="flex -space-x-6">
                  {c.productIds.map(productById).filter((x): x is NonNullable<typeof x> => !!x).slice(0, 3).map((x) => <div key={x.id} className="image-well h-16 w-16 rounded-opt p-1 ring-2 ring-surface-2"><ProductArt product={x} size={160} alt="" /></div>)}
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
        )}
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
