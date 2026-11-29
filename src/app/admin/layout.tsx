import type { Metadata } from 'next'
import { DM_Sans, Hind_Siliguri, Outfit } from 'next/font/google'
import { SITE } from '@/lib/site'
import { ThemeProvider } from '@/lib/theme'
import '../globals.css'

const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit', display: 'swap' })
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

// Same styles and light/dark theme as the site; data-admin keeps the normal cursor (no custom one here)
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${dmSans.variable} ${hindSiliguri.variable}`}
      data-theme="dark"
      data-admin=""
      suppressHydrationWarning
    >
      <body className="bg-page text-fg font-body min-h-screen antialiased" suppressHydrationWarning>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
