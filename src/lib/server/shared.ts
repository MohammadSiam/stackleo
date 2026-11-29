// Next.js can load a module once per route bundle; process-wide state lives on globalThis instead
const store = globalThis as unknown as { __stackleo?: Map<string, unknown> }

export function shared<T>(key: string, init: () => T): T {
  store.__stackleo ??= new Map()
  if (!store.__stackleo.has(key)) store.__stackleo.set(key, init())
  return store.__stackleo.get(key) as T
}
