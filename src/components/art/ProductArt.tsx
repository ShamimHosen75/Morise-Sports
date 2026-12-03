import type { Product, Sleeve } from '../../types';
import { cn } from '../../lib/format';

/** Name and number printed on the back of a jersey. */
export interface PrintSpec {
  name: string;
  number: string;
  fontFamily: string;
  fontWeight: number;
  color: string;
  badge?: boolean;
}

/** The product's photo for a side: the back is the second photo of the gallery (front when there is none). */
export const photoFor = (product: Product, side: 'front' | 'back' = 'front'): string | undefined =>
  side === 'back' ? product.gallery?.[1] ?? product.photo : product.photo;

/** Text shadow that keeps a printed colour readable on any shirt colour. */
const PRINT_SHADOW = '0 1px 0 rgba(0,0,0,.35), 0 0 1px rgba(0,0,0,.6)';

/** Name and number laid over a back photo, sized to the photo's width (container query units). */
export const PrintOverlay = ({ print, className }: { print: PrintSpec; className?: string }) => (
  <div aria-hidden className={cn('pointer-events-none absolute inset-0 flex flex-col items-center [container-type:inline-size]', className)}>
    <span
      className="mt-[19cqw] max-w-[60cqw] truncate uppercase leading-none tracking-[0.06em]"
      style={{ fontFamily: print.fontFamily, fontWeight: print.fontWeight, color: print.color, fontSize: '7.2cqw', textShadow: PRINT_SHADOW }}
    >
      {print.name}
    </span>
    <span
      className="mt-[1.5cqw] leading-[0.85]"
      style={{ fontFamily: print.fontFamily, fontWeight: print.fontWeight, color: print.color, fontSize: '27cqw', textShadow: PRINT_SHADOW }}
    >
      {print.number}
    </span>
  </div>
);

interface Props {
  product: Product;
  side?: 'front' | 'back';
  /** Kept for callers that pass the chosen sleeve; photos show the product as listed. */
  sleeve?: Sleeve;
  size?: number;
  print?: PrintSpec;
  className?: string;
  alt?: string;
  eager?: boolean;
}

/**
 * Product image: always the real product photo (back photo for side="back"), with the name and number
 * laid over it when `print` is given. Products without a photo are not listed on the site.
 */
export const ProductArt = ({ product, side = 'front', size = 600, print, className, alt, eager }: Props) => {
  const src = photoFor(product, side);
  const printed = Boolean(print && (print.name || print.number));
  if (!src) return <div role="img" aria-label={alt ?? product.name} className={cn('h-full w-full', className)} />;
  const img = (
    <img src={src} alt={alt ?? product.name} width={size} height={size} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false}
      className={cn('h-full w-full object-contain', !printed && className)} />
  );
  if (!printed) return img;
  return (
    <div className={cn('relative h-full w-full', className)}>
      {img}
      <PrintOverlay print={print!} />
    </div>
  );
};
