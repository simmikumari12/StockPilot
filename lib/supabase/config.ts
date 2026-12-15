export type DataMode = 'local' | 'supabase'

const dataMode = process.env.NEXT_PUBLIC_DATA_MODE === 'supabase' ? 'supabase' : 'local'

export const supabaseConfig = {
  mode: dataMode as DataMode,
  url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
}

export function isSupabaseConfigured() {
  return Boolean(supabaseConfig.url && supabaseConfig.publishableKey)
}

export function isCloudMode() {
  return supabaseConfig.mode === 'supabase'
}

export function assertSupabaseConfigured() {
  if (!isSupabaseConfigured()) throw new Error('Supabase is not configured for this environment.')
}
