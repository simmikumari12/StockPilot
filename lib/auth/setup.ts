import type { User } from '@supabase/supabase-js'

// UX hint only. Never grant access based on editable user metadata.
export function needsPasswordSetup(user: User) {
  return (
    user.identities?.some((i) => i.provider === 'google') &&
    !user.identities.some((i) => i.provider === 'email') &&
    user.user_metadata?.stockpilot_password_set !== true
  )
}
