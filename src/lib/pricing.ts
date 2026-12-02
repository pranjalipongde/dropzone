// Business rules for pricing. The cart displays these, and the server
// recalculates them at checkout, because the browser is never trusted.
export const FREE_SHIPPING_THRESHOLD = 100;
export const SHIPPING_FEE = 9.99;

export function calculateShipping(subtotal: number): number {
  if (subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  return SHIPPING_FEE;
}
