'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Upload, Code2, CheckCircle, AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import DeployChaincodeModal from '../../../components/DeployChaincodeModal'
import { apiClient } from '../../../services/api'
import { Skeleton } from '../../../components/Skeleton'
import { usePermissions } from '../../../hooks/usePermissions'
import { useAuth } from '../../../contexts/AuthContext'

export default function DeployChaincodePage() {
  const [showDeployModal, setShowDeployModal] = useState(false)
  const [networkStatus, setNetworkStatus] = useState({
    fabricActive: false,
    cliReady: false,
    channelsAvailable: 0,
    loading: true
  })
  const [activeDeployments, setActiveDeployments] = useState([])
  const { user } = useAuth() || {}
  const perms = usePermissions()
  const canDeploy = perms.canDeploy
  const [deploymentsLoading, setDeploymentsLoading] = useState(false)

  useEffect(() => {
    checkNetworkStatus()
    checkActiveDeployments()

    // Poll for active deployments every 5 seconds
    const interval = setInterval(checkActiveDeployments, 5000)
    return () => clearInterval(interval)
  }, [])

  const checkNetworkStatus = async () => {
    try {
      const data = await apiClient.get('/network/status')
      const status = data.status || data // backend may wrap
      setNetworkStatus({
        fabricActive: status.fabric_active || status.fabricActive || false,
        cliReady: status.cli_ready || status.cliReady || false,
        channelsAvailable: status.channels_count || status.channelsAvailable || 0,
        loading: false
      })
    } catch (error) {
      console.error('Failed to check network status:', error)
      setNetworkStatus(prev => ({ ...prev, loading: false }))
    }
  }

  const checkActiveDeployments = async () => {
    setDeploymentsLoading(true)
    try {
      const data = await apiClient.get('/chaincodes/deployments/active')
      setActiveDeployments(data.deployments || [])
    } catch (e) {
      console.warn('Active deployments fetch failed:', e.message)
    } finally {
      setDeploymentsLoading(false)
    }
  }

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
              Deploy Chaincode
            </h1>
            <p className="text-dark-700">
              Upload and deploy smart contracts to the Hyperledger Fabric network
            </p>
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center space-x-4">
              {networkStatus.loading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
                  <span className="text-sm text-yellow-400">Checking Network Status...</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${
                      networkStatus.fabricActive
                        ? 'bg-green-400 animate-pulse'
                        : 'bg-red-400'
                    }`}></div>
                    <span className={`text-sm ${
                      networkStatus.fabricActive
                        ? 'text-green-400'
                        : 'text-red-400'
                    }`}>
                      Fabric Network {networkStatus.fabricActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${
                      networkStatus.cliReady
                        ? 'bg-blue-400'
                        : 'bg-orange-400'
                    }`}></div>
                    <span className={`text-sm ${
                      networkStatus.cliReady
                        ? 'text-blue-400'
                        : 'text-orange-400'
                    }`}>
                      CLI {networkStatus.cliReady ? 'Ready' : 'Not Ready'}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-purple-400 rounded-full"></div>
                    <span className="text-sm text-purple-400">
                      {networkStatus.channelsAvailable} Channels Available
                    </span>
                  </div>
                </>
              )}
              </div>

              <button
                onClick={checkNetworkStatus}
                className="btn-secondary text-sm px-3 py-1"
                disabled={networkStatus.loading}
              >
                {networkStatus.loading ? 'Checking...' : 'Refresh Status'}
              </button>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-gradient-gold rounded-full animate-glow flex items-center justify-center">
              <Upload className="w-10 h-10 text-dark-100" />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Active Deployments */}
      { (deploymentsLoading || activeDeployments.length > 0) && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-dark border-2 border-orange-500/30"
        >
          <h3 className="text-xl font-bold text-orange-400 mb-4 flex items-center">
            <div className="w-4 h-4 bg-orange-400 rounded-full animate-pulse mr-2"></div>
            Active Deployments {deploymentsLoading ? '(Loading...)' : `(${activeDeployments.length})`}
          </h3>
          <div className="space-y-3">
            {deploymentsLoading && (
              <div className="space-y-2">
                {Array.from({ length: 2 }).map((_,i)=>(
                  <div key={i} className="flex items-center justify-between p-3 bg-dark-300 rounded-lg animate-pulse">
                    <div className="flex items-center space-x-3 w-full">
                      <div className="w-8 h-8 bg-dark-400 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 bg-dark-400 rounded w-1/3" />
                        <div className="h-3 bg-dark-400 rounded w-1/4" />
                      </div>
                      <div className="h-3 bg-dark-400 rounded w-10" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!deploymentsLoading && activeDeployments.map((deployment, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-dark-300 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-orange-400 rounded-lg flex items-center justify-center">
                    <Upload className="w-4 h-4 text-dark-100 animate-pulse" />
                  </div>
                  <div>
                    <p className="font-medium text-white">{deployment.name}</p>
                    <p className="text-sm text-dark-600">v{deployment.version} → {deployment.channel}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"></div>
                    <span className="text-sm text-orange-400">{deployment.status}</span>
                  </div>
                  <p className="text-xs text-dark-600">{deployment.progress}%</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
            <p className="text-orange-400 text-sm">
              ⏳ Deployments in progress. New deployments may be queued.
            </p>
          </div>
        </motion.div>
      )}

      {/* Deploy Options */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Deploy */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-dark hover:border-gold-400/50 transition-all duration-300"
        >
          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-gold rounded-xl flex items-center justify-center mx-auto mb-4 animate-glow">
              <Upload className="w-8 h-8 text-dark-100" />
            </div>
            <h3 className="text-xl font-bold gradient-text mb-2">Quick Deploy</h3>
            <p className="text-dark-700 mb-6">
              Upload a chaincode package and deploy it with default settings
            </p>
            <button
              onClick={() => setShowDeployModal(true)}
              disabled={!canDeploy || !networkStatus.fabricActive || !networkStatus.cliReady || networkStatus.loading}
              className={`w-full transition-all duration-200 ${
                canDeploy && networkStatus.fabricActive && networkStatus.cliReady && !networkStatus.loading
                  ? 'btn-primary'
                  : 'bg-gray-600 text-gray-400 cursor-not-allowed'
              }`}
            >
              { !canDeploy ? 'No Permission' : networkStatus.loading
                ? 'Checking Network...'
                : !networkStatus.fabricActive
                  ? 'Network Inactive'
                  : !networkStatus.cliReady
                    ? 'CLI Not Ready'
                    : 'Start Quick Deploy'
              }
            </button>
          </div>
        </motion.div>

        {/* Advanced Deploy */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-dark hover:border-gold-400/50 transition-all duration-300"
        >
          <div className="text-center">
            <div className="w-16 h-16 bg-dark-300 border-2 border-gold-400 rounded-xl flex items-center justify-center mx-auto mb-4">
              <Code2 className="w-8 h-8 text-gold-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Advanced Deploy</h3>
            <p className="text-dark-700 mb-6">
              Configure advanced settings, endorsement policies, and initialization parameters
            </p>
            <button
              onClick={() => setShowDeployModal(true)}
              disabled={!canDeploy || !networkStatus.fabricActive || !networkStatus.cliReady || networkStatus.loading}
              className={`w-full transition-all duration-200 ${
                canDeploy && networkStatus.fabricActive && networkStatus.cliReady && !networkStatus.loading
                  ? 'btn-secondary'
                  : 'bg-gray-600 text-gray-400 cursor-not-allowed border border-gray-600'
              }`}
            >
              {!canDeploy
                ? 'No Permission'
                : networkStatus.loading
                  ? 'Checking Network...'
                  : !networkStatus.fabricActive
                    ? 'Network Inactive'
                    : !networkStatus.cliReady
                      ? 'CLI Not Ready'
                      : 'Advanced Configuration'
              }
            </button>
          </div>
        </motion.div>

      </div>{/* end grid */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card-dark border-2 border-yellow-500/30"
      >
        <h3 className="text-xl font-bold text-yellow-400 mb-4 flex items-center">
          <AlertTriangle className="w-6 h-6 mr-2" />
          Pre-deployment Checklist
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-semibold text-white mb-3">Network Requirements</h4>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  networkStatus.fabricActive ? 'bg-green-400' : 'bg-red-400'
                }`}></div>
                <span className="text-sm text-dark-700">Fabric Network Running</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  networkStatus.cliReady ? 'bg-green-400' : 'bg-red-400'
                }`}></div>
                <span className="text-sm text-dark-700">CLI Container Ready</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  networkStatus.channelsAvailable > 0 ? 'bg-green-400' : 'bg-red-400'
                }`}></div>
                <span className="text-sm text-dark-700">Channels Available ({networkStatus.channelsAvailable})</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-3">Deployment Tips</h4>
            <ul className="text-sm text-dark-700 space-y-1">
              <li>• Ensure chaincode package is valid .tar.gz</li>
              <li>• Use unique chaincode name and version</li>
              <li>• Test in development environment first</li>
              <li>• Have backup plan for rollback</li>
            </ul>
          </div>
        </div>

        {(!networkStatus.fabricActive || !networkStatus.cliReady) && (
          <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-red-400 text-sm">
              ⚠️ Network not ready for deployment. Please check your Fabric network status.
            </p>
          </div>
        )}
      </motion.div>

      {/* Deployment Guidelines */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card-dark"
      >
        <h3 className="text-xl font-bold gradient-text mb-4">Deployment Guidelines</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-semibold text-white mb-3 flex items-center">
              <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
              Requirements
            </h4>
            <ul className="text-sm text-dark-700 space-y-2">
              <li>• Chaincode package in .tar.gz format</li>
              <li>• Valid Go or Node.js smart contract code</li>
              <li>• Proper package structure and dependencies</li>
              <li>• Unique chaincode name and version</li>
              <li>• Target channel must exist</li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold text-white mb-3 flex items-center">
              <AlertTriangle className="w-5 h-5 text-yellow-400 mr-2" />
              Best Practices
            </h4>
            <ul className="text-sm text-dark-700 space-y-2">
              <li>• Test chaincode in development environment first</li>
              <li>• Use semantic versioning (e.g., 1.0.0)</li>
              <li>• Include comprehensive error handling</li>
              <li>• Document chaincode functions and parameters</li>
              <li>• Backup existing chaincodes before updates</li>
            </ul>
          </div>
        </div>
      </motion.div>

      {/* Quick Link to Management */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="card-dark border-2 border-blue-500/30 hover:border-blue-400/50 transition-all duration-300"
      >
        <div className="text-center">
          <h3 className="text-xl font-bold gradient-text mb-2">After Deployment</h3>
          <p className="text-dark-700 mb-4">
            Once your chaincode is deployed, you can manage and monitor it from the Chaincode Management page.
          </p>
          <Link
            href="/admin/chaincode"
            className="btn-secondary inline-flex items-center space-x-2"
          >
            <Code2 className="w-4 h-4" />
            <span>Go to Chaincode Management</span>
          </Link>
        </div>
      </motion.div>

      {/* Deploy Modal */}
  {showDeployModal && canDeploy && (
        <DeployChaincodeModal
          isOpen={showDeployModal}
          onClose={() => setShowDeployModal(false)}
          onDeployed={() => setShowDeployModal(false)}
        />
      )}
    </div>
  )
}
