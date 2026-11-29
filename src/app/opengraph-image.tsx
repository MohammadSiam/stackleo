import { ImageResponse } from 'next/og'
import { OgBadges, OgFrame, ogFonts, ogSize, svgDataUri } from '@/lib/og'
import { SITE } from '@/lib/site'

export const size = ogSize
export const contentType = 'image/png'
export const alt = 'StackLeo — Software Development Company, Dhaka, Bangladesh'

export default async function OGImage() {
  const [logo, fonts] = await Promise.all([svgDataUri('logo.svg'), ogFonts()])

  return new ImageResponse(
    (
      <OgFrame>
        <img src={logo} alt="" width={453} height={81} style={{ marginBottom: '44px' }} />

        <div
          style={{
            display: 'flex',
            gap: '16px',
            fontSize: '64px',
            fontWeight: 700,
            color: 'white',
            lineHeight: 1.1,
            marginBottom: '18px',
          }}
        >
          Building Software
          <span style={{ color: '#FF7A00' }}>Solutions</span>
        </div>

        <div style={{ display: 'flex', color: '#b4b4c2', fontSize: '28px', fontWeight: 600, marginBottom: '44px' }}>
          SaaS · Web Apps · Mobile Apps · Custom Software
        </div>

        <OgBadges items={[`Founded ${SITE.foundingYear}`, 'Dhaka, Bangladesh', 'LenDen POS — live']} />
      </OgFrame>
    ),
    { ...size, fonts },
  )
}
