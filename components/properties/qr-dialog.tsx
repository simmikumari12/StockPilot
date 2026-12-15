'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { QRCodeSVG } from 'qrcode.react'
import { Copy, ExternalLink, Printer } from 'lucide-react'
import { toast } from 'sonner'
import type { Property } from '@/types'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { isCloudMode } from '@/lib/supabase/config'

const subscribe = () => () => {}
const useOrigin = () => useSyncExternalStore(subscribe, () => window.location.origin, () => '')

export function QrDialog({ property, open, onOpenChange }: { property: Property | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const origin = useOrigin()
  const [secureUrl, setSecureUrl] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!open || !property || !isCloudMode()) return
    let active = true
    setLoading(true)
    fetch('/api/report-tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ propertyId: property.id, expiresInDays: 90 }) })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); if (active) setSecureUrl(data.url) })
      .catch(() => { if (active) toast.error('Could not create a secure reporting link') })
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [open, property])
  if (!property) return null
  const url = isCloudMode() ? secureUrl : `${origin}/report/${property.id}`
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{property.name} reporting code</DialogTitle>
          <DialogDescription>Staff scan this code to report stock by voice. No login or app install required.</DialogDescription>
        </DialogHeader>
        <div id="qr-print" className="flex flex-col items-center gap-3 rounded-xl border bg-card p-6">
          <div className="rounded-lg bg-[#ffffff] p-3">
            <QRCodeSVG value={url} size={184} level="M" fgColor="#16241d" bgColor="#ffffff" />
          </div>
          <div className="flex flex-col items-center gap-0.5 text-center">
            <span className="text-sm font-medium">{property.name}</span>
            <span className="font-mono text-xs text-muted-foreground">{property.id}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">{loading ? 'Creating secure link…' : url}</span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Copy link"
            onClick={() => {
              navigator.clipboard?.writeText(url)
              toast.success('Reporting link copied')
            }}
          >
            <Copy />
          </Button>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => window.print()}>
            <Printer data-icon="inline-start" />
            Print
          </Button>
          <Button disabled={loading || !url} className="flex-1" render={<Link href={url || '#'} target="_blank" />} nativeButton={false}>
            <ExternalLink data-icon="inline-start" />
            Open staff view
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
