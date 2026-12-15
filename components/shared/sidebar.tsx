'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronsUpDown, PanelLeftClose, PanelLeftOpen, Check, LogOut, UserRound } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { Logo } from './logo'
import { FOOTER_NAV, NAV_SECTIONS, type NavItem } from './nav-config'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { toast } from 'sonner'
import { isCloudMode } from '@/lib/supabase/config'
import { loadCloudWorkspace } from '@/lib/repositories/workspace'
import { signOutCurrentUser } from '@/lib/auth/logout'

function NavLink({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname()
  const pendingCount = useAppStore((s) => s.requests.filter((r) => r.status === 'pending').length)
  const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
  const Icon = item.icon
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group relative flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors duration-150',
        active ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
        collapsed && 'justify-center px-0',
      )}
    >
      {active && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" aria-hidden="true" />}
      <Icon className={cn('size-4 shrink-0', active ? 'text-primary' : 'text-subtle group-hover:text-muted-foreground')} strokeWidth={1.75} />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {item.badge === 'restock' && pendingCount > 0 && (
        <span
          className={cn(
            'ml-auto rounded-full bg-primary px-1.5 text-[10px] font-semibold leading-4 tabular text-primary-foreground',
            collapsed && 'absolute top-0.5 right-0.5 ml-0 px-1',
          )}
          aria-label={`${pendingCount} pending`}
        >
          {pendingCount}
        </span>
      )}
    </Link>
  )
  if (!collapsed) return link
  return (
    <Tooltip>
      <TooltipTrigger render={<div />}>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  )
}

export function SidebarContent({ collapsed = false, onToggle, onNavigate }: { collapsed?: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  const orgName = useAppStore((s) => s.settings.orgName)
  const identity = useAppStore((s) => s.authIdentity)
  const initials = (identity?.fullName ?? 'StockPilot').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const switchWorkspace = async (organizationId: string) => {
    try {
      const workspace = await loadCloudWorkspace(organizationId)
      useAppStore.getState().hydrateCloud(workspace.data, workspace.settings, workspace.identity)
      toast.success(`Switched to ${workspace.settings.orgName}`)
    } catch { toast.error('Could not switch workspace. Please try again.') }
  }
  return (
    <div className="flex h-full flex-col gap-4 py-3">
      <div className={cn('flex items-center justify-between px-3', collapsed && 'justify-center px-0')}>
        <Link href="/" onClick={onNavigate} aria-label="StockPilot dashboard">
          <Logo collapsed={collapsed} />
        </Link>
        {onToggle && !collapsed && (
          <button type="button" onClick={onToggle} className="rounded-md p-1 text-subtle transition-colors hover:bg-sidebar-accent hover:text-foreground" aria-label="Collapse sidebar">
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>

      <div className={cn('px-3', collapsed && 'px-2')}>
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              'flex w-full items-center gap-2 rounded-lg border bg-card p-1.5 text-left shadow-soft transition-colors hover:bg-muted/60',
              collapsed && 'justify-center',
            )}
            aria-label="Switch workspace"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-forest text-[10px] font-semibold text-forest-foreground">{orgName.slice(0, 2).toUpperCase()}</span>
            {!collapsed && (
              <>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-xs font-medium text-foreground">{orgName}</span>
                  <span className="text-[11px] text-muted-foreground">{identity?.memberships.length ?? 0} workspace{identity?.memberships.length === 1 ? '' : 's'}</span>
                </span>
                <ChevronsUpDown className="size-3.5 text-subtle" />
              </>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            {(identity?.memberships ?? []).map((membership) => <DropdownMenuItem key={membership.organizationId} disabled={membership.organizationId === identity?.organizationId} onClick={() => void switchWorkspace(membership.organizationId)}><span className="flex size-5 items-center justify-center rounded bg-forest text-[9px] font-semibold text-forest-foreground">{membership.organizationName.slice(0, 2).toUpperCase()}</span>{membership.organizationName}{membership.organizationId === identity?.organizationId && <Check className="ml-auto size-4 text-primary" />}</DropdownMenuItem>)}
            {!isCloudMode() && <DropdownMenuItem onClick={() => toast.info('Demo workspace', { description: 'Additional workspaces are simulated in this preview.' })}>Local demo workspace</DropdownMenuItem>}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => window.location.assign('/onboarding')}>Create workspace</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <nav aria-label="Main" className={cn('flex flex-1 flex-col gap-4 overflow-y-auto px-3', collapsed && 'px-2')}>
        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="flex flex-col gap-0.5">
            {!collapsed && <p className="px-2 pb-1 text-[10.5px] font-medium tracking-wider text-subtle uppercase">{section.label}</p>}
            {section.items.map((item) => (
              <NavLink key={item.href} item={item} collapsed={collapsed} onNavigate={onNavigate} />
            ))}
          </div>
        ))}
      </nav>

      <div className={cn('flex flex-col gap-0.5 border-t px-3 pt-3', collapsed && 'px-2')}>
        {FOOTER_NAV.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} onNavigate={onNavigate} />
        ))}
        {onToggle && collapsed && (
          <button type="button" onClick={onToggle} className="flex h-8 items-center justify-center rounded-md text-subtle hover:bg-sidebar-accent hover:text-foreground" aria-label="Expand sidebar">
            <PanelLeftOpen className="size-4" />
          </button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger className={cn('mt-2 flex w-full items-center gap-2.5 rounded-md p-1.5 text-left hover:bg-sidebar-accent', collapsed && 'justify-center')} aria-label="Open profile menu">
            {identity?.avatarUrl ? <img src={identity.avatarUrl} alt="" className="size-7 shrink-0 rounded-full object-cover" /> : <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">{isCloudMode() ? initials : 'SK'}</span>}
            {!collapsed && <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-xs font-medium text-foreground">{isCloudMode() ? identity?.fullName ?? 'Account' : 'Simmi Kumari'}</span><span className="truncate text-[11px] text-muted-foreground">{isCloudMode() ? identity?.role ?? 'Member' : 'Operations Manager'}</span></span>}
            {!collapsed && <ChevronsUpDown className="size-3.5 text-subtle" />}
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-64">
            <div className="border-b px-3 py-2.5"><p className="truncate text-sm font-medium">{isCloudMode() ? identity?.fullName ?? 'Account' : 'Simmi Kumari'}</p><p className="truncate text-xs text-muted-foreground">{isCloudMode() ? identity?.email ?? '' : 'Local demo account'}</p></div>
            <DropdownMenuItem onClick={() => window.location.assign('/settings')}><UserRound className="size-4" />My Profile</DropdownMenuItem>
            <DropdownMenuItem onClick={() => window.location.assign('/settings')}>Account Settings</DropdownMenuItem>
            {isCloudMode() && (identity?.memberships.length ?? 0) > 1 && <DropdownMenuItem onClick={() => { const next = identity?.memberships.find((membership) => membership.organizationId !== identity.organizationId); if (next) void switchWorkspace(next.organizationId) }}>Switch Workspace</DropdownMenuItem>}
            {isCloudMode() && <><DropdownMenuSeparator /><DropdownMenuItem className="text-critical focus:text-critical" onClick={() => void signOutCurrentUser().catch(() => toast.error('Could not sign out. Please try again.'))}><LogOut className="size-4" />Sign out</DropdownMenuItem></>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
