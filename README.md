# Ecommerce Platform

A production-grade, full-stack ecommerce platform built as a Turborepo monorepo. It ships two independent Next.js 15 applications: a customer-facing storefront and a separate admin CMS. Both share a common PostgreSQL database layer, a shared component library, and consistent TypeScript and ESLint configurations across the entire repository.

The project was built to reflect the standards of a professional engineering team rather than a tutorial project. Every decision from strict TypeScript configuration to serverless database connectivity to AI-assisted content generation was made with production maintainability in mind.

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database](#database)
- [Development Workflow](#development-workflow)
- [Deployment](#deployment)
- [Technical Challenges and How We Solved Them](#technical-challenges-and-how-we-solved-them)
- [Future Improvements](#future-improvements)

---

## Features

### Storefront (port 3000)

- Responsive homepage with a hero section, featured products grid, and value proposition strip.
- Product listing page with URL-based category filtering. Filters are shareable links, not client-only state.
- Product detail page with image gallery, variant selector (size, color, etc.), stock awareness, customer reviews, related products, and full Open Graph metadata for social sharing.
- Persistent cart backed by `localStorage` via React Context. The cart survives page refreshes and browser restarts without requiring a user account.
- Cart page with quantity controls, line totals, shipping threshold indicator, and an order summary.
- SEO-ready: every product page uses `generateMetadata` to serve the AI-written title and meta description directly from the database.
- Global error boundary wired to Sentry so no client-side crash goes unnoticed.
- Security headers on every response (X-Frame-Options, X-Content-Type-Options, Referrer-Policy).

### Admin CMS (port 3001)

- Fixed sidebar layout with grouped navigation, responsive with a slide-in mobile drawer.
- Dashboard overview page showing total revenue, order count, product count, and customer count pulled live from the database. Includes a recent orders table and a low-stock alert panel.
- Full product management: create, edit, and delete products with a rich form that includes manual description, pricing, category assignment, tags, and SEO fields.
- AI content generation powered by the Google Gemini API. One click on "Generate with Gemini" fills in the product description, SEO title, and meta description automatically based on the product name and category.
- Orders management: paginated orders list with color-coded status badges. Order detail page shows line items, totals breakdown, Stripe payment intent ID, customer info, and shipping address.
- Status workflow enforcement: the admin can only transition orders to valid next states (for example, a SHIPPED order cannot go back to PENDING). Both the UI and the server action validate this.
- `robots: noindex` on all admin pages so search engines never index the CMS.

### Platform

- Monorepo managed by Turborepo with parallel task execution for build, dev, lint, and type-check.
- Strict TypeScript across every package with `exactOptionalPropertyTypes`, `noImplicitAny`, and `noUncheckedIndexedAccess` enabled.
- Sentry integrated in both apps for client errors, server errors, and edge runtime errors. Session Replay is enabled in production for high-priority debugging.
- Error test page in both apps (`/sentry-example-page`) to verify the Sentry connection after deployment.
- Neon serverless PostgreSQL with connection pooling configured correctly for Prisma: pooled URL at runtime, direct URL for migrations.
- Seed script to populate the database with realistic product, category, and user data for development.

---

## Architecture

```
ecommerce/
├── apps/
│   ├── storefront/          Next.js 15 app   → localhost:3000
│   └── admin/               Next.js 15 app   → localhost:3001
│
├── packages/
│   ├── database/            Prisma client + schema shared by both apps
│   ├── ui/                  Shared React component library
│   ├── config-typescript/   Shared tsconfig base files
│   └── config-eslint/       Shared ESLint flat config
│
├── turbo.json               Pipeline definitions for Turborepo
├── tsconfig.base.json       Root TypeScript base configuration
└── package.json             Workspace root with npm workspaces
```

Data flow for a product page request:

```
Browser
  → Next.js Server Component (storefront/products/[slug]/page.tsx)
    → @repo/database (Prisma client)
      → Neon PostgreSQL (connection pool via pgBouncer)
    → Returns product + variants + images + reviews
  → React renders HTML on the server
  → Browser receives fully rendered page (no loading spinners)
```

Data flow for AI content generation in the CMS:

```
Admin form (client) → POST /api/ai/generate-description
  → Zod validates the request body
  → gemini.ts calls Google Gemini 2.0 Flash
  → Gemini returns structured JSON (description, seoTitle, seoDescription)
  → Response streamed back to the form fields
Admin saves the product → Server Action → Prisma → Neon
```

---

## Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5.7 (strict mode) |
| Styling | Tailwind CSS 3, shadcn/ui |
| Monorepo | Turborepo 2 |
| Database | PostgreSQL (Neon serverless) |
| ORM | Prisma 6 |
| Payments | Stripe (planned checkout) |
| Images | Cloudinary, Unsplash API |
| AI | Google Gemini 2.0 Flash |
| Error Tracking | Sentry 10 |
| Forms | React Hook Form, Zod |
| Icons | Lucide React |
| Runtime | Node.js 22 |

---

## Project Structure

```
apps/
  storefront/
    src/
      app/
        (storefront)/           Route group: all pages with navbar + footer
          page.tsx              Homepage
          products/
            page.tsx            Product listing with category filter
            [slug]/page.tsx     Product detail
          cart/page.tsx         Cart
        global-error.tsx        Sentry top-level error boundary
        layout.tsx              Root layout (fonts, metadata)
      components/
        storefront/             Navbar, Footer, ProductCard, AddToCartButton, etc.
        ui/                     shadcn/ui components
      context/
        cart-context.tsx        Cart state via React Context + localStorage
      lib/utils.ts

  admin/
    src/
      app/
        (admin)/                Route group: all pages with sidebar layout
          dashboard/page.tsx    Stats overview
          products/             List, create, edit pages
          orders/               List and detail pages
        api/
          ai/generate-description/route.ts   Gemini API endpoint
        sentry-example-page/    Sentry connection test
      actions/
        product-actions.ts      Server Actions for product CRUD
        order-actions.ts        Server Action for order status update
      components/
        admin/                  Sidebar, Header, StatsCard, ProductForm, etc.
        ui/                     shadcn/ui components
      lib/
        gemini.ts               Google Gemini integration
        format.ts               Currency and date formatters
        nav-items.ts            Navigation structure
        order-status.ts         Status styles, labels, and transition rules

packages/
  database/
    prisma/
      schema.prisma             Full database schema
      seed.ts                   Development seed script
    src/
      client.ts                 Prisma singleton (hot-reload safe)
      index.ts                  Public exports
```

---

## Getting Started

### Prerequisites

- Node.js 20 or higher
- A Neon account (or any PostgreSQL instance)
- A Google Gemini API key
- A Sentry account and project
- A Stripe account (for checkout, coming soon)

### Installation

Clone the repo and install all dependencies from the workspace root.

```bash
git clone <repo-url>
cd ecommerce
npm install
```

### Environment Setup

Copy the example file and fill in your values.

```bash
cp .env.example .env
```

See the [Environment Variables](#environment-variables) section below for details on each variable.

### Run in Development

Start all apps simultaneously with hot reload.

```bash
npm run dev
```

Or run a single app.

```bash
npm run dev --filter=@repo/storefront
npm run dev --filter=@repo/admin
```

### Database Setup

After setting the `POSTGRES_PRISMA_URL` and `POSTGRES_URL_NON_POOLING` variables, run the migration and seed.

```bash
# Apply schema to your database
npm run db:migrate --filter=@repo/database

# Populate with sample data
npm run db:seed --filter=@repo/database
```

---

## Environment Variables

All variables belong in the root `.env` file. The `.env.example` file documents every variable.

| Variable | Used By | Description |
|----------|---------|-------------|
| `POSTGRES_PRISMA_URL` | Both apps | Neon pooled connection string with `connect_timeout` |
| `POSTGRES_URL_NON_POOLING` | Database package | Direct connection for Prisma migrations |
| `NEXT_PUBLIC_SITE_URL` | Storefront | Used for `metadataBase` and canonical URLs |
| `NEXT_PUBLIC_ADMIN_URL` | Admin | Admin app public URL |
| `GEMINI_API_KEY` | Admin | Google Gemini API key for AI content generation |
| `STRIPE_SECRET_KEY` | Admin | Stripe secret key for creating payment intents |
| `STRIPE_WEBHOOK_SECRET` | Admin | Stripe webhook signing secret |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Storefront | Stripe publishable key for the client |
| `CLOUDINARY_CLOUD_NAME` | Both apps | Cloudinary cloud name for image hosting |
| `CLOUDINARY_API_KEY` | Both apps | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Both apps | Cloudinary API secret |
| `UNSPLASH_ACCESS_KEY` | Both apps | Unsplash API key for development images |
| `SENTRY_DSN` | Both apps (server) | Sentry DSN for server-side error reporting |
| `NEXT_PUBLIC_SENTRY_DSN` | Both apps (client) | Sentry DSN for client-side error reporting |
| `SENTRY_ORG` | Both apps | Sentry organization slug |
| `SENTRY_PROJECT` | Both apps | Sentry project slug |
| `SENTRY_AUTH_TOKEN` | Both apps (CI) | Sentry auth token for source map uploads |

---

## Database

The schema covers the full ecommerce domain. Models are grouped by concern.

| Model | Description |
|-------|-------------|
| `User` | Customer and admin accounts with role-based access |
| `Address` | Shipping addresses linked to users |
| `Category` | Hierarchical product categories (supports parent/child nesting) |
| `Product` | Core product record with separate fields for manual and AI descriptions |
| `ProductImage` | Multiple images per product with position ordering |
| `ProductVariant` | Size, color, and other variant combinations with individual SKUs and pricing |
| `Inventory` | Stock levels per variant with configurable low-stock thresholds |
| `Cart` | Guest and authenticated carts with session ID support |
| `CartItem` | Individual line items in a cart |
| `Order` | Order records linked to users and addresses with Stripe payment intent tracking |
| `OrderItem` | Line items with price snapshots at the time of purchase |
| `Review` | Customer reviews with verified purchase status |

**Key design decisions:**

The `Product` model stores `description` (admin-written) and `aiDescription` (Gemini-generated) as separate columns. This means the AI can regenerate content without overwriting what a human wrote, and the storefront can fall back between the two.

`OrderItem` snapshots the `unitPrice` at purchase time. This means changing a product's price in the future never corrupts historical order data.

`Inventory` uses a `lowStockThreshold` per variant rather than a global setting, so products like limited editions can trigger alerts earlier than standard items.

---

## Development Workflow

```bash
# Type-check all packages
npm run type-check

# Lint all packages
npm run lint

# Format all files with Prettier
npm run format

# Generate Prisma client after schema changes
npm run db:generate --filter=@repo/database

# Open Prisma Studio (database browser)
npm run db:studio --filter=@repo/database
```

---

## Deployment

Both apps are designed to deploy to Vercel as independent projects.

1. Connect your GitHub repo to Vercel and create two separate Vercel projects, one for the storefront and one for the admin.
2. Set the root directory to `apps/storefront` and `apps/admin` respectively.
3. Add all environment variables from `.env.example` to each Vercel project's environment settings.
4. Add `SENTRY_AUTH_TOKEN` to both Vercel projects for source map uploads on production builds.
5. Run `prisma migrate deploy` as part of your CI pipeline (or once manually from your local machine pointed at production credentials) before the first deployment.

---

## Technical Challenges and How We Solved Them

### Prisma and Neon DB connection pooling

Neon uses pgBouncer as a connection pooler, which does not support the session-level SQL commands that Prisma uses when running migrations. Using the pooled URL for everything caused migrations to fail silently or error out.

The fix was to configure two separate URLs in the Prisma `datasource` block. `POSTGRES_PRISMA_URL` (the pooled URL with `connect_timeout`) is used at runtime for all queries. `POSTGRES_URL_NON_POOLING` (the direct URL) is assigned to `directUrl`, which Prisma uses exclusively for migration commands. This pattern is the standard recommendation from both Neon and Prisma and should be applied to any Next.js project using Neon.

### TypeScript strict mode and exactOptionalPropertyTypes

Enabling `exactOptionalPropertyTypes: true` in TypeScript means a property typed as `name?: string` can be absent but cannot be explicitly set to `undefined`. This is stricter than default TypeScript behavior and catches a real class of bugs, but it conflicts with how several libraries (Prisma, shadcn/ui, Sentry) type their own arguments.

We encountered this in three places. First, Prisma's generated update input types rejected objects where optional fields were spread in alongside `undefined` values. We resolved this by building the data object explicitly rather than spreading, assigning `null` to optional nullable fields and never passing `undefined` as a value. Second, shadcn/ui's generated `DropdownMenuCheckboxItem` passed `checked` as `CheckedState | undefined` to a prop that did not allow `undefined`. We patched the generated file with a `?? false` default. Third, Sentry's `withSentryConfig` received `authToken: string | undefined` which violated the rule. We conditionally spread the auth token only when it is defined.

### Sentry v10 API changes

Sentry released breaking changes in v10 that removed `onRequestError` as a named export from `@sentry/nextjs` and changed the `hideSourceMaps` build option to a nested `sourcemaps.disable` structure. Running the wizard from the Sentry documentation would have installed the older API patterns. We caught these during the TypeScript build check and corrected all four affected files (two instrumentation files and two next.config files) before they reached production.

### Route group conflicts in Next.js

The storefront uses a `(storefront)` route group so the navbar and footer layout wraps all pages without affecting the URL. When we initially scaffolded the app, a root `src/app/page.tsx` existed alongside `src/app/(storefront)/page.tsx`. Both resolve to the `/` route and Next.js throws a build error. Deleting the root file and letting the route group handle the homepage resolved the conflict.

### Prisma hot-reload connection exhaustion in development

Next.js hot module replacement creates a new module instance on every file save. Without a global singleton, each save would instantiate a new `PrismaClient` and eventually exhaust the database connection pool. The fix is the standard globalThis pattern: we store the Prisma instance on the global object in development so it survives module re-evaluations, and always create a fresh instance in production where hot reload does not occur.

---

## Future Improvements

- **Stripe checkout**: Create Stripe Payment Intents from the cart, collect card details with Stripe Elements, and handle the `payment_intent.succeeded` webhook to confirm orders.
- **Authentication**: Add NextAuth.js or Clerk for customer accounts, session-based cart merging, and protected admin routes.
- **Image uploads in the CMS**: Wire the product form to Cloudinary so admins can upload images directly instead of pasting URLs.
- **Storybook**: Document every component in the shared UI package so the component library is self-contained and navigable without running the apps.
- **Search**: Add full-text product search using PostgreSQL's built-in `tsvector` columns through Prisma's raw query support.
- **Email notifications**: Send order confirmation and shipping update emails with Resend or AWS SES, triggered from Stripe webhooks.
- **Analytics**: Add Vercel Analytics and Speed Insights for real-user monitoring alongside Sentry.
- **Testing**: Add Vitest for unit tests on utility functions and server actions, and Playwright for end-to-end checkout flow tests.
- **Rate limiting**: Add Upstash Redis-based rate limiting to the AI generation API route so it cannot be spammed.
