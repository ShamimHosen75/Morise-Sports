/**
 * "Matchday Club" lookbook: one jersey at a time on a turntable (real front and back photos), the previous
 * and next looks faded at the sides, and a collection view of every look that zooms back into a look.
 *
 * Motion ownership: each look's wrapper (position/scale/opacity) ← GSAP tweens on index/mode change;
 * the centre look's card rotation ← one rAF loop (auto-turn, drag, scrubber); desktop scroll ← ScrollTrigger
 * pin that maps scroll progress to the look index. Reduced motion: no pin, no auto-turn, instant moves.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LOOKS, type Look } from '../data/lookbook';
import { prefersReducedMotion } from '../lib/capabilities';
import { useInView, useMediaQuery } from '../lib/hooks';
import { cn, taka } from '../lib/format';

gsap.registerPlugin(ScrollTrigger);

type Mode = 'detail' | 'grid';
const N = LOOKS.length;
const TURN_SPEED = 26; // degrees per second, close to the reference turntable
const FILM_FRAMES = 24;
const SIDE_SWEEP = 0.36; // 0 = even turn; higher = longer pause on front/back
const pad = (n: number) => String(n).padStart(2, '0');

interface Slot { x: number; y: number; scale: number; autoAlpha: number }

/** Where look i sits for the current index/mode, relative to the stage centre. */
const slotFor = (i: number, index: number, mode: Mode, hover: number | null, w: number, h: number, size: number, mobile: boolean): Slot => {
  if (mode === 'grid') {
    const cols = mobile ? 4 : N;
    const rows = Math.ceil(N / cols);
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, N - row * cols);
    const col = i - row * cols;
    const cell = Math.min((w * (mobile ? 0.94 : 0.88)) / cols, h * (mobile ? 0.17 : 0.24));
    const x = (col - (inRow - 1) / 2) * cell;
    const y = h * (mobile ? 0.1 : 0.07) + (row - (rows - 1) / 2) * cell * 1.08;
    return { x, y, scale: (cell * 1.12) / size, autoAlpha: hover === null || hover === i ? 1 : 0.28 };
  }
  const d = i - index;
  const y = h * (mobile ? 0.035 : 0.03);
  if (d === 0) return { x: 0, y, scale: 1, autoAlpha: 1 };
  const side = Math.sign(d);
  if (Math.abs(d) === 1) return { x: side * w * (mobile ? 0.47 : 0.3), y: y - h * 0.04, scale: mobile ? 0.5 : 0.56, autoAlpha: 0.2 };
  return { x: side * w * (mobile ? 0.8 : 0.56), y: y - h * 0.04, scale: 0.42, autoAlpha: 0 };
};

/** Tiny turntable strip under the degree readout: the look squashed as it would be at each angle. */
const Filmstrip = ({ look }: { look: Look }) => (
  <>
    {Array.from({ length: FILM_FRAMES }, (_, f) => {
      const a = (f / FILM_FRAMES) * Math.PI * 2;
      const back = Math.cos(a) < 0;
      return (
        <span key={f} className="grid h-4 w-2 place-items-center">
          <img src={back ? look.back : look.front} alt="" draggable={false} loading="lazy" className="h-3.5 w-3.5 max-w-none object-contain opacity-70" style={{ transform: `scaleX(${Math.max(0.14, Math.abs(Math.cos(a)))})` }} />
        </span>
      );
    })}
  </>
);

