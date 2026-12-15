'use client'
import { useState, useRef, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Mic, CheckCircle2 } from 'lucide-react'
import { Logo } from '@/components/shared/logo'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/app-store'
import { extractItems, DEMO_PHRASES } from '@/lib/services/extraction'
import type { ExtractedItem, StockReport } from '@/types'
import { isCloudMode } from '@/lib/supabase/config'

export default function Report() {
  const { id } = useParams()
  if (isCloudMode()) return <CloudReport token={String(id)} />
  const s = useAppStore(),
    p = s.properties.find((v) => v.id === id)
  const [text, setText] = useState(''),
    [error, warn] = useState(''),
    [voice, setVoice] = useState(false)
  const [listening, listen] = useState(false),
    [items, edit] = useState<ExtractedItem[]>([])
  const [done, finish] = useState<StockReport>()
  const mic = useRef<any>(null)
  useEffect(() => () => mic.current?.abort(), [])
  if (!s.ready) return <p>Loading property…</p>
  if (!p) return <Link href="/properties">Unknown property · Choose another</Link>
  function speak() {
    if (listening) {
      mic.current.stop()
      return
    }
    const Engine = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!Engine) return warn('Speech unavailable here. Type your report or use the example.')
    const r = (mic.current = new Engine())
    r.lang = 'en-US'
    r.interimResults = true
    r.onresult = (e: any) => {
      setText(e.results[0][0].transcript)
      setVoice(true)
    }
    r.onend = () => listen(false)
    r.onerror = () => {
      warn('Could not hear you. Check microphone access or type below.')
      listen(false)
    }
    warn('')
    listen(true)
    r.start()
  }
  const update = (i: number, patch: Partial<ExtractedItem>) =>
    edit(items.map((v, j) => (i === j ? { ...v, ...patch } : v)))
  const valid =
    items.every(
      (v) =>
        v.productId &&
        v.kind !== 'unknown' &&
        v.quantity !== null &&
        Number.isSafeInteger(v.quantity) &&
        v.quantity >= (v.kind === 'requested' ? 1 : 0),
    ) && new Set(items.map((v) => v.productId)).size === items.length
  return (
    <main className="mx-auto max-w-lg space-y-5 p-5 pb-16">
      <Logo />
      <div className="controls">
        <img src={p.image} alt="" loading="eager" className="size-14 rounded-xl object-cover" />
        <div>
          <strong>{p.name}</strong>
          <p className="caption">
            {p.neighborhood} · {p.id}
          </p>
        </div>
      </div>
      {done ? (
        <section className="panel">
          <CheckCircle2 className="size-10 text-primary" />
          <h1 className="headline">Report submitted</h1>
          <p>
            {done.id} · {new Date(done.createdAt).toLocaleString()}
          </p>
          <p>
            {done.items.length} items reported · {done.restockRequestIds.length} restock request{done.restockRequestIds.length===1?'':'s'}
          </p>
          <Link className="action" href="/restocking">
            Review restocking
          </Link>
        </section>
      ) : items.length ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!valid) return
            const data = new FormData(e.currentTarget)
            const result = s.submitReport({
              propertyId: p.id,
              submittedBy: String(data.get('staff') || 'Housekeeping'),
              notes: String(data.get('notes')),
              method: text ? (voice ? 'voice' : 'typed') : 'manual',
              transcript: text,
              items,
            })
            finish(result.report)
          }}
        >
          <h1 className="headline">Review your counts</h1>
          <p className="caption">{text}</p>
          {items.map((v, i) => (
            <div className="panel" key={v.id}>
              <div className="controls">
                <select
                  className="field flex-1"
                  aria-label="Product"
                  value={v.productId || ''}
                  onChange={(e) => {
                    const a = s.products.find((b) => b.id === e.target.value)
                    if (a) update(i, { productId: a.id, name: a.name, unit: a.unitPlural })
                  }}
                >
                  <option value="" disabled>
                    Choose product
                  </option>
                  {s.products.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <button type="button" className="action" onClick={() => edit(items.filter((x) => x !== v))}>
                  Remove
                </button>
              </div>
              <div className="controls">
                <select
                  className="field"
                  aria-label="Meaning"
                  value={v.kind}
                  onChange={(e) =>
                    update(i, {
                      kind: e.target.value as ExtractedItem['kind'],
                      quantity: e.target.value === 'out' ? 0 : null,
                    })
                  }
                >
                  <option disabled value="unknown">
                    Choose meaning
                  </option>
                  <option value="remaining">Remaining</option>
                  <option value="requested">Requested</option>
                  <option value="out">Out of stock</option>
                </select>
                <input
                  aria-label="Count"
                  type="number"
                  min="0"
                  className="field w-20"
                  disabled={v.kind === 'out'}
                  value={v.quantity ?? ''}
                  onChange={(e) => update(i, { quantity: e.target.value ? +e.target.value : null })}
                />
                {v.unit}
              </div>
            </div>
          ))}
          <button type="button" className="action" onClick={() => edit([...items, blank()])}>
            + Add item
          </button>
          <input className="field w-full" name="staff" placeholder="Your name (optional)" />
          <input name="notes" className="field w-full" placeholder="Notes (optional)" />
          {!valid && (
            <p className="caption">
              Select each product once and check the count and meaning. Requests must be positive.
            </p>
          )}
          <Button type="submit" className="w-full h-12" disabled={!valid}>
            Submit inventory report
          </Button>
          <button type="button" className="action" onClick={() => edit([])}>
            Back to report
          </button>
        </form>
      ) : (
        <>
          <h1 className="headline">What needs restocking?</h1>
          <section className="panel text-center">
            <button
              onClick={speak}
              className="mx-auto my-5 block rounded-full bg-primary p-6 text-primary-foreground shadow-lg"
            >
              <Mic className={listening ? 'size-9 animate-pulse' : 'size-9'} />
              <span className="sr-only">Microphone</span>
            </button>
            <p>{listening ? 'Listening · Tap to stop' : 'Tap to speak'}</p>
            <textarea
              className="field w-full"
              rows={4}
              placeholder="Or type here, e.g. two towels left"
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setVoice(false)
              }}
            />
            <button
              className="action"
              onClick={() => {
                setText(DEMO_PHRASES[0])
                setVoice(false)
                warn('')
              }}
            >
              Use example report
            </button>
            <p role="status">{error}</p>
            <Button
              className="w-full h-12"
              disabled={listening || !text.trim()}
              onClick={() => {
                const found = extractItems(text, s.products)
                edit(found)
                warn(found.length ? '' : 'No products recognized. Add an item manually.')
              }}
            >
              Review items
            </Button>
            <button
              className="action"
              disabled={listening}
              onClick={() => {
                setText('')
                edit([blank()])
              }}
            >
              Enter counts manually
            </button>
          </section>
        </>
      )}
      <p className="caption">
        Synthetic demo ·{' '}
        {process.env.NEXT_PUBLIC_SHARED_DEMO === '1' ? 'Shared workspace' : 'Changes stay in this browser'}.
        Voice may use your browser’s speech service.
      </p>
    </main>
  )
}

