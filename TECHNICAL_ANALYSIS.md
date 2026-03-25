# E-Commerce AI App — Technical Analysis

A comprehensive technical breakdown of the repository, grounded in the actual codebase.

---

## 1. Project Overview

### What This Project Does

This is a **full-stack e-commerce application** for a premium furniture store with integrated AI capabilities. It enables:

- **Product browsing** with server-side filtering (category, material, color, price, search)
- **Shopping cart** persisted in `localStorage` via Zustand
- **Stripe Checkout** for payments
- **Order management** with status tracking (paid, shipped, delivered, cancelled)
- **AI shopping assistant** (chat) that can search products and fetch order history
- **Admin dashboard** for inventory, orders, and AI-generated analytics
- **Sanity Studio** for content management (products, categories, orders, customers)
- **Live content updates** via Sanity’s Presentation API

### Problem It Solves

- **Content management**: Non-developers can manage products, categories, and orders in Sanity Studio
- **Commerce**: End-to-end purchase flow from cart to payment and order creation
- **Discovery**: AI assistant helps users find products and answer questions
- **Operations**: Admin dashboard with AI insights for inventory and sales

### Tech Stack & Rationale

| Technology | Version | Why It's Used |
|------------|---------|---------------|
| **Next.js** | 16.1.6 | App Router, RSC, server actions, API routes, image optimization |
| **React** | 19.2.3 | UI framework with React Compiler for performance |
| **Sanity** | 4.22.0 | Headless CMS for products, categories, orders, customers; real-time, schema-driven |
| **Clerk** | 7.0.1 | Auth (sign-in, user context) without custom auth backend |
| **Stripe** | 20.4.1 | Checkout, payments, webhooks; PCI-compliant |
| **Zustand** | (via shadcn) | Lightweight cart and chat state with `persist` middleware |
| **@ai-sdk/google** | 3.x | AI agent (Gemini) for shopping assistant and admin insights |
| **Shadcn/Radix** | 4.x | Accessible UI primitives, consistent design system |
| **Tailwind CSS** | 4.x | Utility-first styling with `@theme inline` in `globals.css` |
| **Biome** | 2.2.0 | Linting and formatting instead of ESLint/Prettier |

**Design decisions:**

- **Sanity as primary data store**: No Prisma/Postgres; products, categories, orders, and customers live in Sanity. Orders are created by the Stripe webhook; stock is decremented via Sanity transactions.
- **Stripe Checkout (hosted)**: Redirects to Stripe-hosted checkout instead of embedded Elements, reducing PCI scope.
- **AI SDK + ToolLoopAgent**: Structured tools (`searchProducts`, `getMyOrders`) with typed inputs via Zod.
- **Next.js 16 `proxy.ts`**: Middleware renamed from `middleware.ts` per Next.js 16 conventions; used for Clerk route protection.

---

## 2. Architecture & Component Breakdown

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Next.js App (Single App)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│  Route Groups                                                                │
│  ├── (app)     → Store: /, /products/[slug], /checkout, /orders              │
│  ├── (admin)   → Admin: /admin, /admin/orders, /admin/inventory               │
│  └── studio    → Sanity Studio: /studio/[[...tool]]                           │
└─────────────────────────────────────────────────────────────────────────────┘
         │                    │                    │
         ▼                    ▼                    ▼
   ClerkProvider        SanityAppProvider     Sanity Studio
   CartStoreProvider    (admin only)           (full Studio)
   ChatStoreProvider
   SanityLive
