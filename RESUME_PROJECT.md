# Project Description for Resume

Use the sections below to adapt this description to your resume, cover letter, or portfolio. The full paragraph works well in a portfolio write-up. The bullet points work better in a resume under a projects section.

---

## One-Line Summary

Built a production-grade, full-stack ecommerce platform using Next.js 15, TypeScript, Prisma, and Google Gemini AI, deployed across a Turborepo monorepo with a customer-facing storefront and a separate AI-powered admin CMS.

---

## Portfolio Paragraph (3-4 sentences)

Designed and developed a production-grade ecommerce platform from scratch as a Turborepo monorepo containing two independently deployable Next.js 15 applications. The customer storefront delivers server-rendered product pages, a persistent cart backed by localStorage, variant-aware inventory tracking, and dynamically generated SEO metadata. The internal admin CMS includes full product and order management with an integrated Google Gemini 2.0 Flash AI feature that auto-generates product descriptions and SEO metadata from a single click. The platform is built on a Neon serverless PostgreSQL database modeled with Prisma, instrumented end-to-end with Sentry for error tracking and Session Replay, and configured with strict TypeScript throughout to meet production code quality standards.

---

## Resume Bullet Points (pick 4 to 6 that fit your space)

- Architected a Turborepo monorepo with two Next.js 15 apps (storefront and admin CMS) sharing a common Prisma database package, TypeScript config, and ESLint config, reducing cross-app duplication and ensuring consistent code standards.

- Built a customer-facing storefront with React Server Components for zero-latency server-rendered product pages, URL-based category filtering, a persistent localStorage cart with React Context, and Open Graph metadata generated per product from the database.

- Developed a full admin CMS with product CRUD, an order management workflow with enforced status transitions (validated on both client and server), a live dashboard pulling real-time revenue and low-stock alerts from the database, and a responsive fixed sidebar layout.

- Integrated the Google Gemini 2.0 Flash API into the admin CMS to auto-generate product descriptions, SEO titles, and meta descriptions from a product name and category, cutting product listing time significantly for content teams.

- Configured Prisma with Neon serverless PostgreSQL, solving a non-trivial connection pooling issue: Neon uses pgBouncer which blocks migration commands, requiring separate `url` and `directUrl` datasource entries for runtime queries and migrations respectively.

- Applied strict TypeScript configuration (`exactOptionalPropertyTypes`, `noImplicitAny`, `noUncheckedIndexedAccess`) across the entire monorepo, resolving compatibility conflicts with third-party libraries including Prisma, shadcn/ui, and Sentry through careful type narrowing and conditional object construction.

- Instrumented both apps with Sentry 10 for client, server, and Edge runtime error capture, Session Replay with PII masking, and source map uploads in CI, resolving breaking API changes introduced in Sentry v10 during setup.

- Designed a normalized PostgreSQL schema covering 12 models including hierarchical categories, product variants with per-variant inventory, cart sessions for guest and authenticated users, and order line items with price snapshots to preserve historical order accuracy regardless of future price changes.

---

## Full Technical Detail (for portfolio website or LinkedIn)

### Ecommerce Platform

**Type**: Full-stack web application. Personal project built to production standards.

**GitHub**: [your repo link here]

**Live Demo**: [your Vercel link here]

---

### What the project does

This is a complete ecommerce system built from the ground up. It has two separately deployable applications that share a common codebase. The first is a customer-facing online store where visitors can browse products by category, view product details with image galleries and variant options, add items to a persistent cart, and proceed through checkout. The second is an internal admin CMS where store managers can create and manage products, view and update orders, and use AI to generate product copy with one click.

The project was built to reflect the level of engineering quality expected in a professional team environment. Every layer of the stack was chosen deliberately and configured rigorously rather than using default scaffolding.

---

### Tech Stack

