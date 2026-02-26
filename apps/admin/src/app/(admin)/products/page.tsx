import Link from 'next/link'
import { Plus, Package } from 'lucide-react'
import { prisma } from '@repo/database'
import { Header } from '@/components/admin/header'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { DeleteProductButton } from '@/components/admin/delete-product-button'

async function getProducts() {
  return prisma.product.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      category: { select: { name: true } },
      _count: { select: { variants: true } },
    },
  })
}

const statusStyles: Record<string, string> = {
  ACTIVE: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  DRAFT: 'border-yellow-200 bg-yellow-50 text-yellow-700',
  ARCHIVED: 'border-gray-200 bg-gray-50 text-gray-600',
}

function formatCurrency(value: { toNumber: () => number } | number | string) {
  const num = typeof value === 'object' && 'toNumber' in value ? value.toNumber() : Number(value)
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num)
}

export default async function ProductsPage() {
  const products = await getProducts()

  return (
    <div className="flex flex-col">
      <Header title="Products" description="Manage your product catalog." />

      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            {products.length} {products.length === 1 ? 'product' : 'products'} total
          </p>
          <Button asChild size="sm" className="gap-2">
            <Link href="/products/new">
              <Plus className="h-4 w-4" />
              Add Product
            </Link>
          </Button>
        </div>

        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white py-16 text-center">
            <Package className="mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm font-medium text-gray-900">No products yet</p>
            <p className="mt-1 text-xs text-gray-500">
              Add your first product to get started.
            </p>
            <Button asChild size="sm" className="mt-4 gap-2">
              <Link href="/products/new">
                <Plus className="h-4 w-4" />
                Add Product
              </Link>
            </Button>
          </div>
        ) : (
          <div className="rounded-lg border border-gray-200 bg-white shadow-none">
            <Table>
              <TableHeader>
                <TableRow className="border-gray-200">
                  <TableHead className="text-xs font-medium text-gray-500">Name</TableHead>
                  <TableHead className="text-xs font-medium text-gray-500">Category</TableHead>
                  <TableHead className="text-xs font-medium text-gray-500">Price</TableHead>
                  <TableHead className="text-xs font-medium text-gray-500">Variants</TableHead>
                  <TableHead className="text-xs font-medium text-gray-500">Status</TableHead>
                  <TableHead className="w-24 text-xs font-medium text-gray-500">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id} className="border-gray-100">
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{product.name}</p>
                        <p className="text-xs text-gray-400">{product.slug}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {product.category?.name ?? (
                        <span className="text-gray-400">Uncategorized</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-gray-900">
                      {formatCurrency(product.basePrice)}
                      {product.compareAtPrice && (
                        <span className="ml-1.5 text-xs text-gray-400 line-through">
                          {formatCurrency(product.compareAtPrice)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {product._count.variants}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${statusStyles[product.status] ?? statusStyles['DRAFT']}`}
                      >
                        {product.status.charAt(0) + product.status.slice(1).toLowerCase()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
                          <Link href={`/products/${product.id}/edit`}>Edit</Link>
                        </Button>
                        <DeleteProductButton id={product.id} name={product.name} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  )
}