```

### Major Components & Their Roles

#### 2.1 Authentication (Clerk)

**Location:** `proxy.ts`, `app/(app)/layout.tsx`, `components/app/Header.tsx`

- **`proxy.ts`**: Next.js 16 middleware; runs `clerkMiddleware` and protects `/checkout`, `/orders`, `/orders/[id]`, `/checkout/success` via `createRouteMatcher` and `auth.protect()`.
- **`ClerkProvider`**: Wraps the (app) layout; provides auth context.
- **Usage**: `auth()`, `currentUser()` in server actions; `useAuth()`, `SignInButton`, `UserButton` in client components.
- **Integration**: `clerkUserId` stored in Sanity `customer` and `order` documents for user–order linkage.

**Note:** `/admin` and `/studio` are not in the protected route matcher; admin access is not enforced by Clerk.

#### 2.2 Content Management (Sanity)

**Schema types:** `sanity/schemaTypes/`

| Type | Purpose |
|------|---------|
| `product` | name, slug, description, price, category ref, material, color, dimensions, images, stock, featured, assemblyRequired |
| `category` | title, slug, image |
| `customer` | email, name, clerkUserId, stripeCustomerId, createdAt |
| `order` | orderNumber, items (product ref, qty, priceAtPurchase), total, status, customer ref, clerkUserId, email, address, stripePaymentId, createdAt |

**Clients:** `sanity/lib/client.ts`

- `client`: Read-only, `useCdn: false`, `perspective: "published"`.
- `writeClient`: Uses `SANITY_API_WRITE_TOKEN` for mutations (webhooks, server actions).

**Live content:** `sanity/lib/live.ts`

- `sanityFetch` + `SanityLive` from `next-sanity/live` for real-time updates on store pages.

**Why Sanity here:**

- Single source of truth for products, categories, orders, customers.
- Real-time editing and live preview.
- GROQ for flexible queries and projections.
- Image pipeline with hotspot support.
- Draft/publish workflow for content.

#### 2.3 Payments (Stripe)

**Flow:**

1. **Checkout:** `lib/actions/checkout.ts` → `createCheckoutSession()`
   - Validates cart items against Sanity (stock, price).
   - Gets/creates Stripe customer via `getOrCreateStripeCustomer()`.
   - Creates Checkout Session with metadata: `clerkUserId`, `userEmail`, `sanityCustomerId`, `productIds`, `quantities`.
   - Redirects to Stripe Checkout.

2. **Webhook:** `app/api/webhooks/stripe/route.ts`
   - Handles `checkout.session.completed`.
   - Idempotency via `ORDER_BY_STRIPE_PAYMENT_ID_QUERY`.
   - Creates order in Sanity with `writeClient.create()`.
   - Decrements stock via `writeClient.transaction()` with `patch().dec()`.

**Why Stripe Checkout:**

- Hosted checkout reduces PCI scope.
- Built-in address collection and payment methods.
- Webhooks for reliable order creation.

#### 2.4 AI Layer

**Shopping agent:** `lib/ai/shopping-agent.ts`

- `ToolLoopAgent` with Gemini (`gemini-3-flash-preview`).
- Tools: `searchProducts` (always), `getMyOrders` (only when authenticated).
- Instructions vary by auth state (orders tool vs. sign-in prompt).

**Tools:**

- `lib/ai/tools/search-products.ts`: Uses `AI_SEARCH_PRODUCTS_QUERY`, returns formatted products with stock status.
- `lib/ai/tools/get-my-orders.ts`: Uses `ORDERS_BY_USER_QUERY` with `clerkUserId`; returns order summaries.

**API:** `app/api/chat/route.ts`

- `createAgentUIStreamResponse` for streaming.
- Passes `userId` from `auth()` to the agent.

**Admin insights:** `app/api/admin/insights/route.ts`

- Fetches orders, revenue, inventory, top products via GROQ.
- Uses `generateText` with a structured JSON prompt for insights.
- Fallback parsing if JSON extraction fails.

#### 2.5 State Management

**Cart:** `lib/store/cart-store.ts`

- Zustand with `persist` middleware.
- `skipHydration: true` for Next.js SSR.
- `partialize` to persist only `items`, not `isOpen`.
- Provider: `CartStoreProvider` in `lib/store/cart-store-provider.tsx`.

**Chat:** `lib/store/chat-store.ts`

- Zustand for chat open/close and pending message (e.g. “similar products”).
- Provider: `ChatStoreProvider`.

#### 2.6 Admin Dashboard

**Layout:** `app/(admin)/admin/layout.tsx`

- Sidebar with Dashboard, Inventory, Orders.
- Links to Sanity Studio and back to store.
- Uses `Providers` → `SanityAppProvider` for `@sanity/sdk-react`.

**Features:**

- `StatCard`: `useDocuments` for product/order counts.
- `LowStockAlert`, `RecentOrders`: Sanity queries.
- `AIInsightsCard`: Fetches `/api/admin/insights`.
- Inventory editor: `useDocument`, `useEditDocument` for inline editing.
- `createDocument`, `createDocumentHandle` for new products.

**Why `@sanity/sdk-react`:**

- Real-time collaborative editing.
- Same project/dataset as Studio.
- Document-level subscriptions and mutations.

---

## 3. Data Flow Diagram

```mermaid
flowchart TB
    subgraph User["User Browser"]
        UI[React Components]
        Cart[Zustand Cart Store]
        Chat[Chat Store]
    end

    subgraph NextJS["Next.js App"]
        RSC[Server Components]
        SA[Server Actions]
        API[API Routes]
        MW[proxy.ts / Clerk]
    end

    subgraph External["External Services"]
        Sanity[(Sanity CMS)]
        Stripe[Stripe API]
        ClerkAuth[Clerk Auth]
        Gemini[Google Gemini]
    end

    UI --> RSC
    UI --> SA
    UI --> API
    Cart --> SA
    Chat --> API

    MW --> ClerkAuth
    MW --> RSC

    RSC -->|sanityFetch| Sanity
    SA -->|client/writeClient| Sanity
    API -->|client| Sanity
    API -->|writeClient| Sanity

    SA -->|createCheckoutSession| Stripe
    Stripe -->|webhook POST| API
    API -->|create order, decrement stock| Sanity

    API -->|stream| Gemini
    Gemini -->|searchProducts tool| Sanity
    Gemini -->|getMyOrders tool| Sanity

    SA -->|auth, currentUser| ClerkAuth
    API -->|auth| ClerkAuth
