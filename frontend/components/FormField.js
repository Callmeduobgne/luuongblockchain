'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, AlertCircle, CheckCircle, Info } from 'lucide-react'
import { createDebouncedValidator, calculatePasswordStrength } from '../utils/validation'

export default function FormField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  validator,
  placeholder,
  required = false,
  disabled = false,
  autoComplete,
  className = '',
  showPasswordStrength = false,
  debounceValidation = true,
  validationDelay = 300,
  helpText,
  ...props
}) {
  const [error, setError] = useState('')
  const [isValid, setIsValid] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [passwordStrength, setPasswordStrength] = useState(null)
  const [isFocused, setIsFocused] = useState(false)
  const [hasBeenBlurred, setHasBeenBlurred] = useState(false)

  // Create debounced validator
  const debouncedValidator = debounceValidation && validator 
    ? createDebouncedValidator(validator, validationDelay)
    : null

  // Validate on value change
  useEffect(() => {
    if (!validator || !hasBeenBlurred) return

    if (debouncedValidator) {
      debouncedValidator(value, (result) => {
        setError(result.message)
        setIsValid(result.isValid)
      })
    } else {
      const result = validator(value)
      setError(result.message)
      setIsValid(result.isValid)
    }
  }, [value, validator, debouncedValidator, hasBeenBlurred])

  // Calculate password strength
  useEffect(() => {
    if (showPasswordStrength && type === 'password' && value) {
      setPasswordStrength(calculatePasswordStrength(value))
    } else {
      setPasswordStrength(null)
    }
  }, [value, showPasswordStrength, type])

  const handleChange = (e) => {
    const newValue = e.target.value
    onChange(e)

    // Clear error when user starts typing
    if (error && newValue !== value) {
      setError('')
      setIsValid(null)
    }
  }

  const handleBlur = (e) => {
    setIsFocused(false)
    setHasBeenBlurred(true)
    
    // Validate immediately on blur
    if (validator) {
      const result = validator(value)
      setError(result.message)
      setIsValid(result.isValid)
    }

    if (onBlur) {
      onBlur(e)
    }
  }

  const handleFocus = () => {
    setIsFocused(true)
  }

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  const getInputType = () => {
    if (type === 'password') {
      return showPassword ? 'text' : 'password'
    }
    return type
  }

  const getValidationIcon = () => {
    if (isValid === true) {
      return <CheckCircle className="w-5 h-5 text-green-500" />
    }
    if (isValid === false) {
      return <AlertCircle className="w-5 h-5 text-red-500" />
    }
    return null
  }

  const getInputClasses = () => {
    let classes = `
      w-full px-4 py-3 bg-dark-300 border rounded-lg
      text-dark-900 placeholder-dark-600
      transition-all duration-300 focus:outline-none
      ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      ${className}
    `

    if (isValid === true) {
      classes += ' border-green-500 focus:border-green-400 focus:ring-2 focus:ring-green-400/20'
    } else if (isValid === false) {
      classes += ' border-red-500 focus:border-red-400 focus:ring-2 focus:ring-red-400/20'
    } else if (isFocused) {
      classes += ' border-gold-400 focus:ring-2 focus:ring-gold-400/20'
    } else {
      classes += ' border-dark-400 hover:border-dark-500'
    }

    return classes
  }

  return (
    <div className="space-y-2">
      {/* Label */}
      {label && (
        <label htmlFor={name} className="block text-sm font-medium text-dark-700">
          {label}
          {required && <span className="text-red-400 ml-1">*</span>}
        </label>
      )}

      {/* Input Container */}
      <div className="relative">
        <input
          id={name}
          name={name}
          type={getInputType()}
          value={value}
          onChange={handleChange}
          onBlur={handleBlur}
          onFocus={handleFocus}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={autoComplete}
          className={getInputClasses()}
          {...props}
        />

        {/* Icons Container */}
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 space-x-2">
          {/* Validation Icon */}
          {getValidationIcon()}

          {/* Password Toggle */}
          {type === 'password' && (
            <button
              type="button"
              onClick={togglePasswordVisibility}
              className="text-dark-600 hover:text-dark-700 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Password Strength Indicator */}
      <AnimatePresence>
        {passwordStrength && showPasswordStrength && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            {/* Strength Bar */}
            <div className="flex items-center space-x-2">
              <div className="flex-1 h-2 bg-dark-400 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                  transition={{ duration: 0.3 }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: passwordStrength.color }}
                />
              </div>
              <span 
                className="text-sm font-medium"
                style={{ color: passwordStrength.color }}
              >
                {passwordStrength.strength}
              </span>
            </div>

            {/* Feedback */}
            {passwordStrength.feedback.length > 0 && (
              <div className="text-xs text-dark-600 space-y-1">
                {passwordStrength.feedback.map((feedback, index) => (
                  <div key={index} className="flex items-center space-x-1">
                    <div className="w-1 h-1 bg-dark-600 rounded-full" />
                    <span>{feedback}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center space-x-2 text-red-400 text-sm"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Help Text */}
      {helpText && !error && (
        <div className="flex items-center space-x-2 text-dark-600 text-sm">
          <Info className="w-4 h-4 flex-shrink-0" />
          <span>{helpText}</span>
        </div>
      )}
    </div>
  )
}
