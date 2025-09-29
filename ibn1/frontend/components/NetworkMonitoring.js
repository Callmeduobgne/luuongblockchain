'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Network, 
  Server, 
  Database, 
  Activity, 
  Users,
  Shield,
  CheckCircle,
  AlertTriangle,
  XCircle,
  RotateCcw,
  Eye,
  Settings,
  Cpu,
  HardDrive,
  Wifi,
  Clock
} from 'lucide-react'
import { showSuccess, showError } from '../utils/toast'
import { chaincodeAPI, apiClient, fabricAPI } from '../services/api'

export default function NetworkMonitoring() {
  const [networkStatus, setNetworkStatus] = useState({
    orderer: { status: 'unknown', endpoint: '', blockHeight: 0 },
    peers: [],
    channels: [],
    chaincodes: [],
    fabricSDK: { status: 'unknown', version: '' }
  })

  const [peerDetails, setPeerDetails] = useState([])
  const [channelMetrics, setChannelMetrics] = useState([])
  const [deploymentStatus, setDeploymentStatus] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)

  // New enhanced state for metrics
  const [enhancedMetrics, setEnhancedMetrics] = useState({
    networkHealth: { score: 0, status: 'unknown', components: {} },
    transactionThroughput: { current_tps: 0, peak_tps: 0, avg_tps: 0, total_transactions: 0 },
    blockTime: { current: 0, average: 0, min: 0, max: 0 },
    peerPerformance: [],
    channelHealth: [],
    realtimeStatus: { quick_health: 'unknown', active_peers: 0, latest_block: 0, recent_transactions: 0 }
  })

  useEffect(() => {
    // Initial load
    fetchNetworkStatus()
    fetchEnhancedMetrics()
    
    // Set up real-time updates
    const realtimeInterval = setInterval(() => {
      fetchRealtimeStatus()
    }, 10000) // Update every 10 seconds
    
    return () => {
      clearInterval(realtimeInterval)
    }
  }, [])

  const fetchNetworkStatus = async () => {
    try {
      setLoading(true)
      // Parallel API calls using unified client
      const [networkData, channelData, chaincodeData] = await Promise.all([
        apiClient.get('/network/status').catch(() => ({})),
        apiClient.get('/dashboard/analytics/channel-metrics').catch(() => ({})),
        chaincodeAPI.getChaincodes({ limit: 100 }).catch(() => ({ chaincodes: [] }))
      ])

      if (networkData && Object.keys(networkData).length) {
        setNetworkStatus(networkData.status ? networkData.status : networkData)
        setPeerDetails((networkData.status?.peers || networkData.peers) || [])
      }
      if (channelData && (channelData.channel_metrics || channelData.metrics)) {
        setChannelMetrics(channelData.channel_metrics || channelData.metrics || [])
      }
      if (chaincodeData) {
        const list = Array.isArray(chaincodeData.chaincodes) ? chaincodeData.chaincodes : (Array.isArray(chaincodeData) ? chaincodeData : [])
        setDeploymentStatus(list)
      }

      setLastUpdated(new Date())
  await showSuccess('Network status updated')

    } catch (error) {
      console.error('Failed to fetch network status:', error)
      await showError('Failed to update network status')
      
      // Fallback mock data
      setNetworkStatus({
        orderer: { 
          status: 'connected', 
          endpoint: 'orderer.ictu.edu.vn:7050', 
          blockHeight: 15432 
        },
        peers: [
          { 
            endpoint: 'peer0.ibn.ictu.edu.vn:7051', 
            organization: 'IbnMSP', 
            status: 'connected',
            ledgerHeight: 15432,
            joinedChannels: ['ibnchannel'],
            chaincodes: 3
          },
          { 
            endpoint: 'peer1.partner1.ictu.edu.vn:8051', 
            organization: 'Partner1MSP', 
            status: 'connected',
            ledgerHeight: 15431,
            joinedChannels: ['ibnchannel', 'asset-transfer-channel'],
            chaincodes: 2
          },
          { 
            endpoint: 'peer2.partner2.ictu.edu.vn:9051', 
            organization: 'Partner2MSP', 
            status: 'connected',
            ledgerHeight: 15430,
            joinedChannels: ['ibnchannel'],
            chaincodes: 1
          }
        ],
        channels: ['ibnchannel', 'asset-transfer-channel', 'voting-channel'],
        fabricSDK: { status: 'connected', version: '2.5.9' }
      })

      setChannelMetrics([
        {
          name: 'ibnchannel',
          transaction_count: 2847,
          block_height: 15432,
          organizations: 3,
          peers: 3,
          status: 'Active',
          last_activity: new Date(Date.now() - 2 * 60 * 1000).toISOString()
        },
        {
          name: 'asset-transfer-channel',
          transaction_count: 1523,
          block_height: 8765,
          organizations: 2,
          peers: 2,
          status: 'Active',
          last_activity: new Date(Date.now() - 5 * 60 * 1000).toISOString()
        }
      ])

      setDeploymentStatus([
        {
          name: 'asset-transfer',
          version: '1.0',
          channel: 'ibnchannel',
          status: 'Deployed',
          deployment_time: '2025-08-15T10:30:00Z'
        },
        {
          name: 'voting-system',
          version: '1.2',
          channel: 'voting-channel',
          status: 'Deployed',
          deployment_time: '2025-08-14T15:45:00Z'
        }
      ])
      
    } finally {
      setLoading(false)
    }
  }

  // ============= NEW ENHANCED METHODS =============
  const fetchEnhancedMetrics = async () => {
    try {
      console.log('🔄 Loading enhanced network metrics...')
      
      // Parallel API calls for enhanced metrics
      const [detailedMetrics, healthScore, peerPerformance, channelHealth, throughput] = await Promise.all([
        fabricAPI.getDetailedNetworkMetrics(),
        fabricAPI.getNetworkHealthScore(),
        fabricAPI.getPeerPerformanceMetrics(),
        fabricAPI.getChannelHealthMetrics(),
        fabricAPI.getTransactionThroughput()
      ])

      console.log('📊 Enhanced metrics loaded:', { detailedMetrics, healthScore, peerPerformance, channelHealth, throughput })

      // Update enhanced metrics state
      setEnhancedMetrics(prev => ({
        ...prev,
        networkHealth: healthScore?.data || prev.networkHealth,
        transactionThroughput: throughput?.data?.throughput || prev.transactionThroughput,
        blockTime: throughput?.data?.block_time || prev.blockTime,
        peerPerformance: peerPerformance?.data?.peers || prev.peerPerformance,
        channelHealth: channelHealth?.data?.channels || prev.channelHealth
      }))

      console.log('✅ Enhanced metrics updated successfully')
      
    } catch (error) {
      console.error('❌ Error loading enhanced metrics:', error)
      // Keep existing fallback data
    }
  }

  const fetchRealtimeStatus = async () => {
    try {
      console.log('⚡ Loading real-time status...')
      
      const realtimeData = await fabricAPI.getRealtimeNetworkStatus()
      
      if (realtimeData?.success) {
        setEnhancedMetrics(prev => ({
          ...prev,
          realtimeStatus: realtimeData.data
        }))
        
        setLastUpdated(new Date())
        console.log('📡 Real-time status updated')
      }
      
    } catch (error) {
      console.error('❌ Error loading real-time status:', error)
      // Silently fail for real-time updates
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'connected':
      case 'Active':
      case 'Deployed':
        return <CheckCircle className="w-5 h-5 text-green-400" />
      case 'warning':
      case 'Maintenance':
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />
      case 'error':
      case 'disconnected':
      case 'Inactive':
        return <XCircle className="w-5 h-5 text-red-400" />
      default:
        return <Clock className="w-5 h-5 text-gray-400" />
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'connected':
      case 'Active':
      case 'Deployed':
        return 'text-green-400'
      case 'warning':
      case 'Maintenance':
        return 'text-yellow-400'
      case 'error':
      case 'disconnected':
      case 'Inactive':
        return 'text-red-400'
      default:
        return 'text-gray-400'
    }
  }

  const formatTime = (timestamp) => {
    if (!timestamp) return 'N/A'
    const diff = Date.now() - new Date(timestamp).getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(minutes / 60)
    
    if (hours > 0) return `${hours}h ${minutes % 60}m ago`
    return `${minutes}m ago`
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-between items-center"
      >
        <div>
          <h1 className="text-3xl font-bold gradient-text">Network Monitoring</h1>
          <p className="text-dark-700 mt-2">
            Real-time monitoring of Hyperledger Fabric network components
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-dark-600">
            Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : 'Never'}
          </div>
          <button
            onClick={() => {
              fetchNetworkStatus()
              fetchEnhancedMetrics()
            }}
            disabled={loading}
            className="btn-secondary flex items-center space-x-2"
          >
            <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </motion.div>

      {/* Network Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {/* Orderer Status */}
        <div className="card-dark">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Server className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Orderer</h3>
                <p className="text-sm text-dark-600">Consensus Service</p>
              </div>
            </div>
            {getStatusIcon(networkStatus.orderer?.status)}
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-dark-600">Endpoint:</span>
              <span className="text-white">{networkStatus.orderer?.endpoint || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-600">Block Height:</span>
              <span className="text-white">{networkStatus.orderer?.blockHeight?.toLocaleString() || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-600">Status:</span>
              <span className={getStatusColor(networkStatus.orderer?.status)}>
                {networkStatus.orderer?.status || 'Unknown'}
              </span>
            </div>
          </div>
        </div>

        {/* Peers Summary */}
        <div className="card-dark">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-teal-600 rounded-lg flex items-center justify-center">
                <Network className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Peers</h3>
                <p className="text-sm text-dark-600">Network Nodes</p>
              </div>
            </div>
            <div className="text-2xl font-bold text-green-400">
              {networkStatus.peers?.length || 0}
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-dark-600">Connected:</span>
              <span className="text-green-400">
                {networkStatus.peers?.filter(p => p.status === 'connected').length || 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-600">Organizations:</span>
              <span className="text-white">
                {new Set(networkStatus.peers?.map(p => p.organization)).size || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Channels Summary */}
        <div className="card-dark">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                <Database className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Channels</h3>
                <p className="text-sm text-dark-600">Ledger Channels</p>
              </div>
            </div>
            <div className="text-2xl font-bold text-blue-400">
              {channelMetrics?.length || 0}
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-dark-600">Active:</span>
              <span className="text-green-400">
                {channelMetrics?.filter(c => c.status === 'Active').length || 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-600">Total Transactions:</span>
              <span className="text-white">
                {channelMetrics?.reduce((sum, c) => sum + (c.transaction_count || 0), 0).toLocaleString() || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Chaincodes Summary */}
        <div className="card-dark">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-600 rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Chaincodes</h3>
                <p className="text-sm text-dark-600">Smart Contracts</p>
              </div>
            </div>
            <div className="text-2xl font-bold text-orange-400">
              {deploymentStatus?.length || 0}
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-dark-600">Deployed:</span>
              <span className="text-green-400">
                {deploymentStatus?.filter(c => c.status === 'Deployed').length || 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-600">Latest Version:</span>
              <span className="text-white">
                {deploymentStatus?.length > 0 ? deploymentStatus[0].version : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Detailed Peer Information */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card-dark"
      >
        <h2 className="text-xl font-bold gradient-text mb-6">Peer Details</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-400">
                <th className="text-left p-3 text-dark-600">Peer Endpoint</th>
                <th className="text-left p-3 text-dark-600">Organization</th>
                <th className="text-left p-3 text-dark-600">Status</th>
                <th className="text-left p-3 text-dark-600">Ledger Height</th>
                <th className="text-left p-3 text-dark-600">Joined Channels</th>
                <th className="text-left p-3 text-dark-600">Chaincodes</th>
              </tr>
            </thead>
            <tbody>
              {networkStatus.peers?.map((peer, index) => (
                <tr key={index} className="border-b border-dark-400/50">
                  <td className="p-3 text-white font-mono text-sm">{peer.endpoint}</td>
                  <td className="p-3 text-white">{peer.organization}</td>
                  <td className="p-3">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(peer.status)}
                      <span className={getStatusColor(peer.status)}>{peer.status}</span>
                    </div>
                  </td>
                  <td className="p-3 text-white">{peer.ledgerHeight?.toLocaleString() || 0}</td>
                  <td className="p-3 text-white">{peer.joinedChannels?.length || 0}</td>
                  <td className="p-3 text-white">{peer.chaincodes || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Enhanced Network Metrics - NEW SECTION */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        {/* Network Health Score */}
        <div className="card-dark">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold gradient-text">Network Health Score</h2>
            <div className={`px-3 py-1 rounded-full text-sm ${
              enhancedMetrics.networkHealth.status === 'healthy' 
                ? 'bg-green-500/20 text-green-400' 
                : enhancedMetrics.networkHealth.status === 'warning'
                ? 'bg-yellow-500/20 text-yellow-400'
                : 'bg-red-500/20 text-red-400'
            }`}>
              {enhancedMetrics.networkHealth.status.toUpperCase()}
            </div>
          </div>
          
          <div className="text-center mb-6">
            <div className="text-4xl font-bold text-white mb-2">
              {enhancedMetrics.networkHealth.score}%
            </div>
            <div className="text-dark-600">Overall Health</div>
          </div>

          <div className="space-y-3">
            {Object.entries(enhancedMetrics.networkHealth.components || {}).map(([component, data]) => (
              <div key={component} className="flex justify-between items-center">
                <span className="text-dark-300 capitalize">{component}</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-dark-300 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full"
                      style={{ width: `${(data.score / data.max) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm text-white min-w-[40px] text-right">
                    {data.score}/{data.max}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Transaction Throughput */}
        <div className="card-dark">
          <h2 className="text-xl font-bold gradient-text mb-6">Transaction Throughput</h2>
          
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">
                {enhancedMetrics.transactionThroughput.current_tps}
              </div>
              <div className="text-sm text-dark-600">Current TPS</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">
                {enhancedMetrics.transactionThroughput.peak_tps}
              </div>
              <div className="text-sm text-dark-600">Peak TPS</div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-dark-300">Average TPS</span>
              <span className="text-white">{enhancedMetrics.transactionThroughput.avg_tps}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-300">Total Transactions</span>
              <span className="text-white">{enhancedMetrics.transactionThroughput.total_transactions.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-300">Avg Block Time</span>
              <span className="text-white">{enhancedMetrics.blockTime.average}s</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Peer Performance Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card-dark"
      >
        <h2 className="text-xl font-bold gradient-text mb-6">Peer Performance</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enhancedMetrics.peerPerformance?.map((peer, index) => (
            <div key={index} className="bg-dark-300 rounded-lg p-4 border border-dark-400">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-white">{peer.name}</h3>
                {getStatusIcon(peer.status)}
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-dark-600">Response Time</span>
                  <span className="text-white">{peer.response_time}ms</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-600">CPU Usage</span>
                  <span className="text-white">{peer.cpu_usage}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-600">Memory</span>
                  <span className="text-white">{peer.memory_usage}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-600">Endorsements</span>
                  <span className="text-white">{peer.endorsement_count}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Real-time Status Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="card-dark border-l-4 border-blue-500"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Activity className="w-6 h-6 text-blue-400" />
            <div>
              <h3 className="font-semibold text-white">Real-time Status</h3>
              <p className="text-sm text-dark-600">Live network metrics</p>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-6 text-center">
            <div>
              <div className="text-lg font-bold text-green-400">
                {enhancedMetrics.realtimeStatus.active_peers}
              </div>
              <div className="text-xs text-dark-600">Active Peers</div>
            </div>
            <div>
              <div className="text-lg font-bold text-blue-400">
                {enhancedMetrics.realtimeStatus.latest_block}
              </div>
              <div className="text-xs text-dark-600">Latest Block</div>
            </div>
            <div>
              <div className="text-lg font-bold text-purple-400">
                {enhancedMetrics.realtimeStatus.recent_transactions}
              </div>
              <div className="text-xs text-dark-600">Recent Txns</div>
            </div>
            <div>
              <div className={`text-lg font-bold ${
                enhancedMetrics.realtimeStatus.quick_health === 'healthy' ? 'text-green-400' : 'text-red-400'
              }`}>
                {enhancedMetrics.realtimeStatus.quick_health.toUpperCase()}
              </div>
              <div className="text-xs text-dark-600">Health Status</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Channel Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card-dark"
      >
        <h2 className="text-xl font-bold gradient-text mb-6">Channel Performance</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {channelMetrics?.map((channel, index) => (
            <div key={index} className="bg-dark-300 rounded-lg p-4 border border-dark-400">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-white">{channel.name}</h3>
                {getStatusIcon(channel.status)}
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-dark-600">Transactions:</span>
                  <span className="text-white">{channel.transaction_count?.toLocaleString() || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-600">Block Height:</span>
                  <span className="text-white">{channel.block_height?.toLocaleString() || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-600">Organizations:</span>
                  <span className="text-white">{channel.organizations || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-600">Peers:</span>
                  <span className="text-white">{channel.peers || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-600">Last Activity:</span>
                  <span className="text-white">{formatTime(channel.last_activity)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Deployed Chaincodes */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="card-dark"
      >
        <h2 className="text-xl font-bold gradient-text mb-6">Deployed Chaincodes</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-400">
                <th className="text-left p-3 text-dark-600">Chaincode Name</th>
                <th className="text-left p-3 text-dark-600">Version</th>
                <th className="text-left p-3 text-dark-600">Channel</th>
                <th className="text-left p-3 text-dark-600">Status</th>
                <th className="text-left p-3 text-dark-600">Deployment Time</th>
              </tr>
            </thead>
            <tbody>
              {deploymentStatus?.map((chaincode, index) => (
                <tr key={index} className="border-b border-dark-400/50">
                  <td className="p-3 text-white font-semibold">{chaincode.name}</td>
                  <td className="p-3 text-white">v{chaincode.version}</td>
                  <td className="p-3 text-white">{chaincode.channel}</td>
                  <td className="p-3">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(chaincode.status)}
                      <span className={getStatusColor(chaincode.status)}>{chaincode.status}</span>
                    </div>
                  </td>
                  <td className="p-3 text-white">{formatTime(chaincode.deployment_time)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  )
}
