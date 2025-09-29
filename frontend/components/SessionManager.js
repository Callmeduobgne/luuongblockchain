'use client'

import { useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'

export default function SessionManager() {
  const { user, isAuthenticated, checkAuth, logout } = useAuth()

  useEffect(() => {
    // Handle browser tab focus - check auth when user returns to tab
    const handleFocus = () => {
      if (isAuthenticated) {
        console.log('🔍 Tab focused, checking auth status...')
        checkAuth()
      }
    }

    // Handle storage changes - sync auth across tabs
    const handleStorageChange = (event) => {
      if (event.key === 'authToken' || event.key === 'user') {
        console.log('🔄 Auth storage changed, checking auth...')
        
        // If token was removed in another tab, logout here too
        if (!event.newValue && event.key === 'authToken') {
          logout()
        } else if (event.newValue) {
          // If token was added/updated, recheck auth
          checkAuth()
        }
      }
    }

    // Handle before page unload - ensure clean state
    const handleBeforeUnload = () => {
      // Don't clear storage on page refresh, only on manual navigation
      if (performance.navigation && performance.navigation.type === 1) {
        // This is a reload, keep the session
        return
      }
    }

    // Handle visibility change - check auth when tab becomes visible
    const handleVisibilityChange = () => {
      if (!document.hidden && isAuthenticated) {
        console.log('👁️ Tab visible, checking auth status...')
        checkAuth()
      }
    }

    // Add event listeners
    window.addEventListener('focus', handleFocus)
    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('beforeunload', handleBeforeUnload)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    // Periodic auth check every 10 minutes
    const authCheckInterval = setInterval(() => {
      if (isAuthenticated) {
        console.log('⏰ Periodic auth check...')
        checkAuth()
      }
    }, 10 * 60 * 1000) // 10 minutes

    // Cleanup
    return () => {
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      clearInterval(authCheckInterval)
    }
  }, [isAuthenticated, checkAuth, logout])

  // Debug info in development
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('🔐 Session Manager - Auth State:', {
        isAuthenticated,
        userRole: user?.role,
        userName: user?.name,
        permissions: user?.permissions?.length || 0
      })
    }
  }, [isAuthenticated, user])

  // Don't render anything, this is just a manager component
  return null
}

// Session debug component for development
export function SessionDebugger() {
  const { user, isAuthenticated, loading } = useAuth()

  if (process.env.NODE_ENV !== 'development') {
    return null
  }

  return (
    <div className="fixed bottom-4 right-4 bg-dark-200 border border-dark-400 rounded-lg p-3 text-xs z-50">
      <div className="text-gold-400 font-bold mb-2">Session Debug</div>
      <div className="space-y-1">
        <div>Status: <span className={isAuthenticated ? 'text-green-400' : 'text-red-400'}>
          {loading ? 'Loading' : isAuthenticated ? 'Authenticated' : 'Not Authenticated'}
        </span></div>
        {user && (
          <>
            <div>User: <span className="text-blue-400">{user.name}</span></div>
            <div>Role: <span className="text-purple-400">{user.role}</span></div>
            <div>Permissions: <span className="text-yellow-400">{user.permissions?.length || 0}</span></div>
          </>
        )}
      </div>
    </div>
  )
}
