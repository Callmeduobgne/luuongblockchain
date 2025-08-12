// Unified Toast notification utility
// This will be used as fallback when UnifiedToastProvider is not available

let toastFallback = {
  success: (message) => console.log(`✅ SUCCESS: ${message}`),
  error: (message) => console.error(`❌ ERROR: ${message}`),
  warning: (message) => console.warn(`⚠️ WARNING: ${message}`),
  loading: (message) => console.log(`⏳ LOADING: ${message}`),
  info: (message) => console.log(`ℹ️ INFO: ${message}`),
  dismiss: () => {},
  promise: (promise, messages) => {
    console.log(`⏳ ${messages.loading}`)
    return promise
      .then(result => {
        console.log(`✅ ${messages.success}`)
        return result
      })
      .catch(error => {
        console.error(`❌ ${messages.error}`)
        throw error
      })
  }
}

// Basic toast functions - fallback to console when UnifiedToastProvider not available
export const showSuccess = async (message) => {
  return toastFallback.success(message)
}

export const showError = async (message) => {
  return toastFallback.error(message)
}

export const showLoading = async (message) => {
  return toastFallback.loading(message)
}

export const showInfo = async (message) => {
  return toastFallback.info(message)
}

export const showWarning = async (message) => {
  return toastFallback.warning(message)
}

export const dismissToast = async (toastId) => {
  return toastFallback.dismiss(toastId)
}

// API-specific toast functions
export const showApiSuccess = async (operation, item = '') => {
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

export const showApiError = async (operation, error = null, item = '') => {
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
  
  if (error && error.message) {
    message += `: ${error.message}`
  }
  
  return showError(message)
}

export const showPromiseToast = async (promise, messages) => {
  return toastFallback.promise(promise, messages)
}

// Default export
export default {
  success: showSuccess,
  error: showError,
  warning: showWarning,
  info: showInfo,
  loading: showLoading,
  dismiss: dismissToast,
  promise: showPromiseToast,
  apiSuccess: showApiSuccess,
  apiError: showApiError
}
