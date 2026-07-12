# Phong Vu Storefront Frontend Design

Date: 2026-07-05
Status: approved for planning

## Goal

Build a production-leaning storefront for the current Next.js app. The experience should feel inspired by Phong Vu retail shopping: direct, trustworthy, product-first, and optimized for browsing technology products by category.

The storefront will include landing, product catalog, product detail, cart, checkout, and mock payment confirmation. Product data must come from Supabase through server APIs. Mock payment must write real records to database tables.

## Design Read

This is a Vietnamese retail e-commerce storefront for shoppers buying laptops, monitors, PCs, and accessories. The visual language should use a Phong Vu-inspired red accent, a blue trust accent for system states, crisp white surfaces, dense but readable product information, and restrained GSAP motion for polish and feedback.

Dial values:

- Design variance: 5
- Motion intensity: 5
- Visual density: 6

## Scope

Included:

- Landing page at `/`
- Product catalog at `/products`
- Product detail at `/products/[id]`
- Cart page at `/cart`
- Checkout page at `/checkout`
- Success page at `/checkout/success`
- Supabase-backed product APIs
- Mock payment API that creates `orders`, `order_items`, and `payments`
- GSAP animations for entry, transitions, cart feedback, and success state
- Loading, empty, and error states
- Tests for API behavior and cart/order calculations

Excluded:

- User authentication
- Real payment gateway integration
- Admin product management
- Voice UI
- Chat agent UI changes
- Product data fallback mocks
- Wishlist, coupons, and order history

## Route Design

### `/`

Purpose: first impression and fast entry into shopping.

Content:

- Header with logo text, category navigation, cart link
- Hero with value proposition and CTA to `/products`
- Category highlights based on available product categories
- Featured products or deals using Supabase products
- Short trust strip for stock, warranty, store support, and secure checkout

The page must not be a generic marketing landing page. It should expose real shopping actions above the fold.

### `/products`

Purpose: primary catalog browsing surface.

Features:

- Search input
- Category tabs or rail
- Sort by relevance, price low to high, price high to low
- Stock filter
- Product grid
- Empty state when no products match
- Error state when Supabase/API fails

Data source: `GET /api/products`.

### `/products/[id]`

Purpose: detailed purchase decision.

Features:

- Product image gallery using `imageUrls`
- Brand, name, SKU, category
- Sale price and original price
- Stock badge
- Specs table from `specs`
- Warranty details
- Promotions if available
- Add to cart CTA

Data source: `GET /api/products/[id]`.

### `/cart`

Purpose: review and adjust cart before checkout.

Features:

- Cart items from client cart storage
- Quantity controls
- Remove item
- Subtotal
- Continue shopping link
- Checkout CTA

Cart storage stays client-side for this phase. Each item stores product id, selected product snapshot, quantity, and unit price.

### `/checkout`

Purpose: collect mock payment and create database records.

Features:

- Order review
- Customer name
- Email
- Phone
- Shipping address
- Mock payment method
- Submit button with loading state
- Inline validation

Submit calls `POST /api/checkout/mock-payment`.

### `/checkout/success`

Purpose: confirmation after mock payment.

Features:

- Order code
- Payment status
- Total amount
- CTA back to products
- GSAP receipt reveal animation

The success page reads `orderId` from the query string, then calls a server API to load a minimal confirmation payload. Do not rely on in-memory client state for the success page.

## Component Architecture

Create these folders under `src/components`:

- `layout`
- `products`
- `cart`
- `checkout`
- `ui`

Key components:

- `StoreHeader`
- `StoreFooter`
- `HeroCommerce`
- `CategoryRail`
- `ProductGrid`
- `ProductCard`
- `ProductFilters`
- `ProductDetail`
- `PriceDisplay`
- `StockBadge`
- `CartItemRow`
- `CartSummary`
- `QuantityStepper`
- `CheckoutForm`
- `OrderReview`
- `SuccessReceipt`

Shared UI primitives:

- `Button`
- `Badge`
- `Input`
- `Select`
- `EmptyState`
- `ErrorState`
- `Skeleton`

Keep UI primitives small and local. Do not introduce a large design system package unless later requirements demand it.

## State And Data Flow

Products:

1. Pages call local API routes.
2. API routes call existing Supabase commerce adapter.
3. Pages render typed product data from `Product`.

Cart:

1. Add to cart stores product snapshot in client storage.
2. Cart page reads and edits client cart.
3. Checkout sends normalized cart items to the mock payment API.

Checkout:

1. Validate form fields client-side.
2. Send `sessionId`, customer info, and cart items to API.
3. API revalidates payload server-side.
4. API inserts order, order items, payment, and event records.
5. UI navigates to `/checkout/success`.

## API Design

### `GET /api/products`

Query params:

- `query`
- `category`
- `brand`
- `priceMin`
- `priceMax`
- `stock`
- `sort`

Response:

```ts
{
  products: Product[];
  categories: string[];
}
```

