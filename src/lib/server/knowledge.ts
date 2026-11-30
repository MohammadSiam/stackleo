import { createHash } from 'node:crypto'
import { siteKnowledge } from '@/lib/siteKnowledge'
import { CHUNKING_VERSION, chunkText } from './chunking'
import { getDb } from './db'
import { EMBED_MODEL, EmbedError, documentPrompt, embed, estimateTokens } from './embeddings'
import { shared } from './shared'

export const MAX_FILE_BYTES = 1024 * 1024
const MAX_TOTAL_CHUNKS = 3000
const BATCH_TOKENS = 8000
const MAX_RETRIES = 5

export type FileStatus = 'processing' | 'ready' | 'error'

export type KnowledgeFile = {
  id: number
  name: string
  size: number
  status: FileStatus
  enabled: number
  model: string
  error: string | null
  created_at: number
  system: number
  chunks: number
  embedded: number
}

// Bumped whenever the set of chunks the bot may read changes; the chat's search cache checks it
function bumpVersion(): void {
  getDb()
    .prepare(
      `INSERT INTO meta (key, value) VALUES ('knowledge_version', '1')
       ON CONFLICT (key) DO UPDATE SET value = CAST(value AS INTEGER) + 1`,
    )
    .run()
}

export function knowledgeVersion(): string {
  const row = getDb().prepare(`SELECT value FROM meta WHERE key = 'knowledge_version'`).get() as
    | { value: string }
    | undefined
  return row?.value ?? '0'
}

export function listFiles(): KnowledgeFile[] {
  return getDb()
    .prepare(
      `SELECT f.*, COUNT(c.id) AS chunks, COUNT(c.embedding) AS embedded
       FROM knowledge_files f LEFT JOIN knowledge_chunks c ON c.file_id = f.id
       GROUP BY f.id ORDER BY f.created_at DESC`,
    )
    .all() as KnowledgeFile[]
}

export function fileChunks(id: number): { name: string; chunks: { idx: number; text: string; embedded: number }[] } | null {
  const db = getDb()
  const file = db.prepare('SELECT name FROM knowledge_files WHERE id = ?').get(id) as { name: string } | undefined
  if (!file) return null
  const chunks = db
    .prepare('SELECT idx, text, embedding IS NOT NULL AS embedded FROM knowledge_chunks WHERE file_id = ? ORDER BY idx')
    .all(id) as { idx: number; text: string; embedded: number }[]
  return { name: file.name, chunks }
}

export type ResolvedChunk = { fileId: number; text: string; changed: boolean }

// Finds the chunk a saved answer used. A replaced file has a new id, so it falls back to the
// current file of the same name and marks the result as changed
export function resolveChunks(refs: { fileId?: number; name: string; idx: number }[]): Map<string, ResolvedChunk> {
  const db = getDb()
  const byId = db.prepare('SELECT text FROM knowledge_chunks WHERE file_id = ? AND idx = ?')
  const byName = db.prepare(
    `SELECT c.file_id AS fileId, c.text FROM knowledge_chunks c JOIN knowledge_files f ON f.id = c.file_id
     WHERE f.name = ? AND c.idx = ? ORDER BY f.id DESC LIMIT 1`,
  )
  const out = new Map<string, ResolvedChunk>()
  for (const r of refs) {
    const key = chunkKey(r)
    if (out.has(key)) continue
    const exact = r.fileId ? (byId.get(r.fileId, r.idx) as { text: string } | undefined) : undefined
    if (exact && r.fileId) {
      out.set(key, { fileId: r.fileId, text: exact.text, changed: false })
      continue
    }
    const latest = byName.get(r.name, r.idx) as { fileId: number; text: string } | undefined
    if (latest) out.set(key, { ...latest, changed: true })
  }
  return out
}

export const chunkKey = (r: { fileId?: number; name: string; idx: number }) => `${r.fileId ?? r.name}:${r.idx}`

