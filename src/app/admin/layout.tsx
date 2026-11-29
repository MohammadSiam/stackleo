import type { Metadata } from 'next'
import { SITE } from '@/lib/site'
import './admin.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: 'Admin', template: '%s | StackLeo Admin' },
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  )
}
