import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { prisma } from '@repo/database'
import { Header } from '@/components/admin/header'
import { OrderStatusUpdater } from '@/components/admin/order-status-updater'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { orderStatusStyles, orderStatusLabel } from '@/lib/order-status'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type OrderDetailPageProps = {
  params: Promise<{ id: string }>
}

async function getOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true } },
      address: true,
      items: {
        include: {
          product: { select: { name: true, slug: true } },
          variant: { select: { title: true, sku: true } },
        },
      },
    },
  })
}

const paymentStatusStyles: Record<string, string> = {
  PENDING: 'border-yellow-200 bg-yellow-50 text-yellow-700',
  SUCCEEDED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  FAILED: 'border-red-200 bg-red-50 text-red-700',
  REFUNDED: 'border-gray-200 bg-gray-50 text-gray-600',
}

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = await params
  const order = await getOrder(id)

  if (!order) notFound()

  const shortId = `#${order.id.slice(-8).toUpperCase()}`

  return (
    <div className="flex flex-col">
      <Header title={`Order ${shortId}`} description={formatDateTime(order.createdAt)} />

      <div className="p-6">
        <Button asChild variant="ghost" size="sm" className="mb-6 -ml-2 gap-1.5 text-xs">
          <Link href="/orders">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Orders
          </Link>
        </Button>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left column: items and totals */}
          <div className="space-y-6 lg:col-span-2">
            {/* Order items */}
            <Card className="border border-gray-200 shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-gray-900">
                  Items ({order.items.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-200">
                      <TableHead className="text-xs font-medium text-gray-500">Product</TableHead>
                      <TableHead className="text-xs font-medium text-gray-500">SKU</TableHead>
                      <TableHead className="text-right text-xs font-medium text-gray-500">
                        Qty
                      </TableHead>
                      <TableHead className="text-right text-xs font-medium text-gray-500">
                        Unit Price
                      </TableHead>
                      <TableHead className="text-right text-xs font-medium text-gray-500">
                        Total
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {order.items.map((item) => (
                      <TableRow key={item.id} className="border-gray-100">
                        <TableCell>
                          <p className="text-sm font-medium text-gray-900">
                            {item.product.name}
                          </p>
                          {item.variant && (
                            <p className="text-xs text-gray-400">{item.variant.title}</p>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-gray-500">
                          {item.variant?.sku ?? 'N/A'}
                        </TableCell>
                        <TableCell className="text-right text-sm text-gray-600">
                          {item.quantity}
                        </TableCell>
                        <TableCell className="text-right text-sm text-gray-600">
                          {formatCurrency(item.unitPrice)}
                        </TableCell>
                        <TableCell className="text-right text-sm font-medium text-gray-900">
                          {formatCurrency(item.total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Order totals */}
            <Card className="border border-gray-200 shadow-none">
              <CardContent className="pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatCurrency(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Shipping</span>
                    <span>{formatCurrency(order.shippingCost)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Tax</span>
                    <span>{formatCurrency(order.tax)}</span>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex justify-between text-sm font-semibold text-gray-900">
                    <span>Total</span>
                    <span>{formatCurrency(order.total)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column: metadata */}
          <div className="space-y-6">
            {/* Order status */}
            <Card className="border border-gray-200 shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-gray-900">Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${orderStatusStyles[order.status]}`}
                  >
                    {orderStatusLabel[order.status]}
                  </span>
                </div>
                <OrderStatusUpdater orderId={order.id} currentStatus={order.status} />
              </CardContent>
            </Card>

            {/* Payment */}
            <Card className="border border-gray-200 shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-gray-900">Payment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">Status</span>
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${paymentStatusStyles[order.paymentStatus] ?? 'border-gray-200 bg-gray-50 text-gray-600'}`}
                  >
                    {order.paymentStatus}
                  </span>
                </div>
                {order.stripePaymentIntentId && (
                  <div className="space-y-0.5">
                    <p className="text-xs text-gray-500">Payment Intent</p>
                    <p className="break-all font-mono text-xs text-gray-700">
                      {order.stripePaymentIntentId}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Customer */}
            <Card className="border border-gray-200 shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-gray-900">Customer</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-sm font-medium text-gray-900">
                  {order.user?.name ?? 'Guest'}
                </p>
                {order.user?.email && (
                  <p className="text-xs text-gray-500">{order.user.email}</p>
                )}
              </CardContent>
            </Card>

            {/* Shipping address */}
            {order.address && (
              <Card className="border border-gray-200 shadow-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-gray-900">
                    Shipping Address
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <address className="space-y-0.5 not-italic text-sm text-gray-600">
                    <p>{order.address.line1}</p>
                    {order.address.line2 && <p>{order.address.line2}</p>}
                    <p>
                      {order.address.city}, {order.address.state} {order.address.postalCode}
                    </p>
                    <p>{order.address.country}</p>
                  </address>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
