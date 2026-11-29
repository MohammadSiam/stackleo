const CHUNK_WORDS = 600
const OVERLAP_WORDS = 80

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length

// Paragraphs, with any paragraph longer than a chunk split at sentence ends (. ! ? and the Bangla dari ।)
function units(text: string): string[] {
  const out: string[] = []
  for (const para of text.split(/\n\s*\n/)) {
    const p = para.trim()
    if (!p) continue
    if (wordCount(p) <= CHUNK_WORDS) {
      out.push(p)
      continue
    }
    for (const sentence of p.split(/(?<=[.!?।])\s+/)) {
      const words = sentence.split(/\s+/).filter(Boolean)
      // A single "sentence" longer than a chunk (no punctuation) is cut by word count
      for (let i = 0; i < words.length; i += CHUNK_WORDS) out.push(words.slice(i, i + CHUNK_WORDS).join(' '))
    }
  }
  return out
}

// ~600-word chunks; each one repeats the last ~80 words of the one before, so no fact is cut in half
export function chunkText(text: string): string[] {
  const parts = units(text.replace(/\r\n?/g, '\n'))
  const chunks: string[] = []
  let current: string[] = []
  let words = 0

  for (const part of parts) {
    const n = wordCount(part)
    if (words + n > CHUNK_WORDS && current.length) {
      const chunk = current.join('\n\n')
      chunks.push(chunk)
      const tail = chunk.split(/\s+/).filter(Boolean).slice(-OVERLAP_WORDS)
      current = [tail.join(' ')]
      words = tail.length
    }
    current.push(part)
    words += n
  }
  if (current.length) chunks.push(current.join('\n\n'))
  return chunks
}
