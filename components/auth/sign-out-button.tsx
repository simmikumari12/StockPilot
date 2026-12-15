'use client'

import { useState } from 'react'
import { LogOut, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { signOutCurrentUser } from '@/lib/auth/logout'

export function SignOutButton() {
  const [pending, setPending] = useState(false)
  return <Button type="button" variant="ghost" size="sm" className="text-muted-foreground hover:text-critical" disabled={pending} onClick={async () => { setPending(true); try { await signOutCurrentUser() } catch { setPending(false) } }}>
    {pending ? <Loader2 className="animate-spin" /> : <LogOut />}
    Sign out
  </Button>
}
