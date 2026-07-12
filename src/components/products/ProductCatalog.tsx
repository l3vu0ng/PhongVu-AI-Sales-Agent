"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Product } from "@/core/types";
import { Button } from "@/components/ui/Button";
import { ErrorState, SkeletonGrid } from "@/components/ui/StateViews";
import { ProductGrid } from "./ProductGrid";
import { mapCategoryLabel } from "@/infrastructues/textUtils";

type ProductResponse = {
  products: Product[];
  categories: string[];
  suggestedProducts?: Product[];
  hasExactMatches?: boolean;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

function getPaginationRange(currentPage: number, totalPages: number) {
  const delta = 2;
  const range: number[] = [];
  const rangeWithDots: (number | string)[] = [];
  let l: number | undefined;

  for (let i = 1; i <= totalPages; i++) {
    if (
      i === 1 ||
      i === totalPages ||
      (i >= currentPage - delta && i <= currentPage + delta)
    ) {
      range.push(i);
    }
  }

  for (const i of range) {
    if (l !== undefined) {
      if (i - l === 2) {
        rangeWithDots.push(l + 1);
      } else if (i - l > 2) {
        rangeWithDots.push("...");
      }
    }
    rangeWithDots.push(i);
    l = i;
  }

  return rangeWithDots;
}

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
    next.delete("page"); // Reset page to 1 on query search
    router.push(`/products?${next.toString()}`);
  }

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== "page") {
      next.delete("page"); // Reset page when filters change
    }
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
        <div className="catalog-results">
          {showingSuggestions ? (
            <div className="catalog-notice reveal-item">
              <strong>No exact matches found</strong>
              <span>Showing suggested products so you can keep browsing.</span>
            </div>
          ) : null}
          <ProductGrid products={visibleProducts} />

          {(() => {
            const pagination = data.pagination;
            if (!pagination || pagination.totalPages <= 1) return null;
            return (
              <div className="catalog-pagination">
                <button
                  type="button"
                  className="pagination-btn prev-btn"
                  disabled={pagination.page === 1}
                  onClick={() => setParam("page", String(pagination.page - 1))}
                >
                  &larr; Prev
                </button>

                <div className="pagination-pages">
                  {getPaginationRange(
                    pagination.page,
                    pagination.totalPages,
                  ).map((pageNum, index) => {
                    if (pageNum === "...") {
                      return (
                        <span
                          key={`dots-${index}`}
                          className="pagination-page-item dots"
                        >
                          ...
                        </span>
                      );
                    }
                    return (
                      <button
                        type="button"
                        key={`page-${pageNum}`}
                        className={`pagination-page-item ${
                          pagination.page === pageNum ? "active" : ""
                        }`}
                        onClick={() => setParam("page", String(pageNum))}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="pagination-btn next-btn"
                  disabled={pagination.page === pagination.totalPages}
                  onClick={() => setParam("page", String(pagination.page + 1))}
                >
                  Next &rarr;
                </button>
              </div>
            );
          })()}
        </div>
      ) : null}
    </section>
  );
}
