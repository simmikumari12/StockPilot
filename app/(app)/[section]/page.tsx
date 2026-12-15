'use client'
import { useParams, useSearchParams, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import { useAppStore } from '@/store/app-store'
import { titleForPath } from '@/components/shared/nav-config'
import { StatusPill, PageHeader, RequestStatusPill, Initials } from '@/components/shared/primitives'
import { QrDialog } from '@/components/properties/qr-dialog'
import { Button } from '@/components/ui/button'
import { Forecast } from '@/components/forecast'
import { stockStatus, daysRemaining, requestTotal, suggestedOrder } from '@/lib/services/metrics'
import { buildResponse, SUGGESTED_PROMPTS } from '@/lib/services/assistant'
import { downloadFile, toCsv } from '@/lib/utils/csv'
import { formatCurrency, formatDateTime } from '@/lib/utils/format'
import { toast } from 'sonner'
import type { Product } from '@/types'
import { AccountSecurity } from '@/components/settings/account-security'

const MISSING_PRODUCT: Product = { id: '', name: 'Unknown product', sku: '—', category: 'Maintenance', group: 'Maintenance', unit: 'unit', unitPlural: 'units', unitCost: 0, supplierId: '', aliases: [] }

const PAGE_DESCRIPTIONS: Record<string, string> = {
  assistant: 'Ask questions about stock, risk, and replenishment across the portfolio.',
  inventory: 'Track counts, thresholds, and days of supply across every property.',
  reports: 'Review the latest staff-submitted inventory counts and follow-up requests.',
  restocking: 'Move replenishment requests from review to delivery in one queue.',
  forecasting: 'Model demand and replenishment timing before stock becomes a problem.',
  analytics: 'See spend and consumption trends across the portfolio.',
  anomalies: 'Review unusual usage patterns and decide what needs attention.',
  suppliers: 'Keep lead times, contacts, and fulfillment partners in view.',
  team: 'Manage the people who count, review, and replenish inventory.',
  activity: 'A time-ordered record of inventory and workflow changes.',
  settings: 'Configure the workspace and reset local demo changes when needed.',
  help: 'A quick path through the core StockPilot workflow.',
}
export default function Page() {
  const params = useSearchParams(),
    path = usePathname()
  return <Workspace key={path + params.toString()} />
}
function Workspace() {
  const s = useAppStore(),
    { section, id } = useParams(),
    params = useSearchParams(),
    path = usePathname()
  const [q, search] = useState(params.get('q') || ''),
    [filter, set] = useState(params.get('status') || ''),
    [limit, more] = useState(35),
    [qr, show] = useState(false)
  const [question, ask] = useState(q || SUGGESTED_PROMPTS[0])
  const p = s.properties.find((v) => v.id === id)
  const place = (key?: string) => s.properties.find((v) => v.id === key)?.name || key
  const prod = (key: string) => s.products.find((v) => v.id === key) ?? { ...MISSING_PRODUCT, id: key }
  const matches = (...a: unknown[]) => a.join(' ').toLowerCase().includes(q.trim().toLowerCase())
  const date = (t: string) => formatDateTime(t)
  const title = p?.name || titleForPath(path)?.label || 'Page unavailable'
  const header = (
    <PageHeader
      title={title}
      description={
        p
          ? p.address + ' · ' + Math.round(p.occupancy * 100) + '% occupancy · ' + p.bedrooms + ' bedrooms'
          : PAGE_DESCRIPTIONS[String(section)] || 'Portfolio operations workspace'
      }
    />
  )
  const find = (
    <input
      className="field flex-1"
      aria-label={`Search ${title.toLowerCase()}`}
      placeholder="Search records…"
      value={q}
      onChange={(e) => search(e.target.value)}
    />
  )
  if (section === 'forecasting' || section === 'analytics')
    return (
      <>
        {header}
        <Forecast analytics={section === 'analytics'} />
      </>
    )
  if (section === 'inventory' || p) {
    const rows = s.inventory
      .filter((i) => {
        const a = prod(i.productId),
          status = stockStatus(i)
        return (
          (!p || i.propertyId === p.id) &&
          (!params.get('item') || i.id === params.get('item')) &&
          matches(place(i.propertyId), a.name, a.sku, a.category) &&
          (!filter || (filter === 'attention' ? status !== 'healthy' : status === filter))
        )
      })
      .sort((a, b) => daysRemaining(a) - daysRemaining(b))
    return (
      <>
        {header}
        {p && (
          <section className="panel">
            <img src={p.image} alt="" className="h-48 w-full rounded-lg object-cover" />
            <div className="controls">
              <Button onClick={() => show(true)}>Generate QR code</Button>
              <Link className="action" href={'/report/' + p.id}>
                Open staff report
              </Link>
              <Link className="action" href={'/reports?q=' + encodeURIComponent(p.name)}>
                Report history
              </Link>
            </div>
            <QrDialog property={p} open={qr} onOpenChange={show} />
          </section>
        )}
        <div className="controls">
          {find}
          <select className="field" value={filter} onChange={(e) => set(e.target.value)}>
            <option value="">All stock levels</option>
            {['attention', 'out', 'critical', 'low', 'healthy'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <Button
            variant="outline"
            onClick={() =>
              downloadFile(
                'inventory.csv',
                toCsv(
                  rows.map((i) => ({ ...i, product: prod(i.productId).name, property: place(i.propertyId) })),
                ),
              )
            }
          >
            Export CSV
          </Button>
        </div>
        <section className="panel">
          <strong>{rows.length} inventory records · shortest supply first</strong>
          {rows.slice(0, limit).map((i) => {
            const a = prod(i.productId)
            return (
              <details key={i.id} className="border-t py-3">
                <summary className="cursor-pointer">
                  <span className="inline-flex w-[92%] flex-wrap items-center gap-3">
                    <span className="flex-1 min-w-36">
                      <b>{a.name}</b>
                      <span className="caption block">
                        {place(i.propertyId)} · {a.sku}
                      </span>
                    </span>
                    <span>
                      {i.quantity} {a.unitPlural} · min {i.minThreshold}
                    </span>
                    <StatusPill status={stockStatus(i)} />
                  </span>
                </summary>
                <form
                  key={i.lastUpdated}
                  className="controls bg-muted p-4 mt-3 rounded-xl"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const d = new FormData(e.currentTarget)
                    s.setQuantity(i.id, Number(d.get('qty')), 'Manual count')
                    s.updateThreshold(i.id, Number(d.get('min')))
                    toast.success('Saved')
                  }}
                >
                  <label>
                    Count{' '}
                    <input
                      name="qty"
                      required
                      className="field w-20"
                      type="number"
                      min="0"
                      defaultValue={i.quantity}
                    />
                  </label>
                  <label>
                    Minimum{' '}
                    <input
                      name="min"
                      required
                      className="field w-20"
                      type="number"
                      min="1"
                      defaultValue={i.minThreshold}
                    />
                  </label>
                  <Button type="submit">Save</Button>
                  <span>
                    {daysRemaining(i).toFixed(1)} days left · {formatCurrency(a.unitCost)} each
                  </span>
                  {!!suggestedOrder(i) && (
                    <button
                      className="action"
                      type="button"
                      onClick={() => {
                        if (confirm('Request ' + suggestedOrder(i) + ' ' + a.unitPlural + '?')) {
                          s.createRequest({
                            propertyId: i.propertyId,
                            lines: [{ productId: a.id, quantity: suggestedOrder(i), unitCost: a.unitCost }],
                            source: 'manual',
                          })
                          toast.success('Request created')
                        }
                      }}
                    >
                      Request {suggestedOrder(i)}
                    </button>
                  )}
                </form>
              </details>
            )
          })}
          {rows.length > limit && <Button onClick={() => more(limit + 50)}>Show more</Button>}
        </section>
      </>
    )
  }
  if (section === 'assistant') {
    const answer = buildResponse(question, s)
    return (
      <>
        {header}
        <section className="panel">
          <p className="caption">Rule-based demo · Choose a question to explore the portfolio</p>
          <div className="controls">
            {SUGGESTED_PROMPTS.map((t) => (
              <button className="field cursor-pointer hover:border-primary" key={t} onClick={() => ask(t)}>
                {t}
              </button>
            ))}
          </div>
          <form
            className="controls"
            onSubmit={(e) => {
              e.preventDefault()
              ask(q)
            }}
          >
            <input
              required
              className="field flex-1"
              placeholder="Ask about stock…"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <Button type="submit">Ask</Button>
          </form>
        </section>
        <section className="panel">
          <b>{question}</b>
          <p className="text-lg">{answer.text}</p>
          {answer.blocks.map((a, i) => (
            <div key={i}>
              {'title' in a && <strong>{a.title}</strong>}
              {'propertyIds' in a &&
                a.propertyIds.map((key) => (
                  <Link className="record action" key={key} href={'/properties/' + key}>
                    {place(key)}
                  </Link>
                ))}
              {a.type === 'bars' &&
                a.data.map((d) => (
                  <div key={d.label} className="record">
                    {d.label}
                    <b>
                      {a.format === 'currency' ? formatCurrency(d.value) : `${d.value.toFixed(2)} ${a.format === 'days' ? 'days' : ''}`}
                    </b>
                  </div>
                ))}
              {a.type === 'plan' &&
                a.lines.map((l, j) => (
                  <div className="record" key={j}>
                    {place(l.propertyId)} · {prod(l.productId).name} × {l.quantity}
                    <b className="tabular">{formatCurrency(l.quantity * l.unitCost)}</b>
                  </div>
                ))}
              {a.type === 'items' &&
                s.inventory
                  .filter((v) => a.itemIds.includes(v.id))
                  .map((v) => (
                    <Link key={v.id} className="record action" href={'/inventory?item=' + v.id}>
                      {place(v.propertyId)} · {prod(v.productId).name} · {v.quantity} left
                    </Link>
                  ))}
              {a.type === 'anomalies' && (
                <Link className="action" href="/anomalies">
                  Review anomalies
                </Link>
              )}
            </div>
          ))}
        </section>
      </>
    )
  }
  if(section==='settings' && s.authIdentity) return <>{header}<AccountSecurity /></>
  if (section === 'settings' || section === 'help')
    return (
      <>
        {header}
        <section className="panel">
          <strong>Try a complete stock check</strong>
          <p>
            Open Properties, choose Midtown Loft and open the staff report. Review the example, submit it,
            then follow the request through delivery under Restocking.
          </p>
          <p>
            {s.authIdentity ? 'Connected to Supabase' : process.env.NEXT_PUBLIC_SHARED_DEMO === '1'
              ? 'Shared demo · changes sync across devices.'
              : 'Local demo · reports only update this browser. Use the same tab to see changes.'}
          </p>
          <Link className="action" href="/properties">
            Choose property
          </Link>
          {section === 'settings' && (
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  if (confirm('Erase all demo changes in this workspace?')) s.resetDemo()
                }}
              >
                Reset demo data
              </Button>
            </div>
          )}
        </section>
        {section === 'settings' && <AccountSecurity />}
      </>
    )
  const records =
    section === 'restocking'
      ? s.requests
          .filter(
            (r) =>
              matches(
                r.id,
                place(r.propertyId),
                r.status,
                r.lines.map((l) => prod(l.productId).name),
              ) &&
              (!filter || r.status === filter),
          )
          .map((r) => (
            <article className="panel" key={r.id}>
              <div className="record">
                <div>
                  <strong>{place(r.propertyId)}</strong>
                  <p className="caption">
                    {r.id} · {date(r.createdAt)} · {r.requestedBy}
                  </p>
                </div>
                <RequestStatusPill status={r.status} />
              </div>
              {r.lines.map((l, j) => (
                <div className="flex min-w-0 justify-between gap-4" key={j}>
                  <span className="min-w-0 truncate">{prod(l.productId).name} × {l.quantity}</span>
                  <span className="shrink-0 tabular">{formatCurrency(l.unitCost * l.quantity)}</span>
                </div>
              ))}
              <div className="controls">
                <b className="mr-auto tabular">Total {formatCurrency(requestTotal(r))}</b>
                {r.status === 'pending' && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => {
                        const reason = prompt('Reason for rejection?')
                        if (reason?.trim()) s.rejectRequest(r.id, reason)
                      }}
                    >
                      Reject
                    </Button>
                    <Button onClick={() => s.approveRequest(r.id)}>Approve</Button>
                  </>
                )}
                {r.status === 'approved' && <Button onClick={() => s.markOrdered(r.id)}>Mark ordered</Button>}
                {r.status === 'ordered' && (
                  <Button onClick={() => s.markInTransit(r.id)}>Mark in transit</Button>
                )}
                {r.status === 'in_transit' && (
                  <Button onClick={() => s.markDelivered(r.id)}>Mark delivered</Button>
                )}
                {r.rejectionReason}
              </div>
            </article>
          ))
      : section === 'reports'
        ? s.reports
            .filter((r) => matches(r.id, place(r.propertyId), r.transcript, r.submittedBy))
            .map((r) => (
              <details className="panel" key={r.id}>
                <summary className="cursor-pointer">
                  <b>{place(r.propertyId)}</b> · {r.method} · {r.items.length} items{' '}
                  <span className="caption">
                    {date(r.createdAt)} · {r.id}
                  </span>
                </summary>
                <p>
                  {r.submittedBy} · {r.transcript}
                </p>
                {r.items.map((v) => (
                  <p key={v.id}>
                    {v.name} · {v.kind} {v.quantity}
                  </p>
                ))}
                {r.notes}
                {r.restockRequestIds.map((key) => (
                  <Link key={key} className="action block" href={'/restocking?q=' + key}>
                    {key}
                  </Link>
                ))}
              </details>
            ))
        : section === 'activity'
          ? s.activity
              .filter((v) => matches(v.actor, v.message, place(v.propertyId)))
              .map((v) => (
                <div key={v.id} className="panel">
                  <b>{v.actor}</b> {v.message}{' '}
                  {v.before != null && (
                    <span>
                      {v.before} → {v.after}
                    </span>
                  )}
                  <p className="caption">
                    {place(v.propertyId)} · {date(v.timestamp)}
                  </p>
                </div>
              ))
          : section === 'team'
            ? s.staff
                .filter((v) => matches(v.name, v.role))
                .map((v) => (
                  <div key={v.id} className="panel">
                    <div className="controls">
                      <Initials name={v.name} />
                      <b>{v.name}</b>
                      {v.role}
                    </div>
                    {v.email} · {v.reportsSubmitted} reports
                  </div>
                ))
            : section === 'suppliers'
              ? s.suppliers
                  .filter((v) => matches(v.name, v.contactName))
                  .map((v) => (
                    <div key={v.id} className="panel">
                      <b>{v.name}</b>
                      <p>
                        {v.contactName} · {v.email}
                      </p>
                      {v.leadTimeDays} day lead time · {v.phone}
                    </div>
                  ))
              : section === 'anomalies'
                ? s.anomalies
                    .filter((v) => matches(v.title, place(v.propertyId), v.status))
                    .map((v) => (
                      <div key={v.id} className="panel">
                        <b>{v.title}</b>
                        <p>
                          {place(v.propertyId)} · {v.actual} {v.unit} observed vs {v.expected} expected
                        </p>
                        <p>{v.suggestion}</p>
                        <select
                          className="field"
                          value={v.status}
                          onChange={(e) => s.setAnomalyStatus(v.id, e.target.value as typeof v.status)}
                        >
                          {['open', 'acknowledged', 'investigating', 'resolved'].map((k) => (
                            <option key={k}>{k}</option>
                          ))}
                        </select>
                      </div>
                    ))
                : []
  return (
    <>
      {header}
      <div className="controls">
        {find}
        {section === 'restocking' && (
          <select className="field" value={filter} onChange={(e) => set(e.target.value)}>
            <option value="">All stages</option>
            {['pending', 'approved', 'ordered', 'in_transit', 'delivered', 'rejected'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
        {records.length} records
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-2">{records.slice(0, limit)}</div>
      {limit < records.length && <Button onClick={() => more(limit + 35)}>Show more</Button>}
    </>
  )
}
