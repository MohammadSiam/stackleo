import type { Metadata } from 'next'
import Link from 'next/link'
import { Fragment } from 'react'
import { requireAdmin } from '@/lib/server/adminAuth'
import {
  CHATS_PER_PAGE,
  chatStats,
  listChats,
  listThreads,
  tokenStats,
  type ChatRow,
  type ChatSource,
  type ChatSourceFilter,
  type ThreadSummary,
  type TokenStats,
} from '@/lib/server/chatLog'
import { chunkKey, resolveChunks, type ResolvedChunk } from '@/lib/server/knowledge'
import AdminShell from '../AdminShell'
import { exportHref, href, parseParams, type Params } from './params'

export const metadata: Metadata = { title: 'Chats' }

const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' })

const FILTERS: { value: ChatSourceFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'files', label: 'From files' },
  { value: 'site', label: 'Site facts only' },
]

function sourcesOf(row: ChatRow): ChatSource[] {
  if (!row.sources) return []
  try {
    return JSON.parse(row.sources) as ChatSource[]
  } catch {
    return []
  }
}

const visitorLabel = (row: ChatRow) => (row.visitor_id ?? row.ip_hash).slice(0, 6)

// Link to a visitor's whole thread; chats saved before visitor ids open by conversation
function threadHref(row: ChatRow): string {
  const base: Params = { q: '', v: '', c: '', src: 'all', page: 1 }
  return href(row.visitor_id ? { ...base, v: row.visitor_id } : { ...base, c: row.conversation_id })
}

