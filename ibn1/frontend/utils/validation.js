// Comprehensive validation utilities for IBN project
// Hệ thống validation toàn diện với real-time feedback

// Email validation với regex pattern mạnh
export const validateEmail = (email) => {
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
  
  if (!email) {
    return { isValid: false, message: 'Email is required' }
  }
  
  if (!emailRegex.test(email)) {
    return { isValid: false, message: 'Please enter a valid email address' }
  }
  
  if (email.length > 254) {
    return { isValid: false, message: 'Email address is too long' }
  }
  
  return { isValid: true, message: '' }
}

// Password validation với multiple criteria
export const validatePassword = (password, options = {}) => {
  const {
    minLength = 8,
    requireUppercase = true,
    requireLowercase = true,
    requireNumbers = true,
    requireSpecialChars = true,
    maxLength = 128
  } = options

  if (!password) {
    return { isValid: false, message: 'Password is required' }
  }

  if (password.length < minLength) {
    return { isValid: false, message: `Password must be at least ${minLength} characters long` }
  }

  if (password.length > maxLength) {
    return { isValid: false, message: `Password must not exceed ${maxLength} characters` }
  }

  if (requireUppercase && !/[A-Z]/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one uppercase letter' }
  }

  if (requireLowercase && !/[a-z]/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one lowercase letter' }
  }

  if (requireNumbers && !/\d/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one number' }
  }

  if (requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one special character' }
  }

  return { isValid: true, message: 'Strong password' }
}

// Password confirmation validation
export const validatePasswordConfirmation = (password, confirmPassword) => {
  if (!confirmPassword) {
    return { isValid: false, message: 'Please confirm your password' }
  }

  if (password !== confirmPassword) {
    return { isValid: false, message: 'Passwords do not match' }
  }

  return { isValid: true, message: 'Passwords match' }
}

// Name validation
export const validateName = (name, fieldName = 'Name') => {
  if (!name) {
    return { isValid: false, message: `${fieldName} is required` }
  }

  if (name.length < 2) {
    return { isValid: false, message: `${fieldName} must be at least 2 characters long` }
  }

  if (name.length > 50) {
    return { isValid: false, message: `${fieldName} must not exceed 50 characters` }
  }

  if (!/^[a-zA-Z\s\-'\.]+$/.test(name)) {
    return { isValid: false, message: `${fieldName} can only contain letters, spaces, hyphens, and apostrophes` }
  }

  return { isValid: true, message: '' }
}

// Role validation
export const validateRole = (role) => {
  const validRoles = ['admin', 'developer', 'leader']
  
  if (!role) {
    return { isValid: false, message: 'Role is required' }
  }

  if (!validRoles.includes(role)) {
    return { isValid: false, message: 'Please select a valid role' }
  }

  return { isValid: true, message: '' }
}

// Project name validation
export const validateProjectName = (name) => {
  if (!name) {
    return { isValid: false, message: 'Project name is required' }
  }

  if (name.length < 3) {
    return { isValid: false, message: 'Project name must be at least 3 characters long' }
  }

  if (name.length > 100) {
    return { isValid: false, message: 'Project name must not exceed 100 characters' }
  }

  if (!/^[a-zA-Z0-9\s\-_\.]+$/.test(name)) {
    return { isValid: false, message: 'Project name can only contain letters, numbers, spaces, hyphens, underscores, and dots' }
  }

  return { isValid: true, message: '' }
}

// Description validation
export const validateDescription = (description, maxLength = 500) => {
  if (description && description.length > maxLength) {
    return { isValid: false, message: `Description must not exceed ${maxLength} characters` }
  }

  return { isValid: true, message: '' }
}

// URL validation
export const validateUrl = (url, fieldName = 'URL') => {
  if (!url) {
    return { isValid: false, message: `${fieldName} is required` }
  }

  try {
    new URL(url)
    return { isValid: true, message: '' }
  } catch {
    return { isValid: false, message: `Please enter a valid ${fieldName.toLowerCase()}` }
  }
}

// Phone number validation (international format)
export const validatePhoneNumber = (phone) => {
  if (!phone) {
    return { isValid: false, message: 'Phone number is required' }
  }

  const phoneRegex = /^\+?[1-9]\d{1,14}$/
  
  if (!phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''))) {
    return { isValid: false, message: 'Please enter a valid phone number' }
  }

  return { isValid: true, message: '' }
}

// Generic required field validation
export const validateRequired = (value, fieldName) => {
  if (!value || (typeof value === 'string' && value.trim() === '')) {
    return { isValid: false, message: `${fieldName} is required` }
  }

  return { isValid: true, message: '' }
}

// Form validation helper
export const validateForm = (formData, validationRules) => {
  const errors = {}
  let isFormValid = true

  Object.keys(validationRules).forEach(field => {
    const rules = validationRules[field]
    const value = formData[field]

    for (const rule of rules) {
      const result = rule(value)
      if (!result.isValid) {
        errors[field] = result.message
        isFormValid = false
        break // Stop at first error for this field
      }
    }
  })

  return { isValid: isFormValid, errors }
}

// Real-time validation debouncer
export const createDebouncedValidator = (validator, delay = 300) => {
  let timeoutId = null

  return (value, callback) => {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }

    timeoutId = setTimeout(() => {
      const result = validator(value)
      callback(result)
    }, delay)
  }
}

// Password strength calculator
export const calculatePasswordStrength = (password) => {
  let score = 0
  let feedback = []

  if (password.length >= 8) score += 1
  else feedback.push('Use at least 8 characters')

  if (/[a-z]/.test(password)) score += 1
  else feedback.push('Add lowercase letters')

  if (/[A-Z]/.test(password)) score += 1
  else feedback.push('Add uppercase letters')

  if (/\d/.test(password)) score += 1
  else feedback.push('Add numbers')

  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score += 1
  else feedback.push('Add special characters')

  const strength = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'][score]
  const color = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#16a34a'][score]

  return { score, strength, color, feedback }
}
