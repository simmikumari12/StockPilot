'use client'

import { signOutCurrentUser } from '@/lib/auth/logout'
import { useEffect, useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/store/app-store'

export function AccountSecurity({ setupUserId }: { setupUserId?: string } = {}) {
  const identity = useAppStore((state) => state.authIdentity)
  const [methods, setMethods] = useState<string[]>([])
  const [loadingMethods, setLoadingMethods] = useState(true)
  const [nonce, setNonce] = useState('')
  const [verify, request] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadMethods() {
      try {
        const { data, error: userError } = await createClient().auth.getUser()
        if (userError) throw userError
        if (active)
          setMethods(
            (data.user?.identities ?? [])
              .map((item) => item.provider)
              .filter((provider): provider is string => Boolean(provider)),
          )
      } catch {
        if (active) setMethods([])
      } finally {
        if (active) setLoadingMethods(false)
      }
    }
    void loadMethods()
    return () => {
      active = false
    }
  }, [])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setMessage('')
    setError('')
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
      setError('Use at least 8 characters, including uppercase, lowercase, and a number.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setPending(true)
    try {
      const supabase = createClient()
      const { data: userResult, error: userError } = await supabase.auth.getUser()
      if (userError || !userResult.user) throw new Error('Your session has expired. Please sign in again.')
      if (userResult.user.id !== (setupUserId ?? identity?.userId)) throw new Error('Session changed')
      const { error: updateError } = await supabase.auth.updateUser({
        password,
        data: { stockpilot_password_set: true },
        ...(verify ? { nonce: nonce.trim() } : {}),
      })
      if (updateError?.code === 'reauthentication_needed' && !verify) {
        const { error } = await supabase.auth.reauthenticate()
        if (error) throw error
        request(true)
        setMessage('Enter the verification code sent to your account and save again.')
        return
      }
      if (updateError) throw updateError
      if (setupUserId) {
        window.location.replace('/')
        return
      }
      request(false)
      setNonce('')
      setPassword('')
      setConfirm('')
      setMessage('Your StockPilot password has been updated.')
    } catch (caught) {
      setError(
        verify
          ? 'Check your verification code or sign in again.'
          : 'Unable to save. Sign in again and choose a new password that meets the requirements.',
      )
    } finally {
      setPending(false)
    }
  }

  if (!identity && !setupUserId) return null
  return (
    <section className="panel">
      {setupUserId ? (
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Create your StockPilot password</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You signed in with Google. Choose a separate password for this account. You can still use Google
            next time.
          </p>
        </div>
      ) : (
        <>
          <div>
            <strong>Account security</strong>
            <p className="caption">
              Manage how you sign in to StockPilot. Authentication methods remain attached to this Supabase
              account.
            </p>
          </div>
          <div className="mt-5 rounded-lg border bg-muted/30 p-4">
            <p className="text-sm font-medium">Connected methods</p>
            {loadingMethods ? (
              <p className="mt-2 text-sm text-muted-foreground">Checking connected methods…</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {methods.length ? (
                  methods.map((method) => (
                    <span
                      key={method}
                      className="rounded-full bg-card px-3 py-1.5 text-xs font-medium capitalize shadow-soft"
                    >
                      {method === 'google' ? 'Google OAuth' : method}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">No external provider is connected.</span>
                )}
                <span className="rounded-full bg-card px-3 py-1.5 text-xs font-medium shadow-soft">
                  Password · manage below
                </span>
              </div>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Password availability is managed by Supabase and is not inferred from the provider list.
            </p>
          </div>
        </>
      )}
      <form className="mt-5 max-w-lg space-y-4" onSubmit={submit}>
        {!setupUserId && (
          <p className="caption">
            If you joined with Google, set a separate StockPilot password here to sign in with email.
          </p>
        )}
        {verify && (
          <label>
            Verification code
            <Input
              autoComplete="one-time-code"
              value={nonce}
              required
              onChange={(e) => setNonce(e.target.value)}
            />
          </label>
        )}
        <div className="space-y-2">
          <Label htmlFor="account-password">New password</Label>
          <div className="relative">
            <Input
              id="account-password"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="pr-10"
            />
            <button
              type="button"
              className="absolute inset-y-0 right-2 text-muted-foreground"
              aria-label={show ? 'Hide password' : 'Show password'}
              onClick={() => setShow((value) => !value)}
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            At least 8 characters, including uppercase, lowercase, and a number.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="account-password-confirm">Confirm new password</Label>
          <Input
            id="account-password-confirm"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-critical">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-sm text-emerald-700">
            {message}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" />}
          {setupUserId ? 'Save and continue' : 'Save password'}
        </Button>
      </form>
      <div className="controls mt-5">
        {(setupUserId ? (['local'] as const) : (['local', 'global'] as const)).map((scope) => (
          <Button
            key={scope}
            type="button"
            variant="outline"
            onClick={() =>
              void signOutCurrentUser(scope).catch(() => setError('Sign out failed. Try again.'))
            }
          >
            {scope === 'local' ? 'Sign out' : 'Sign out on all devices'}
          </Button>
        ))}
      </div>
    </section>
  )
}
