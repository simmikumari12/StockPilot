'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { isCloudMode } from '@/lib/supabase/config'
import { loadCloudWorkspace } from '@/lib/repositories/workspace'
import { useAppStore } from '@/store/app-store'

type WorkspaceChannel = ReturnType<ReturnType<typeof createClient>['channel']>

/** Supabase topics are global within a browser client, so their lifecycle must
 * survive React Strict Mode's setup/cleanup/setup cycle. */
const lifecycle = {
  refs: 0,
  retry: undefined as ReturnType<typeof setTimeout> | undefined,
  attempts: 0,
  organizationId: null as string | null,
  channel: null as WorkspaceChannel | null,
  generation: 0,
  refreshTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  releaseQueued: false,
  operation: Promise.resolve(),
  async removeCurrent() {
    clearTimeout(this.retry)
    const channel = this.channel
    this.channel = null
    this.organizationId = null
    this.generation += 1
    clearTimeout(this.refreshTimer)
    this.refreshTimer = undefined
    if (channel) await createClient().removeChannel(channel)
  },
  queueRemove() {
    if (this.releaseQueued) return
    this.releaseQueued = true
    queueMicrotask(() => {
      this.releaseQueued = false
      if (this.refs === 0) {
        this.operation = this.operation
          .then(() => this.removeCurrent())
          .catch((error) => {
            console.warn('StockPilot could not clean up its realtime channel.', error)
          })
      }
    })
  },
  scheduleRefresh() {
    const organizationId = this.organizationId
    const generation = this.generation
    clearTimeout(this.refreshTimer)
    this.refreshTimer = setTimeout(async () => {
      if (!organizationId || generation !== this.generation || this.refs === 0) return
      try {
        const workspace = await loadCloudWorkspace(organizationId)
        const state = useAppStore.getState()
        if (
          this.refs > 0 &&
          generation === this.generation &&
          state.authIdentity?.organizationId === organizationId &&
          workspace.identity.userId === state.authIdentity.userId &&
          workspace.organizationId === organizationId
        ) {
          state.hydrateCloud(workspace.data, workspace.settings, workspace.identity)
        }
      } catch (error) {
        if (generation === this.generation) console.warn('StockPilot realtime reconciliation failed.', error)
      }
    }, 150)
  },
  async startNow(organizationId: string) {
    if (this.refs === 0) return
    if (this.organizationId === organizationId && this.channel) return
    if (this.channel || this.organizationId) await this.removeCurrent()
    if (this.refs === 0) return
    const supabase = createClient()
    const generation = ++this.generation
    const channel = supabase.channel(`stockpilot-workspace-${organizationId}-${Date.now().toString(36) + Math.random().toString(36).slice(2)}`)
    this.organizationId = organizationId
    this.channel = channel
    const tables = [
      'inventory',
      'stock_reports',
      'restock_requests',
      'purchase_orders',
      'notifications',
      'activity_logs',
    ]
    for (const table of tables) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter: `organization_id=eq.${organizationId}` },
        () => {
          if (generation === this.generation && this.refs > 0) this.scheduleRefresh()
        },
      )
    }
    channel.subscribe((status) => {
      if (generation !== this.generation || this.channel !== channel) return
      if (status === 'SUBSCRIBED') {
        clearTimeout(this.retry)
        this.attempts = 0
        this.scheduleRefresh()
      }
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.warn(`StockPilot realtime channel ${status.toLowerCase().replace('_', ' ')}.`)
        clearTimeout(this.retry)
        this.retry = setTimeout(
          () => {
            this.operation = this.operation
              .then(async () => {
                if (generation !== this.generation || this.refs === 0) return
                await this.removeCurrent()
                if (this.refs > 0) await this.startNow(organizationId)
              })
              .catch(() => console.warn('Realtime reconnect failed'))
          },
          Math.min(30000, 1000 * 2 ** this.attempts++),
        )
      }
    })
  },
  start(organizationId: string) {
    this.operation = this.operation
      .catch(() => undefined)
      .then(() => this.startNow(organizationId))
      .catch(() => console.warn('StockPilot live updates unavailable. Refresh to retry.'))
    return this.operation
  },
  acquire(organizationId: string) {
    this.refs += 1
    clearTimeout(this.refreshTimer)
    return this.start(organizationId)
  },
  release() {
    this.refs = Math.max(0, this.refs - 1)
    if (this.refs === 0) this.queueRemove()
  },
}

export function RealtimeSync() {
  const organizationId = useAppStore((state) => state.authIdentity?.organizationId)
  const authStatus = useAppStore((state) => state.authStatus)
  const ready = useAppStore((state) => state.ready)
  useEffect(() => {
    if (!isCloudMode() || !organizationId || authStatus !== 'ready' || !ready) return
    void lifecycle.acquire(organizationId)
    return () => lifecycle.release()
  }, [organizationId, authStatus, ready])
  return null
}
