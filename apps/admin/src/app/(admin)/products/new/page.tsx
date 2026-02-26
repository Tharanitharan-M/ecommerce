import { prisma } from '@repo/database'
import { Header } from '@/components/admin/header'
import { ProductForm } from '@/components/admin/product-form'
import { createProduct } from '@/actions/product-actions'

async function getCategories() {
  return prisma.category.findMany({ orderBy: { name: 'asc' } })
}

export default async function NewProductPage() {
  const categories = await getCategories()

  return (
    <div className="flex flex-col">
      <Header title="New Product" description="Add a new product to your catalog." />
      <div className="mx-auto w-full max-w-3xl p-6">
        <ProductForm categories={categories} action={createProduct} />
      </div>
    </div>
  )
}
