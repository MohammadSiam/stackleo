import { lendenOgImage } from '@/lib/og-lenden'

export const dynamic = 'force-static'

export function GET() {
  return lendenOgImage()
}
