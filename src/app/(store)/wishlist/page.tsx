import WishlistView from "@/components/store/WishlistView";

export const metadata = {
  title: "Wishlist — DropZone",
};

export default function WishlistPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
        Your <span className="text-accent">Wishlist</span>
      </h1>
      <WishlistView />
    </div>
  );
}
