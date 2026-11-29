'use client'

import { useActionState, useRef, useState } from 'react'
import { upload, type UploadState } from './actions'

export default function UploadForm() {
  const formRef = useRef<HTMLFormElement>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [state, action, pending] = useActionState<UploadState, FormData>(
    async (prev, form) => {
      const next = await upload(prev, form)
      if (next.done) {
        formRef.current?.reset()
        setChosen(null)
      }
      return next
    },
    { error: null, done: null },
  )

  return (
    <form ref={formRef} action={action} className="border-line bg-card rounded-2xl border p-4 md:p-5">
      {/* The file input covers the whole box, so dropping a file anywhere on it works natively */}
      <label
        className={`relative flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
          dragging ? 'border-orange-500 bg-icon-bg' : 'border-line hover:border-orange-500 bg-sect'
        }`}
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDrop={() => setDragging(false)}
      >
        <input
          name="file"
          type="file"
          accept=".txt,text/plain"
          required
          onChange={(e) => setChosen(e.target.files?.[0]?.name ?? null)}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
        <svg
          viewBox="0 0 24 24"
          className="text-orange-500 mb-1 h-8 w-8"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
        </svg>
        {chosen ? (
          <span className="text-sm font-semibold break-all">{chosen}</span>
        ) : (
          <span className="text-sm font-semibold">Drop a .txt file here, or click to choose</span>
        )}
        <span className="text-muted text-xs">UTF-8 text, up to 1 MB. The same name replaces the old file once ready.</span>
      </label>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending || !chosen}
          className="grad-bg rounded-xl px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
        >
          {pending ? 'Uploading…' : 'Upload'}
        </button>
        {state.error && <p className="text-sm text-red-500">{state.error}</p>}
        {state.done && <p className="text-sm text-green-600">Added “{state.done}”. Processing has started.</p>}
        <p className="text-muted w-full text-xs">
          Don’t put private data in these files: on the free Gemini tier, Google may see the text.
        </p>
        <p className="text-muted w-full text-xs">
          Uploading a chat export? Fix wrong answers and remove names or numbers first, or the bot will repeat its own
          mistakes as facts.
        </p>
      </div>
    </form>
  )
}
