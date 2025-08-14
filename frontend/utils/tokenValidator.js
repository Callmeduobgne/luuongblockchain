// Token validation utility
// frontend/utils/tokenValidator.js

export class TokenValidator {
  static isTokenExpired(token) {
    if (!token) return true
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      const currentTime = Date.now() / 1000
      
      // Check if token expires within next 5 minutes
      return payload.exp < (currentTime + 300)
    } catch (error) {
      console.error('Token validation error:', error)
      return true
    }
  }

  static async validateAndRefreshToken() {
    const token = localStorage.getItem('authToken')
    
    if (!token || this.isTokenExpired(token)) {
      try {
        const refreshToken = localStorage.getItem('refreshToken')
        if (!refreshToken) {
          throw new Error('No refresh token available')
        }

        const response = await fetch('/api/v1/auth/refresh', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${refreshToken}`
          }
        })

        if (response.ok) {
          const data = await response.json()
          localStorage.setItem('authToken', data.access_token)
          return data.access_token
        }

        throw new Error('Token refresh failed')
      } catch (error) {
        // Clear invalid tokens and redirect
        localStorage.removeItem('authToken')
        localStorage.removeItem('refreshToken')
        window.location.href = '/login'
        return null
      }
    }

    return token
  }

  // Auto-refresh setup
  static setupAutoRefresh() {
    setInterval(async () => {
      const token = localStorage.getItem('authToken')
      if (token && this.isTokenExpired(token)) {
        await this.validateAndRefreshToken()
      }
    }, 300000) // Check every 5 minutes
  }
}

// Initialize auto-refresh when module loads
if (typeof window !== 'undefined') {
  TokenValidator.setupAutoRefresh()
}
