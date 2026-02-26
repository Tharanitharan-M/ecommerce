'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { prisma } from '@repo/database'
import type { OrderStatus } from '@repo/database'
import { allowedTransitions } from '@/lib/order-status'

const updateStatusSchema = z.object({
  status: z.enum([
    'PENDING',
    'PAYMENT_PROCESSING',
    'PAID',
    'FULFILLING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
    'REFUNDED',
  ]),
})

export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus
): Promise<{ success: boolean; error?: string }> {
  const parsed = updateStatusSchema.safeParse({ status: newStatus })
  if (!parsed.success) return { success: false, error: 'Invalid status.' }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true },
  })

  if (!order) return { success: false, error: 'Order not found.' }

  const allowed = allowedTransitions[order.status] ?? []
  if (!allowed.includes(newStatus)) {
    return {
      success: false,
      error: `Cannot transition from ${order.status} to ${newStatus}.`,
    }
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: newStatus },
  })

  revalidatePath('/orders')
  revalidatePath(`/orders/${orderId}`)

  return { success: true }
}
