import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export const ADMIN_COOKIE = 'stackleo_admin'
const SESSION_MS = 7 * 86_400_000

function password(): string | null {
  const p = process.env.ADMIN_PASSWORD
  return p && p.length >= 12 ? p : null
}

// The signing key comes from the password, so changing it signs everyone out
function sign(value: string, pw: string): string {
  const key = createHash('sha256').update(`stackleo-admin:${pw}`).digest()
  return createHmac('sha256', key).update(value).digest('base64url')
}

function safeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function checkPassword(input: string): boolean {
  const pw = password()
  return !!pw && safeEqual(input, pw)
}

export function newSessionToken(): { token: string; maxAge: number } {
  const pw = password()
  if (!pw) throw new Error('ADMIN_PASSWORD is not set')
  const expires = String(Date.now() + SESSION_MS)
  return { token: `${expires}.${sign(expires, pw)}`, maxAge: SESSION_MS / 1000 }
}

export async function isAdmin(): Promise<boolean> {
  const pw = password()
  const token = (await cookies()).get(ADMIN_COOKIE)?.value
  if (!pw || !token) return false
  const [expires, mac] = token.split('.')
  if (!expires || !mac || Number(expires) < Date.now()) return false
  return safeEqual(mac, sign(expires, pw))
}

// Every admin page and action calls this itself; nothing relies on the proxy
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect('/admin/login')
}

const attempts = new Map<string, number[]>()
const WINDOW_MS = 15 * 60_000
const MAX_ATTEMPTS = 5

// Counts failed logins per IP; true once the IP has used up its tries for the window
export function loginBlocked(ip: string): boolean {
  const now = Date.now()
  const recent = (attempts.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  attempts.set(ip, recent)
  return recent.length >= MAX_ATTEMPTS
}

export function recordFailedLogin(ip: string): void {
  attempts.set(ip, [...(attempts.get(ip) ?? []), Date.now()])
  if (attempts.size > 1000) {
    const now = Date.now()
    for (const [key, times] of attempts) if (!times.some((t) => now - t < WINDOW_MS)) attempts.delete(key)
  }
}
