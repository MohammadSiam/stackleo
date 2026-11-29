import Link from 'next/link'
import { logout } from './actions'
import ThemeToggle from './ThemeToggle'

const LINKS = [
  {
    href: '/admin/chats',
    label: 'Chats',
    icon: 'M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.4 8.4 0 1 1 21 11.5z',
  },
  {
    href: '/admin/knowledge',
    label: 'Knowledge',
    icon: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z',
  },
] as const

export type AdminSection = (typeof LINKS)[number]['href']

function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4.5 w-4.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}

// Sidebar on wide screens, a top bar on phones; every admin page renders inside it
export default function AdminShell({
  current,
  title,
  subtitle,
  children,
}: {
  current: AdminSection
  title: string
  subtitle?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-line bg-card sticky top-0 z-10 flex items-center gap-2 border-b px-3 py-2 md:h-screen md:w-60 md:shrink-0 md:flex-col md:items-stretch md:gap-1 md:border-r md:border-b-0 md:px-4 md:py-6">
        <Link href="/admin/chats" className="mr-2 flex items-center gap-2 md:mr-0 md:mb-6 md:px-2">
          <span className="grad-bg flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white">
            S
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-sm font-bold">StackLeo</span>
            <span className="text-muted block text-xs">Admin</span>
          </span>
        </Link>

        <nav className="flex flex-1 gap-1 md:flex-col">
          {LINKS.map((l) => {
            const active = l.href === current
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active ? 'bg-icon-bg text-orange-500' : 'text-muted hover:bg-sect hover:text-fg'
                }`}
              >
                <Icon d={l.icon} />
                {l.label}
              </Link>
            )
          })}
        </nav>

        <ThemeToggle />
        <form action={logout}>
          <button className="text-muted hover:bg-sect hover:text-fg flex items-center md:w-full gap-2.5 rounded-lg px-3 py-2 text-sm font-medium">
            <Icon d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </form>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-5xl">
          <header className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="text-muted mt-1 text-sm">{subtitle}</p>}
          </header>
          {children}
        </div>
      </main>
    </div>
  )
}
