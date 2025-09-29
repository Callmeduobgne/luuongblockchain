'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Network, FolderPlus, Shield, Loader2 } from 'lucide-react'
import FormField from './FormField'
import { 
  validateName, 
  validateForm 
} from '../utils/validation'
import { showSuccess, showError } from '../utils/toast'
import { channelAPI } from '../services/api'

export default function ChannelCreateModal({ isOpen, onClose, onChannelCreated }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    project_id: '',
    organizations: ['IbnMSP'],
    privacy: 'Private',
    type: 'standard'  // standard, critical, enterprise
  })
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)

  // Validation rules
  const validationRules = {
    name: [(value) => validateName(value, 'Channel Name')],
    description: [(value) => {
      if (!value?.trim()) return 'Description is required'
      if (value.length < 10) return 'Description must be at least 10 characters'
      return null
    }],
    project_id: [(value) => {
      if (!value?.trim()) return 'Project is required'
      return null
    }]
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
    
    // Validate form
    const formErrors = validateForm(formData, validationRules)
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors)
      showError('Please fix the errors before submitting')
      return
    }

    setIsLoading(true)
    try {
      // Set type to enterprise to ensure Fabric creation
      const fabricData = {
        ...formData,
        type: 'enterprise' // Force Fabric creation
      }
      
      // Create channel on Fabric blockchain
      const response = await channelAPI.createFabricChannel(fabricData)
      
      if (response.success) {
        showSuccess(`Channel "${formData.name}" created successfully on Fabric blockchain!`)
        
        if (onChannelCreated) {
          onChannelCreated(response.channel)
        }
        
        handleClose()
      } else {
        throw new Error(response.message || 'Failed to create channel on Fabric')
      }
    } catch (error) {
      console.error('Create Fabric channel error:', error)
      
      // Fallback: try regular channel creation if Fabric fails
      try {
        console.log('Falling back to database channel creation...')
        const fallbackData = {
          ...formData,
          type: 'standard'
        }
        
        const newChannel = await channelAPI.createChannel(fallbackData)
        
        showSuccess(`Channel "${formData.name}" created in database (Fabric unavailable)`)
        
        if (onChannelCreated) {
          onChannelCreated(newChannel)
        }
        
        handleClose()
      } catch (fallbackError) {
        console.error('Fallback channel creation error:', fallbackError)
        showError(error.message || 'Failed to create channel')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      setFormData({
        name: '',
        description: '',
        project_id: '',
        organizations: ['IbnMSP'],
        privacy: 'Private',
        type: 'standard'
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
            className="relative w-full max-w-lg bg-dark-200 rounded-xl shadow-2xl border border-dark-400"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-dark-400">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-gold rounded-lg flex items-center justify-center">
                  <Network className="w-5 h-5 text-dark-100" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-dark-900">Create New Channel</h2>
                  <p className="text-sm text-dark-600">Setup a new blockchain channel</p>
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
              
              {/* Channel Name */}
              <FormField
                label="Channel Name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                error={errors.name}
                placeholder="Enter channel name"
                icon={Network}
                disabled={isLoading}
                required
              />

              {/* Description */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-dark-800">
                  Description *
                </label>
                <div className="relative">
                  <FolderPlus className="absolute left-3 top-3 text-dark-600 w-4 h-4" />
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe the channel purpose..."
                    disabled={isLoading}
                    rows={3}
                    className={`input-dark pl-10 resize-none ${
                      errors.description ? 'border-red-400 focus:border-red-400' : ''
                    }`}
                  />
                </div>
                {errors.description && (
                  <p className="text-red-400 text-xs">{errors.description}</p>
                )}
              </div>

              {/* Project ID */}
              <FormField
                label="Project ID"
                name="project_id"
                type="text"
                value={formData.project_id}
                onChange={handleChange}
                error={errors.project_id}
                placeholder="Enter project ID"
                icon={FolderPlus}
                disabled={isLoading}
                required
              />

              {/* Privacy */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-dark-800">
                  Privacy Level
                </label>
                <div className="relative">
                  <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-600 w-4 h-4" />
                  <select
                    name="privacy"
                    value={formData.privacy}
                    onChange={handleChange}
                    disabled={isLoading}
                    className="input-dark pl-10"
                  >
                    <option value="Private">Private</option>
                    <option value="Public">Public</option>
                    <option value="Consortium">Consortium</option>
                  </select>
                </div>
              </div>

              {/* Channel Type */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-dark-800">
                  Channel Type
                </label>
                <div className="relative">
                  <Network className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-600 w-4 h-4" />
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    disabled={isLoading}
                    className="input-dark pl-10"
                  >
                    <option value="standard">Standard (Database Only)</option>
                    <option value="critical">Critical (Try Fabric + Database)</option>
                    <option value="enterprise">Enterprise (Try Fabric + Database)</option>
                  </select>
                </div>
                <p className="text-xs text-dark-600">
                  {formData.type === 'standard' 
                    ? 'Creates channel in database only - Fast and reliable'
                    : 'Attempts to create on Fabric network, falls back to database if needed'
                  }
                </p>
              </div>

              {/* Submit Button */}
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isLoading}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn-primary flex-1 flex items-center justify-center"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Network className="w-4 h-4 mr-2" />
                      Create Channel
                    </>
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
