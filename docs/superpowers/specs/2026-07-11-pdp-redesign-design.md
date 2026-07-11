# PDP UI Redesign - Action-First Layout

## Context
The current Product Detail Page (PDP) displays a lot of irrelevant metadata (SKU, Last update, crawler source/checkedAt) that clutters the UI and distracts from the core buying decisions. We need to simplify the UI to focus only on what customers care about: Price, Key Specs, Action buttons, and clear Warranty/Description.

## Solution: "Action-First" Layout (Frontend-only)
We will restructure `src/components/products/ProductDetailClient.tsx` to follow a streamlined layout, removing unnecessary metadata.

### 1. Data Filtering (The "Garbage" Collection)
- Filter out garbage keys from `specs` (e.g., `source`, `checkedAt`). 
- Only render the "Key specifications" block if there are valid specs remaining after filtering.
- Filter out placeholder/metadata descriptions (e.g., strings containing "Giá tham chiếu"). Only render "Product description" if valid text remains.

### 2. UI Restructuring (Right Column)
The order of elements will be strictly focused on action and readability:
1. **Product Name**: Kept prominent at the top.
2. **PriceDisplay & StockBadge**: Displayed together right below the title.
3. **Key Specifications**: Displayed only if valid specs exist. Placed high up so users see the hardware configuration immediately.
4. **Add to Cart Button**: Prominent call to action.
5. **Active Promotions**: Displayed if they exist.
6. **Warranty Details**: Displayed neatly at the bottom if valid.

### 3. Elements to Remove completely
The following fields will be deleted from the UI entirely:
- Brand
- SKU
- Category
- Installments
- Last update
- Reviews (unless we decide to keep the Rating, but the instruction is to clean up, so we will remove the whole block of secondary info).

## Implementation Scope
- File to modify: `src/components/products/ProductDetailClient.tsx`
- No backend/database changes. All data filtering happens on the client side before rendering.
