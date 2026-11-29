import { getDb } from './db'
import { EMBED_MODEL, embed, queryPrompt } from './embeddings'
import { knowledgeVersion } from './knowledge'
import { shared } from './shared'

const TOP_K = 5
// Measured with gemini-embedding-2 at 768 dims: related questions score 0.62-0.77, unrelated ones 0.51-0.56
const MIN_SCORE = 0.6
// Chunks far behind the best match add noise, not answers
const MAX_GAP = 0.1

type Entry = { fileId: number; name: string; idx: number; text: string; vec: Float32Array }
export type Note = { fileId: number; name: string; idx: number; text: string; score: number }

// Vectors of every chunk in use, held in memory and reloaded only when the files change
const cache = shared('knowledgeCache', () => ({ version: '', entries: [] as Entry[] }))

function entries(): Entry[] {
  const version = knowledgeVersion()
  if (cache.version === version) return cache.entries

  const rows = getDb()
    .prepare(
      `SELECT c.file_id AS fileId, f.name, c.idx, c.text, c.embedding
       FROM knowledge_chunks c JOIN knowledge_files f ON f.id = c.file_id
       WHERE f.status = 'ready' AND f.enabled = 1 AND f.model = ? AND c.embedding IS NOT NULL`,
    )
    .all(EMBED_MODEL) as (Omit<Entry, 'vec'> & { embedding: Buffer })[]

  // Copying the bytes gives the Float32Array the 4-byte alignment it needs
  cache.entries = rows.map(({ embedding, ...rest }) => ({ ...rest, vec: new Float32Array(new Uint8Array(embedding).buffer) }))
  cache.version = version
  return cache.entries
}

// The vectors come back normalized, so the dot product is the cosine similarity
function dot(a: Float32Array, b: Float32Array): number {
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i]
  return sum
}

export async function findNotes(question: string): Promise<Note[]> {
  const all = entries()
  if (all.length === 0) return []

  const [q] = await embed([queryPrompt(question)], 'query')
  const ranked = all
    .map((e) => ({ fileId: e.fileId, name: e.name, idx: e.idx, text: e.text, score: dot(q, e.vec) }))
    .sort((a, b) => b.score - a.score)
  const floor = Math.max(MIN_SCORE, (ranked[0]?.score ?? 0) - MAX_GAP)
  return ranked.filter((n) => n.score >= floor).slice(0, TOP_K)
}
