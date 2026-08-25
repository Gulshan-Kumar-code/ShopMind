"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ProductSummary } from "@/types";
import { formatCurrency } from "@/utils/helpers";

type ProductForm = {
  id?: string;
  name: string;
  description: string;
  price: string;
  category: string;
  stock: string;
  rating: string;
  images: string;
};

const emptyForm: ProductForm = {
  name: "",
  description: "",
  price: "",
  category: "Apparel",
  stock: "0",
  rating: "0",
  images: ""
};

export function AdminProductsClient() {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function loadProducts() {
    setLoading(true);
    const response = await fetch("/api/products?limit=50", { cache: "no-store" });
    const payload = await response.json();
    setProducts(payload.products ?? []);
    setLoading(false);
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  function editProduct(product: ProductSummary) {
    setForm({
      id: product.id,
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      stock: String(product.stock),
      rating: String(product.rating),
      images: product.images.join(", ")
    });
    setMessage(null);
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    const payload = {
      name: form.name,
      description: form.description,
      price: Number(form.price),
      category: form.category,
      stock: Number(form.stock),
      rating: Number(form.rating),
      images: form.images
        .split(",")
        .map((image) => image.trim())
        .filter(Boolean)
    };

    const response = await fetch(
      form.id ? `/api/products/${form.id}` : "/api/products",
      {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }
    );
    const result = await response.json();

    if (!response.ok) {
      setMessage(result.error ?? "Unable to save product.");
      setSaving(false);
      return;
    }

    setForm(emptyForm);
    setMessage("Product saved.");
    setSaving(false);
    await loadProducts();
  }

  async function deleteProduct(id: string) {
    if (!window.confirm("Delete this product?")) return;

    const response = await fetch(`/api/products/${id}`, { method: "DELETE" });
    const payload = await response.json();

    if (!response.ok) {
      setMessage(payload.error ?? "Unable to delete product.");
      return;
    }

    setMessage("Product deleted.");
    await loadProducts();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
      <form onSubmit={saveProduct} className="space-y-4 rounded-lg border bg-card p-5">
        <div>
          <h2 className="text-lg font-semibold">
            {form.id ? "Edit Product" : "Add Product"}
          </h2>
          <p className="text-sm text-muted-foreground">
            Saved products appear in the catalog immediately.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={form.description}
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="price">Price</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              value={form.price}
              onChange={(event) => setForm({ ...form, price: event.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stock">Stock</Label>
            <Input
              id="stock"
              type="number"
              value={form.stock}
              onChange={(event) => setForm({ ...form, stock: event.target.value })}
              required
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value })
              }
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rating">Rating</Label>
            <Input
              id="rating"
              type="number"
              step="0.1"
              min="0"
              max="5"
              value={form.rating}
              onChange={(event) => setForm({ ...form, rating: event.target.value })}
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="images">Image URLs</Label>
          <Textarea
            id="images"
            value={form.images}
            onChange={(event) => setForm({ ...form, images: event.target.value })}
            placeholder="https://example.com/image.jpg"
            required
          />
        </div>
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
        <div className="flex gap-2">
          <Button disabled={saving} type="submit">
            <Plus className="h-4 w-4" />
            {saving ? "Saving" : "Save"}
          </Button>
          {form.id ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setForm(emptyForm)}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </form>

      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="border-b p-5">
          <h2 className="text-lg font-semibold">Products</h2>
          <p className="text-sm text-muted-foreground">
            {loading ? "Loading catalog..." : `${products.length} products`}
          </p>
        </div>
        <div className="divide-y">
          {products.map((product) => (
            <div
              className="grid gap-4 p-4 sm:grid-cols-[72px_1fr_auto] sm:items-center"
              key={product.id}
            >
              <div className="relative h-[72px] w-[72px] overflow-hidden rounded-md">
                <Image
                  src={product.images[0] ?? "/placeholder-image.png"}
                  alt={product.name}
                  fill
                  sizes="72px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="font-medium">{product.name}</p>
                <p className="text-sm text-muted-foreground">
                  {product.category} · {formatCurrency(product.price)} · Stock{" "}
                  {product.stock}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={`Edit ${product.name}`}
                  onClick={() => editProduct(product)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="destructive"
                  aria-label={`Delete ${product.name}`}
                  onClick={() => void deleteProduct(product.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
