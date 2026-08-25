"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useSession } from "next-auth/react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/utils/helpers";

export default function CartPage() {
  const { status } = useSession();
  const authenticated = status === "authenticated";
  const { cart, loading, error, subtotal, setItemQuantity, removeItem, checkout } =
    useCart(authenticated);

  if (status === "loading") {
    return (
      <main className="container py-8">
        <Skeleton className="h-40 w-full" />
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="container py-12">
        <div className="mx-auto max-w-md rounded-lg border bg-card p-6 text-center">
          <h1 className="text-2xl font-semibold">Sign in to view your cart</h1>
          <p className="mt-2 text-muted-foreground">
            Your cart is saved to your ShopMind account.
          </p>
          <Button asChild className="mt-5">
            <Link href="/auth/signin?callbackUrl=/cart">Sign in</Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="container py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-normal">Cart</h1>
        <p className="mt-2 text-muted-foreground">
          Review items before secure Stripe checkout.
        </p>
      </div>

      {error ? (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : cart?.items.length ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="overflow-hidden rounded-lg border bg-card">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="grid gap-4 border-b p-4 last:border-b-0 sm:grid-cols-[96px_1fr_auto] sm:items-center"
              >
                <div className="relative h-24 w-24 overflow-hidden rounded-md">
                  <Image
                    src={item.product.images[0] ?? "/placeholder-image.png"}
                    alt={item.product.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <Link
                    href={`/products/${item.product.id}`}
                    className="font-semibold hover:text-primary"
                  >
                    {item.product.name}
                  </Link>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatCurrency(item.product.price)} · {item.product.category}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="Decrease quantity"
                    onClick={() =>
                      void setItemQuantity(
                        item.product.id,
                        Math.max(0, item.quantity - 1)
                      )
                    }
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="flex h-10 w-10 items-center justify-center rounded-md border text-sm font-semibold">
                    {item.quantity}
                  </span>
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="Increase quantity"
                    onClick={() =>
                      void setItemQuantity(item.product.id, item.quantity + 1)
                    }
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove item"
                    onClick={() => void removeItem(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </section>

          <aside className="h-fit rounded-lg border bg-card p-5">
            <div className="flex items-center justify-between text-lg font-semibold">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Taxes and shipping are calculated in Stripe Checkout.
            </p>
            <Button className="mt-5 w-full" onClick={() => void checkout()}>
              Checkout
            </Button>
          </aside>
        </div>
      ) : (
        <div className="rounded-lg border bg-card p-8 text-center">
          <h2 className="text-xl font-semibold">Your cart is empty</h2>
          <Button asChild className="mt-5">
            <Link href="/">Browse products</Link>
          </Button>
        </div>
      )}
    </main>
  );
}
