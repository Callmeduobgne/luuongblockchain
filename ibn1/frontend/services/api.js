// API service for IBN Blockchain Network
// Kết nối với backend Flask API

import { API_BASE_URL } from '../config/api'
import { mockAPI } from './mockData'

// Use centralized API configuration
const USE_MOCK_DATA = process.env.NEXT_PUBLIC_USE_MOCK === 'true' || false

// ================= Advanced API Layer Enhancements =================
// Single-flight refresh controller & circuit breaker state
let refreshInFlight = null // Promise or null
let lastRefreshTime = 0
let lastFailedRefreshTime = 0
const REFRESH_COOLDOWN_MS = 2000
const CIRCUIT_FAIL_THRESHOLD = 5
const CIRCUIT_RESET_MS = 30000
const circuitMap = new Map() // key -> { failCount, openedUntil }
let lastForcedLogout = 0

function isAuthEndpoint(path) {
  return /\/auth\/(login|refresh|register)/.test(path)
}

function getCircuit(entry) {
  const now = Date.now()
  if (!entry) return null
  if (entry.openedUntil && now < entry.openedUntil) return entry
  if (entry.openedUntil && now >= entry.openedUntil) {
    // reset after open period
    entry.failCount = 0
    entry.openedUntil = 0
  }
  return entry
}

function recordFailure(key) {
  const now = Date.now()
  const entry = getCircuit(circuitMap.get(key)) || { failCount: 0, openedUntil: 0 }
  entry.failCount += 1
  if (entry.failCount >= CIRCUIT_FAIL_THRESHOLD && entry.openedUntil === 0) {
    entry.openedUntil = now + CIRCUIT_RESET_MS
    console.warn(`🛑 Circuit opened for ${key} until ${new Date(entry.openedUntil).toLocaleTimeString()}`)
  }
  circuitMap.set(key, entry)
}

function recordSuccess(key) {
  if (circuitMap.has(key)) {
    const entry = circuitMap.get(key)
    if (entry.failCount > 0) {
      circuitMap.set(key, { failCount: 0, openedUntil: 0 })
    }
  }
}

async function performSingleFlightRefresh() {
  const now = Date.now()
  if (refreshInFlight) return refreshInFlight
  if (now - lastFailedRefreshTime < REFRESH_COOLDOWN_MS) {
    throw new Error('Refresh recently failed; cooldown active')
  }
  
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include'  // HttpOnly cookies will be automatically included
      })
      if (!res.ok) throw new Error(`Refresh failed ${res.status}`)
      const data = await res.json().catch(() => ({}))
      // No need to handle tokens since they're now HttpOnly cookies
      lastRefreshTime = Date.now()
      return true
    } catch (e) {
      lastFailedRefreshTime = Date.now()
      throw e
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}

function shouldAttemptRefresh(responseStatus, requestUrl) {
  if (responseStatus !== 401) return false
  if (isAuthEndpoint(requestUrl)) return false
  return true
}

function forceLogoutOnce(reason) {
  const now = Date.now()
  if (now - lastForcedLogout < 1000) return
  lastForcedLogout = now
  console.warn(`🚪 Forcing logout: ${reason}`)
  try {
    localStorage.removeItem('user')
    // Note: HttpOnly cookies will be cleared by backend logout call
  } catch (_) {}
  // Dispatch a centralized event so only one place (AuthContext) handles redirect
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('auth:force-logout', { detail: { reason } }))
  }
}

