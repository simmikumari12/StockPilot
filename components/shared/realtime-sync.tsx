'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { isCloudMode } from '@/lib/supabase/config'
import { loadCloudWorkspace } from '@/lib/repositories/workspace'
import { useAppStore } from '@/store/app-store'

export function RealtimeSync() {
  useEffect(() => {
    if (!isCloudMode()) return
    const supabase = createClient()
    let refreshTimer: ReturnType<typeof setTimeout> | undefined
    const refresh = () => { clearTimeout(refreshTimer); refreshTimer = setTimeout(async () => { try { const workspace = await loadCloudWorkspace(); useAppStore.getState().hydrateCloud(workspace.data, workspace.settings) } catch (error) { console.warn('StockPilot realtime reconciliation failed.', error) } }, 150) }
    const channel = supabase.channel('stockpilot-workspace').on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, refresh).on('postgres_changes', { event: '*', schema: 'public', table: 'stock_reports' }, refresh).on('postgres_changes', { event: '*', schema: 'public', table: 'restock_requests' }, refresh).on('postgres_changes', { event: '*', schema: 'public', table: 'purchase_orders' }, refresh).on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, refresh).on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, refresh).subscribe()
    return () => { clearTimeout(refreshTimer); void supabase.removeChannel(channel) }
  }, [])
  return null
}
