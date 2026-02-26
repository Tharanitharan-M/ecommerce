import { notFound } from 'next/navigation'
import { prisma } from '@repo/database'
import { Header } from '@/components/admin/header'
import { ProductForm } from '@/components/admin/product-form'
import { updateProduct } from '@/actions/product-actions'

type EditProductPageProps = {
  params: Promise<{ id: string }>
}

async function getProduct(id: string) {
  return prisma.product.findUnique({ where: { id } })
}

async function getCategories() {
  return prisma.category.findMany({ orderBy: { name: 'asc' } })
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params
  const [product, categories] = await Promise.all([getProduct(id), getCategories()])

  if (!product) notFound()

  // Bind the product id into the server action so the form does not need to
  // pass it as a hidden field (which would be forgeable).
  const updateProductWithId = updateProduct.bind(null, id)

  return (
    <div className="flex flex-col">
      <Header title={`Edit: ${product.name}`} description="Update product details." />
      <div className="mx-auto w-full max-w-3xl p-6">
        <ProductForm product={product} categories={categories} action={updateProductWithId} />
      </div>
    </div>
  )
}
