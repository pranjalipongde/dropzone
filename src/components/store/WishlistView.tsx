"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, ShoppingBag, X } from "lucide-react";
import { useWishlistStore } from "@/store/wishlist";
import { useCartStore } from "@/store/cart";
import { useHydrated } from "@/lib/useHydrated";

interface WishItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  image: string;
  stock?: number; // filled in after the first validation
}

interface CartLine {
  id: string;
  quantity: number;
}

export default function WishlistView() {
  const items = useWishlistStore((s) => s.items) as WishItem[];
  const removeItem = useWishlistStore((s) => s.removeItem);
  const cartItems = useCartStore((s) => s.items) as CartLine[];
  const addToCart = useCartStore((s) => s.addItem);

  const hydrated = useHydrated(useWishlistStore);
  const [notices, setNotices] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const validated = useRef(false);

  // Once loaded, refresh the saved items against the database (one time)
  useEffect(() => {
    if (!hydrated || validated.current) return;
    validated.current = true;

    const ids = useWishlistStore.getState().items.map((i: WishItem) => i.id);
    if (ids.length === 0) return;

    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Validation failed");
        return res.json();
      })
      .then(({ products }) => {
        const { removed } = useWishlistStore
          .getState()
          .applyValidation(products);
        setNotices(
          removed.map(
            (n: string) => `${n} is no longer available and was removed.`,
          ),
        );
      })
      .catch(() => setFailed(true));
  }, [hydrated]);

  function moveToCart(item: WishItem) {
    addToCart({
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.image,
      slug: item.slug,
      stock: item.stock,
    });
    removeItem(item.id);
  }

  // ── Skeleton while localStorage loads ──
  if (!hydrated) {
    return (
      <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-3/4 rounded-2xl bg-neutral-100 dark:bg-neutral-900 animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="mt-8">
      {notices.length > 0 && (
        <div className="mb-6 p-4 rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/40 text-sm">
          <div className="flex items-start justify-between gap-4">
            <ul className="space-y-1">
              {notices.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setNotices([])}
              aria-label="Dismiss"
              className="shrink-0 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {failed && items.length > 0 && (
        <div className="mb-6 p-4 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm text-neutral-600 dark:text-neutral-400">
          We couldn&apos;t refresh prices and availability just now.
        </div>
      )}

      {items.length === 0 ? (
        <div className="py-20 text-center">
          <Heart
            size={48}
            className="mx-auto text-neutral-300 dark:text-neutral-700"
          />
          <p className="mt-4 font-display text-2xl font-semibold">
            Nothing saved yet
          </p>
          <p className="mt-2 text-neutral-500 dark:text-neutral-400">
            Tap the heart on any drop to save it here.
          </p>
          <Link
            href="/products"
            className="inline-block mt-6 px-6 py-2.5 rounded-full bg-accent text-neutral-950 font-semibold hover:bg-accent-dark transition-colors"
          >
            Browse drops
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          <AnimatePresence initial={false}>
            {items.map((item) => {
              const inCart =
                cartItems.find((c) => c.id === item.id)?.quantity ?? 0;
              const soldOut = item.stock === 0;
              const atLimit = !soldOut && inCart >= (item.stock ?? Infinity);

              return (
                <motion.li
                  key={item.id}
                  layout
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden"
                >
                  <div className="relative aspect-square bg-neutral-100 dark:bg-neutral-800">
                    <Link
                      href={`/products/${item.slug}`}
                      className="block h-full"
                    >
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className={`object-contain p-4 ${soldOut ? "opacity-50" : ""}`}
                      />
                    </Link>

                    {soldOut && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide bg-neutral-900 text-neutral-100 dark:bg-neutral-100 dark:text-neutral-900">
                        Sold out
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name} from wishlist`}
                      className="absolute top-3 right-3 p-2 rounded-full bg-white/90 dark:bg-neutral-900/90 backdrop-blur hover:scale-110 transition-transform"
                    >
                      <X size={16} className="text-neutral-500" />
                    </button>
                  </div>

                  <div className="p-4">
                    <Link
                      href={`/products/${item.slug}`}
                      className="block font-display font-semibold leading-snug line-clamp-2 hover:text-accent-dark transition-colors"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-2 font-display text-lg font-bold">
                      ${item.price.toFixed(2)}
                    </p>

                    <button
                      type="button"
                      onClick={() => moveToCart(item)}
                      disabled={soldOut || atLimit}
                      className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full text-sm font-semibold bg-accent text-neutral-950 hover:bg-accent-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ShoppingBag size={16} />
                      {soldOut
                        ? "Sold out"
                        : atLimit
                          ? "Max in cart"
                          : "Move to cart"}
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
