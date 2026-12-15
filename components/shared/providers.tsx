'use client'

import { useEffect } from 'react'
import { ThemeProvider } from 'next-themes'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { STORE_STORAGE_KEY, useAppStore } from '@/store/app-store'
import { isCloudMode } from '@/lib/supabase/config'
import { loadCloudWorkspace } from '@/lib/repositories/workspace'
import { RealtimeSync } from './realtime-sync'

function StoreBoot() {
  useEffect(() => {
    let active = true
    let stop: (() => void) | undefined

    const boot = async () => {
      try {
        try {
          if (!isCloudMode()) await useAppStore.persist.rehydrate()
        } catch (error) {
          // Preserve the bad payload for debugging, then let the seed restore a usable workspace.
          const raw = window.localStorage.getItem(STORE_STORAGE_KEY)
          if (raw) window.localStorage.setItem(`${STORE_STORAGE_KEY}.backup-${Date.now()}`, raw)
          window.localStorage.removeItem(STORE_STORAGE_KEY)
          console.warn('StockPilot local data was invalid and has been backed up before reseeding.', error)
        }

        if (!active) return
        if (isCloudMode()) {
          const workspace = await loadCloudWorkspace()
          if (!active) return
          useAppStore.getState().hydrateCloud(workspace.data, workspace.settings)
        } else {
          useAppStore.getState().init()
        }

        // Shared sync is optional. Local synthetic data is always initialized first so a
        // missing or unavailable demo endpoint can never hold the application in loading.
        if (process.env.NEXT_PUBLIC_SHARED_DEMO === '1') {
          try {
            const m = await import('./sync')
            if (!active) return
            stop = await m.startSync()
            if (!active) stop?.()
          } catch (error) {
            console.warn('StockPilot shared sync is unavailable; continuing with local data.', error)
          }
        }
      } catch (error) {
        console.error('StockPilot failed to initialize.', error)
        if (active) useAppStore.getState().setBootError('StockPilot could not load its local workspace. Try again.')
      }
    }

    void boot()
    return () => {
      active = false
      stop?.()
    }
  }, [])
  return null
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <TooltipProvider>
        <StoreBoot />
        <RealtimeSync />
        {children}
        <Toaster position="bottom-right" />
      </TooltipProvider>
    </ThemeProvider>
  )
}
