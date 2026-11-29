import Link from 'next/link'
import { logout } from './actions'

const LINKS = [
  { href: '/admin/chats', label: 'Chats' },
  { href: '/admin/knowledge', label: 'Knowledge' },
] as const

export default function AdminNav({ current }: { current: (typeof LINKS)[number]['href'] }) {
  return (
    <nav className="mb-6 flex items-center gap-1 border-b border-gray-200 pb-3 text-sm">
      <span className="mr-4 font-bold">StackLeo Admin</span>
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`rounded-lg px-3 py-1.5 ${l.href === current ? 'bg-gray-900 text-white' : 'hover:bg-gray-200'}`}
        >
          {l.label}
        </Link>
      ))}
      <form action={logout} className="ml-auto">
        <button className="rounded-lg border border-gray-300 bg-white px-3 py-1.5">Log out</button>
      </form>
    </nav>
  )
}
