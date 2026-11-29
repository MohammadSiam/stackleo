import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/server/adminAuth'
import { fileChunks } from '@/lib/server/knowledge'
import AdminNav from '../../AdminNav'

export const metadata: Metadata = { title: 'Knowledge file' }

// Shows how a file was cut into chunks, to check what the bot will read
export default async function KnowledgeFilePage({ params }: PageProps<'/admin/knowledge/[id]'>) {
  await requireAdmin()
  const id = Number((await params).id)
  const data = Number.isInteger(id) && id > 0 ? fileChunks(id) : null
  if (!data) notFound()

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <AdminNav current="/admin/knowledge" />
      <Link href="/admin/knowledge" className="text-sm text-orange-700 underline">
        ← All files
      </Link>
      <h1 className="mt-2 mb-4 text-xl font-bold break-all">{data.name}</h1>
      <ol className="flex flex-col gap-3">
        {data.chunks.map((c) => (
          <li key={c.idx} className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="mb-2 text-xs text-gray-500">
              Chunk {c.idx + 1} {c.embedded ? '' : '· not processed yet'}
            </div>
            <p className="text-sm whitespace-pre-wrap">{c.text}</p>
          </li>
        ))}
      </ol>
    </main>
  )
}
