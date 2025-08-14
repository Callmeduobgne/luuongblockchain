'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Activity, 
  Zap, 
  AlertCircle, 
  CheckCircle, 
  Wifi,
  Server,
  Database,
  Shield,
  Globe
} from 'lucide-react'

const fabricEndpoints = {
  orderer: 'orderer.ictu.edu.vn:7050',
  peer1: 'peer0.ibn.ictu.edu.vn:7051',
  peer2: 'peer0.partner1.ibn.ictu:8051',
  ca: 'ca.ibn.ictu.edu.vn:7054'
}

export default function ChainBridge() {
  const [connectionStatus, setConnectionStatus] = useState({
    orderer: 'connected',
    peer1: 'connected', 
    peer2: 'connected',
    ca: 'connected',
    fabricSDK: 'active'
  })

  const [networkStats, setNetworkStats] = useState({
    totalTransactions: 15432,
    avgBlockTime: '2.3s',
    networkThroughput: '45.2 TPS',
    activeChannels: 5,
    connectedPeers: 6,
    lastBlockHash: '0x7a8b9c2d1e3f4a5b6c7d8e9f0a1b2c3d',
    consensusStatus: 'Healthy'
  })

  const StatusIndicator = ({ status, label }) => {
    const statusConfig = {
      connected: { color: 'text-green-400', bg: 'bg-green-400/10', icon: CheckCircle },
      connecting: { color: 'text-yellow-400', bg: 'bg-yellow-400/10', icon: Activity },
      disconnected: { color: 'text-red-400', bg: 'bg-red-400/10', icon: AlertCircle },
      active: { color: 'text-blue-400', bg: 'bg-blue-400/10', icon: Zap }
    }
    
    const config = statusConfig[status] || statusConfig.disconnected
    const Icon = config.icon

    return (
      <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg ${config.bg}`}>
        <Icon className={`w-4 h-4 ${config.color}`} />
        <span className={`text-sm font-medium ${config.color}`}>{label}</span>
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
          <h1 className="text-3xl font-bold gradient-text mb-2">Chain-Bridge</h1>
          <p className="text-dark-700">Fabric SDK connection and network monitoring</p>
        </div>
        <div className="flex items-center space-x-2 mt-4 sm:mt-0">
          <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
          <span className="text-sm text-green-400 font-medium">SDK Connected</span>
        </div>
      </motion.div>

      {/* Connection Status Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-dark-900">Orderer Service</h3>
            <Server className="w-5 h-5 text-blue-400" />
          </div>
          <StatusIndicator status={connectionStatus.orderer} label="Connected" />
          <div className="mt-3 text-sm text-dark-600">
            <p>Endpoint: {fabricEndpoints.orderer}</p>
            <p>Type: Raft Consensus</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-dark-900">Ibn Peer</h3>
            <Globe className="w-5 h-5 text-green-400" />
          </div>
          <StatusIndicator status={connectionStatus.peer1} label="Connected" />
          <div className="mt-3 text-sm text-dark-600">
            <p>Endpoint: {fabricEndpoints.peer1}</p>
            <p>Ledger Height: 15,432</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-dark-900">Partner1 Peer</h3>
            <Globe className="w-5 h-5 text-green-400" />
          </div>
          <StatusIndicator status={connectionStatus.peer2} label="Connected" />
          <div className="mt-3 text-sm text-dark-600">
            <p>Endpoint: {fabricEndpoints.peer2}</p>
            <p>Ledger Height: 15,432</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-dark-900">Certificate Authority</h3>
            <Shield className="w-5 h-5 text-gold-400" />
          </div>
          <StatusIndicator status={connectionStatus.ca} label="Connected" />
          <div className="mt-3 text-sm text-dark-600">
            <p>Endpoint: {fabricEndpoints.ca}</p>
            <p>Active Certificates: 24</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-dark-900">Fabric SDK</h3>
            <Database className="w-5 h-5 text-purple-400" />
          </div>
          <StatusIndicator status={connectionStatus.fabricSDK} label="Active" />
          <div className="mt-3 text-sm text-dark-600">
            <p>Version: 2.2.0</p>
            <p>Gateway: Enabled</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-dark-900">Network Health</h3>
            <Activity className="w-5 h-5 text-green-400" />
          </div>
          <StatusIndicator status="connected" label="Healthy" />
          <div className="mt-3 text-sm text-dark-600">
            <p>Uptime: 99.9%</p>
            <p>Last Check: 30s ago</p>
          </div>
        </motion.div>
      </div>

      {/* Network Statistics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="card-dark"
      >
        <h2 className="text-xl font-semibold text-dark-900 mb-6">Network Statistics</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
            <div className="flex items-center justify-between mb-2">
              <span className="text-dark-600 text-sm">Total Transactions</span>
              <Activity className="w-4 h-4 text-blue-400" />
            </div>
            <p className="text-2xl font-bold text-dark-900">{networkStats.totalTransactions.toLocaleString()}</p>
            <p className="text-sm text-green-400">+12% from yesterday</p>
          </div>

          <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
            <div className="flex items-center justify-between mb-2">
              <span className="text-dark-600 text-sm">Average Block Time</span>
              <Zap className="w-4 h-4 text-yellow-400" />
            </div>
            <p className="text-2xl font-bold text-dark-900">{networkStats.avgBlockTime}</p>
            <p className="text-sm text-green-400">-0.2s improved</p>
          </div>

          <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
            <div className="flex items-center justify-between mb-2">
              <span className="text-dark-600 text-sm">Throughput</span>
              <Globe className="w-4 h-4 text-green-400" />
            </div>
            <p className="text-2xl font-bold text-dark-900">{networkStats.networkThroughput}</p>
            <p className="text-sm text-green-400">+5.2 TPS increase</p>
          </div>

          <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
            <div className="flex items-center justify-between mb-2">
              <span className="text-dark-600 text-sm">Connected Peers</span>
              <Server className="w-4 h-4 text-purple-400" />
            </div>
            <p className="text-2xl font-bold text-dark-900">{networkStats.connectedPeers}</p>
            <p className="text-sm text-green-400">All peers online</p>
          </div>
        </div>
      </motion.div>

      {/* SDK Operations */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="card-dark"
      >
        <h2 className="text-xl font-semibold text-dark-900 mb-6">SDK Operations</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-dark-900">Chaincode Operations</h3>
            <div className="space-y-2">
              <button className="btn-primary w-full">
                <Zap className="w-4 h-4 mr-2" />
                Invoke Chaincode
              </button>
              <button className="btn-secondary w-full">
                Query Ledger State
              </button>
              <button className="btn-secondary w-full">
                Subscribe to Events
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium text-dark-900">Network Management</h3>
            <div className="space-y-2">
              <button className="btn-secondary w-full">
                <Wifi className="w-4 h-4 mr-2" />
                Test Connections
              </button>
              <button className="btn-secondary w-full">
                Refresh Network Config
              </button>
              <button className="btn-secondary w-full">
                Export Network Profile
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Recent Activity Log */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
        className="card-dark"
      >
        <h2 className="text-xl font-semibold text-dark-900 mb-6">Recent SDK Activity</h2>
        
        <div className="space-y-3">
          {[
            { time: '14:32:15', action: 'Chaincode invocation', status: 'success', details: 'ibn.CreateAsset executed successfully' },
            { time: '14:31:42', action: 'Query transaction', status: 'success', details: 'Retrieved transaction 0x7a8b9c2d...' },
            { time: '14:30:18', action: 'Channel join', status: 'success', details: 'peer0.partner1.ibn.ictu joined ibnchannel' },
            { time: '14:29:55', action: 'Certificate renewal', status: 'info', details: 'CA certificate updated for IbnMSP' },
            { time: '14:28:33', action: 'Block commitment', status: 'success', details: 'Block #15432 committed to ledger' }
          ].map((activity, index) => (
            <div key={index} className="bg-dark-300 rounded-lg p-4 border border-dark-400 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className={`w-2 h-2 rounded-full ${
                  activity.status === 'success' ? 'bg-green-400' : 
                  activity.status === 'info' ? 'bg-blue-400' : 'bg-red-400'
                } animate-pulse`}></div>
                <div>
                  <p className="text-sm font-medium text-dark-900">{activity.action}</p>
                  <p className="text-xs text-dark-600">{activity.details}</p>
                </div>
              </div>
              <span className="text-xs text-dark-600">{activity.time}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