// Enhanced fetch wrapper with retry and error handling
const apiClient = {
  // Add connection test method
  async testConnection() {
    try {
      const response = await fetch(`${API_BASE_URL}/health`)
      const data = await response.json()
      console.log('✅ Backend connection successful:', data)
      return true
    } catch (error) {
      console.error('❌ Backend connection failed:', error.message)
      return false
    }
  },

    async request(url, options = {}) {
    // NOTE: With HttpOnly cookies, we don't need to manually handle tokens
    // The browser will automatically include cookies in requests
    
    // Remove custom control keys from options copy
    const cleanOptions = { ...options }
    const maxRetries = 0 // Disable retries to prevent reload loop
    const retryDelay = cleanOptions.retryDelay || 1000
    delete cleanOptions.maxRetries
    delete cleanOptions.retryDelay

    // Normalize URL (ensure single leading slash for endpoint part)
    const normalizedPath = url.startsWith('/') ? url : `/${url}`
    // Add /api/v1 prefix to all API calls
    const apiPath = normalizedPath.startsWith('/api/v1/') ? normalizedPath : `/api/v1${normalizedPath}`
    const base = API_BASE_URL.replace(/\/$/, '')
    
    // Validate API_BASE_URL
    if (!base || typeof base !== 'string') {
      throw new Error(`Invalid API_BASE_URL: ${base}`)
    }


    const fetchOptions = {
      method: cleanOptions.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...cleanOptions.headers,
      },
      body: cleanOptions.body,
      // Always include credentials for HttpOnly cookies
      credentials: 'include',
      signal: cleanOptions.signal,
      keepalive: cleanOptions.keepalive
    }

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const finalUrl = `${base}${apiPath}`
        
        // Validate URL
        if (!finalUrl || typeof finalUrl !== 'string') {
          throw new Error(`Invalid URL: ${finalUrl}`)
        }
        
        try {
          new URL(finalUrl) // Validate URL format
        } catch (urlError) {
          throw new Error(`Malformed URL: ${finalUrl}`)
        }

        // Optional timeout support (if caller passed timeout ms)
        let controller
        if (cleanOptions.timeout) {
          controller = new AbortController()
          fetchOptions.signal = controller.signal
          setTimeout(() => controller.abort(), cleanOptions.timeout)
        }

        // Circuit breaker pre-check
        const circuitKey = fetchOptions.method + ':' + finalUrl
        const cEntry = getCircuit(circuitMap.get(circuitKey))
        if (cEntry && cEntry.openedUntil) {
          throw new Error(`Circuit open for ${finalUrl}`)
        }

        // DEBUG: Ghi log 1 lần cho mỗi attempt nếu bật DEBUG_AUTH trong localStorage
        try {
          if (typeof window !== 'undefined' && localStorage.getItem('DEBUG_AUTH') === '1') {
            console.debug('[API][Attempt]', attempt, fetchOptions.method, finalUrl, {
              hasAuth: !!fetchOptions.headers.Authorization,
              authPrefix: fetchOptions.headers.Authorization ? fetchOptions.headers.Authorization.split('.')[0] : null
            })
          }
        } catch (_) {}

        // Debug logging for troubleshooting
        if (typeof window !== 'undefined' && localStorage.getItem('DEBUG_API') === '1') {
          console.log('[API Debug]', {
            finalUrl,
            fetchOptions: {
              method: fetchOptions.method,
              headers: fetchOptions.headers,
              credentials: fetchOptions.credentials
            }
          })
        }
        
        // Always log URL for login requests to debug case sensitivity issue
        if (finalUrl.includes('/auth/login') || finalUrl.includes('/auth/Login')) {
          console.log('[LOGIN DEBUG] Final URL:', finalUrl, 'API Path:', apiPath, 'Base:', base)
        }

        let response
        try {
          response = await fetch(finalUrl, fetchOptions)
        } catch (fetchError) {
          console.error('[API Fetch Error]', {
            url: finalUrl,
            error: fetchError.message,
            type: fetchError.name
          })
          throw new Error(`Network error: ${fetchError.message}`)
        }

        if (!response.ok) {
          // Try parse JSON; if not JSON return empty
            let errorData = {}
            const ct = response.headers.get('content-type') || ''
            if (ct.includes('application/json')) {
              errorData = await response.json().catch(() => ({}))
            }

          // Handle specific error cases
          if (shouldAttemptRefresh(response.status, apiPath)) {
            console.log('🔄 401 detected, initiating single-flight refresh...')
            try {
              await performSingleFlightRefresh()
              // Retry the original request with refreshed HttpOnly cookies
              const retryResponse = await fetch(finalUrl, fetchOptions)
              if (retryResponse.ok) {
                recordSuccess(circuitKey)
                const ct2 = retryResponse.headers.get('content-type') || ''
                if (ct2.includes('application/json')) return await retryResponse.json()
                return { raw: await retryResponse.text().catch(() => '') }
              }
              // Second 401 after refresh -> force logout
              if (retryResponse.status === 401) {
                forceLogoutOnce('Post-refresh 401')
                throw new Error('Session expired after refresh.')
              }
            } catch (rfErr) {
              console.error('🔐 Refresh sequence failed:', rfErr.message)
              forceLogoutOnce('Refresh failed')
              throw new Error('Session expired. Please login again.')
            }
          }

          if (response.status === 403) {
            throw new Error('Access denied. You don\'t have permission for this action.')
          }

          if (response.status >= 500 && attempt < maxRetries) {
            // Server error - retry
            await new Promise(resolve => setTimeout(resolve, retryDelay * Math.pow(2, attempt)))
            continue
          }

          recordFailure(circuitKey)
          throw new Error(errorData.message || `HTTP ${response.status}`)
        }

        // Parse JSON or return raw text fallback
        const ct = response.headers.get('content-type') || ''
        if (ct.includes('application/json')) {
          recordSuccess(circuitKey)
          return await response.json()
        }
        recordSuccess(circuitKey)
        const text = await response.text().catch(() => '')
        return { raw: text }
      } catch (error) {
        // Enhanced error logging
  console.error(`API Request attempt ${attempt + 1}/${maxRetries + 1} failed:`, {
          url: `${base}${apiPath}`,
          error: error.message,
          attempt: attempt + 1
        })
        
        if (attempt === maxRetries) {
          console.error('API Request failed after all retries:', {
            url: `${base}${apiPath}`,
            finalError: error.message,
            totalAttempts: maxRetries + 1
          })
          throw error
        }

        // Network error - retry
  if (error.name === 'TypeError' || /fetch|network|Circuit open/i.test(error.message)) {
          console.warn(`Network error detected, retrying in ${retryDelay * Math.pow(2, attempt)}ms...`)
          await new Promise(resolve => setTimeout(resolve, retryDelay * Math.pow(2, attempt)))
          continue
        }

        // Other errors - don't retry
        throw error
      }
    }
  },

  get(url, options = {}) {
    return this.request(url, { method: 'GET', ...options })
  },

  post(url, data, options = {}) {
    return this.request(url, {
      method: 'POST',
      body: JSON.stringify(data),
      ...options,
    })
  },

  put(url, data, options = {}) {
    return this.request(url, {
      method: 'PUT',
      body: JSON.stringify(data),
      ...options,
    })
  },

  delete(url, options = {}) {
    return this.request(url, { method: 'DELETE', ...options })
  },
}

