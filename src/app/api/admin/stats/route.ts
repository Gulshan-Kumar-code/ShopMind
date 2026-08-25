import { NextResponse } from "next/server";

import { getSession, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!isAdmin(session)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const [productCount, orderCount, userCount, revenueResult, groupedItems] =
      await Promise.all([
        prisma.product.count(),
        prisma.order.count(),
        prisma.user.count(),
        prisma.order.aggregate({
          where: { status: { in: ["paid", "shipped", "delivered"] } },
          _sum: { total: true }
        }),
        prisma.orderItem.groupBy({
          by: ["productId"],
          _sum: { quantity: true },
          orderBy: { _sum: { quantity: "desc" } },
          take: 5
        })
      ]);

    const products = await prisma.product.findMany({
      where: {
        id: {
          in: groupedItems.map((item) => item.productId)
        }
      }
    });

    const topProducts = groupedItems.map((item) => {
      const product = products.find((entry) => entry.id === item.productId);
      return {
        productId: item.productId,
        name: product?.name ?? "Unknown product",
        quantity: item._sum.quantity ?? 0
      };
    });

    return NextResponse.json({
      productCount,
      orderCount,
      userCount,
      revenue: revenueResult._sum.total ?? 0,
      topProducts
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to load admin stats." },
      { status: 500 }
    );
  }
}
