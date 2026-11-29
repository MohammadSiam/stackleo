import type { Dictionary } from '@/i18n/dictionaries/en'

export type TeamMember = {
  key: keyof Dictionary['team']['members']
  initials: string
  gradient: string
  skills: string[]
  linkedin?: string
  website?: string
  photo?: string
}

export const team: readonly TeamMember[] = [
  {
    key: 'siam',
    initials: 'MS',
    gradient: '#E84A00,#FFB800',
    skills: [],
    linkedin: 'https://www.linkedin.com/in/siamk417/',
    website: 'https://mohammadsiam.stackleo.com/',
    photo: '/team/mohammad-siam.png',
  },
  {
    key: 'mojammel',
    initials: 'MH',
    gradient: '#10B981,#38BDF8',
    skills: [],
    linkedin: 'https://www.linkedin.com/in/md-mojammel-haque-17858916a/',
    website: 'https://mojammeljoy.stackleo.com/',
    photo: '/team/mojammel.png',
  },
]
