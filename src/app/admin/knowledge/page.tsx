import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/lib/server/adminAuth'
import { EMBED_MODEL } from '@/lib/server/embeddings'
import { ensureKnowledge, listFiles, startWorker, type KnowledgeFile } from '@/lib/server/knowledge'
import AdminShell from '../AdminShell'
import ConfirmButton from '../ConfirmButton'
import AutoRefresh from './AutoRefresh'
import UploadForm from './UploadForm'
import { remove, retry, toggle } from './actions'

export const metadata: Metadata = { title: 'Knowledge' }

const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' })

const PILL = {
  green: 'bg-green-500/15 text-green-600',
  blue: 'bg-blue-500/15 text-blue-500',
  red: 'bg-red-500/15 text-red-500',
  amber: 'bg-amber-500/15 text-amber-600',
  gray: 'bg-sect text-muted',
}

function status(f: KnowledgeFile): { label: string; tone: keyof typeof PILL } {
  if (f.status === 'processing') return { label: 'Processing', tone: 'blue' }
  if (f.status === 'error') return { label: 'Failed', tone: 'red' }
  if (f.model !== EMBED_MODEL) return { label: 'Old model: upload again', tone: 'amber' }
  return f.enabled ? { label: 'In use', tone: 'green' } : { label: 'Off', tone: 'gray' }
}

const btn = 'border-line hover:border-orange-500 rounded-lg border px-3 py-1.5 text-sm font-medium'

function FileCard({ f }: { f: KnowledgeFile }) {
  const s = status(f)
  const progress = f.chunks ? Math.round((f.embedded / f.chunks) * 100) : 0
  return (
    <li className="border-line bg-card rounded-2xl border p-4 md:p-5">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <div className="bg-icon-bg text-orange-500 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg">
          📄
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/admin/knowledge/${f.id}`} className="font-semibold break-all hover:underline">
              {f.name}
            </Link>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${PILL[s.tone]}`}>{s.label}</span>
            {f.system === 1 && (
              <span className="bg-icon-bg rounded-full px-2 py-0.5 text-xs font-semibold text-orange-500">
                Built from the site · updates itself
              </span>
            )}
          </div>
          <div className="text-muted mt-1 flex flex-wrap gap-x-3 text-xs">
            <span>{f.chunks} chunks</span>
            <span>{(f.size / 1024).toFixed(1)} KB</span>
            <span>{time.format(f.created_at)}</span>
          </div>
          {f.status === 'processing' && (
            <div className="mt-2 flex items-center gap-2">
              <div className="bg-sect h-1.5 flex-1 overflow-hidden rounded-full">
                <div className="grad-bg h-full rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-muted text-xs">
                {f.embedded}/{f.chunks}
              </span>
            </div>
          )}
          {f.status === 'error' && f.error && <p className="mt-1 text-xs text-red-500">{f.error}</p>}
        </div>

        <div className="flex items-center gap-2">
          <Link href={`/admin/knowledge/${f.id}`} className={btn}>
            View
          </Link>
          {f.status === 'error' && (
            <form action={retry}>
              <input type="hidden" name="id" value={f.id} />
              <button className={btn}>Retry</button>
            </form>
          )}
          {f.status === 'ready' && f.system === 0 && (
            <form action={toggle}>
              <input type="hidden" name="id" value={f.id} />
              <input type="hidden" name="enabled" value={f.enabled ? '0' : '1'} />
              <button className={btn}>{f.enabled ? 'Turn off' : 'Turn on'}</button>
            </form>
          )}
          {f.system === 0 && (
          <form action={remove}>
            <input type="hidden" name="id" value={f.id} />
            <ConfirmButton
              message={`Delete “${f.name}”? The bot stops using it right away.`}
              className="rounded-lg border border-red-500/30 px-3 py-1.5 text-sm font-medium text-red-500 hover:bg-red-500/10"
            >
              Delete
            </ConfirmButton>
          </form>
          )}
        </div>
      </div>
    </li>
  )
}

export default async function KnowledgePage() {
  await requireAdmin()
  // Brings the site facts file and old chunk sizes up to date, and resumes processing a restart interrupted
  ensureKnowledge()
  startWorker()
  const files = listFiles()
  const processing = files.some((f) => f.status === 'processing')
  const inUse = files.filter((f) => f.status === 'ready' && f.enabled && f.model === EMBED_MODEL)

  return (
    <AdminShell
      current="/admin/knowledge"
      title="Knowledge"
      subtitle={
        <>
          The chat bot reads the parts of these files that match a question. {inUse.length} of {files.length}{' '}
          {files.length === 1 ? 'file is' : 'files are'} in use, {inUse.reduce((n, f) => n + f.chunks, 0)} chunks.
        </>
      }
    >
      <AutoRefresh active={processing} />
      <UploadForm />

      {files.length === 0 ? (
        <div className="border-line text-muted mt-4 rounded-2xl border border-dashed p-10 text-center text-sm">
          No files yet. Upload a .txt file above.
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {files.map((f) => (
            <FileCard key={f.id} f={f} />
          ))}
        </ul>
      )}
    </AdminShell>
  )
}
