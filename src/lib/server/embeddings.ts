import { ApiError, GoogleGenAI } from '@google/genai'
import { shared } from './shared'

// Vectors from different models can't be compared, so the model is stored with every file
export const EMBED_MODEL = process.env.GEMINI_EMBED_MODEL ?? 'gemini-embedding-2'
export const EMBED_DIMS = 768

// The free tier allows 30K input tokens a minute. File processing stops at 24K so chat questions
// always have room; a question never waits, it goes without file search instead
const DOCUMENT_TOKENS_PER_MINUTE = 24_000
const QUERY_TOKENS_PER_MINUTE = 29_000
const spent = shared('embedTokens', () => [] as { at: number; tokens: number }[])

// Bangla runs to more tokens per character than English, so this errs high
export const estimateTokens = (text: string) => Math.ceil(text.length / 2) + 8

async function reserve(tokens: number, kind: EmbedKind): Promise<void> {
  for (;;) {
    const now = Date.now()
    while (spent.length && now - spent[0].at > 60_000) spent.shift()
    const used = spent.reduce((sum, s) => sum + s.tokens, 0)
    const limit = kind === 'query' ? QUERY_TOKENS_PER_MINUTE : DOCUMENT_TOKENS_PER_MINUTE
    if (used + tokens <= limit || spent.length === 0) {
      spent.push({ at: now, tokens })
      return
    }
    if (kind === 'query') throw new EmbedError('Embedding budget is busy', true)
    await new Promise((r) => setTimeout(r, spent[0].at + 60_001 - now))
  }
}

export type EmbedKind = 'document' | 'query'

export class EmbedError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message)
  }
}

// gemini-embedding-2 takes its task as a text prefix; documents and questions use matching formats
export const documentPrompt = (title: string, text: string) => `title: ${title || 'none'} | text: ${text}`
export const queryPrompt = (question: string) => `task: search result | query: ${question}`

// One Content per text gives one vector per text (several parts in one Content are merged into one)
export async function embed(prompts: string[], kind: EmbedKind): Promise<Float32Array[]> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new EmbedError('GEMINI_API_KEY is not set', false)
  await reserve(
    prompts.reduce((sum, p) => sum + estimateTokens(p), 0),
    kind,
  )

  try {
    const res = await new GoogleGenAI({ apiKey }).models.embedContent({
      model: EMBED_MODEL,
      contents: prompts.map((text) => ({ parts: [{ text }] })),
      config: { outputDimensionality: EMBED_DIMS },
    })
    const vectors = (res.embeddings ?? []).map((e) => Float32Array.from(e.values ?? []))
    if (vectors.length !== prompts.length || vectors.some((v) => v.length !== EMBED_DIMS)) {
      throw new EmbedError('Gemini returned an unexpected embedding shape', false)
    }
    return vectors
  } catch (err) {
    if (err instanceof EmbedError) throw err
    const status = err instanceof ApiError ? err.status : 0
    const retryable = status === 429 || status >= 500 || status === 0
    throw new EmbedError(status === 429 ? 'Gemini free quota is used up for now' : `Gemini error ${status || ''}`.trim(), retryable)
  }
}
