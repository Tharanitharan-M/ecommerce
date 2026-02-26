import Link from 'next/link'
import Image from 'next/image'

type ProductCardProps = {
  slug: string
  name: string
  price: number
  compareAtPrice?: number | null | undefined
  imageUrl: string
  imageAlt: string
  category?: string | null | undefined
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
}

export function ProductCard({
  slug,
  name,
  price,
  compareAtPrice,
  imageUrl,
  imageAlt,
  category,
}: ProductCardProps) {
  const isOnSale = compareAtPrice && compareAtPrice > price

  return (
    <Link href={`/products/${slug}`} className="group flex flex-col">
      {/* Image container with fixed aspect ratio */}
      <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
        <Image
          src={imageUrl}
          alt={imageAlt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {isOnSale && (
          <span className="absolute left-2 top-2 rounded-md bg-gray-900 px-2 py-0.5 text-xs font-medium text-white">
            Sale
          </span>
        )}
      </div>

      {/* Product info */}
      <div className="mt-3 flex flex-col gap-0.5">
        {category && (
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400">{category}</p>
        )}
        <p className="text-sm font-medium text-gray-900 group-hover:text-gray-600 transition-colors">
          {name}
        </p>
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-gray-900">{formatCurrency(price)}</p>
          {isOnSale && (
            <p className="text-xs text-gray-400 line-through">{formatCurrency(compareAtPrice)}</p>
          )}
        </div>
      </div>
    </Link>
  )
}
