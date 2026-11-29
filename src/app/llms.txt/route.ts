import en from '@/i18n/dictionaries/en'
import { SITE } from '@/lib/site'
import { team } from '@/lib/data/team'
import { projects } from '@/lib/data/portfolio'

export const dynamic = 'force-static'

// llms.txt (llmstxt.org): a plain summary of the site for AI assistants and answer engines
export function GET() {
  const u = (path: string) => `${SITE.url}${path}`
  const l = en.lenden

  const body = `# ${SITE.name}

> ${en.about.p1}

${SITE.name} was founded in ${SITE.foundingYear} and is based in ${SITE.city}, Bangladesh. The site is in English (${u('/')}) and Bangla (${u('/bn')}).

## Company

- [Home](${u('/')}): who we are, services, process, portfolio, team and contact
- [About](${u('/#about')}): ${en.about.mission.text}
- [Services](${u('/#services')}): ${en.services.items.map((s) => s.title).join(', ')}; also ${en.services.additional.join(', ')}
- [How we work](${u('/#how-we-work')}): ${en.how.steps.map((s) => s.title).join(' → ')}. ${en.how.pricingNote}
- [FAQ](${u('/#faq')}): common questions about ${SITE.name}
- [Contact](${u('/#contact')}): ${en.contact.desc}

## Team

${team
  .map((m) => {
    const { name, role, sub } = en.team.members[m.key]
    return `- ${name}, ${role} (${sub})${m.website ? `: ${m.website}` : ''}${m.linkedin ? ` · LinkedIn ${m.linkedin}` : ''}`
  })
  .join('\n')}

## Products

- [LenDen](${u('/lenden')}): ${l.meta.description}
- LenDen web app: ${SITE.lendenApp} (free trial: ${SITE.lendenSignup})

### LenDen features

${l.features.items.map((f) => `- ${f.title}: ${f.desc}`).join('\n')}

### LenDen offer

${l.guarantee.points.map((p) => `- ${p}`).join('\n')}

## Portfolio

${projects
  .map((p) => {
    const text = en.portfolio.projects[p.slug]
    return `- [${text.name}](${u(p.page ?? `/portfolio/${p.slug}`)}): ${text.desc}`
  })
  .join('\n')}

## FAQ

${[...en.faq.items, ...l.faq.items].map(({ q, a }) => `- ${q} ${a}`).join('\n')}

## Contact

- Email: ${SITE.email}
- Phone: ${SITE.phoneDisplay}
- WhatsApp: ${SITE.whatsapp}
- LinkedIn: ${SITE.linkedin}
- Facebook: ${SITE.facebook}
`

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
