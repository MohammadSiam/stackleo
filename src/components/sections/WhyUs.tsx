'use client'

import MView from '@/components/ui/MView'
import MStagger from '@/components/ui/MStagger'
import { useTheme } from '@/lib/theme'
import { useI18n } from '@/i18n/I18nProvider'

export default function WhyUs() {
  const { isDark } = useTheme()
  const { t } = useI18n()
  const w = t.whyUs

  return (
    <section
      id="why-us"
      aria-label="Why StackLeo"
      className={`py-24 px-[5%] relative overflow-hidden ${isDark ? '' : 'bg-card'}`}
      style={isDark ? { backgroundColor: '#111118' } : undefined}
    >
      {/* Background orbs */}
      <div
        className="absolute -top-40 right-0 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle,rgba(155,63,255,.08),transparent 70%)' }}
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-20 left-0 w-[400px] h-[400px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle,rgba(255,122,0,.07),transparent 70%)' }}
        aria-hidden="true"
      />

      <div className="max-w-[1200px] mx-auto relative z-[1]">
        <MView className="text-center mb-14">
          <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase border ${
            isDark
              ? 'bg-orange-500/10 text-orange-300 border-orange-500/20'
              : 'bg-orange-100 text-orange-700 border-orange-200'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
            {w.pill}
          </span>
          <h2
            className={`font-display font-black tracking-tight mb-3 mt-3 ${isDark ? 'text-white' : 'text-fg'}`}
            style={{ fontSize: 'clamp(2rem,3.5vw,3rem)' }}
          >
            {w.title} <span className="grad-text">{w.titleGrad}</span>
          </h2>
          <p className={`text-base max-w-[520px] mx-auto leading-relaxed ${isDark ? 'text-white/40' : 'text-muted'}`}>
            {w.desc}
          </p>
        </MView>

        <MView>
          <MStagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {w.items.map(({ icon, title, desc }, i) => (
              <article
                key={title}
                className={`group relative rounded-2xl p-7 border overflow-hidden h-full flex flex-col
                  transition-all duration-300 hover:-translate-y-1.5
                  ${isDark
                    ? 'border-white/10 bg-white/[0.03] hover:bg-orange-500/[0.04] hover:border-orange-500/25'
                    : 'border-line bg-card shadow-sm hover:shadow-md hover:border-orange-300'
                  }`}
              >
                {/* Ghost number */}
                <div className="absolute top-4 right-5 font-display font-black text-5xl text-orange-500/[0.07] group-hover:text-orange-500/[0.15] transition-colors leading-none select-none pointer-events-none">
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-4 shrink-0 ${
                  isDark ? 'bg-orange-500/10' : 'bg-orange-50'
                }`}>
                  {icon}
                </div>
                <div className={`font-display font-bold mb-2 ${isDark ? 'text-white' : 'text-fg'}`}>{title}</div>
                <div className={`text-sm leading-relaxed ${isDark ? 'text-white/40' : 'text-muted'}`}>{desc}</div>
              </article>
            ))}
          </MStagger>
        </MView>
      </div>
    </section>
  )
}