```

### Detailed Data Flows

**1. Product listing (homepage)**

```
User visits / 
  → (app)/page.tsx (RSC)
  → sanityFetch(FILTER_PRODUCTS_BY_*_QUERY, params)
  → Sanity API
  → Products rendered
  → SanityLive keeps content updated
```

**2. Add to cart**

```
User clicks AddToCart
  → addItem() from CartStoreProvider
  → Zustand setState
  → persist to localStorage
```

**3. Checkout**

```
User clicks "Pay with Stripe"
  → createCheckoutSession(items) server action
  → auth() → Clerk
  → client.fetch(PRODUCTS_BY_IDS_QUERY) → Sanity (validate stock/price)
  → getOrCreateStripeCustomer() → Stripe + Sanity
  → stripe.checkout.sessions.create(metadata: clerkUserId, productIds, quantities)
  → Redirect to Stripe Checkout
```

**4. Webhook → order creation**

```
Stripe sends checkout.session.completed
  → POST /api/webhooks/stripe
  → stripe.webhooks.constructEvent (verify signature)
  → ORDER_BY_STRIPE_PAYMENT_ID_QUERY (idempotency)
  → writeClient.create(order)
  → writeClient.transaction().patch().dec(stock).commit()
```

**5. AI chat**

```
User sends message
  → POST /api/chat (messages)
  → auth() → userId
  → createShoppingAgent({ userId })
  → ToolLoopAgent processes message
  → searchProducts / getMyOrders tools call sanityFetch
  → Stream response to client
```

---

## 4. Workflow Diagram

### End-to-End Purchase Flow

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Next.js UI
    participant SA as Server Action
    participant Sanity as Sanity
    participant Stripe as Stripe
    participant WH as Webhook

    U->>UI: Browse products (sanityFetch)
    UI->>Sanity: GROQ query
    Sanity-->>UI: Products

    U->>UI: Add to cart
    UI->>UI: Zustand addItem (persist)

    U->>UI: Go to checkout
    UI->>UI: Clerk protect (redirect if not signed in)
    U->>UI: Click "Pay with Stripe"

    UI->>SA: createCheckoutSession(items)
    SA->>Sanity: PRODUCTS_BY_IDS_QUERY (validate)
    SA->>SA: getOrCreateStripeCustomer
    SA->>Stripe: Create Checkout Session
    Stripe-->>SA: session.url
    SA-->>UI: { url }
    UI->>Stripe: Redirect to Checkout

    U->>Stripe: Complete payment
    Stripe->>WH: checkout.session.completed
    WH->>Sanity: Create order
    WH->>Sanity: Decrement stock (transaction)
    WH-->>Stripe: 200 OK

    Stripe->>UI: Redirect to /checkout/success
    U->>UI: View success page
```

