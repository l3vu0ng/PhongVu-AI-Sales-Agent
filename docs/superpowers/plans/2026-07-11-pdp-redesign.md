# PDP UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clean up the Product Details Page (PDP) by hiding internal metadata and prioritizing action-oriented content like price, specs, and the add to cart button.

**Architecture:** Frontend-only React component modification in `ProductDetailClient.tsx`. We will filter out garbage keys from the `specs` and `description` variables before rendering, and remove the blocks containing SKU, Brand, Category, Installments, and Last Update.

**Tech Stack:** Next.js, React, TypeScript.

## Global Constraints
- Only frontend changes, no backend/database changes.
- Ensure the Add to Cart button remains functional and disabled when out of stock.

---

### Task 1: Clean up ProductDetailClient UI

**Files:**
- Modify: `src/components/products/ProductDetailClient.tsx`

**Interfaces:**
- Consumes: `Product`, `Promotion`

- [ ] **Step 1: Write minimal implementation**

Modify `src/components/products/ProductDetailClient.tsx` to filter garbage data and remove the clutter.

```tsx
// Inside ProductDetailClient function, replace the specs extraction:
  const rawSpecs = getHighlightedSpecs({
    category: product.category,
    specs: product.specs,
    limit: 8,
  });
  const specs = rawSpecs.filter(([key]) => key !== 'source' && key !== 'checkedAt');

// Add a safe description check before returning JSX:
  const description = normalizeProductDescription(product.description);
  const showDescription = description && !description.includes("Giá tham chiếu theo Phong Vũ");
```

Remove the lines containing Brand, SKU, and the Grid of metadata (Category, Warranty, Installments, Last update, Rating, Reviews). 
Reorder the remaining JSX elements in the right-side section to this order:
1. Product Name (`<h1 ...>`)
2. `PriceDisplay` & `StockBadge` (grouped)
3. `Key specifications` (only if `specs.length > 0`)
4. Add to cart button
5. Active promotions
6. Warranty details
7. Product description (only if `showDescription` is true)

- [ ] **Step 2: Run test to verify it passes**

Since there are no component-level unit tests for this page, verification will be manual by starting the Next.js dev server and loading a product page.
Run: `curl http://localhost:3000/products/20000000-0000-4000-8000-000000000001` (or visually verify in browser).
Expected: Page loads without errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/products/ProductDetailClient.tsx
git commit -m "feat: redesign PDP layout to focus on action and remove clutter"
```
