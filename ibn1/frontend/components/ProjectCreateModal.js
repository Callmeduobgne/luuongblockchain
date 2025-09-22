'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, FolderPlus, User, Users, GitBranch, Loader2, Settings, Shield } from 'lucide-react'
import FormField from './FormField'
import { 
  validateName, 
  validateForm 
} from '../utils/validation'
import { showSuccess, showError } from '../utils/toast'
import { projectAPI } from '../services/api'
export default function ProjectCreateModal({ isOpen, onClose, onProjectCreated }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    leader: '',
    organizations: ['IbnMSP'],
    status: 'Development'
  })
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)

  // Validation rules
  const validationRules = {
    name: [(value) => validateName(value, 'Project Name')],
    description: [(value) => {
      if (!value?.trim()) return 'Description is required'
      if (value.length < 10) return 'Description must be at least 10 characters'
      return null
    }],
    leader: [(value) => validateName(value, 'Project Leader')]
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
      const newProject = await projectAPI.createProject(formData)
      
      showSuccess(`Project "${formData.name}" created successfully!`)
      
      if (onProjectCreated) {
        onProjectCreated(newProject)
      }
      
      handleClose()
    } catch (error) {
      console.error('Create project error:', error)
      showError(error.message || 'Failed to create project')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      setFormData({
        name: '',
        description: '',
        leader: '',
        organizations: ['IbnMSP'],
        status: 'Development'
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
                  <FolderPlus className="w-5 h-5 text-dark-100" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-dark-900">Create New Project</h2>
                  <p className="text-sm text-dark-600">Setup a new blockchain project</p>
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
              
              {/* Project Name */}
              <FormField
                label="Project Name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                error={errors.name}
                placeholder="Enter project name"
                icon={FolderPlus}
                disabled={isLoading}
                required
              />

              {/* Description */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-dark-800">
                  Description *
                </label>
                <div className="relative">
                  <Settings className="absolute left-3 top-3 text-dark-600 w-4 h-4" />
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe your project..."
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

              {/* Project Leader */}
              <FormField
                label="Project Leader"
                name="leader"
                type="text"
                value={formData.leader}
                onChange={handleChange}
                error={errors.leader}
                placeholder="Enter project leader name"
                icon={User}
                disabled={isLoading}
                required
              />

              {/* Status */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-dark-800">
                  Initial Status
                </label>
                <div className="relative">
                  <GitBranch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-600 w-4 h-4" />
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    disabled={isLoading}
                    className="input-dark pl-10"
                  >
                    <option value="Development">Development</option>
                    <option value="Testing">Testing</option>
                    <option value="Active">Active</option>
                  </select>
                </div>
              </div>

              {/* Organizations */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-dark-800">
                  Organizations
                </label>
                <div className="relative">
                  <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-600 w-4 h-4" />
                  <select
                    name="organizations"
                    value={formData.organizations[0]}
                    onChange={(e) => setFormData(prev => ({ ...prev, organizations: [e.target.value] }))}
                    disabled={isLoading}
                    className="input-dark pl-10"
                  >
                    <option value="IbnMSP">IbnMSP</option>
                    <option value="Partner1MSP">Partner1MSP</option>
                    <option value="Partner2MSP">Partner2MSP</option>
                  </select>
                </div>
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
                      <FolderPlus className="w-4 h-4 mr-2" />
                      Create Project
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
