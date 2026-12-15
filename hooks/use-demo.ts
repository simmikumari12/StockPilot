'use client'

import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useAppStore } from '@/store/app-store'
import { portfolioMetrics } from '@/lib/services/metrics'

export function useLookups() {
  const { properties, products, suppliers, inventory } = useAppStore(
    useShallow((s) => ({ properties: s.properties, products: s.products, suppliers: s.suppliers, inventory: s.inventory })),
  )
  return useMemo(
    () => ({
      propertyMap: new Map(properties.map((p) => [p.id, p])),
      productMap: new Map(products.map((p) => [p.id, p])),
      supplierMap: new Map(suppliers.map((s) => [s.id, s])),
      inventoryMap: new Map(inventory.map((i) => [i.id, i])),
    }),
    [properties, products, suppliers, inventory],
  )
}

export function usePortfolio() {
  const { properties, inventory, products, requests, ratio } = useAppStore(
    useShallow((s) => ({ properties: s.properties, inventory: s.inventory, products: s.products, requests: s.requests, ratio: s.settings.defaultCriticalRatio })),
  )
  return useMemo(() => portfolioMetrics(properties, inventory, products, requests, ratio), [properties, inventory, products, requests, ratio])
}

export const useReady = () => useAppStore((s) => s.ready)
