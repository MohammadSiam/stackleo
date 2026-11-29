'use client'

import { useActionState, useRef } from 'react'
import { upload, type UploadState } from './actions'

export default function UploadForm() {
  const formRef = useRef<HTMLFormElement>(null)
  const [state, action, pending] = useActionState<UploadState, FormData>(async (prev, form) => {
    const next = await upload(prev, form)
    if (next.done) formRef.current?.reset()
    return next
  }, { error: null, done: null })

  return (
    <form ref={formRef} action={action} className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          name="file"
          type="file"
          accept=".txt,text/plain"
          required
          className="min-w-0 flex-1 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
        >
          {pending ? 'Uploading…' : 'Upload'}
        </button>
      </div>
      <p className="mt-2 text-xs text-gray-500">
        Plain .txt in UTF-8, up to 1 MB. Uploading a file with the same name replaces the old one once the new one is
        ready. Don’t put private data here: the free Gemini tier may let Google see it.
      </p>
      {state.error && <p className="mt-2 text-sm text-red-600">{state.error}</p>}
      {state.done && <p className="mt-2 text-sm text-green-700">Added “{state.done}”. It is being processed.</p>}
    </form>
  )
}
