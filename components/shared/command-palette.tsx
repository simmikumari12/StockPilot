'use client'

import { useRouter } from 'next/navigation'
import { Building2, Package, Plus, QrCode, RotateCcw } from 'lucide-react'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from '@/components/ui/command'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useAppStore } from '@/store/app-store'
import { useLookups } from '@/hooks/use-demo'
import { ALL_NAV } from './nav-config'
import { stockStatus, STATUS_LABEL } from '@/lib/services/metrics'

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter()
  const properties = useAppStore((s) => s.properties)
  const products = useAppStore((s) => s.products)
  const inventory = useAppStore((s) => s.inventory)
  const { propertyMap, productMap } = useLookups()

  const go = (href: string) => {
    onOpenChange(false)
    router.push(href)
  }

  const attention = inventory.filter((i) => stockStatus(i) !== 'healthy').slice(0, 60)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-xl" showCloseButton={false}>
        <DialogTitle className="sr-only">Search StockPilot</DialogTitle>
        <Command className="rounded-xl">
          <CommandInput placeholder="Search properties, products, pages, inventory…" />
          <CommandList className="max-h-[420px]">
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Quick actions">
              <CommandItem onSelect={() => go('/report/HVN-1001')}>
                <QrCode /> Open Midtown Loft reporting link
              </CommandItem>
              <CommandItem onSelect={() => go('/restocking')}>
                <Plus /> Review pending restocks
              </CommandItem>
              <CommandItem onSelect={() => go('/settings#demo')}>
                <RotateCcw /> Reset demo data
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Pages">
              {ALL_NAV.map((n) => (
                <CommandItem key={n.href} value={`page ${n.label}`} onSelect={() => go(n.href)}>
                  <n.icon /> {n.label}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Properties">
              {properties.map((p) => (
                <CommandItem key={p.id} value={`property ${p.name} ${p.id} ${p.neighborhood}`} onSelect={() => go(`/properties/${p.id}`)}>
                  <Building2 />
                  <span>{p.name}</span>
                  <span className="ml-auto font-mono text-[11px] text-muted-foreground">{p.id}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Products">
              {products.map((p) => (
                <CommandItem key={p.id} value={`product ${p.name} ${p.sku}`} onSelect={() => go(`/inventory?q=${encodeURIComponent(p.name)}`)}>
                  <Package />
                  <span>{p.name}</span>
                  <span className="ml-auto font-mono text-[11px] text-muted-foreground">{p.sku}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Inventory records needing attention">
              {attention.map((i) => {
                const prod = productMap.get(i.productId)
                const prop = propertyMap.get(i.propertyId)
                return (
                  <CommandItem key={i.id} value={`record ${prod?.name} ${prop?.name}`} onSelect={() => go(`/inventory?item=${i.id}`)}>
                    <Package />
                    <span className="truncate">
                      {prod?.name} · {prop?.name}
                    </span>
                    <span className="ml-auto text-[11px] text-muted-foreground">{STATUS_LABEL[stockStatus(i)]}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
