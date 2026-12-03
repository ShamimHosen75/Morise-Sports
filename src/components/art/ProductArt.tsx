import { useEffect, useState } from 'react';
import type { Product, Sleeve } from '../../types';
import { drawItem, drawJersey, type PrintSpec } from './jerseyArt';
import { cn } from '../../lib/format';

const cache = new Map<string, string>();
let fontsReady = typeof document === 'undefined' || !('fonts' in document);

const render = (p: Product, side: 'front' | 'back', sleeve: Sleeve, size: number, print?: PrintSpec): string => {
  const key = [p.id, side, sleeve, size, print ? JSON.stringify(print) : '', fontsReady].join('|');
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  if (p.jersey) drawJersey(c, p.jersey, { side, sleeve, print, shade: true });
  else if (p.item) drawItem(c, p.type, p.item);
  let url = '';
  try { url = c.toDataURL('image/webp', 0.9); } catch { url = c.toDataURL(); }
  cache.set(key, url);
  return url;
};

const useFontsReady = () => {
  const [ready, setReady] = useState(fontsReady);
  useEffect(() => {
    if (ready) return;
    document.fonts.ready.then(() => { fontsReady = true; setReady(true); });
  }, [ready]);
  return ready;
};

interface Props {
  product: Product;
  side?: 'front' | 'back';
  sleeve?: Sleeve;
  size?: number;
  print?: PrintSpec;
  className?: string;
  alt?: string;
  eager?: boolean;
  /** Always use the drawn illustration (e.g. the 3D hero poster), even when a photo exists. */
  drawn?: boolean;
}

/** Product image: the real photo when one exists (front, unprinted), otherwise drawn from the product's colours. */
export const ProductArt = ({ product, side = 'front', sleeve, size = 600, print, className, alt, eager, drawn }: Props) => {
  const ready = useFontsReady();
  const [src, setSrc] = useState('');
  const sl = sleeve ?? product.sleeves?.[0] ?? 'half';
  useEffect(() => {
    if (product.photo && side === 'front' && !print && !drawn) return;
    setSrc(render(product, side, sl, size, print));
  }, [product, side, sl, size, print, ready, drawn]);
  const usePhoto = Boolean(product.photo) && side === 'front' && !print && !drawn;
  if (usePhoto) {
    return (
      <img src={product.photo} alt={alt ?? product.name} width={size} height={size} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} className={cn('h-full w-full object-contain', className)} />
    );
  }
  const label = alt ?? `${product.name}, ${side} view illustration`;
  return src ? (
    <img src={src} alt={label} width={size} height={size} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} className={cn('h-full w-full object-contain', className)} />
  ) : (
    <div role="img" aria-label={label} className={cn('h-full w-full', className)} />
  );
};
