import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { prisma } from '@repo/database'
import { ProductCard } from '@/components/storefront/product-card'
import { Button } from '@/components/ui/button'

async function getFeaturedProducts() {
  return prisma.product.findMany({
    where: { status: 'ACTIVE' },
    take: 4,
    orderBy: { createdAt: 'desc' },
    include: {
      images: { orderBy: { position: 'asc' }, take: 1 },
      category: { select: { name: true } },
    },
  })
}

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800'

export default async function HomePage() {
  const products = await getFeaturedProducts()

  return (
    <div>
      {/* Hero section */}
      <section className="border-b border-gray-100 bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
              New Collection
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
              Quality products for everyday life.
            </h1>
            <p className="mt-5 text-lg text-gray-500">
              Carefully selected items built to last. Free shipping on orders over $50.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button asChild size="lg">
                <Link href="/products">
                  Shop Now
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/products">Browse Catalog</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured products */}
      {products.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
                Featured
              </p>
              <h2 className="mt-1 text-2xl font-bold text-gray-900">New Arrivals</h2>
            </div>
            <Link
              href="/products"
              className="flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {products.map((product) => {
              const image = product.images[0]
              return (
                <ProductCard
                  key={product.id}
                  slug={product.slug}
                  name={product.name}
                  price={Number(product.basePrice)}
                  compareAtPrice={product.compareAtPrice ? Number(product.compareAtPrice) : null}
                  imageUrl={image?.url ?? FALLBACK_IMAGE}
                  imageAlt={image?.altText ?? product.name}
                  category={product.category?.name}
                />
              )
            })}
          </div>
        </section>
      )}

      {/* Value props strip */}
      <section className="border-t border-gray-100 bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {[
              { title: 'Free Shipping', body: 'On all orders over $50. No minimum for members.' },
              { title: 'Easy Returns', body: '30-day hassle-free returns on all items.' },
              { title: 'Secure Checkout', body: 'Payments processed securely through Stripe.' },
            ].map((item) => (
              <div key={item.title} className="text-center">
                <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                <p className="mt-1 text-sm text-gray-500">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
