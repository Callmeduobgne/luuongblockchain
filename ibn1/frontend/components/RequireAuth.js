'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '../contexts/AuthContext'

// Minimal, single-source auth gate to replace layered wrappers
export default function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const redirectingRef = useRef(false)

  const isPublic = pathname === '/login'

  useEffect(() => {
    if (loading) return
    if (isPublic) return
    if (!isAuthenticated && !redirectingRef.current) {
      redirectingRef.current = true
      router.replace('/login')
      setTimeout(() => { redirectingRef.current = false }, 2000)
    }
  }, [isAuthenticated, loading, isPublic, router])

  if (isPublic) return children
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-100 text-dark-600">
        Checking session...
      </div>
    )
  }
  if (!isAuthenticated) return null
  return children
}
