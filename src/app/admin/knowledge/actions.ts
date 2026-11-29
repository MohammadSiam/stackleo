'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/server/adminAuth'
import { MAX_FILE_BYTES, addFile, deleteFile, retryFile, setEnabled } from '@/lib/server/knowledge'

export type UploadState = { error: string | null; done: string | null }

export async function upload(_prev: UploadState, form: FormData): Promise<UploadState> {
  await requireAdmin()

  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) return { error: 'Choose a .txt file.', done: null }
  if (!/\.txt$/i.test(file.name)) return { error: 'Only .txt files can be added.', done: null }
  if (file.size > MAX_FILE_BYTES) return { error: 'The file is larger than 1 MB. Split it into smaller files.', done: null }

  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  } catch {
    return { error: 'The file is not UTF-8 text. Save it as UTF-8 and try again.', done: null }
  }

  const name = file.name.slice(0, 120)
  const result = addFile(name, text)
  revalidatePath('/admin/knowledge')
  return 'error' in result ? { error: result.error, done: null } : { error: null, done: name }
}

function fileId(form: FormData): number | null {
  const id = Number(form.get('id'))
  return Number.isInteger(id) && id > 0 ? id : null
}

export async function remove(form: FormData): Promise<void> {
  await requireAdmin()
  const id = fileId(form)
  if (id) deleteFile(id)
  revalidatePath('/admin/knowledge')
}

export async function toggle(form: FormData): Promise<void> {
  await requireAdmin()
  const id = fileId(form)
  if (id) setEnabled(id, form.get('enabled') === '1')
  revalidatePath('/admin/knowledge')
}

export async function retry(form: FormData): Promise<void> {
  await requireAdmin()
  const id = fileId(form)
  if (id) retryFile(id)
  revalidatePath('/admin/knowledge')
}
