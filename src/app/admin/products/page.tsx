import { redirect } from "next/navigation";

import { AdminProductsClient } from "@/components/AdminProductsClient";
import { getSession, isAdmin } from "@/lib/auth";

export default async function AdminProductsPage() {
  const session = await getSession();
  if (!session) redirect("/auth/signin?callbackUrl=/admin/products");
  if (!isAdmin(session)) redirect("/");

  return (
    <main className="container py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-normal">Manage products</h1>
        <p className="mt-2 text-muted-foreground">
          Create, edit, and remove catalog products.
        </p>
      </div>
      <AdminProductsClient />
    </main>
  );
}
