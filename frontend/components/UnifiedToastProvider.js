'use client'

import { createContext, useContext, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react'

const UnifiedToastContext = createContext()

const toastTypes = {
  success: {
    icon: CheckCircle,
    bgColor: 'bg-green-500/90',
    textColor: 'text-white',
    borderColor: 'border-green-400'
  },
  error: {
    icon: XCircle,
    bgColor: 'bg-red-500/90',
    textColor: 'text-white',
    borderColor: 'border-red-400'
  },
  warning: {
    icon: AlertCircle,
    bgColor: 'bg-yellow-500/90',
    textColor: 'text-white',
    borderColor: 'border-yellow-400'
  },
  info: {
    icon: Info,
    bgColor: 'bg-blue-500/90',
    textColor: 'text-white',
    borderColor: 'border-blue-400'
  }
}

export default function UnifiedToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random()
    const newToast = {
      id,
      message,
      type,
      duration
    }

    setToasts(prev => [...prev, newToast])

    // Auto remove after duration
    setTimeout(() => {
      removeToast(id)
    }, duration)

    return id
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id))
  }, [])

  const showSuccess = useCallback((message, duration = 4000) => {
    return addToast(message, 'success', duration)
  }, [addToast])

  const showError = useCallback((message, duration = 6000) => {
    return addToast(message, 'error', duration)
  }, [addToast])

  const showWarning = useCallback((message, duration = 5000) => {
    return addToast(message, 'warning', duration)
  }, [addToast])

  const showInfo = useCallback((message, duration = 4000) => {
    return addToast(message, 'info', duration)
  }, [addToast])

  const value = {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    removeToast
  }

  return (
    <UnifiedToastContext.Provider value={value}>
      {children}
      
      {/* Toast Container - Positioned at top-right, below header */}
      <div className="fixed top-20 right-6 z-40 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast, index) => {
            const config = toastTypes[toast.type]
            const IconComponent = config.icon

            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 300, scale: 0.8 }}
                animate={{ 
                  opacity: 1, 
                  x: 0, 
                  scale: 1,
                  y: index * 80 // Stack toasts vertically
                }}
                exit={{ opacity: 0, x: 300, scale: 0.8 }}
                transition={{ 
                  type: "spring", 
                  stiffness: 300, 
                  damping: 30 
                }}
                className={`
                  ${config.bgColor} ${config.textColor} ${config.borderColor}
                  pointer-events-auto
                  w-80 max-w-sm
                  rounded-lg border shadow-lg
                  p-4 mb-3
                  backdrop-blur-sm
                  absolute top-0 right-0
                `}
                style={{
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)'
                }}
              >
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <IconComponent className="w-5 h-5" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-5">
                      {toast.message}
                    </p>
                  </div>
                  
                  <button
                    onClick={() => removeToast(toast.id)}
                    className="flex-shrink-0 ml-2 hover:opacity-70 transition-opacity"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Progress bar */}
                <motion.div
                  className="mt-2 h-1 bg-white/20 rounded-full overflow-hidden"
                  initial={{ width: "100%" }}
                  animate={{ width: "0%" }}
                  transition={{ 
                    duration: toast.duration / 1000, 
                    ease: "linear" 
                  }}
                >
                  <div className="h-full bg-white/40 rounded-full" />
                </motion.div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </UnifiedToastContext.Provider>
  )
}

export const useUnifiedToast = () => {
  const context = useContext(UnifiedToastContext)
  if (!context) {
    throw new Error('useUnifiedToast must be used within a UnifiedToastProvider')
  }
  return context
}

// Backward compatibility exports
export const useCenterToast = useUnifiedToast
