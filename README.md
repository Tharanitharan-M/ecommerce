# Ecommerce Platform

A production-grade ecommerce platform built as a Turborepo monorepo. It contains a customer-facing storefront and a separate admin CMS, both powered by Next.js.

## Apps

| App | Port | Description |
|-----|------|-------------|
| `apps/storefront` | 3000 | Customer-facing ecommerce storefront |
| `apps/admin` | 3001 | Internal admin CMS for managing products and orders |

## Packages

| Package | Description |
|---------|-------------|
| `packages/ui` | Shared React component library |
| `packages/config-typescript` | Shared TypeScript configurations |
| `packages/config-eslint` | Shared ESLint configurations |

## Getting Started

Install dependencies from the root of the repo.

```bash
npm install
```

Run all apps in development mode.

```bash
npm run dev
```

Run a specific app.

```bash
npm run dev --filter=@repo/storefront
```

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Monorepo**: Turborepo
- **Database**: PostgreSQL via Prisma
- **Payments**: Stripe
- **Images**: Cloudinary + Unsplash API
- **Error Tracking**: Sentry
- **AI**: OpenAI API (product description and SEO generation in CMS)
