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

  // Check if user is authenticated on app load
  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('authToken')

      if (!token) {
        setLoading(false)
        return
      }

      // Verify token and get current user from backend
      try {
        const response = await authAPI.getCurrentUser()

        if (response.success) {
          setUser(response.user)
          setIsAuthenticated(true)

          // Update localStorage with fresh user data from backend
          localStorage.setItem('user', JSON.stringify(response.user))
        } else {
          throw new Error('Invalid token')
        }
      } catch (apiError) {
        console.error('Token verification failed:', apiError)
        localStorage.removeItem('authToken')
        setUser(null)
        setIsAuthenticated(false)
      }
    } catch (error) {
      console.error('Auth check failed:', error)
      localStorage.removeItem('authToken')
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

  const logout = async () => {
    try {
      await authAPI.logout()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      // Clear all auth state immediately
      setUser(null)
      setIsAuthenticated(false)
      localStorage.removeItem('authToken')
      localStorage.removeItem('user')

      // Force redirect to login page immediately
      window.location.href = '/login'
    }
  }

  const refreshToken = async () => {
    try {
      const response = await authAPI.refreshToken()
      if (response.success) {
        return response
      }
      throw new Error('Token refresh failed')
    } catch (error) {
      console.error('Token refresh failed:', error)
      await logout()
      throw error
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
