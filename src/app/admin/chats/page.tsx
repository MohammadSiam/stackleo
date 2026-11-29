import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/lib/server/adminAuth'
import {
  CHATS_PER_PAGE,
  chatStats,
  listChats,
  type ChatRow,
  type ChatSource,
  type ChatSourceFilter,
} from '@/lib/server/chatLog'
import { chunkKey, resolveChunks, type ResolvedChunk } from '@/lib/server/knowledge'
import AdminShell from '../AdminShell'

export const metadata: Metadata = { title: 'Chats' }

const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' })

type Params = { q: string; c: string; src: ChatSourceFilter; page: number }

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? ''
}

function href(p: Params): string {
  const sp = new URLSearchParams()
  if (p.q) sp.set('q', p.q)
  if (p.c) sp.set('c', p.c)
  if (p.src !== 'all') sp.set('src', p.src)
  if (p.page > 1) sp.set('page', String(p.page))
  const qs = sp.toString()
  return qs ? `/admin/chats?${qs}` : '/admin/chats'
}

function sourcesOf(row: ChatRow): ChatSource[] {
  if (!row.sources) return []
  try {
    return JSON.parse(row.sources) as ChatSource[]
  } catch {
    return []
  }
}

function Stat({ label, value, note, tone }: { label: string; value: number; note?: string; tone?: 'accent' }) {
  return (
    <div className="border-line bg-panel rounded-2xl border p-4">
      <div className="text-muted text-xs font-medium tracking-wide uppercase">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${tone === 'accent' ? 'text-accent-text' : ''}`}>{value}</div>
      {note && <div className="text-muted mt-0.5 text-xs">{note}</div>}
    </div>
  )
}

function SourceChip({ source, chunk }: { source: ChatSource; chunk: ResolvedChunk | undefined }) {
  return (
    <details className="group w-full">
      <summary className="border-line bg-panel hover:border-accent inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs select-none">
        <span aria-hidden="true">📄</span>
        <span className="font-medium break-all">{source.name}</span>
        <span className="text-muted">· chunk {source.idx + 1}</span>
        <span className="text-accent-text font-semibold">{Math.round(source.score * 100)}%</span>
        <span className="text-muted transition-transform group-open:rotate-180" aria-hidden="true">
          ▾
        </span>
      </summary>
      <div className="border-line bg-panel-2 mt-2 rounded-xl border p-3">
        {chunk ? (
          <>
            {chunk.changed && (
              <p className="text-accent-text mb-2 text-xs">
                This file was replaced after the answer; showing the same chunk of the current version.
              </p>
            )}
            <p className="max-h-60 overflow-y-auto text-xs leading-relaxed whitespace-pre-wrap">{chunk.text}</p>
            <Link
              href={`/admin/knowledge/${chunk.fileId}#chunk-${source.idx + 1}`}
              className="text-accent-text mt-2 inline-block text-xs font-semibold hover:underline"
            >
              Open in file →
            </Link>
          </>
        ) : (
          <p className="text-muted text-xs">This file has been deleted.</p>
        )}
      </div>
    </details>
  )
}

