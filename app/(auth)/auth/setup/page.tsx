import { redirect } from 'next/navigation'
import { AccountSecurity } from '@/components/settings/account-security'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { needsPasswordSetup } from '@/lib/auth/setup'

export default async function Setup() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  if (!needsPasswordSetup(user)) redirect('/')
  return <AccountSecurity setupUserId={user.id} />
}
