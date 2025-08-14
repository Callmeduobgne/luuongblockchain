// Enhanced API client with auto token refresh
// frontend/services/apiWithRefresh.js

import { API_BASE_URL } from '../config/api'

class APIClientWithRefresh {
  constructor() {
    this.refreshPromise = null
  }

  async request(url, options = {}) {
    const token = localStorage.getItem('authToken')
    
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    }

    try {
      const response = await fetch(`${API_BASE_URL}${url}`, config)

      if (response.status === 401) {
        // Token expired, try to refresh
        const newToken = await this.handleTokenRefresh()
        
        if (newToken) {
          // Retry request with new token
          config.headers.Authorization = `Bearer ${newToken}`
          const retryResponse = await fetch(`${API_BASE_URL}${url}`, config)
          
          if (retryResponse.ok) {
            return await retryResponse.json()
          }
        }
        
        // Refresh failed, logout
        this.handleLogout()
        throw new Error('Session expired. Please login again.')
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      throw error
    }
  }

  async handleTokenRefresh() {
    // Prevent multiple simultaneous refresh requests
    if (this.refreshPromise) {
      return await this.refreshPromise
    }

    this.refreshPromise = this.refreshToken()
    
    try {
      const result = await this.refreshPromise
      return result
    } finally {
      this.refreshPromise = null
    }
  }

  async refreshToken() {
    try {
      const refreshToken = localStorage.getItem('refreshToken')
      if (!refreshToken) {
        throw new Error('No refresh token available')
      }

      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${refreshToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        localStorage.setItem('authToken', data.access_token)
        if (data.refresh_token) {
          localStorage.setItem('refreshToken', data.refresh_token)
        }
        return data.access_token
      }

      throw new Error('Token refresh failed')
    } catch (error) {
      console.error('Token refresh error:', error)
      return null
    }
  }

  handleLogout() {
    localStorage.removeItem('authToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    window.location.href = '/login'
  }
}

export const apiClientWithRefresh = new APIClientWithRefresh()