function CloudReport({ token }: { token: string }) {
  const [context, setContext] = useState<any>(null)
  const [text, setText] = useState('')
  const [items, setItems] = useState<ExtractedItem[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { fetch(`/api/public/report/${encodeURIComponent(token)}`).then(async (r) => { const data = await r.json(); if (!r.ok) throw new Error(data.error); setContext(data) }).catch(() => setError('This reporting link is invalid, expired, or revoked.')) }, [token])
  if (error) return <main className="mx-auto max-w-lg p-5"><Logo /><section className="panel mt-8"><h1 className="headline">Reporting link unavailable</h1><p>{error}</p></section></main>
  if (!context) return <main className="mx-auto max-w-lg p-5"><Logo /><p className="mt-8">Loading secure reporting workspace…</p></main>
  const products = (context.products ?? []).map((p: any) => ({ id: p.id, name: p.name, unit: p.unit, unitPlural: p.unit_plural, aliases: p.aliases ?? [] }))
  const valid = items.length > 0 && items.every((item) => item.productId && item.kind !== 'unknown' && item.quantity !== null && Number.isSafeInteger(item.quantity) && item.quantity >= 0)
  async function submit() { if (!valid) return; setError(''); const response = await fetch(`/api/public/report/${encodeURIComponent(token)}`, { method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': crypto.randomUUID() }, body: JSON.stringify({ method: 'typed', transcript: text, items }) }); if (!response.ok) { setError('This report could not be submitted. Please try again.'); return } setSubmitted(true) }
  if (submitted) return <main className="mx-auto max-w-lg space-y-5 p-5 pb-16"><Logo /><section className="panel"><CheckCircle2 className="size-10 text-primary" /><h1 className="headline">Report submitted</h1><p>Your manager will see the updated counts shortly.</p></section></main>
  return <main className="mx-auto max-w-lg space-y-5 p-5 pb-16"><Logo /><div className="controls"><img src={context.property.image_url ?? '/placeholder.jpg'} alt="" className="size-14 rounded-xl object-cover" /><div><strong>{context.property.name}</strong><p className="caption">{context.property.neighborhood} · {context.property.code}</p></div></div><h1 className="headline">What needs restocking?</h1><section className="panel space-y-4"><textarea className="field w-full" rows={4} placeholder="Type what is remaining or needs replenishing" value={text} onChange={e => setText(e.target.value)} /><button className="action" type="button" onClick={() => setItems(extractItems(text, products as any))}>Review items</button>{items.map((item, index) => <div key={item.id} className="controls"><select className="field flex-1" value={item.productId ?? ''} onChange={e => { const product = products.find((p: any) => p.id === e.target.value); setItems(items.map((current, i) => i === index ? { ...current, productId: product.id, name: product.name, unit: product.unitPlural } : current)) }}><option value="" disabled>Choose product</option>{products.map((product: any) => <option key={product.id} value={product.id}>{product.name}</option>)}</select><input className="field w-20" type="number" min="0" value={item.quantity ?? ''} onChange={e => setItems(items.map((current, i) => i === index ? { ...current, quantity: e.target.value ? Number(e.target.value) : null } : current))} /></div>)}{error && <p role="alert" className="text-sm text-critical">{error}</p>}<Button className="w-full" disabled={!valid} onClick={submit}>Submit report</Button></section><p className="caption">Secure property-scoped reporting · No management account required.</p></main>
}
function blank(): ExtractedItem {
  return {
    id: String(Date.now()),
    productId: null,
    name: '',
    kind: 'remaining',
    quantity: null,
    unit: '',
    confidence: 1,
  }
}
