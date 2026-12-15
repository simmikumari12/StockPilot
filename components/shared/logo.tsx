import { cn } from '@/lib/utils'

/** Two stacked inventory boxes whose top edge folds into a forward-pointing arrow. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7', className)} aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-[#064E3B] dark:fill-primary" />
      <path d="M8 18.5h7.5V25H8z" className="fill-[#9FE3C4]" />
      <path d="M8 10.5h7.5V17H8z" className="fill-[#E9F7F0]" opacity="0.85" />
      <path d="M17.5 18.5H24V25h-6.5z" className="fill-[#E9F7F0]" />
      <path d="M17.5 7l7 5.75-7 5.75v-3.6h-2.2v-4.3h2.2z" className="fill-[#9FE3C4]" />
    </svg>
  )
}

export function Logo({ className, collapsed }: { className?: string; collapsed?: boolean }) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <LogoMark />
      {!collapsed && <span className="text-[15px] font-semibold tracking-tight text-foreground">StockPilot</span>}
    </span>
  )
}