**Frontend:**
- Next.js 15 with the App Router for both applications
- React 19 with Server Components for server-rendered pages and Client Components for interactive elements
- TypeScript 5.7 with strict mode and `exactOptionalPropertyTypes` enabled
- Tailwind CSS 3 for utility-first styling
- shadcn/ui for accessible, unstyled-by-default component primitives
- React Hook Form and Zod for type-safe form validation
- Lucide React for icons

**Backend:**
- Next.js API Routes and Server Actions for all mutations
- Prisma 6 as the ORM with a fully normalized relational schema
- Neon serverless PostgreSQL with pgBouncer connection pooling
- Google Gemini 2.0 Flash API for AI content generation
- Stripe for payment processing (Payment Intents and webhooks)
- Cloudinary for production image hosting and transformation
- Unsplash API for development placeholder images

**Infrastructure and tooling:**
- Turborepo 2 for monorepo task orchestration and caching
- npm workspaces for package management
- Sentry 10 for error tracking, Session Replay, and source map upload in CI
- Vercel for deployment (two separate projects from one repo)
- Node.js 22

---

### Key Engineering Decisions

**Monorepo architecture with Turborepo**: Rather than two completely separate repositories, the storefront and admin share a `packages/database` package that exports the Prisma client singleton and all generated types. This means changes to the schema propagate to both apps at once, and there is a single source of truth for all database types across the system.

**React Server Components for data fetching**: All product listing and product detail pages are React Server Components. They query the database directly without going through an API route, which means the HTML arrives fully populated with no loading states. This is critical for SEO since search engine crawlers receive complete content on the first request.

**Separate AI and manual description fields**: The Product schema stores `description` (written by an admin) and `aiDescription` (generated by Gemini) as separate database columns rather than overwriting a single field. This means an admin can regenerate the AI copy at any time without losing their hand-written description, and the storefront prioritizes whichever field has content.

**Price snapshots on order items**: `OrderItem` records snapshot the `unitPrice` at the time of purchase. If a product's price changes six months later, every existing order still shows the correct historical price. This is a common requirement that many tutorial projects overlook.

**localStorage cart with React Context**: The cart state lives in the browser without requiring a user account. The cart context hydrates from localStorage on first render and stays in sync on every update. A guest can add items, close the browser, and return to find their cart intact.

**Enforced order status transitions**: Both the client and the server action validate that an order can only move to specific next states. The allowed transitions are defined in a single `order-status.ts` file so the rule is never duplicated. An admin cannot accidentally put a shipped order back to pending.

---

### Technical Challenges

**Neon DB and Prisma migrations**: Neon uses pgBouncer for connection pooling. pgBouncer does not support the session-level SQL commands that Prisma issues during migrations, which caused migration failures. The solution was configuring two URLs in the Prisma datasource block: the pooled URL for application queries and the direct URL for the Prisma migration CLI. This is documented in the project but is not obvious from the default Neon or Prisma setup guides.

**TypeScript strict mode and third-party libraries**: Enabling `exactOptionalPropertyTypes` in TypeScript is stricter than what most libraries are built against. Prisma's generated types, shadcn/ui's component code, and Sentry's configuration function all had incompatibilities. Each required a targeted fix: explicit null assignments instead of optional spreads for Prisma, a `?? false` default in a shadcn-generated file, and a conditional object spread for the Sentry auth token. This kind of compatibility work is common when adopting strict TypeScript in a real project and rarely shows up in tutorials.

**Sentry v10 breaking changes**: Sentry's v10 release removed `onRequestError` as a named export from `@sentry/nextjs` and restructured the `withSentryConfig` options object. Following the official documentation would have installed broken code. Both were caught by the TypeScript compiler during the build check before they reached production.

---

### What I would add next

Stripe checkout with Payment Intents and webhook-based order confirmation, NextAuth.js for customer authentication and cart merging, Cloudinary image uploads directly in the CMS product form, full-text search using PostgreSQL `tsvector`, Playwright end-to-end tests for the checkout flow, Upstash Redis rate limiting on the Gemini API route, and a Storybook component library for the shared UI package.