### `GET /api/products/[id]`

Response:

```ts
{
  product: Product;
  promotions: Promotion[];
}
```

Returns 404 when the product does not exist.

### `POST /api/checkout/mock-payment`

Request:

```ts
{
  sessionId: string;
  customer: {
    name: string;
    email?: string;
    phone?: string;
    shippingAddress: string;
  };
  items: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    productSnapshot: Product;
  }>;
  paymentMethod: "mock_card" | "mock_bank_transfer" | "mock_cod";
}
```

Response:

```ts
{
  orderId: string;
  paymentId: string;
  status: "paid" | "pending";
  amount: number;
  mockTransactionId: string;
}
```

## Database Design

Add tables:

### `orders`

- `id uuid primary key`
- `session_id text not null`
- `customer_name text not null`
- `customer_email text`
- `customer_phone text`
- `shipping_address text not null`
- `subtotal numeric not null`
- `status text not null`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

### `order_items`

- `id uuid primary key`
- `order_id uuid not null references orders(id)`
- `product_id uuid not null`
- `quantity integer not null`
- `unit_price numeric not null`
- `product_snapshot jsonb not null`
- `created_at timestamptz not null default now()`

### `payments`

- `id uuid primary key`
- `order_id uuid not null references orders(id)`
- `provider text not null`
- `amount numeric not null`
- `status text not null`
- `mock_transaction_id text not null`
- `created_at timestamptz not null default now()`

Security:

- Keep writes behind server API routes.
- Do not expose service role keys to client components.
- Enable RLS on new public tables.
- If using service role server-side, keep public policies restrictive.

## Visual Direction

Theme:

- Light theme only for this phase
- Background: white and cool gray
- Primary accent: Phong Vu-inspired red
- Secondary state accent: trust blue
- Text: near-black neutral
- Corners: 8px for cards and controls, pill only for small badges

Layout:

- Header height under 80px
- Product pages use dense grid layouts
- Avoid oversized hero sections
- Avoid decorative blobs and generic glass cards
- Product data remains scan-friendly on mobile

Typography:

- Use `next/font`
- Prefer a clean sans font
- Keep headings compact inside product cards
- Do not use viewport-based font scaling

## GSAP Motion Plan

Use GSAP only in client leaf components.

Required packages:

- `gsap`
- `@gsap/react`

Animations:

- Hero entrance on landing
- Category/product reveal on catalog load
- Product card hover lift using transforms
- Cart add/remove feedback
- Checkout success receipt reveal

Rules:

- Use `@gsap/react` `useGSAP` when available
- Install `gsap` and `@gsap/react` during implementation before importing them
- Scope all selectors with refs
- Clean up automatically through `useGSAP`
- Use transform and opacity properties
- Use `gsap.matchMedia` for reduced motion
- Do not animate layout-heavy properties

## Error Handling

Product APIs:

- Return 400 for invalid query params
- Return 404 for missing product detail
- Return 500 for Supabase failures with a safe generic message

Checkout API:

- Return 400 for missing customer fields, empty cart, invalid quantity, or invalid payment method
- Return 500 for database insert failures
- Do not create payment when order insert fails
- Record checkout event after successful order/payment creation

UI:

- Show skeletons during product loading
- Show inline checkout validation
- Show empty cart state with CTA to products
- Show API failure states with retry action

## Testing Plan

Add or update tests for:

- `GET /api/products`
- `GET /api/products/[id]`
- `POST /api/checkout/mock-payment`
- `GET /api/orders/[id]/confirmation`
- Cart subtotal calculation
- Order payload normalization
- Product empty and error states where practical

Verification commands:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Implementation Order

1. Add schema SQL or migration for `orders`, `order_items`, and `payments`.
2. Extend Supabase adapter with order/payment methods.
3. Add product, checkout, and order confirmation API routes.
4. Add cart utilities.
5. Build shared UI primitives.
6. Build layout and landing page.
7. Build products listing and product detail.
8. Build cart and checkout pages.
9. Add GSAP client motion components.
10. Add tests and run verification.

## Risks

- Supabase schema may not exist locally. The implementation should provide SQL/migration and fail clearly when env is missing.
- Product categories depend on live data quality.
- Client-side cart can drift from latest price. Checkout should use submitted snapshot for mock flow, but production payment should reprice server-side later.
- README describes a larger FastAPI/OpenAI/Qdrant architecture. This design intentionally targets the current Next.js implementation.

## Acceptance Criteria

- `/`, `/products`, `/products/[id]`, `/cart`, `/checkout`, and `/checkout/success` render with complete storefront UI instead of the current starter page.
- Products come from Supabase-backed API routes.
- Cart supports add, quantity update, remove, subtotal, and checkout navigation.
- Mock payment creates order, order item, and payment records.
- The UI has loading, empty, and error states.
- GSAP motion is present, scoped, cleaned up, and reduced-motion aware.
- Existing agent APIs continue to work.
- Lint, typecheck, tests, and build pass.
