'use client'

import { EmailCode } from './email-code'
const codesEnabled = process.env.NEXT_PUBLIC_ENABLE_EMAIL_OTP !== 'false' && isSupabaseConfigured()
const googleEnabled = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === 'true' && isSupabaseConfigured()
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/shared/primitives'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function AuthMessage({ message, error }: { message?: string; error?: string }) {
  if (!message && !error) return null
  return (
    <p
      role={error ? 'alert' : 'status'}
      className={error ? 'text-sm text-critical' : 'text-sm text-emerald-700'}
    >
      {error || message}
    </p>
  )
}

function authErrorMessage(error: { code?: string; message?: string }, action: 'login' | 'signup' | 'google') {
  if (error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit')
    return 'Too many attempts. Please wait before retrying.'
  if (error.code === 'invalid_credentials')
    return 'Sign-in failed. If you joined through Google, continue with Google and set a password under Settings.'
  if (action === 'google') return 'Google sign-in is unavailable right now. Please try again later.'
  if (error.code === 'email_not_confirmed') return 'Please verify your email address before signing in.'
  if (error.code === 'invalid_credentials' || error.code === 'invalid_grant')
    return 'We could not sign you in. Check your email and password and try again.'
  if (action === 'signup' && error.code === 'user_already_exists')
    return 'We could not create the account. Check your details or try signing in instead.'
  return action === 'signup'
    ? 'We could not create your account. Please check the details and try again.'
    : 'We could not sign you in. Check your email and password and try again.'
}

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [useCode, chooseCode] = useState(codesEnabled)
  const [message, setMessage] = useState('')
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('error') === 'oauth_callback')
      setError('Google sign-in was cancelled or could not be completed. Please try again.')
    if (params.get('message') === 'password_updated')
      setMessage('Password updated. Sign in with your new password.')
  }, [])
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    try {
      const { error: authError } = await createClient().auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (authError) throw authError
      window.location.assign('/')
    } catch (caught) {
      setError(authErrorMessage(caught as { code?: string; message?: string }, 'login'))
    } finally {
      setPending(false)
    }
  }
  async function google() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const { error: authError } = await createClient().auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { prompt: 'select_account' },
        },
      })
      if (authError) throw authError
    } catch (caught) {
      setError(authErrorMessage(caught as { code?: string; message?: string }, 'google'))
      setPending(false)
    }
  }
  return (
    <Card className="p-6 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign in to your StockPilot workspace.</p>
      </div>
      {codesEnabled && (
        <div className="mb-5 flex gap-1 rounded-lg bg-muted p-1">
          {['Email code', 'Password'].map((item, index) => (
            <button
              key={item}
              type="button"
              className="flex-1 rounded-md py-2 text-sm font-medium aria-pressed:bg-card aria-pressed:shadow-sm"
              aria-pressed={useCode === (index === 0)}
              disabled={pending}
              onClick={() => {
                chooseCode(index === 0)
                setError('')
                setPassword('')
                setShow(false)
              }}
            >
              {item}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            form={useCode ? 'request-code' : 'password-login'}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <AuthMessage message={message} error={error} />
        {useCode ? (
          <EmailCode email={email.trim()} />
        ) : (
          <form id="password-login" onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link className="text-xs text-primary hover:underline" href="/forgot-password">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  aria-label={show ? 'Hide password' : 'Show password'}
                  onClick={() => setShow((value) => !value)}
                  className="absolute inset-y-0 right-2 text-muted-foreground"
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={pending || !isSupabaseConfigured()}>
              {pending && <Loader2 className="size-4 animate-spin" />}Sign in
            </Button>
          </form>
        )}
      </div>
      {googleEnabled && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button type="button" variant="outline" className="w-full" disabled={pending} onClick={google}>
            Continue with Google
          </Button>
        </>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to StockPilot?{' '}
        <Link className="font-medium text-primary hover:underline" href="/signup">
          Create an account
        </Link>
      </p>
    </Card>
  )
}

export function SignupForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    setMessage('')
    const trimmedName = name.trim()
    const trimmedEmail = email.trim()
    if (trimmedName.length < 2) {
      setError('Enter your name.')
      setPending(false)
      return
    }
    if (password.length < 8) {
      setError('Use at least 8 characters for your password.')
      setPending(false)
      return
    }
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
      setError('Use at least one uppercase letter, one lowercase letter, and one number.')
      setPending(false)
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      setPending(false)
      return
    }
    try {
      const { data, error: authError } = await createClient().auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: window.location.origin + '/auth/callback',
          data: { display_name: trimmedName, stockpilot_password_set: true },
        },
      })
      if (authError) throw authError
      if (data.session) window.location.assign('/')
      else {
        setEmail(trimmedEmail)
        setPassword('')
        setConfirm('')
        setShow(false)
        setMessage(
          'Check your email to verify a new account. If you already joined, sign in with Google or request a sign-in code instead.',
        )
      }
    } catch (caught) {
      setError(authErrorMessage(caught as { code?: string; message?: string }, 'signup'))
    } finally {
      setPending(false)
    }
  }
  async function google() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const { error: authError } = await createClient().auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { prompt: 'select_account' },
        },
      })
      if (authError) throw authError
    } catch (caught) {
      setError(authErrorMessage(caught as { code?: string; message?: string }, 'google'))
      setPending(false)
    }
  }
  if (message)
    return (
      <Card className="space-y-4 p-6 sm:p-8">
        <h1 className="text-2xl font-semibold">Check your inbox</h1>
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
        <EmailCode email={email} signup />
        <Link className="block text-center text-sm text-primary" href="/login">
          Return to sign in
        </Link>
      </Card>
    )
  return (
    <Card className="p-6 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Set up your StockPilot account first. You’ll create a workspace next.
        </p>
      </div>
      {googleEnabled && (
        <>
          <Button
            type="button"
            variant="outline"
            className="mb-5 w-full"
            disabled={pending || !isSupabaseConfigured()}
            onClick={google}
          >
            {pending && <Loader2 className="size-4 animate-spin" />}Continue with Google
          </Button>
          <div className="mb-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Your name</Label>
          <Input
            id="name"
            autoComplete="name"
            required
            minLength={2}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="signup-email">Email</Label>
          <Input
            id="signup-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="signup-password">Password</Label>
          <div className="relative">
            <Input
              id="signup-password"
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
              aria-label={show ? 'Hide password' : 'Show password'}
              onClick={() => setShow((value) => !value)}
              className="absolute inset-y-0 right-2 text-muted-foreground"
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            At least 8 characters, including uppercase, lowercase, and a number.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="signup-confirm">Confirm password</Label>
          <Input
            id="signup-confirm"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />
        </div>
        <AuthMessage message={message} error={error} />
        <Button type="submit" className="w-full" disabled={pending || !isSupabaseConfigured()}>
          {pending && <Loader2 className="size-4 animate-spin" />}Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link className="font-medium text-primary hover:underline" href="/login">
          Sign in
        </Link>
      </p>
    </Card>
  )
}
