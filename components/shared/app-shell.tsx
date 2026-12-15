'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Bell, Menu, Moon, QrCode, Search, Sun } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { useReady } from '@/hooks/use-demo'
import { cn } from '@/lib/utils'
import { timeAgo } from '@/lib/utils/format'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { SidebarContent } from './sidebar'
import { CommandPalette } from './command-palette'
import { titleForPath } from './nav-config'
import { DemoBadge } from './primitives'
import { isCloudMode } from '@/lib/supabase/config'

function Notifications() {
  const activity = useAppStore((s) => s.activity)
  const seenAt = useAppStore((s) => s.notificationsSeenAt)
  const markSeen = useAppStore((s) => s.markNotificationsSeen)
  const items = activity.filter((a) => ['report', 'anomaly', 'delivery', 'request', 'approval'].includes(a.type)).slice(0, 8)
  const unread = items.filter((a) => !seenAt || a.timestamp > seenAt).length
  return (
    <DropdownMenu onOpenChange={(open) => !open && markSeen()}>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`} />}>
        <Bell className="size-4" />
        {unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full border-2 border-background bg-critical" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2.5">
          <span className="text-sm font-medium">Notifications</span>
          {unread > 0 && <span className="text-xs text-muted-foreground">{unread} new</span>}
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {items.map((a) => (
            <li key={a.id} className="flex gap-2.5 border-b px-3 py-2.5 last:border-0">
              <span className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', !seenAt || a.timestamp > seenAt ? 'bg-primary' : 'bg-transparent')} />
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-xs leading-relaxed text-foreground">{a.message}</p>
                <p className="text-[11px] text-muted-foreground">
                  {a.actor} · {timeAgo(a.timestamp)}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <Link href="/activity" className="block border-t px-3 py-2 text-center text-xs font-medium text-primary hover:bg-muted/50">
          View all activity
        </Link>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Button variant="ghost" size="icon" onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')} aria-label="Toggle color theme">
      <Sun className="size-4 dark:hidden" />
      <Moon className="hidden size-4 dark:block" />
    </Button>
  )
}

function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </div>
  )
}

function InitializationError({ onRetry }: { onRetry: () => void }) {
  return (
    <section className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-xl border bg-card px-6 py-12 text-center shadow-soft">
      <div className="flex size-10 items-center justify-center rounded-full bg-critical-soft text-critical" aria-hidden="true">
        !
      </div>
      <h1 className="text-base font-semibold">Workspace unavailable</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        StockPilot could not load this workspace. Your existing data was preserved where possible.
      </p>
      <Button type="button" onClick={onRetry}>
        Try again
      </Button>
    </section>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const ready = useReady()
  const bootError = useAppStore((s) => s.bootError)
  const orgName = useAppStore((s) => s.settings.orgName)
  const retryInit = useAppStore((s) => s.retryInit)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const current = titleForPath(pathname)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="flex min-h-dvh bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm">
        Skip to content
      </a>
      <aside
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 border-r bg-sidebar transition-[width] duration-200 lg:block',
          collapsed ? 'w-[60px]' : 'w-[248px]',
        )}
      >
        <SidebarContent collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[272px] bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur-md md:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu className="size-4" />
          </Button>
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <span className="hidden text-muted-foreground sm:inline">{orgName}</span>
            <span className="hidden text-subtle sm:inline" aria-hidden="true">
              /
            </span>
            <span className="truncate font-medium text-foreground">{current?.label ?? 'StockPilot'}</span>
          </div>
          {!isCloudMode() && <DemoBadge className="ml-2 hidden xl:inline-flex" />}
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="mr-1 hidden h-8 w-64 items-center gap-2 rounded-lg border bg-card px-2.5 text-sm text-muted-foreground shadow-soft transition-colors hover:bg-muted/50 md:flex"
            >
              <Search className="size-3.5" />
              <span className="flex-1 text-left text-[13px]">Search…</span>
              <kbd className="rounded border bg-muted px-1.5 font-mono text-[10px]">⌘K</kbd>
            </button>
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setPaletteOpen(true)} aria-label="Search">
              <Search className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" render={<Link href="/report/HVN-1001" target="_blank" />} aria-label="Open staff QR reporting page" nativeButton={false}>
              <QrCode className="size-4" />
            </Button>
            <Notifications />
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 md:px-6 lg:px-8 lg:py-8">
          {ready ? children : bootError ? <InitializationError onRetry={retryInit} /> : <PageSkeleton />}
        </main>
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  )
}
