'use client'

import { useTransition, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { updateOrderStatus } from '@/actions/order-actions'
import { orderStatusLabel, allowedTransitions } from '@/lib/order-status'
import type { OrderStatus } from '@repo/database'

type OrderStatusUpdaterProps = {
  orderId: string
  currentStatus: OrderStatus
}

export function OrderStatusUpdater({ orderId, currentStatus }: OrderStatusUpdaterProps) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const nextStatuses = allowedTransitions[currentStatus] ?? []

  if (nextStatuses.length === 0) {
    return (
      <p className="text-xs text-gray-400">No further status transitions available.</p>
    )
  }

  function handleUpdate(status: OrderStatus) {
    setError(null)
    startTransition(async () => {
      const result = await updateOrderStatus(orderId, status)
      if (!result.success) {
        setError(result.error ?? 'Failed to update status.')
      }
    })
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-gray-500">Move order to</p>
      <div className="flex flex-wrap gap-2">
        {nextStatuses.map((status) => (
          <Button
            key={status}
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => handleUpdate(status)}
            className="h-7 text-xs"
          >
            {isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              orderStatusLabel[status]
            )}
          </Button>
        ))}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}
