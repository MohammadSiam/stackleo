import { ImageResponse } from 'next/og'
import en from '@/i18n/dictionaries/en'
import { OgBadges, OgFrame, ogFonts, ogSize, svgDataUri } from '@/lib/og'

// LenDen's own share image, so a /lenden link previews the product instead of the company.
// English only: Satori cannot shape Bangla, so /bn/lenden uses public/og/lenden-bn.png (scripts/og).
export async function lendenOgImage() {
  const t = en
  const [logo, fonts] = await Promise.all([
    svgDataUri('lenden/logo/lenden-logo-dark.svg'),
    ogFonts(),
  ])
  const h = t.lenden.hero

  return new ImageResponse(
    (
      <OgFrame>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" width={380} height={90} style={{ marginBottom: '34px' }} />
        <div style={{ display: 'flex', fontSize: '30px', fontWeight: 600, color: '#FF9A3D', marginBottom: '6px' }}>
          {h.badge}
        </div>
        <div style={{ display: 'flex', fontSize: '54px', fontWeight: 700, color: 'white', lineHeight: 1.25, marginBottom: '4px' }}>
          {h.title.replace(/\s*—$/, '')}
        </div>
        <div style={{ display: 'flex', fontSize: '32px', fontWeight: 600, color: '#b4b4c2', marginBottom: '36px' }}>
          {h.titleGrad.charAt(0).toUpperCase() + h.titleGrad.slice(1)}
        </div>
        <OgBadges items={t.lenden.final.points.slice(0, 3)} />
      </OgFrame>
    ),
    { ...ogSize, fonts },
  )
}
