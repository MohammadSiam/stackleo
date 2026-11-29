import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/server/adminAuth'
import { fileChunks } from '@/lib/server/knowledge'
import AdminShell from '../../AdminShell'

export const metadata: Metadata = { title: 'Knowledge file' }

// Shows how a file was cut into chunks; an answer's "Open in file" link lands on its chunk
export default async function KnowledgeFilePage({ params }: PageProps<'/admin/knowledge/[id]'>) {
  await requireAdmin()
  const id = Number((await params).id)
  const data = Number.isInteger(id) && id > 0 ? fileChunks(id) : null
  if (!data) notFound()

  return (
    <AdminShell
      current="/admin/knowledge"
      title={data.name}
      subtitle={`${data.chunks.length} ${data.chunks.length === 1 ? 'chunk' : 'chunks'}. Each one repeats the last few lines of the one before, so no fact is cut in half.`}
    >
      <Link href="/admin/knowledge" className="text-orange-500 mb-4 inline-block text-sm font-semibold hover:underline">
        ← All files
      </Link>
      <ol className="flex flex-col gap-3">
        {data.chunks.map((c) => (
          <li
            key={c.idx}
            id={`chunk-${c.idx + 1}`}
            className="border-line bg-card target:border-orange-500 target:ring-2 target:ring-orange-500/40 scroll-mt-6 rounded-2xl border p-4 md:p-5"
          >
            <div className="mb-2 flex items-center gap-2">
              <span className="bg-icon-bg text-orange-500 rounded-full px-2.5 py-0.5 text-xs font-bold">
                Chunk {c.idx + 1}
              </span>
              {!c.embedded && <span className="text-muted text-xs">not processed yet</span>}
            </div>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{c.text}</p>
          </li>
        ))}
      </ol>
    </AdminShell>
  )
}
