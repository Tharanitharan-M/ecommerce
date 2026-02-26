'use client'

import { useState } from 'react'
import { ShoppingBag, Check } from 'lucide-react'
import { useCart } from '@/context/cart-context'
import { Button } from '@/components/ui/button'
import type { ProductVariant } from '@repo/database'

type AddToCartButtonProps = {
  productId: string
  productName: string
  productSlug: string
  variants: (ProductVariant & { inventory: { quantity: number } | null })[]
  imageUrl: string
}

export function AddToCartButton({
  productId,
  productName,
  productSlug,
  variants,
  imageUrl,
}: AddToCartButtonProps) {
  const { addItem } = useCart()
  const [selectedVariantId, setSelectedVariantId] = useState<string>(variants[0]?.id ?? '')
  const [added, setAdded] = useState(false)

  const selectedVariant = variants.find((v) => v.id === selectedVariantId)
  const inStock = (selectedVariant?.inventory?.quantity ?? 0) > 0

  function handleAddToCart() {
    if (!selectedVariant) return

    addItem({
      productId,
      variantId: selectedVariant.id,
      name: productName,
      variantTitle: selectedVariant.title,
      price: Number(selectedVariant.price),
      imageUrl,
      quantity: 1,
      slug: productSlug,
    })

    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  if (variants.length === 0) return null

  return (
    <div className="space-y-4">
      {/* Variant selector */}
      {variants.length > 1 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            {selectedVariant?.title ?? 'Select option'}
          </p>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => {
              const available = (v.inventory?.quantity ?? 0) > 0
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  disabled={!available}
                  className={[
                    'rounded-md border px-3 py-1.5 text-sm font-medium transition-colors',
                    selectedVariantId === v.id
                      ? 'border-gray-900 bg-gray-900 text-white'
                      : available
                        ? 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'
                        : 'cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300 line-through',
                  ].join(' ')}
                >
                  {v.title}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Add to cart */}
      <Button
        size="lg"
        className="w-full sm:w-auto"
        onClick={handleAddToCart}
        disabled={!inStock || added}
      >
        {added ? (
          <>
            <Check className="mr-2 h-4 w-4" />
            Added to Cart
          </>
        ) : !inStock ? (
          'Out of Stock'
        ) : (
          <>
            <ShoppingBag className="mr-2 h-4 w-4" />
            Add to Cart
          </>
        )}
      </Button>
    </div>
  )
}
