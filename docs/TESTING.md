# Testing Documentation

This document describes the testing strategy, structure, and how to run tests for the E-Commerce AI App.

---

## Overview

The project uses a three-tier testing approach:

| Tier | Framework | Purpose |
|------|-----------|---------|
| **Unit** | Vitest | Isolated logic: utils, stores, pure functions |
| **Integration** | Vitest | Server actions, API routes with mocked external services |
| **E2E** | Playwright | Full user flows in a real browser |

---

## Test Commands

| Command | Description |
|---------|-------------|
| `npm run test` | Run all unit + integration tests |
| `npm run test:unit` | Run unit tests only (excludes `*.integration.test.ts`) |
| `npm run test:integration` | Run integration tests only |
| `npm run test:coverage` | Run all tests with coverage report |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:e2e` | Run Playwright E2E tests |
| `npm run test:e2e:ui` | Run E2E tests with Playwright UI |
| `npm run test:e2e:install` | Install Playwright Chromium browser |

---

## Unit Tests

**Framework:** Vitest with jsdom  
**Config:** `vitest.config.ts`  
**Pattern:** `*.test.ts` (excluded from integration run)

### What's Tested

#### 1. `lib/utils.test.ts` — Utility Functions

| Function | Test Coverage |
|----------|---------------|
| `cn` | Class merging, conditional classes, Tailwind conflict resolution, empty/undefined/null inputs |
| `formatPrice` | Default currency, zero, null/undefined, custom currency, decimal formatting, negative amounts |
| `formatDate` | Null/undefined fallbacks, long/short/datetime formats |
| `formatOrderNumber` | Last segment extraction, null/undefined, single segment, multiple hyphens, empty string |

#### 2. `lib/store/cart-store.test.ts` — Cart State

| Action | Test Coverage |
|--------|---------------|
| `addItem` | New item, custom quantity, increment existing, image field, multiple items |
| `removeItem` | By productId, non-existent item, last item removal |
| `updateQuantity` | Update existing, remove when 0 or negative, non-existent item |
| `clearCart` | Remove all items, empty cart no-op |
| `toggleCart` | Open when closed, close when open |
| `openCart` / `closeCart` | Direct state toggling |
| Initial state | Empty cart, custom initial state |

**Note:** `beforeEach` clears `localStorage` to avoid persist middleware pollution between tests.

#### 3. `lib/store/chat-store.test.ts` — Chat State

| Action | Test Coverage |
|--------|---------------|
| `openChat` / `closeChat` | State toggling |
| `openChatWithMessage` | Opens chat and sets pending message, overwrites previous |
| `toggleChat` | Open when closed, close when open |
| `clearPendingMessage` | Clears message, does not affect `isOpen` |
| Initial state | Closed chat, custom initial state |

---

## Integration Tests

**Framework:** Vitest with jsdom  
**Config:** `vitest.integration.config.ts`  
**Pattern:** `*.integration.test.ts`

Integration tests mock external services (Clerk, Sanity, Stripe) and verify server-side logic and API behavior.

### What's Tested

#### 1. `lib/actions/checkout.integration.test.ts` — Checkout Server Actions

**Mocks:** `@clerk/nextjs/server`, `@/sanity/lib/client`, `./customer`, `stripe`

| Function | Test Coverage |
|----------|---------------|
| `createCheckoutSession` | Unauthenticated → error; empty cart → error; null cart → error; product not found → validation error; out of stock → error; quantity exceeds stock → error; valid flow → success + Stripe URL, metadata, customer creation |
| `getCheckoutSession` | Unauthenticated → error; session belongs to different user → error; valid session → returns details (email, amount, line items) |

#### 2. `app/api/webhooks/stripe/route.integration.test.ts` — Stripe Webhook API

**Mocks:** `next/headers`, `stripe`, `@/sanity/lib/client` (client + writeClient)

| Scenario | Test Coverage |
|----------|---------------|
| Signature validation | Missing header → 400; invalid signature → 400 |
| `checkout.session.completed` | Valid event → 200, creates order, decrements stock; idempotency (existing order) → 200, no create; missing metadata → 200, no create |
| Unhandled events | Returns 200, no side effects |

---

## E2E Tests

**Framework:** Playwright  
**Config:** `playwright.config.ts`  
**Location:** `e2e/*.spec.ts`

E2E tests run against a live Next.js dev server (`npm run dev`) and verify user-facing behavior in Chromium.

### Configuration

- **Base URL:** `http://127.0.0.1:3000`
- **Web server:** Starts `npm run dev`, reuses existing server if running
- **Timeout:** 30 seconds per test
- **Retries:** 2 in CI, 0 locally
- **Artifacts:** Trace on first retry, screenshot on failure
- **Report:** HTML + dot reporter

### What's Tested

#### 1. `e2e/home.spec.ts` — Homepage

| Test | Assertion |
|------|-----------|
| Loads and displays store branding | "The Furniture Store" link visible |
| Shows shop heading | Heading with "Shop" visible |
| Has cart button in header | "Open cart" button visible |
| Shows product section | "X product(s) found" text visible (timeout 10s) |

#### 2. `e2e/cart.spec.ts` — Cart Sheet

| Test | Assertion |
|------|-----------|
| Opens cart sheet when cart button clicked | Dialog with "Shopping Cart" visible |
| Shows empty cart state | "Your cart is empty" and "Add some items" visible |
| Adds product to cart | Add to Basket → cart shows item count, empty state hidden (skips if no products) |

#### 3. `e2e/product.spec.ts` — Product Pages

| Test | Assertion |
|------|-----------|
| Navigates to product detail on card click | URL matches `/products/` (skips if no products) |
| Product detail shows add to basket when in stock | Add to Basket or Out of Stock button visible (skips if no products) |

#### 4. `e2e/checkout.spec.ts` — Checkout (Auth Protection)

| Test | Assertion |
|------|-----------|
| Redirects away when unauthenticated | User is not on `/checkout` after navigation (Clerk redirect) |

---

## Test Setup

### Vitest Setup (`vitest.setup.ts`)

Runs before all Vitest tests. Sets mock env vars so modules don't throw at load time:

```ts
STRIPE_SECRET_KEY=sk_test_mock
STRIPE_WEBHOOK_SECRET=whsec_mock
NEXT_PUBLIC_SANITY_PROJECT_ID=test-project
NEXT_PUBLIC_SANITY_DATASET=test
```

### Path Aliases

Both Vitest configs resolve `@/*` to the project root, matching Next.js `tsconfig.json`.

### Coverage

- **Provider:** `@vitest/coverage-v8`
- **Reporters:** text, json, html
- **Include:** `lib/**/*.ts`, `lib/**/*.tsx`
- **Exclude:** test files, node_modules, .next

---

## Running E2E Tests

1. **First time:** Install Chromium:
   ```bash
   npm run test:e2e:install
   ```

2. **Run tests:** Start dev server (or let Playwright start it):
   ```bash
   npm run test:e2e
   ```

3. **Debug:** Use UI mode:
   ```bash
   npm run test:e2e:ui
   ```

4. **View report:** After a run:
   ```bash
   npx playwright show-report
   ```

---

## Test File Layout

```
ecommerce/
├── e2e/
│   ├── home.spec.ts
│   ├── cart.spec.ts
│   ├── product.spec.ts
│   └── checkout.spec.ts
├── lib/
│   ├── utils.test.ts
│   ├── store/
│   │   ├── cart-store.test.ts
│   │   └── chat-store.test.ts
│   └── actions/
│       └── checkout.integration.test.ts
├── app/
│   └── api/
│       └── webhooks/
│           └── stripe/
│               └── route.integration.test.ts
├── vitest.config.ts
├── vitest.integration.config.ts
├── vitest.setup.ts
└── playwright.config.ts
```

---

## CI Considerations

- **Unit/Integration:** Run `npm run test` (or `test:unit` + `test:integration` separately).
- **E2E:** Run `npm run test:e2e`; Playwright starts the dev server. Use `reuseExistingServer: true` to avoid duplicate servers in CI.
- **Coverage:** Run `npm run test:coverage` and upload the `coverage/` output if using a coverage service.
