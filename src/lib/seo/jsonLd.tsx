import type { Dictionary } from '@/i18n/dictionaries/en'
import { localePath, type Locale } from '@/i18n/config'
import { SITE } from '@/lib/site'
import { team } from '@/lib/data/team'
import type { Project } from '@/lib/data/portfolio'

type Node = Record<string, unknown>

const abs = (lang: Locale, path: string) => `${SITE.url}${localePath(lang, path)}`

// Stable ids, so every page points at the same organization and people
export const ids = {
  org: `${SITE.url}/#organization`,
  site: `${SITE.url}/#website`,
  person: (key: string) => `${SITE.url}/#person-${key}`,
  lenden: `${SITE.url}/lenden#app`,
}

const languages = ['en', 'bn']

export function organization(t: Dictionary): Node {
  return {
    '@type': 'Organization',
    '@id': ids.org,
    name: SITE.name,
    url: SITE.url,
    logo: `${SITE.url}/logo.svg`,
    image: `${SITE.url}/opengraph-image`,
    description: t.meta.description,
    slogan: t.footer.tagline,
    foundingDate: SITE.foundingYear,
    email: SITE.email,
    telephone: SITE.phone,
    address: { '@type': 'PostalAddress', addressLocality: SITE.city, addressCountry: SITE.country },
    areaServed: [{ '@type': 'Country', name: 'Bangladesh' }, 'Worldwide'],
    sameAs: [SITE.linkedin, SITE.facebook],
    founder: team.map((m) => ({ '@id': ids.person(m.key) })),
    knowsAbout: [...t.services.items.map((s) => s.title), ...t.services.additional, ...SITE.techStack],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      telephone: SITE.phone,
      email: SITE.email,
      availableLanguage: ['English', 'Bengali'],
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: t.services.pill,
      itemListElement: t.services.items.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.title, description: s.desc, provider: { '@id': ids.org } },
      })),
    },
    owns: { '@id': ids.lenden },
  }
}

export function website(t: Dictionary): Node {
  return {
    '@type': 'WebSite',
    '@id': ids.site,
    url: SITE.url,
    name: SITE.name,
    description: t.meta.description,
    inLanguage: languages,
    publisher: { '@id': ids.org },
  }
}

export function people(t: Dictionary): Node[] {
  return team.map((m) => {
    const { name, role, sub } = t.team.members[m.key]
    return {
      '@type': 'Person',
      '@id': ids.person(m.key),
      name,
      jobTitle: role,
      description: sub,
      url: m.website,
      image: m.photo && `${SITE.url}${m.photo}`,
      sameAs: [m.linkedin, m.website].filter(Boolean),
      worksFor: { '@id': ids.org },
    }
  })
}

export function faqPage(url: string, items: readonly { q: string; a: string }[]): Node {
  return {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}

export function breadcrumb(url: string, trail: { name: string; url: string }[]): Node {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: trail.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
  }
}

export function lendenApp(lang: Locale, t: Dictionary): Node {
  const l = t.lenden
  return {
    '@type': 'SoftwareApplication',
    '@id': ids.lenden,
    name: 'LenDen',
    url: abs(lang, '/lenden'),
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Point of Sale',
    operatingSystem: 'Web, Android, iOS',
    description: l.meta.description,
    inLanguage: languages,
    featureList: l.features.items.map((f) => `${f.title}: ${f.desc}`),
    screenshot: ['pos-cart', 'pos-products', 'items', 'warranty'].map((n) => `${SITE.url}/lenden/phone/${n}.webp`),
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'BDT',
      description: l.hero.note,
      url: SITE.lendenSignup,
    },
    publisher: { '@id': ids.org },
    author: { '@id': ids.org },
  }
}

export function project(lang: Locale, t: Dictionary, p: Project): Node {
  const text = t.portfolio.projects[p.slug]
  const url = abs(lang, `/portfolio/${p.slug}`)
  return {
    '@type': 'CreativeWork',
    '@id': `${url}#work`,
    name: text.name,
    headline: text.name,
    description: text.longDesc,
    abstract: text.desc,
    genre: text.cat,
    keywords: p.tags.join(', '),
    image: `${SITE.url}/${p.image}`,
    url,
    sameAs: p.liveUrl,
    inLanguage: lang,
    creator: { '@id': ids.org },
    ...(p.slug === 'lenden' ? { about: { '@id': ids.lenden } } : {}),
  }
}

export const pageUrl = abs

export function JsonLd({ graph }: { graph: Node[] }) {
  const data = { '@context': 'https://schema.org', '@graph': graph }
  return (
    <script
      type="application/ld+json"
      // Escaping "<" keeps the JSON from closing the script tag
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
