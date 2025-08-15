"use client"

import { useState, useEffect } from 'react'
import { 
  Upload, 
  X, 
  CheckCircle, 
  AlertTriangle, 
  Loader2,
  Code2,
  Play
} from 'lucide-react'
import { showSuccess, showError } from '../utils/toast'
import { chaincodeAPI, apiClient } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function DeployChaincodeModal({ isOpen, onClose, onDeployed }) {
  const [step, setStep] = useState(1) // 1: Upload, 2: Configure, 3: Deploy
  const [formData, setFormData] = useState({
    file: null,
    name: '',
    version: '1.0.0',
    description: '',
    channel: '', // channel_id
    project: '', // project_id
    language: 'Go', // UI label
    initRequired: false,
    initArgs: ''
  })
  const [channels, setChannels] = useState([])
  const [projects, setProjects] = useState([])
  const [loadingRefs, setLoadingRefs] = useState({ channels: false, projects: false })
  const [isDeploying, setIsDeploying] = useState(false)
  const [deploymentProgress, setDeploymentProgress] = useState(null)
  const { user } = useAuth() || {}
  const canDeploy = !!(user?.permissions?.can_deploy_chaincode || user?.permissions?.chaincode_management || (user?.role || '').toLowerCase() === 'admin')

  useEffect(() => {
    if (isOpen) {
      loadRefs()
    }
  }, [isOpen])

  const loadRefs = async () => {
    setLoadingRefs({ channels: true, projects: true })
    try {
      const [channelsResp, projectsResp] = await Promise.allSettled([
        apiClient.get('/channels?limit=100'),
        apiClient.get('/projects?limit=100')
      ])
      if (channelsResp.status === 'fulfilled') {
        setChannels(channelsResp.value.channels || channelsResp.value.data || channelsResp.value || [])
      } else {
        setChannels([
          { id: 'channel1', name: 'Main Channel' },
          { id: 'supply-channel', name: 'Supply Chain Channel' }
        ])
      }
      if (projectsResp.status === 'fulfilled') {
        setProjects(projectsResp.value.projects || projectsResp.value.data || projectsResp.value || [])
      } else {
        setProjects([
          { id: 'default-project', name: 'Default Project' }
        ])
      }
    } catch (e) {
      console.warn('Failed loading refs:', e.message)
    } finally {
      setLoadingRefs({ channels: false, projects: false })
    }
  }

  const handleFileUpload = (event) => {
    const file = event.target.files[0]
    if (file) {
      if (file.name.endsWith('.tar.gz') || file.name.endsWith('.tgz')) {
        setFormData(prev => ({ ...prev, file }))
        
        // Auto-extract name from filename
        const baseName = file.name.replace(/\.(tar\.gz|tgz)$/, '')
        if (!formData.name) {
          setFormData(prev => ({ ...prev, name: baseName }))
        }
      } else {
        showError('Please upload a valid .tar.gz or .tgz chaincode package')
      }
    }
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const validateStep = (stepNumber) => {
    switch (stepNumber) {
      case 1:
        return formData.file !== null
      case 2:
  return formData.name && formData.version && formData.channel && formData.project
      default:
        return true
    }
  }

  const nextStep = () => {
    if (validateStep(step)) {
      setStep(prev => prev + 1)
    } else {
      showError('Please fill in all required fields')
    }
  }

  const prevStep = () => {
    setStep(prev => prev - 1)
  }

  const handleDeploy = async () => {
    if (!validateStep(2)) {
      showError('Please fill in all required fields')
      return
    }
    if (!canDeploy) {
      showError('You do not have permission to deploy chaincode')
      return
    }

    setIsDeploying(true)
    setStep(3) // Move to deployment step

    try {
      const deployFormData = new FormData()
      deployFormData.append('chaincode_package', formData.file)
      deployFormData.append('name', formData.name)
      deployFormData.append('version', formData.version)
      deployFormData.append('description', formData.description)
      deployFormData.append('channel_id', formData.channel)
      if (formData.project) deployFormData.append('project_id', formData.project)
      // Map UI language labels to backend expected codes
      const languageMap = {
        'Go': 'golang',
        'JavaScript': 'javascript',
        'Java': 'java',
        'Python': 'python'
      }
      deployFormData.append('language', languageMap[formData.language] || formData.language.toLowerCase())
      deployFormData.append('init_required', formData.initRequired)
      if (formData.initArgs) {
        deployFormData.append('init_args', formData.initArgs)
      }
      // Start optimistic progress right away
      setDeploymentProgress({
        status: 'IN_PROGRESS',
        steps: [
          { name: 'Package validation', status: 'IN_PROGRESS' },
          { name: 'Install on peers', status: 'PENDING' },
          { name: 'Organization approval', status: 'PENDING' },
          { name: 'Commit to channel', status: 'PENDING' },
          { name: 'Initialize chaincode', status: 'PENDING' }
        ]
      })

  const result = await chaincodeAPI.upload(deployFormData)

      // Advance simulated steps (backend currently returns synchronously)
      const stepsSequence = [
        'Package validation',
        'Install on peers',
        'Organization approval',
        'Commit to channel',
        'Initialize chaincode'
      ]
      stepsSequence.forEach((name, idx) => {
        setTimeout(() => {
          setDeploymentProgress(prev => {
            if (!prev) return prev
            const updated = prev.steps.map(s => {
              if (s.name === name) return { ...s, status: 'COMPLETED' }
              if (prev.steps.indexOf(s) === idx + 1 && s.status === 'PENDING') {
                return { ...s, status: 'IN_PROGRESS' }
              }
              return s
            })
            const allDone = updated.every(s => s.status === 'COMPLETED')
            return { status: allDone ? 'COMPLETED' : 'IN_PROGRESS', steps: updated }
          })
        }, 400 * (idx + 1))
      })

      // Finalize
      setTimeout(() => {
        showSuccess(`Chaincode "${formData.name}" deployed successfully!`)
        if (onDeployed) onDeployed(result.chaincode || result)
        setTimeout(() => handleClose(), 1200)
      }, 400 * (stepsSequence.length + 1))
    } catch (error) {
      const backendMsg = error?.response?.data?.message || error?.response?.message || error?.detail || error?.message || 'Unknown error'
      showError(`Deployment failed: ${backendMsg}`)
      setDeploymentProgress({
        status: 'FAILED',
        error: backendMsg
      })
    } finally {
      setIsDeploying(false)
    }
  }

  const handleClose = () => {
    setStep(1)
    setFormData({
      file: null,
      name: '',
      version: '1.0.0',
      description: '',
  channel: '',
  project: '',
  language: 'Go',
      initRequired: false,
      initArgs: ''
    })
    setIsDeploying(false)
    setDeploymentProgress(null)
    onClose()
  }

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-dark-900 mb-2">Upload Chaincode Package</h3>
              <p className="text-sm text-dark-600">Select your chaincode package (.tar.gz or .tgz)</p>
            </div>

            <div className="border-2 border-dashed border-dark-400 rounded-lg p-8 text-center hover:border-gold-400 transition-colors">
              <input
                type="file"
                accept=".tar.gz,.tgz"
                onChange={handleFileUpload}
                className="hidden"
                id="chaincode-file"
              />
              <label htmlFor="chaincode-file" className="cursor-pointer">
                {formData.file ? (
                  <div className="space-y-2">
                    <CheckCircle className="w-12 h-12 text-green-400 mx-auto" />
                    <p className="text-green-400 font-medium">{formData.file.name}</p>
                    <p className="text-sm text-dark-600">
                      Size: {(formData.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="w-12 h-12 text-dark-600 mx-auto" />
                    <p className="text-dark-900 font-medium">Click to upload chaincode package</p>
                    <p className="text-sm text-dark-600">Supports .tar.gz and .tgz files</p>
                  </div>
                )}
              </label>
            </div>

            <div className="flex justify-end space-x-3">
              <button onClick={handleClose} className="btn-secondary">
                Cancel
              </button>
              <button 
                onClick={nextStep} 
                disabled={!formData.file}
                className="btn-primary"
              >
                Next: Configure
              </button>
            </div>
          </div>
        )

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-dark-900 mb-2">Configure Deployment</h3>
              <p className="text-sm text-dark-600">Set up your chaincode deployment parameters</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-dark-900 mb-2">
                  Chaincode Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="input-dark w-full"
                  placeholder="my-chaincode"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-900 mb-2">
                  Version *
                </label>
                <input
                  type="text"
                  value={formData.version}
                  onChange={(e) => handleInputChange('version', e.target.value)}
                  className="input-dark w-full"
                  placeholder="1.0.0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-900 mb-2">
                  Target Channel *
                </label>
                <select
                  value={formData.channel}
                  onChange={(e) => handleInputChange('channel', e.target.value)}
                  className="input-dark w-full"
                >
                  <option value="">{loadingRefs.channels ? 'Loading...' : 'Select Channel'}</option>
                  {channels.map(channel => {
                    const id = channel.id || channel._id || channel.fabric_channel_id
                    return (
                      <option key={id} value={id}>
                        {channel.name || channel.channel_name || id}
                      </option>
                    )
                  })}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-900 mb-2">
                  Project *
                </label>
                <select
                  value={formData.project}
                  onChange={(e) => handleInputChange('project', e.target.value)}
                  className="input-dark w-full"
                >
                  <option value="">{loadingRefs.projects ? 'Loading...' : 'Select Project'}</option>
                  {projects.map(project => {
                    const id = project.id || project._id
                    return (
                      <option key={id} value={id}>
                        {project.name || id}
                      </option>
                    )
                  })}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-900 mb-2">
                  Language
                </label>
                <select
                  value={formData.language}
                  onChange={(e) => handleInputChange('language', e.target.value)}
                  className="input-dark w-full"
                >
                  <option value="Go">Go</option>
                  <option value="JavaScript">JavaScript</option>
                  <option value="Java">Java</option>
                  <option value="Python">Python</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-900 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                className="input-dark w-full h-20 resize-none"
                placeholder="Describe what this chaincode does..."
              />
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="init-required"
                checked={formData.initRequired}
                onChange={(e) => handleInputChange('initRequired', e.target.checked)}
                className="rounded border-dark-400 text-gold-400 focus:ring-gold-400"
              />
              <label htmlFor="init-required" className="text-sm text-dark-900">
                Requires initialization
              </label>
            </div>

            {formData.initRequired && (
              <div>
                <label className="block text-sm font-medium text-dark-900 mb-2">
                  Initialization Arguments (JSON)
                </label>
                <input
                  type="text"
                  value={formData.initArgs}
                  onChange={(e) => handleInputChange('initArgs', e.target.value)}
                  className="input-dark w-full"
                  placeholder='["arg1", "arg2"]'
                />
              </div>
            )}

            <div className="flex justify-between">
              <button onClick={prevStep} className="btn-secondary">
                Back
              </button>
              <button 
                onClick={handleDeploy}
                disabled={!validateStep(2)}
                className="btn-primary"
              >
                <Play className="w-4 h-4 mr-2" />
                Deploy Chaincode
              </button>
            </div>
          </div>
        )

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-dark-900 mb-2">Deploying Chaincode</h3>
              <p className="text-sm text-dark-600">
                {deploymentProgress?.status === 'COMPLETED' 
                  ? 'Deployment completed successfully!' 
                  : deploymentProgress?.status === 'FAILED'
                  ? 'Deployment failed'
                  : 'Please wait while we deploy your chaincode...'}
              </p>
            </div>

            {deploymentProgress && (
              <div className="space-y-4">
                {deploymentProgress.steps?.map((step, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    {step.status === 'COMPLETED' ? (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    ) : step.status === 'IN_PROGRESS' ? (
                      <Loader2 className="w-5 h-5 text-gold-400 animate-spin" />
                    ) : step.status === 'FAILED' ? (
                      <AlertTriangle className="w-5 h-5 text-red-400" />
                    ) : (
                      <div className="w-5 h-5 border-2 border-dark-500 rounded-full" />
                    )}
                    <span className={`flex-1 ${
                      step.status === 'COMPLETED' ? 'text-green-400' :
                      step.status === 'IN_PROGRESS' ? 'text-gold-400' :
                      step.status === 'FAILED' ? 'text-red-400' :
                      'text-dark-600'
                    }`}>
                      {step.name}
                    </span>
                  </div>
                ))}

                {deploymentProgress.status === 'FAILED' && (
                  <div className="mt-4 p-3 bg-red-400/10 border border-red-400/20 rounded-lg">
                    <p className="text-red-400 text-sm">
                      Error: {deploymentProgress.error}
                    </p>
                  </div>
                )}

                {deploymentProgress.status === 'COMPLETED' && (
                  <div className="mt-4 p-3 bg-green-400/10 border border-green-400/20 rounded-lg">
                    <p className="text-green-400 font-medium">
                      ✅ Chaincode "{formData.name}" v{formData.version} deployed successfully!
                    </p>
                    <p className="text-sm text-dark-600 mt-1">
                      The chaincode is now available on the blockchain network.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-center">
              {deploymentProgress?.status === 'COMPLETED' || deploymentProgress?.status === 'FAILED' ? (
                <button onClick={handleClose} className="btn-primary">
                  Close
                </button>
              ) : (
                <button onClick={handleClose} className="btn-secondary">
                  Cancel
                </button>
              )}
            </div>
          </div>
        )

      default:
        return null
    }
  }

  console.log('DeployChaincodeModal render - isOpen:', isOpen)

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4"
      style={{ zIndex: 9999 }}
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="bg-dark-200 rounded-lg border border-dark-400 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-dark-400">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-gold rounded-full flex items-center justify-center">
                  <Code2 className="w-5 h-5 text-dark-100" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-dark-900">Deploy New Chaincode</h2>
                  {canDeploy ? <p className="text-sm text-dark-600">Step {step} of 3</p> : <p className="text-sm text-red-400">Permission required</p>}
                </div>
              </div>
              <button
                onClick={handleClose}
                className="p-2 text-dark-600 hover:text-dark-900 hover:bg-dark-300 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {canDeploy && (
              <>
                {/* Progress Bar */}
                <div className="px-6 py-4 border-b border-dark-400">
                  <div className="flex items-center space-x-2">
                    {[1, 2, 3].map((stepNumber) => (
                      <div key={stepNumber} className="flex items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                          stepNumber <= step 
                            ? 'bg-gold-400 text-dark-100' 
                            : 'bg-dark-400 text-dark-600'
                        }`}>
                          {stepNumber}
                        </div>
                        {stepNumber < 3 && (
                          <div className={`w-12 h-1 mx-2 ${
                            stepNumber < step ? 'bg-gold-400' : 'bg-dark-400'
                          }`} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                {/* Content */}
                <div className="p-6">
                  {renderStepContent()}
                </div>
              </>
            )}
            {!canDeploy && (
              <div className="p-6">
                <div className="p-4 rounded-lg border border-red-400/30 bg-red-400/10 text-red-300 text-sm">
                  You don't have permission to deploy chaincode. Please contact an administrator.
                </div>
                <div className="mt-4 flex justify-end">
                  <button onClick={handleClose} className="btn-primary">Close</button>
                </div>
              </div>
            )}
      </div>
    </div>
  )
}
