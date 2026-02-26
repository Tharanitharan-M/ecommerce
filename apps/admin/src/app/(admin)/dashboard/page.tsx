import { Package, ShoppingCart, Users, DollarSign, AlertTriangle } from 'lucide-react'
import { prisma } from '@repo/database'
import { Header } from '@/components/admin/header'
import { StatsCard } from '@/components/admin/stats-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

// This page is a React Server Component so it fetches data directly from
// the database without going through an API route. This keeps the dashboard
// fast and avoids unnecessary round trips.
async function getDashboardStats() {
  const [
    totalProducts,
    activeProducts,
    totalOrders,
    totalCustomers,
    revenueResult,
    recentOrders,
    lowStockItems,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { status: 'ACTIVE' } }),
    prisma.order.count(),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.order.aggregate({
      _sum: { total: true },
      where: { paymentStatus: 'SUCCEEDED' },
    }),
    prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.inventory.findMany({
      where: { quantity: { lte: 5 } },
      include: {
        variant: {
          include: { product: { select: { name: true } } },
        },
      },
      take: 5,
    }),
  ])

  return {
    totalProducts,
    activeProducts,
    totalOrders,
    totalCustomers,
    totalRevenue: revenueResult._sum.total ?? 0,
    recentOrders,
    lowStockItems,
  }
}

function formatCurrency(value: number | { toNumber: () => number } | bigint | string) {
  const num = typeof value === 'object' && 'toNumber' in value ? value.toNumber() : Number(value)
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num)
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  PAYMENT_PROCESSING: 'bg-blue-50 text-blue-700 border-blue-200',
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  FULFILLING: 'bg-purple-50 text-purple-700 border-purple-200',
  SHIPPED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
  REFUNDED: 'bg-gray-50 text-gray-700 border-gray-200',
}

export default async function DashboardPage() {
  const stats = await getDashboardStats()

  return (
    <div className="flex flex-col">
      <Header
        title="Dashboard"
        description="An overview of your store performance."
      />

      <div className="flex-1 space-y-6 p-6">
        {/* Stats row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatsCard
            title="Total Revenue"
            value={formatCurrency(stats.totalRevenue)}
            description="From paid orders"
            icon={DollarSign}
          />
          <StatsCard
            title="Total Orders"
            value={stats.totalOrders}
            description="All time orders"
            icon={ShoppingCart}
          />
          <StatsCard
            title="Products"
            value={stats.totalProducts}
            description={`${stats.activeProducts} active`}
            icon={Package}
          />
          <StatsCard
            title="Customers"
            value={stats.totalCustomers}
            description="Registered accounts"
            icon={Users}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Recent orders */}
          <Card className="border border-gray-200 bg-white shadow-none lg:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-gray-900">Recent Orders</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {stats.recentOrders.length === 0 ? (
                <p className="px-6 pb-6 text-sm text-gray-500">No orders yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-200">
                      <TableHead className="text-xs font-medium text-gray-500">Customer</TableHead>
                      <TableHead className="text-xs font-medium text-gray-500">Date</TableHead>
                      <TableHead className="text-xs font-medium text-gray-500">Total</TableHead>
                      <TableHead className="text-xs font-medium text-gray-500">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.recentOrders.map((order) => (
                      <TableRow key={order.id} className="border-gray-100">
                        <TableCell className="text-sm text-gray-900">
                          {order.user?.name ?? order.user?.email ?? 'Guest'}
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {formatDate(order.createdAt)}
                        </TableCell>
                        <TableCell className="text-sm font-medium text-gray-900">
                          {formatCurrency(order.total)}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${statusColors[order.status] ?? 'bg-gray-50 text-gray-700 border-gray-200'}`}
                          >
                            {order.status.replace('_', ' ')}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Low stock alerts */}
          <Card className="border border-gray-200 bg-white shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-semibold text-gray-900">
                  Low Stock Alerts
                </CardTitle>
                {stats.lowStockItems.length > 0 && (
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                )}
              </div>
            </CardHeader>
            <CardContent>
              {stats.lowStockItems.length === 0 ? (
                <p className="text-sm text-gray-500">All stock levels are healthy.</p>
              ) : (
                <ul className="space-y-3">
                  {stats.lowStockItems.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {item.variant.product.name}
                        </p>
                        <p className="truncate text-xs text-gray-500">{item.variant.title}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className={`shrink-0 text-xs ${item.quantity === 0 ? 'border-red-200 bg-red-50 text-red-700' : 'border-yellow-200 bg-yellow-50 text-yellow-700'}`}
                      >
                        {item.quantity} left
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
