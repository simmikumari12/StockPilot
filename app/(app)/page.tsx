'use client'

import Link from 'next/link'
import { Download, QrCode } from 'lucide-react'
import { PageHeader } from '@/components/shared/primitives'
import { Button } from '@/components/ui/button'
import { ConsumptionChart } from '@/components/dashboard/consumption-chart'
import {
  AiBriefing,
  AttentionList,
  DepletingSoon,
  KpiStrip,
  PendingRequests,
  PortfolioHealth,
  RecentActivity,
} from '@/components/dashboard/widgets'
import { useAppStore } from '@/store/app-store'
import { format } from 'date-fns'

export default function DashboardPage() {
  const anchor = useAppStore((s) => s.anchor)
  const properties = useAppStore((s) => s.properties)
  const hour = new Date(anchor).getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  return (
    <>
      <PageHeader
        title={`${greeting}, Simmi`}
        description={`Here's where your portfolio stands · ${format(new Date(anchor), 'EEEE, MMMM d')}`}
        actions={
          <>
            <Button variant="outline" render={<Link href="/analytics" />} nativeButton={false}>
              <Download data-icon="inline-start" />
              Reports
            </Button>
            <Button render={<Link href="/properties" />} nativeButton={false}>
              <QrCode data-icon="inline-start" />
              Property QR codes
            </Button>
          </>
        }
      />
      {!properties.length ? (
        <section className="panel flex flex-col items-center gap-3 py-16 text-center">
          <h2 className="text-lg font-semibold">Your workspace is ready</h2>
          <p className="max-w-md text-sm text-muted-foreground">Add your first property to start tracking inventory and forecasting demand.</p>
          <Button render={<Link href="/properties" />} nativeButton={false}>Add property</Button>
        </section>
      ) : (
        <>
      <KpiStrip />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ConsumptionChart />
        </div>
        <div className="flex flex-col gap-6">
          <AiBriefing />
          <PortfolioHealth />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <AttentionList />
        <PendingRequests />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <DepletingSoon />
        <RecentActivity />
      </div>
        </>
      )}
    </>
  )
}
