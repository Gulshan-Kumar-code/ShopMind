import { NextResponse } from "next/server";
import Stripe from "stripe";

import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook signature is not configured." },
      { status: 400 }
    );
  }

  try {
    const rawBody = await request.text();
    const event = getStripe().webhooks.constructEvent(
      rawBody,
      signature,
      webhookSecret
    );

    if (event.type === "checkout.session.completed") {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;
      const order = await prisma.order.findUnique({
        where: { stripeSessionId: checkoutSession.id },
        include: { items: true }
      });

      if (order) {
        await prisma.$transaction([
          prisma.order.update({
            where: { id: order.id },
            data: { status: "paid" }
          }),
          ...order.items.map((item) =>
            prisma.product.update({
              where: { id: item.productId },
              data: {
                stock: {
                  decrement: item.quantity
                }
              }
            })
          ),
          prisma.cartItem.deleteMany({
            where: {
              cart: {
                userId: order.userId
              }
            }
          })
        ]);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Invalid Stripe webhook." },
      { status: 400 }
    );
  }
}
