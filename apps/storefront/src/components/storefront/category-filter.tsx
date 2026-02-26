'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import type { Category } from '@repo/database'

type CategoryFilterProps = {
  categories: Category[]
  activeCategory?: string | undefined
}

export function CategoryFilter({ categories, activeCategory }: CategoryFilterProps) {
  const searchParams = useSearchParams()

  function buildHref(slug?: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (slug) {
      params.set('category', slug)
    } else {
      params.delete('category')
    }
    return `/products?${params.toString()}`
  }

  if (categories.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2">
      <Link
        href={buildHref()}
        className={cn(
          'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
          !activeCategory
            ? 'border-gray-900 bg-gray-900 text-white'
            : 'border-gray-200 bg-white text-gray-600 hover:border-gray-400 hover:text-gray-900'
        )}
      >
        All
      </Link>
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={buildHref(cat.slug)}
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
            activeCategory === cat.slug
              ? 'border-gray-900 bg-gray-900 text-white'
              : 'border-gray-200 bg-white text-gray-600 hover:border-gray-400 hover:text-gray-900'
          )}
        >
          {cat.name}
        </Link>
      ))}
    </div>
  )
}
