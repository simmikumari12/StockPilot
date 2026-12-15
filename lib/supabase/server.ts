import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { assertSupabaseConfigured, supabaseConfig } from './config'

export async function createServerSupabaseClient(): Promise<SupabaseClient<Database>> {
  assertSupabaseConfigured()
  const cookieStore = await cookies()
  return createServerClient<Database>(supabaseConfig.url, supabaseConfig.publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Server Components cannot always write cookies; proxy refreshes the session.
        }
      },
    },
  })
}
