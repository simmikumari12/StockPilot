import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { supabaseConfig } from '@/lib/supabase/config'
export async function GET(request: Request) { const url = new URL(request.url); const code = url.searchParams.get('code'); const next = url.searchParams.get('next') || '/'; if (!code) return NextResponse.redirect(new URL('/login?error=oauth_callback', supabaseConfig.appUrl)); const supabase = await createServerSupabaseClient(); const { error } = await supabase.auth.exchangeCodeForSession(code); if (error) return NextResponse.redirect(new URL('/login?error=oauth_callback', supabaseConfig.appUrl)); return NextResponse.redirect(new URL(next, supabaseConfig.appUrl)); }
