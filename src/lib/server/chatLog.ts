import { createHmac } from 'node:crypto'
import { getDb, secretSalt } from './db'

const RETENTION_DAYS = 180
const DAY = 86_400_000
let lastPrune = 0

export type ChatStatus = 'ok' | 'cut'

export type ChatRow = {
  id: number
  created_at: number
  conversation_id: string
  ip_hash: string
  lang: string
  model: string
  question: string
  answer: string
  status: ChatStatus
  sources: string | null
  visitor_id: string | null
  prompt_tokens: number | null
  output_tokens: number | null
  cached_tokens: number | null
}

// Token counts Gemini reports for one answer; null on chats saved before they were recorded
export type ChatTokens = { prompt: number; output: number; cached: number }

// fileId is missing on chats saved before it was recorded
export type ChatSource = { fileId?: number; name: string; idx: number; score: number }

export type ChatSourceFilter = 'all' | 'files' | 'site'

// Raw IPs are never stored; the hash still groups one visitor's chats
function hashIp(ip: string): string {
  return createHmac('sha256', secretSalt()).update(ip).digest('hex').slice(0, 16)
}

export function logChat(entry: {
  visitorId: string | null
  conversationId: string
  ip: string
  lang: string
  model: string
  question: string
  answer: string
  status: ChatStatus
  sources: ChatSource[]
  tokens: ChatTokens | null
}): void {
  const db = getDb()
  const now = Date.now()
  db.prepare(
    `INSERT INTO chats (created_at, visitor_id, conversation_id, ip_hash, lang, model, question, answer, status, sources,
                        prompt_tokens, output_tokens, cached_tokens)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    now,
    entry.visitorId,
    entry.conversationId,
    hashIp(entry.ip),
    entry.lang,
    entry.model,
    entry.question,
    entry.answer,
    entry.status,
    entry.sources.length ? JSON.stringify(entry.sources) : null,
    entry.tokens?.prompt ?? null,
    entry.tokens?.output ?? null,
    entry.tokens?.cached ?? null,
  )

  if (now - lastPrune > DAY) {
    lastPrune = now
    db.prepare('DELETE FROM chats WHERE created_at < ?').run(now - RETENTION_DAYS * DAY)
  }
}

export const CHATS_PER_PAGE = 50

export type ChatFilter = { q: string; visitor: string; conversation: string; source: ChatSourceFilter }

function whereClause({ q, visitor, conversation, source }: ChatFilter): { clause: string; args: string[] } {
  const where: string[] = []
  const args: string[] = []
  if (visitor) {
    where.push('visitor_id = ?')
    args.push(visitor)
  }
  if (conversation) {
    where.push('conversation_id = ?')
    args.push(conversation)
  }
  if (source === 'files') where.push('sources IS NOT NULL')
  if (source === 'site') where.push('sources IS NULL')
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
    where.push(`(question LIKE ? ESCAPE '\\' OR answer LIKE ? ESCAPE '\\')`)
    args.push(like, like)
  }
  return { clause: where.length ? `WHERE ${where.join(' AND ')}` : '', args }
}

// Newest first; one visitor's or one conversation's history reads oldest first, like the chat itself
export function listChats(filter: ChatFilter & { page: number }): { rows: ChatRow[]; total: number } {
  const db = getDb()
  const { clause, args } = whereClause(filter)
  const order = filter.visitor || filter.conversation ? 'ASC' : 'DESC'

  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM chats ${clause}`).get(...args) as { total: number }
  const rows = db
    .prepare(`SELECT * FROM chats ${clause} ORDER BY created_at ${order} LIMIT ? OFFSET ?`)
    .all(...args, CHATS_PER_PAGE, (filter.page - 1) * CHATS_PER_PAGE) as ChatRow[]
  return { rows, total }
}

export const EXPORT_LIMIT = 5000

// Oldest first, for the admin's .txt download
export function exportChats(filter: ChatFilter): ChatRow[] {
  const { clause, args } = whereClause(filter)
  return getDb()
    .prepare(`SELECT * FROM chats ${clause} ORDER BY created_at ASC LIMIT ?`)
    .all(...args, EXPORT_LIMIT) as ChatRow[]
}