function ChatCard({
  row,
  chunks,
  showConversation,
}: {
  row: ChatRow
  chunks: Map<string, ResolvedChunk>
  showConversation: boolean
}) {
  const sources = sourcesOf(row)
  return (
    <li className="border-line bg-panel rounded-2xl border p-4 md:p-5">
      <div className="text-muted mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span>{time.format(row.created_at)}</span>
        <span className="bg-panel-2 rounded-md px-1.5 py-0.5 font-semibold uppercase">{row.lang}</span>
        <span title="Visitor, from a hash of their IP">visitor {row.ip_hash.slice(0, 6)}</span>
        {row.status === 'cut' && (
          <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-amber-600">answer cut off</span>
        )}
        {showConversation && (
          <Link
            href={href({ q: '', c: row.conversation_id, src: 'all', page: 1 })}
            className="text-accent-text ml-auto font-semibold hover:underline"
          >
            Whole conversation →
          </Link>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="grad-bg max-w-[85%] self-end rounded-2xl rounded-br-md px-4 py-2.5 text-sm font-medium whitespace-pre-wrap text-white">
          {row.question}
        </div>
        <div className="bg-bot max-w-[85%] self-start rounded-2xl rounded-bl-md px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">
          {row.answer}
        </div>
      </div>

      <div className="mt-3 flex flex-col items-start gap-2">
        {sources.length ? (
          sources.map((s) => <SourceChip key={chunkKey(s)} source={s} chunk={chunks.get(chunkKey(s))} />)
        ) : (
          <span className="text-muted bg-panel-2 rounded-full px-3 py-1 text-xs">
            From site facts only: no file matched
          </span>
        )}
      </div>
      <div className="text-muted mt-2 text-right text-[11px]">{row.model}</div>
    </li>
  )
}

const FILTERS: { value: ChatSourceFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'files', label: 'From files' },
  { value: 'site', label: 'Site facts only' },
]

export default async function ChatsPage({ searchParams }: PageProps<'/admin/chats'>) {
  await requireAdmin()

  const sp = await searchParams
  const srcParam = first(sp.src)
  const params: Params = {
    q: first(sp.q).slice(0, 200),
    c: first(sp.c).slice(0, 64),
    src: srcParam === 'files' || srcParam === 'site' ? srcParam : 'all',
    page: Math.max(1, Number.parseInt(first(sp.page), 10) || 1),
  }
  const { rows, total } = listChats({ q: params.q, conversation: params.c, source: params.src, page: params.page })
  const pages = Math.max(1, Math.ceil(total / CHATS_PER_PAGE))
  const stats = chatStats()
  const chunks = resolveChunks(rows.flatMap(sourcesOf))
  const filesShare = stats.total ? Math.round((stats.fromFiles / stats.total) * 100) : 0

  return (
    <AdminShell
      current="/admin/chats"
      title="Chats"
      subtitle="What visitors asked the site chat, and where each answer came from. Kept for 180 days."
    >
      {!params.c && (
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Today" value={stats.today} note="Dhaka time" />
          <Stat label="All questions" value={stats.total} />
          <Stat label="From files" value={stats.fromFiles} note={`${filesShare}% of answers`} tone="accent" />
          <Stat label="Site facts only" value={stats.siteOnly} note="Ideas for new files" />
        </div>
      )}

      {params.c ? (
        <div className="mb-4 flex items-center gap-3 text-sm">
          <Link href="/admin/chats" className="text-accent-text font-semibold hover:underline">
            ← All chats
          </Link>
          <span className="text-muted">
            One conversation · {total} {total === 1 ? 'message' : 'messages'}
          </span>
        </div>
      ) : (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="border-line bg-panel flex rounded-xl border p-1">
            {FILTERS.map((f) => (
              <Link
                key={f.value}
                href={href({ ...params, src: f.value, page: 1 })}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                  params.src === f.value ? 'bg-accent-soft text-accent-text' : 'text-muted hover:text-fg'
                }`}
              >
                {f.label}
              </Link>
            ))}
          </div>
          <form action="/admin/chats" className="flex min-w-0 flex-1 gap-2 sm:max-w-sm sm:flex-none md:ml-auto">
            {params.src !== 'all' && <input type="hidden" name="src" value={params.src} />}
            <input
              name="q"
              defaultValue={params.q}
              placeholder="Search questions and answers"
              className="border-line bg-panel focus:border-accent min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm outline-none"
            />
            <button className="grad-bg rounded-xl px-4 py-2 text-sm font-semibold text-white">Search</button>
          </form>
        </div>
      )}

      {params.q && !params.c && (
        <p className="text-muted mb-3 text-sm">
          {total} {total === 1 ? 'result' : 'results'} for “{params.q}” ·{' '}
          <Link href={href({ ...params, q: '', page: 1 })} className="text-accent-text hover:underline">
            clear
          </Link>
        </p>
      )}

      {rows.length === 0 ? (
        <div className="border-line text-muted rounded-2xl border border-dashed p-10 text-center text-sm">
          No chats here yet.
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <ChatCard key={r.id} row={r} chunks={chunks} showConversation={!params.c} />
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-2 text-sm">
          <Link
            href={href({ ...params, page: params.page - 1 })}
            aria-disabled={params.page <= 1}
            className={`border-line bg-panel rounded-lg border px-3 py-1.5 ${params.page <= 1 ? 'pointer-events-none opacity-40' : 'hover:border-accent'}`}
          >
            ← Previous
          </Link>
          <span className="text-muted px-2">
            Page {params.page} of {pages}
          </span>
          <Link
            href={href({ ...params, page: params.page + 1 })}
            aria-disabled={params.page >= pages}
            className={`border-line bg-panel rounded-lg border px-3 py-1.5 ${params.page >= pages ? 'pointer-events-none opacity-40' : 'hover:border-accent'}`}
          >
            Next →
          </Link>
        </nav>
      )}
    </AdminShell>
  )
}
