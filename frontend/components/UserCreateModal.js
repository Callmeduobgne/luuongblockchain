'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, User, Mail, Lock, Shield, Loader2, UserPlus } from 'lucide-react'
import FormField from './FormField'
import { 
  validateEmail, 
  validateName, 
  validatePassword, 
  validatePasswordConfirmation, 
  validateRole, 
  validateForm 
} from '../utils/validation'
import { showSuccess, showError } from '../utils/toast'
import { userAPI } from '../services/api'
import { useWebSocket } from '../contexts/WebSocketContext'

export default function UserCreateModal({ isOpen, onClose, onUserCreated }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'developer'
  })
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const { sendActivity } = useWebSocket()

  // Validation rules
  const validationRules = {
    name: [(value) => validateName(value, 'Full Name')],
    email: [validateEmail],
    password: [(value) => validatePassword(value, { 
      minLength: 8, 
      requireUppercase: true, 
      requireLowercase: true, 
      requireNumbers: true, 
      requireSpecialChars: true 
    })],
    confirmPassword: [(value) => validatePasswordConfirmation(formData.password, value)],
    role: [validateRole]
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setIsLoading(true)

    // Validate form
    const validation = validateForm(formData, validationRules)
    if (!validation.isValid) {
      setErrors(validation.errors)
      setIsLoading(false)
      return
    }

    try {
      // Remove confirmPassword from data sent to API
      const { confirmPassword, ...userData } = formData
      const newUser = await userAPI.createUser(userData)

      await showSuccess(`User ${newUser.name} created successfully!`)

      // Send activity
      sendActivity('user_created', {
        message: `created new user ${newUser.name}`,
        userId: newUser.id,
        userRole: newUser.role
      })

      // Reset form
      setFormData({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'developer'
      })

      // Notify parent component
      if (onUserCreated) {
        onUserCreated(newUser)
      }

      // Close modal
      onClose()
      
    } catch (error) {
      await showError(error.message || 'Failed to create user')
      setErrors({ general: error.message || 'Failed to create user' })
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      setFormData({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'developer'
      })
      setErrors({})
      onClose()
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-md bg-dark-200 rounded-xl shadow-2xl border border-dark-400"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-dark-400">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-gold rounded-lg flex items-center justify-center">
                  <UserPlus className="w-5 h-5 text-dark-100" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-dark-900">Create New User</h2>
                  <p className="text-sm text-dark-600">Add a new team member to the system</p>
                </div>
              </div>
              <button
                onClick={handleClose}
                disabled={isLoading}
                className="p-2 text-dark-600 hover:text-dark-800 hover:bg-dark-300 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* General Error */}
              {errors.general && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-red-400 text-sm"
                >
                  {errors.general}
                </motion.div>
              )}

              {/* Full Name */}
              <FormField
                label="Full Name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                validator={(value) => validateName(value, 'Full Name')}
                placeholder="Enter full name"
                required
                autoComplete="name"
                helpText="Enter the user's full name"
              />

              {/* Email */}
              <FormField
                label="Email Address"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                validator={validateEmail}
                placeholder="Enter email address"
                required
                autoComplete="email"
                helpText="This will be used for login"
              />

              {/* Password */}
              <FormField
                label="Password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                validator={(value) => validatePassword(value, { 
                  minLength: 8, 
                  requireUppercase: true, 
                  requireLowercase: true, 
                  requireNumbers: true, 
                  requireSpecialChars: true 
                })}
                placeholder="Create a strong password"
                required
                autoComplete="new-password"
                showPasswordStrength={true}
                helpText="Password must be at least 8 characters with mixed case, numbers, and symbols"
              />

              {/* Confirm Password */}
              <FormField
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                validator={(value) => validatePasswordConfirmation(formData.password, value)}
                placeholder="Confirm the password"
                required
                autoComplete="new-password"
                helpText="Re-enter the password to confirm"
              />

              {/* Role */}
              <div className="space-y-2">
                <label htmlFor="role" className="block text-sm font-medium text-dark-700">
                  Role <span className="text-red-400">*</span>
                </label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-dark-300 border border-dark-400 rounded-lg focus:ring-2 focus:ring-gold-400/20 focus:border-gold-400 text-dark-900 transition-all duration-300"
                >
                  <option value="developer">Developer</option>
                  <option value="leader">Team Leader</option>
                  <option value="admin">Administrator</option>
                </select>
                <p className="text-xs text-dark-600">Select the user's role and permissions level</p>
              </div>

              {/* Submit Buttons */}
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isLoading}
                  className="flex-1 px-4 py-3 bg-dark-300 hover:bg-dark-400 text-dark-700 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-2">
                      <UserPlus className="w-4 h-4" />
                      <span>Create User</span>
                    </div>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
