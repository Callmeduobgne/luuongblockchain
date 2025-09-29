/**
 * API Cache System for Performance Optimization
 * Implements in-memory caching with TTL and localStorage backup
 */

class APICache {
  constructor() {
    this.cache = new Map()
    this.defaultTTL = 5 * 60 * 1000 // 5 minutes default TTL
    this.maxCacheSize = 100 // Maximum number of cached items
    this.storagePrefix = 'ibn_api_cache_'
    
    // Load cache from localStorage on initialization
    this.loadFromStorage()
    
    // Setup periodic cleanup
    this.setupCleanup()
  }

  /**
   * Generate cache key from URL and options
   */
  generateKey(url, options = {}) {
    const { headers, method = 'GET' } = options
    const keyData = {
      url,
      method,
      headers: headers ? JSON.stringify(headers) : null
    }
    return btoa(JSON.stringify(keyData)).replace(/[^a-zA-Z0-9]/g, '')
  }

  /**
   * Get cached data
   */
  get(key) {
    const cached = this.cache.get(key)
    
    if (!cached) {
      return null
    }

    // Check if expired
    if (Date.now() > cached.expiresAt) {
      this.cache.delete(key)
      this.removeFromStorage(key)
      return null
    }

    // Update access time for LRU
    cached.lastAccessed = Date.now()
    return cached.data
  }

  /**
   * Set cached data
   */
  set(key, data, ttl = this.defaultTTL) {
    const now = Date.now()
    const cacheItem = {
      data,
      createdAt: now,
      lastAccessed: now,
      expiresAt: now + ttl,
      ttl
    }

    // Check cache size limit
    if (this.cache.size >= this.maxCacheSize) {
      this.evictLRU()
    }

    this.cache.set(key, cacheItem)
    this.saveToStorage(key, cacheItem)
  }

  /**
   * Check if data is cached and valid
   */
  has(key) {
    return this.get(key) !== null
  }

  /**
   * Clear specific cache entry
   */
  delete(key) {
    this.cache.delete(key)
    this.removeFromStorage(key)
  }

  /**
   * Clear all cache
   */
  clear() {
    this.cache.clear()
    this.clearStorage()
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const entries = Array.from(this.cache.entries())
    const now = Date.now()
    
    return {
      size: this.cache.size,
      maxSize: this.maxCacheSize,
      entries: entries.map(([key, item]) => ({
        key,
        size: JSON.stringify(item.data).length,
        age: now - item.createdAt,
        ttl: item.ttl,
        expiresIn: item.expiresAt - now,
        lastAccessed: now - item.lastAccessed
      }))
    }
  }

  /**
   * Evict least recently used item
   */
  evictLRU() {
    let oldestKey = null
    let oldestTime = Date.now()

    for (const [key, item] of this.cache.entries()) {
      if (item.lastAccessed < oldestTime) {
        oldestTime = item.lastAccessed
        oldestKey = key
      }
    }

    if (oldestKey) {
      this.delete(oldestKey)
    }
  }

  /**
   * Setup periodic cleanup of expired items
   */
  setupCleanup() {
    setInterval(() => {
      const now = Date.now()
      const expiredKeys = []

      for (const [key, item] of this.cache.entries()) {
        if (now > item.expiresAt) {
          expiredKeys.push(key)
        }
      }

      expiredKeys.forEach(key => this.delete(key))
      
      if (expiredKeys.length > 0) {
        console.log(`🧹 Cleaned up ${expiredKeys.length} expired cache entries`)
      }
    }, 60000) // Cleanup every minute
  }

  /**
   * Save cache item to localStorage
   */
  saveToStorage(key, item) {
    // Skip if running on server-side
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return
    }

