import Link from 'next/link'
import { ShoppingCart } from 'lucide-react'
import { prisma } from '@repo/database'
import { Header } from '@/components/admin/header'
import { formatCurrency, formatDate } from '@/lib/format'
import { orderStatusStyles, orderStatusLabel } from '@/lib/order-status'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'

async function getOrders() {
  return prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { name: true, email: true } },
      items: { select: { id: true } },
    },
  })
}

export default async function OrdersPage() {
  const orders = await getOrders()

  return (
    <div className="flex flex-col">
      <Header title="Orders" description="View and manage customer orders." />

      <div className="p-6">
        <div className="mb-4">
          <p className="text-sm text-gray-500">
            {orders.length} {orders.length === 1 ? 'order' : 'orders'} total
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white py-16 text-center">
            <ShoppingCart className="mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm font-medium text-gray-900">No orders yet</p>
            <p className="mt-1 text-xs text-gray-500">
              Orders will appear here once customers start purchasing.
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-gray-200 bg-white shadow-none">
            <Table>
              <TableHeader>
                <TableRow className="border-gray-200">
                  <TableHead className="text-xs font-medium text-gray-500">Order ID</TableHead>
                  <TableHead className="text-xs font-medium text-gray-500">Customer</TableHead>
                  <TableHead className="text-xs font-medium text-gray-500">Date</TableHead>
                  <TableHead className="text-xs font-medium text-gray-500">Items</TableHead>
                  <TableHead className="text-xs font-medium text-gray-500">Total</TableHead>
                  <TableHead className="text-xs font-medium text-gray-500">Status</TableHead>
                  <TableHead className="w-20 text-xs font-medium text-gray-500">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id} className="border-gray-100">
                    <TableCell className="font-mono text-xs text-gray-500">
                      #{order.id.slice(-8).toUpperCase()}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {order.user?.name ?? 'Guest'}
                        </p>
                        {order.user?.email && (
                          <p className="text-xs text-gray-400">{order.user.email}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {formatDate(order.createdAt)}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {order.items.length}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-gray-900">
                      {formatCurrency(order.total)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${orderStatusStyles[order.status]}`}
                      >
                        {orderStatusLabel[order.status]}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
                        <Link href={`/orders/${order.id}`}>View</Link>
                      </Button>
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