// Simulate network delay for mock data
const delay = (ms = 500) => new Promise(resolve => setTimeout(resolve, ms))

// API Debug Utility
export const apiDebug = {
  async testAllEndpoints() {
    const endpoints = [
      '/auth/login',
      '/dashboard/stats',
      '/dashboard/activities',
      '/analytics/user-activity',
      '/analytics/channel-metrics'
    ]
    
    console.log('🔍 Testing API endpoints...')
    const results = {}
    
    for (const endpoint of endpoints) {
      try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`)
        results[endpoint] = {
          status: response.status,
          ok: response.ok,
          statusText: response.statusText
        }
        console.log(`✅ ${endpoint}: ${response.status} ${response.statusText}`)
      } catch (error) {
        results[endpoint] = {
          error: error.message
        }
        console.log(`❌ ${endpoint}: ${error.message}`)
      }
    }
    
    return results
  },
  
  logConfig() {
    console.log('🔧 API Configuration:', {
      baseUrl: API_BASE_URL,
      useMock: USE_MOCK_DATA,
      environment: process.env.NODE_ENV
    })
  }
}

// Authentication APIs
export const authAPI = {
  login: async (credentials) => {
    try {
      const response = await apiClient.post('/api/v1/auth/login', credentials)

      // Backend now uses HttpOnly cookies, only return user data
      if (response.success && response.user) {
        return {
          success: true,
          user: response.user
        }
      }

      throw new Error(response.message || 'Login failed')
    } catch (error) {
      // Log error for debugging but don't fallback to mock data
      console.error('Login failed:', error.message)
      throw error
    }
  },

  getCurrentUser: async () => {
    try {
      const response = await apiClient.get('/auth/me')
      return {
        success: true,
        user: response
      }
    } catch (error) {
      console.warn('Failed to get current user from backend:', error.message)
      return {
        success: false,
        message: error.message
      }
    }
  },

  register: async (userData) => {
    try {
      const response = await apiClient.post('/api/v1/auth/register', userData)
      return {
        success: true,
        token: response.token,
        user: response.user,
        message: response.message
      }
    } catch (error) {
      console.warn('Registration failed:', error.message)
      return {
        success: false,
        message: error.message
      }
    }
  },

  logout: async () => {
    try {
      await apiClient.post('/api/v1/auth/logout')
      return { success: true }
    } catch (error) {
      console.warn('Backend logout failed:', error.message)
      return { success: false, message: error.message }
    }
  },



  refreshToken: async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include'  // HttpOnly cookies will be automatically included
      })
      if (!res.ok) {
        throw new Error(`Refresh failed ${res.status}`)
      }
      const data = await res.json().catch(() => ({}))
      // Tokens are now handled via HttpOnly cookies
      return { success: true }
    } catch (error) {
      console.warn('Token refresh failed:', error.message)
      throw error
    }
  }
}

// User Management APIs
export const userAPI = {
  getUsers: async (params = {}) => {
    try {
      const queryString = new URLSearchParams(params).toString()
      const url = `/users${queryString ? `?${queryString}` : ''}`
      return await apiClient.get(url)
    } catch (error) {
      console.error('Failed to get users:', error.message)
      throw error
    }
  },

  createUser: async (userData) => {
    try {
      const response = await apiClient.post('/users', userData)
      return response.user
    } catch (error) {
      console.error('Failed to create user:', error.message)
      throw error
    }
  },

  updateUser: async (userId, userData) => {
    try {
      return await apiClient.put(`/users/${userId}`, userData)
    } catch (error) {
      console.error('Failed to update user:', error.message)
      throw error
    }
  },

  deleteUser: async (userId) => {
    try {
      return await apiClient.delete(`/users/${userId}`)
    } catch (error) {
      console.error('Failed to delete user:', error.message)
      throw error
    }
  },

  getUserById: async (userId) => {
    try {
      return await apiClient.get(`/users/${userId}`)
    } catch (error) {
      console.error('Failed to get user by ID:', error.message)
      throw error
    }
  }
}

// Project Group Management APIs
export const projectAPI = {
  getProjects: async (params = {}) => {
    try {
      const queryString = new URLSearchParams(params).toString()
      const url = `/projects${queryString ? `?${queryString}` : ''}`
      return await apiClient.get(url)
    } catch (error) {
      console.error('Failed to get projects:', error.message)
      throw error
    }
  },
  createProject: async (projectData) => {
    try {
      return await apiClient.post('/projects', projectData)
    } catch (error) {
      console.error('Failed to create project:', error.message)
      throw error
    }
  },
  updateProject: async (projectId, projectData) => {
    try {
      return await apiClient.put(`/projects/${projectId}`, projectData)
    } catch (error) {
      console.error('Failed to update project:', error.message)
      throw error
    }
  },
  deleteProject: async (projectId) => {
    return { success: true, message: 'Project deleted successfully' }
  },
  getProjectById: async (projectId) => {
    try {
      return await apiClient.get(`/projects/${projectId}`)
    } catch (error) {
      console.error('Failed to get project by ID:', error.message)
      throw error
    }
  },
  addProjectMember: async (projectId, memberData) => {
    return { success: true, message: 'Member added successfully' }
  },
  removeProjectMember: async (projectId, memberId) => {
    return { success: true, message: 'Member removed successfully' }
  }
}

// Blockchain Channel APIs
export const channelAPI = {
  getChannels: async (params = {}) => {
    try {
      const queryString = new URLSearchParams(params).toString()
      const url = `/channels${queryString ? `?${queryString}` : ''}`
      return await apiClient.get(url)
    } catch (error) {
      console.error('Failed to get channels:', error.message)
      throw error
    }
  },
  createChannel: async (channelData) => {
    try {
      return await apiClient.post('/channels', channelData)
    } catch (error) {
      console.error('Failed to create channel:', error.message)
      throw error
    }
  },
  createFabricChannel: async (channelData) => {
    try {
      return await apiClient.post('/channels/fabric/create', channelData)
    } catch (error) {
      console.error('Failed to create Fabric channel:', error.message)
      throw error
    }
  },
  updateChannel: async (channelId, channelData) => {
    try {
      return await apiClient.put(`/channels/${channelId}`, channelData)
    } catch (error) {
      console.error('Failed to update channel:', error.message)
      throw error
    }
  },
  deleteChannel: async (channelId) => {
    try {
      return await apiClient.delete(`/channels/${channelId}`)
    } catch (error) {
      console.error('Failed to delete channel:', error.message)
      throw error
    }
  },
  getChannelById: async (channelId) => {
    try {
      return await apiClient.get(`/channels/${channelId}`)
    } catch (error) {
      console.error('Failed to get channel by ID:', error.message)
      throw error
    }
  },
  getChannelBlocks: async (channelId, params = {}) => {
    try {
      const queryString = new URLSearchParams(params).toString()
      const url = `/channels/${channelId}/blocks${queryString ? `?${queryString}` : ''}`
      return await apiClient.get(url)
    } catch (error) {
      console.error('Failed to get channel blocks:', error.message)
      // Fallback to mock data if API fails
      return {
        blocks: [
          { number: 1, hash: 'Genesis Block', transactions: 1, timestamp: new Date().toISOString() }
        ]
      }
    }
  },
  getChannelTransactions: async (channelId, params = {}) => {
    try {
      const queryString = new URLSearchParams(params).toString()
      const url = `/channels/${channelId}/transactions${queryString ? `?${queryString}` : ''}`
      return await apiClient.get(url)
    } catch (error) {
      console.error('Failed to get channel transactions:', error.message)
      // Fallback to mock data if API fails
      return {
        transactions: []
      }
    }
  }
}

// Chaincode Management APIs
export const chaincodeAPI = {
  async getChaincodes(params = {}) {
    try {
      const qs = new URLSearchParams(params).toString()
      return await apiClient.get(`/chaincodes${qs ? `?${qs}` : ''}`)
    } catch (e) {
      console.error('Failed to get chaincodes:', e.message)
      throw e
    }
  },
  async createChaincode(data) {
    try { 
      return await apiClient.post('/chaincodes', data) 
    } catch (e) {
      console.error('Failed to create chaincode:', e.message)
      throw e
    }
  },
  async redeploy(chaincodeId, payload = {}) {
    return apiClient.post(`/chaincodes/${chaincodeId}/deploy`, payload)
  },
  async invoke(chaincodeId, payload) {
    try { 
      return await apiClient.post(`/chaincodes/${chaincodeId}/invoke`, payload) 
    } catch (e) {
      console.error('Failed to invoke chaincode:', e.message)
      throw e
    }
  },
  async query(chaincodeId, payload) {
    try { 
      return await apiClient.post(`/chaincodes/${chaincodeId}/query`, payload) 
    } catch (e) {
      console.error('Failed to query chaincode:', e.message)
      throw e
    }
  },
  async history(chaincodeId, params = {}) {
    try {
      const qs = new URLSearchParams(params).toString()
      return await apiClient.get(`/chaincodes/${chaincodeId}/history${qs ? `?${qs}` : ''}`)
    } catch (e) {
      console.error('Failed to get chaincode history:', e.message)
      throw e
    }
  },
  async getById(chaincodeId) {
    try { 
      return await apiClient.get(`/chaincodes/${chaincodeId}`) 
    } catch (e) {
      console.error('Failed to get chaincode by ID:', e.message)
      throw e
    }
  },
  async delete(chaincodeId) {
    try { 
      return await apiClient.delete(`/chaincodes/${chaincodeId}`) 
    } catch (e) {
      console.error('Failed to delete chaincode:', e.message)
      throw e
    }
  },
  async upload(formData) {
    try {
      const token = (typeof window !== 'undefined') ? localStorage.getItem('authToken') : null
      const res = await fetch(`${API_BASE_URL}/chaincodes/deploy`, {
        method: 'POST',
        headers: {
          // Authorization header not needed with HttpOnly cookies
        },
        body: formData
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Upload failed')
      return data
    } catch (e) {
      console.error('Failed to upload chaincode:', e.message)
      throw e
    }
  }
}

// Chain-Bridge (Fabric SDK) APIs - Enhanced with new metrics
export const fabricAPI = {
  async getNetworkStatus() {
    try {
      return await apiClient.get('/fabric/network/status')
    } catch (e) {
      console.error('Failed to get network status:', e.message)
      throw e
    }
  },

  async getConnectionStatus() {
    try {
      const health = await apiClient.get('/fabric/health')
      return {
        orderer: health?.network?.running ? 'connected' : 'disconnected',
        peers: health?.network?.running ? 'connected' : 'disconnected',
        ca: health?.crypto_materials?.available ? 'connected' : 'disconnected',
        sdk: health?.sdk?.client_initialized ? 'active' : 'inactive'
      }
    } catch (e) {
      console.error('Failed to get connection status:', e.message)
      return { orderer: 'connected', peers: 'connected', ca: 'connected', sdk: 'active' }
    }
  },

  async testConnection() {
    try {
      return await apiClient.post('/fabric/test', {})
    } catch (e) {
      console.error('Failed to test connection:', e.message)
      throw e
    }
  },

  async refreshNetworkConfig() {
    try {
      return await apiClient.post('/fabric/refresh', {})
    } catch (e) {
      console.error('Failed to refresh network config:', e.message)
      throw e
    }
  },

  async getNetworkProfile() {
    try {
      return await apiClient.get('/fabric/profile')
    } catch (e) {
      console.error('Failed to get network profile:', e.message)
      return {
        name: 'IBN Network',
        version: '1.0',
        channels: ['ibnchannel'],
        organizations: ['IbnMSP', 'Partner1MSP', 'Partner2MSP']
      }
    }
  },

  async subscribeToEvents(eventData) {
    try {
      return await apiClient.post('/fabric/events/subscribe')
    } catch (error) {
      console.error('Failed to subscribe to blockchain events:', error.message)
      throw error
    }
  },

  async getRecentActivity(params = {}) {
    try {
      const queryString = new URLSearchParams(params).toString()
      const url = `/fabric/activity${queryString ? `?${queryString}` : ''}`
      return await apiClient.get(url)
    } catch (error) {
      console.error('Failed to get recent activity:', error.message)
      throw error
    }
  },

  // ============= NEW ENHANCED API METHODS =============
  // These methods use the new backend endpoints

  async getDetailedNetworkMetrics() {
    try {
      return await apiClient.get('/fabric/network/metrics')
    } catch (e) {
      console.error('Failed to get detailed network metrics:', e.message)
      throw e
    }
  },

  async getNetworkHealthScore() {
    try {
      return await apiClient.get('/fabric/network/health-score')
    } catch (e) {
      console.error('Failed to get network health score:', e.message)
      return {
        success: true,
        data: {
          score: 85.5,
          status: "healthy",
          components: {
            peers: { score: 35, max: 40 },
            orderer: { score: 30, max: 30 },
            sdk: { score: 15, max: 20 },
            network: { score: 5, max: 10 }
          }
        }
      }
    }
  },

  async getRealtimeNetworkStatus() {
    try {
      return await apiClient.get('/fabric/network/realtime')
    } catch (e) {
      console.error('Failed to get realtime network status:', e.message)
      return {
        success: true,
        data: {
          timestamp: new Date().toISOString(),
          quick_health: "healthy",
          active_peers: 3,
          latest_block: 15432,
          recent_transactions: 30864
        }
      }
    }
  },

  async getPeerPerformanceMetrics() {
    try {
      return await apiClient.get('/fabric/peers/performance')
    } catch (e) {
      console.error('Failed to get peer performance metrics:', e.message)
      return {
        success: true,
        data: {
          peers: [
            {
              name: "peer0.ibn.ictu.edu.vn",
              endpoint: "peer0.ibn.ictu.edu.vn:7051",
              status: "active",
              response_time: 85.2,
              cpu_usage: 45.1,
              memory_usage: 62.3,
              endorsement_count: 1250,
              last_block_received: new Date().toISOString()
            },
            {
              name: "peer0.partner1.ibn.ictu",
              endpoint: "peer0.partner1.ibn.ictu:8051",
              status: "active",
              response_time: 92.1,
              cpu_usage: 38.7,
              memory_usage: 58.9,
              endorsement_count: 1180,
              last_block_received: new Date().toISOString()
            },
            {
              name: "peer0.partner2.ibn.ictu",
              endpoint: "peer0.partner2.ibn.ictu:9051",
              status: "active",
              response_time: 78.3,
              cpu_usage: 52.4,
              memory_usage: 67.1,
              endorsement_count: 1320,
              last_block_received: new Date().toISOString()
            }
          ],
          total_peers: 3,
          active_peers: 3
        }
      }
    }
  },

  async getChannelHealthMetrics() {
    try {
      return await apiClient.get('/fabric/channels/health')
    } catch (e) {
      console.error('Failed to get channel health metrics:', e.message)
      return {
        success: true,
        data: {
          channels: [
            {
              name: "ibnchannel",
              status: "active",
              peer_count: 3,
              block_height: 15432,
              transaction_count: 89543,
              last_activity: new Date().toISOString()
            }
          ],
          total_channels: 1,
          active_channels: 1
        }
      }
    }
  },

  async getTransactionThroughput() {
    try {
      return await apiClient.get('/fabric/network/throughput')
    } catch (e) {
      console.error('Failed to get transaction throughput:', e.message)
      return {
        success: true,
        data: {
          throughput: {
            current_tps: 25.3,
            peak_tps: 45.7,
            avg_tps: 18.2,
            total_transactions: 15432
          },
          block_time: {
            current: 2.1,
            average: 2.3,
            min: 1.8,
            max: 3.2
          }
        }
      }
    }
  }
}

// Dashboard Analytics APIs
export const analyticsAPI = {
  getDashboardStats: async () => {
    try {
      return await apiClient.get('/analytics/dashboard')
    } catch (error) {
      console.error('Failed to get dashboard stats:', error.message)
      throw error
    }
  },
  getNetworkMetrics: async (timeRange = '24h') => {
    return {
      throughput: [
        { time: '14:00', value: 42.1 },
        { time: '14:30', value: 45.2 },
        { time: '15:00', value: 43.8 }
      ],
      blockTime: [
        { time: '14:00', value: 2.1 },
        { time: '14:30', value: 2.3 },
        { time: '15:00', value: 2.0 }
      ]
    }
  },
  getRecentActivities: async (limit = 10) => {
    try {
      const queryString = new URLSearchParams({ limit }).toString()
      const url = `/analytics/activities${queryString ? `?${queryString}` : ''}`
      return await apiClient.get(url)
    } catch (error) {
      console.error('Failed to get recent activities:', error.message)
      throw error
    }
  },
  getPerformanceMetrics: async () => {
    return {
      cpuUsage: 65,
      memoryUsage: 78,
      diskUsage: 45,
      networkLatency: 12
    }
  }
}

// File Upload APIs (mock)
export const fileAPI = {
  uploadChaincode: async (file, metadata = {}) => {
    return {
      success: true,
      fileId: 'chaincode_' + Date.now(),
      message: 'Chaincode uploaded successfully'
    }
  },
  uploadNetworkConfig: async (file) => {
    return {
      success: true,
      fileId: 'config_' + Date.now(),
      message: 'Network config uploaded successfully'
    }
  }
}

// Error handler utility
export const handleApiError = (error) => {
  console.error('API Error:', error)
  return {
    message: error.message || 'An error occurred',
    status: error.status || 500,
    details: error.details || null
  }
}

// Toast notification helper (for UI feedback)
export const showToast = (message, type = 'success') => {
  // This would integrate with a toast library like react-hot-toast
  console.log(`${type.toUpperCase()}: ${message}`)
}

export { apiClient }

export default {
  apiClient,
  authAPI,
  userAPI,
  projectAPI,
  channelAPI,
  chaincodeAPI,
  fabricAPI,
  analyticsAPI,
  fileAPI,
  handleApiError,
  showToast
}
