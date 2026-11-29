'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { ADMIN_COOKIE, checkPassword, loginBlocked, newSessionToken, recordFailedLogin } from '@/lib/server/adminAuth'
import { clientIp } from '@/lib/server/clientIp'

export type LoginState = { error: 'wrong' | 'blocked' | null }

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const ip = clientIp(await headers())
  if (loginBlocked(ip)) return { error: 'blocked' }

  const input = form.get('password')
  if (typeof input !== 'string' || !checkPassword(input)) {
    recordFailedLogin(ip)
    return { error: 'wrong' }
  }

  const { token, maxAge } = newSessionToken()
  ;(await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/admin',
    maxAge,
  })
  redirect('/admin/chats')
}

export async function logout(): Promise<void> {
  ;(await cookies()).delete({ name: ADMIN_COOKIE, path: '/admin' })
  redirect('/admin/login')
}
