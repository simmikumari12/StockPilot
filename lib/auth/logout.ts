'use client'

import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/store/app-store'

export async function signOutCurrentUser(scope: 'local' | 'global' = 'local') {
  const { error } = await createClient().auth.signOut({ scope })
  if (error) throw error
  useAppStore.getState().clearWorkspace()
  window.location.replace('/login')
}
