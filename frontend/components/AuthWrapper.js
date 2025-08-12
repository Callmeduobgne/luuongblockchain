'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { Loader2, Shield } from 'lucide-react'

export default function AuthWrapper({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  // Define public routes that don't require authentication
  const publicRoutes = ['/login']

  // Handle mounting to prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    const checkAuth = () => {
      // If it's a public route, allow access without authentication
      if (publicRoutes.includes(pathname)) {
        setLoading(false)
        setIsAuthenticated(true) // Allow access to public routes
        return
      }

      // For protected routes, ALWAYS check authentication
      const token = localStorage.getItem('authToken')
      const user = localStorage.getItem('user')

      console.log('AuthWrapper - Checking auth for:', pathname)
      console.log('AuthWrapper - Token exists:', !!token)
      console.log('AuthWrapper - User exists:', !!user)

      if (!token || !user) {
        console.log('AuthWrapper - No auth found, redirecting to login')
        setLoading(false)
        setIsAuthenticated(false)
        // Force redirect to login immediately
        if (pathname !== '/login') {
          if (typeof window !== 'undefined') {
            window.location.href = '/login'
          } else {
            router.replace('/login')
          }
        }
        return
      }

      try {
        const userData = JSON.parse(user) // Validate user data
        console.log('AuthWrapper - Valid user data:', userData.name)
        setIsAuthenticated(true)
        setLoading(false)
      } catch (error) {
        console.error('AuthWrapper - Invalid user data:', error)
        localStorage.removeItem('authToken')
        localStorage.removeItem('user')
        setIsAuthenticated(false)
        setLoading(false)
        router.replace('/login')
      }
    }

    checkAuth()

    // Listen for storage changes (logout from another tab)
    const handleStorageChange = (e) => {
      if (e.key === 'authToken' || e.key === 'user') {
        console.log('AuthWrapper - Storage changed, re-checking auth')
        checkAuth()
      }
    }

    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [pathname, router, mounted])

  // Show loading screen while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-dark-100 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="p-4 rounded-full bg-dark-200 mb-4 inline-block">
            <Shield className="w-8 h-8 text-gold-400" />
          </div>
          <Loader2 className="w-8 h-8 animate-spin text-gold-400 mx-auto mb-4" />
          <p className="text-dark-700">Verifying authentication...</p>
        </motion.div>
      </div>
    )
  }

  // For public routes or authenticated users, show the content
  if (publicRoutes.includes(pathname) || isAuthenticated) {
    return children
  }

  // For unauthenticated users on protected routes, show nothing (will redirect)
  return null
}
