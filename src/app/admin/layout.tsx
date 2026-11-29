import type { Metadata } from 'next'
import { DM_Sans, Hind_Siliguri } from 'next/font/google'
import { SITE } from '@/lib/site'
import './admin.css'

const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans', display: 'swap' })
const hindSiliguri = Hind_Siliguri({
  subsets: ['bengali'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bangla',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: 'Admin', template: '%s | StackLeo Admin' },
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${hindSiliguri.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  )
}
