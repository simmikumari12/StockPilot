import { readFileSync, existsSync, writeFileSync, renameSync } from 'node:fs'
import { generateSeed } from '@/lib/mock-data/seed'
import { isCloudMode } from '@/lib/supabase/config'
const file = '.stockpilot.json'
function snapshot() {
  if (!existsSync(file)) {
    const { products, suppliers, ...state } = generateSeed(Date.now())
    save({ state, version: 0 }, 1)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
function save(data: unknown, revision: number) {
  writeFileSync(file + '.tmp', JSON.stringify({ revision, data }))
  renameSync(file + '.tmp', file)
}
const enabled = () => process.env.NEXT_PUBLIC_SHARED_DEMO === '1' && !isCloudMode()
export function GET(req: Request) {
  if (!enabled()) return new Response(null, { status: 404 })
  const current = snapshot()
  return req.headers.get('x-revision') === String(current.revision)
    ? new Response(null, { status: 204 })
    : Response.json(current)
}
export async function PUT(req: Request) {
  if (!enabled() || req.headers.get('content-type') !== 'application/json')
    return new Response(null, { status: 403 })
  const { revision, data } = await req.json()
  if (!data?.state || !Array.isArray(data.state.inventory)) return new Response(null, { status: 400 })
  if (snapshot().revision !== revision) return new Response(null, { status: 409 })
  save(data, revision + 1)
  return Response.json({ revision: revision + 1 })
}
