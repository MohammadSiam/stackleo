'use client'

import MView from '@/components/ui/MView'
import MStagger from '@/components/ui/MStagger'
import Pill from '@/components/ui/Pill'
import { useTheme } from '@/lib/theme'
import { useI18n } from '@/i18n/I18nProvider'

// Plain question-and-answer text, also sent to search and AI engines as FAQPage
export default function Faq() {
  const { isDark } = useTheme()
  const { t } = useI18n()
  const f = t.faq

  return (
    <section id="faq" aria-label="FAQ" className="py-24 px-[5%] bg-sect scroll-mt-16">
      <div className="max-w-[860px] mx-auto">
        <MView className="text-center mb-12">
          <Pill>{f.pill}</Pill>
          <h2
            className="font-display font-black tracking-tight mt-3 text-fg"
            style={{ fontSize: 'clamp(2rem,3.5vw,3rem)' }}
          >
            {f.title} <span className="grad-text">{f.titleGrad}</span>
          </h2>
        </MView>

        <MStagger className="flex flex-col gap-3">
          {f.items.map(({ q, a }) => (
            <details
              key={q}
              className={`group rounded-xl border px-5 py-4 ${isDark ? 'bg-white/[0.03] border-white/[0.08]' : 'bg-card border-line shadow-sm'}`}
            >
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-display font-bold text-fg [&::-webkit-details-marker]:hidden">
                <h3 className="text-base">{q}</h3>
                <span className="text-orange-500 text-xl leading-none transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </MStagger>
      </div>
    </section>
  )
}
