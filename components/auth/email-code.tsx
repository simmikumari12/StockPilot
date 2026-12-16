'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function EmailCode({ email, signup = false }: { email: string; signup?: boolean }) {
  const [target, to] = useState(signup ? email : ''),
    [code, set] = useState(''),
    [pending, busy] = useState(false),
    [message, show] = useState(''),
    [wait, tick] = useState(signup ? 60 : 0)
  useEffect(() => {
    if (wait) {
      const t = setTimeout(() => tick(wait - 1), 1000)
      return () => clearTimeout(t)
    }
  }, [wait])

  async function send() {
    if (pending || wait) return
    if (!/^\S+@\S+\.\S+$/.test(email)) return show('Enter your email address above first.')
    busy(true)
    show('')
    try {
      const { error } = signup
        ? await createClient().auth.resend({
            type: 'signup',
            email,
            options: { emailRedirectTo: window.location.origin + '/auth/callback' },
          })
        : await createClient().auth.signInWithOtp({
            email,
            options: { shouldCreateUser: false, emailRedirectTo: window.location.origin + '/auth/callback' },
          })
      if (error && error.status !== 400 && error.status !== 422) throw error
      to(email)
      tick(60)
      set('')
      show('If eligible, check your email for a code or open the sign-in link in this browser.')
    } catch {
      show('Email sign-in unavailable. Please wait and try again.')
    } finally {
      busy(false)
    }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault()
    if (pending) return
    busy(true)
    try {
      const { error, data } = await createClient().auth.verifyOtp({
        email: target,
        token: code,
        type: 'email',
      })
      if (error || !data.session) throw error
      window.location.replace('/')
    } catch {
      show('Code invalid or expired. Check your latest email.')
    } finally {
      busy(false)
    }
  }
  return (
    <section className="mt-3 space-y-3">
      {target === email && target && (
        <form className="space-y-3" onSubmit={verify}>
          <label className="text-sm">
            Email code
            <Input
              autoComplete="one-time-code"
              inputMode="numeric"
              required
              maxLength={10}
              pattern="[0-9]{6,10}"
              value={code}
              onChange={(e) => set(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <Button type="submit" className="w-full" disabled={pending}>
            Verify code
          </Button>
        </form>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <form
        id="request-code"
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
      >
        <Button type="submit" variant="outline" className="w-full" disabled={pending || wait > 0}>
          {wait
            ? 'Resend in ' + wait + 's'
            : target === email && target
              ? 'Resend code'
              : 'Email me a sign-in code'}
        </Button>
      </form>
    </section>
  )
}
