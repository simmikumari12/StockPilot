'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { ThemeProvider } from 'next-themes'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { STORE_STORAGE_KEY, useAppStore } from '@/store/app-store'
import { isCloudMode, isSupabaseConfigured } from '@/lib/supabase/config'
import { loadCloudWorkspace } from '@/lib/repositories/workspace'
import { createClient } from '@/lib/supabase/client'
import { RealtimeSync } from './realtime-sync'

function StoreBoot() {
  const path = usePathname()
  const publicPage = /^\/(login|signup|forgot-password|reset-password|auth|report|onboarding)(\/|$)/.test(
    path,
  )
  useEffect(() => {
    if (isCloudMode() && publicPage) return

    let active = true
    let stop: (() => void) | undefined
    let unsubscribeAuth: (() => void) | undefined
    let generation = 0

    const boot = async () => {
      const run = ++generation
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
          useAppStore.getState().setAuthStatus('checking')
          const supabase = createClient()
          const {
            data: { user },
            error: authError,
          } = await supabase.auth.getUser()
          if (authError && authError.name !== 'AuthSessionMissingError') throw authError
          if (!user) {
            if (active && run === generation) {
              useAppStore.getState().clearWorkspace()
              window.location.replace('/login')
            }
            return
          }
          if (!active || run !== generation) return
          useAppStore.getState().setAuthStatus('loading_workspace')
          const workspace = await loadCloudWorkspace(
            useAppStore.getState().authIdentity?.organizationId ?? undefined,
          )
          if (active && run === generation && !workspace.hasOrganization) {
            window.location.replace('/onboarding')
            return
          }
          if (!active || run !== generation) return
          useAppStore.getState().hydrateCloud(workspace.data, workspace.settings, workspace.identity)
        } else {
          useAppStore.getState().init()
        }

        if (!isCloudMode() && process.env.NEXT_PUBLIC_SHARED_DEMO === '1') {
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
        if (active && run === generation) {
          useAppStore.getState().setAuthStatus('error')
          useAppStore
            .getState()
            .setBootError(
              isCloudMode()
                ? 'StockPilot could not load your workspace. Try again.'
                : 'StockPilot could not load its local workspace. Try again.',
            )
        }
      }
    }

    if (isCloudMode() && isSupabaseConfigured()) {
      const { data } = createClient().auth.onAuthStateChange((event, session) => {
        if (!active) return
        const previous = useAppStore.getState().authIdentity?.userId
        if (event === 'SIGNED_OUT' || (event === 'SIGNED_IN' && previous && previous !== session?.user.id)) {
          generation++
          useAppStore.getState().clearWorkspace()
          window.location.replace(event === 'SIGNED_OUT' ? '/login' : '/')
        }
      })
      unsubscribeAuth = () => data.subscription.unsubscribe()
    }
    void boot()
    return () => {
      active = false
      stop?.()
      unsubscribeAuth?.()
    }
  }, [publicPage])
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
