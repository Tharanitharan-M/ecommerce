'use client'

import { useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { deleteProduct } from '@/actions/product-actions'

type DeleteProductButtonProps = {
  id: string
  name: string
}

export function DeleteProductButton({ id, name }: DeleteProductButtonProps) {
  const [isPending, startTransition] = useTransition()

  function handleDelete() {
    if (!confirm(`Are you sure you want to delete "${name}"? This cannot be undone.`)) return
    startTransition(() => deleteProduct(id))
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-7 px-2 text-xs text-red-500 hover:bg-red-50 hover:text-red-600"
      onClick={handleDelete}
      disabled={isPending}
    >
      {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Delete'}
    </Button>
  )
}
