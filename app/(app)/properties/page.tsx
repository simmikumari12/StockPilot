'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { Building2, Plus, QrCode, Search } from 'lucide-react'
import { toast } from 'sonner'
import type { Property } from '@/types'
import { useAppStore } from '@/store/app-store'
import { usePortfolio } from '@/hooks/use-demo'
import { formatCurrency } from '@/lib/utils/format'
import { EmptyState, PageHeader, Segmented } from '@/components/shared/primitives'
import { QrDialog } from '@/components/properties/qr-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

type HealthFilter = 'all' | 'healthy' | 'attention' | 'critical'
const HEALTH_DOT = { healthy: 'bg-success', attention: 'bg-warning', critical: 'bg-critical' }
const HEALTH_LABEL = { healthy: 'Healthy', attention: 'Needs attention', critical: 'Critical' }

function AddPropertyDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const addProperty = useAppStore((s) => s.addProperty)
  const [form, setForm] = useState({ name: '', neighborhood: '', address: '', bedrooms: 2, bathrooms: 1 })
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    const id = addProperty({ ...form, name: form.name.trim() })
    toast.success(`${form.name} added`, {
      description: `Property ${id} created with a standard starter inventory.`,
    })
    setForm({ name: '', neighborhood: '', address: '', bedrooms: 2, bathrooms: 1 })
    onOpenChange(false)
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add property</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="p-name">Property name</Label>
            <Input
              id="p-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Grant Park Cottage"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-hood">Neighborhood</Label>
              <Input
                id="p-hood"
                value={form.neighborhood}
                onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                placeholder="Grant Park"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-addr">Address</Label>
              <Input
                id="p-addr"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="512 Cherokee Ave SE"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-bed">Bedrooms</Label>
              <Input
                id="p-bed"
                type="number"
                min={0}
                max={12}
                value={form.bedrooms}
                onChange={(e) => setForm({ ...form, bedrooms: Number(e.target.value) })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-bath">Bathrooms</Label>
              <Input
                id="p-bath"
                type="number"
                min={1}
                max={12}
                value={form.bathrooms}
                onChange={(e) => setForm({ ...form, bathrooms: Number(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit">Create property</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function PropertiesView() {
  const params = useSearchParams()
  const m = usePortfolio()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<HealthFilter>((params.get('health') as HealthFilter) ?? 'all')
  const [qrFor, setQrFor] = useState<Property | null>(null)
  const [adding, setAdding] = useState(false)

  const list = m.healths.filter(
    (h) =>
      (filter === 'all' || h.health === filter) &&
      `${h.property.name} ${h.property.neighborhood} ${h.property.id}`
        .toLowerCase()
        .includes(q.toLowerCase()),
  )

  return (
    <>
      <PageHeader
        title="Properties"
        description={`${m.healths.length} short-term rentals · each with its own staff reporting QR code`}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus data-icon="inline-start" />
            Add property
          </Button>
        }
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search properties"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, area, or ID"
            className="pl-8"
          />
        </div>
        <Segmented
          label="Filter by health"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: `All ${m.healths.length}` },
            { value: 'healthy', label: `Healthy ${m.propertyHealthBuckets.healthy}` },
            { value: 'attention', label: `Attention ${m.propertyHealthBuckets.attention}` },
            { value: 'critical', label: `Critical ${m.propertyHealthBuckets.critical}` },
          ]}
        />
      </div>
      {list.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={m.healths.length ? 'No properties match' : 'No properties yet'}
          description={m.healths.length ? 'Try a different search or clear the health filter.' : 'Add your first property to begin tracking its inventory.'}
          action={
            m.healths.length ? <Button variant="outline" onClick={() => { setQ(''); setFilter('all') }}>Clear filters</Button> : <Button onClick={() => setAdding(true)}>Add property</Button>
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.map((h) => {
            const attention = h.counts.low + h.counts.critical + h.counts.out
            return (
              <li
                key={h.property.id}
                className="group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-soft transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  <Image
                    src={h.property.image || '/placeholder.svg'}
                    alt={`${h.property.name} interior`}
                    fill
                    priority={h.property.id === list[0]?.property.id}
                    sizes="(min-width:1536px) 25vw, (min-width:1280px) 33vw, (min-width:640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-card/95 px-2 py-0.5 text-[11px] font-medium backdrop-blur">
                    <span className={cn('size-1.5 rounded-full', HEALTH_DOT[h.health])} />
                    {HEALTH_LABEL[h.health]}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex flex-col gap-0.5">
                    <Link
                      href={`/properties/${h.property.id}`}
                      className="text-sm font-medium after:absolute after:inset-0"
                    >
                      {h.property.name}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {h.property.neighborhood} · {h.property.bedrooms} bd · {h.property.bathrooms} ba
                    </span>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 border-t pt-3 text-xs">
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-muted-foreground">Health</dt>
                      <dd className="font-medium tabular">{h.score}%</dd>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-muted-foreground">Low items</dt>
                      <dd className={cn('font-medium tabular', attention && 'text-warning')}>{attention}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-muted-foreground">On hand</dt>
                      <dd className="font-medium tabular">{formatCurrency(h.value, true)}</dd>
                    </div>
                  </dl>
                </div>
                <Button
                  variant="secondary"
                  size="icon-sm"
                  className="absolute top-3 right-3 z-10"
                  aria-label={`Show QR code for ${h.property.name}`}
                  onClick={() => setQrFor(h.property)}
                >
                  <QrCode />
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      <QrDialog property={qrFor} open={!!qrFor} onOpenChange={(o) => !o && setQrFor(null)} />
      <AddPropertyDialog open={adding} onOpenChange={setAdding} />
    </>
  )
}

export default function PropertiesPage() {
  return (
    <Suspense>
      <PropertiesView />
    </Suspense>
  )
}
