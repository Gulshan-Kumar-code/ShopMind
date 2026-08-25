"use client";

import { useState } from "react";
import { Loader2, ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";

type AddToCartButtonProps = {
  productId: string;
  disabled?: boolean;
  className?: string;
};

export function AddToCartButton({
  productId,
  disabled,
  className
}: AddToCartButtonProps) {
  const [loading, setLoading] = useState(false);
  const [label, setLabel] = useState("Add");

  async function addToCart() {
    setLoading(true);
    setLabel("Adding");

    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1, mode: "increment" })
      });
      const payload = await response.json();

      if (response.status === 401) {
        window.location.href = `/auth/signin?callbackUrl=${encodeURIComponent(
          window.location.pathname
        )}`;
        return;
      }

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to add item.");
      }

      setLabel("Added");
      window.setTimeout(() => setLabel("Add"), 1400);
    } catch (error) {
      setLabel(error instanceof Error ? error.message : "Try again");
      window.setTimeout(() => setLabel("Add"), 1800);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      className={className}
      disabled={disabled || loading}
      onClick={addToCart}
      type="button"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <ShoppingCart className="h-4 w-4" />
      )}
      <span className="truncate">{label}</span>
    </Button>
  );
}
