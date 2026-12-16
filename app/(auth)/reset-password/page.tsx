'use client'

import { useEffect, useState } from 'react'

import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/shared/primitives'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function ResetPasswordPage() {
  const [valid, allow] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [pending, setPending] = useState(false)
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const supabase = createClient()
    let active = true
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (active && event === 'PASSWORD_RECOVERY') setChecking(false)
    })
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      setChecking(false)
      allow(Boolean(data.session && !sessionError))
      if (sessionError || !data.session)
        setError('This recovery link is invalid or expired. Request a new one.')
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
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
      const { error: authError } = await createClient().auth.updateUser({
        password,
        data: { stockpilot_password_set: true },
      })
      if (authError) throw authError
      const result = await createClient().auth.signOut({ scope: 'local' })
      if (result.error) {
        setError('Password saved. Please sign out manually.')
        return
      }
      window.location.replace('/login?message=password_updated')
    } catch {
      setError('We could not update your password. This recovery link may be invalid or expired.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-semibold">Choose a new password</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Your recovery session is separate from your normal workspace session.
      </p>
      {checking ? (
        <p role="status" className="mt-6 text-sm text-muted-foreground">
          Checking your recovery link…
        </p>
      ) : !valid ? (
        <p role="alert" className="mt-4">
          {error}{' '}
          <a className="action" href="/forgot-password">
            Request another link
          </a>
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <div className="relative">
              <Input
                id="new-password"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setError('')
                }}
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
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <Input
              id="confirm-password"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value)
                setError('')
              }}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-critical">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending && <Loader2 className="size-4 animate-spin" />}Update password
          </Button>
        </form>
      )}
    </Card>
  )
}
