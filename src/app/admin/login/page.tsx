import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { isAdmin } from '@/lib/server/adminAuth'
import LoginForm from './LoginForm'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage() {
  if (await isAdmin()) redirect('/admin/chats')

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="mb-5 text-xl font-bold">StackLeo Admin</h1>
        {process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 12 ? (
          <LoginForm />
        ) : (
          <p className="text-sm text-gray-600">
            Admin is off. Set <code>ADMIN_PASSWORD</code> (12 characters or more) in <code>.env.local</code> and
            restart.
          </p>
        )}
      </div>
    </main>
  )
}
