import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isCloudMode, supabaseConfig } from './config'

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })
  if (!isCloudMode() || !supabaseConfig.url || !supabaseConfig.publishableKey) return response

  const supabase = createServerClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })
  const {
    data: { user },
  } = await supabase.auth.getUser()
  function redirect(path: string) {
    const next = NextResponse.redirect(new URL(path, request.url))
    response.cookies.getAll().forEach((cookie) => next.cookies.set(cookie))
    return next
  }
  const isAuthRoute =
    request.nextUrl.pathname.startsWith('/login') ||
    request.nextUrl.pathname.startsWith('/signup') ||
    request.nextUrl.pathname.startsWith('/forgot-password') ||
    request.nextUrl.pathname.startsWith('/reset-password') ||
    request.nextUrl.pathname.startsWith('/auth/')
  const isRecoveryRoute = request.nextUrl.pathname.startsWith('/reset-password')
  const isProtectedRoute =
    request.nextUrl.pathname === '/' ||
    request.nextUrl.pathname.startsWith('/anomalies') ||
    request.nextUrl.pathname.startsWith('/dashboard') ||
    request.nextUrl.pathname.startsWith('/properties') ||
    request.nextUrl.pathname.startsWith('/inventory') ||
    request.nextUrl.pathname.startsWith('/reports') ||
    request.nextUrl.pathname.startsWith('/restocking') ||
    request.nextUrl.pathname.startsWith('/forecasting') ||
    request.nextUrl.pathname.startsWith('/analytics') ||
    request.nextUrl.pathname.startsWith('/assistant') ||
    request.nextUrl.pathname.startsWith('/suppliers') ||
    request.nextUrl.pathname.startsWith('/team') ||
    request.nextUrl.pathname.startsWith('/activity') ||
    request.nextUrl.pathname.startsWith('/settings') ||
    request.nextUrl.pathname.startsWith('/onboarding')
  const membershipState = async () => {
    if (!user) return false
    const { data, error } = await supabase
      .from('organization_members')
      .select('organization_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1)
    return error ? null : Boolean(data?.length)
  }
  if (!user && isProtectedRoute) return redirect('/login')
  if (user && isAuthRoute && !isRecoveryRoute && !request.nextUrl.pathname.startsWith('/auth/')) {
    const hasMembership = await membershipState()
    if (hasMembership === false) return redirect('/onboarding')
    if (hasMembership === true) return redirect('/')
  }
  if (user && isProtectedRoute) {
    const hasMembership = await membershipState()
    if (request.nextUrl.pathname.startsWith('/onboarding') && hasMembership === true) return redirect('/')
    if (!request.nextUrl.pathname.startsWith('/onboarding') && hasMembership === false)
      return redirect('/onboarding')
  }
  return response
}
