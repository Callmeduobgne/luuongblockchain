'use client'

import { createContext, useContext, useState, useEffect } from 'react'
import { authAPI } from '../services/api'
import { showSuccess, showError } from '../utils/toast'

const AuthContext = createContext({})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [tokenRefreshTimer, setTokenRefreshTimer] = useState(null)

  // Check if user is authenticated on app load
  useEffect(() => {
    checkAuth()
  }, [])

  // Expose basic auth actions globally for non-React modules (e.g. api.js single-flight refresh)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.authContext = {
        refreshToken,
        logout,
        checkAuth,
        isAuthenticated,
        getToken: () => localStorage.getItem('authToken')
      }
    }
    return () => {
      if (typeof window !== 'undefined' && window.authContext) {
        // Only remove if this provider is being unmounted
        delete window.authContext
      }
    }
  }, [isAuthenticated])

  // Cross-tab logout/login sync
  useEffect(() => {
    const handleStorage = (e) => {
      if (!e) return
      if (e.key === 'authToken') {
        if (!e.newValue && isAuthenticated) {
          // Token removed in another tab
            console.log('🔐 Detected token removal in another tab -> logging out locally')
            setUser(null)
            setIsAuthenticated(false)
        } else if (e.newValue && !isAuthenticated) {
          // Token added (login in other tab)
          console.log('🔐 Detected login in another tab -> re-checking auth')
          checkAuth()
        }
      }
      if (e.key === 'refreshToken' && !e.newValue) {
        // If refresh token removed elsewhere ensure access cleared
        localStorage.removeItem('authToken')
        setUser(null)
        setIsAuthenticated(false)
      }
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorage)
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorage)
      }
    }
  }, [isAuthenticated])

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (tokenRefreshTimer) {
        clearTimeout(tokenRefreshTimer)
      }
    }
  }, [tokenRefreshTimer])

  // Setup automatic token refresh
  const setupTokenRefresh = (token) => {
    try {
      // Parse JWT to get expiration time
      const payload = JSON.parse(atob(token.split('.')[1]))
      const expirationTime = payload.exp * 1000 // Convert to milliseconds
      const currentTime = Date.now()
      const timeUntilExpiry = expirationTime - currentTime
      
      // Refresh token 5 minutes before it expires
      const refreshTime = Math.max(timeUntilExpiry - 5 * 60 * 1000, 60 * 1000)
      
      if (refreshTime > 0) {
        const timer = setTimeout(async () => {
          try {
            console.log('🔄 Auto-refreshing token...')
            await refreshToken()
          } catch (error) {
            console.error('Auto token refresh failed:', error)
            await logout()
          }
        }, refreshTime)
        
        setTokenRefreshTimer(timer)
      }
    } catch (error) {
      console.error('Error parsing token for refresh setup:', error)
    }
  }

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('authToken')
      const storedUser = localStorage.getItem('user')

      if (!token || !storedUser) {
        setLoading(false)
        return
      }

      // Parse stored user data
      let userData
      try {
        userData = JSON.parse(storedUser)
      } catch (error) {
        console.error('Invalid stored user data:', error)
        localStorage.removeItem('authToken')
        localStorage.removeItem('user')
        setLoading(false)
        return
      }

      // Verify token with backend
      try {
        const response = await authAPI.getCurrentUser()

        if (response.success) {
          // Update user data from backend (handles role/permission changes)
          const freshUserData = response.user
          setUser(freshUserData)
          setIsAuthenticated(true)

          // Update localStorage with fresh data
          localStorage.setItem('user', JSON.stringify(freshUserData))
          
          // Setup automatic token refresh
          setupTokenRefresh(token)
          
          console.log('✅ Auth verified, user role:', freshUserData.role)
        } else {
          throw new Error('Token verification failed')
        }
      } catch (apiError) {
        console.error('❌ Token verification failed:', apiError)
        
        // Check if it's a network error vs auth error
        if (apiError.message?.includes('Failed to fetch') || apiError.message?.includes('Network')) {
          // Network error - use cached user data temporarily
          console.log('📱 Using cached user data due to network error')
          setUser(userData)
          setIsAuthenticated(true)
          setupTokenRefresh(token)
        } else {
          // Auth error - clear everything
          localStorage.removeItem('authToken')
          localStorage.removeItem('user')
          setUser(null)
          setIsAuthenticated(false)
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error)
      localStorage.removeItem('authToken')
      localStorage.removeItem('user')
      setUser(null)
      setIsAuthenticated(false)
    } finally {
      setLoading(false)
    }
  }

  const login = async (credentials) => {
    try {
      setLoading(true)
      const response = await authAPI.login(credentials)

      if (response.success) {
        // Save both token and user data
        localStorage.setItem('authToken', response.token)
        localStorage.setItem('user', JSON.stringify(response.user))

        // Set user state immediately from login response
        setUser(response.user)
        setIsAuthenticated(true)
        
        // Setup automatic token refresh
        setupTokenRefresh(response.token)

        console.log('✅ Login successful, role:', response.user.role)
        await showSuccess(`Welcome back, ${response.user.name}!`)
        return response
      }

      throw new Error(response.message || 'Login failed')
    } catch (error) {
      setUser(null)
      setIsAuthenticated(false)
      await showError(error.message || 'Login failed')
      throw error
    } finally {
      setLoading(false)
    }
  }

  const register = async (userData) => {
    try {
      setLoading(true)
      const response = await authAPI.register(userData)

      if (response.success) {
        // Save both token and user data
        localStorage.setItem('authToken', response.token)
        localStorage.setItem('user', JSON.stringify(response.user))

        // Set user state immediately from registration response
        setUser(response.user)
        setIsAuthenticated(true)

        await showSuccess(`Welcome to IBN Network, ${response.user.name}!`)
        return response
      }

      throw new Error(response.message || 'Registration failed')
    } catch (error) {
      setUser(null)
      setIsAuthenticated(false)
      await showError(error.message || 'Registration failed')
      throw error
    } finally {
      setLoading(false)
    }
  }

  const refreshToken = async () => {
    try {
      console.log('🔄 Refreshing token...')
      const response = await authAPI.refreshToken()
      
      if (response.success) {
        // Update token and user data
        localStorage.setItem('authToken', response.token)
        if (response.user) {
          localStorage.setItem('user', JSON.stringify(response.user))
          setUser(response.user)
        }
        
        // Setup next refresh
        setupTokenRefresh(response.token)
        
        console.log('✅ Token refreshed successfully')
        return response
      }
      
      throw new Error('Token refresh failed')
    } catch (error) {
      console.error('❌ Token refresh failed:', error)
      await logout()
      throw error
    }
  }

  const logout = async () => {
    console.log('🚪 Logging out...')
    
    // Clear refresh timer
    if (tokenRefreshTimer) {
      clearTimeout(tokenRefreshTimer)
      setTokenRefreshTimer(null)
    }
    
    try {
      await authAPI.logout()
    } catch (error) {
      console.error('Logout API error:', error)
    } finally {
  // Clear all auth state immediately via helper
  clearAuthStorage()

      console.log('✅ Logout completed')
      
      // Use a single guarded redirect (idempotent)
      if (typeof window !== 'undefined') {
        if (!window.__AUTH_REDIRECTING__) {
          window.__AUTH_REDIRECTING__ = true
          window.location.replace('/login')
          setTimeout(() => { window.__AUTH_REDIRECTING__ = false }, 3000)
        }
      }
    }
  }

  const updateUser = (userData) => {
    setUser(prevUser => ({ ...prevUser, ...userData }))
  }

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    refreshToken,
    updateUser,
    checkAuth
  }

  return (
    <AuthContext.Provider value={value}>
      {/* Global listener for forced logout events from api layer */}
      <AuthLogoutListener onLogout={logout} />
      {children}
    </AuthContext.Provider>
  )
}

function clearAuthStorage() {
  try {
    localStorage.removeItem('authToken')
    localStorage.removeItem('user')
    localStorage.removeItem('refreshToken')
  } catch (_) {}
}

// Separate component to hook into window events without re-render loops
function AuthLogoutListener({ onLogout }) {
  useEffect(() => {
    const handler = (e) => {
      console.warn('🔔 Received auth:force-logout event', e.detail)
      onLogout()
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('auth:force-logout', handler)
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('auth:force-logout', handler)
      }
    }
  }, [onLogout])
  return null
}
