import type {
  ChatCompletionMessageParam,
  ChatCompletionTool
} from "openai/resources/chat/completions";

import { searchProducts } from "@/lib/db-utils";
import { prisma } from "@/lib/prisma";
import { FAQS } from "@/utils/constants";
import { formatCurrency } from "@/utils/helpers";

export const shopMindSystemPrompt =
  "You are ShopMind, an e-commerce assistant. Use the provided functions to answer user questions about products, orders, or general store policies. Never hallucinate product details; always rely on function outputs. Be concise, helpful, and friendly.";

export const shopMindTools: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "searchProducts",
      description:
        "Find products that match natural language criteria, categories, price limits, ratings, or semantic product intent.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
          category: { type: "string" },
          minPrice: { type: "number" },
          maxPrice: { type: "number" },
          rating: { type: "number" },
          limit: { type: "number" }
        },
        required: ["query"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "getProductDetails",
      description:
        "Get authoritative product information before answering specific product questions.",
      parameters: {
        type: "object",
        properties: {
          productId: { type: "string" },
          productName: { type: "string" }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "getRecommendations",
      description:
        "Recommend products using the authenticated user's purchases, viewed products, or store best sellers.",
      parameters: {
        type: "object",
        properties: {
          category: { type: "string" },
          limit: { type: "number" }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "getOrderStatus",
      description: "Get the authenticated user's most recent order status.",
      parameters: {
        type: "object",
        properties: {
          orderId: { type: "string" }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "getFAQAnswer",
      description:
        "Answer common e-commerce policy questions about shipping, returns, refunds, warranties, and international delivery.",
      parameters: {
        type: "object",
        properties: {
          question: { type: "string" }
        },
        required: ["question"]
      }
    }
  }
];

type ToolContext = {
  userId?: string | null;
};

function parseArgs(args: string | undefined) {
  if (!args) return {};
  try {
    return JSON.parse(args) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function numberArg(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function stringArg(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export async function runShopMindTool(
  name: string,
  rawArgs: string | undefined,
  context: ToolContext
) {
  const args = parseArgs(rawArgs);

  if (name === "searchProducts") {
    const result = await searchProducts({
      search: stringArg(args.query),
      category: stringArg(args.category),
      minPrice: numberArg(args.minPrice),
      maxPrice: numberArg(args.maxPrice),
      rating: numberArg(args.rating),
      semantic: true,
      limit: numberArg(args.limit) ?? 5
    });

    return JSON.stringify({
      products: result.products.map((product) => ({
        id: product.id,
        name: product.name,
        price: formatCurrency(product.price),
        category: product.category,
        rating: product.rating,
        stock: product.stock,
        description: product.description
      }))
    });
  }

  if (name === "getProductDetails") {
    const productId = stringArg(args.productId);
    const productName = stringArg(args.productName);
    const product = await prisma.product.findFirst({
      where: productId
        ? { id: productId }
        : productName
          ? { name: { contains: productName, mode: "insensitive" } }
          : undefined
    });

    return JSON.stringify({ product });
  }

  if (name === "getRecommendations") {
    const limit = numberArg(args.limit) ?? 4;
    const requestedCategory = stringArg(args.category);
    let category = requestedCategory;
    const excludeProductIds: string[] = [];

    if (context.userId && !category) {
      const user = await prisma.user.findUnique({
        where: { id: context.userId },
        include: {
          viewedProducts: { take: 8, orderBy: { updatedAt: "desc" } },
          orders: {
            take: 3,
            orderBy: { createdAt: "desc" },
            include: { items: { include: { product: true } } }
          }
        }
      });

      const purchased = user?.orders.flatMap((order) => order.items) ?? [];
      const lastPurchased = purchased[0]?.product;
      const lastViewed = user?.viewedProducts[0];
      category = lastPurchased?.category ?? lastViewed?.category;
      excludeProductIds.push(
        ...purchased.map((item) => item.productId),
        ...(user?.viewedProducts.map((product) => product.id) ?? [])
      );
    }

    const products = await prisma.product.findMany({
      where: {
        ...(category ? { category } : {}),
        ...(excludeProductIds.length ? { id: { notIn: excludeProductIds } } : {})
      },
      orderBy: [{ rating: "desc" }, { createdAt: "desc" }],
      take: limit
    });

    return JSON.stringify({
      basedOn: category ?? "top-rated products",
      products: products.map((product) => ({
        id: product.id,
        name: product.name,
        price: formatCurrency(product.price),
        category: product.category,
        rating: product.rating,
        description: product.description
      }))
    });
  }

  if (name === "getOrderStatus") {
    if (!context.userId) {
      return JSON.stringify({
        error: "The user must sign in before order status can be checked."
      });
    }

    const orderId = stringArg(args.orderId);
    const order = await prisma.order.findFirst({
      where: {
        userId: context.userId,
        ...(orderId ? { id: orderId } : {})
      },
      orderBy: { createdAt: "desc" },
      include: { items: { include: { product: true } } }
    });

    return JSON.stringify({
      order: order
        ? {
            id: order.id,
            status: order.status,
            total: formatCurrency(order.total),
            createdAt: order.createdAt,
            items: order.items.map((item) => ({
              name: item.product.name,
              quantity: item.quantity
            }))
          }
        : null
    });
  }

  if (name === "getFAQAnswer") {
    const question = stringArg(args.question) ?? "";
    const match = FAQS.find((faq) =>
      question.toLowerCase().includes(faq.question.toLowerCase())
    );

    return JSON.stringify({
      answer:
        match?.answer ??
        "I could not find a matching store policy. Ask about shipping, returns, refunds, international delivery, or warranty."
    });
  }

  return JSON.stringify({ error: `Unknown tool: ${name}` });
}

export function buildChatMessages(
  memory: Array<{ role: "user" | "assistant"; content: string }>,
  message: string
): ChatCompletionMessageParam[] {
  return [
    { role: "system", content: shopMindSystemPrompt },
    ...memory.slice(-5),
    { role: "user", content: message }
  ];
}
