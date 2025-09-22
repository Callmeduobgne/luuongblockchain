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
  const refreshToken = (typeof window !== 'undefined') ? localStorage.getItem('refreshToken') : null
  if (!refreshToken) throw new Error('No refresh token present')
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${refreshToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include'
      })
      if (!res.ok) throw new Error(`Refresh failed ${res.status}`)
      const data = await res.json().catch(() => ({}))
      if (!data.token) throw new Error('Refresh response missing token')
      localStorage.setItem('authToken', data.token)
      if (data.refresh_token) localStorage.setItem('refreshToken', data.refresh_token)
      lastRefreshTime = Date.now()
      return data.token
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
    localStorage.removeItem('authToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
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
    // NOTE: Nếu chạy trong môi trường SSR (Next.js) localStorage chưa khả dụng
    // nên cần kiểm tra window trước khi truy cập để tránh ReferenceError.
    const initialToken = (typeof window !== 'undefined') ? localStorage.getItem('authToken') : null
    
    // Remove custom control keys from options copy
    const cleanOptions = { ...options }
    const maxRetries = 0 // Disable retries to prevent reload loop
    const retryDelay = cleanOptions.retryDelay || 1000
    delete cleanOptions.maxRetries
    delete cleanOptions.retryDelay

    // Normalize URL (ensure single leading slash for endpoint part)
    const normalizedPath = url.startsWith('/') ? url : `/${url}`
    const base = API_BASE_URL.replace(/\/$/, '')
    
    // Validate API_BASE_URL
    if (!base || typeof base !== 'string') {
      throw new Error(`Invalid API_BASE_URL: ${base}`)
    }


    const fetchOptions = {
      method: cleanOptions.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(initialToken && { Authorization: `Bearer ${initialToken}` }),
        ...cleanOptions.headers,
      },
      body: cleanOptions.body,
      // Allow caller to pass credentials/others
      credentials: cleanOptions.credentials || 'include',
      signal: cleanOptions.signal,
      keepalive: cleanOptions.keepalive
    }

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const finalUrl = `${base}${normalizedPath}`
        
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
          if (shouldAttemptRefresh(response.status, normalizedPath)) {
            console.log('🔄 401 detected, initiating single-flight refresh...')
            try {
              const newToken = await performSingleFlightRefresh()
              // Lấy token mới nhất mỗi lần retry để tránh dùng token cũ
              fetchOptions.headers.Authorization = `Bearer ${newToken}`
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
          url: `${base}${normalizedPath}`,
          error: error.message,
          attempt: attempt + 1
        })
        
        if (attempt === maxRetries) {
          console.error('API Request failed after all retries:', {
            url: `${base}${normalizedPath}`,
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
      const response = await apiClient.post('/auth/login', credentials)

      // Backend returns 'token' not 'access_token'
      if (response.token) {
        // Only store token, user data will be fetched when needed
        localStorage.setItem('authToken', response.token)
        if (response.refresh_token) {
          localStorage.setItem('refreshToken', response.refresh_token)
        }
        return {
          success: true,
          token: response.token,
          user: response.user
        }
      }

      throw new Error(response.message || 'Login failed')
    } catch (error) {
      // Fallback to mock data if backend is not available
      console.warn('Backend not available, using mock data:', error.message)
      await delay()

      if (credentials.email && credentials.password) {
        const token = 'mock-jwt-token-' + Date.now()
        const user = {
          id: 1,
          name: 'Admin User',
          email: credentials.email,
          role: 'admin', // Fixed: should be 'admin' not 'Administrator'
          permissions: {
            user_management: true,
            project_management: true,
            channel_management: true,
            chaincode_management: true,
            system_admin: true
          }
        }
        localStorage.setItem('authToken', token)
        return {
          success: true,
          token,
          user
        }
      }
      throw new Error('Invalid credentials')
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
      const response = await apiClient.post('/auth/register', userData)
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
      await apiClient.post('/auth/logout')
      return { success: true }
    } catch (error) {
      console.warn('Backend logout failed:', error.message)
      return { success: false, message: error.message }
    }
  },



  refreshToken: async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken')
      if (!refreshToken) {
        throw new Error('No refresh token')
      }
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${refreshToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include'
      })
      if (!res.ok) {
        throw new Error(`Refresh failed ${res.status}`)
      }
      const data = await res.json().catch(() => ({}))
      if (data.token) {
        localStorage.setItem('authToken', data.token)
        if (data.refresh_token) {
          localStorage.setItem('refreshToken', data.refresh_token)
        }
        return { success: true, token: data.token, refresh_token: data.refresh_token }
      }
      throw new Error('Invalid refresh response')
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
      console.warn('Backend not available, using mock data:', error.message)
      await delay()
      return mockAPI.getUsers()
    }
  },

  createUser: async (userData) => {
    try {
      return await apiClient.post('/users', userData)
    } catch (error) {
      console.warn('Backend not available, using mock data:', error.message)
      await delay(800)
      return mockAPI.createUser(userData)
    }
  },

  updateUser: async (userId, userData) => {
    try {
      return await apiClient.put(`/users/${userId}`, userData)
    } catch (error) {
      console.warn('Backend not available, using mock data:', error.message)
      await delay(600)
      return mockAPI.updateUser(userId, userData)
    }
  },

  deleteUser: async (userId) => {
    try {
      return await apiClient.delete(`/users/${userId}`)
    } catch (error) {
      console.warn('Backend not available, using mock data:', error.message)
      await delay(400)
      return mockAPI.deleteUser(userId)
    }
  },

  getUserById: async (userId) => {
    try {
      return await apiClient.get(`/users/${userId}`)
    } catch (error) {
      console.warn('Backend not available, using mock data:', error.message)
      await delay(300)
      const users = await mockAPI.getUsers()
      return users.find(user => user.id === userId)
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
      console.warn('Backend not available, using mock data:', error.message)
      await delay()
      return mockAPI.getProjects()
    }
  },
  createProject: async (projectData) => {
    try {
      return await apiClient.post('/projects', projectData)
    } catch (error) {
      console.warn('Backend not available, using mock data:', error.message)
      await delay(1000)
      return mockAPI.createProject(projectData)
    }
  },
  updateProject: async (projectId, projectData) => {
    await delay(600)
    const projects = await mockAPI.getProjects()
    const index = projects.findIndex(p => p.id === projectId)
    if (index !== -1) {
      projects[index] = { ...projects[index], ...projectData }
      return projects[index]
    }
    throw new Error('Project not found')
  },
  deleteProject: async (projectId) => {
    await delay(400)
    return { success: true, message: 'Project deleted successfully' }
  },
  getProjectById: async (projectId) => {
    await delay(300)
    const projects = await mockAPI.getProjects()
    return projects.find(project => project.id === projectId)
  },
  addProjectMember: async (projectId, memberData) => {
    await delay(500)
    return { success: true, message: 'Member added successfully' }
  },
  removeProjectMember: async (projectId, memberId) => {
    await delay(400)
    return { success: true, message: 'Member removed successfully' }
  }
}

