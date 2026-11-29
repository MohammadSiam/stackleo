import { isAdmin } from '@/lib/server/adminAuth'
import { EXPORT_LIMIT, exportChats, type ChatRow } from '@/lib/server/chatLog'
import { parseParams, type Params } from '../params'

export const dynamic = 'force-dynamic'

const FILTER_NAMES = { all: 'All', files: 'From files', site: 'Site facts only' }

// YYYY-MM-DD in Dhaka time
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())

function describe(p: Params, count: number, type: 'qa' | 'questions'): string {
  const parts = [FILTER_NAMES[p.src]]
  if (p.q) parts.push(`search "${p.q}"`)
  if (p.v) parts.push('one visitor')
  if (p.c) parts.push('one conversation')
  const what = type === 'qa' ? `${count} questions with answers` : `${count} different questions`
  return `StackLeo chat export, ${today()} · ${parts.join(', ')} · ${what}${
    count >= EXPORT_LIMIT ? ` (first ${EXPORT_LIMIT} only)` : ''
  }`
}

// Q&A pairs as the bot answered them, to check and correct before uploading as knowledge
function qaEntries(rows: ChatRow[]): string[] {
  return rows.map((r) => `Q: ${r.question.trim()}\nA: ${r.answer.trim()}`)
}

// Each question once (ignoring case and spacing), with an empty answer to write by hand
function questionEntries(rows: ChatRow[]): string[] {
  const seen = new Set<string>()
  const entries: string[] = []
  for (const r of rows) {
    const q = r.question.trim().replace(/\s+/g, ' ')
    const key = q.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    entries.push(`Q: ${q}\nA: `)
  }
  return entries
}

export async function GET(req: Request) {
  if (!(await isAdmin())) return new Response('Sign in at /admin first.', { status: 401 })

  const url = new URL(req.url)
  const type = url.searchParams.get('type') === 'questions' ? 'questions' : 'qa'
  const p = parseParams(Object.fromEntries(url.searchParams))
  const rows = exportChats({ q: p.q, visitor: p.v, conversation: p.c, source: p.src })
  const entries = type === 'qa' ? qaEntries(rows) : questionEntries(rows)

  const header = [
    describe(p, entries.length, type),
    type === 'qa'
      ? 'Check every answer before uploading this file to Knowledge: fix wrong ones and delete any personal details.'
      : 'Write an answer after each "A:", delete questions you skip, then upload this file to Knowledge.',
  ].join('\n')

  const filename = `stackleo-chats-${today()}-${type === 'qa' ? 'qa' : 'questions'}.txt`
  return new Response(`${header}\n\n${entries.join('\n\n')}\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