    try {
      const storageKey = this.storagePrefix + key
      const storageData = {
        ...item,
        version: '1.0'
      }
      localStorage.setItem(storageKey, JSON.stringify(storageData))
    } catch (error) {
      console.warn('Failed to save cache to localStorage:', error)
    }
  }

  /**
   * Remove cache item from localStorage
   */
  removeFromStorage(key) {
    // Skip if running on server-side
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return
    }

    try {
      const storageKey = this.storagePrefix + key
      localStorage.removeItem(storageKey)
    } catch (error) {
      console.warn('Failed to remove cache from localStorage:', error)
    }
  }

  /**
   * Cleanup expired cache entries
   */
  cleanupExpiredEntries() {
    const now = Date.now()
    const expiredKeys = []
    
    for (const [key, entry] of this.cache.entries()) {
      if (entry.expiresAt && entry.expiresAt < now) {
        expiredKeys.push(key)
      }
    }
    
    // Remove expired entries
    expiredKeys.forEach(key => {
      this.cache.delete(key)
      // Also remove from localStorage if available
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.removeItem(`${this.storagePrefix}${key}`)
      }
    })
    
    if (expiredKeys.length > 0) {
      console.log(`🧹 Cleaned up ${expiredKeys.length} expired cache entries`)
    }
  }

  /**
   * Load cache from localStorage
   */
  loadFromStorage() {
    // Skip if running on server-side
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return
    }

    try {
      const now = Date.now()

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)

        if (key && key.startsWith(this.storagePrefix)) {
          const cacheKey = key.replace(this.storagePrefix, '')
          const data = localStorage.getItem(key)

          if (data) {
            const parsed = JSON.parse(data)

            // Check if expired
            if (now < parsed.expiresAt) {
              this.cache.set(cacheKey, parsed)
            } else {
              localStorage.removeItem(key)
            }
          }
        }
      }

      console.log(`📦 Loaded ${this.cache.size} cache entries from localStorage`)
    } catch (error) {
      console.warn('Failed to load cache from localStorage:', error)
    }
  }

  /**
   * Clear all cache from localStorage
   */
  clearStorage() {
    // Skip if running on server-side
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return
    }

    try {
      const keysToRemove = []

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.startsWith(this.storagePrefix)) {
          keysToRemove.push(key)
        }
      }

      keysToRemove.forEach(key => localStorage.removeItem(key))
    } catch (error) {
      console.warn('Failed to clear cache from localStorage:', error)
    }
  }
}

// Create singleton instance
const apiCache = new APICache()

import { API_BASE_URL } from '../config/api'

/**
 * Enhanced fetch with caching
 */
export async function cachedApiCall(url, options = {}, cacheOptions = {}) {
  const {
    ttl = 5 * 60 * 1000, // 5 minutes default
    forceRefresh = false,
    cacheKey = null
  } = cacheOptions

  // Disable caching temporarily to prevent reload loop
  console.log('[API Cache] Caching disabled to prevent reload loop')

  const key = cacheKey || apiCache.generateKey(url, options)
  
  // Cleanup expired cache entries periodically
  apiCache.cleanupExpiredEntries()

  // Skip cache to prevent reload loop
  console.log(`[API Cache] Skipping cache for ${url}`)

  try {
    // Normalize URL: if relative, use API_BASE_URL
    if (!/^https?:\/\//i.test(url)) {
      if (typeof window !== 'undefined') {
        if (!API_BASE_URL || typeof API_BASE_URL !== 'string') {
          console.error('[API Cache] Invalid API_BASE_URL:', API_BASE_URL)
          throw new Error('API_BASE_URL is not defined or invalid')
        }
        const baseUrl = API_BASE_URL.replace(/\/$/, '')
        url = baseUrl + (url.startsWith('/') ? url : '/' + url)
        console.log('[API Cache] Normalized URL:', url)
      }
    }
    
    // Add authentication headers if available
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('authToken') : null
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      // Authorization header not needed with HttpOnly cookies
      ...options.headers
    }

    console.log('[API Cache] Making request to:', url, 'with headers:', headers)

    // Make API call with authentication
    const response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include' // For CORS with cookies
    })

    console.log('[API Cache] Response status:', response.status, 'for URL:', url)

    if (!response.ok) {
      console.warn(`⚠️ cachedApiCall non-OK response ${response.status} for ${url}`)
      throw new Error(`HTTP ${response.status}: ${response.statusText} @ ${url}`)
    }

    // Safely parse JSON; handle empty or non-JSON responses gracefully
    let data
    const contentType = response.headers.get('content-type') || ''
    console.log('[API Cache] Content-Type:', contentType, 'for URL:', url)
    
    if (response.status === 204) {
      data = {}
    } else if (contentType.includes('application/json')) {
      try {
        data = await response.json()
        console.log('[API Cache] Successfully parsed JSON for:', url)
      } catch (e) {
        console.warn(`⚠️ Failed to parse JSON for ${url}:`, e.message)
        data = {}
      }
    } else {
      const text = await response.text().catch(() => '')
      if (!text) {
        data = {}
      } else {
        console.warn(`⚠️ Non-JSON response for ${url}, returning text payload`)
        data = { payload: text }
      }
    }
    
    // Cache the response
    apiCache.set(key, data, ttl)
    console.log(`💾 Cached response for ${url}`)
    
    return data
  } catch (error) {
    console.warn('cachedApiCall error:', { url, message: error.message })
    console.error('[API Cache] Full error details:', error)
    // Check if it's a connection error
    if (error.message === 'Failed to fetch' || error.message.includes('NetworkError')) {
      console.error(`🔌 Connection failed for ${url}`)
      
      // If API fails, try to return stale cache data
      const staleData = apiCache.cache.get(key)
      if (staleData) {
        console.warn(`⚠️ Using stale cache due to connection error for ${url}`)
        return staleData.data
      }
      
      // Return a mock response for development if no cache available
      if (process.env.NODE_ENV === 'development') {
        console.warn(`🔧 Returning mock data for ${url} (dev mode)`)
        return getMockData(url)
      }
    }
    
    throw error
  }
}

