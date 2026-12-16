import { needsPasswordSetup } from '@/lib/auth/setup'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

function safeNext(value: string | null) {
  if (!value || !['/', '/reset-password', '/onboarding'].includes(value)) return null
  return value
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const destination = safeNext(url.searchParams.get('next'))
  const failure = new URL('/login', url.origin)
  failure.searchParams.set('error', 'oauth_callback')
  const code = url.searchParams.get('code')
  if (!code) return redirectLocal(failure.pathname + failure.search)
  try {
    const supabase = await createServerSupabaseClient()
    const { data: exchange, error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) return redirectLocal(failure.pathname + failure.search)
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()
    if (userError || !user) return redirectLocal(failure.pathname + failure.search)
    if (destination === '/reset-password') return redirectLocal(destination)
    if (exchange.session?.provider_token && needsPasswordSetup(user)) return redirectLocal('/auth/setup')
    const { data: memberships, error: membershipError } = await supabase
      .from('organization_members')
      .select('organization_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1)
    if (membershipError) return redirectLocal(failure.pathname + failure.search)
    const target = memberships?.length
      ? destination && destination !== '/onboarding'
        ? destination
        : '/'
      : '/onboarding'
    return redirectLocal(target)
  } catch {
    return redirectLocal(failure.pathname + failure.search)
  }
}

// Keep the browser on its original cookie host even when Next normalizes loopback URLs.
function redirectLocal(path: string) {
  return new NextResponse(null, { status: 303, headers: { Location: path, 'Cache-Control': 'no-store' } })
}
