import type { Product } from "@prisma/client";

import { getOpenAI, embeddingModel } from "@/lib/openai";
import { prisma } from "@/lib/prisma";

export function productEmbeddingText(
  product: Pick<Product, "name" | "category" | "description" | "price" | "rating">
) {
  return `${product.name}. Category: ${product.category}. ${product.description} Price: $${product.price}. Rating: ${product.rating}.`;
}

export async function createEmbedding(input: string) {
  const response = await getOpenAI().embeddings.create({
    model: embeddingModel,
    input
  });

  return response.data[0].embedding;
}

export function toPgVector(embedding: number[]) {
  return `[${embedding.join(",")}]`;
}

export async function upsertProductEmbedding(
  productId: string,
  product: Pick<Product, "name" | "category" | "description" | "price" | "rating">
) {
  if (!process.env.OPENAI_API_KEY) return;

  const embedding = await createEmbedding(productEmbeddingText(product));

  await prisma.$executeRawUnsafe(
    `INSERT INTO "ProductEmbedding" ("id", "productId", "embedding", "createdAt", "updatedAt")
     VALUES ($1, $2, $3::vector, NOW(), NOW())
     ON CONFLICT ("productId")
     DO UPDATE SET "embedding" = EXCLUDED."embedding", "updatedAt" = NOW()`,
    `emb_${productId}`,
    productId,
    toPgVector(embedding)
  );
}
