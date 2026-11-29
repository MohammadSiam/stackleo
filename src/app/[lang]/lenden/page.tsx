import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Nav from '@/components/layout/Nav'
import Footer from '@/components/layout/Footer'
import LendenLanding from '@/components/lenden/LendenLanding'
import { getDictionary } from '@/i18n/get-dictionary'
import { hasLocale, localePath } from '@/i18n/config'
import { SITE } from '@/lib/site'
import { JsonLd, breadcrumb, faqPage, lendenApp, organization, pageUrl } from '@/lib/seo/jsonLd'

export async function generateMetadata({ params }: PageProps<'/[lang]/lenden'>): Promise<Metadata> {
  const { lang } = await params
  if (!hasLocale(lang)) return {}
  const { meta } = (await getDictionary(lang)).lenden
  const ogImage = lang === 'bn' ? '/og/lenden-bn.png' : '/og-lenden-en.png'
  return {
    title: { absolute: meta.title },
    description: meta.description,
    keywords: [
      'IT shop POS software Bangladesh',
      'POS software Bangladesh',
      'inventory software for computer shop',
      'serial number tracking software',
      'warranty management software',
      'আইটি শপ সফটওয়্যার',
      'দোকানের হিসাব সফটওয়্যার',
      'LenDen',
    ],
    alternates: {
      canonical: localePath(lang, '/lenden'),
      languages: { en: '/lenden', bn: '/bn/lenden' },
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: localePath(lang, '/lenden'),
      images: [{ url: ogImage, width: 1200, height: 630, alt: meta.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
      images: [ogImage],
    },
  }
}

export default async function LendenPage({ params }: PageProps<'/[lang]/lenden'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const t = await getDictionary(lang)
  const url = pageUrl(lang, '/lenden')
  const graph = [
    lendenApp(lang, t),
    organization(t),
    faqPage(url, t.lenden.faq.items),
    breadcrumb(url, [
      { name: SITE.name, url: pageUrl(lang, '/') },
      { name: 'LenDen', url },
    ]),
  ]

  return (
    <>
      <JsonLd graph={graph} />
      <Nav />
      <main>
        <LendenLanding />
      </main>
      <Footer />
    </>
  )
}
