'use client'

import { useUnifiedToast } from '../components/UnifiedToastProvider'

// Custom hook that provides toast functionality
export const useToast = () => {
  const { showSuccess, showError, showWarning, showInfo, removeToast } = useUnifiedToast()

  // API-specific toast functions
  const showApiSuccess = (operation, item = '') => {
    const messages = {
      create: `✅ ${item} created successfully!`,
      update: `✅ ${item} updated successfully!`,
      delete: `✅ ${item} deleted successfully!`,
      save: `✅ Changes saved successfully!`,
      login: `✅ Welcome back!`,
      logout: `✅ Logged out successfully!`
    }
    return showSuccess(messages[operation] || `✅ ${operation} completed successfully!`)
  }

  const showApiError = (operation, error = null, item = '') => {
    const messages = {
      create: `❌ Failed to create ${item}`,
      update: `❌ Failed to update ${item}`,
      delete: `❌ Failed to delete ${item}`,
      save: `❌ Failed to save changes`,
      login: `❌ Login failed`,
      logout: `❌ Logout failed`,
      fetch: `❌ Failed to load data`,
      network: `❌ Network error occurred`
    }

    let message = messages[operation] || `❌ ${operation} failed`

    // Add specific error details if available
    if (error && error.message) {
      message += `: ${error.message}`
    }

    return showError(message)
  }

  const showPromiseToast = (promise, messages) => {
    showInfo(messages.loading)
    
    return promise
      .then(result => {
        showSuccess(messages.success)
        return result
      })
      .catch(error => {
        showError(messages.error)
        throw error
      })
  }

  return {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    removeToast,
    showApiSuccess,
    showApiError,
    showPromiseToast
  }
}

export default useToast
