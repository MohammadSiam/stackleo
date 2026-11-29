import { siteKnowledge } from '@/lib/siteKnowledge'

export const dynamic = 'force-static'

// llms.txt (llmstxt.org): a plain summary of the site for AI assistants and answer engines
export function GET() {
  return new Response(siteKnowledge(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
