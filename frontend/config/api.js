/**
 * API Configuration
 * Centralized configuration for all API endpoints
 */

// Determine the API base URL based on environment
const getApiBaseUrl = () => {
  // Check if we're in a browser environment
  if (typeof window === 'undefined') {
    // Server-side rendering
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1'
  }
  
  // Client-side
  // In development, use localhost
  if (process.env.NODE_ENV === 'development') {
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1'
  }
  
  // In production, use configured URL or detect server IP
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL
  if (configuredUrl) {
    return configuredUrl
  }
  
  // Fallback: use current host with backend port
  const protocol = window.location.protocol
  const hostname = window.location.hostname
  return `${protocol}//${hostname}:5001/api/v1`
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
    stats: '/dashboard/stats',                 // public stats (no auth)
    health: '/dashboard/system/health',        // system health
    recentActivities: '/dashboard/recent-activities',
    userStats: '/dashboard/user-stats',        // secured via auth decorator
    projectStats: '/dashboard/project-stats',  // secured
    // analytics sub-paths actually under /dashboard/analytics/* in backend
    userActivity: '/dashboard/analytics/user-activity',
    systemPerformance: '/dashboard/analytics/system-performance',
    channelMetrics: '/dashboard/analytics/channel-metrics'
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
  redeploy: (id) => `/chaincodes/${id}/deploy`,
  invoke: (id) => `/chaincodes/${id}/invoke`,
  query: (id) => `/chaincodes/${id}/query`,
  history: (id) => `/chaincodes/${id}/history`,
  upload: '/chaincodes/deploy'
  },
  
  // Analytics endpoints
  analytics: {
    dashboard: '/analytics/dashboard',     // requires can_view_analytics
    metrics: '/analytics/metrics',         // network metrics
    activities: '/analytics/activities',   // recent activities (auth)
    performance: '/analytics/performance',
    reports: '/analytics/reports'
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