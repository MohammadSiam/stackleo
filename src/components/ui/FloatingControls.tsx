'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from '@/lib/theme'
import { useI18n } from '@/i18n/I18nProvider'
import { localePath, stripLocale } from '@/i18n/config'
import ChatWidget from '@/components/ui/ChatWidget'

// Bottom-right on every page: language, theme, scroll-to-top, and the chat button at the bottom
export default function FloatingControls() {
  const { isDark, toggleTheme } = useTheme()
  const { t, lang } = useI18n()
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const langHref = localePath(lang === 'en' ? 'bn' : 'en', stripLocale(pathname))

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 400)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const round = `w-11 h-11 rounded-full flex items-center justify-center border shadow-lg backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 ${
    isDark
      ? 'bg-ink-900/80 border-white/10 text-white/85 hover:border-orange-500/40 hover:text-orange-300'
      : 'bg-white/90 border-gray-200 text-gray-800 hover:border-orange-300 hover:text-orange-600'
  }`

  return (
    <div className="fixed bottom-5 right-4 sm:right-6 z-[90] flex flex-col items-center gap-3">
      <Link
        href={langHref}
        hrefLang={lang === 'en' ? 'bn' : 'en'}
        aria-label={t.nav.switchLangLabel}
        title={t.nav.switchLangLabel}
        className={`${round} text-xs font-bold`}
      >
        {lang === 'en' ? 'বাং' : 'EN'}
      </Link>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? t.nav.lightMode : t.nav.darkMode}
        title={isDark ? t.nav.lightMode : t.nav.darkMode}
        className={`${round} text-base`}
      >
        {isDark ? '☀️' : '🌙'}
      </button>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label={t.nav.backToTop}
        title={t.nav.backToTop}
        tabIndex={scrolled ? 0 : -1}
        className={`w-11 h-11 rounded-full flex items-center justify-center text-white grad-bg glow shadow-lg transition-all duration-300 ${
          scrolled ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
      </button>
      <ChatWidget />
    </div>
  )
}
