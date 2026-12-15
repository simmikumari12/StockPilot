'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function EmailCode({ email }: { email: string }) {
  const [target, to] = useState(''),
    [code, set] = useState(''),
    [pending, busy] = useState(false),
    [message, show] = useState(''),
    [wait, tick] = useState(0)
  useEffect(() => {
    if (wait) {
      const t = setTimeout(() => tick(wait - 1), 1000)
      return () => clearTimeout(t)
    }
  }, [wait])
  if (process.env.NEXT_PUBLIC_ENABLE_EMAIL_OTP !== 'true') return null
  async function send() {
    if (pending || wait) return
    if (!/^\S+@\S+\.\S+$/.test(email)) return show('Enter your email address above first.')
    busy(true)
    show('')
    try {
      const { error } = await createClient().auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false },
      })
      if (error && error.status !== 400 && error.status !== 422) throw error
      to(email)
      tick(60)
      set('')
      show('If your account is eligible, check your inbox for the code.')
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
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={send}
        disabled={pending || wait > 0}
      >
        {wait
          ? 'Resend in ' + wait + 's'
          : target === email && target
            ? 'Resend code'
            : 'Email me a sign-in code'}
      </Button>
    </section>
  )
}