export const Lookbook = () => {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<Mode>('detail');
  const [hover, setHover] = useState<number | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [headerH, setHeaderH] = useState(64);
  const mobile = !useMediaQuery('(min-width: 1024px)');
  const reduced = prefersReducedMotion();
  const pinned = !mobile && !reduced;

  const [sectionRef, inView] = useInView<HTMLElement>('0px');
  const stageRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadeRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const degRef = useRef<HTMLSpanElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const angle = useRef(0);
  const holdUntil = useRef(0); // auto-turn pauses until this time (after a drag)
  const dragging = useRef(false);
  const indexRef = useRef(0);
  const modeRef = useRef<Mode>('detail');
  const inViewRef = useRef(false);
  const stRef = useRef<ScrollTrigger | null>(null);
  const suppress = useRef(false);
  const prev = useRef<{ index: number; mode: Mode } | null>(null);

  indexRef.current = index;
  modeRef.current = mode;
  inViewRef.current = inView;
  const look = LOOKS[index];
  // One line like the reference, shrunk for long club names so it never runs into the jersey.
  const titleSize = Math.round(Math.max(28, Math.min(mobile ? 44 : 84, mobile ? box.w * 0.095 : box.w * 0.05, ((mobile ? box.w * 0.62 : box.w * 0.3) / Math.max(1, look.name.length)) * 1.9)));
  const size = mobile ? Math.min(box.h * 0.5, box.w * 0.8) : Math.min(box.h * 0.74, box.w * 0.48, 780);

  // Measure the stage and the sticky header (the section fills the screen below it).
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      setBox({ w: el.clientWidth, h: el.clientHeight });
      setHeaderH(Math.round(document.querySelector('header')?.getBoundingClientRect().height ?? 64));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Place every look. Index/mode changes glide like the reference; hover and resize settle quickly.
  useLayoutEffect(() => {
    if (!box.w || !size) return;
    const p = prev.current;
    const big = !!p && (p.index !== index || p.mode !== mode);
    prev.current = { index, mode };
    LOOKS.forEach((_, i) => {
      const el = itemRefs.current[i];
      if (!el) return;
      const s = slotFor(i, index, mode, hover, box.w, box.h, size, mobile);
      if (!p || reduced) gsap.set(el, s);
      else gsap.to(el, { ...s, duration: big ? 1.05 : 0.4, ease: big ? 'expo.inOut' : 'power2.out', overwrite: 'auto' });
    });
  }, [index, mode, hover, box.w, box.h, size, mobile, reduced]);

  // A look that leaves the centre turns back to its front; the new centre look starts facing front.
  useEffect(() => {
    LOOKS.forEach((_, i) => {
      if (i === index) return;
      const card = cardRefs.current[i];
      if (!card) return;
      const r = Number(gsap.getProperty(card, 'rotationY')) || 0;
      if (r === 0) return;
      gsap.to(card, { rotationY: r > 180 ? 360 : 0, duration: reduced ? 0 : 0.9, ease: 'power3.out', onComplete: () => { gsap.set(card, { rotationY: 0 }); } });
      shadeRefs.current[i]?.forEach((s) => s && gsap.to(s, { opacity: 0, duration: 0.4 }));
    });
    angle.current = 0;
  }, [index, reduced]);

  // Turntable loop: auto-turn the centre look, keep the degree readout and scrubber marker in sync.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let shown = -1;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const turning = !reduced && !dragging.current && now > holdUntil.current && modeRef.current === 'detail' && inViewRef.current && !document.hidden;
      if (turning) angle.current += TURN_SPEED * dt;
      angle.current = ((angle.current % 360) + 360) % 360;
      const a = angle.current;
      if (a !== shown) {
        shown = a;
        const i = indexRef.current;
        const card = cardRefs.current[i];
        // Linger on the front and back photos and sweep quickly through side-on, where a flat photo has no depth.
        const rad = (a * Math.PI) / 180;
        const shown3d = a - (SIDE_SWEEP * 180 / Math.PI) * Math.sin(2 * rad);
        if (card && !gsap.isTweening(card)) gsap.set(card, { rotationY: shown3d });
        // Darken the face as it turns side-on so the photo reads as a solid shirt.
        const side = Math.abs(Math.sin((shown3d * Math.PI) / 180));
        shadeRefs.current[i]?.forEach((s) => { if (s) s.style.opacity = String(side * 0.55); });
        if (degRef.current) degRef.current.textContent = `${pad(Math.round(a) % 360).padStart(3, '0')}°`;
        if (markerRef.current && trackRef.current) markerRef.current.style.left = `${(a / 360) * (trackRef.current.clientWidth - 12)}px`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  // Desktop: pin the section and let page scroll step through the looks (like the reference).
  useEffect(() => {
    const el = sectionRef.current;
    if (!pinned || !el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: `top ${headerH}px`,
      end: () => `+=${(N - 1) * window.innerHeight * 0.5}`,
      pin: true,
      anticipatePin: 1,
      snap: { snapTo: 1 / (N - 1), duration: { min: 0.15, max: 0.5 }, delay: 0.12, ease: 'power2.out' },
      onUpdate: (self) => {
        if (suppress.current || modeRef.current !== 'detail') return;
        const i = Math.round(self.progress * (N - 1));
        if (i !== indexRef.current) setIndex(i);
      },
    });
    stRef.current = st;
    return () => { st.kill(); stRef.current = null; };
  }, [pinned, headerH, sectionRef]);

  const go = useCallback((i: number) => {
    const next = Math.max(0, Math.min(N - 1, i));
    setIndex(next);
    const st = stRef.current;
    if (st) {
      suppress.current = true;
      window.scrollTo({ top: st.start + (next / (N - 1)) * (st.end - st.start), behavior: 'instant' as ScrollBehavior });
      requestAnimationFrame(() => requestAnimationFrame(() => { suppress.current = false; }));
    }
  }, []);

  const keepFocus = () => sectionRef.current?.focus({ preventScroll: true });
  const openLook = (i: number) => { setHover(null); setMode('detail'); go(i); keepFocus(); };
  const openGrid = () => { setHover(null); setMode('grid'); };

  // Drag the centre jersey (or the scrubber) to turn it by hand.
  const startTurnDrag = (e: React.PointerEvent, scrub: boolean) => {
    if (mode !== 'detail') return;
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    dragging.current = true;
    let lastX = e.clientX;
    const setFromScrub = (x: number) => {
      const r = trackRef.current!.getBoundingClientRect();
      angle.current = Math.max(0, Math.min(359, ((x - r.left) / r.width) * 360));
    };
    if (scrub) setFromScrub(e.clientX);
    const move = (ev: PointerEvent) => {
      if (scrub) setFromScrub(ev.clientX);
      else angle.current -= (ev.clientX - lastX) * 0.55;
      lastX = ev.clientX;
    };
    const up = () => {
      dragging.current = false;
      holdUntil.current = performance.now() + 1800;
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  const turnHalf = () => { angle.current = angle.current < 90 || angle.current > 270 ? 180 : 0; holdUntil.current = performance.now() + 2500; };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); if (mode === 'detail') go(index + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (mode === 'detail') go(index - 1); }
    else if (e.key === 'Escape' && mode === 'grid') setMode('detail');
  };

  const detail = mode === 'detail';
  const fade = (on: boolean, delay = 0) => ({
    className: cn('transition-[opacity,transform,visibility] duration-500 ease-ui', on ? 'visible opacity-100 translate-y-0' : 'invisible opacity-0 translate-y-2'),
    style: { transitionDelay: on ? `${delay}ms` : '0ms' },
  });

  return (
    <section
      ref={sectionRef}
      id="lookbook"
      aria-label="Matchday Club lookbook"
      aria-roledescription="carousel"
      tabIndex={-1}
      onKeyDown={onKey}
      className="relative isolate overflow-hidden bg-bg text-fg outline-none"
      // Fill the screen below the sticky header (and above the phone bottom bar).
      style={{ height: mobile ? `max(560px, calc(100svh - ${headerH}px - 64px - env(safe-area-inset-bottom)))` : `max(600px, calc(100svh - ${headerH}px))` }}
    >
      {/* Stage: every look lives here and is moved between carousel and collection layouts. */}
      <div ref={stageRef} className="absolute inset-0 touch-pan-y select-none">
        {LOOKS.map((l, i) => {
          const d = i - index;
          const isCentre = detail && d === 0;
          const clickable = !detail || Math.abs(d) === 1;
          return (
            <div
              key={l.product.id}
              ref={(el) => { itemRefs.current[i] = el; }}
              className="absolute left-1/2 top-1/2 will-change-transform"
              style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, perspective: size * 2.4, visibility: 'hidden' }}
              onPointerEnter={() => { if (!detail) setHover(i); }}
              onPointerLeave={() => { if (!detail) setHover((h) => (h === i ? null : h)); }}
            >
              <div
                ref={(el) => { cardRefs.current[i] = el; }}
                className={cn('relative h-full w-full [transform-style:preserve-3d]', isCentre && 'cursor-grab active:cursor-grabbing')}
                onPointerDown={isCentre ? (e) => startTurnDrag(e, false) : undefined}
              >
                {[l.front, l.back].map((src, face) => (
                  <div key={face} className="absolute inset-0 [backface-visibility:hidden]" style={face ? { transform: 'rotateY(180deg)' } : undefined}>
                    <img
                      src={src}
                      alt={face ? '' : `${l.name} ${l.kit} jersey`}
                      draggable={false}
                      loading={i < 3 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="h-full w-full object-contain drop-shadow-[0_24px_30px_rgba(7,21,38,0.18)]"
                    />
                    <div
                      ref={(el) => { (shadeRefs.current[i] ??= [])[face] = el; }}
                      aria-hidden
                      className="pointer-events-none absolute inset-0 opacity-0"
                      style={{
                        background: 'linear-gradient(90deg, rgba(7,21,38,.9), rgba(7,21,38,.15) 55%, rgba(7,21,38,.7))',
                        WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`,
                        WebkitMaskSize: 'contain', maskSize: 'contain',
                        WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
                        WebkitMaskPosition: 'center', maskPosition: 'center',
                      }}
                    />
                  </div>
                ))}
              </div>
              {/* Floor shadow */}
              <div aria-hidden className={cn('absolute -bottom-[2%] left-1/2 h-[5%] w-[46%] -translate-x-1/2 rounded-[50%] bg-navy/15 blur-md transition-opacity duration-500 dark:bg-black/40', isCentre ? 'opacity-100' : 'opacity-0')} />
              {clickable && (
                <button
                  type="button"
                  className="absolute inset-[12%] rounded-card"
                  aria-label={detail ? `${d < 0 ? 'Previous' : 'Next'} look: ${l.name}` : `Open look ${i + 1}: ${l.name} ${l.kit}`}
                  onClick={() => openLook(i)}
                  onFocus={() => { if (!detail) setHover(i); }}
                  onBlur={() => { if (!detail) setHover(null); }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* ---------- Look (detail) overlay ---------- */}
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden={!detail}>
        <div className="container-page relative h-full">
          {/* Top-left: collection toggle, look counter, name, turntable readout, specs */}
          <div className="pointer-events-auto absolute left-4 top-5 max-w-[46%] md:left-6 lg:top-8 xl:left-8">
            <button {...fade(detail)} onClick={openGrid} tabIndex={detail ? 0 : -1} className={cn(fade(detail).className, 'eyebrow group flex items-center gap-2 text-[11px] text-fg')}>
              Collection <span className="text-link">01 / 01</span>
              <span className="grid h-6 w-5 place-items-center rounded-[3px] border border-fg/70 transition group-hover:border-link"><img src={look.front} alt="" className="h-4 w-4 object-contain" /></span>
            </button>

            <p {...fade(detail, 60)} className={cn(fade(detail, 60).className, 'eyebrow mt-5 text-[11px] lg:mt-8')}>
              Look <span className="text-link">{pad(index + 1)} / {pad(N)}</span>
            </p>
            <div {...fade(detail, 90)}>
              <h2 key={index} className="animate-rise mt-1 whitespace-nowrap italic leading-[0.9] tracking-[0.005em]" style={{ fontSize: titleSize }}>
                {look.name}
              </h2>
            </div>

            <div {...fade(detail, 120)} className={cn(fade(detail, 120).className, 'mt-4 hidden items-center gap-3 sm:flex')}>
              <p className="eyebrow min-w-[92px] text-[11px] tabular-nums"><span ref={degRef}>000°</span> / 360°</p>
              <div
                ref={trackRef}
                role="slider"
                tabIndex={detail ? 0 : -1}
                aria-label="Turn the jersey"
                aria-valuemin={0}
                aria-valuemax={360}
                aria-valuenow={0}
                onPointerDown={(e) => startTurnDrag(e, true)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.stopPropagation(); e.preventDefault(); angle.current += e.key === 'ArrowRight' ? 15 : -15; holdUntil.current = performance.now() + 2500; }
                }}
                className="relative flex cursor-ew-resize touch-none items-center"
              >
                <Filmstrip look={look} />
                <span ref={markerRef} aria-hidden className="absolute left-0 top-1/2 h-6 w-3 -translate-y-1/2 rounded-[3px] border-[1.5px] border-fg" />
              </div>
              {reduced && (
                <button onClick={turnHalf} className="icon-btn h-8 w-8" aria-label="Show the other side"><RotateCw className="h-4 w-4" /></button>
              )}
            </div>

            <dl {...fade(detail, 180)} className={cn(fade(detail, 180).className, 'mt-5 hidden grid-cols-[88px_auto] gap-y-1.5 text-[11px] font-bold uppercase tracking-[0.08em] md:grid')}>
              <dt>Edition</dt><dd>{look.edition}</dd>
              <dt>Kit</dt><dd>{look.kit}</dd>
              <dt>Price</dt><dd className="tabular-nums">{taka(look.product.price)}{look.product.priceToConfirm && <span className="ml-1 text-muted">*</span>}</dd>
            </dl>
          </div>

          {/* Bottom: the piece in this look, with a link to buy it */}
          <div {...fade(detail, 220)} className={cn(fade(detail, 220).className, 'pointer-events-auto absolute inset-x-4 bottom-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 md:inset-x-6 lg:bottom-7')}>
            <span className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.08em]">
              <span aria-hidden className="h-3.5 w-3 rounded-[2px] ring-1 ring-fg/20" style={{ background: look.swatch }} />
              <span className="max-w-[56vw] truncate lg:max-w-none">{look.product.name}</span>
            </span>
            <Link to={`/product/${look.product.slug}`} tabIndex={detail ? 0 : -1} className="eyebrow text-[11px] text-muted underline-offset-4 transition hover:text-link hover:underline">View</Link>
            <Link to={`/product/${look.product.slug}`} tabIndex={detail ? 0 : -1} className="btn-primary btn-sm min-h-[36px] text-[13px] lg:hidden">Shop · {taka(look.product.price)}</Link>
          </div>

          {/* Bottom-right: look counter with prev / current / next thumbnails (opens the collection) */}
          <button {...fade(detail, 260)} onClick={openGrid} tabIndex={detail ? 0 : -1} className={cn(fade(detail, 260).className, 'pointer-events-auto absolute bottom-6 right-4 hidden items-center gap-3 md:right-6 lg:flex xl:right-8')} aria-label="Open the collection">
            <span className="eyebrow text-[11px]">Look <span className="text-link">{pad(index + 1)}/{pad(N)}</span></span>
            <span className="flex items-end gap-1">
              {[index - 1, index, index + 1].map((k) => (
                <span key={k} className={cn('grid h-7 w-6 place-items-center rounded-[3px]', k === index ? 'border border-fg/80' : 'opacity-35')}>
                  {LOOKS[k] && <img src={LOOKS[k].front} alt="" className="h-5 w-5 object-contain" />}
                </span>
              ))}
            </span>
          </button>

          {/* Phone: explicit previous / next */}
          <div {...fade(detail && mobile, 200)} className={cn(fade(detail && mobile, 200).className, 'pointer-events-auto absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between lg:hidden')}>
            <button onClick={() => { go(index - 1); }} disabled={index === 0} className="icon-btn bg-bg/70 backdrop-blur disabled:opacity-0" aria-label="Previous look"><ChevronLeft className="h-5 w-5" /></button>
            <button onClick={() => go(index + 1)} disabled={index === N - 1} className="icon-btn bg-bg/70 backdrop-blur disabled:opacity-0" aria-label="Next look"><ChevronRight className="h-5 w-5" /></button>
          </div>
        </div>
      </div>

      {/* ---------- Collection overlay ---------- */}
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden={detail}>
        <div className="container-page relative h-full">
          <div className="absolute inset-x-4 top-[9%] text-center md:inset-x-6 lg:top-[10%]">
            <p {...fade(!detail, 150)} className={cn(fade(!detail, 150).className, 'eyebrow text-[11px] text-link')}>Season 26/27</p>
            <h2 {...fade(!detail, 220)} className={cn(fade(!detail, 220).className, 'mt-3 text-[clamp(44px,12vw,64px)] italic leading-[0.9] lg:text-[clamp(64px,7vw,120px)]')}>Matchday Club</h2>
            <p {...fade(!detail, 290)} className={cn(fade(!detail, 290).className, 'eyebrow mt-4 text-[11px]')}>Pieces <span className="text-link">{N}</span></p>
          </div>
          <p {...fade(!detail, 350)} className={cn(fade(!detail, 350).className, 'eyebrow pointer-events-auto absolute inset-x-0 bottom-7 text-center text-[11px]')}>
            {N} looks · <button onClick={() => openLook(hover ?? index)} tabIndex={detail ? -1 : 0} className="text-link hover:underline">Discover</button>
          </p>
          <button {...fade(!detail, 350)} onClick={() => setMode('detail')} tabIndex={detail ? -1 : 0} className={cn(fade(!detail, 350).className, 'eyebrow pointer-events-auto absolute bottom-6 right-4 hidden items-center gap-2 text-[11px] md:right-6 lg:flex xl:right-8')} aria-label="Back to the current look">
            Collection <span className="text-link">01 / 01</span>
            <span className="grid h-7 w-6 place-items-center rounded-[3px] border border-fg/80"><img src={look.front} alt="" className="h-5 w-5 object-contain" /></span>
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">{detail ? `Look ${index + 1} of ${N}: ${look.name}, ${look.kit}, ${taka(look.product.price)}` : `Collection view, ${N} looks`}</p>
    </section>
  );
};
