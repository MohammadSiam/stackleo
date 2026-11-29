import type { MetadataRoute } from 'next'

// Search and AI answer engines are welcome; naming them keeps that explicit if the default rule changes
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'Bingbot',
  'CCBot',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/', '/admin'] },
      { userAgent: AI_CRAWLERS, allow: '/', disallow: ['/api/', '/admin'] },
    ],
    sitemap: 'https://stackleo.com/sitemap.xml',
    host: 'https://stackleo.com',
  }
}
