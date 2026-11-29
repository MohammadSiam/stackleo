import { notFound } from 'next/navigation'
import Nav from '@/components/layout/Nav'
import Footer from '@/components/layout/Footer'
import Hero from '@/components/sections/Hero'
import About from '@/components/sections/About'
import Team from '@/components/sections/Team'
import Services from '@/components/sections/Services'
import WhyUs from '@/components/sections/WhyUs'
import HowWeWork from '@/components/sections/HowWeWork'
import Portfolio from '@/components/sections/Portfolio'
import Faq from '@/components/sections/Faq'
import CtaBanner from '@/components/sections/CtaBanner'
import Contact from '@/components/sections/Contact'
import { getDictionary } from '@/i18n/get-dictionary'
import { hasLocale } from '@/i18n/config'
import { JsonLd, faqPage, organization, pageUrl, people, website } from '@/lib/seo/jsonLd'

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const t = await getDictionary(lang)

  return (
    <>
      <JsonLd graph={[organization(t), website(t), ...people(t), faqPage(pageUrl(lang, '/'), t.faq.items)]} />
      <Nav />
      <main>
        <Hero />
        <About />
        <Services />
        <WhyUs />
        <HowWeWork />
        <Portfolio />
        <Team />
        <Faq />
        <CtaBanner />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
