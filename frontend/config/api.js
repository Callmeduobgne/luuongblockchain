/**
 * API Configuration
 * Centralized configuration for all API endpoints
 */

// Determine the API base URL based on environment
const getApiBaseUrl = () => {
  // Check if we're in a browser environment
  if (typeof window === 'undefined') {
    // Server-side rendering
    return process.env.NEXT_PUBLIC_API_URL || 'http://192.168.1.130:5001/api/v1'
  }
  
  // Client-side
  // Check for environment variable first
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL
  if (configuredUrl) {
    return configuredUrl
  }
  
  // Development: use SSH server instead of localhost
  if (process.env.NODE_ENV === 'development') {
    return 'http://192.168.1.130:5001/api/v1'
  }
  
  // Production: use SSH server as default
  return 'http://192.168.1.130:5001/api/v1'
}

export const API_BASE_URL = getApiBaseUrl()

// API Endpoints
export const API_ENDPOINTS = {
  // Auth endpoints
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    logout: '/auth/logout',
    refresh: '/auth/refresh',
    profile: '/auth/me'
  },
  
  // Dashboard endpoints
  dashboard: {
    stats: '/dashboard/stats',
    health: '/dashboard/system/health',
    metrics: '/dashboard/network/metrics',
    recent: '/dashboard/activity/recent',
    // Use Analytics API versions (public and consistent shape)
    userStats: '/analytics/user-stats',
    activityStats: '/analytics/activity-stats',
    systemPerformance: '/analytics/system-performance'
  },
  
  // Projects endpoints
  projects: {
    list: '/projects',
    create: '/projects',
    get: (id) => `/projects/${id}`,
    update: (id) => `/projects/${id}`,
    delete: (id) => `/projects/${id}`,
    stats: (id) => `/projects/${id}/stats`
  },
  
  // Channels endpoints
  channels: {
    list: '/channels',
    create: '/channels',
    get: (id) => `/channels/${id}`,
    update: (id) => `/channels/${id}`,
    delete: (id) => `/channels/${id}`
  },
  
  // Chaincodes endpoints
  chaincodes: {
    list: '/chaincodes',
    create: '/chaincodes',
    get: (id) => `/chaincodes/${id}`,
    update: (id) => `/chaincodes/${id}`,
    delete: (id) => `/chaincodes/${id}`,
    deploy: (id) => `/chaincodes/${id}/deploy`
  },
  
  // Analytics endpoints
  analytics: {
    overview: '/analytics/overview',
    transactions: '/analytics/transactions',
    performance: '/analytics/performance',
    usage: '/analytics/usage'
  }
}

// Helper function to build full URL
export const buildApiUrl = (endpoint) => {
  return `${API_BASE_URL}${endpoint}`
}

// API request configuration defaults
export const API_CONFIG = {
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  credentials: 'include', // For CORS with cookies
  timeout: 30000 // 30 seconds
}

// Health check URL (outside of /api/v1)
export const HEALTH_CHECK_URL = API_BASE_URL.replace('/api/v1', '/health')

export default {
  API_BASE_URL,
  API_ENDPOINTS,
  buildApiUrl,
  API_CONFIG,
  HEALTH_CHECK_URL
}