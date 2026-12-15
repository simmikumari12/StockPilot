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
  const { data: { user } } = await supabase.auth.getUser()
  const isAuthRoute = request.nextUrl.pathname.startsWith('/login') || request.nextUrl.pathname.startsWith('/signup') || request.nextUrl.pathname.startsWith('/forgot-password') || request.nextUrl.pathname.startsWith('/reset-password') || request.nextUrl.pathname.startsWith('/auth/')
  const isProtectedRoute = request.nextUrl.pathname === '/' || request.nextUrl.pathname.startsWith('/dashboard') || request.nextUrl.pathname.startsWith('/properties') || request.nextUrl.pathname.startsWith('/inventory') || request.nextUrl.pathname.startsWith('/reports') || request.nextUrl.pathname.startsWith('/restocking') || request.nextUrl.pathname.startsWith('/forecasting') || request.nextUrl.pathname.startsWith('/analytics') || request.nextUrl.pathname.startsWith('/assistant') || request.nextUrl.pathname.startsWith('/suppliers') || request.nextUrl.pathname.startsWith('/team') || request.nextUrl.pathname.startsWith('/activity') || request.nextUrl.pathname.startsWith('/settings') || request.nextUrl.pathname.startsWith('/onboarding')
  if (!user && isProtectedRoute) return NextResponse.redirect(new URL('/login', request.url))
  if (user && isAuthRoute && !request.nextUrl.pathname.startsWith('/auth/')) return NextResponse.redirect(new URL('/', request.url))
  return response
}
