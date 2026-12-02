"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2, ShoppingBag, X } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { calculateShipping, FREE_SHIPPING_THRESHOLD } from "@/lib/pricing";

interface CartItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  image: string;
  quantity: number;
  stock?: number; // filled in after the first validation
}

type Status = "checking" | "done" | "error";

export default function CartView() {
  const items = useCartStore((s) => s.items) as CartItem[];
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);

  const [hydrated, setHydrated] = useState(false);
  const [status, setStatus] = useState<Status>("checking");
  const [notices, setNotices] = useState<string[]>([]);
  const validated = useRef(false);

  // ── 1. Wait until the cart has been loaded from localStorage ──
  useEffect(() => {
    if (useCartStore.persist.hasHydrated()) setHydrated(true);
    // onFinishHydration returns an unsubscribe function, used as the cleanup
    return useCartStore.persist.onFinishHydration(() => setHydrated(true));
  }, []);

  // ── 2. Once loaded, check the cart against the database (one time) ──
  useEffect(() => {
    if (!hydrated || validated.current) return;
    validated.current = true;

    const ids = useCartStore.getState().items.map((i: CartItem) => i.id);
    if (ids.length === 0) {
      setStatus("done");
      return;
    }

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
        const { removed, adjusted, repriced } = useCartStore
          .getState()
          .applyValidation(products);

        setNotices([
          ...removed.map(
            (n: string) =>
              `${n} was removed because it is no longer available.`,
          ),
          ...adjusted.map(
            (n: string) => `${n}: quantity lowered to match available stock.`,
          ),
          ...repriced.map((n: string) => `${n}: the price has changed.`),
        ]);
        setStatus("done");
      })
      .catch(() => setStatus("error"));
  }, [hydrated]);

  // ── Totals ──
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shipping = calculateShipping(subtotal);
  const total = subtotal + shipping;
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const untilFree = FREE_SHIPPING_THRESHOLD - subtotal;

  // ── Loading skeleton (also covers the hydration gap) ──
  if (!hydrated) {
    return (
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-neutral-100 dark:bg-neutral-900 animate-pulse"
            />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-neutral-100 dark:bg-neutral-900 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="mt-8">
      {/* ── What the server corrected ── */}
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

      {/* ── Validation couldn't run ── */}
      {status === "error" && items.length > 0 && (
        <div className="mb-6 p-4 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm text-neutral-600 dark:text-neutral-400">
          We couldn&apos;t refresh prices and availability just now. Everything
          will be re-checked at checkout.
        </div>
      )}

      {/* ── Empty state ── */}
      {items.length === 0 ? (
        <div className="py-20 text-center">
          <ShoppingBag
            size={48}
            className="mx-auto text-neutral-300 dark:text-neutral-700"
          />
          <p className="mt-4 font-display text-2xl font-semibold">
            Your cart is empty
          </p>
          <p className="mt-2 text-neutral-500 dark:text-neutral-400">
            The next drop won&apos;t wait for you.
          </p>
          <Link
            href="/products"
            className="inline-block mt-6 px-6 py-2.5 rounded-full bg-accent text-neutral-950 font-semibold hover:bg-accent-dark transition-colors"
          >
            Browse drops
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px] items-start">
          {/* ── Item list ── */}
          <div>
            <ul className="space-y-4">
              <AnimatePresence initial={false}>
                {items.map((item) => {
                  const max = item.stock ?? Infinity;

                  return (
                    <motion.li
                      key={item.id}
                      layout
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.2 }}
                      className="flex gap-4 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
                    >
                      <Link
                        href={`/products/${item.slug}`}
                        className="relative shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-neutral-100 dark:bg-neutral-800 overflow-hidden"
                      >
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="112px"
                          className="object-contain p-2"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 flex flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <Link
                            href={`/products/${item.slug}`}
                            className="font-display font-semibold leading-snug line-clamp-2 hover:text-accent-dark transition-colors"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="shrink-0 p-1.5 rounded-full text-neutral-400 hover:text-red-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        <p className="mt-1 text-sm text-neutral-500">
                          ${item.price.toFixed(2)} each
                        </p>

                        <div className="mt-auto pt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-neutral-300 dark:border-neutral-700 overflow-hidden">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              disabled={item.quantity <= 1}
                              aria-label="Decrease quantity"
                              className="w-9 h-9 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-8 text-center text-sm font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                              disabled={item.quantity >= max}
                              aria-label="Increase quantity"
                              className="w-9 h-9 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <p className="font-display text-lg font-bold">
                            ${(item.price * item.quantity).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>

            <button
              type="button"
              onClick={clearCart}
              className="mt-4 text-sm text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
            >
              Clear cart
            </button>
          </div>

          {/* ── Order summary ── */}
          <aside className="lg:sticky lg:top-24 p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <h2 className="font-display text-xl font-bold">Order summary</h2>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-neutral-500">
                  Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
                </dt>
                <dd className="font-medium">${subtotal.toFixed(2)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-neutral-500">Shipping</dt>
                <dd className="font-medium">
                  {shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}
                </dd>
              </div>
            </dl>

            {/* Free-shipping nudge */}
            {untilFree > 0 && (
              <div className="mt-4">
                <p className="text-xs text-neutral-500">
                  Add ${untilFree.toFixed(2)} more for free shipping
                </p>
                <div className="mt-2 h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{
                      width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="mt-5 pt-5 border-t border-neutral-200 dark:border-neutral-800 flex justify-between items-baseline">
              <span className="font-semibold">Total</span>
              <span className="font-display text-2xl font-bold">
                ${total.toFixed(2)}
              </span>
            </div>

            {status === "checking" ? (
              <span
                aria-disabled="true"
                className="mt-6 block w-full py-3 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-500 text-center font-semibold cursor-not-allowed"
              >
                Checking availability...
              </span>
            ) : (
              <Link
                href="/checkout"
                className="mt-6 block w-full py-3 rounded-full bg-accent text-neutral-950 text-center font-semibold hover:bg-accent-dark transition-colors"
              >
                Checkout
              </Link>
            )}

            <Link
              href="/products"
              className="mt-3 block text-center text-sm text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
