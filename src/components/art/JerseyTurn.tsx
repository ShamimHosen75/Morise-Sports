import { forwardRef, useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import type { Product } from '../../types';
import { ProductArt, photoFor, type PrintSpec } from './ProductArt';
import { prefersReducedMotion } from '../../lib/capabilities';
import { cn } from '../../lib/format';

interface FacesProps {
  product: Product;
  print?: PrintSpec;
  /** Dashed outline where the name and number go (customizer, before anything is typed). */
  showPrintZone?: boolean;
  eager?: boolean;
  className?: string;
  /** Extra layer on the back face, e.g. a print that fades in on scroll. */
  backExtra?: ReactNode;
}

/**
 * The real front and back photos of a jersey as the two faces of a card. Rotating the element on the Y
 * axis (0deg front, 180deg back) turns the jersey around. The parent needs a CSS perspective.
 */
export const JerseyFaces = forwardRef<HTMLDivElement, FacesProps>(({ product, print, showPrintZone, eager, className, backExtra }, ref) => (
  <div ref={ref} className={cn('relative h-full w-full [transform-style:preserve-3d]', className)}>
    <div className="absolute inset-0 [backface-visibility:hidden]">
      <ProductArt product={product} size={900} eager={eager} alt={`${product.name}, front`} />
    </div>
    <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
      <ProductArt product={product} side="back" print={print} size={900} alt={`${product.name}, back`} />
      {showPrintZone && (
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[18%] h-[42%] w-[40%] -translate-x-1/2 rounded-lg border-2 border-dashed border-white/70 mix-blend-difference" />
      )}
      {backExtra}
    </div>
  </div>
));
JerseyFaces.displayName = 'JerseyFaces';

/** Whether the product has its own back photo (otherwise turning it would show the front twice). */
export const hasBackPhoto = (p: Product) => Boolean(p.gallery?.[1]) && photoFor(p, 'back') !== p.photo;

interface TurnProps extends Omit<FacesProps, 'backExtra'> {
  side: 'front' | 'back';
  /** Lets the shopper drag the jersey around; it settles on the nearest side. */
  draggable?: boolean;
  onSideChange?: (side: 'front' | 'back') => void;
}

/** A jersey photo that turns between front and back with a 3D card flip, and can be dragged around. */
export const JerseyTurn = ({ side, draggable, onSideChange, className, ...faces }: TurnProps) => {
  const flip = useRef<HTMLDivElement>(null);
  const angle = useRef(side === 'back' ? 180 : 0);

  useEffect(() => {
    const target = side === 'back' ? 180 : 0;
    // Turn the short way round from wherever a drag left it.
    const turns = Math.round((angle.current - target) / 360);
    const to = target + turns * 360;
    angle.current = to;
    gsap.to(flip.current, { rotateY: to, duration: prefersReducedMotion() ? 0 : 0.9, ease: 'power3.inOut', overwrite: true });
  }, [side]);

  const drag = useRef<{ x: number; start: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if (!draggable) return;
    drag.current = { x: e.clientX, start: angle.current };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    angle.current = drag.current.start + (e.clientX - drag.current.x) * 0.6;
    gsap.set(flip.current, { rotateY: angle.current });
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    const snapped = Math.round(angle.current / 180) * 180;
    const next = ((snapped % 360) + 360) % 360 === 180 ? 'back' : 'front';
    angle.current = snapped;
    gsap.to(flip.current, { rotateY: snapped, duration: 0.6, ease: 'back.out(1.4)', overwrite: true });
    if (next !== side) onSideChange?.(next);
  };

  return (
    <div
      className={cn('h-full w-full [perspective:1400px]', draggable && 'cursor-grab touch-pan-y active:cursor-grabbing', className)}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
    >
      <JerseyFaces ref={flip} {...faces} />
    </div>
  );
};
