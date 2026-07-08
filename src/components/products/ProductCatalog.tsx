"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Product } from "@/core/types";
import { Button } from "@/components/ui/Button";
import { ErrorState, SkeletonGrid } from "@/components/ui/StateViews";
import { Reveal } from "@/components/motion/Reveal";
import { ProductGrid } from "./ProductGrid";
import { mapCategoryLabel } from "@/lib/textUtils";

type ProductResponse = {
  products: Product[];
  categories: string[];
  suggestedProducts?: Product[];
  hasExactMatches?: boolean;
};

export function ProductCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [result, setResult] = useState<{
    key: string | null;
    data: ProductResponse | null;
    error: string | null;
  }>({ key: null, data: null, error: null });
  const [query, setQuery] = useState(searchParams.get("query") ?? "");

  const qs = useMemo(() => searchParams.toString(), [searchParams]);
  const data = result.key === qs ? result.data : null;
  const error = result.key === qs ? result.error : null;
  const loading = result.key !== qs;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/products${qs ? `?${qs}` : ""}`)
      .then(async (response) => {
        if (!response.ok) {
          const data = (await response.json().catch(() => ({}))) as {
            message?: string;
            error?: string;
          };
          throw new Error(data.message ?? "Unable to load catalog");
        }
        return (await response.json()) as ProductResponse;
      })
      .then((nextData) => {
        if (!cancelled) setResult({ key: qs, data: nextData, error: null });
      })
      .catch((fetchError: Error) => {
        if (!cancelled) {
          setResult({ key: qs, data: null, error: fetchError.message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [qs]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = new URLSearchParams(searchParams.toString());
    if (query.trim()) next.set("query", query.trim());
    else next.delete("query");
    router.push(`/products?${next.toString()}`);
  }

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    router.push(`/products?${next.toString()}`);
  }

  const visibleProducts = data?.products.length
    ? data.products
    : (data?.suggestedProducts ?? []);
  const showingSuggestions =
    data && data.hasExactMatches === false && visibleProducts.length > 0;

  return (
    <section className="catalog-shell">
      <div className="catalog-toolbar">
        <form onSubmit={submit} className="search-form">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search laptops, monitors, PCs..."
          />
          <Button type="submit">Search</Button>
        </form>
        <select
          value={searchParams.get("sort") ?? ""}
          onChange={(event) => setParam("sort", event.target.value)}
          aria-label="Sort products"
        >
          <option value="">Most relevant</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </div>

      <div className="category-tabs">
        <button
          type="button"
          className={!searchParams.get("category") ? "active" : ""}
          onClick={() => setParam("category", "")}
        >
          All
        </button>
        {(data?.categories ?? []).map((category) => (
          <button
            type="button"
            key={category}
            className={
              searchParams.get("category") === category ? "active" : ""
            }
            onClick={() => setParam("category", category)}
          >
            {mapCategoryLabel(category)}
          </button>
        ))}
      </div>

      {loading ? <SkeletonGrid /> : null}
      {error ? (
        <ErrorState message={error} onRetry={() => router.refresh()} />
      ) : null}
      {!loading && !error && data ? (
        <Reveal className="catalog-results">
          {showingSuggestions ? (
            <div className="catalog-notice reveal-item">
              <strong>No exact matches found</strong>
              <span>Showing suggested products so you can keep browsing.</span>
            </div>
          ) : null}
          <ProductGrid products={visibleProducts} />
        </Reveal>
      ) : null}
    </section>
  );
}
