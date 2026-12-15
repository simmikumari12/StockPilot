'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/shared/primitives'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function AuthMessage({ message, error }: { message?: string; error?: string }) {
  if (!message && !error) return null
  return <p role={error ? 'alert' : 'status'} className={error ? 'text-sm text-critical' : 'text-sm text-emerald-700'}>{error ?? message}</p>
}

export function LoginForm() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [show, setShow] = useState(false); const [pending, setPending] = useState(false); const [error, setError] = useState('');
  async function submit(e: React.FormEvent) { e.preventDefault(); setPending(true); setError(''); try { const { error: authError } = await createClient().auth.signInWithPassword({ email, password }); if (authError) throw authError; window.location.assign('/'); } catch { setError('We could not sign you in. Check your email and password and try again.'); } finally { setPending(false) } }
  async function google() { setPending(true); setError(''); try { const { error: authError } = await createClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback?next=/onboarding` } }); if (authError) throw authError; } catch { setError('Google sign-in is not available until it is enabled in Supabase.'); setPending(false) } }
  return <Card className="p-6 sm:p-8"><div className="mb-6"><h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1><p className="mt-1 text-sm text-muted-foreground">Sign in to your StockPilot workspace.</p></div><form onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></div><div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="password">Password</Label><Link className="text-xs text-primary hover:underline" href="/forgot-password">Forgot password?</Link></div><div className="relative"><Input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className="pr-10" /><button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(v => !v)} className="absolute inset-y-0 right-2 text-muted-foreground">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></div><AuthMessage error={error} /><Button className="w-full" disabled={pending || !isSupabaseConfigured()}>{pending && <Loader2 className="size-4 animate-spin" />}Sign in</Button></form>{isSupabaseConfigured() && <><div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div><Button type="button" variant="outline" className="w-full" disabled={pending} onClick={google}>Continue with Google</Button></>}<p className="mt-6 text-center text-sm text-muted-foreground">New to StockPilot? <Link className="font-medium text-primary hover:underline" href="/signup">Create an account</Link></p></Card>
}

export function SignupForm() {
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [pending, setPending] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  async function submit(e: React.FormEvent) { e.preventDefault(); setPending(true); setError(''); setMessage(''); if (password.length < 8) { setError('Use at least 8 characters for your password.'); setPending(false); return } try { const { data, error: authError } = await createClient().auth.signUp({ email, password, options: { data: { display_name: name } } }); if (authError) throw authError; if (data.session) window.location.assign('/onboarding'); else setMessage('Check your email to verify your account, then return to sign in.'); } catch { setError('We could not create your account. Please check the details and try again.'); } finally { setPending(false) } }
  return <Card className="p-6 sm:p-8"><div className="mb-6"><h1 className="text-2xl font-semibold tracking-tight">Create your workspace</h1><p className="mt-1 text-sm text-muted-foreground">Start managing inventory with StockPilot.</p></div><form onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="name">Your name</Label><Input id="name" required minLength={2} value={name} onChange={e => setName(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="signup-email">Email</Label><Input id="signup-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="signup-password">Password</Label><Input id="signup-password" type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} /></div><AuthMessage message={message} error={error} /><Button className="w-full" disabled={pending || !isSupabaseConfigured()}>{pending && <Loader2 className="size-4 animate-spin" />}Create account</Button></form><p className="mt-6 text-center text-sm text-muted-foreground">Already have an account? <Link className="font-medium text-primary hover:underline" href="/login">Sign in</Link></p></Card>
}
