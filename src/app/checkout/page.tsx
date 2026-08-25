import Link from "next/link";

import { Button } from "@/components/ui/button";

type CheckoutPageProps = {
  searchParams: {
    status?: string;
    session_id?: string;
  };
};

export default function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const success = searchParams.status === "success";

  return (
    <main className="container py-12">
      <div className="mx-auto max-w-lg rounded-lg border bg-card p-8 text-center shadow-sm">
        <h1 className="text-3xl font-bold tracking-normal">
          {success ? "Payment received" : "Checkout"}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {success
            ? "Your order is being confirmed. It will appear in your account once Stripe sends the webhook."
            : "Return to your cart to start checkout."}
        </p>
        {searchParams.session_id ? (
          <p className="mt-3 break-all rounded-md bg-muted p-3 text-xs text-muted-foreground">
            Stripe session: {searchParams.session_id}
          </p>
        ) : null}
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link href="/account/orders">Orders</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Continue shopping</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
