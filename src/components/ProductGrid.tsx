"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";

import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProductSummary } from "@/types";
import { PRODUCT_CATEGORIES } from "@/utils/constants";

type ProductResponse = {
  products: ProductSummary[];
  total: number;
  page: number;
  totalPages: number;
};

export function ProductGrid() {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [maxPrice, setMaxPrice] = useState("");
  const [semantic, setSemantic] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const query = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "12",
      semantic: String(semantic)
    });
    if (search.trim()) params.set("search", search.trim());
    if (category !== "All") params.set("category", category);
    if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
    return params.toString();
  }, [category, maxPrice, page, search, semantic]);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/products?${query}`, {
          cache: "no-store"
        });
        const payload = (await response.json()) as ProductResponse & {
          error?: string;
        };

        if (!response.ok) {
          throw new Error(payload.error ?? "Unable to load products.");
        }

        if (!cancelled) {
          setProducts(payload.products);
          setTotalPages(payload.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load products.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadProducts();
    return () => {
      cancelled = true;
    };
  }, [query]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={submitSearch}
        className="grid gap-3 rounded-lg border bg-card p-4 shadow-sm md:grid-cols-[1fr_180px_150px_auto] md:items-center"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search shoes, laptops, dresses..."
            className="pl-9"
          />
        </div>
        <select
          className="focus-ring h-10 rounded-md border bg-background px-3 text-sm"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            setPage(1);
          }}
          aria-label="Category"
        >
          {PRODUCT_CATEGORIES.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </select>
        <Input
          value={maxPrice}
          type="number"
          min="0"
          onChange={(event) => {
            setMaxPrice(event.target.value);
            setPage(1);
          }}
          placeholder="Max price"
        />
        <div className="flex items-center gap-2">
          <Button type="submit" className="flex-1 md:flex-none">
            <SlidersHorizontal className="h-4 w-4" />
            Apply
          </Button>
          <label className="flex h-10 items-center gap-2 rounded-md border px-3 text-sm">
            <input
              checked={semantic}
              onChange={(event) => setSemantic(event.target.checked)}
              type="checkbox"
              className="h-4 w-4 accent-primary"
            />
            AI
          </label>
        </div>
      </form>

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div className="space-y-3 rounded-lg border bg-card p-3" key={index}>
              <Skeleton className="aspect-[4/3] w-full" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : products.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
          No products match those filters.
        </div>
      )}

      <div className="flex items-center justify-center gap-3">
        <Button
          variant="outline"
          disabled={page <= 1 || loading}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
        >
          Previous
        </Button>
        <span className="text-sm text-muted-foreground">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((current) => current + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
