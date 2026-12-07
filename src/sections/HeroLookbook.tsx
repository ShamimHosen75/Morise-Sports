/**
 * The hero's right side: the "Matchday Club" lookbook. One jersey at a time on a turntable (real front and
 * back photos), the previous and next looks faded at the sides, and a collection view of every look that
 * zooms back into a look. After a full turn it moves on to the next look.
 *
 * Motion ownership: each look's wrapper (position/scale/opacity) ← GSAP tweens on index/mode change;
 * the centre look's card rotation ← one rAF loop (auto-turn, drag, scrubber). Reduced motion: no auto-turn,
 * no auto-advance, instant moves.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LayoutGrid, RotateCw, X } from 'lucide-react';
import gsap from 'gsap';
import { LOOKS, type Look } from '../data/lookbook';
import { prefersReducedMotion } from '../lib/capabilities';
import { useMediaQuery } from '../lib/hooks';
import { cn, taka } from '../lib/format';
import { useSelectedJersey } from '../stores/selectedJersey';

type Mode = 'detail' | 'grid';
const N = LOOKS.length;
const TURN_SPEED = 24; // degrees per second: one full look (front, back, front) every 15 s
const FILM_FRAMES = 24;
const SWAY = 22; // the shirt never turns further than this from facing you, so it never goes paper-thin
const FADE_HALF = 10; // degrees either side of 90°/270° over which the front and back photos crossfade

/** Front-photo opacity for turntable angle a: 1 facing front, 0 facing back, a smooth crossfade between. */
const frontOpacity = (a: number) => {
  const c = Math.cos((a * Math.PI) / 180);
  const t = Math.min(1, Math.max(0, 0.5 + c / (2 * Math.sin((FADE_HALF * Math.PI) / 180))));
  return t * t * (3 - 2 * t);
};
const pad = (n: number) => String(n).padStart(2, '0');

interface Slot { x: number; y: number; scale: number; autoAlpha: number }

/** Where look i sits for the current index/mode, relative to the stage centre. */
const slotFor = (i: number, index: number, mode: Mode, hover: number | null, w: number, h: number, size: number, mobile: boolean): Slot => {
  if (mode === 'grid') {
    const cols = mobile ? 4 : 6;
    const rows = Math.ceil(N / cols);
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, N - row * cols);
    const col = i - row * cols;
    const cell = Math.min((w * 0.94) / cols, (h * 0.62) / rows);
    const x = (col - (inRow - 1) / 2) * cell;
    const y = h * 0.07 + (row - (rows - 1) / 2) * cell * 1.04;
    return { x, y, scale: (cell * 1.1) / size, autoAlpha: hover === null || hover === i ? 1 : 0.3 };
  }
  const d = (((i - index) % N) + N + Math.floor(N / 2)) % N - Math.floor(N / 2); // looks wrap around
  const y = -h * (mobile ? 0.07 : 0.08);
  if (d === 0) return { x: 0, y, scale: 1, autoAlpha: 1 };
  const side = Math.sign(d);
  if (Math.abs(d) === 1) return { x: side * w * (mobile ? 0.44 : 0.4), y: y - h * 0.03, scale: 0.5, autoAlpha: 0.22 };
  return { x: side * w * 0.75, y: y - h * 0.03, scale: 0.4, autoAlpha: 0 };
};

/** Tiny turntable strip next to the degree readout: the look squashed as it would be at each angle. */
const Filmstrip = ({ look }: { look: Look }) => (
  <>
    {Array.from({ length: FILM_FRAMES }, (_, f) => {
      const a = (f / FILM_FRAMES) * Math.PI * 2;
      return (
        <span key={f} className="grid h-4 w-2 place-items-center">
          <img src={Math.cos(a) < 0 ? look.back : look.front} alt="" draggable={false} loading="lazy" className="h-3.5 w-3.5 max-w-none object-contain opacity-80" style={{ transform: `rotateY(${SWAY * Math.sin(2 * a)}deg)` }} />
        </span>
      );
    })}
  </>
);

