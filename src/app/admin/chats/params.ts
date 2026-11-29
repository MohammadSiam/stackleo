import type { ChatSourceFilter } from '@/lib/server/chatLog'

// v = one visitor's history, c = one conversation (chats saved before visitor ids)
export type Params = { q: string; v: string; c: string; src: ChatSourceFilter; page: number }

type Raw = Record<string, string | string[] | undefined>

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? ''
}

export function parseParams(sp: Raw): Params {
  const src = first(sp.src)
  return {
    q: first(sp.q).slice(0, 200),
    v: first(sp.v).slice(0, 64),
    c: first(sp.c).slice(0, 64),
    src: src === 'files' || src === 'site' ? src : 'all',
    page: Math.max(1, Number.parseInt(first(sp.page), 10) || 1),
  }
}

function query(p: Params, withPage: boolean): string {
  const sp = new URLSearchParams()
  if (p.q) sp.set('q', p.q)
  if (p.v) sp.set('v', p.v)
  if (p.c) sp.set('c', p.c)
  if (p.src !== 'all') sp.set('src', p.src)
  if (withPage && p.page > 1) sp.set('page', String(p.page))
  return sp.toString()
}

export function href(p: Params): string {
  const qs = query(p, true)
  return qs ? `/admin/chats?${qs}` : '/admin/chats'
}

export function exportHref(p: Params, type: 'qa' | 'questions'): string {
  const qs = query(p, false)
  return `/admin/chats/export?type=${type}${qs ? `&${qs}` : ''}`
}
