import en from '@/i18n/dictionaries/en'
import { SITE } from '@/lib/site'
import { team } from '@/lib/data/team'
import { projects } from '@/lib/data/portfolio'

// Plain-text facts about the site, built from the dictionaries: served as /llms.txt
// and given to the site chat as its knowledge
export function siteKnowledge(): string {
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

  return body
}

// The few facts every answer may need, sent with every question; the rest of siteKnowledge()
// is searched like an uploaded file, so a question only pulls in the parts about it
export function coreFacts(): string {
  const l = en.lenden
  const people = team.map((m) => {
    const { name, role } = en.team.members[m.key]
    return `${name} (${role})`
  })
  return `- ${SITE.name}: ${en.about.p1} Founded ${SITE.foundingYear}, based in ${SITE.city}, Bangladesh. Site: ${SITE.url} (Bangla: ${SITE.url}/bn)
- Services: ${en.services.items.map((s) => s.title).join(', ')}; also ${en.services.additional.join(', ')}
- Team: ${people.join(', ')}
- Pricing: ${en.how.pricingNote}
- LenDen, our product: ${l.meta.description} Page: ${SITE.url}/lenden · App: ${SITE.lendenApp} · Free trial: ${SITE.lendenSignup}
- Contact: email ${SITE.email}, phone ${SITE.phoneDisplay}, WhatsApp ${SITE.whatsapp}. We reply within 24 hours.`
}
