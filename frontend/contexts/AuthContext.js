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
      // Clear all auth state immediately
      setUser(null)
      setIsAuthenticated(false)
      localStorage.removeItem('authToken')
      localStorage.removeItem('user')

      console.log('✅ Logout completed')
      
      // Force redirect to login page immediately
      window.location.href = '/login'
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
      {children}
    </AuthContext.Provider>
  )
}
