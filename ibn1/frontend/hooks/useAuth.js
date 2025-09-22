'use client'

import { useState, useEffect } from 'react'
import { apiClient } from '../services/api'
import { useRouter } from 'next/navigation'

export function useAuth() {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)
  const router = useRouter()

  // Handle mounting to prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  const checkAuth = () => {
    if (!mounted) return false
    try {
      const token = localStorage.getItem('authToken')
      const userData = localStorage.getItem('user')

      if (!token || !userData) {
        setUser(null)
        setIsAuthenticated(false)
        setLoading(false)
        return false
      }

      const parsedUser = JSON.parse(userData)
      setUser(parsedUser)
      setIsAuthenticated(true)
      setLoading(false)
      return true
    } catch (error) {
      console.error('Auth check error:', error)
      localStorage.removeItem('authToken')
      localStorage.removeItem('user')
      setUser(null)
      setIsAuthenticated(false)
      setLoading(false)
      return false
    }
  }

  const logout = async () => {
    try {
      const token = localStorage.getItem('authToken')
      
      // Call logout API (ignore errors)
      try {
        if (token) await apiClient.post('/auth/logout', {})
      } catch (e) {
        console.warn('Logout request failed (ignored):', e.message)
      }
    } catch (error) {
      console.error('Logout API error:', error)
    } finally {
      // Always clear local state
      localStorage.removeItem('authToken')
      localStorage.removeItem('user')
      setUser(null)
      setIsAuthenticated(false)
      
      // Centralized redirect handled by AuthContext via event
    }
  }

  useEffect(() => {
    if (!mounted) return

    checkAuth()

    // Listen for storage changes (logout from another tab)
    const handleStorageChange = (e) => {
      if (e.key === 'authToken' || e.key === 'user') {
        checkAuth()
      }
    }

    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [mounted])

  return {
    user,
    isAuthenticated,
    loading,
    logout,
    checkAuth
  }
}
