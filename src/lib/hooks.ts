import { useEffect, useRef, useState } from 'react';
import { useCart, type AddInput } from '../stores/cart';
import { useUi } from '../stores/ui';
import { productById } from '../data/catalog';

/** Adds to bag, opens the drawer and announces it. */
export const useAddToCart = () => {
  const add = useCart((s) => s.add);
  const { setCartOpen, toast, pulseBag } = useUi.getState();
  return (input: AddInput, opts: { openDrawer?: boolean; silent?: boolean } = {}) => {
    const line = add(input);
    if (!line) {
      toast({ text: 'Sorry, that item could not be added.', tone: 'error' });
      return false;
    }
    pulseBag();
    if (opts.silent) return true;
    if (opts.openDrawer ?? true) setCartOpen(true);
    else toast({ text: `${productById(input.productId)?.name ?? 'Item'} added to bag`, action: { label: 'View bag', to: '/cart' } });
    return true;
  };
};

/** true once the element has entered the viewport (with margin). */
export const useInView = <T extends Element>(rootMargin = '200px', once = false) => {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting);
      if (e.isIntersecting && once) io.disconnect();
    }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin, once]);
  return [ref, inView] as const;
};

export const useMediaQuery = (q: string) => {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
};

export const useDocumentTitle = (title: string) => {
  useEffect(() => {
    document.title = title ? `${title} | Morise Sports` : 'Morise Sports — The Ultimate Sports Store';
  }, [title]);
};
