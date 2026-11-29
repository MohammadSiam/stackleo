'use client'

import { useActionState } from 'react'
import { login, type LoginState } from '../actions'

const MESSAGES = {
  wrong: 'Wrong password.',
  blocked: 'Too many tries. Wait 15 minutes and try again.',
}

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: null })

  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="password" className="text-sm font-medium">
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        autoFocus
        className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 outline-none focus:border-orange-500"
      />
      {state.error && <p className="text-sm text-red-600">{MESSAGES[state.error]}</p>}
      <button
        type="submit"
        disabled={pending}
        className="mt-1 rounded-lg bg-orange-600 px-4 py-2.5 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
      >
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