### AI Shopping Assistant Flow

```mermaid
sequenceDiagram
    participant U as User
    participant Chat as ChatSheet
    participant API as /api/chat
    participant Agent as ToolLoopAgent
    participant Tools as searchProducts / getMyOrders
    participant Sanity as Sanity

    U->>Chat: "Show me leather sofas under $1000"
    Chat->>API: POST { messages }
    API->>API: auth() → userId
    API->>Agent: createShoppingAgent({ userId })

    Agent->>Agent: Parse intent
    Agent->>Tools: searchProducts(category: sofas, material: leather, maxPrice: 1000)
    Tools->>Sanity: AI_SEARCH_PRODUCTS_QUERY
    Sanity-->>Tools: Products
    Tools-->>Agent: Formatted results

    Agent->>Agent: Generate response
    Agent-->>API: Stream
    API-->>Chat: SSE stream
    Chat-->>U: Display products with links
```

---

## 5. Optimizations

### Performance

1. **Sanity CDN disabled** (`useCdn: false` in `client.ts`)
   - Use CDN for read-heavy, public content to reduce latency.
   - Keep `useCdn: false` only where freshness is critical (e.g. checkout validation).

2. **Homepage query batching**
   - `(app)/page.tsx` runs three `sanityFetch` calls (products, categories, featured).
   - Consider a single GROQ query or `Promise.all` if not already parallelized (they are in separate awaits; could be `Promise.all` for clarity).

3. **Product images**
   - `ProductCard` uses `images[0...4]` for hover; ensure `sizes` and `priority` on `next/image` are tuned for layout.

4. **Admin insights**
   - `/api/admin/insights` runs 6 GROQ queries + 1 AI call.
   - Add caching (e.g. `unstable_cache` or Redis) with a short TTL (e.g. 5 minutes).

5. **`useCartStock`**
   - Fetches on every `items` or `productIds` change.
   - Debounce or cache per product ID to avoid redundant fetches.

### Scalability

1. **Webhook reliability**
   - Webhook rethrows on error so Stripe retries.
   - Add structured logging and monitoring for failures.

2. **Stock decrement**
   - `reduce().patch().dec()` is a single transaction; good.
   - Consider handling partial failures (e.g. one product out of stock) with clearer error handling.

3. **AI rate limits**
   - No visible rate limiting on `/api/chat` or `/api/admin/insights`.
   - Add rate limiting (e.g. Upstash) to protect AI usage.

### Developer Experience

1. **Zod dependency**
   - Used by AI tools but not in `package.json`; comes via `ai` package.
   - Add `zod` explicitly for clarity and version control.

2. **TypeGen**
   - `npm run typegen` runs `sanity schema extract && sanity typegen generate`.
   - Add to CI or pre-commit to keep types in sync with schema.

3. **Environment validation**
   - Use `zod` or `t3-env` to validate env vars at startup instead of runtime checks.

4. **GROQ query organization**
   - `PRODUCT_FILTER_CONDITIONS` and `FILTERED_PRODUCT_PROJECTION` are well-factored.
   - Consider a shared fragment for common product projections.

### SEO

1. **Metadata**
   - Root layout has generic "E-Commerce AI App".
   - Add `generateMetadata` for product pages using `product.name`, `product.description`, and Open Graph images.

2. **Product slugs**
   - Use `product.slug` in URLs; ensure canonical URLs and structured data (JSON-LD) for products.

3. **Sitemap**
   - Add `app/sitemap.ts` to list products and categories from Sanity.

### Security

1. **Admin route protection**
   - `/admin` and `/studio` are not in `createRouteMatcher`.
   - Add Clerk protection for `/admin(.*)` and consider restricting `/studio` to admins.

2. **Admin insights API**
   - `/api/admin/insights` has no auth check.
   - Add `auth()` and role check before returning data.

3. **Webhook signature**
   - Stripe signature is verified; ensure `STRIPE_WEBHOOK_SECRET` is not exposed.

