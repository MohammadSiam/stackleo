'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

// Re-renders the page every few seconds while files are still being processed
export default function AutoRefresh({ active }: { active: boolean }) {
  const router = useRouter()
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => router.refresh(), 5000)
    return () => window.clearInterval(id)
  }, [active, router])
  return null
}
