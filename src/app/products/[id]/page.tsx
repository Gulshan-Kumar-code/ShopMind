import Image from "next/image";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";

import { AddToCartButton } from "@/components/AddToCartButton";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth";
import { recordProductView } from "@/lib/db-utils";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/utils/helpers";

type ProductPageProps = {
  params: {
    id: string;
  };
};

export default async function ProductPage({ params }: ProductPageProps) {
  const [session, product] = await Promise.all([
    getSession(),
    prisma.product.findUnique({ where: { id: params.id } })
  ]);

  if (!product) notFound();
  await recordProductView(session?.user?.id, product.id);

  return (
    <main className="container py-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-card">
          <Image
            src={product.images[0] ?? "/placeholder-image.png"}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-cover"
          />
        </div>
        <section className="space-y-5">
          <div className="space-y-3">
            <Badge>{product.category}</Badge>
            <h1 className="text-3xl font-bold tracking-normal">{product.name}</h1>
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <Star className="h-4 w-4 fill-secondary text-secondary" />
              {product.rating.toFixed(1)} rating · {product.stock} in stock
            </p>
          </div>
          <p className="text-3xl font-semibold">{formatCurrency(product.price)}</p>
          <p className="leading-7 text-muted-foreground">{product.description}</p>
          <AddToCartButton
            productId={product.id}
            disabled={product.stock <= 0}
            className="w-full sm:w-auto"
          />
        </section>
      </div>
    </main>
  );
}
