import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../lib/supabase';

interface WishlistState {
  ids: string[];
  toggle: (id: string) => boolean;
  has: (id: string) => boolean;
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) => {
        const on = !get().ids.includes(id);
        // Anonymous count for the admin's Wishlist page; never blocks the tap.
        if (supabase) void supabase.rpc('bump_wishlist', { p_product: id, p_delta: on ? 1 : -1 }).then(() => undefined, () => undefined);
        set((s) => ({ ids: on ? [...s.ids, id] : s.ids.filter((x) => x !== id) }));
        return on;
      },
      has: (id) => get().ids.includes(id),
    }),
    { name: 'morise-wishlist' },
  ),
);
