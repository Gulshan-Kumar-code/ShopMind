import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { getSession, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/utils/helpers";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/auth/signin?callbackUrl=/admin");
  if (!isAdmin(session)) redirect("/");

  const [productCount, orderCount, userCount, revenueResult, recentOrders] =
    await Promise.all([
      prisma.product.count(),
      prisma.order.count(),
      prisma.user.count(),
      prisma.order.aggregate({
        where: { status: { in: ["paid", "shipped", "delivered"] } },
        _sum: { total: true }
      }),
      prisma.order.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { user: true, items: true }
      })
    ]);

  const stats = [
    ["Revenue", formatCurrency(revenueResult._sum.total ?? 0)],
    ["Orders", String(orderCount)],
    ["Products", String(productCount)],
    ["Customers", String(userCount)]
  ];

  return (
    <main className="container py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-normal">Admin</h1>
          <p className="mt-2 text-muted-foreground">
            Store performance, product management, and order activity.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/products">Manage products</Link>
        </Button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div className="rounded-lg border bg-card p-5" key={label}>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </section>

      <section className="mt-8 overflow-hidden rounded-lg border bg-card">
        <div className="border-b p-5">
          <h2 className="font-semibold">Recent orders</h2>
        </div>
        <div className="divide-y">
          {recentOrders.length ? (
            recentOrders.map((order) => (
              <div
                className="grid gap-2 p-5 sm:grid-cols-[1fr_auto_auto] sm:items-center"
                key={order.id}
              >
                <div>
                  <p className="font-medium">{order.user.email}</p>
                  <p className="text-sm text-muted-foreground">
                    {order.items.length} items · {order.createdAt.toLocaleDateString()}
                  </p>
                </div>
                <p className="font-semibold">{formatCurrency(order.total)}</p>
                <span className="rounded-md border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                  {order.status}
                </span>
              </div>
            ))
          ) : (
            <p className="p-5 text-sm text-muted-foreground">No orders yet.</p>
          )}
        </div>
      </section>
    </main>
  );
}
