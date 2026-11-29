import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/lib/server/adminAuth'
import { EMBED_MODEL } from '@/lib/server/embeddings'
import { listFiles, startWorker, type KnowledgeFile } from '@/lib/server/knowledge'
import AdminNav from '../AdminNav'
import ConfirmButton from '../ConfirmButton'
import AutoRefresh from './AutoRefresh'
import UploadForm from './UploadForm'
import { remove, retry, toggle } from './actions'

export const metadata: Metadata = { title: 'Knowledge' }

const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' })

function StatusBadge({ f }: { f: KnowledgeFile }) {
  if (f.status === 'processing') {
    return (
      <span className="rounded bg-blue-100 px-1.5 py-0.5 text-blue-800">
        processing {f.embedded}/{f.chunks}
      </span>
    )
  }
  if (f.status === 'error') return <span className="rounded bg-red-100 px-1.5 py-0.5 text-red-800">failed</span>
  if (f.model !== EMBED_MODEL) {
    return <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">old model, upload again</span>
  }
  return f.enabled ? (
    <span className="rounded bg-green-100 px-1.5 py-0.5 text-green-800">in use</span>
  ) : (
    <span className="rounded bg-gray-200 px-1.5 py-0.5 text-gray-700">off</span>
  )
}

export default async function KnowledgePage() {
  await requireAdmin()
  // Resumes processing that a restart or deploy interrupted
  startWorker()
  const files = listFiles()
  const processing = files.some((f) => f.status === 'processing')

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <AdminNav current="/admin/knowledge" />
      <AutoRefresh active={processing} />

      <h1 className="mb-1 text-xl font-bold">Knowledge files</h1>
      <p className="mb-4 text-sm text-gray-600">
        The chat bot reads matching parts of these files when it answers. Turn a file off or delete it and the bot stops
        using it right away.
      </p>

      <UploadForm />

      {files.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-500">
          No files yet.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {files.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-gray-200 bg-white p-4">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/knowledge/${f.id}`} className="font-semibold break-all hover:underline">
                  {f.name}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                  <StatusBadge f={f} />
                  <span>{f.chunks} chunks</span>
                  <span>{(f.size / 1024).toFixed(1)} KB</span>
                  <span>{time.format(f.created_at)}</span>
                </div>
                {f.status === 'error' && f.error && <p className="mt-1 text-xs text-red-700">{f.error}</p>}
              </div>

              <div className="flex items-center gap-2 text-sm">
                {f.status === 'error' && (
                  <form action={retry}>
                    <input type="hidden" name="id" value={f.id} />
                    <button className="rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-gray-50">Retry</button>
                  </form>
                )}
                {f.status === 'ready' && (
                  <form action={toggle}>
                    <input type="hidden" name="id" value={f.id} />
                    <input type="hidden" name="enabled" value={f.enabled ? '0' : '1'} />
                    <button className="rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-gray-50">
                      {f.enabled ? 'Turn off' : 'Turn on'}
                    </button>
                  </form>
                )}
                <form action={remove}>
                  <input type="hidden" name="id" value={f.id} />
                  <ConfirmButton
                    message={`Delete “${f.name}”? The bot stops using it right away.`}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
