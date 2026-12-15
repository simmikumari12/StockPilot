'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, LoaderCircle, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { loadCloudWorkspace } from '@/lib/repositories/workspace'
import { useAppStore } from '@/store/app-store'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/shared/primitives'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function messageFor(error: unknown) {
  const message = error && typeof error === 'object' && 'message' in error ? String(error.message).toLowerCase() : ''
  if (message.includes('workspace unavailable')) return 'Workspace saved. Refresh the page to reconnect.'
  if (message.includes('not authorized') || message.includes('permission')) return 'This account is not allowed to create a workspace.'
  if (message.includes('authentication') || message.includes('auth')) return 'Your session has expired. Please sign in again.'
  if (message.includes('invalid') || message.includes('name')) return 'Enter a name and workspace name with at least two characters.'
  if (message.includes('network') || message.includes('fetch')) return 'We could not reach StockPilot. Check your connection and try again.'
  return 'We could not create your workspace. Please try again.'
}

export function OnboardingForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [org, setOrg] = useState('')
  const [demo, setDemo] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const displayName = name.trim()
    const organizationName = org.trim()
    if (displayName.length < 2 || organizationName.length < 2) {
      setError('Enter your name and a workspace name with at least two characters.')
      return
    }
    setPending(true)
    setError('')
    try {
      const supabase = createClient()
      const { data: userData, error: sessionError } = await supabase.auth.getUser()
      if (sessionError || !userData.user) throw new Error('authentication required')
      const { data, error: rpcError } = await (supabase.rpc as unknown as (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: Error | null }>)('create_organization_with_owner', {
        p_name: organizationName,
        p_display_name: displayName,
        p_seed_demo: demo,
      })
      if (rpcError) throw rpcError
      if (typeof data !== 'string' || !data) throw new Error('workspace creation returned no organization')
      const workspace = await loadCloudWorkspace(data).catch(() => { throw new Error('workspace unavailable') })
      if (workspace.organizationId !== data) throw new Error('workspace unavailable')
      useAppStore.getState().hydrateCloud(workspace.data, workspace.settings, workspace.identity)
      router.replace('/')
      router.refresh()
    } catch (submissionError) {
      setError(messageFor(submissionError))
    } finally {
      setPending(false)
    }
  }

  return (
    <Card className="overflow-hidden border-border/70 p-0 shadow-lg shadow-emerald-950/5">
      <div className="bg-forest px-6 py-7 text-forest-foreground sm:px-8">
        <div className="mb-5 flex size-11 items-center justify-center rounded-2xl bg-forest-foreground/10 ring-1 ring-forest-foreground/15"><Sparkles className="size-5" aria-hidden="true" /></div>
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-forest-muted">Welcome to StockPilot</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Set up your workspace</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-forest-muted">Create one focused home for inventory, replenishment, and property operations.</p>
      </div>
      <form onSubmit={submit} className="space-y-5 p-6 sm:p-8">
        <div className="space-y-2"><Label htmlFor="profile-name">Your name</Label><Input id="profile-name" autoComplete="name" required minLength={2} value={name} onChange={(event) => setName(event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="org-name">Workspace name</Label><Input id="org-name" autoComplete="organization" maxLength={120} required minLength={2} value={org} onChange={(event) => setOrg(event.target.value)} placeholder="Midtown Rentals" /><p className="text-xs text-muted-foreground">You can change this later in workspace settings.</p></div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"><input type="checkbox" checked={demo} onChange={(event) => setDemo(event.target.checked)} className="mt-0.5 size-4 accent-emerald-700" /><span className="flex-1"><span className="flex items-center gap-2 font-medium"><Check className="size-4 text-primary" aria-hidden="true" />Start with demo data</span><span className="mt-1 block leading-relaxed text-muted-foreground">Add 50 synthetic Atlanta properties, products, suppliers, and inventory records so you can explore immediately.</span></span></label>
        {error && <p role="alert" className="rounded-lg bg-critical-soft px-3 py-2.5 text-sm text-critical">{error}</p>}
        <Button type="submit" className="h-10 w-full" disabled={pending} aria-busy={pending}>{pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}{pending ? 'Creating workspace…' : 'Continue to StockPilot'}</Button>
      </form>
    </Card>
  )
}
