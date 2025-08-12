'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Upload,
  Code2,
  Play,
  Pause,
  Settings,
  FileText,
  CheckCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  ArrowUp,
  Terminal,
  Loader2
} from 'lucide-react'
import { showSuccess, showError, showPromiseToast } from '../utils/toast'

// Moved to state - will be loaded from API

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
    icon: Pause
  },
  'Error': {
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

export default function ChaincodeManagement() {
  const [chaincodes, setChaincodes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Mock data for now - will be replaced with API call
  useEffect(() => {
    const mockChaincodes = [
      {
        id: 1,
        name: 'asset-transfer',
        version: '1.0.0',
        status: 'Deployed',
        channel: 'supply-chain-channel',
        deployedAt: '2024-01-15 10:30:00',
        language: 'Go',
        description: 'Basic asset transfer chaincode for managing digital assets',
        functions: ['CreateAsset', 'ReadAsset', 'UpdateAsset', 'DeleteAsset'],
        lastInvocation: '5 minutes ago',
        totalInvocations: 1247
      },
      {
        id: 2,
        name: 'supply-chain',
        version: '2.1.0',
        status: 'Running',
        channel: 'supply-chain-channel',
        deployedAt: '2024-01-14 14:45:00',
        language: 'JavaScript',
        description: 'Supply chain management with tracking capabilities',
        functions: ['TrackProduct', 'VerifyOrigin', 'TransferOwnership'],
        lastInvocation: '2 minutes ago',
        totalInvocations: 3521
      },
      {
        id: 3,
        name: 'identity-management',
        version: '1.2.0',
        status: 'Stopped',
        channel: 'identity-channel',
        deployedAt: '2024-01-10 09:15:00',
        language: 'Go',
        description: 'Digital identity verification and management',
        functions: ['CreateIdentity', 'VerifyIdentity', 'UpdateIdentity'],
        lastInvocation: '1 hour ago',
        totalInvocations: 892
      }
    ]

    // Simulate API call
    setTimeout(() => {
      setChaincodes(mockChaincodes)
      setLoading(false)
    }, 1000)
  }, [])

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-gold-400 mx-auto mb-4" />
          <p className="text-dark-600">Loading chaincodes...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-4" />
          <p className="text-red-400">Error loading chaincodes: {error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold gradient-text mb-2">Chaincode Management</h1>
          <p className="text-dark-700">Deploy, manage and monitor your smart contracts</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="btn-primary mt-4 sm:mt-0"
        >
          <Upload className="w-4 h-4 mr-2" />
          Deploy New Chaincode
        </motion.button>
      </motion.div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Total Chaincodes</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">{chaincodes.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-blue-400">
              <Code2 className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Running</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {chaincodes.filter(c => c.status === 'Running').length}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-green-400">
              <Play className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Deployed</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {chaincodes.filter(c => c.status === 'Deployed').length}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-gold-400">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Stopped</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {chaincodes.filter(c => c.status === 'Stopped').length}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-gray-400">
              <Pause className="w-6 h-6" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Chaincode List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="card-dark"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-dark-900">Deployed Chaincodes</h2>
          <div className="flex items-center space-x-2">
            <button className="btn-secondary text-sm">
              <Settings className="w-4 h-4 mr-2" />
              Filter
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {chaincodes.map((chaincode, index) => {
            const StatusIcon = statusConfig[chaincode.status].icon
            return (
              <motion.div
                key={chaincode.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + index * 0.1 }}
                className="bg-dark-300 rounded-lg p-6 border border-dark-400 hover:border-gold-500 transition-all duration-300"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-4 mb-3">
                      <h3 className="text-lg font-semibold text-dark-900">{chaincode.name}</h3>
                      <span className="text-sm text-dark-600 bg-dark-400 px-2 py-1 rounded">
                        v{chaincode.version}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center space-x-1 ${statusConfig[chaincode.status].color}`}>
                        <StatusIcon className="w-3 h-3" />
                        <span>{chaincode.status}</span>
                      </span>
                    </div>

                    <p className="text-dark-700 mb-4">{chaincode.description}</p>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-dark-600">
                      <div className="flex items-center space-x-2">
                        <div className={`w-3 h-3 rounded-full ${languageColors[chaincode.language]}`}></div>
                        <span>{chaincode.language}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span>Channel:</span>
                        <span className="text-gold-400 font-medium">{chaincode.channel}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>Deployed: {chaincode.deployedAt}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 ml-4">
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="p-2 text-dark-600 hover:text-blue-400 hover:bg-dark-400 rounded-lg transition-colors"
                      title="View Details"
                    >
                      <FileText className="w-4 h-4" />
                    </motion.button>
                    
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="p-2 text-dark-600 hover:text-green-400 hover:bg-dark-400 rounded-lg transition-colors"
                      title="Start/Stop"
                    >
                      {chaincode.status === 'Running' ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="p-2 text-dark-600 hover:text-gold-400 hover:bg-dark-400 rounded-lg transition-colors"
                      title="Settings"
                    >
                      <Settings className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-4 pt-4 border-t border-dark-400 flex flex-wrap gap-2">
                  <button className="btn-secondary text-sm">
                    Invoke Function
                  </button>
                  <button className="btn-secondary text-sm">
                    Query State
                  </button>
                  <button className="btn-secondary text-sm">
                    View Logs
                  </button>
                  <button className="btn-secondary text-sm">
                    Update Version
                  </button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </motion.div>

      {/* Deployment Guide */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="card-dark"
      >
        <h2 className="text-xl font-semibold text-dark-900 mb-4">Quick Deployment Guide</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
            <div className="flex items-center space-x-2 mb-2">
              <div className="w-6 h-6 bg-gold-400 rounded-full flex items-center justify-center text-dark-100 text-sm font-bold">1</div>
              <h3 className="font-medium text-dark-900">Upload Code</h3>
            </div>
            <p className="text-sm text-dark-700">Upload your chaincode package (.tar.gz)</p>
          </div>

          <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
            <div className="flex items-center space-x-2 mb-2">
              <div className="w-6 h-6 bg-gold-400 rounded-full flex items-center justify-center text-dark-100 text-sm font-bold">2</div>
              <h3 className="font-medium text-dark-900">Configure</h3>
            </div>
            <p className="text-sm text-dark-700">Set deployment parameters and channel</p>
          </div>

          <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
            <div className="flex items-center space-x-2 mb-2">
              <div className="w-6 h-6 bg-gold-400 rounded-full flex items-center justify-center text-dark-100 text-sm font-bold">3</div>
              <h3 className="font-medium text-dark-900">Deploy</h3>
            </div>
            <p className="text-sm text-dark-700">Deploy to blockchain network</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