4. **Sanity token**
   - `SANITY_API_WRITE_TOKEN` is server-only; confirm it is never sent to the client.

### Code Quality

1. **`proxy.ts` vs `middleware.ts`**
   - Next.js 16 uses `proxy.ts`; document this in README for future maintainers.

2. **Error boundaries**
   - Add error boundaries for checkout, orders, and admin to avoid full-page crashes.

3. **Loading states**
   - Use `loading.tsx` for key routes (e.g. `app/(app)/checkout/loading.tsx`).

4. **Product schema**
   - `featured` and `assemblyRequired` are booleans; workspace rules suggest string enums for consistency, but this is optional.

---

## 6. Interview Questions & Example Answers

### Architecture & Design

**Q1: Why is Sanity used as the primary database instead of PostgreSQL + Prisma?**

**Answer:** Sanity acts as both CMS and transactional store. Benefits: (1) Non-developers can manage products and categories in Studio. (2) Real-time updates via Presentation API. (3) Single system for content and order data. (4) Draft/publish for products. Trade-off: GROQ is not a full RDBMS; complex reporting may need indexing or separate analytics. For this scale, Sanity is sufficient.

**Q2: Why does the Stripe webhook create orders in Sanity instead of a separate orders service?**

**Answer:** Orders are part of the content model (customer ref, product refs, status). Keeping them in Sanity allows: (1) Admin to manage orders in Studio. (2) GROQ for reporting and dashboards. (3) Single source of truth. The webhook uses `writeClient` with a token; idempotency is handled via `ORDER_BY_STRIPE_PAYMENT_ID_QUERY` to avoid duplicates on retries.

**Q3: How does the cart persist across sessions?**

**Answer:** Zustand with `persist` middleware and `localStorage`. `skipHydration: true` avoids hydration mismatches. `partialize` persists only `items`, not `isOpen`. The store is created in `CartStoreProvider` so each provider instance has its own store.

### Technology Choices

**Q4: Why use `proxy.ts` instead of `middleware.ts`?**

**Answer:** Next.js 16 renamed middleware to `proxy.ts`. The proxy can only redirect, rewrite, or modify headers, not return response bodies. It runs in the Node.js runtime by default. The Clerk rule and migration guide specify `proxy.ts` for Next.js 16+.

**Q5: Why is the AI shopping assistant built with ToolLoopAgent instead of a simple chat completion?**

**Answer:** ToolLoopAgent supports structured tools with typed inputs (Zod). `searchProducts` and `getMyOrders` need parameters (category, material, price, etc.). Tools call Sanity via GROQ and return structured data. A plain completion would require parsing free text and custom function-calling logic; the AI SDK’s tool pattern handles this.

**Q6: Why `useCdn: false` on the Sanity client?**

**Answer:** CDN can serve stale content. For checkout we validate against current stock and price. For product pages we want up-to-date data. Trade-off: slightly higher latency vs. correctness. For public, cacheable reads (e.g. product listing), a separate client with `useCdn: true` could be used.

### Data Flow & Debugging

**Q7: A user pays on Stripe but no order appears. How do you debug?**

**Answer:** (1) Check webhook delivery in Stripe Dashboard. (2) Verify `STRIPE_WEBHOOK_SECRET` and signature. (3) Inspect logs for `handleCheckoutCompleted` errors. (4) Confirm metadata (`clerkUserId`, `productIds`, `quantities`) is present. (5) Check idempotency: if an order exists for that `stripePaymentId`, the webhook exits early. (6) Ensure `SANITY_API_WRITE_TOKEN` has write access.

**Q8: The AI assistant returns "No orders" for a signed-in user who has orders. What could be wrong?**

**Answer:** (1) `getMyOrders` is only added when `userId` is truthy; verify `auth()` returns a userId in the API route. (2) Orders use `clerkUserId`; ensure it matches. (3) Check `ORDERS_BY_USER_QUERY` and that orders have `clerkUserId` set (from webhook metadata). (4) Confirm the user is in the same Clerk env (dev/prod).

**Q9: Cart items disappear after refresh. Why?**

