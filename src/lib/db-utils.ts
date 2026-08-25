import type { Prisma, Product } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { createEmbedding, toPgVector } from "@/lib/vector";

export type ProductSearchParams = {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  page?: number;
  limit?: number;
  semantic?: boolean;
};

export type ProductSearchResult = {
  products: Array<Product & { score?: number }>;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

function cleanNumber(value: number | undefined, fallback: number) {
  return Number.isFinite(value) && value !== undefined ? value : fallback;
}

export function productWhere(params: ProductSearchParams): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};

  if (params.category && params.category !== "All") {
    where.category = params.category;
  }

  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    where.price = {
      ...(params.minPrice !== undefined ? { gte: params.minPrice } : {}),
      ...(params.maxPrice !== undefined ? { lte: params.maxPrice } : {})
    };
  }

  if (params.rating !== undefined) {
    where.rating = { gte: params.rating };
  }

  if (params.search && !params.semantic) {
    where.OR = [
      { name: { contains: params.search, mode: "insensitive" } },
      { description: { contains: params.search, mode: "insensitive" } },
      { category: { contains: params.search, mode: "insensitive" } }
    ];
  }

  return where;
}

export async function searchProducts(
  params: ProductSearchParams
): Promise<ProductSearchResult> {
  const page = Math.max(1, cleanNumber(params.page, 1));
  const pageSize = Math.min(48, Math.max(1, cleanNumber(params.limit, 12)));
  const skip = (page - 1) * pageSize;
  const where = productWhere(params);

  if (params.semantic && params.search && process.env.OPENAI_API_KEY) {
    try {
      const embedding = toPgVector(await createEmbedding(params.search));
      const rawParams: unknown[] = [embedding];
      const conditions: string[] = [];

      if (params.category && params.category !== "All") {
        rawParams.push(params.category);
        conditions.push(`p."category" = $${rawParams.length}`);
      }
      if (params.minPrice !== undefined) {
        rawParams.push(params.minPrice);
        conditions.push(`p."price" >= $${rawParams.length}`);
      }
      if (params.maxPrice !== undefined) {
        rawParams.push(params.maxPrice);
        conditions.push(`p."price" <= $${rawParams.length}`);
      }
      if (params.rating !== undefined) {
        rawParams.push(params.rating);
        conditions.push(`p."rating" >= $${rawParams.length}`);
      }

      rawParams.push(pageSize);
      const limitIndex = rawParams.length;
      rawParams.push(skip);
      const offsetIndex = rawParams.length;

      const whereSql = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

      const products = await prisma.$queryRawUnsafe<Array<Product & { score: number }>>(
        `SELECT p.*, 1 - (pe."embedding" <=> $1::vector) AS score
         FROM "Product" p
         INNER JOIN "ProductEmbedding" pe ON pe."productId" = p."id"
         ${whereSql}
         ORDER BY pe."embedding" <=> $1::vector
         LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
        ...rawParams
      );

      const total = await prisma.product.count({ where });

      return {
        products,
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      };
    } catch (error) {
      console.warn("Semantic search failed, falling back to keyword search.", error);
    }
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ rating: "desc" }, { createdAt: "desc" }],
      skip,
      take: pageSize
    }),
    prisma.product.count({ where })
  ]);

  return {
    products,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize))
  };
}

export async function recordProductView(userId: string | undefined, productId: string) {
  if (!userId) return;

  await prisma.user.update({
    where: { id: userId },
    data: {
      viewedProducts: {
        connect: { id: productId }
      }
    }
  });
}
