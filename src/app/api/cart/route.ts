import { NextResponse } from "next/server";
import { z } from "zod";

import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const cartSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().min(0).default(1),
  mode: z.enum(["set", "increment"]).default("set")
});

async function getUserCart(userId: string) {
  const cart = await prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId }
  });

  return prisma.cart.findUnique({
    where: { id: cart.id },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: { product: true }
      }
    }
  });
}

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const cart = await getUserCart(session.user.id);
    return NextResponse.json({ cart });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Unable to load cart." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = cartSchema.parse(await request.json());
    const product = await prisma.product.findUnique({
      where: { id: body.productId }
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const cart = await prisma.cart.upsert({
      where: { userId: session.user.id },
      update: {},
      create: { userId: session.user.id }
    });

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId: product.id
        }
      }
    });

    const nextQuantity =
      body.mode === "increment"
        ? (existingItem?.quantity ?? 0) + body.quantity
        : body.quantity;

    if (nextQuantity > product.stock) {
      return NextResponse.json(
        { error: `Only ${product.stock} items are available.` },
        { status: 400 }
      );
    }

    if (nextQuantity === 0) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id, productId: product.id }
      });
    } else {
      await prisma.cartItem.upsert({
        where: {
          cartId_productId: {
            cartId: cart.id,
            productId: product.id
          }
        },
        update: { quantity: nextQuantity },
        create: {
          cartId: cart.id,
          productId: product.id,
          quantity: nextQuantity
        }
      });
    }

    const updatedCart = await getUserCart(session.user.id);
    return NextResponse.json({ cart: updatedCart });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid cart payload." },
        { status: 400 }
      );
    }

    console.error(error);
    return NextResponse.json({ error: "Unable to update cart." }, { status: 500 });
  }
}
