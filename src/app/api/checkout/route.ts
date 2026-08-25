import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { absoluteUrl } from "@/utils/helpers";

export async function POST() {
  const session = await getSession();
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: session.user.id },
      include: { items: { include: { product: true } } }
    });

    if (!cart?.items.length) {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
    }

    const unavailable = cart.items.find(
      (item) => item.quantity > item.product.stock || item.product.stock <= 0
    );

    if (unavailable) {
      return NextResponse.json(
        { error: `${unavailable.product.name} is no longer available in that quantity.` },
        { status: 400 }
      );
    }

    const total = cart.items.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );

    const order = await prisma.order.create({
      data: {
        userId: session.user.id,
        total,
        status: "pending",
        items: {
          create: cart.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.product.price
          }))
        }
      }
    });

    const stripeSession = await getStripe().checkout.sessions.create({
      mode: "payment",
      customer_email: session.user.email,
      line_items: cart.items.map((item) => ({
        quantity: item.quantity,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(item.product.price * 100),
          product_data: {
            name: item.product.name,
            description: item.product.description.slice(0, 240),
            images: item.product.images.slice(0, 1)
          }
        }
      })),
      metadata: {
        orderId: order.id,
        userId: session.user.id
      },
      success_url: absoluteUrl("/checkout?status=success&session_id={CHECKOUT_SESSION_ID}"),
      cancel_url: absoluteUrl("/cart?checkout=cancelled")
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: stripeSession.id }
    });

    return NextResponse.json({ url: stripeSession.url });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to start checkout." },
      { status: 500 }
    );
  }
}
