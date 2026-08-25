"use client";

import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/utils/helpers";

export function CartDrawer({ children }: { children: React.ReactNode }) {
  const { cart, subtotal, loading } = useCart();

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cart</DialogTitle>
          <DialogDescription>Your current ShopMind cart.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading cart...</p>
        ) : cart?.items.length ? (
          <div className="space-y-4">
            {cart.items.map((item) => (
              <div className="flex items-center gap-3" key={item.id}>
                <div className="relative h-14 w-14 overflow-hidden rounded-md">
                  <Image
                    src={item.product.images[0] ?? "/placeholder-image.png"}
                    alt={item.product.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.product.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.quantity} x {formatCurrency(item.product.price)}
                  </p>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between border-t pt-3 font-semibold">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <Button asChild className="w-full">
              <Link href="/cart">View cart</Link>
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Your cart is empty.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