// One visitor's chats form one thread; chats saved before visitor ids are grouped by conversation
const GROUP = `COALESCE(visitor_id, 'c:' || conversation_id)`

export type ThreadSummary = ChatRow & { questions: number; first_at: number }

// One row per visitor: their latest matching question, newest visitor first
export function listThreads(filter: ChatFilter & { page: number }): { rows: ThreadSummary[]; total: number } {
  const db = getDb()
  const { clause, args } = whereClause(filter)
  const matching = `SELECT *, ${GROUP} AS g FROM chats ${clause}`

  const { total } = db.prepare(`SELECT COUNT(DISTINCT g) AS total FROM (${matching})`).get(...args) as {
    total: number
  }
  const rows = db
    .prepare(
      `WITH m AS (${matching}),
            latest AS (SELECT g, MAX(id) AS last_id FROM m GROUP BY g),
            totals AS (SELECT ${GROUP} AS g, COUNT(*) AS questions, MIN(created_at) AS first_at FROM chats GROUP BY 1)
       SELECT m.*, t.questions, t.first_at
       FROM latest l JOIN m ON m.id = l.last_id JOIN totals t ON t.g = l.g
       ORDER BY m.id DESC LIMIT ? OFFSET ?`,
    )
    .all(...args, CHATS_PER_PAGE, (filter.page - 1) * CHATS_PER_PAGE) as ThreadSummary[]
  return { rows, total }
}

export type TokenStats = {
  measured: number
  avgPrompt: number
  avgOutput: number
  avgPromptWithFiles: number | null
  avgPromptSiteOnly: number | null
  avgNotes: number | null
}

// Average tokens per question over the chats that recorded them; comparing answers with and
// without file chunks shows what the chunks cost
export function tokenStats(): TokenStats {
  const row = getDb()
    .prepare(
      `SELECT
         COUNT(*) AS measured,
         AVG(prompt_tokens) AS avgPrompt,
         AVG(output_tokens) AS avgOutput,
         AVG(CASE WHEN sources IS NOT NULL THEN prompt_tokens END) AS avgPromptWithFiles,
         AVG(CASE WHEN sources IS NULL THEN prompt_tokens END) AS avgPromptSiteOnly,
         AVG(CASE WHEN sources IS NOT NULL THEN json_array_length(sources) END) AS avgNotes
       FROM chats WHERE prompt_tokens IS NOT NULL`,
    )
    .get() as Record<keyof TokenStats, number | null>
  const round = (n: number | null) => (n === null ? null : Math.round(n))
  return {
    measured: row.measured ?? 0,
    avgPrompt: round(row.avgPrompt) ?? 0,
    avgOutput: round(row.avgOutput) ?? 0,
    avgPromptWithFiles: round(row.avgPromptWithFiles),
    avgPromptSiteOnly: round(row.avgPromptSiteOnly),
    avgNotes: row.avgNotes === null ? null : Math.round(row.avgNotes * 10) / 10,
  }
}

// Midnight in Dhaka (UTC+6, no daylight saving) as a timestamp
function dhakaMidnight(now: number): number {
  const offset = 6 * 3_600_000
  return Math.floor((now + offset) / DAY) * DAY - offset
}

export function chatStats(): { today: number; total: number; visitors: number; fromFiles: number; siteOnly: number } {
  return getDb()
    .prepare(
      `SELECT
         COALESCE(SUM(created_at >= ?), 0) AS today,
         COUNT(*) AS total,
         COUNT(DISTINCT ${GROUP}) AS visitors,
         COALESCE(SUM(sources IS NOT NULL), 0) AS fromFiles,
         COALESCE(SUM(sources IS NULL), 0) AS siteOnly
       FROM chats`,
    )
    .get(dhakaMidnight(Date.now())) as { today: number; total: number; visitors: number; fromFiles: number; siteOnly: number }
}
