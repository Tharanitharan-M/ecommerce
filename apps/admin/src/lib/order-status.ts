import type { OrderStatus } from '@repo/database'

// Centralizing status styles and labels here means the orders list and
// the order detail page always render statuses consistently.

export const orderStatusStyles: Record<OrderStatus, string> = {
  PENDING: 'border-yellow-200 bg-yellow-50 text-yellow-700',
  PAYMENT_PROCESSING: 'border-blue-200 bg-blue-50 text-blue-700',
  PAID: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  FULFILLING: 'border-purple-200 bg-purple-50 text-purple-700',
  SHIPPED: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  DELIVERED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  CANCELLED: 'border-red-200 bg-red-50 text-red-700',
  REFUNDED: 'border-gray-200 bg-gray-50 text-gray-600',
}

export const orderStatusLabel: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  PAYMENT_PROCESSING: 'Processing',
  PAID: 'Paid',
  FULFILLING: 'Fulfilling',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
}

// The logical transitions an admin can manually trigger.
// For example, once an order is PAID, the admin can move it to FULFILLING or CANCELLED.
export const allowedTransitions: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING: ['CANCELLED'],
  PAID: ['FULFILLING', 'CANCELLED'],
  FULFILLING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
}
