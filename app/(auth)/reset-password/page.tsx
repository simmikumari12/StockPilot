'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/shared/primitives'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
export default function ResetPasswordPage(){const router=useRouter();const [password,setPassword]=useState('');const [pending,setPending]=useState(false);const [error,setError]=useState('');async function submit(e:React.FormEvent){e.preventDefault();if(password.length<8){setError('Use at least 8 characters.');return}setPending(true);try{const {error:authError}=await createClient().auth.updateUser({password});if(authError)throw authError;router.push('/')}catch{setError('This recovery link is invalid or expired. Request a new one.')}finally{setPending(false)}}return <Card className="p-6 sm:p-8"><h1 className="text-2xl font-semibold">Choose a new password</h1><form onSubmit={submit} className="mt-6 space-y-4"><div className="space-y-2"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></div>{error&&<p role="alert" className="text-sm text-critical">{error}</p>}<Button className="w-full" disabled={pending}>Update password</Button></form></Card>}
