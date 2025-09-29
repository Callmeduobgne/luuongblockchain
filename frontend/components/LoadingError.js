'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  AlertTriangle, 
  RefreshCw, 
  Wifi, 
  WifiOff, 
  Clock,
  Info
} from 'lucide-react'

export default function LoadingError({ 
  error, 
  onRetry, 
  isLoading = false,
  showDetails = false,
  context = 'data'
}) {
  const [showFullError, setShowFullError] = useState(false)

  const getErrorIcon = () => {
    if (error?.message?.includes('network') || error?.message?.includes('connection')) {
      return <WifiOff className="w-8 h-8 text-red-400" />
    }
    if (error?.message?.includes('timeout')) {
      return <Clock className="w-8 h-8 text-yellow-400" />
    }
    return <AlertTriangle className="w-8 h-8 text-red-400" />
  }

  const getErrorMessage = () => {
    if (!error) return `Failed to load ${context}`
    
    if (error.message?.includes('network') || error.message?.includes('Failed to fetch')) {
      return 'Network connection error'
    }
    if (error.message?.includes('timeout')) {
      return 'Request timed out'
    }
    if (error.message?.includes('No internet')) {
      return 'No internet connection'
    }
    
    return error.message || `Failed to load ${context}`
  }

  const getErrorSuggestion = () => {
    if (error?.message?.includes('network') || error?.message?.includes('connection')) {
      return 'Check your internet connection and try again'
    }
    if (error?.message?.includes('timeout')) {
      return 'The request took too long. Try again or check your connection'
    }
    if (error?.message?.includes('No internet')) {
      return 'Please check your internet connection'
    }
    
    return 'Please try again or contact support if the problem persists'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-dark border-2 border-red-500/20 bg-red-500/5"
    >
      <div className="text-center py-8">
        {/* Error Icon */}
        <div className="flex justify-center mb-4">
          {getErrorIcon()}
        </div>

        {/* Error Title */}
        <h3 className="text-lg font-semibold text-white mb-2">
          {getErrorMessage()}
        </h3>

        {/* Error Suggestion */}
        <p className="text-dark-600 mb-6 max-w-md mx-auto">
          {getErrorSuggestion()}
        </p>

        {/* Network Status */}
        <div className="flex items-center justify-center space-x-2 mb-6">
          {typeof window !== 'undefined' && navigator.onLine ? (
            <>
              <Wifi className="w-4 h-4 text-green-400" />
              <span className="text-sm text-green-400">Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-red-400" />
              <span className="text-sm text-red-400">Offline</span>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={onRetry}
            disabled={isLoading}
            className="btn-primary flex items-center justify-center space-x-2 min-w-[120px]"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Retrying...' : 'Try Again'}</span>
          </button>

          {showDetails && (
            <button
              onClick={() => setShowFullError(!showFullError)}
              className="btn-secondary flex items-center justify-center space-x-2"
            >
              <Info className="w-4 h-4" />
              <span>{showFullError ? 'Hide Details' : 'Show Details'}</span>
            </button>
          )}
        </div>

        {/* Error Details (Development) */}
        {showFullError && showDetails && error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mt-6 text-left"
          >
            <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
              <h4 className="text-white font-semibold mb-2">Error Details:</h4>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-dark-600">Message:</span>
                  <span className="text-red-300 ml-2 font-mono">{error.message}</span>
                </div>
                
                {error.status && (
                  <div>
                    <span className="text-dark-600">Status:</span>
                    <span className="text-red-300 ml-2 font-mono">{error.status}</span>
                  </div>
                )}
                
                {error.endpoint && (
                  <div>
                    <span className="text-dark-600">Endpoint:</span>
                    <span className="text-red-300 ml-2 font-mono break-all">{error.endpoint}</span>
                  </div>
                )}
                
                {error.timestamp && (
                  <div>
                    <span className="text-dark-600">Time:</span>
                    <span className="text-red-300 ml-2 font-mono">
                      {new Date(error.timestamp).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Help Text */}
        <div className="mt-6">
          <p className="text-xs text-dark-700">
            Error ID: {Date.now().toString(36).toUpperCase()}
          </p>
        </div>
      </div>
    </motion.div>
  )
}

// Compact version for inline errors
export function InlineError({ error, onRetry, isLoading = false }) {
  return (
    <div className="flex items-center justify-between p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
      <div className="flex items-center space-x-3">
        <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
        <div>
          <p className="text-sm font-medium text-red-300">
            {error?.message || 'Something went wrong'}
          </p>
          <p className="text-xs text-red-400">
            Click retry to try again
          </p>
        </div>
      </div>
      
      <button
        onClick={onRetry}
        disabled={isLoading}
        className="btn-secondary btn-sm flex items-center space-x-1"
      >
        <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
        <span className="text-xs">{isLoading ? 'Retrying' : 'Retry'}</span>
      </button>
    </div>
  )
}

// Network status indicator
export function NetworkStatus() {
  const [isOnline, setIsOnline] = useState(true) // Default to true to prevent hydration mismatch
  const [mounted, setMounted] = useState(false)

  // Handle mounting to prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
    setIsOnline(navigator.onLine)
  }, [])

  useEffect(() => {
    if (!mounted) return
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [mounted])

  if (isOnline) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed top-4 right-4 z-50 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2"
    >
      <WifiOff className="w-4 h-4" />
      <span className="text-sm font-medium">No internet connection</span>
    </motion.div>
  )
}
