import { Bell } from 'lucide-react'
import { MobileNav } from './mobile-nav'
import { Button } from '@/components/ui/button'

type HeaderProps = {
  title: string
  description?: string
}

export function Header({ title, description }: HeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-6">
      <div className="flex items-center gap-4">
        <MobileNav />
        <div>
          <h1 className="text-base font-semibold text-gray-900">{title}</h1>
          {description && <p className="text-xs text-gray-500">{description}</p>}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="h-4 w-4" />
        </Button>
      </div>
    </header>
  )
}
