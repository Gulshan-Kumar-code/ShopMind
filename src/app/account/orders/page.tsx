import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/utils/helpers";

export default async function OrdersPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/auth/signin?callbackUrl=/account/orders");

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: { items: { include: { product: true } } }
  });

  return (
    <main className="container py-8">
      <h1 className="text-3xl font-bold tracking-normal">Orders</h1>
      <div className="mt-6 space-y-4">
        {orders.length ? (
          orders.map((order) => (
            <section className="rounded-lg border bg-card p-5" key={order.id}>
              <div className="flex flex-col gap-2 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold">Order {order.id.slice(-8)}</h2>
                  <p className="text-sm text-muted-foreground">
                    {order.createdAt.toLocaleString()}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-semibold">{formatCurrency(order.total)}</p>
                  <p className="text-sm text-muted-foreground">{order.status}</p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span>{item.product.name}</span>
                    <span className="text-muted-foreground">
                      {item.quantity} x {formatCurrency(item.price)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))
        ) : (
          <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
            No orders yet.
          </div>
        )}
      </div>
    </main>
  );
}
