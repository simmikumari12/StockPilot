import { randomBytes, createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { supabaseConfig } from '@/lib/supabase/config'
import { z } from 'zod'

const schema = z.object({ propertyId: z.string().min(1), expiresInDays: z.number().int().min(1).max(365).optional() })

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json()); const supabase = await createServerSupabaseClient() as any; const { data: { user } } = await supabase.auth.getUser(); if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    const { data: property, error: propertyError } = await supabase.from('properties').select('id, code, name, organization_id').eq('id', body.propertyId).single(); if (propertyError || !property) return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    const { data: membership } = await supabase.from('organization_members').select('role').eq('organization_id', property.organization_id).eq('user_id', user.id).maybeSingle(); if (!membership || !['owner','admin','operations_manager'].includes(membership.role)) return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
    const token = randomBytes(32).toString('base64url'); const tokenHash = createHash('sha256').update(token).digest('hex'); const expiresAt = body.expiresInDays ? new Date(Date.now() + body.expiresInDays * 86_400_000).toISOString() : null
    const { error } = await supabase.from('property_qr_tokens').insert({ organization_id: property.organization_id, property_id: property.id, token_hash: tokenHash, expires_at: expiresAt }); if (error) return NextResponse.json({ error: 'Could not create reporting token' }, { status: 500 })
    return NextResponse.json({ token, url: `${supabaseConfig.appUrl}/report/${token}`, property: { id: property.id, code: property.code, name: property.name } })
  } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }) }
}
