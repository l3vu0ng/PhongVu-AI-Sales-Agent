"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Product } from "@/core/types";
import { Button } from "@/components/ui/Button";
import { ErrorState, SkeletonGrid } from "@/components/ui/StateViews";
import { ProductGrid } from "./ProductGrid";
import { mapCategoryLabel } from "@/lib/textUtils";

type ProductResponse = {
  products: Product[];
  categories: string[];
  brands?: string[];
  suggestedProducts?: Product[];
  hasExactMatches?: boolean;
  total?: number;
  page?: number;
  limit?: number;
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
    next.delete("page");
    router.push(`/products?${next.toString()}`);
  }

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    
    if (name === "category") {
      next.delete("brand");
    }
    
    next.delete("page");
    router.push(`/products?${next.toString()}`);
  }

  function setPage(page: number) {
    const next = new URLSearchParams(searchParams.toString());
    next.set("page", page.toString());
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

      {searchParams.get("category") && data?.brands && data.brands.length > 0 ? (
        <div className="category-tabs" style={{ marginTop: "12px", borderTop: "none", paddingTop: 0 }}>
          <button
            type="button"
            className={!searchParams.get("brand") ? "active" : ""}
            onClick={() => setParam("brand", "")}
          >
            All Brands
          </button>
          {data.brands.map((brand) => (
            <button
              type="button"
              key={brand}
              className={searchParams.get("brand") === brand ? "active" : ""}
              onClick={() => setParam("brand", brand)}
            >
              {brand}
            </button>
          ))}
        </div>
      ) : null}

      {loading ? <SkeletonGrid /> : null}
      {error ? (
        <ErrorState message={error} onRetry={() => router.refresh()} />
      ) : null}
      {!loading && !error && data ? (
        <div className="catalog-results">
          {showingSuggestions ? (
            <div className="catalog-notice reveal-item">
              <strong>No exact matches found</strong>
              <span>Showing suggested products so you can keep browsing.</span>
            </div>
          ) : null}
          <ProductGrid products={visibleProducts} />
          {data.total && data.limit && data.total > data.limit && !showingSuggestions ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginTop: '2rem' }}>
              <Button
                variant="secondary"
                disabled={(data.page ?? 1) <= 1}
                onClick={() => setPage((data.page ?? 1) - 1)}
              >
                Trang trước
              </Button>
              <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                Trang {data.page ?? 1} / {Math.ceil(data.total / data.limit)}
              </span>
              <Button
                variant="secondary"
                disabled={(data.page ?? 1) >= Math.ceil(data.total / data.limit)}
                onClick={() => setPage((data.page ?? 1) + 1)}
              >
                Trang sau
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
