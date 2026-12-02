import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [], // { id, name, price, image, slug, quantity }

      // Add product. Optional quantity defaults to 1, so existing
      // callers like ProductCard keep working without changes.
      addItem: (product, quantity = 1) => {
        const { items } = get();
        const existing = items.find((i) => i.id === product.id);

        if (existing) {
          set({
            items: items.map((i) =>
              i.id === product.id
                ? { ...i, quantity: i.quantity + quantity }
                : i,
            ),
          });
        } else {
          set({ items: [...items, { ...product, quantity }] });
        }
      },

      // Remove product entirely from cart
      removeItem: (id) =>
        set({ items: get().items.filter((i) => i.id !== id) }),

      // Change quantity — if set to 0 or below, remove the item
      updateQuantity: (id, quantity) => {
        if (quantity < 1) {
          get().removeItem(id);
          return;
        }
        set({
          items: get().items.map((i) => (i.id === id ? { ...i, quantity } : i)),
        });
      },

      // Empty the cart — used after a successful order
      clearCart: () => set({ items: [] }),

      // Reconcile the cart with fresh product data from the server.
      // Returns a summary so the UI can tell the user what changed.
      applyValidation: (freshProducts) => {
        // Map = instant lookup by id, instead of searching an array per item
        const fresh = new Map(freshProducts.map((p) => [p.id, p]));

        const removed = []; // deleted or sold out
        const adjusted = []; // quantity lowered to match stock
        const repriced = []; // price changed since it was added

        const items = [];

        for (const item of get().items) {
          const p = fresh.get(item.id);

          // Product no longer exists, or sold out: drop it
          if (!p || p.stock === 0) {
            removed.push(item.name);
            continue;
          }

          if (p.price !== item.price) repriced.push(item.name);

          // Never let the cart hold more than what's in stock
          const quantity = Math.min(item.quantity, p.stock);
          if (quantity !== item.quantity) adjusted.push(item.name);

          // Server values replace the stale ones, the user's quantity is kept
          items.push({
            ...item,
            name: p.name,
            slug: p.slug,
            price: p.price,
            image: p.image,
            stock: p.stock,
            quantity,
          });
        }

        set({ items });
        return { removed, adjusted, repriced };
      },
    }),
    {
      name: "dropzone-cart", // key used in localStorage
      skipHydration: true, // we handle hydration manually
    },
  ),
);

// ── Selector helpers ──────────────────────────────────────────────
// These are pure functions used inside components like:
// const total = useCartStore(selectTotalPrice)
// Zustand only re-renders the component when that specific value changes

export const selectTotalItems = (state) =>
  state.items.reduce((sum, i) => sum + i.quantity, 0);

export const selectTotalPrice = (state) =>
  state.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

export const selectIsInCart = (id) => (state) =>
  state.items.some((i) => i.id === id);
