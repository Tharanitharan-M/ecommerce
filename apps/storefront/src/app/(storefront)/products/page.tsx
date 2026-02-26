import { prisma } from '@repo/database'
import { ProductCard } from '@/components/storefront/product-card'
import { CategoryFilter } from '@/components/storefront/category-filter'

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800'

type ProductsPageProps = {
  searchParams: Promise<{ category?: string; sort?: string }>
}

async function getProducts(categorySlug?: string, sort?: string) {
  const orderBy =
    sort === 'price-asc'
      ? { basePrice: 'asc' as const }
      : sort === 'price-desc'
        ? { basePrice: 'desc' as const }
        : { createdAt: 'desc' as const }

  return prisma.product.findMany({
    where: {
      status: 'ACTIVE',
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
    },
    orderBy,
    include: {
      images: { orderBy: { position: 'asc' }, take: 1 },
      category: { select: { name: true } },
    },
  })
}

async function getCategories() {
  return prisma.category.findMany({ orderBy: { name: 'asc' } })
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const { category, sort } = await searchParams
  const [products, categories] = await Promise.all([getProducts(category, sort), getCategories()])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">All Products</h1>
        <p className="mt-1 text-sm text-gray-500">
          {products.length} {products.length === 1 ? 'product' : 'products'}
        </p>
      </div>

      {/* Filters */}
      <CategoryFilter categories={categories} activeCategory={category} />

      {products.length === 0 ? (
        <div className="mt-12 text-center">
          <p className="text-sm font-medium text-gray-900">No products found</p>
          <p className="mt-1 text-xs text-gray-500">Try removing some filters.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {products.map((product) => {
            const image = product.images[0]
            return (
              <ProductCard
                key={product.id}
                slug={product.slug}
                name={product.name}
                price={Number(product.basePrice)}
                compareAtPrice={
                  product.compareAtPrice ? Number(product.compareAtPrice) : null
                }
                imageUrl={image?.url ?? FALLBACK_IMAGE}
                imageAlt={image?.altText ?? product.name}
                category={product.category?.name}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
