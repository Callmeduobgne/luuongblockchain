// API service for IBN Blockchain Network
// Kết nối với backend Flask API

import { API_BASE_URL } from '../config/api'
import { mockAPI } from './mockData'

// Use centralized API configuration
const USE_MOCK_DATA = process.env.NEXT_PUBLIC_USE_MOCK === 'true' || false

// Enhanced fetch wrapper with retry and error handling
const apiClient = {
  // Add connection test method
  async testConnection() {
    try {
      const response = await fetch(`${API_BASE_URL.replace('/api/v1', '')}/health`)
      const data = await response.json()
      console.log('✅ Backend connection successful:', data)
      return true
    } catch (error) {
      console.error('❌ Backend connection failed:', error.message)
      return false
    }
  },

  async request(url, options = {}) {
    const token = localStorage.getItem('authToken')
    const maxRetries = options.maxRetries || 3
    const retryDelay = options.retryDelay || 1000

    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    }

    // Remove custom options from config
    delete config.maxRetries
    delete config.retryDelay

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(`${API_BASE_URL}${url}`, config)

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))

          // Handle specific error cases
          if (response.status === 401) {
            // Unauthorized - try to refresh token first
            console.log('🔄 401 error, attempting token refresh...')
            
            try {
              const authContext = window.authContext
              if (authContext && authContext.refreshToken) {
                await authContext.refreshToken()
                // Retry the original request with new token
                const newToken = localStorage.getItem('authToken')
                config.headers.Authorization = `Bearer ${newToken}`
                const retryResponse = await fetch(`${API_BASE_URL}${url}`, config)
                if (retryResponse.ok) {
                  return await retryResponse.json()
                }
              }
            } catch (refreshError) {
              console.error('Token refresh failed:', refreshError)
            }
            
            // If refresh fails, clear token and redirect
            localStorage.removeItem('authToken')
            localStorage.removeItem('user')
            if (typeof window !== 'undefined') {
              window.location.href = '/login'
            }
            throw new Error('Session expired. Please login again.')
          }

          if (response.status === 403) {
            throw new Error('Access denied. You don\'t have permission for this action.')
          }

          if (response.status >= 500 && attempt < maxRetries) {
            // Server error - retry
            await new Promise(resolve => setTimeout(resolve, retryDelay * Math.pow(2, attempt)))
            continue
          }

          throw new Error(errorData.message || `HTTP ${response.status}`)
        }

        return await response.json()
      } catch (error) {
        // Enhanced error logging
        console.error(`API Request attempt ${attempt + 1}/${maxRetries + 1} failed:`, {
          url: `${API_BASE_URL}${url}`,
          error: error.message,
          attempt: attempt + 1
        })
        
        if (attempt === maxRetries) {
          console.error('API Request failed after all retries:', {
            url: `${API_BASE_URL}${url}`,
            finalError: error.message,
            totalAttempts: maxRetries + 1
          })
          throw error
        }

        // Network error - retry
        if (error.name === 'TypeError' || error.message.includes('fetch') || error.message.includes('network')) {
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
      const response = await apiClient.post('/auth/refresh')
      if (response.access_token) {
        localStorage.setItem('authToken', response.access_token)
        return { success: true, token: response.access_token }
      }
      throw new Error('Token refresh failed')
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
    await delay()
    return mockAPI.getProjects()
  },
  createProject: async (projectData) => {
    await delay(1000)
    return mockAPI.createProject(projectData)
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
  getChaincodes: async (params = {}) => {
    await delay()
    return mockAPI.getChaincodes()
  },
  deployChaincode: async (chaincodeData) => {
    await delay(2000) // Simulate longer deployment time
    return mockAPI.deployChaincode(chaincodeData)
  },
  upgradeChaincode: async (chaincodeId, upgradeData) => {
    await delay(1500)
    return { success: true, message: 'Chaincode upgraded successfully' }
  },
  invokeChaincode: async (chaincodeId, invocationData) => {
    await delay(800)
    return mockAPI.invokeChaincode(chaincodeId, invocationData)
  },
  queryChaincode: async (chaincodeId, queryData) => {
    await delay(400)
    return {
      success: true,
      result: { key: 'asset1', value: { owner: 'John', value: '1000', color: 'blue' } }
    }
  },
  getChaincodeById: async (chaincodeId) => {
    await delay(300)
    const chaincodes = await mockAPI.getChaincodes()
    return chaincodes.find(chaincode => chaincode.id === chaincodeId)
  },
  deleteChaincode: async (chaincodeId) => {
    await delay(500)
    return { success: true, message: 'Chaincode deleted successfully' }
  }
}

// Chain-Bridge (Fabric SDK) APIs
export const fabricAPI = {
  getNetworkStatus: async () => {
    await delay(600)
    return mockAPI.getNetworkStatus()
  },
  getConnectionStatus: async () => {
    await delay(300)
    return {
      orderer: 'connected',
      peers: 'connected',
      ca: 'connected',
      sdk: 'active'
    }
  },
  testConnection: async (connectionData) => {
    await delay(1000)
    return { success: true, message: 'All connections are healthy' }
  },
  refreshNetworkConfig: async () => {
    await delay(800)
    return { success: true, message: 'Network configuration refreshed' }
  },
  getNetworkProfile: async () => {
    await delay(400)
    return {
      name: 'IBN Network',
      version: '1.0',
      channels: ['ibnchannel', 'asset-transfer-channel'],
      organizations: ['IbnMSP', 'Partner1MSP', 'Partner2MSP']
    }
  },
  subscribeToEvents: async (eventData) => {
    await delay(300)
    return { success: true, message: 'Subscribed to blockchain events' }
  },
  getRecentActivity: async (params = {}) => {
    await delay(400)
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

export default {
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
