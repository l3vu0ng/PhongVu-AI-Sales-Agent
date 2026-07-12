# Display Warranty Policies Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Link and display detailed warranty policies from the `warranty_policies` Supabase table to the Product Detail Page (PDP).

**Architecture:** 
1. Expand the `Product` domain model and `ProductRow` adapter to include `warranty_policy_code`.
2. Enhance the Next.js API route `/api/products/[id]` to fetch the associated `WarrantyPolicy` using the adapter's `getWarrantyPolicyByCode` method.
3. Update `ProductDetailClient.tsx` to consume the fetched `WarrantyPolicy` and render rich policy details (duration, exchange terms, etc.) if available.

**Tech Stack:** Next.js, React, TypeScript, Supabase.

## Global Constraints
- Database schema changes (adding `warranty_policy_code` to `products` table) must be done manually by the user in Supabase.
- Fallback gracefully to the old `warrantyDetails` string if no policy code is found or if the API fetch fails.

---

### Task 1: Update Domain and Adapter Types

**Files:**
- Modify: `src/core/types/domain.ts:1-25`
- Modify: `src/lib/supabase/adapter.ts:29-50` and `210-230`
- Modify: `src/lib/demoCatalog.ts:630-650`

**Interfaces:**
- Consumes: Existing `Product` type.
- Produces: `Product` with `warrantyPolicyCode?: string`.

- [ ] **Step 1: Write the minimal implementation**

Update `src/core/types/domain.ts` to add `warrantyPolicyCode` to `Product`:
```typescript
export interface Product {
  // ... existing fields ...
  warrantyMonths?: number;
  warrantyDetails?: string;
  warrantyPolicyCode?: string; // ADD THIS
  stockStatus: "in_stock" | "low_stock" | "out_of_stock";
  // ...
}
```

Update `src/lib/supabase/adapter.ts`:
Add `warranty_policy_code: string | null;` to `ProductRow` type.
Update `mapProduct` function to map it:
```typescript
    warrantyDetails: row.warranty_details ?? undefined,
    warrantyPolicyCode: row.warranty_policy_code ?? undefined, // ADD THIS
    stockStatus: row.stock_status ?? "in_stock",
```

Update `src/lib/demoCatalog.ts` (inside `getDemoProductById` or wherever products are mapped):
```typescript
    warrantyMonths: category === "Phụ kiện" ? 12 : 24,
    warrantyDetails: "Bảo hành chính hãng theo chính sách Phong Vũ.",
    warrantyPolicyCode: "PV_CARE_24", // ADD THIS FOR DEMO
```

- [ ] **Step 2: Commit**

```bash
git add src/core/types/domain.ts src/lib/supabase/adapter.ts src/lib/demoCatalog.ts
git commit -m "feat: add warrantyPolicyCode to Product domain"
```

---

### Task 2: Update Product API Route

**Files:**
- Modify: `src/app/api/products/[id]/route.ts`

**Interfaces:**
- Consumes: `Product` with `warrantyPolicyCode`.
- Produces: JSON response with `{ product, promotions, warrantyPolicy }`.

- [ ] **Step 1: Write minimal implementation**

Modify `src/app/api/products/[id]/route.ts` to fetch the policy:
```typescript
// Inside the GET try block:
    const promotions = await commerceAdapter.getActivePromotions({
      productId: product.id,
      category: product.category,
    });

    let warrantyPolicy = null;
    if (product.warrantyPolicyCode) {
      try {
        warrantyPolicy = await commerceAdapter.getWarrantyPolicyByCode(product.warrantyPolicyCode);
      } catch (err) {
        console.error("Failed to load warranty policy:", err);
      }
    }

    return Response.json({ product, promotions, warrantyPolicy });
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/products/[id]/route.ts
git commit -m "feat: fetch and return warranty policy in product api"
```

---

### Task 3: Update Frontend Component

**Files:**
- Modify: `src/components/products/ProductDetailClient.tsx`

**Interfaces:**
- Consumes: `{ product, promotions, warrantyPolicy }` from API.

- [ ] **Step 1: Write minimal implementation**

Modify `src/components/products/ProductDetailClient.tsx`:
Add `import type { WarrantyPolicy } from "@/core/types";`
Add `const [warrantyPolicy, setWarrantyPolicy] = useState<WarrantyPolicy | null>(null);` to states.

Update the API fetch `.then(data)` block:
```typescript
        return (await response.json()) as {
          product: Product;
          promotions: Promotion[];
          warrantyPolicy?: WarrantyPolicy; // ADD THIS
        };
      })
      .then((data) => {
        setProduct(data.product);
        setPromotions(data.promotions);
        setWarrantyPolicy(data.warrantyPolicy || null); // ADD THIS
        setError(null);
      })
```

Replace the `warrantyDetails` render block with a rich UI for `warrantyPolicy` (fallback to `product.warrantyDetails` if no policy):
```tsx
        {warrantyPolicy ? (
          <div
            style={{
              marginTop: "8px",
              padding: "14px 16px",
              borderRadius: "8px",
              backgroundColor: "#f7f9fc",
              border: "1px solid #e5e7eb",
            }}
          >
            <strong style={{ display: "block", marginBottom: "6px", color: "#111827" }}>
              {warrantyPolicy.name} ({warrantyPolicy.code})
            </strong>
            <ul style={{ color: "#4b5563", fontSize: "14px", lineHeight: 1.6, margin: 0, paddingLeft: "20px" }}>
              <li><strong>Duration:</strong> {warrantyPolicy.durationMonths} months</li>
              {warrantyPolicy.exchangePolicy && <li><strong>Exchange:</strong> {warrantyPolicy.exchangePolicy}</li>}
              {warrantyPolicy.termsAndConditions && <li><strong>Terms:</strong> {warrantyPolicy.termsAndConditions}</li>}
            </ul>
          </div>
        ) : product.warrantyDetails ? (
          <div
            style={{
              marginTop: "8px",
              padding: "14px 16px",
              borderRadius: "8px",
              backgroundColor: "#f7f9fc",
              border: "1px solid #e5e7eb",
            }}
          >
            <strong style={{ display: "block", marginBottom: "6px", color: "#111827" }}>
              Warranty details
            </strong>
            <span style={{ color: "#4b5563", fontSize: "14px", lineHeight: 1.6 }}>
              {product.warrantyDetails}
            </span>
          </div>
        ) : null}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/products/ProductDetailClient.tsx
git commit -m "feat: display rich warranty policy UI on PDP"
```