/**
 * Get mock data for development when API is unavailable
 */
function getMockData(url) {
  // Dashboard stats
  if (url.includes('/dashboard/stats')) {
    return {
      totalProjects: 5,
      activeChannels: 3,
      deployedChaincodes: 8,
      totalTransactions: 1250
    }
  }
  
  // Health check
  if (url.includes('/dashboard/health')) {
    return {
      status: 'mock',
      services: {
        api: 'offline',
        database: 'offline',
        blockchain: 'offline'
      }
    }
  }
  
  // Metrics
  if (url.includes('/dashboard/metrics')) {
    return {
      cpu: 45,
      memory: 62,
      disk: 38,
      network: 'mock'
    }
  }
  
  // Recent activities
  if (url.includes('/dashboard/recent')) {
    return [
      {
        id: '1',
        type: 'project',
        action: 'created',
        name: 'Mock Project',
        timestamp: new Date().toISOString()
      }
    ]
  }
  
  // User stats
  if (url.includes('/dashboard/user-stats')) {
    return {
      totalUsers: 10,
      activeUsers: 5,
      newUsers: 2
    }
  }
  
  // Activity stats
  if (url.includes('/dashboard/activity-stats')) {
    return {
      daily: Array(7).fill(0).map((_, i) => ({
        date: new Date(Date.now() - i * 86400000).toISOString(),
        count: Math.floor(Math.random() * 100)
      }))
    }
  }
  
  // System performance
  if (url.includes('/dashboard/system-performance')) {
    return {
      responseTime: 125,
      uptime: 99.9,
      errorRate: 0.1
    }
  }
  
  // Default mock response
  return {
    message: 'Mock data - API unavailable',
    data: []
  }
}

/**
 * Preload and cache data
 */
export function preloadCache(url, options = {}, cacheOptions = {}) {
  return cachedApiCall(url, options, { ...cacheOptions, forceRefresh: true })
    .catch(error => {
      console.warn(`Failed to preload cache for ${url}:`, error)
    })
}

/**
 * Invalidate cache for specific pattern
 */
export function invalidateCache(pattern) {
  const keysToDelete = []
  
  for (const key of apiCache.cache.keys()) {
    if (key.includes(pattern)) {
      keysToDelete.push(key)
    }
  }
  
  keysToDelete.forEach(key => apiCache.delete(key))
  console.log(`🗑️ Invalidated ${keysToDelete.length} cache entries matching "${pattern}"`)
}

/**
 * Get cache statistics
 */
export function getCacheStats() {
  return apiCache.getStats()
}

/**
 * Clear all cache
 */
export function clearCache() {
  apiCache.clear()
  console.log('🧹 Cleared all cache')
}

export default apiCache
