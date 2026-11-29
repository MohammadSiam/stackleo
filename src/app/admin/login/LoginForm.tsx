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
        className="border-line bg-sect focus:border-orange-500 rounded-xl border px-3 py-2.5 outline-none"
      />
      {state.error && <p className="text-sm text-red-500">{MESSAGES[state.error]}</p>}
      <button
        type="submit"
        disabled={pending}
        className="grad-bg mt-1 rounded-xl px-4 py-2.5 font-semibold text-white disabled:opacity-50"
      >
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
