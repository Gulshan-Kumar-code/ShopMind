import { ProductGrid } from "@/components/ProductGrid";

export default function HomePage() {
  return (
    <main className="container py-8">
      <section className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-normal sm:text-4xl">
            ShopMind
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Reliable gear, home goods, and everyday staples in one focused shop.
          </p>
        </div>
        <div className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
          New arrivals and customer favorites
        </div>
      </section>
      <ProductGrid />
    </main>
  );
}