function Stat({ label, value, note, tone }: { label: string; value: number; note?: string; tone?: 'accent' }) {
  return (
    <div className="border-line bg-card rounded-2xl border p-4">
      <div className="text-muted text-xs font-medium tracking-wide uppercase">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${tone === 'accent' ? 'text-orange-500' : ''}`}>{value}</div>
      {note && <div className="text-muted mt-0.5 text-xs">{note}</div>}
    </div>
  )
}

const num = new Intl.NumberFormat('en-US')

function TokenSummary({ t }: { t: TokenStats }) {
  if (t.measured === 0) {
    return <p className="text-muted mb-6 text-xs">Token use shows here once new chats come in.</p>
  }
  return (
    <div className="border-line bg-card text-muted mb-6 flex flex-wrap gap-x-6 gap-y-1 rounded-2xl border px-4 py-3 text-xs">
      <span>
        Tokens per question, average of {num.format(t.measured)}:{' '}
        <b className="text-fg">{num.format(t.avgPrompt)}</b> in, <b className="text-fg">{num.format(t.avgOutput)}</b>{' '}
        out
      </span>
      {t.avgPromptSiteOnly !== null && <span>Site facts only: {num.format(t.avgPromptSiteOnly)} in</span>}
      {t.avgPromptWithFiles !== null && (
        <span>
          With file chunks: {num.format(t.avgPromptWithFiles)} in ({t.avgNotes} chunks on average)
        </span>
      )}
    </div>
  )
}

function Avatar({ row }: { row: ChatRow }) {
  return (
    <span className="bg-icon-bg flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-orange-500 uppercase">
      {visitorLabel(row).slice(0, 2)}
    </span>
  )
}

function SourceChip({ source, chunk }: { source: ChatSource; chunk: ResolvedChunk | undefined }) {
  return (
    <details className="group w-full">
      <summary className="border-line bg-card inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full border px-3 py-1 text-xs select-none hover:border-orange-500 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true">📄</span>
        <span className="font-medium break-all">{source.name}</span>
        <span className="text-muted">· chunk {source.idx + 1}</span>
        <span className="font-semibold text-orange-500">{Math.round(source.score * 100)}%</span>
        <span className="text-muted transition-transform group-open:rotate-180" aria-hidden="true">
          ▾
        </span>
      </summary>
      <div className="border-line bg-sect mt-2 rounded-xl border p-3">
        {chunk ? (
          <>
            {chunk.changed && (
              <p className="mb-2 text-xs text-orange-500">
                This file was replaced after the answer; showing the same chunk of the current version.
              </p>
            )}
            <p className="max-h-60 overflow-y-auto text-xs leading-relaxed whitespace-pre-wrap">{chunk.text}</p>
            <Link
              href={`/admin/knowledge/${chunk.fileId}#chunk-${source.idx + 1}`}
              className="mt-2 inline-block text-xs font-semibold text-orange-500 hover:underline"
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

// One card per visitor in the list: their latest question and answer
function ThreadCard({ row }: { row: ThreadSummary }) {
  const files = [...new Set(sourcesOf(row).map((s) => s.name))]
  return (
    <li>
      <Link
        href={threadHref(row)}
        className="border-line bg-card group block rounded-2xl border p-4 transition-colors hover:border-orange-500 md:p-5"
      >
        <div className="mb-3 flex items-center gap-3">
          <Avatar row={row} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              Visitor {visitorLabel(row)}
              <span className="bg-sect text-muted rounded-md px-1.5 py-0.5 text-[11px] font-semibold uppercase">
                {row.lang}
              </span>
              <span className="bg-icon-bg rounded-full px-2 py-0.5 text-[11px] font-semibold text-orange-500">
                {row.questions} {row.questions === 1 ? 'question' : 'questions'}
              </span>
            </div>
            <div className="text-muted text-xs">
              Last message {time.format(row.created_at)}
              {row.questions > 1 && <> · first {time.format(row.first_at)}</>}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="grad-bg max-w-[85%] self-end rounded-2xl rounded-br-md px-4 py-2.5 text-sm font-medium whitespace-pre-wrap text-white">
            {row.question}
          </div>
          <div className="bg-card-hi line-clamp-3 max-w-[85%] self-start rounded-2xl rounded-bl-md px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">
            {row.answer}
          </div>
        </div>

        <div className="text-muted mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span>{files.length ? `📄 ${files.join(', ')}` : 'From site facts only'}</span>
          <span className="ml-auto font-semibold text-orange-500 group-hover:underline">Open conversation →</span>
        </div>
      </Link>
    </li>
  )
}

// One question and answer inside a visitor's thread, read like the chat itself
function ThreadMessage({ row, chunks }: { row: ChatRow; chunks: Map<string, ResolvedChunk> }) {
  const sources = sourcesOf(row)
  return (
    <li className="flex flex-col gap-1.5">
      <div className="grad-bg max-w-[85%] self-end rounded-2xl rounded-br-md px-4 py-2.5 text-sm font-medium whitespace-pre-wrap text-white">
        {row.question}
      </div>
      <div className="text-muted self-end text-[11px]">
        {time.format(row.created_at)} · {row.lang.toUpperCase()}
      </div>
      <div className="bg-card-hi max-w-[85%] self-start rounded-2xl rounded-bl-md px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">
        {row.answer}
      </div>
      <div className="flex max-w-[85%] flex-col items-start gap-1.5">
        {sources.length ? (
          sources.map((s) => <SourceChip key={chunkKey(s)} source={s} chunk={chunks.get(chunkKey(s))} />)
        ) : (
          <span className="text-muted text-[11px]">From site facts only · {row.model}</span>
        )}
        {row.prompt_tokens !== null && (
          <span className="text-muted text-[11px]">
            {num.format(row.prompt_tokens)} tokens in · {num.format(row.output_tokens ?? 0)} out
          </span>
        )}
        {row.status === 'cut' && (
          <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[11px] text-amber-600">answer cut off</span>
        )}
      </div>
    </li>
  )
}

function Downloads({ params }: { params: Params }) {
  const btn =
    'border-line bg-card rounded-lg border px-2.5 py-1 font-semibold text-orange-500 hover:border-orange-500'
  return (
    <div className="text-muted mb-4 flex flex-wrap items-center gap-2 text-xs">
      <span>{params.v || params.c ? 'Download this conversation' : 'Download the chats shown'} as .txt:</span>
      {/* Plain links: the route sends the file as an attachment */}
      <a href={exportHref(params, 'qa')} className={btn}>
        Questions + answers
      </a>
      <a href={exportHref(params, 'questions')} className={btn}>
        Questions only
      </a>
      <span>Check and correct the file before uploading it to Knowledge.</span>
    </div>
  )
}

function Pager({ params, page, pages }: { params: Params; page: number; pages: number }) {
  if (pages <= 1) return null
  const btn = 'border-line bg-card rounded-lg border px-3 py-1.5 hover:border-orange-500'
  return (
    <nav className="mt-6 flex items-center justify-center gap-2 text-sm">
      <Link
        href={href({ ...params, page: page - 1 })}
        aria-disabled={page <= 1}
        className={`${btn} ${page <= 1 ? 'pointer-events-none opacity-40' : ''}`}
      >
        ← Previous
      </Link>
      <span className="text-muted px-2">
        Page {page} of {pages}
      </span>
      <Link
        href={href({ ...params, page: page + 1 })}
        aria-disabled={page >= pages}
        className={`${btn} ${page >= pages ? 'pointer-events-none opacity-40' : ''}`}
      >
        Next →
      </Link>
    </nav>
  )
}

function ThreadView({ params }: { params: Params }) {
  const { rows, total } = listChats({ q: '', visitor: params.v, conversation: params.c, source: 'all', page: params.page })
  const chunks = resolveChunks(rows.flatMap(sourcesOf))
  const pages = Math.max(1, Math.ceil(total / CHATS_PER_PAGE))
  const head = rows[0]

  return (
    <>
      <Link href="/admin/chats" className="mb-4 inline-block text-sm font-semibold text-orange-500 hover:underline">
        ← All visitors
      </Link>

      {head ? (
        <div className="border-line bg-card rounded-2xl border">
          <div className="border-line flex items-center gap-3 border-b p-4 md:px-5">
            <Avatar row={head} />
            <div>
              <div className="text-sm font-semibold">
                Visitor {visitorLabel(head)} · {total} {total === 1 ? 'question' : 'questions'}
              </div>
              <div className="text-muted text-xs">First message {time.format(head.created_at)}</div>
            </div>
          </div>
          <ol className="flex flex-col gap-5 p-4 md:p-5">
            {rows.map((r, i) => (
              <Fragment key={r.id}>
                {/* Each page load in the widget is a new conversation; mark where a later visit starts */}
                {i > 0 && r.conversation_id !== rows[i - 1].conversation_id && (
                  <li className="text-muted flex items-center gap-3 text-xs" aria-hidden="true">
                    <span className="bg-line h-px flex-1" />
                    New visit · {time.format(r.created_at)}
                    <span className="bg-line h-px flex-1" />
                  </li>
                )}
                <ThreadMessage row={r} chunks={chunks} />
              </Fragment>
            ))}
          </ol>
        </div>
      ) : (
        <div className="border-line text-muted rounded-2xl border border-dashed p-10 text-center text-sm">
          No messages from this visitor.
        </div>
      )}

      <div className="mt-4">{total > 0 && <Downloads params={params} />}</div>
      <Pager params={params} page={params.page} pages={pages} />
    </>
  )
}

function ListView({ params }: { params: Params }) {
  const { rows, total } = listThreads({ q: params.q, visitor: '', conversation: '', source: params.src, page: params.page })
  const stats = chatStats()
  const tokens = tokenStats()
  const pages = Math.max(1, Math.ceil(total / CHATS_PER_PAGE))
  const filesShare = stats.total ? Math.round((stats.fromFiles / stats.total) * 100) : 0

  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Today" value={stats.today} note="questions, Dhaka time" />
        <Stat label="Visitors" value={stats.visitors} note={`${stats.total} questions in all`} />
        <Stat label="From files" value={stats.fromFiles} note={`${filesShare}% of answers`} tone="accent" />
        <Stat label="Site facts only" value={stats.siteOnly} note="Ideas for new files" />
      </div>
      <TokenSummary t={tokens} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="border-line bg-card flex rounded-xl border p-1">
          {FILTERS.map((f) => (
            <Link
              key={f.value}
              href={href({ ...params, src: f.value, page: 1 })}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                params.src === f.value ? 'bg-icon-bg text-orange-500' : 'text-muted hover:text-fg'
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
            className="border-line bg-card min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm outline-none focus:border-orange-500"
          />
          <button className="grad-bg rounded-xl px-4 py-2 text-sm font-semibold text-white">Search</button>
        </form>
      </div>

      {params.q && (
        <p className="text-muted mb-3 text-sm">
          {total} {total === 1 ? 'visitor' : 'visitors'} asked about “{params.q}” ·{' '}
          <Link href={href({ ...params, q: '', page: 1 })} className="text-orange-500 hover:underline">
            clear
          </Link>
        </p>
      )}

      {total > 0 && <Downloads params={params} />}

      {rows.length === 0 ? (
        <div className="border-line text-muted rounded-2xl border border-dashed p-10 text-center text-sm">
          No chats here yet.
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <ThreadCard key={r.id} row={r} />
          ))}
        </ul>
      )}

      <Pager params={params} page={params.page} pages={pages} />
    </>
  )
}

export default async function ChatsPage({ searchParams }: PageProps<'/admin/chats'>) {
  await requireAdmin()
  const params = parseParams(await searchParams)
  const thread = Boolean(params.v || params.c)

  return (
    <AdminShell
      current="/admin/chats"
      title="Chats"
      subtitle={
        thread
          ? 'Everything this visitor asked, oldest first, and where each answer came from.'
          : 'One card per visitor with their latest question. Open a card to read the whole conversation. Kept for 180 days.'
      }
    >
      {thread ? <ThreadView params={params} /> : <ListView params={params} />}
    </AdminShell>
  )
}
