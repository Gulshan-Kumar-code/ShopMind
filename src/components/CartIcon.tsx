"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useSession } from "next-auth/react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/useCart";

export function CartIcon() {
  const { status } = useSession();
  const { itemCount } = useCart(status === "authenticated");

  return (
    <Button asChild variant="outline" size="icon" aria-label="Cart">
      <Link href="/cart" className="relative">
        <ShoppingCart className="h-4 w-4" />
        {itemCount > 0 ? (
          <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1 text-xs font-semibold text-secondary-foreground">
            {itemCount}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}
