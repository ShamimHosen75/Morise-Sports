import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_PRODUCT_IDS, EDITION_LABEL, productById, teamBySlug } from '../data/catalog';
import type { Product } from '../types';
import { ProductArt } from '../components/art/ProductArt';
import { ThreeBoundary } from '../components/three/JerseyStage';
import { canAutoload3D, prefersReducedMotion } from '../lib/capabilities';
import { useInView, useMediaQuery } from '../lib/hooks';
import { taka, cn } from '../lib/format';

const StadiumScene = lazy(() => import('../components/three/StadiumScene'));

const heroProducts = HERO_PRODUCT_IDS.map(productById).filter((p): p is Product => !!p && !!p.jersey);

export const Hero = () => {
  const [index, setIndex] = useState(0);
  const [load3D, setLoad3D] = useState(false);
  const [ready, setReady] = useState(false);
  const [sectionRef, inView] = useInView<HTMLElement>('0px');
  const scrollRef = useRef<HTMLElement>(null);
  const mobile = !useMediaQuery('(min-width: 1024px)');
  const still = prefersReducedMotion();
  const p = heroProducts[index];
  const team = teamBySlug(p.team);

  // Load 3D after first paint, when the browser is idle (poster stays the LCP element).
  useEffect(() => {
    if (!canAutoload3D()) return;
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const id = ric ? ric(() => setLoad3D(true), { timeout: 1500 }) : window.setTimeout(() => setLoad3D(true), 600);
    return () => { if (!ric) window.clearTimeout(id); };
  }, []);

  const go = (d: number) => setIndex((i) => (i + d + heroProducts.length) % heroProducts.length);

  const setRefs = (el: HTMLElement | null) => {
    (sectionRef as React.MutableRefObject<HTMLElement | null>).current = el;
    (scrollRef as React.MutableRefObject<HTMLElement | null>).current = el;
  };

  return (
    <section
      ref={setRefs}
      aria-label="Featured jerseys"
      className="stadium-bg relative isolate overflow-hidden text-white"
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}
    >
      {/* Ghost wordmark */}
      <div aria-hidden className="pointer-events-none absolute right-0 top-[38%] -z-10 hidden -translate-y-1/2 select-none font-display text-[19vw] font-extrabold uppercase leading-none text-white/[0.035] lg:block">Morise</div>

      <div className="container-page relative grid lg:static min-h-[calc(100svh-104px)] grid-rows-[auto_1fr_auto] gap-4 pb-6 pt-8 lg:min-h-[680px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-[1fr_auto] lg:gap-x-8 lg:pt-12 xl:min-h-[760px]">
        {/* Copy */}
        <div className="relative z-10 self-center lg:row-span-1">
          <p className="eyebrow text-cyan">The Morise Sports experience</p>
          <h1 className="mt-3 text-[clamp(52px,13vw,68px)] leading-[0.9] tracking-[-0.01em] lg:text-[clamp(72px,7.2vw,104px)]">
            Born to play.<br /><span className="text-lime">Built to win.</span>
          </h1>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-white/80">
            Wear your passion. Discover statement jerseys, premium sportswear, and essential gear for every game.
          </p>
          <div className="mt-6 flex flex-col gap-3 md:flex-row">
            <Link to="/c/jerseys" className="btn-primary px-6">Shop Jerseys</Link>
            <Link to="/customize" className="btn-outline-light px-6">Customize Your Jersey</Link>
          </div>
        </div>

        {/* Stage */}
        <div className="relative -mx-4 h-[min(52vh,440px)] [mask-image:radial-gradient(ellipse_75%_70%_at_50%_50%,#000_60%,transparent)] md:mx-0 lg:absolute lg:inset-0 lg:mx-0 lg:h-auto lg:[mask-image:none]">
          {/* Poster (LCP + fallback) */}
          <div className={cn('absolute inset-0 grid place-items-center transition-opacity duration-700 lg:left-[46%] lg:pb-24', ready ? 'opacity-0' : 'opacity-100')} aria-hidden={ready}>
            <div aria-hidden className="absolute bottom-[8%] left-1/2 h-8 w-1/2 -translate-x-1/2 rounded-[50%] bg-black/40 blur-xl" />
            <div className={cn('h-[86%] w-[86%] max-w-[520px]', !still && 'animate-float')}>
              <ProductArt key={p.id} product={p} size={720} eager drawn alt={`${p.name}`} />
            </div>
          </div>
          {load3D && (
            <ThreeBoundary fallback={null}>
              <Suspense fallback={null}>
                <div className={cn('absolute inset-0 transition-opacity duration-700', ready ? 'opacity-100' : 'opacity-0')}>
                  <StadiumScene design={p.jersey!} sleeve="half" index={index} active={inView} still={still} mobile={mobile} offsetX={mobile ? 0 : 1.35} scrollTrigger={scrollRef} onReady={() => setReady(true)} />
                </div>
              </Suspense>
            </ThreeBoundary>
          )}
        </div>

        {/* Bottom bar: product switcher */}
        <div className="relative z-10 flex flex-col gap-4 border-t border-white/10 pt-4 lg:col-span-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => go(-1)} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Previous jersey"><ChevronLeft className="h-5 w-5" /></button>
            <div className="flex gap-2" role="tablist" aria-label="Choose a featured jersey">
              {heroProducts.map((hp, i) => (
                <button
                  key={hp.id}
                  role="tab"
                  aria-selected={i === index}
                  aria-label={hp.name}
                  onClick={() => setIndex(i)}
                  className={cn('h-12 w-12 rounded-btn border-2 bg-navy-raised p-1 transition md:h-14 md:w-14', i === index ? 'border-lime' : 'border-white/15 hover:border-white/40')}
                >
                  <ProductArt product={hp} size={160} alt="" />
                </button>
              ))}
            </div>
            <button onClick={() => go(1)} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Next jersey"><ChevronRight className="h-5 w-5" /></button>
          </div>
          <div className="min-w-0 flex-1 lg:px-6" aria-live="polite">
            <p className="truncate font-display text-2xl font-extrabold uppercase leading-none">{p.name}</p>
            <p className="mt-1 text-sm text-white/70">
              {[team?.name, p.edition && EDITION_LABEL[p.edition]].filter(Boolean).join(' · ')} · <span className="font-bold text-lime">{taka(p.price)}</span> ·{' '}
              <Link to={`/product/${p.slug}`} className="font-semibold text-white underline underline-offset-2">View jersey</Link>
            </p>
          </div>
          <a href="#shop-by-sport" className="hidden items-center gap-2 text-sm text-white/70 hover:text-white lg:inline-flex">
            Scroll to explore <ArrowDown className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>
  );
};
