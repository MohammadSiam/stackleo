import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { isAdmin } from '@/lib/server/adminAuth'
import LoginForm from './LoginForm'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage() {
  if (await isAdmin()) redirect('/admin/chats')

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="border-line bg-panel w-full max-w-sm rounded-2xl border p-6 shadow-xl shadow-black/5">
        <div className="mb-6 flex items-center gap-3">
          <span className="grad-bg flex h-10 w-10 items-center justify-center rounded-xl font-bold text-white">S</span>
          <div className="leading-tight">
            <h1 className="font-bold">StackLeo Admin</h1>
            <p className="text-muted text-xs">Sign in to see chats and knowledge files</p>
          </div>
        </div>
        {process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 12 ? (
          <LoginForm />
        ) : (
          <p className="text-muted text-sm">
            Admin is off. Set <code>ADMIN_PASSWORD</code> (12 characters or more) in <code>.env.local</code> and
            restart.
          </p>
        )}
      </div>
    </main>
  )
}
