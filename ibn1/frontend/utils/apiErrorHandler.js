/**
 * API Error Handler Utilities
 * Centralized error handling for API calls
 */

import { showError, showWarning, showInfo } from './toast'
import { cachedApiCall } from './apiCache'

export class APIError extends Error {
  constructor(message, status, response, endpoint) {
    super(message)
    this.name = 'APIError'
    this.status = status
    this.response = response
    this.endpoint = endpoint
    this.timestamp = new Date().toISOString()
  }
}

export class NetworkError extends Error {
  constructor(message, endpoint) {
    super(message)
    this.name = 'NetworkError'
    this.endpoint = endpoint
    this.timestamp = new Date().toISOString()
  }
}

/**
 * Enhanced fetch with error handling, retry logic, and caching
 */
export async function apiCall(url, options = {}, retryOptions = {}) {
  const {
    maxRetries = 0,
    retryDelay = 1000,
    retryOn = [408, 429, 500, 502, 503, 504],
    showToast = true,
    timeout = 10000,
    useCache = false,
    cacheTTL = 5 * 60 * 1000, // 5 minutes
    forceRefresh = false
  } = retryOptions

  // Check if we're offline
  if (!isOnline()) {
    console.warn('🔌 Device is offline')
    if (showToast) {
      showWarning('You are offline. Some features may be limited.')
    }
    
    // Try to return cached data if available
    if (useCache) {
      try {
        const cached = await cachedApiCall(url, options, {
          ttl: cacheTTL,
          forceRefresh: false
        })
        if (cached) {
          return cached
        }
      } catch (e) {
        // Continue to throw offline error
      }
    }
    
    throw new NetworkError('Device is offline', url)
  }

  // Use cached API call if caching is enabled
  if (useCache && options.method !== 'POST' && options.method !== 'PUT' && options.method !== 'DELETE') {
    try {
      return await cachedApiCall(url, options, {
        ttl: cacheTTL,
        forceRefresh: forceRefresh
      })
    } catch (error) {
      // Check if it's a connection refused error
      if (error.message === 'Failed to fetch' || error.message.includes('NetworkError')) {
        console.error('🔌 Backend server appears to be down')
        if (showToast && process.env.NODE_ENV === 'development') {
          showWarning('Backend server is not running. Please start the server.')
        }
      }
      
      // If cached call fails, fall back to regular retry logic
      console.warn('Cached API call failed, falling back to regular fetch:', error.message)
    }
  }

  let lastError = null

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Add timeout to fetch
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), timeout)
      
      // Add authentication headers if available
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('authToken') : null
      const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
      }

      const response = await fetch(url, {
        ...options,
        headers,
        credentials: 'omit',
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      
      // Handle different response statuses
      if (response.ok) {
        // Safely parse JSON on success
        let data
        const contentType = response.headers.get('content-type') || ''
        if (response.status === 204) {
          data = {}
        } else if (contentType.includes('application/json')) {
          try {
            data = await response.json()
          } catch (e) {
            console.warn(`⚠️ Failed to parse JSON for ${url}:`, e.message)
            data = {}
          }
        } else {
          const text = await response.text().catch(() => '')
          data = text ? { payload: text } : {}
        }
        
        // Log successful API call
        console.log(`✅ API Success: ${response.status} ${url}`)
        
        return data
      } else {
        // Handle HTTP errors
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`
        let errorData = null

        // Safely parse error body if JSON
        const contentType = response.headers.get('content-type') || ''
        if (contentType.includes('application/json')) {
          try {
            errorData = await response.json()
            errorMessage = errorData.message || errorData.error || errorMessage
          } catch (e) {
            // Ignore parse error
          }
        } else {
          const text = await response.text().catch(() => '')
          if (text) {
            errorData = { payload: text }
          }
        }
        
        const apiError = new APIError(
          errorMessage,
          response.status,
          errorData,
          url
        )
        
        // Check if we should retry
        if (attempt < maxRetries && retryOn.includes(response.status)) {
          console.warn(`⚠️ API Error (attempt ${attempt + 1}/${maxRetries + 1}): ${response.status} ${url}`)
          await delay(retryDelay * Math.pow(2, attempt)) // Exponential backoff
          continue
        }
        
        throw apiError
      }
      
    } catch (error) {
      lastError = error
      
      if (error.name === 'AbortError') {
        // Timeout error
        const timeoutError = new NetworkError(`Request timeout after ${timeout}ms`, url)
        
        if (attempt < maxRetries) {
          console.warn(`⏰ Timeout (attempt ${attempt + 1}/${maxRetries + 1}): ${url}`)
          await delay(retryDelay * Math.pow(2, attempt))
          continue
        }
        
        throw timeoutError
      }
      
      if (error instanceof APIError) {
        throw error
      }
      
      // Network or other errors
      const networkError = new NetworkError(
        error.message || 'Network error occurred',
        url
      )
      
      if (attempt < maxRetries) {
        console.warn(`🌐 Network Error (attempt ${attempt + 1}/${maxRetries + 1}): ${url}`)
        await delay(retryDelay * Math.pow(2, attempt))
        continue
      }
      
      throw networkError
    }
  }
  
  throw lastError
}

/**
 * Handle API errors with user-friendly messages
 */
export function handleAPIError(error, context = '') {
  console.error(`🚨 API Error${context ? ` in ${context}` : ''}:`, error)
  
  let userMessage = 'An unexpected error occurred'
  let shouldShowToast = true
  
  if (error instanceof APIError) {
    switch (error.status) {
      case 400:
        userMessage = 'Invalid request. Please check your input.'
        break
      case 401:
        userMessage = 'Authentication required. Please log in again.'
        // Centralized handler (AuthContext / api forceLogout) manages redirect
        break
      case 403:
        userMessage = 'Access denied. You don\'t have permission for this action.'
        break
      case 404:
        userMessage = 'The requested resource was not found.'
        break
      case 408:
        userMessage = 'Request timeout. Please try again.'
        break
      case 429:
        userMessage = 'Too many requests. Please wait a moment and try again.'
        break
      case 500:
        userMessage = 'Server error. Our team has been notified.'
        break
      case 502:
      case 503:
      case 504:
        userMessage = 'Service temporarily unavailable. Please try again later.'
        break
      default:
        userMessage = `Server error (${error.status}). Please try again.`
    }
    
    showError(userMessage)
    
  } else if (error instanceof NetworkError) {
    if (error.message.includes('timeout')) {
      userMessage = 'Connection timeout. Please check your internet connection.'
    } else if (error.message.includes('Failed to fetch')) {
      userMessage = 'Unable to connect to server. Please check your connection.'
    } else if (error.message.includes('CORS')) {
      userMessage = 'CORS error. Please check if the server allows requests from this domain.'
    } else {
      userMessage = 'Network error. Please check your connection and try again.'
    }
    
    showWarning(userMessage)
    
  } else {
    // Generic error
    userMessage = 'An unexpected error occurred. Please try again.'
    showError(userMessage)
  }
  
  // Log error for debugging
  const errorLog = {
    type: error.constructor.name,
    message: error.message,
    endpoint: error.endpoint,
    status: error.status,
    timestamp: error.timestamp || new Date().toISOString(),
    context: context,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'SSR',
    url: typeof window !== 'undefined' ? window.location.href : 'SSR'
  }
  
  console.log('📊 Error Log:', errorLog)
  
  return {
    userMessage,
    errorLog,
    shouldRetry: error instanceof NetworkError || (error instanceof APIError && [408, 429, 500, 502, 503, 504].includes(error.status))
  }
}

/**
 * Utility function to delay execution
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Check if user is online
 */
export function isOnline() {
  return typeof navigator !== 'undefined' ? navigator.onLine : true
}

/**
 * Monitor network status
 */
export function setupNetworkMonitoring() {
  if (typeof window === 'undefined') return

  window.addEventListener('online', () => {
    showInfo('Connection restored')
    console.log('🌐 Network: Online')
  })

  window.addEventListener('offline', () => {
    showWarning('Connection lost. Some features may not work.')
    console.log('🌐 Network: Offline')
  })
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 1000) {
  let lastError = null
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      
      if (attempt < maxRetries) {
        const delay = baseDelay * Math.pow(2, attempt)
        console.log(`🔄 Retry attempt ${attempt + 1}/${maxRetries + 1} in ${delay}ms`)
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  }
  
  throw lastError
}
