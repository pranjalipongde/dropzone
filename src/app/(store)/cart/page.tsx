import CartView from "@/components/store/CartView";

export const metadata = {
  title: "Your Cart — DropZone",
};

export default function CartPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
        Your <span className="text-accent">Cart</span>
      </h1>
      <CartView />
    </div>
  );
}
