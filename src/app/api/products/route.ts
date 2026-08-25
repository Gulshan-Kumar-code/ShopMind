import { NextResponse } from "next/server";
import { z } from "zod";

import { getSession, isAdmin } from "@/lib/auth";
import { searchProducts } from "@/lib/db-utils";
import { prisma } from "@/lib/prisma";
import { upsertProductEmbedding } from "@/lib/vector";

const productSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(10),
  price: z.coerce.number().positive(),
  category: z.string().min(2),
  stock: z.coerce.number().int().min(0),
  images: z.array(z.string().url()).min(1),
  rating: z.coerce.number().min(0).max(5).default(0)
});

function numberParam(value: string | null) {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  try {
    const result = await searchProducts({
      search: searchParams.get("search") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      minPrice: numberParam(searchParams.get("minPrice")),
      maxPrice: numberParam(searchParams.get("maxPrice")),
      rating: numberParam(searchParams.get("rating")),
      page: numberParam(searchParams.get("page")),
      limit: numberParam(searchParams.get("limit")),
      semantic: searchParams.get("semantic") === "true"
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to load products." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!isAdmin(session)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = productSchema.parse(await request.json());
    const product = await prisma.product.create({ data: body });
    await upsertProductEmbedding(product.id, product);

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid product payload.", details: error.flatten() },
        { status: 400 }
      );
    }

    console.error(error);
    return NextResponse.json(
      { error: "Unable to create product." },
      { status: 500 }
    );
  }
}
