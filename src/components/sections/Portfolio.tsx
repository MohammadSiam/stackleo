'use client'

import Image from 'next/image'
import Link from 'next/link'
import MView from '@/components/ui/MView'
import MStagger from '@/components/ui/MStagger'
import Pill from '@/components/ui/Pill'
import { projects } from '@/lib/data/portfolio'
import { useI18n } from '@/i18n/I18nProvider'

export default function Portfolio() {
  const { t, href } = useI18n()
  const pf = t.portfolio

  return (
    <section id="portfolio" aria-label="Portfolio" className="py-24 px-[5%] bg-sect-2">
      <div className="max-w-[1200px] mx-auto">
        <MView className="text-center mb-14">
          <Pill>{pf.pill}</Pill>
          <h2
            className="font-display font-black tracking-tight mb-3 mt-3 text-fg"
            style={{ fontSize: 'clamp(2rem,3.5vw,3rem)' }}
          >
            {pf.title} <span className="grad-text">{pf.titleGrad}</span>
          </h2>
          <p className="text-base max-w-[520px] mx-auto leading-relaxed text-muted">
            {pf.desc}
          </p>
        </MView>

        <MView>
          <MStagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map(({ slug, image, tags, page }) => {
              const { cat, name, desc } = pf.projects[slug]
              return (
              <Link
                key={slug}
                href={href(page ?? `/portfolio/${slug}`)}
                className="group rounded-2xl overflow-hidden border flex flex-col
                  transition-all duration-300 hover:-translate-y-2
                  bg-card border-line shadow-sm hover:shadow-2xl hover:border-orange-500/25"
              >
                {/* Image with hover overlay */}
                <div className="relative h-52 shrink-0 overflow-hidden">
                  <Image
                    src={`/${image}`}
                    alt={name}
                    fill
                    sizes="(max-width:640px)100vw,(max-width:1024px)50vw,33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {/* Dark gradient overlay — always present, stronger on hover */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent
                    opacity-60 group-hover:opacity-80 transition-opacity duration-300" />

                  {/* View Case Study CTA — slides up on hover */}
                  <div className="absolute inset-0 flex items-center justify-center
                    opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                    <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white
                      border border-white/30 backdrop-blur-sm bg-white/10">
                      {page ? pf.viewProduct : pf.viewCase}
                    </span>
                  </div>

                  {/* Category chip — bottom left of image */}
                  <div className="absolute bottom-3 left-3 text-[0.6rem] font-bold tracking-widest uppercase
                    px-2.5 py-1 rounded-md bg-black/50 text-white/90 backdrop-blur-sm">
                    {cat}
                  </div>
                </div>

                {/* Card body */}
                <div className="p-5 flex flex-col flex-1">
                  <div className="font-display font-bold text-[0.95rem] leading-snug text-fg mb-2">{name}</div>
                  <div className="text-sm leading-relaxed text-faint mb-4 flex-1">{desc}</div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    {tags.slice(0, 4).map((t) => (
                      <span key={t} className="text-[0.65rem] font-semibold px-2 py-0.5 rounded-md bg-orange-600 text-white">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            )})}

            {/* Open slot: invites the next client to the empty column */}
            <Link
              href={href('/#contact')}
              className="group rounded-2xl border-2 border-dashed border-line-2 h-full min-h-[320px] p-8
                flex flex-col items-center justify-center text-center transition-all duration-300
                hover:-translate-y-2 hover:border-orange-500/50 hover:bg-orange-500/[0.04]"
            >
              <span className="w-16 h-16 rounded-2xl grad-bg flex items-center justify-center text-3xl font-light text-white mb-5
                transition-transform duration-300 group-hover:scale-110 group-hover:rotate-90">
                +
              </span>
              <div className="font-display font-bold text-lg text-fg mb-2">{pf.next.title}</div>
              <p className="text-sm leading-relaxed text-faint max-w-[260px] mb-5">{pf.next.desc}</p>
              <span className="text-sm font-bold grad-text">{pf.next.cta}</span>
            </Link>
          </MStagger>
        </MView>
      </div>
    </section>
  )
}