**Answer:** Cart uses `skipHydration: true`. Hydration must be triggered manually (e.g. `useEffect` calling a hydrate function). If the provider does not hydrate, the store stays empty on first render. Check `CartStoreProvider` for a `useEffect` that calls the store’s hydrate.

### System Design

**Q10: How would you add inventory reservations (hold stock for 15 minutes during checkout)?**

**Answer:** (1) Add a `reservedUntil` (or similar) field to products or a separate `reservation` document type. (2) On checkout start, create a reservation and set `reservedUntil = now + 15m`. (3) GROQ filters: `stock - reservedQty > 0` where `reservedQty` sums active reservations. (4) Cron or edge function to release expired reservations. (5) Webhook clears reservation when order is created. (6) Consider optimistic locking to avoid over-selling.

**Q11: How would you scale the AI chat for 10,000 concurrent users?**

**Answer:** (1) Rate limit per user (e.g. Upstash). (2) Queue long-running requests (e.g. Inngest, Trigger.dev). (3) Cache frequent product searches. (4) Use a faster/cheaper model for simple queries. (5) Stream responses to improve perceived performance. (6) Consider edge functions for lower latency. (7) Monitor token usage and costs.

**Q12: The admin dashboard is slow. How do you optimize it?**

**Answer:** (1) Cache `/api/admin/insights` (e.g. 5-minute TTL). (2) Run GROQ queries in parallel (already done with `Promise.all`). (3) Add pagination to Recent Orders and Low Stock. (4) Use `useDocuments` filters to limit data. (5) Lazy-load AI insights. (6) Consider incremental static regeneration or background jobs for heavy aggregations.

### Trade-offs & Patterns

**Q13: What is the trade-off of storing orders in Sanity vs. a dedicated database?**

**Answer:** Sanity: unified content model, Studio UI, GROQ, real-time. Downsides: GROQ is not SQL, no foreign keys or ACID transactions in the traditional sense, cost scales with document count. A dedicated DB would give stronger transactional guarantees and cheaper analytics at scale. For this project size, Sanity is a reasonable choice.

**Q14: Why use server actions for checkout instead of an API route?**

**Answer:** Server actions simplify the flow: `createCheckoutSession` is called directly from the client, with `"use server"`. No need to define a route or handle JSON. Auth is checked with `auth()`. Validation and Stripe calls stay on the server. Error handling can use `useTransition` and toast. API routes are still used for webhooks (external caller) and chat (streaming).

**Q15: The product schema has both `featured` (boolean) and `assemblyRequired` (boolean). The workspace rules prefer string enums. Why might booleans be used here?**

**Answer:** For binary flags, booleans are clear and simple. String enums help when there are multiple states (e.g. status: paid | shipped | delivered). For `featured` and `assemblyRequired`, true/false is sufficient. If we needed "featured", "promoted", "new", a string enum would be better.

---

## 7. Testing

The project uses a three-tier testing strategy. See **[docs/TESTING.md](docs/TESTING.md)** for full documentation.

### Summary

| Tier | Framework | Location | Purpose |
|------|------------|----------|---------|
| **Unit** | Vitest | `lib/**/*.test.ts` | Utils (`cn`, `formatPrice`, `formatDate`, `formatOrderNumber`), cart store, chat store |
| **Integration** | Vitest | `**/*.integration.test.ts` | Checkout server actions, Stripe webhook API (mocked Clerk, Sanity, Stripe) |
| **E2E** | Playwright | `e2e/*.spec.ts` | Homepage, cart sheet, product navigation, checkout auth redirect |

### Commands

- `npm run test` — All unit + integration
- `npm run test:unit` — Unit only
- `npm run test:integration` — Integration only
- `npm run test:coverage` — Coverage report
- `npm run test:e2e` — Playwright E2E (starts dev server)

### Notable Patterns

- **Vitest setup:** `vitest.setup.ts` sets mock env vars (Stripe, Sanity) so modules load without throwing.
- **Cart tests:** `localStorage.clear()` in `beforeEach` to avoid persist middleware pollution.
- **Integration mocks:** `vi.mock()` for Clerk, Sanity client, Stripe, and customer actions.
- **E2E:** `test.skip()` when no products/cart items available (graceful handling of empty store).

---

*Document generated from analysis of the repository. Last updated: March 2025.*
