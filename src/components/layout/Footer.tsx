'use client'

import Link from 'next/link'
import Image from 'next/image'
import BrandIcon from '@/components/ui/BrandIcon'
import { useI18n } from '@/i18n/I18nProvider'

const PHONE = '+880 1913-519903'
const EMAIL = 'hello@stackleo.com'
const WHATSAPP = 'https://wa.me/8801913519903'
const LENDEN_SIGNUP = 'https://lenden.stackleo.com/register'

const socials = [
  { label: 'LinkedIn', char: 'in', href: 'https://www.linkedin.com/company/stackleo/' },
  { label: 'Facebook', char: 'f', href: 'https://www.facebook.com/StackLeoBD' },
]

// Section ids on the home page, in the order of footer.company
const COMPANY_IDS = ['about', 'portfolio', 'why-us', 'contact', 'contact']

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 mt-0.5 shrink-0 text-orange-400" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

const ICONS = {
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm18 2-10 7L2 6',
  chat: 'M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.4 8.4 0 1 1 21 11.5z',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z',
  pin: 'M12 22s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
}

type FooterLink = { label: string; to: string; external?: boolean }

export default function Footer() {
  const { t, href } = useI18n()
  const f = t.footer
  const linkCls = 'text-sm text-white/45 hover:text-orange-400 transition-colors'
  const headCls = 'text-white/85 font-display font-bold text-xs tracking-widest uppercase mb-4'

  const columns: { title: string; links: FooterLink[] }[] = [
    { title: f.servicesTitle, links: f.services.map((label) => ({ label, to: href('/#services') })) },
    { title: f.companyTitle, links: f.company.map((label, i) => ({ label, to: href(`/#${COMPANY_IDS[i] ?? 'contact'}`) })) },
    {
      title: f.productsTitle,
      links: [
        { label: f.products.lenden, to: href('/lenden') },
        { label: f.products.features, to: href('/lenden#features') },
        { label: f.products.install, to: href('/lenden#install') },
        { label: f.products.faq, to: href('/lenden#faq') },
        { label: f.products.trial, to: LENDEN_SIGNUP, external: true },
      ],
    },
  ]

  const contacts: { icon: string; label: string; to?: string; external?: boolean }[] = [
    { icon: ICONS.phone, label: PHONE, to: `tel:${PHONE.replace(/[^+\d]/g, '')}` },
    { icon: ICONS.mail, label: EMAIL, to: `mailto:${EMAIL}` },
    { icon: ICONS.chat, label: f.whatsapp, to: WHATSAPP, external: true },
    { icon: ICONS.globe, label: 'stackleo.com', to: 'https://stackleo.com', external: true },
    { icon: ICONS.pin, label: f.location },
  ]

  return (
    <footer className="pt-16 pb-8 px-[5%] border-t border-white/5" style={{ backgroundColor: '#111118' }}>
      <div className="max-w-[1200px] mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1.1fr_1.3fr] gap-10 mb-12">
          {/* Brand column */}
          <div>
            <Link href={href('/')} className="flex items-center gap-2.5 mb-3">
              <BrandIcon variant="orange" size={32} />
              <span className="font-display font-extrabold text-lg tracking-tight grad-text">StackLeo</span>
            </Link>
            <p className="text-sm text-white/45 leading-relaxed max-w-[280px] mb-5">{f.tagline}</p>

            <Link
              href={href('/lenden')}
              className="block max-w-[300px] rounded-xl border border-white/10 bg-white/[0.03] p-3.5 mb-5 transition-colors hover:border-orange-500/30"
            >
              <Image src="/lenden/logo/lenden-logo-dark.svg" alt="LenDen" width={96} height={26} className="h-6 w-auto mb-2" />
              <span className="block text-xs text-white/45 leading-relaxed">{f.lendenBlurb}</span>
            </Link>

            <div className="flex gap-2">
              {socials.map(({ label, char, href: to }) => (
                <a
                  key={label}
                  href={to}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-white/50 text-sm
                    transition-all duration-200 hover:bg-orange-500/15 hover:text-orange-300 hover:-translate-y-0.5"
                >
                  {char}
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {columns.map(({ title, links }) => (
            <div key={title}>
              <div className={headCls}>{title}</div>
              <ul className="flex flex-col gap-2.5 list-none m-0 p-0">
                {links.map((l) => (
                  <li key={l.label}>
                    {l.external ? (
                      <a href={l.to} target="_blank" rel="noopener noreferrer" className={linkCls}>
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.to} className={linkCls}>
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contact */}
          <div>
            <div className={headCls}>{f.contactTitle}</div>
            <ul className="flex flex-col gap-3 list-none m-0 p-0">
              {contacts.map(({ icon, label, to, external }) => (
                <li key={label} className="flex items-start gap-2.5">
                  <Icon d={icon} />
                  {to ? (
                    <a href={to} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={`${linkCls} break-all`}>
                      {label}
                    </a>
                  ) : (
                    <span className="text-sm text-white/45">{label}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-wrap justify-between items-center pt-6 border-t border-white/5 gap-4">
          <div className="text-xs text-white/35 space-y-1">
            <p>
              &copy; {new Date().getFullYear()} <span className="font-bold grad-text">StackLeo</span>. {f.rights}
            </p>
            <p>
              {f.madeBy} <span className="font-semibold text-white/60">StackLeo</span>
            </p>
          </div>
          <div className="flex gap-5">
            {[f.privacy, f.terms].map((label) => (
              <a key={label} href="#" className="text-xs text-white/35 hover:text-orange-400 transition-colors">
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