// The site's own facts are kept as a file too, so a question pulls in only the parts it needs
export const SITE_FILE_NAME = 'Site facts (automatic)'

export function addFile(
  name: string,
  text: string,
  options: { enabled?: boolean; system?: boolean } = {},
): { error: string } | { id: number } {
  if (name === SITE_FILE_NAME && !options.system) return { error: 'That name is used by the site facts file.' }
  const chunks = chunkText(text)
  if (chunks.length === 0) return { error: 'The file has no text.' }

  const db = getDb()
  const { total } = db.prepare('SELECT COUNT(*) AS total FROM knowledge_chunks').get() as { total: number }
  if (total + chunks.length > MAX_TOTAL_CHUNKS) {
    return { error: `Too much text in total (limit ${MAX_TOTAL_CHUNKS} chunks). Delete some files first.` }
  }

  const id = db.transaction(() => {
    const file = db
      .prepare(
        `INSERT INTO knowledge_files (name, size, status, enabled, model, created_at, text, chunking, system)
         VALUES (?, ?, 'processing', ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        name,
        Buffer.byteLength(text),
        options.enabled === false ? 0 : 1,
        EMBED_MODEL,
        Date.now(),
        text,
        CHUNKING_VERSION,
        options.system ? 1 : 0,
      )
    const insert = db.prepare('INSERT INTO knowledge_chunks (file_id, idx, text) VALUES (?, ?, ?)')
    chunks.forEach((chunk, i) => insert.run(file.lastInsertRowid, i, chunk))
    return Number(file.lastInsertRowid)
  })()

  startWorker()
  return { id }
}

export function deleteFile(id: number): void {
  getDb().prepare('DELETE FROM knowledge_files WHERE id = ? AND system = 0').run(id)
  bumpVersion()
}

export function setEnabled(id: number, enabled: boolean): void {
  getDb().prepare('UPDATE knowledge_files SET enabled = ? WHERE id = ? AND system = 0').run(enabled ? 1 : 0, id)
  bumpVersion()
}

// Keeps the chunks already embedded and carries on with the rest
export function retryFile(id: number): void {
  getDb().prepare(`UPDATE knowledge_files SET status = 'processing', error = NULL WHERE id = ? AND status = 'error'`).run(id)
  startWorker()
}

// Files cut before their text was stored: chunk 0 is whole, and every later chunk starts with the
// previous chunk's overlap followed by a blank line
function rebuildText(fileId: number): string {
  const chunks = getDb()
    .prepare('SELECT text FROM knowledge_chunks WHERE file_id = ? ORDER BY idx')
    .all(fileId) as { text: string }[]
  return chunks
    .map((c, i) => {
      if (i === 0) return c.text
      const cut = c.text.indexOf('\n\n')
      return cut === -1 ? '' : c.text.slice(cut + 2)
    })
    .filter(Boolean)
    .join('\n\n')
}

// Re-cuts files made with an older chunk size. The new copy keeps the old one's name and on/off
// state, and replaces it once embedded, so the bot keeps answering meanwhile
function recutOldFiles(): void {
  const old = getDb()
    .prepare(
      `SELECT f.id, f.name, f.text, f.enabled, f.system FROM knowledge_files f
       WHERE f.chunking != ? AND f.status != 'processing'
         AND NOT EXISTS (SELECT 1 FROM knowledge_files n WHERE n.name = f.name AND n.id > f.id)`,
    )
    .all(CHUNKING_VERSION) as { id: number; name: string; text: string | null; enabled: number; system: number }[]
  for (const f of old) {
    const text = f.text ?? rebuildText(f.id)
    if (text.trim()) addFile(f.name, text, { enabled: !!f.enabled, system: !!f.system })
  }
}

// Embeds the site's facts again whenever they change (a deploy with new site text)
function syncSiteFile(): void {
  const db = getDb()
  const text = siteKnowledge()
  const hash = createHash('sha256').update(`${CHUNKING_VERSION}:${text}`).digest('hex')
  const saved = db.prepare(`SELECT value FROM meta WHERE key = 'site_facts_hash'`).get() as { value: string } | undefined
  if (saved?.value === hash) return
  const result = addFile(SITE_FILE_NAME, text, { system: true })
  if ('id' in result) {
    db.prepare(`INSERT INTO meta (key, value) VALUES ('site_facts_hash', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`).run(hash)
  }
}

const setup = shared('knowledgeSetup', () => ({ done: false }))

// Once per server start: bring the site facts file and old chunk sizes up to date
export function ensureKnowledge(): void {
  if (setup.done) return
  setup.done = true
  try {
    syncSiteFile()
    recutOldFiles()
  } catch (err) {
    console.error('knowledge: setup failed', err)
  }
}

// A file is ready once every chunk has a vector; it then replaces older uploads with the same name
function finishFiles(): void {
  const db = getDb()
  const done = db
    .prepare(
      `SELECT f.id, f.name FROM knowledge_files f
       WHERE f.status = 'processing'
         AND NOT EXISTS (SELECT 1 FROM knowledge_chunks c WHERE c.file_id = f.id AND c.embedding IS NULL)`,
    )
    .all() as { id: number; name: string }[]
  for (const f of done) {
    db.transaction(() => {
      db.prepare(`UPDATE knowledge_files SET status = 'ready' WHERE id = ?`).run(f.id)
      db.prepare('DELETE FROM knowledge_files WHERE name = ? AND id < ?').run(f.name, f.id)
      bumpVersion()
    })()
  }
}

function failFiles(fileIds: number[], message: string): void {
  const stmt = getDb().prepare(`UPDATE knowledge_files SET status = 'error', error = ? WHERE id = ?`)
  for (const id of new Set(fileIds)) stmt.run(message, id)
}

type Pending = { id: number; file_id: number; name: string; text: string }

function nextBatch(): Pending[] {
  const rows = getDb()
    .prepare(
      `SELECT c.id, c.file_id, f.name, c.text FROM knowledge_chunks c
       JOIN knowledge_files f ON f.id = c.file_id
       WHERE c.embedding IS NULL AND f.status = 'processing'
       ORDER BY c.file_id, c.idx LIMIT 50`,
    )
    .all() as Pending[]
  const batch: Pending[] = []
  let tokens = 0
  for (const row of rows) {
    const t = estimateTokens(documentPrompt(row.name, row.text))
    if (batch.length && tokens + t > BATCH_TOKENS) break
    batch.push(row)
    tokens += t
  }
  return batch
}

const worker = shared('knowledgeWorker', () => ({ running: false }))

// One background loop per server; uploads, retries and the admin page all just nudge it
export function startWorker(): void {
  if (worker.running) return
  worker.running = true
  void work()
    .catch((err) => console.error('knowledge: worker stopped', err))
    .finally(() => {
      worker.running = false
    })
}

async function work(): Promise<void> {
  const db = getDb()
  let failures = 0
  for (;;) {
    finishFiles()
    const batch = nextBatch()
    if (batch.length === 0) return

    try {
      const vectors = await embed(
        batch.map((c) => documentPrompt(c.name, c.text)),
        'document',
      )
      const save = db.prepare('UPDATE knowledge_chunks SET embedding = ? WHERE id = ?')
      db.transaction(() => batch.forEach((c, i) => save.run(Buffer.from(vectors[i].buffer), c.id)))()
      failures = 0
    } catch (err) {
      const e = err instanceof EmbedError ? err : new EmbedError(String(err), false)
      console.error('knowledge: embedding failed', e.message)
      failures++
      if (!e.retryable || failures > MAX_RETRIES) {
        failFiles(
          batch.map((c) => c.file_id),
          e.message,
        )
        failures = 0
        continue
      }
      await new Promise((r) => setTimeout(r, 60_000))
    }
  }
}
