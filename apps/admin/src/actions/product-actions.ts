'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { prisma } from '@repo/database'

const productFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase with hyphens only.'),
  description: z.string().optional(),
  aiDescription: z.string().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  categoryId: z.string().optional(),
  basePrice: z.coerce.number().positive('Price must be greater than 0.'),
  compareAtPrice: z.coerce.number().positive().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']),
  tags: z.string().optional(),
})

export type ProductFormState = {
  errors?: Record<string, string[]>
  message?: string
}

export async function createProduct(
  _prevState: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const raw = Object.fromEntries(formData.entries())
  const parsed = productFormSchema.safeParse(raw)

  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors }
  }

  const d = parsed.data
  const parsedTags = d.tags ? d.tags.split(',').map((t) => t.trim()).filter(Boolean) : []

  await prisma.product.create({
    data: {
      name: d.name,
      slug: d.slug,
      status: d.status,
      basePrice: d.basePrice,
      tags: parsedTags,
      description: d.description ?? null,
      aiDescription: d.aiDescription ?? null,
      seoTitle: d.seoTitle ?? null,
      seoDescription: d.seoDescription ?? null,
      categoryId: d.categoryId ?? null,
      compareAtPrice: d.compareAtPrice ?? null,
    },
  })

  revalidatePath('/products')
  redirect('/products')
}

export async function updateProduct(
  id: string,
  _prevState: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const raw = Object.fromEntries(formData.entries())
  const parsed = productFormSchema.safeParse(raw)

  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors }
  }

  const d = parsed.data
  const parsedTags = d.tags ? d.tags.split(',').map((t) => t.trim()).filter(Boolean) : []

  await prisma.product.update({
    where: { id },
    data: {
      name: d.name,
      slug: d.slug,
      status: d.status,
      basePrice: d.basePrice,
      tags: parsedTags,
      description: d.description ?? null,
      aiDescription: d.aiDescription ?? null,
      seoTitle: d.seoTitle ?? null,
      seoDescription: d.seoDescription ?? null,
      categoryId: d.categoryId ?? null,
      compareAtPrice: d.compareAtPrice ?? null,
    },
  })

  revalidatePath('/products')
  revalidatePath(`/products/${id}/edit`)
  redirect('/products')
}

export async function deleteProduct(id: string): Promise<void> {
  await prisma.product.delete({ where: { id } })
  revalidatePath('/products')
}
