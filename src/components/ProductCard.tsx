"use client";

import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";

import { AddToCartButton } from "@/components/AddToCartButton";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { ProductSummary } from "@/types";
import { formatCurrency, truncate } from "@/utils/helpers";

type ProductCardProps = {
  product: ProductSummary;
};

export function ProductCard({ product }: ProductCardProps) {
  return (
    <Card className="group flex h-full flex-col overflow-hidden">
      <Link href={`/products/${product.id}`} className="block">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
          <Image
            src={product.images[0] ?? "/placeholder-image.png"}
            alt={product.name}
            fill
            sizes="(min-width: 1280px) 280px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/products/${product.id}`}
              className="line-clamp-2 text-base font-semibold hover:text-primary"
            >
              {product.name}
            </Link>
            <p className="mt-1 text-sm text-muted-foreground">
              {truncate(product.description, 92)}
            </p>
          </div>
          <Badge>{product.category}</Badge>
        </div>
        <div className="mt-auto flex items-center justify-between gap-3">
          <div>
            <p className="text-lg font-semibold">{formatCurrency(product.price)}</p>
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <Star className="h-4 w-4 fill-secondary text-secondary" />
              {product.rating.toFixed(1)}
            </p>
          </div>
          <AddToCartButton
            productId={product.id}
            disabled={product.stock <= 0}
            className="w-24"
          />
        </div>
      </div>
    </Card>
  );
}
