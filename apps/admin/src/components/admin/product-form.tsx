'use client'

import { useActionState, useState, useTransition } from 'react'
import { Sparkles, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import type { ProductFormState } from '@/actions/product-actions'
import type { Category, Product } from '@repo/database'

type ProductFormProps = {
  // When editing, pass the existing product. When creating, leave it undefined.
  product?: Product
  categories: Category[]
  action: (prevState: ProductFormState, formData: FormData) => Promise<ProductFormState>
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
}

export function ProductForm({ product, categories, action }: ProductFormProps) {
  const [state, formAction, isPending] = useActionState(action, {})
  const [isGenerating, startGenerate] = useTransition()

  const [name, setName] = useState(product?.name ?? '')
  const [slug, setSlug] = useState(product?.slug ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [aiDescription, setAiDescription] = useState(product?.aiDescription ?? '')
  const [seoTitle, setSeoTitle] = useState(product?.seoTitle ?? '')
  const [seoDescription, setSeoDescription] = useState(product?.seoDescription ?? '')
  const [selectedCategory, setSelectedCategory] = useState(product?.categoryId ?? '')
  const [status, setStatus] = useState<string>(product?.status ?? 'DRAFT')
  const [aiError, setAiError] = useState<string | null>(null)

  function handleNameChange(value: string) {
    setName(value)
    if (!product) {
      setSlug(slugify(value))
    }
  }

  function handleGenerateContent() {
    setAiError(null)
    startGenerate(async () => {
      const category = categories.find((c) => c.id === selectedCategory)?.name
      const res = await fetch('/api/ai/generate-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: name,
          category,
          keywords: product?.tags ?? [],
        }),
      })

      if (!res.ok) {
        setAiError('Gemini could not generate content. Please try again.')
        return
      }

      const data = (await res.json()) as {
        description: string
        seoTitle: string
        seoDescription: string
      }

      setAiDescription(data.description)
      setSeoTitle(data.seoTitle)
      setSeoDescription(data.seoDescription)
    })
  }

  return (
    <form action={formAction} className="space-y-8">
      {/* Basic details */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-gray-900">Basic Details</h2>
        <Separator />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Product Name</Label>
            <Input
              id="name"
              name="name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Classic Cotton Tee"
              required
            />
            {state.errors?.name && (
              <p className="text-xs text-red-500">{state.errors.name[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              name="slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="classic-cotton-tee"
              required
            />
            {state.errors?.slug && (
              <p className="text-xs text-red-500">{state.errors.slug[0]}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">Description (manual)</Label>
          <Textarea
            id="description"
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Write your own product description here..."
            rows={4}
          />
        </div>
      </section>

      {/* AI content section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">AI Generated Content</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGenerateContent}
            disabled={isGenerating || !name.trim()}
            className="gap-2"
          >
            {isGenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {isGenerating ? 'Generating...' : 'Generate with Gemini'}
          </Button>
        </div>
        <Separator />

        {aiError && (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {aiError}
          </p>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="aiDescription">AI Description</Label>
          <Textarea
            id="aiDescription"
            name="aiDescription"
            value={aiDescription}
            onChange={(e) => setAiDescription(e.target.value)}
            placeholder="Click Generate with Gemini to auto-fill this field..."
            rows={4}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="seoTitle">SEO Title</Label>
          <Input
            id="seoTitle"
            name="seoTitle"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            placeholder="Classic Cotton Tee | Shop Name"
          />
          <p className="text-xs text-gray-400">{seoTitle.length}/60 characters</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="seoDescription">SEO Meta Description</Label>
          <Textarea
            id="seoDescription"
            name="seoDescription"
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            placeholder="A compelling meta description for search results..."
            rows={3}
          />
          <p className="text-xs text-gray-400">{seoDescription.length}/155 characters</p>
        </div>
      </section>

      {/* Pricing and category */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-gray-900">Pricing and Organization</h2>
        <Separator />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="basePrice">Price (USD)</Label>
            <Input
              id="basePrice"
              name="basePrice"
              type="number"
              step="0.01"
              min="0"
              defaultValue={product?.basePrice?.toString() ?? ''}
              placeholder="0.00"
              required
            />
            {state.errors?.basePrice && (
              <p className="text-xs text-red-500">{state.errors.basePrice[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="compareAtPrice">Compare At Price</Label>
            <Input
              id="compareAtPrice"
              name="compareAtPrice"
              type="number"
              step="0.01"
              min="0"
              defaultValue={product?.compareAtPrice?.toString() ?? ''}
              placeholder="0.00"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="status">Status</Label>
            <Select name="status" value={status} onValueChange={setStatus}>
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="categoryId">Category</Label>
            <Select name="categoryId" value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger id="categoryId">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tags">Tags (comma separated)</Label>
            <Input
              id="tags"
              name="tags"
              defaultValue={product?.tags?.join(', ') ?? ''}
              placeholder="cotton, casual, basics"
            />
          </div>
        </div>
      </section>

      {/* Form actions */}
      <div className="flex items-center gap-3 border-t border-gray-200 pt-6">
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Product'
          )}
        </Button>
        <Button type="button" variant="outline" onClick={() => history.back()}>
          Cancel
        </Button>
      </div>

      {state.message && (
        <p className="text-sm text-red-500">{state.message}</p>
      )}
    </form>
  )
}
