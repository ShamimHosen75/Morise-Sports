import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { CartLine, Customization, Sleeve } from '../types';
import { productById } from '../data/catalog';
import { lineKey, unitPriceFor } from '../lib/cart';
import { customizationFee } from '../config/customization';
import { track } from '../lib/tracking';

export interface AddInput {
  productId: string;
  size: string;
  sleeve?: Sleeve;
  qty?: number;
  customization?: Customization;
  kitGroup?: string;
}

interface CartState {
  lines: CartLine[];
  /** "Buy now" keeps a single line aside without touching the bag. */
  buyNow: CartLine | null;
  add: (i: AddInput) => CartLine | null;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  removeGroup: (group: string) => void;
  clear: () => void;
  setBuyNow: (i: AddInput | null) => void;
}

export const MAX_QTY = 20;

const makeLine = (i: AddInput): CartLine | null => {
  const p = productById(i.productId);
  if (!p) return null;
  const c = i.customization && (i.customization.name || i.customization.number || i.customization.badge) ? i.customization : undefined;
  return {
    key: lineKey(p.id, i.size, i.sleeve, c, i.kitGroup),
    productId: p.id,
    size: i.size,
    sleeve: i.sleeve,
    qty: Math.min(MAX_QTY, Math.max(1, i.qty ?? 1)),
    unitPrice: unitPriceFor(p, i.sleeve),
    customization: c,
    customizationFee: c ? customizationFee(c) : 0,
    kitGroup: i.kitGroup,
  };
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      buyNow: null,
      add: (i) => {
        const line = makeLine(i);
        if (!line) return null;
        track('add_to_cart', { value: (line.unitPrice + line.customizationFee) * line.qty, ids: [line.productId] });
        set((s) => {
          const existing = s.lines.find((l) => l.key === line.key);
          if (existing)
            return { lines: s.lines.map((l) => (l.key === line.key ? { ...l, qty: Math.min(MAX_QTY, l.qty + line.qty) } : l)) };
          return { lines: [...s.lines, line] };
        });
        return line;
      },
      setQty: (key, qty) =>
        set((s) => ({ lines: s.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, Math.max(1, qty)) } : l)) })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      removeGroup: (group) => set((s) => ({ lines: s.lines.filter((l) => l.kitGroup !== group) })),
      clear: () => set({ lines: [] }),
      setBuyNow: (i) => set({ buyNow: i ? makeLine(i) : null }),
    }),
    {
      name: 'morise-cart',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Re-price from the catalogue on load so stale stored prices never reach checkout.
      merge: (persisted, current) => {
        const p = persisted as Partial<CartState> | undefined;
        const lines = (p?.lines ?? [])
          .map((l) => {
            const fresh = makeLine({ ...l });
            return fresh ? { ...fresh, qty: l.qty } : null;
          })
          .filter((l): l is CartLine => !!l);
        return { ...current, lines };
      },
      partialize: (s) => ({ lines: s.lines }),
    },
  ),
);
