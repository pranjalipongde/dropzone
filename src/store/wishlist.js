import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useWishlistStore = create(
  persist(
    (set, get) => ({
      items: [], // { id, name, price, image, slug }

      addItem: (product) => {
        const { items } = get();
        // Guard: don't add duplicates
        if (!items.find((i) => i.id === product.id)) {
          set({ items: [...items, product] });
        }
      },

      removeItem: (id) =>
        set({ items: get().items.filter((i) => i.id !== id) }),

      // Single function to use on a heart/save button — toggles on and off
      toggleItem: (product) => {
        const alreadySaved = get().items.some((i) => i.id === product.id);
        alreadySaved ? get().removeItem(product.id) : get().addItem(product);
      },

      // Refresh saved items with current data from the server.
      // Deleted products are removed. Sold-out ones STAY, marked by stock: 0.
      applyValidation: (freshProducts) => {
        const fresh = new Map(freshProducts.map((p) => [p.id, p]));
        const removed = [];
        const items = [];

        for (const item of get().items) {
          const p = fresh.get(item.id);

          if (!p) {
            removed.push(item.name);
            continue;
          }

          items.push({
            ...item,
            name: p.name,
            slug: p.slug,
            price: p.price,
            image: p.image,
            stock: p.stock,
          });
        }

        set({ items });
        return { removed };
      },
    }),
    {
      name: "dropzone-wishlist",
      skipHydration: true,
    },
  ),
);

// Selector helper
export const selectIsInWishlist = (id) => (state) =>
  state.items.some((i) => i.id === id);
