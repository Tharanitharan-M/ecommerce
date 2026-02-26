'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Store } from 'lucide-react'
import { cn } from '@/lib/utils'
import { navGroups } from '@/lib/nav-items'
import { Separator } from '@/components/ui/separator'

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="flex h-full w-64 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-gray-200 px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900">
          <Store className="h-4 w-4 text-white" />
        </div>
        <span className="text-sm font-semibold text-gray-900">Ecommerce Admin</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-4 py-4">
        {navGroups.map((group, index) => (
          <div key={group.title}>
            {index > 0 && <Separator className="my-3" />}
            <p className="mb-1 px-2 text-xs font-medium uppercase tracking-wider text-gray-400">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
                const Icon = item.icon
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-md px-2 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-gray-100 text-gray-900'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-200 px-4 py-4">
        <div className="flex items-center gap-3 rounded-md px-2 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-xs font-semibold text-gray-600">
            A
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-900">Admin User</p>
            <p className="truncate text-xs text-gray-500">admin@example.com</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
