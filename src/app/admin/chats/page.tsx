import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/lib/server/adminAuth'
import { CHATS_PER_PAGE, listChats, type ChatSource } from '@/lib/server/chatLog'
import AdminNav from '../AdminNav'

export const metadata: Metadata = { title: 'Chats' }

const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' })

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? ''
}

function pageHref(params: { q: string; c: string; page: number }): string {
  const sp = new URLSearchParams()
  if (params.q) sp.set('q', params.q)
  if (params.c) sp.set('c', params.c)
  if (params.page > 1) sp.set('page', String(params.page))
  const qs = sp.toString()
  return qs ? `/admin/chats?${qs}` : '/admin/chats'
}

export default async function ChatsPage({ searchParams }: PageProps<'/admin/chats'>) {
  await requireAdmin()

  const sp = await searchParams
  const q = first(sp.q).slice(0, 200)
  const c = first(sp.c).slice(0, 64)
  const page = Math.max(1, Number.parseInt(first(sp.page), 10) || 1)
  const { rows, total } = listChats({ q, conversation: c, page })
  const pages = Math.max(1, Math.ceil(total / CHATS_PER_PAGE))

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <AdminNav current="/admin/chats" />
      <header className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-xl font-bold">Chats</h1>
        <form action="/admin/chats" className="flex gap-2">
          {c && <input type="hidden" name="c" value={c} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search questions and answers"
            className="w-60 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500"
          />
          <button className="rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white">Search</button>
        </form>
      </header>

      <p className="mb-4 text-sm text-gray-600">
        {c ? (
          <>
            One conversation · {total} {total === 1 ? 'message' : 'messages'} ·{' '}
            <Link href={pageHref({ q, c: '', page: 1 })} className="text-orange-700 underline">
              all chats
            </Link>
          </>
        ) : (
          <>
            {total} {total === 1 ? 'question' : 'questions'}
            {q && <> matching “{q}”</>} · kept for 180 days
          </>
        )}
      </p>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-500">No chats yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-xl border border-gray-200 bg-white p-4">
              <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                <span>{time.format(r.created_at)}</span>
                <span className="rounded bg-gray-100 px-1.5 py-0.5 uppercase">{r.lang}</span>
                <span>{r.model}</span>
                <span title="Visitor (hashed)">visitor {r.ip_hash.slice(0, 6)}</span>
                {r.status === 'cut' && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">answer cut off</span>
                )}
                {!c && (
                  <Link href={pageHref({ q: '', c: r.conversation_id, page: 1 })} className="ml-auto text-orange-700 underline">
                    conversation
                  </Link>
                )}
              </div>
              <p className="whitespace-pre-wrap font-semibold">{r.question}</p>
              <p className="mt-2 whitespace-pre-wrap border-l-2 border-orange-300 pl-3 text-sm text-gray-700">{r.answer}</p>
              <p className="mt-2 text-xs text-gray-500">
                {r.sources
                  ? `From files: ${(JSON.parse(r.sources) as ChatSource[]).map((x) => `${x.name} #${x.idx + 1} (${x.score.toFixed(2)})`).join(', ')}`
                  : 'From site facts only'}
              </p>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-4 text-sm">
          {page > 1 ? (
            <Link href={pageHref({ q, c, page: page - 1 })} className="text-orange-700 underline">
              ← Newer
            </Link>
          ) : (
            <span className="text-gray-400">← Newer</span>
          )}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={pageHref({ q, c, page: page + 1 })} className="text-orange-700 underline">
              Older →
            </Link>
          ) : (
            <span className="text-gray-400">Older →</span>
          )}
        </nav>
      )}
    </main>
  )
}
