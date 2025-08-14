'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Loader2, Shield } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function ProtectedRoute({ children, requirePermissions = [], requireRole = null }) {
  const [mounted, setMounted] = useState(false)
  const router = useRouter()
  const { user, loading, isAuthenticated, checkAuth } = useAuth()

  // Handle mounting to prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Check auth when component mounts or when auth state changes
  useEffect(() => {
    if (!mounted) return
    
    if (!loading && !isAuthenticated) {
      console.log('🚫 Not authenticated, redirecting to login')
      router.push('/login')
      return
    }
    
    // Check permissions if required
    if (isAuthenticated && user && (requirePermissions.length > 0 || requireRole)) {
      const hasRequiredRole = !requireRole || user.role === requireRole
      const hasRequiredPermissions = requirePermissions.length === 0 || 
        requirePermissions.every(permission => user.permissions?.includes(permission))
      
      if (!hasRequiredRole || !hasRequiredPermissions) {
        console.log('🚫 Insufficient permissions, redirecting to dashboard')
        router.push('/')
        return
      }
    }
  }, [mounted, loading, isAuthenticated, user, router, requirePermissions, requireRole])

  // Periodic auth check (every 5 minutes)
  useEffect(() => {
    if (!mounted || !isAuthenticated) return
    
    const interval = setInterval(() => {
      console.log('🔄 Periodic auth check...')
      checkAuth()
    }, 5 * 60 * 1000) // 5 minutes
    
    return () => clearInterval(interval)
  }, [mounted, isAuthenticated, checkAuth])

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
          <p className="text-xs text-dark-600 mt-2">
            {user ? `Logged in as: ${user.name} (${user.role})` : 'Checking credentials...'}
          </p>
        </motion.div>
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return null // Will redirect to login
  }

  return children
}
