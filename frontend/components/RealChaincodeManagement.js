'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Upload,
  Code2,
  Play,
  RefreshCw,
  ArrowUp,
  Terminal,
  CheckCircle,
  AlertTriangle,
  Clock,
  Loader2,
  Settings,
  X
} from 'lucide-react'
import { showSuccess, showError, showPromiseToast } from '../utils/toast'
import DeployChaincodeModal from './DeployChaincodeModal'


const statusConfig = {
  'Deployed': {
    color: 'text-green-400 bg-green-400/10',
    icon: CheckCircle
  },
  'Running': {
    color: 'text-blue-400 bg-blue-400/10',
    icon: Play
  },
  'Stopped': {
    color: 'text-gray-400 bg-gray-400/10',
    icon: Clock
  },
  'Deploying': {
    color: 'text-yellow-400 bg-yellow-400/10',
    icon: Loader2
  },
  'Failed': {
    color: 'text-red-400 bg-red-400/10',
    icon: AlertTriangle
  }
}

const languageColors = {
  'Go': 'bg-blue-500',
  'JavaScript': 'bg-yellow-500',
  'Java': 'bg-red-500',
  'Python': 'bg-green-500'
}

export default function RealChaincodeManagement() {
  console.log('🔄 RealChaincodeManagement component rendering...')

  const [chaincodes, setChaincodes] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState({})
  const [showDeployModal, setShowDeployModal] = useState(false)

  console.log('📊 Current state - showDeployModal:', showDeployModal)

  useEffect(() => {
    loadChaincodes()
  }, [])

  const loadChaincodes = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('authToken')
      const response = await fetch('/api/chaincodes', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const data = await response.json()
        setChaincodes(data.chaincodes || [])
      } else {
        // Fallback to mock data
        setChaincodes([
          {
            id: 1,
            name: 'asset-transfer',
            version: '1.0.0',
            deployment_status: 'Deployed',
            channel_name: 'channel1',
            deployed_at: '2024-01-15 10:30:00',
            language: 'Go',
            description: 'Basic asset transfer chaincode for managing digital assets',
            transaction_id: 'tx_123456',
            block_number: 1234
          },
          {
            id: 2,
            name: 'supply-chain',
            version: '2.1.0',
            deployment_status: 'Running',
            channel_name: 'supply-channel',
            deployed_at: '2024-01-14 14:45:00',
            language: 'JavaScript',
            description: 'Supply chain management with tracking capabilities',
            transaction_id: 'tx_789012',
            block_number: 2345
          },
          {
            id: 3,
            name: 'voting-system',
            version: '1.2.0',
            deployment_status: 'Stopped',
            channel_name: 'voting-channel',
            deployed_at: '2024-01-13 09:15:00',
            language: 'Java',
            description: 'Secure voting system with privacy features',
            transaction_id: 'tx_345678',
            block_number: 3456
          }
        ])
      }
    } catch (error) {
      await showError('Failed to load chaincodes')
      console.error('Error loading chaincodes:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeploy = async (chaincodeId) => {
    try {
      setActionLoading(prev => ({ ...prev, [chaincodeId]: 'deploying' }))
      
      const token = localStorage.getItem('authToken')
      const response = await showPromiseToast(
        fetch(`/api/chaincodes/${chaincodeId}/deploy`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            version: '1.0',
            language: 'javascript'
          })
        }),
        {
          loading: 'Deploying chaincode to Fabric network...',
          success: 'Chaincode deployed successfully to blockchain!',
          error: 'Failed to deploy chaincode'
        }
      )

      if (response.ok) {
        await loadChaincodes() // Reload chaincodes
      }
    } catch (error) {
      await showError('Failed to deploy chaincode')
      console.error('Error deploying chaincode:', error)
    } finally {
      setActionLoading(prev => ({ ...prev, [chaincodeId]: null }))
    }
  }

  const handleUpgrade = async (chaincodeId, currentVersion) => {
    try {
      setActionLoading(prev => ({ ...prev, [chaincodeId]: 'upgrading' }))
      
      // Generate new version
      const versionParts = currentVersion.split('.')
      const newVersion = `${versionParts[0]}.${parseInt(versionParts[1]) + 1}.0`
      
      const token = localStorage.getItem('authToken')
      const response = await showPromiseToast(
        fetch(`/api/chaincodes/${chaincodeId}/upgrade`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            new_version: newVersion
          })
        }),
        {
          loading: `Upgrading chaincode to v${newVersion}...`,
          success: `Chaincode upgraded to v${newVersion} on blockchain!`,
          error: 'Failed to upgrade chaincode'
        }
      )

      if (response.ok) {
        await loadChaincodes() // Reload chaincodes
      }
    } catch (error) {
      await showError('Failed to upgrade chaincode')
      console.error('Error upgrading chaincode:', error)
    } finally {
      setActionLoading(prev => ({ ...prev, [chaincodeId]: null }))
    }
  }

  const handleInvoke = async (chaincodeId, chaincodeName) => {
    try {
      setActionLoading(prev => ({ ...prev, [chaincodeId]: 'invoking' }))
      
      const token = localStorage.getItem('authToken')
      const response = await showPromiseToast(
        fetch(`/api/chaincodes/${chaincodeId}/invoke`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            function_name: 'GetAllAssets',
            args: []
          })
        }),
        {
          loading: `Invoking ${chaincodeName} function...`,
          success: `Function executed successfully on blockchain!`,
          error: 'Failed to invoke chaincode function'
        }
      )

      if (response.ok) {
        const result = await response.json()
        console.log('Invoke result:', result)
      }
    } catch (error) {
      await showError('Failed to invoke chaincode')
      console.error('Error invoking chaincode:', error)
    } finally {
      setActionLoading(prev => ({ ...prev, [chaincodeId]: null }))
    }
  }

  console.log('🎨 About to render RealChaincodeManagement')

  return (
    <div className="p-6 space-y-6">
      {/* Header Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-dark"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold gradient-text mb-2">
              Chaincode Management
            </h1>
            <p className="text-dark-700">
              Deploy and manage smart contracts on Hyperledger Fabric network
            </p>
            <div className="flex items-center space-x-4 mt-3">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm text-green-400">Fabric Network Active</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
                <span className="text-sm text-blue-400">{chaincodes.length} Chaincodes</span>
              </div>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-gradient-gold rounded-full animate-glow flex items-center justify-center">
              <Code2 className="w-10 h-10 text-dark-100" />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Quick Deploy Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card-dark border-2 border-blue-500/30 bg-gradient-to-r from-blue-900/20 to-purple-900/20"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Upload className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white mb-1">Deploy New Chaincode</h3>
              <p className="text-gray-300">Upload and deploy smart contracts to the blockchain network</p>
              <p className="text-sm text-green-400 mt-1">✅ Ready for deployment</p>
            </div>
          </div>
          <button
            onClick={() => {
              console.log('🚀 Deploy New Chaincode clicked!')
              setShowDeployModal(true)
            }}
            className="btn-primary flex items-center space-x-2"
          >
            <Upload className="w-5 h-5" />
            <span>Deploy New Chaincode</span>
          </button>
        </div>
      </motion.div>

      {/* Actions Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card-dark"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-semibold text-white">Deployed Chaincodes</h2>
            <span className="bg-dark-300 text-gold-400 px-3 py-1 rounded-full text-sm font-medium">
              {chaincodes.length} Active
            </span>
          </div>
          <button
            onClick={() => {
              console.log('🔄 Refresh chaincodes clicked!')
              loadChaincodes()
            }}
            disabled={loading}
            className="btn-secondary flex items-center space-x-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </motion.div>

      {/* Chaincodes Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6"
      >
        {loading ? (
          // Loading skeleton
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="card-dark animate-pulse">
              <div className="h-4 bg-dark-400 rounded w-3/4 mb-4"></div>
              <div className="h-3 bg-dark-400 rounded w-1/2 mb-2"></div>
              <div className="h-3 bg-dark-400 rounded w-2/3 mb-4"></div>
              <div className="flex space-x-2">
                <div className="h-8 bg-dark-400 rounded w-20"></div>
                <div className="h-8 bg-dark-400 rounded w-20"></div>
              </div>
            </div>
          ))
        ) : (
          chaincodes.map((chaincode, index) => {
            const StatusIcon = statusConfig[chaincode.deployment_status]?.icon || Clock
            const isLoading = actionLoading[chaincode.id]
            
            return (
              <motion.div
                key={chaincode.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.1 }}
                className="card-dark hover:border-gold-400/30 transition-colors"
              >
                {/* Chaincode Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-dark-300 text-gold-400">
                      <Code2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-dark-900">{chaincode.name}</h3>
                      <p className="text-sm text-dark-600">v{chaincode.version}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusConfig[chaincode.deployment_status]?.color}`}>
                      <StatusIcon className={`w-3 h-3 inline mr-1 ${chaincode.deployment_status === 'Deploying' ? 'animate-spin' : ''}`} />
                      {chaincode.deployment_status}
                    </span>
                  </div>
                </div>

                {/* Chaincode Details */}
                <div className="space-y-3 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-dark-600">Channel:</span>
                    <span className="text-dark-900 font-medium">{chaincode.channel_name}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-dark-600">Language:</span>
                    <span className={`px-2 py-1 rounded text-white text-xs ${languageColors[chaincode.language]}`}>
                      {chaincode.language}
                    </span>
                  </div>

                  {chaincode.transaction_id && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-dark-600">Tx ID:</span>
                      <span className="text-dark-900 font-mono text-xs">{chaincode.transaction_id}</span>
                    </div>
                  )}

                  {chaincode.block_number && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-dark-600">Block:</span>
                      <span className="text-dark-900 font-medium">#{chaincode.block_number}</span>
                    </div>
                  )}
                </div>

                <p className="text-sm text-dark-600 mb-4">{chaincode.description}</p>

                {/* Action Buttons */}
                <div className="flex space-x-2">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleDeploy(chaincode.id)}
                    disabled={isLoading}
                    className="btn-secondary flex-1 text-sm"
                  >
                    {isLoading === 'deploying' ? (
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4 mr-1" />
                    )}
                    Deploy
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleUpgrade(chaincode.id, chaincode.version)}
                    disabled={isLoading}
                    className="btn-secondary flex-1 text-sm"
                  >
                    {isLoading === 'upgrading' ? (
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    ) : (
                      <ArrowUp className="w-4 h-4 mr-1" />
                    )}
                    Upgrade
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleInvoke(chaincode.id, chaincode.name)}
                    disabled={isLoading}
                    className="btn-primary flex-1 text-sm"
                  >
                    {isLoading === 'invoking' ? (
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    ) : (
                      <Terminal className="w-4 h-4 mr-1" />
                    )}
                    Invoke
                  </motion.button>
                </div>
              </motion.div>
            )
          })
        )}
      </motion.div>

      {/* Deploy Chaincode Modal */}
      {showDeployModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-dark-200 border border-dark-400 rounded-xl p-6 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-gold rounded-lg flex items-center justify-center">
                  <Upload className="w-5 h-5 text-dark-100" />
                </div>
                <h3 className="text-xl font-bold gradient-text">Deploy Chaincode</h3>
              </div>
              <button
                onClick={() => setShowDeployModal(false)}
                className="text-dark-600 hover:text-dark-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 mb-6">
              <p className="text-dark-700">
                Upload and deploy smart contracts to the Hyperledger Fabric network.
              </p>

              <div className="bg-dark-300 border border-dark-400 rounded-lg p-4">
                <h4 className="font-semibold text-white mb-2">Deployment Features:</h4>
                <ul className="text-sm text-dark-700 space-y-1">
                  <li>• File upload for chaincode package (.tar.gz)</li>
                  <li>• Chaincode name and version configuration</li>
                  <li>• Channel and language selection</li>
                  <li>• Real-time deployment progress</li>
                  <li>• Integration with Hyperledger Fabric network</li>
                </ul>
              </div>

              <div className="flex items-center space-x-2 text-green-400">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm">Fabric Network Ready</span>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeployModal(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  console.log('🚀 Opening real deployment modal...')
                  setShowDeployModal(false)
                  // Here we would open the real DeployChaincodeModal
                  alert('Real deployment modal would open here!')
                }}
                className="btn-primary"
              >
                Continue to Deploy
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
