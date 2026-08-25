import { NextResponse } from "next/server";
import { z } from "zod";

import { getSession, isAdmin } from "@/lib/auth";
import { recordProductView } from "@/lib/db-utils";
import { prisma } from "@/lib/prisma";
import { upsertProductEmbedding } from "@/lib/vector";

const updateProductSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().min(10).optional(),
  price: z.coerce.number().positive().optional(),
  category: z.string().min(2).optional(),
  stock: z.coerce.number().int().min(0).optional(),
  images: z.array(z.string().url()).min(1).optional(),
  rating: z.coerce.number().min(0).max(5).optional()
});

type RouteContext = {
  params: {
    id: string;
  };
};

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const session = await getSession();
    const product = await prisma.product.findUnique({
      where: { id: params.id }
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    await recordProductView(session?.user?.id, product.id);
    return NextResponse.json({ product });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to load product." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!isAdmin(session)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = updateProductSchema.parse(await request.json());
    const product = await prisma.product.update({
      where: { id: params.id },
      data: body
    });
    await upsertProductEmbedding(product.id, product);

    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid product payload.", details: error.flatten() },
        { status: 400 }
      );
    }

    console.error(error);
    return NextResponse.json(
      { error: "Unable to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!isAdmin(session)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const orderItemCount = await prisma.orderItem.count({
      where: { productId: params.id }
    });

    if (orderItemCount > 0) {
      return NextResponse.json(
        { error: "Products that appear in orders cannot be deleted." },
        { status: 409 }
      );
    }

    await prisma.product.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to delete product." },
      { status: 500 }
    );
  }
}
