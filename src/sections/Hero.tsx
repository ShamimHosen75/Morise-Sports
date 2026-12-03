import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HERO_PRODUCT_IDS, EDITION_LABEL, productById, teamBySlug } from '../data/catalog';
import type { Product } from '../types';
import { ProductArt } from '../components/art/ProductArt';
import { JerseyFaces, hasBackPhoto } from '../components/art/JerseyTurn';
import { prefersReducedMotion } from '../lib/capabilities';
import { useInView, useMediaQuery } from '../lib/hooks';
import { taka, cn } from '../lib/format';

gsap.registerPlugin(ScrollTrigger);

const heroProducts = HERO_PRODUCT_IDS.map(productById).filter((p): p is Product => !!p && hasBackPhoto(p));

/**
 * Stadium hero with the real jersey photos: each jersey slides in, turns around to show its back, turns
 * back and hands over to the next one. It tilts with the pointer and drifts as the page scrolls.
 */
export const Hero = () => {
  const [index, setIndex] = useState(0);
  const [sectionRef, inView] = useInView<HTMLElement>('0px');
  const desktop = useMediaQuery('(min-width: 1024px)');
  const still = prefersReducedMotion();
  const p = heroProducts[index];
  const team = teamBySlug(p.team);

  const parallax = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const enter = useRef<HTMLDivElement>(null);
  const faces = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const turn = useRef<gsap.core.Timeline | null>(null);

  const go = (d: number) => setIndex((i) => (i + d + heroProducts.length) % heroProducts.length);

  // Scroll: the jersey drifts up and shrinks a little, the ghost wordmark slides the other way.
  useLayoutEffect(() => {
    if (still) return;
    const ctx = gsap.context(() => {
      const trigger = { trigger: sectionRef.current, start: 'top top', end: 'bottom top', scrub: 0.6 };
      gsap.to(parallax.current, { yPercent: -14, scale: 0.9, ease: 'none', scrollTrigger: trigger });
      gsap.to(ghost.current, { xPercent: -18, ease: 'none', scrollTrigger: trigger });
    });
    return () => ctx.revert();
  }, [still, sectionRef]);

  // Each jersey: slide in, hold, turn to the back, hold, turn to the front, then the next jersey.
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(faces.current, { rotateY: 0 });
      if (still) return;
      gsap.fromTo(enter.current, { xPercent: 18, autoAlpha: 0, rotateY: -40, scale: 0.88 },
        { xPercent: 0, autoAlpha: 1, rotateY: 0, scale: 1, duration: 1, ease: 'power3.out' });
      turn.current = gsap.timeline({ delay: 2.4, onComplete: () => go(1) })
        .to(faces.current, { rotateY: 180, duration: 1.2, ease: 'power2.inOut' })
        .to(faces.current, { rotateY: 360, duration: 1.2, ease: 'power2.inOut' }, '+=2.2')
        .to({}, { duration: 1.4 });
    });
    return () => { turn.current = null; ctx.revert(); };
  }, [index, still]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pause the turntable while the hero is off screen.
  useEffect(() => { if (inView) turn.current?.resume(); else turn.current?.pause(); }, [inView, index]);

  // Pointer tilt (desktop).
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !desktop || still) return;
    const rx = gsap.quickTo(tilt.current, 'rotateX', { duration: 0.6, ease: 'power3.out' });
    const ry = gsap.quickTo(tilt.current, 'rotateY', { duration: 0.6, ease: 'power3.out' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 16);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
    };
    const leave = () => { rx(0); ry(0); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, [desktop, still, sectionRef]);

  return (
    <section
      ref={sectionRef}
      aria-label="Featured jerseys"
      className="stadium-bg relative isolate overflow-hidden text-white"
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}
    >
      {/* Ghost wordmark */}
      <div ref={ghost} aria-hidden className="pointer-events-none absolute right-0 top-[38%] -z-10 hidden -translate-y-1/2 select-none font-display text-[19vw] font-extrabold uppercase leading-none text-white/[0.035] lg:block">Morise</div>

      <div className="container-page relative grid lg:static min-h-[calc(100svh-104px)] grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr_auto] gap-4 pb-6 pt-8 lg:min-h-[680px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-[1fr_auto] lg:gap-x-8 lg:pt-12 xl:min-h-[760px]">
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

        {/* Stage: real photos, turned with GSAP */}
        <div className="relative -mx-4 h-[min(52vh,440px)] md:mx-0 lg:absolute lg:inset-0 lg:mx-0 lg:h-auto">
          <div ref={parallax} className="absolute inset-0 grid place-items-center lg:left-[46%] lg:pb-24">
            <div aria-hidden className="absolute left-1/2 top-1/2 h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(198,255,50,.22),rgba(0,207,234,.12)_45%,transparent_70%)] blur-2xl" />
            <div aria-hidden className="absolute bottom-[6%] left-1/2 h-8 w-1/2 -translate-x-1/2 rounded-[50%] bg-black/45 blur-xl" />
            <div className={cn('h-[86%] w-[86%] max-w-[540px]', !still && 'animate-float')}>
              <div className="h-full w-full [perspective:1600px]">
                <div ref={tilt} className="h-full w-full [transform-style:preserve-3d]">
                  <div ref={enter} key={p.id} className="h-full w-full [transform-style:preserve-3d]">
                    <JerseyFaces ref={faces} product={p} eager />
                  </div>
                </div>
              </div>
            </div>
          </div>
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
