import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Providers } from '@/components/shared/providers'
import './globals.css'


export const metadata: Metadata = {
  title: {
    default: 'StockPilot — Intelligent inventory. Effortless operations.',
    template: '%s · StockPilot',
  },
  description:
    'AI-powered inventory intelligence and operations automation for vacation rentals, property managers, and hospitality teams.',
  generator: 'v0.app',
  icons: { icon: '/icon.svg' },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F8F8' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0E0D' },
  ],
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="bg-background" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
