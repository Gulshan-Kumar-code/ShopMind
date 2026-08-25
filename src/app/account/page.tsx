import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/utils/helpers";

export default async function AccountPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/auth/signin?callbackUrl=/account");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      orders: {
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { items: true }
      }
    }
  });

  if (!user) redirect("/auth/signin?callbackUrl=/account");

  return (
    <main className="container py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-normal">Account</h1>
          <p className="mt-2 text-muted-foreground">{user.email}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/account/orders">View all orders</Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <section className="rounded-lg border bg-card p-5">
          <h2 className="font-semibold">Profile</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Name</dt>
              <dd>{user.name ?? "Not set"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Role</dt>
              <dd>{user.role}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Member since</dt>
              <dd>{user.createdAt.toLocaleDateString()}</dd>
            </div>
          </dl>
        </section>

        <section className="overflow-hidden rounded-lg border bg-card">
          <div className="border-b p-5">
            <h2 className="font-semibold">Recent orders</h2>
          </div>
          {user.orders.length ? (
            <div className="divide-y">
              {user.orders.map((order) => (
                <div
                  key={order.id}
                  className="grid gap-2 p-5 sm:grid-cols-[1fr_auto_auto] sm:items-center"
                >
                  <div>
                    <p className="font-medium">Order {order.id.slice(-8)}</p>
                    <p className="text-sm text-muted-foreground">
                      {order.items.length} items · {order.createdAt.toLocaleDateString()}
                    </p>
                  </div>
                  <p className="font-semibold">{formatCurrency(order.total)}</p>
                  <span className="rounded-md border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                    {order.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="p-5 text-sm text-muted-foreground">No orders yet.</p>
          )}
        </section>
      </div>
    </main>
  );
}
