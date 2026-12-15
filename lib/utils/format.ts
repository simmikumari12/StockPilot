import { format, formatDistanceToNowStrict } from 'date-fns'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const num = new Intl.NumberFormat('en-US')

export const formatCurrency = (n: number, whole = false) => (whole ? usd0 : usd).format(n)
export const formatNumber = (n: number) => num.format(Math.round(n))
export const formatPercent = (n: number, digits = 1) => `${n > 0 ? '+' : ''}${n.toFixed(digits)}%`
export const formatCompactCurrency = (n: number) =>
  n >= 1000 ? `$${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `$${Math.round(n)}`

export const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime()
  if (diff < 60_000) return 'just now'
  return `${formatDistanceToNowStrict(new Date(iso))} ago`
}
export const formatDate = (iso: string) => format(new Date(iso), 'MMM d, yyyy')
export const formatDateTime = (iso: string) => format(new Date(iso), 'MMM d, h:mm a')
export const formatShortDate = (iso: string | number) => format(new Date(iso), 'MMM d')

export const formatDays = (d: number) => {
  if (!Number.isFinite(d)) return '—'
  if (d === 0) return '0 days'
  return `${d < 10 ? d.toFixed(1) : Math.round(d)} days`
}

export const pluralUnit = (qty: number, unit: string, plural: string) => (qty === 1 ? unit : plural)