export const HeroLookbook = ({ inView }: { inView: boolean }) => {
  const [index, setIndex] = useState(0);
  const selectJersey = useSelectedJersey((s) => s.select);
  const [mode, setMode] = useState<Mode>('detail');
  const [hover, setHover] = useState<number | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const mobile = !useMediaQuery('(min-width: 1024px)');
  const reduced = prefersReducedMotion();

  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadeRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const faceRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const degRef = useRef<HTMLSpanElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const angle = useRef(0);
  const turned = useRef(0); // degrees turned on the current look (auto-advance after a full turn)
  const holdUntil = useRef(0);
  const dragging = useRef(false);
  const pointerOver = useRef(false);
  const indexRef = useRef(0);
  const modeRef = useRef<Mode>('detail');
  const inViewRef = useRef(false);
  const prev = useRef<{ index: number; mode: Mode } | null>(null);

  indexRef.current = index;
  modeRef.current = mode;
  inViewRef.current = inView;
  const look = LOOKS[index];
  const size = mobile ? Math.min(box.h * 0.66, box.w * 0.62) : Math.min(box.h * 0.6, box.w * 0.56, 560);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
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
      if (!p || reduced) { gsap.set(el, s); return; }
      // A look that wraps from one edge to the other jumps while hidden instead of crossing the stage.
      const wraps = Math.abs(Number(gsap.getProperty(el, 'x')) - s.x) > box.w && s.autoAlpha === 0;
      if (wraps) gsap.set(el, s);
      else gsap.to(el, { ...s, duration: big ? 1.4 : 0.4, ease: big ? 'power3.inOut' : 'power2.out', overwrite: 'auto' });
    });
  }, [index, mode, hover, box.w, box.h, size, mobile, reduced]);

  // A look that leaves the centre turns back to its front; the new centre look starts facing front.
  useEffect(() => {
    LOOKS.forEach((_, i) => {
      if (i === index) return;
      const card = cardRefs.current[i];
      if (!card) return;
      const faces = faceRefs.current[i];
      faces?.forEach((el, face) => el && gsap.to(el, { opacity: face ? 0 : 1, duration: reduced ? 0 : 0.8, ease: 'power2.out' }));
      const r = Number(gsap.getProperty(card, 'rotationY')) || 0;
      if (r === 0) return;
      gsap.to(card, { rotationY: 0, duration: reduced ? 0 : 0.9, ease: 'power3.out' });
      shadeRefs.current[i]?.forEach((s) => s && gsap.to(s, { opacity: 0, duration: 0.4 }));
    });
    angle.current = 0;
    turned.current = 0;
  }, [index, reduced]);

  // Turntable loop: auto-turn the centre look, keep the readout and scrubber in sync, move on after a turn.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let shown = -1;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const turning = !reduced && !dragging.current && now > holdUntil.current && modeRef.current === 'detail' && inViewRef.current && !document.hidden;
      if (turning) {
        angle.current += TURN_SPEED * dt;
        turned.current += TURN_SPEED * dt;
        if (turned.current >= 360 && !pointerOver.current) { turned.current = 0; setIndex((i) => (i + 1) % N); }
      }
      angle.current = ((angle.current % 360) + 360) % 360;
      const a = angle.current;
      if (a !== shown) {
        shown = a;
        const i = indexRef.current;
        const card = cardRefs.current[i];
        // Soft turn: the shirt sways a little to each side and crossfades between its front and back photos
        // instead of spinning edge-on (a flat photo has no depth side-on).
        const sway = SWAY * Math.sin((2 * a * Math.PI) / 180);
        if (card && !gsap.isTweening(card)) gsap.set(card, { rotationY: sway });
        const f = frontOpacity(a);
        const faces = faceRefs.current[i];
        // Back photo stays solid underneath while the front fades over it, so the shirt is never see-through.
        if (faces) { if (faces[0]) faces[0].style.opacity = String(f); if (faces[1]) faces[1].style.opacity = f > 0.999 ? '0' : '1'; }
        const side = Math.abs(Math.sin((sway * Math.PI) / 180));
        shadeRefs.current[i]?.forEach((s) => { if (s) s.style.opacity = String(side * 0.5); });
        if (degRef.current) degRef.current.textContent = `${String(Math.round(a) % 360).padStart(3, '0')}°`;
        if (markerRef.current && trackRef.current) markerRef.current.style.left = `${(a / 360) * (trackRef.current.clientWidth - 12)}px`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  const go = useCallback((i: number) => setIndex(((i % N) + N) % N), []);
  const openLook = (i: number) => { setHover(null); setMode('detail'); go(i); selectJersey(LOOKS[((i % N) + N) % N].product); rootRef.current?.focus({ preventScroll: true }); };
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
      turned.current = 0;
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
    if (e.key === 'ArrowRight' && mode === 'detail') { e.preventDefault(); go(index + 1); }
    else if (e.key === 'ArrowLeft' && mode === 'detail') { e.preventDefault(); go(index - 1); }
    else if (e.key === 'Escape' && mode === 'grid') setMode('detail');
  };

  const detail = mode === 'detail';
  const fade = (on: boolean, delay = 0) => ({
    className: cn('transition-[opacity,transform,visibility] duration-500 ease-ui', on ? 'visible opacity-100 translate-y-0' : 'invisible opacity-0 translate-y-2'),
    style: { transitionDelay: on ? `${delay}ms` : '0ms' },
  });
  const nameSize = Math.round(Math.max(26, Math.min(mobile ? 34 : 52, ((box.w * (mobile ? 0.7 : 0.5)) / Math.max(1, look.name.length)) * 1.9)));

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Matchday Club lookbook"
      tabIndex={-1}
      onKeyDown={onKey}
      onPointerEnter={() => { pointerOver.current = true; }}
      onPointerLeave={() => { pointerOver.current = false; }}
      className="absolute inset-0 select-none overflow-hidden outline-none [touch-action:pan-y]"
    >
      {/* Glow behind the centre jersey */}
      <div aria-hidden className={cn('absolute left-1/2 top-[42%] h-[60%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(198,255,50,.2),rgba(0,207,234,.1)_45%,transparent_70%)] blur-2xl transition-opacity duration-700', detail ? 'opacity-100' : 'opacity-40')} />

      {/* Stage: every look lives here and is moved between carousel and collection layouts. */}
      {LOOKS.map((l, i) => {
        const isCentre = detail && i === index;
        const d = (((i - index) % N) + N + Math.floor(N / 2)) % N - Math.floor(N / 2);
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
              className={cn('relative h-full w-full drop-shadow-[0_28px_34px_rgba(0,0,0,0.45)]', isCentre && 'cursor-grab active:cursor-grabbing')}
              onPointerDown={isCentre ? (e) => startTurnDrag(e, false) : undefined}
            >
              {[l.front, l.back].map((src, face) => (
                <div key={face} ref={(el) => { (faceRefs.current[i] ??= [])[face] = el; }} className="absolute inset-0" style={{ opacity: face ? 0 : 1, zIndex: face ? 0 : 1 }}>
                  <img
                    src={src}
                    alt={face ? '' : `${l.name} ${l.kit} jersey`}
                    draggable={false}
                    loading={i < 2 || i === N - 1 ? 'eager' : 'lazy'}
                    fetchPriority={i === 0 && !face ? 'high' : undefined}
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                  <div
                    ref={(el) => { (shadeRefs.current[i] ??= [])[face] = el; }}
                    aria-hidden
                    className="pointer-events-none absolute inset-0 opacity-0"
                    style={{
                      background: 'linear-gradient(90deg, rgba(4,13,24,.92), rgba(4,13,24,.15) 55%, rgba(4,13,24,.75))',
                      WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`,
                      WebkitMaskSize: 'contain', maskSize: 'contain',
                      WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
                      WebkitMaskPosition: 'center', maskPosition: 'center',
                    }}
                  />
                </div>
              ))}
            </div>
            <div aria-hidden className={cn('absolute -bottom-[3%] left-1/2 h-[6%] w-[48%] -translate-x-1/2 rounded-[50%] bg-black/45 blur-lg transition-opacity duration-500', isCentre ? 'opacity-100' : 'opacity-0')} />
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

      {/* ---------- Look (detail) overlay ---------- */}
      {/* Top-right: look counter and the collection toggle */}
      <button {...fade(detail)} onClick={openGrid} tabIndex={detail ? 0 : -1} className={cn(fade(detail).className, 'eyebrow group absolute right-3 top-2 z-10 flex items-center gap-2 rounded-btn px-2 py-1.5 text-[11px] text-white/85 hover:text-white lg:right-0 lg:top-4')} aria-label={`Look ${index + 1} of ${N}. Open the collection`}>
        Look <span className="text-lime">{pad(index + 1)} / {pad(N)}</span>
        <span className="ml-1 flex items-end gap-1">
          {[index - 1, index, index + 1].map((k) => {
            const l = LOOKS[(k + N) % N];
            return (
              <span key={k} className={cn('grid h-7 w-6 place-items-center rounded-[3px]', k === index ? 'border border-white/80' : 'opacity-40')}>
                <img src={l.front} alt="" className="h-5 w-5 object-contain" />
              </span>
            );
          })}
        </span>
        <LayoutGrid className="ml-1 h-4 w-4 text-white/70 transition group-hover:text-lime" aria-hidden />
      </button>

      {/* Bottom: name, turntable readout + scrubber, price and links */}
      <div {...fade(detail, 80)} className={cn(fade(detail, 80).className, 'absolute inset-x-3 bottom-2 z-10 flex flex-col items-center text-center lg:inset-x-0 lg:bottom-6')}>
        <h2 key={index} className="animate-rise whitespace-nowrap italic leading-[0.9] tracking-[0.005em]" style={{ fontSize: nameSize }}>{look.name}</h2>
        <p className="mt-1.5 text-[12px] font-bold uppercase tracking-[0.08em] text-white/70">
          {look.kit} · {look.edition} · <span className="text-lime">{taka(look.product.price)}</span>
        </p>
        <div className="mt-2.5 flex items-center gap-3">
          <p className="eyebrow min-w-[86px] text-right text-[11px] tabular-nums text-white/85"><span ref={degRef}>000°</span> / 360°</p>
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
            className="relative hidden cursor-ew-resize touch-none items-center sm:flex"
          >
            <Filmstrip look={look} />
            <span ref={markerRef} aria-hidden className="absolute top-1/2 h-6 w-3 -translate-y-1/2 rounded-[3px] border-[1.5px] border-lime" />
          </div>
          {reduced && <button onClick={turnHalf} className="grid h-8 w-8 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Show the other side"><RotateCw className="h-4 w-4" /></button>}
          <Link to={`/product/${look.product.slug}`} tabIndex={detail ? 0 : -1} className="eyebrow whitespace-nowrap text-[11px] text-white underline underline-offset-4 hover:text-lime">View jersey</Link>
        </div>
      </div>

      {/* Previous / next */}
      <div {...fade(detail, 120)} className={cn(fade(detail, 120).className, 'pointer-events-none absolute inset-x-1 top-[42%] z-10 flex -translate-y-1/2 justify-between')}>
        <button onClick={() => openLook(index - 1)} tabIndex={detail ? 0 : -1} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20" aria-label="Previous look"><ChevronLeft className="h-5 w-5" /></button>
        <button onClick={() => openLook(index + 1)} tabIndex={detail ? 0 : -1} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20" aria-label="Next look"><ChevronRight className="h-5 w-5" /></button>
      </div>

      {/* ---------- Collection overlay ---------- */}
      <div className="pointer-events-none absolute inset-x-0 top-2 z-10 text-center lg:top-4">
        <p {...fade(!detail, 150)} className={cn(fade(!detail, 150).className, 'eyebrow text-[11px] text-cyan')}>Season 26/27</p>
        <p {...fade(!detail, 220)} className={cn(fade(!detail, 220).className, 'display mt-1.5 text-[clamp(32px,8vw,44px)] italic lg:text-[52px]')}>Matchday Club</p>
        <p {...fade(!detail, 290)} className={cn(fade(!detail, 290).className, 'eyebrow mt-1.5 text-[11px] text-white/80')}>Pieces <span className="text-lime">{N}</span></p>
      </div>
      <button {...fade(!detail, 300)} onClick={() => setMode('detail')} tabIndex={detail ? -1 : 0} className={cn(fade(!detail, 300).className, 'absolute right-2 top-2 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20 lg:right-0 lg:top-4')} aria-label="Close the collection">
        <X className="h-5 w-5" />
      </button>
      <p {...fade(!detail, 350)} className={cn(fade(!detail, 350).className, 'eyebrow absolute inset-x-0 bottom-3 z-10 text-center text-[11px] text-white/80 lg:bottom-6')}>
        {N} looks · <button onClick={() => openLook(hover ?? index)} tabIndex={detail ? -1 : 0} className="text-lime hover:underline">Discover</button>
      </p>

      <p className="sr-only" aria-live="polite">{detail ? `Look ${index + 1} of ${N}: ${look.name}, ${look.kit}, ${taka(look.product.price)}` : `Collection view, ${N} looks`}</p>
    </div>
  );
};
