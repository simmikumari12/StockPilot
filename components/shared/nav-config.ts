import {
  Activity,
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  HelpCircle,
  LayoutDashboard,
  LineChart,
  Settings,
  Sparkles,
  Truck,
  TriangleAlert,
  Users,
  ShoppingCart,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  badge?: 'restock'
}

export const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Overview',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/assistant', label: 'AI Assistant', icon: Sparkles },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/properties', label: 'Properties', icon: Building2 },
      { href: '/inventory', label: 'Inventory', icon: Boxes },
      { href: '/reports', label: 'Stock Reports', icon: ClipboardList },
      { href: '/restocking', label: 'Restocking', icon: ShoppingCart, badge: 'restock' },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { href: '/forecasting', label: 'Demand Forecasting', icon: LineChart },
      { href: '/analytics', label: 'Analytics', icon: BarChart3 },
      { href: '/anomalies', label: 'Anomaly Detection', icon: TriangleAlert },
    ],
  },
  {
    label: 'Management',
    items: [
      { href: '/suppliers', label: 'Suppliers', icon: Truck },
      { href: '/team', label: 'Team', icon: Users },
      { href: '/activity', label: 'Activity Log', icon: Activity },
    ],
  },
]

export const FOOTER_NAV: NavItem[] = [
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/help', label: 'Help & Documentation', icon: HelpCircle },
]

export const ALL_NAV = [...NAV_SECTIONS.flatMap((s) => s.items), ...FOOTER_NAV]

export function titleForPath(pathname: string) {
  const exact = ALL_NAV.find((n) => n.href === pathname)
  if (exact) return exact
  return ALL_NAV.filter((n) => n.href !== '/').find((n) => pathname.startsWith(n.href))
}
