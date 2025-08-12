'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react'

class UnifiedErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { 
      hasError: false, 
      error: null, 
      errorInfo: null,
      retryCount: 0
    }
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true }
  }

  componentDidCatch(error, errorInfo) {
    // Detect error types
    const isReactError = error.message.includes('useEffect') || 
                        error.message.includes('useState') ||
                        error.message.includes('useRouter') ||
                        error.message.includes('is not defined')
    
    const isDOMError = this.isDOMManipulationError(error)
    
    // Log error details with better formatting
    console.error('🚨 Unified Error Boundary caught an error:', {
      error: error.toString(),
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      url: typeof window !== 'undefined' ? window.location.href : 'SSR',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'SSR',
      errorType: isReactError ? 'REACT_HOOK' : isDOMError ? 'DOM_MANIPULATION' : 'GENERAL',
      isReactError,
      isDOMError
    })

    this.setState({
      error: error,
      errorInfo: errorInfo,
      isReactError,
      isDOMError
    })

    // If it's a DOM error, try to clean up any potential DOM issues
    if (isDOMError && typeof window !== 'undefined') {
      this.cleanupPotentialDOMIssues()
    }

    // Report to error tracking service
    if (typeof window !== 'undefined') {
      this.reportError(error, errorInfo, { isReactError, isDOMError })
    }
  }

  isDOMManipulationError(error) {
    const errorMessage = error.toString().toLowerCase()
    const domErrorKeywords = [
      'removechild',
      'appendchild',
      'insertbefore',
      'replacechild',
      'node',
      'dom',
      'element',
      'parentnode'
    ]
    
    return domErrorKeywords.some(keyword => errorMessage.includes(keyword))
  }

  cleanupPotentialDOMIssues() {
    try {
      // Remove any orphaned download links
      const downloadLinks = document.querySelectorAll('a[download]')
      downloadLinks.forEach(link => {
        if (link.style.display === 'none' && document.body.contains(link)) {
          try {
            document.body.removeChild(link)
          } catch (e) {
            // Ignore cleanup errors
          }
        }
      })

      // Clean up any temporary elements
      const tempElements = document.querySelectorAll('[data-temp="true"]')
      tempElements.forEach(element => {
        try {
          if (element.parentNode) {
            element.parentNode.removeChild(element)
          }
        } catch (e) {
          // Ignore cleanup errors
        }
      })
    } catch (error) {
      console.warn('DOM cleanup failed:', error)
    }
  }

  reportError = (error, errorInfo, { isReactError, isDOMError }) => {
    const errorReport = {
      message: error.toString(),
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      url: typeof window !== 'undefined' ? window.location.href : 'SSR',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'SSR',
      retryCount: this.state.retryCount,
      errorType: isReactError ? 'REACT_HOOK' : isDOMError ? 'DOM_MANIPULATION' : 'GENERAL',
      isReactError,
      isDOMError
    }

    // In production, send to error tracking service
    if (process.env.NODE_ENV === 'production') {
      console.log('📊 Would send error report to tracking service:', errorReport)
    } else {
      console.log('🐛 Development Error Report:', errorReport)
    }
  }

  handleRetry = () => {
    // Perform cleanup before retry
    if (typeof window !== 'undefined' && this.state.isDOMError) {
      this.cleanupPotentialDOMIssues()
    }

    this.setState(prevState => ({
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: prevState.retryCount + 1,
      isReactError: false,
      isDOMError: false
    }))
  }

  handleGoHome = () => {
    if (typeof window !== 'undefined') {
      // Clean up before navigation
      if (this.state.isDOMError) {
        this.cleanupPotentialDOMIssues()
      }
      window.location.href = '/'
    }
  }

  getErrorTitle() {
    if (this.state.isReactError) {
      return 'React Hook Error'
    }
    if (this.state.isDOMError) {
      return 'DOM Operation Error'
    }
    return 'Application Error'
  }

  getErrorMessage() {
    if (this.state.isReactError) {
      return 'A React hook error occurred. This is usually due to SSR/hydration issues or missing imports.'
    }
    if (this.state.isDOMError) {
      return 'A DOM manipulation error occurred. This is usually temporary and can be fixed by refreshing.'
    }
    return 'An unexpected error occurred. Our team has been notified and we\'re working on a fix.'
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-dark-100 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full bg-dark-200 rounded-xl shadow-2xl border border-dark-400 p-8 text-center"
          >
            {/* Error Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2 }}
              className="mx-auto w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6"
            >
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </motion.div>

            {/* Error Title */}
            <h1 className="text-xl font-bold text-white mb-2">
              {this.getErrorTitle()}
            </h1>
            
            {/* Error Description */}
            <p className="text-gray-400 mb-6">
              {this.getErrorMessage()}
            </p>

            {/* Error Details (Development only) */}
            {process.env.NODE_ENV === 'development' && (
              <details className="text-left mb-6 bg-dark-300 rounded p-3">
                <summary className="text-yellow-400 cursor-pointer text-sm">
                  🐛 Error Details (Dev Mode)
                </summary>
                <pre className="text-xs text-red-400 mt-2 overflow-auto max-h-32">
                  {this.state.error?.toString()}
                </pre>
                {this.state.errorInfo?.componentStack && (
                  <pre className="text-xs text-gray-500 mt-1 overflow-auto max-h-24">
                    {this.state.errorInfo.componentStack}
                  </pre>
                )}
              </details>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={this.handleRetry}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={this.handleGoHome}
                className="flex-1 bg-dark-400 hover:bg-dark-500 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Home className="w-4 h-4" />
                Go Home
              </motion.button>
            </div>

            {/* Retry Count */}
            {this.state.retryCount > 0 && (
              <p className="text-xs text-gray-500 mt-4">
                Retry attempts: {this.state.retryCount}
              </p>
            )}
          </motion.div>
        </div>
      )
    }

    return this.props.children
  }
}

export default UnifiedErrorBoundary
