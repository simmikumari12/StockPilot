'use client'
import { useAppStore } from '@/store/app-store'
import { useState } from 'react'
import { demandForecast, monthlySpend } from '@/lib/services/analytics'
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Line,
  CartesianGrid,
  ComposedChart,
  Area,
  Bar,
} from 'recharts'
import { downloadFile, toCsv } from '@/lib/utils/csv'
export function Forecast({ analytics }: { analytics: boolean }) {
  const s = useAppStore()
  const [id, set] = useState(s.properties[0].id),
    [sku, product] = useState(''),
    [horizon, h] = useState(14),
    [occ, o] = useState(78),
    [increase, inc] = useState(0),
    [lead, l] = useState(4),
    [buffer, b] = useState(3)
  const rows = s.inventory.filter((i) => i.propertyId === id),
    item = rows.find((i) => i.productId === sku) || rows[0]
  const name = (id: string) => s.products.find((v) => v.id === id)!
  const months = monthlySpend(s.anchor, s.inventory, s.products)
  if (analytics)
    return (
      <section className="panel">
        <div className="record">
          <strong>Estimated monthly spend · USD</strong>
          <button className="action" onClick={() => downloadFile('spend.csv', toCsv(months))}>
            Export CSV
          </button>
        </div>
        <ResponsiveContainer width="100%" height={310}>
          <ComposedChart data={months}>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="spend" fill="#108364" radius={[5, 5, 0, 0]} />
          </ComposedChart>
        </ResponsiveContainer>
        {months
          .slice()
          .reverse()
          .map((m) => (
            <div key={m.ts} className="record">
              <b>{m.month}</b>
              {m.units.toLocaleString()} units <span>${m.spend.toLocaleString()}</span>
            </div>
          ))}
      </section>
    )
  const picker = (
    <select aria-label="Property" className="field" value={id} onChange={(e) => set(e.target.value)}>
      {s.properties.map((p) => (
        <option value={p.id} key={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  )
  if (!item) return <>{picker}No inventory yet.</>
  const data = demandForecast({
    anchor: s.anchor,
    base: item.dailyUsage,
    horizon,
    history: 21,
    occupancy: occ / 100,
    increase,
    key: item.id,
  }).map((v) => ({
    ...v,
    date: new Date(v.ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
  }))
  let sum = 0,
    empty = item.quantity ? 'Beyond horizon' : 'Now'
  for (const d of data.slice(22)) {
    sum += d.predicted || 0
    if (sum >= item.quantity && empty === 'Beyond horizon') empty = d.date
  }
  const order = Math.max(0, Math.ceil((sum / horizon) * (horizon + lead) + buffer - item.quantity))
  return (
    <>
      <div className="controls">
        {picker}
        <select
          className="field"
          aria-label="Product"
          value={item.productId}
          onChange={(e) => product(e.target.value)}
        >
          {rows.map((i) => (
            <option key={i.id} value={i.productId}>
              {name(i.productId).name}
            </option>
          ))}
        </select>
        <select className="field" value={horizon} onChange={(e) => h(+e.target.value)}>
          {[7, 14, 30, 90].map((v) => (
            <option key={v} value={v}>
              {v} days
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ['Forecast demand', Math.ceil(sum)],
          ['Stockout', empty],
          ['Suggested order', order],
          ['Order cost', '$' + (order * name(item.productId).unitCost).toFixed(2)],
        ].map(([key, v]) => (
          <div key={key} className="panel">
            <p className="caption">{key}</p>
            <strong className="headline">{v}</strong>
          </div>
        ))}
      </div>
      <section className="panel">
        <strong>Daily units · {item.quantity} on hand</strong>
        <p className="caption">
          Synthetic history in gray · Seasonal projection in green · Shading shows an illustrative range
        </p>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={data}>
            <CartesianGrid vertical={false} strokeOpacity={0.15} />
            <XAxis dataKey="date" minTickGap={28} />
            <YAxis width={34} />
            <Tooltip />
            <Area dataKey="band" stroke="none" fill="#8ad8bd" />
            <Line dataKey="historical" stroke="#88939e" dot={false} />
            <Line dataKey="predicted" stroke="#108364" strokeWidth={2} strokeDasharray="5 3" dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </section>
      <section className="panel">
        <b>Replenishment scenario</b>
        <div className="grid gap-5 sm:grid-cols-2">
          {(
            [
              ['Occupancy %', occ, o, 100],
              ['Demand increase %', increase, inc, 100],
              ['Lead time in days', lead, l, 28],
              ['Safety stock in units', buffer, b, 60],
            ] as const
          ).map(([label, v, set, max]) => (
            <label key={label}>
              {label} · {v}
              <input
                className="block w-full accent-emerald-700"
                type="range"
                max={max}
                value={v}
                onChange={(e) => set(+e.target.value)}
              />
            </label>
          ))}
        </div>
        <p className="caption">
          Order covers projected demand plus lead time and safety stock, less current stock. Excludes incoming
          orders.
        </p>
      </section>
    </>
  )
}
