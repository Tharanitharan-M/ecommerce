import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { ChevronRight } from 'lucide-react'
import { prisma } from '@repo/database'
import { AddToCartButton } from '@/components/storefront/add-to-cart-button'
import { ProductCard } from '@/components/storefront/product-card'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800'

type ProductPageProps = {
  params: Promise<{ slug: string }>
}

async function getProduct(slug: string) {
  return prisma.product.findUnique({
    where: { slug, status: 'ACTIVE' },
    include: {
      images: { orderBy: { position: 'asc' } },
      category: { select: { name: true, slug: true } },
      variants: {
        orderBy: { position: 'asc' },
        include: { inventory: { select: { quantity: true } } },
      },
      reviews: {
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true } } },
      },
    },
  })
}

async function getRelatedProducts(categoryId: string | null, currentSlug: string) {
  if (!categoryId) return []
  return prisma.product.findMany({
    where: { categoryId, status: 'ACTIVE', slug: { not: currentSlug } },
    take: 4,
    include: {
      images: { orderBy: { position: 'asc' }, take: 1 },
      category: { select: { name: true } },
    },
  })
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { name: true, seoTitle: true, seoDescription: true, images: { take: 1 } },
  })

  if (!product) return {}

  return {
    title: product.seoTitle ?? product.name,
    description: product.seoDescription ?? undefined,
    openGraph: {
      title: product.seoTitle ?? product.name,
      description: product.seoDescription ?? undefined,
      images: product.images[0] ? [{ url: product.images[0].url }] : [],
    },
  }
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params
  const product = await getProduct(slug)

  if (!product) notFound()

  const relatedProducts = await getRelatedProducts(product.categoryId, slug)
  const primaryImage = product.images[0]
  const displayDescription = product.aiDescription ?? product.description

  const averageRating =
    product.reviews.length > 0
      ? product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length
      : null

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-1.5 text-xs text-gray-400">
        <Link href="/" className="hover:text-gray-700">Home</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/products" className="hover:text-gray-700">Products</Link>
        {product.category && (
          <>
            <ChevronRight className="h-3 w-3" />
            <Link
              href={`/products?category=${product.category.slug}`}
              className="hover:text-gray-700"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3 w-3" />
        <span className="text-gray-700">{product.name}</span>
      </nav>

      {/* Product detail */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Images */}
        <div className="space-y-3">
          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
            <Image
              src={primaryImage?.url ?? FALLBACK_IMAGE}
              alt={primaryImage?.altText ?? product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {product.images.slice(1, 5).map((img) => (
                <div
                  key={img.id}
                  className="relative aspect-square overflow-hidden rounded-lg border border-gray-100 bg-gray-50"
                >
                  <Image
                    src={img.url}
                    alt={img.altText ?? product.name}
                    fill
                    sizes="25vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-5">
          {product.category && (
            <Link
              href={`/products?category=${product.category.slug}`}
              className="w-fit text-xs font-semibold uppercase tracking-wider text-gray-400 hover:text-gray-600"
            >
              {product.category.name}
            </Link>
          )}

          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">{product.name}</h1>

            <div className="mt-2 flex items-center gap-3">
              <p className="text-xl font-semibold text-gray-900">
                {formatCurrency(Number(product.basePrice))}
              </p>
              {product.compareAtPrice && Number(product.compareAtPrice) > Number(product.basePrice) && (
                <>
                  <p className="text-sm text-gray-400 line-through">
                    {formatCurrency(Number(product.compareAtPrice))}
                  </p>
                  <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                    Sale
                  </Badge>
                </>
              )}
            </div>

            {averageRating !== null && (
              <div className="mt-2 flex items-center gap-1.5">
                <div className="flex">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span
                      key={i}
                      className={i < Math.round(averageRating) ? 'text-yellow-400' : 'text-gray-200'}
                    >
                      ★
                    </span>
                  ))}
                </div>
                <span className="text-xs text-gray-500">
                  ({product.reviews.length} {product.reviews.length === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            )}
          </div>

          <Separator />

          {displayDescription && (
            <p className="text-sm leading-relaxed text-gray-600">{displayDescription}</p>
          )}

          {product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-gray-200 px-2.5 py-0.5 text-xs text-gray-500"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <AddToCartButton
            productId={product.id}
            productName={product.name}
            productSlug={product.slug}
            variants={product.variants}
            imageUrl={primaryImage?.url ?? FALLBACK_IMAGE}
          />
        </div>
      </div>

      {/* Reviews */}
      {product.reviews.length > 0 && (
        <div className="mt-16">
          <h2 className="mb-6 text-lg font-bold text-gray-900">
            Customer Reviews ({product.reviews.length})
          </h2>
          <div className="space-y-4">
            {product.reviews.map((review) => (
              <div key={review.id} className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {review.user.name ?? 'Customer'}
                    </p>
                    <div className="mt-0.5 flex">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span
                          key={i}
                          className={i < review.rating ? 'text-yellow-400' : 'text-gray-200'}
                        >
                          ★
                        </span>
                      ))}
                    </div>
                  </div>
                  {review.verified && (
                    <span className="text-xs text-emerald-600">Verified Purchase</span>
                  )}
                </div>
                {review.title && (
                  <p className="mt-2 text-sm font-semibold text-gray-800">{review.title}</p>
                )}
                {review.body && (
                  <p className="mt-1 text-sm text-gray-600">{review.body}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <div className="mt-16">
          <h2 className="mb-6 text-lg font-bold text-gray-900">You May Also Like</h2>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {relatedProducts.map((p) => {
              const img = p.images[0]
              return (
                <ProductCard
                  key={p.id}
                  slug={p.slug}
                  name={p.name}
                  price={Number(p.basePrice)}
                  compareAtPrice={p.compareAtPrice ? Number(p.compareAtPrice) : null}
                  imageUrl={img?.url ?? FALLBACK_IMAGE}
                  imageAlt={img?.altText ?? p.name}
                  category={p.category?.name}
                />
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