// Blockchain Channel APIs
export const channelAPI = {
  getChannels: async (params = {}) => {
    await delay()
    return mockAPI.getChannels()
  },
  createChannel: async (channelData) => {
    await delay(1200)
    return mockAPI.createChannel(channelData)
  },
  updateChannel: async (channelId, channelData) => {
    await delay(600)
    return { success: true, message: 'Channel updated successfully' }
  },
  deleteChannel: async (channelId) => {
    await delay(500)
    return { success: true, message: 'Channel deleted successfully' }
  },
  getChannelById: async (channelId) => {
    await delay(300)
    const channels = await mockAPI.getChannels()
    return channels.find(channel => channel.id === channelId)
  },
  getChannelBlocks: async (channelId, params = {}) => {
    await delay(400)
    return {
      blocks: [
        { number: 15432, hash: '0xabc123...', transactions: 5, timestamp: '2024-01-15 14:30:00' },
        { number: 15431, hash: '0xdef456...', transactions: 3, timestamp: '2024-01-15 14:28:00' },
        { number: 15430, hash: '0x789xyz...', transactions: 7, timestamp: '2024-01-15 14:25:00' }
      ]
    }
  },
  getChannelTransactions: async (channelId, params = {}) => {
    await delay(400)
    return {
      transactions: [
        { id: '0x123abc...', block: 15432, chaincode: 'asset-transfer', function: 'CreateAsset' },
        { id: '0x456def...', block: 15431, chaincode: 'supply-chain', function: 'TrackProduct' }
      ]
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
      console.warn('Falling back to mock chaincodes:', e.message)
      await delay(400)
      return mockAPI.getChaincodes()
    }
  },
  async createChaincode(data) {
    try { return await apiClient.post('/chaincodes', data) } catch (e) {
      console.warn('Mock create chaincode fallback:', e.message)
      await delay(600)
      return mockAPI.deployChaincode(data)
    }
  },
  async redeploy(chaincodeId, payload = {}) {
    return apiClient.post(`/chaincodes/${chaincodeId}/deploy`, payload)
  },
  async invoke(chaincodeId, payload) {
    try { return await apiClient.post(`/chaincodes/${chaincodeId}/invoke`, payload) } catch (e) {
      console.warn('Invoke fallback mock:', e.message)
      await delay(500)
      return mockAPI.invokeChaincode(chaincodeId, payload)
    }
  },
  async query(chaincodeId, payload) {
    try { return await apiClient.post(`/chaincodes/${chaincodeId}/query`, payload) } catch (e) {
      console.warn('Query fallback mock:', e.message)
      await delay(300)
      return { success: true, result: { key: 'asset1', value: { owner: 'John', value: '1000', color: 'blue' } } }
    }
  },
  async history(chaincodeId, params = {}) {
    try {
      const qs = new URLSearchParams(params).toString()
      return await apiClient.get(`/chaincodes/${chaincodeId}/history${qs ? `?${qs}` : ''}`)
    } catch (e) {
      console.warn('History fallback mock:', e.message)
      return { total: 0, invocations: [] }
    }
  },
  async getById(chaincodeId) {
    try { return await apiClient.get(`/chaincodes/${chaincodeId}`) } catch (e) {
      await delay(200)
      const list = await mockAPI.getChaincodes();
      return list.find(c => c.id === chaincodeId)
    }
  },
  async delete(chaincodeId) {
    try { return await apiClient.delete(`/chaincodes/${chaincodeId}`) } catch (e) {
      console.warn('Delete fallback mock:', e.message)
      return { success: true, message: 'Deleted (mock)' }
    }
  },
  async upload(formData) {
    try {
      const token = (typeof window !== 'undefined') ? localStorage.getItem('authToken') : null
      const res = await fetch(`${API_BASE_URL}/chaincodes/deploy`, {
        method: 'POST',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: formData
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Upload failed')
      return data
    } catch (e) {
      console.warn('Upload fallback mock:', e.message)
      return { success: true, message: 'Mock upload success', chaincode: { name: formData.get('name') } }
    }
  }
}

// Chain-Bridge (Fabric SDK) APIs
export const fabricAPI = {
  async getNetworkStatus() {
    try {
      return await apiClient.get('/fabric/network/status')
    } catch (e) {
      console.warn('fabricAPI.getNetworkStatus fallback to mock:', e.message)
      await delay(400)
      return mockAPI.getNetworkStatus()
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
      console.warn('fabricAPI.getConnectionStatus fallback:', e.message)
      await delay(300)
      return { orderer: 'connected', peers: 'connected', ca: 'connected', sdk: 'active' }
    }
  },

  async testConnection() {
    try {
      return await apiClient.post('/fabric/test', {})
    } catch (e) {
      console.warn('fabricAPI.testConnection fallback:', e.message)
      await delay(600)
      return { success: true, message: 'All connections are healthy (mock)' }
    }
  },

  async refreshNetworkConfig() {
    try {
      return await apiClient.post('/fabric/refresh', {})
    } catch (e) {
      console.warn('fabricAPI.refreshNetworkConfig fallback:', e.message)
      await delay(400)
      return { success: true, message: 'Network configuration refreshed (mock)' }
    }
  },

  async getNetworkProfile() {
    try {
      return await apiClient.get('/fabric/profile')
    } catch (e) {
      console.warn('fabricAPI.getNetworkProfile fallback:', e.message)
      await delay(400)
      return {
        name: 'IBN Network',
        version: '1.0',
        channels: ['ibnchannel'],
        organizations: ['IbnMSP', 'Partner1MSP', 'Partner2MSP']
      }
    }
  },

  async subscribeToEvents(eventData) {
    await delay(300)
    return { success: true, message: 'Subscribed to blockchain events (mock)' }
  },

  async getRecentActivity(params = {}) {
    await delay(300)
    return mockAPI.getSDKActivity()
  }
}

// Dashboard Analytics APIs
export const analyticsAPI = {
  getDashboardStats: async () => {
    await delay(500)
    return mockAPI.getDashboardStats()
  },
  getNetworkMetrics: async (timeRange = '24h') => {
    await delay(600)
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
    await delay(300)
    return mockAPI.getRecentActivities().slice(0, limit)
  },
  getPerformanceMetrics: async () => {
    await delay(400)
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
    await delay(2000) // Simulate file upload time
    return {
      success: true,
      fileId: 'chaincode_' + Date.now(),
      message: 'Chaincode uploaded successfully'
    }
  },
  uploadNetworkConfig: async (file) => {
    await delay(1000)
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
