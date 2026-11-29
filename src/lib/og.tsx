import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ReactNode } from 'react'

// Shared pieces of the 1200x630 share images (WhatsApp, Facebook, LinkedIn previews)
export const ogSize = { width: 1200, height: 630 }

export async function svgDataUri(publicPath: string) {
  const svg = await readFile(join(process.cwd(), 'public', publicPath), 'base64')
  return `data:image/svg+xml;base64,${svg}`
}

// Hind Siliguri covers both Bangla and Latin, so one family serves every language
export async function ogFonts() {
  const dir = join(process.cwd(), 'src/assets/fonts')
  const [semi, bold] = await Promise.all([
    readFile(join(dir, 'HindSiliguri-SemiBold.ttf')),
    readFile(join(dir, 'HindSiliguri-Bold.ttf')),
  ])
  return [
    { name: 'Hind Siliguri', data: semi, weight: 600 as const, style: 'normal' as const },
    { name: 'Hind Siliguri', data: bold, weight: 700 as const, style: 'normal' as const },
  ]
}

export function OgFrame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        background: '#16161f',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Hind Siliguri',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,122,0,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,122,0,0.06) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '-120px',
          left: '-120px',
          width: '480px',
          height: '480px',
          borderRadius: '50%',
          background: 'rgba(232,74,0,0.18)',
          filter: 'blur(90px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-140px',
          right: '-100px',
          width: '420px',
          height: '420px',
          borderRadius: '50%',
          background: 'rgba(255,184,0,0.10)',
          filter: 'blur(90px)',
        }}
      />
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: '0 80px',
        }}
      >
        {children}
      </div>
    </div>
  )
}

export function OgBadges({ items }: { items: string[] }) {
  return (
    <div style={{ display: 'flex', gap: '18px', justifyContent: 'center' }}>
      {items.map((s) => (
        <div
          key={s}
          style={{
            display: 'flex',
            padding: '10px 22px',
            borderRadius: '100px',
            background: 'rgba(255,122,0,0.1)',
            border: '1px solid rgba(255,122,0,0.35)',
            color: '#FF9A3D',
            fontSize: '20px',
            fontWeight: 600,
          }}
        >
          {s}
        </div>
      ))}
    </div>
  )
}
