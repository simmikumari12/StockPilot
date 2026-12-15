'use client'

import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { assertSupabaseConfigured, supabaseConfig } from './config'

let client: SupabaseClient<Database> | undefined

export function createClient() {
  assertSupabaseConfigured()
  client ??= createBrowserClient<Database>(supabaseConfig.url, supabaseConfig.publishableKey)
  return client
}
