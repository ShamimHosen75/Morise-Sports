import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HeroLookbook } from './HeroLookbook';
import { prefersReducedMotion } from '../lib/capabilities';
import { useInView } from '../lib/hooks';

gsap.registerPlugin(ScrollTrigger);

/**
 * Stadium hero: headline and calls to action on the left, the Matchday Club lookbook on the right
 * (real jersey photos on a turntable, faded neighbours, collection view). The lookbook drifts as the page scrolls.
 */
export const Hero = () => {
  const [sectionRef, inView] = useInView<HTMLElement>('0px');
  const still = prefersReducedMotion();
  const parallax = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);

  // Scroll: the lookbook drifts up a little, the ghost wordmark slides the other way.
  useLayoutEffect(() => {
    if (still) return;
    const ctx = gsap.context(() => {
      const trigger = { trigger: sectionRef.current, start: 'top top', end: 'bottom top', scrub: 0.6 };
      gsap.to(parallax.current, { yPercent: -8, ease: 'none', scrollTrigger: trigger });
      gsap.to(ghost.current, { xPercent: -18, ease: 'none', scrollTrigger: trigger });
    });
    return () => ctx.revert();
  }, [still, sectionRef]);

  return (
    <section ref={sectionRef} aria-label="Featured jerseys" className="stadium-bg relative isolate overflow-hidden text-white">
      {/* Ghost wordmark */}
      <div ref={ghost} aria-hidden className="pointer-events-none absolute right-0 top-[38%] -z-10 hidden -translate-y-1/2 select-none font-display text-[19vw] font-extrabold uppercase leading-none text-white/[0.035] lg:block">Morise</div>

      <div className="container-page relative grid grid-cols-[minmax(0,1fr)] gap-4 pb-6 pt-8 lg:min-h-[680px] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-x-8 lg:pb-10 lg:pt-12 xl:min-h-[760px]">
        {/* Copy */}
        <div className="relative z-10 self-center">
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
          <a href="#shop-by-sport" className="mt-10 hidden items-center gap-2 text-sm text-white/70 hover:text-white lg:inline-flex">
            Scroll to explore <ArrowDown className="h-4 w-4" />
          </a>
        </div>

        {/* Matchday Club lookbook */}
        <div className="relative -mx-4 h-[min(64svh,540px)] min-h-[420px] md:mx-0 lg:h-auto lg:min-h-[600px]">
          <div ref={parallax} className="absolute inset-0">
            <HeroLookbook inView={inView} />
          </div>
        </div>
      </div>
    </section>
  );
};
