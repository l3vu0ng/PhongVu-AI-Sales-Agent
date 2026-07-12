"use client";

import React, { useState } from "react";
import { ProductCard } from "@/components/products/ProductCard";
import type { Product } from "@/core/types";

interface ProductSliderProps {
  products: Product[];
}

export function ProductSlider({ products }: ProductSliderProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 5;
  const totalPages = Math.ceil(products.length / itemsPerPage);

  if (products.length === 0) return null;

  const displayProducts = products.slice(
    currentPage * itemsPerPage,
    (currentPage + 1) * itemsPerPage,
  );

  const handlePrev = () => {
    if (currentPage > 0) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  return (
    <div className="product-slider-container">
      {totalPages > 1 && currentPage > 0 && (
        <button
          type="button"
          className="slider-arrow left"
          onClick={handlePrev}
          aria-label="Previous products"
        >
          &lsaquo;
        </button>
      )}

      <div className="grid-5-cols slider-fade-in" key={currentPage}>
        {displayProducts.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>

      {totalPages > 1 && currentPage < totalPages - 1 && (
        <button
          type="button"
          className="slider-arrow right"
          onClick={handleNext}
          aria-label="Next products"
        >
          &rsaquo;
        </button>
      )}
    </div>
  );
}
