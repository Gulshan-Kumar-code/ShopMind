import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import OpenAI from "openai";

const prisma = new PrismaClient();

const products = [
  {
    name: "AeroStride Running Shoes",
    description:
      "Lightweight road running shoes with breathable mesh, responsive foam, and a stable heel cup for daily training.",
    price: 89,
    category: "Footwear",
    stock: 42,
    rating: 4.7,
    images: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    name: "LumaBook Pro 14",
    description:
      "A 14-inch productivity laptop with a bright display, 16GB RAM, 512GB SSD, excellent Linux compatibility, and all-day battery life.",
    price: 1299,
    category: "Electronics",
    stock: 18,
    rating: 4.8,
    images: [
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    name: "Drift Linen Overshirt",
    description:
      "Relaxed unisex linen overshirt with corozo buttons, deep pockets, and a soft washed finish for warm-weather layering.",
    price: 68,
    category: "Apparel",
    stock: 35,
    rating: 4.5,
    images: [
      "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    name: "Nordic Ceramic Dinner Set",
    description:
      "Minimal stoneware dinner set for four, finished with a hand-dipped glaze and dishwasher-safe durability.",
    price: 124,
    category: "Home",
    stock: 22,
    rating: 4.6,
    images: [
      "https://images.unsplash.com/photo-1603199506016-b9a594b593c0?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    name: "Pulse Wireless Headphones",
    description:
      "Noise-cancelling wireless headphones with a balanced sound profile, 35-hour battery, and multipoint Bluetooth.",
    price: 179,
    category: "Electronics",
    stock: 27,
    rating: 4.4,
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    name: "Harbor Weekender Bag",
    description:
      "Waxed canvas weekender with leather handles, laptop sleeve, shoe compartment, and carry-on friendly dimensions.",
    price: 142,
    category: "Travel",
    stock: 16,
    rating: 4.9,
    images: [
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    name: "Solace Pour-Over Kit",
    description:
      "Ceramic dripper, borosilicate server, paper filters, and a stainless scoop for balanced at-home pour-over coffee.",
    price: 54,
    category: "Kitchen",
    stock: 31,
    rating: 4.3,
    images: [
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    name: "Bluebell Midi Dress",
    description:
      "A flowy blue midi dress with adjustable straps, side pockets, and a breathable cotton blend for everyday wear.",
    price: 49,
    category: "Apparel",
    stock: 24,
    rating: 4.5,
    images: [
      "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=1200&q=80"
    ]
  }
];

function productText(product: (typeof products)[number]) {
  return `${product.name}. ${product.category}. ${product.description} Price: $${product.price}. Rating: ${product.rating}.`;
}

async function maybeCreateEmbedding(productId: string, text: string) {
  if (!process.env.OPENAI_API_KEY) return;

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const embeddingModel = process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small";
  const response = await openai.embeddings.create({
    model: embeddingModel,
    input: text
  });
  const vector = `[${response.data[0].embedding.join(",")}]`;

  await prisma.$executeRawUnsafe(
    `INSERT INTO "ProductEmbedding" ("id", "productId", "embedding", "createdAt", "updatedAt")
     VALUES ($1, $2, $3::vector, NOW(), NOW())
     ON CONFLICT ("productId")
     DO UPDATE SET "embedding" = EXCLUDED."embedding", "updatedAt" = NOW()`,
    `emb_${productId}`,
    productId,
    vector
  );
}

async function main() {
  const passwordHash = await bcrypt.hash("admin12345", 12);

  await prisma.user.upsert({
    where: { email: "admin@shopmind.dev" },
    update: { role: Role.ADMIN, passwordHash },
    create: {
      email: "admin@shopmind.dev",
      name: "ShopMind Admin",
      role: Role.ADMIN,
      passwordHash
    }
  });

  for (const product of products) {
    const created = await prisma.product.upsert({
      where: { name: product.name },
      update: product,
      create: product
    });
    await maybeCreateEmbedding(created.id, productText(product));
  }

  console.log("Seed complete. Admin login: admin@shopmind.dev / admin12345");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
