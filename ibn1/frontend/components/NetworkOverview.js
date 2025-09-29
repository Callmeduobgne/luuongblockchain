'use client'

import { useState, useEffect } from 'react'
import { apiClient, fabricAPI, showToast } from '../services/api'
import { Skeleton } from './Skeleton'
import { motion } from 'framer-motion'
import { 
  Network, 
  Server, 
  Database, 
  CheckCircle, 
  AlertTriangle,
  XCircle,
  Activity,
  Eye,
  RefreshCw
} from 'lucide-react'
import Link from 'next/link'

export default function NetworkOverview() {
  const [networkStatus, setNetworkStatus] = useState({
    orderer: { status: 'unknown' },
    peers: [],
    channels: [],
    fabricSDK: { status: 'unknown' }
  })

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [testing, setTesting] = useState(false)
  const [configuring, setConfiguring] = useState(false)

  useEffect(() => {
    fetchNetworkOverview()
  }, [])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchNetworkOverview()
    setRefreshing(false)
  }

  const handleTestConnection = async () => {
    try {
      setTesting(true)
      const res = await fabricAPI.testConnection()
      if (res?.success) {
        showToast(res.message || 'Fabric connection healthy', 'success')
      } else {
        showToast(res?.message || 'Fabric connection failed', 'error')
      }
    } catch (e) {
      showToast(e.message || 'Fabric connection failed', 'error')
    } finally {
      setTesting(false)
    }
  }

  const handleRefreshConfig = async () => {
    try {
      setConfiguring(true)
      const res = await fabricAPI.refreshNetworkConfig()
      if (res?.success) {
        showToast(res.message || 'Fabric config refreshed', 'success')
      } else {
        showToast(res?.message || 'Refresh failed', 'error')
      }
      await fetchNetworkOverview()
    } catch (e) {
      showToast(e.message || 'Refresh failed', 'error')
    } finally {
      setConfiguring(false)
    }
  }

  const fetchNetworkOverview = async () => {
    try {
      setLoading(true)
      // Force fresh data by adding timestamp to bypass cache
      const timestamp = Date.now()
      const healthData = await apiClient.get(`/fabric/health?_t=${timestamp}`)
      const statusData = await apiClient.get(`/fabric/network/status?_t=${timestamp}`).catch(() => ({}))
      
      console.log('Network health data:', healthData) // Debug log
      
      // Transform health data to match expected format
      const transformedStatus = {
        network_name: "ibn-network",
        status: healthData.overall_status === 'healthy' ? 'active' : 'inactive',
        orderer: {
          status: healthData.network?.running ? 'connected' : 'disconnected',
          endpoint: 'orderer.ictu.edu.vn:7050'
        },
        peers: [
          {
            id: 'peer0.ibn',
            status: healthData.network?.running ? 'connected' : 'disconnected',
            endpoint: 'peer0.ibn.ictu.edu.vn:7051',
            organization: 'IbnMSP'
          }
        ],
        // Prefer real channels list from status endpoint, fallback to chaincodes list
        channels: Array.isArray(statusData.channels) && statusData.channels.length > 0
          ? statusData.channels
          : (healthData.chaincodes?.list || []),
        block_height: 0,
        fabric_sdk: {
          status: (healthData.sdk?.client_initialized || healthData.network?.running) ? 'connected' : 'disconnected',
          version: '2.2.0'
        },
        crypto_materials: healthData.crypto_materials
      }
      
      console.log('Transformed status:', transformedStatus) // Debug log
      setNetworkStatus(transformedStatus)
    } catch (error) {
      console.error('Failed to fetch network overview:', error.message)
      // Fallback to mock data
      const mockData = await apiClient.get('/network/status').catch(() => ({}))
      setNetworkStatus(mockData.status || mockData)
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'connected':
      case 'active':
        return <CheckCircle className="w-4 h-4 text-green-400" />
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />
      case 'error':
      case 'disconnected':
        return <XCircle className="w-4 h-4 text-red-400" />
      default:
        return <AlertTriangle className="w-4 h-4 text-gray-400" />
    }
  }

  const connectedPeers = networkStatus.peers?.filter(p => p.status === 'connected').length || 0
  const totalPeers = networkStatus.peers?.length || 0
  const activeChannels = networkStatus.channels?.length || 0

  // Add action buttons
  const refreshButton = (
    <button
      onClick={handleRefresh}
      disabled={refreshing}
      className="flex items-center space-x-2 px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm transition-colors"
    >
      <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
      <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
    </button>
  )

  const testButton = (
    <button
      onClick={handleTestConnection}
      disabled={testing}
      className="flex items-center space-x-2 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-sm transition-colors"
    >
      <Activity className={`w-4 h-4 ${testing ? 'animate-spin' : ''}`} />
      <span>{testing ? 'Testing...' : 'Test Connection'}</span>
    </button>
  )

  const refreshConfigButton = (
    <button
      onClick={handleRefreshConfig}
      disabled={configuring}
      className="flex items-center space-x-2 px-3 py-1 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg text-sm transition-colors"
    >
      <RefreshCw className={`w-4 h-4 ${configuring ? 'animate-spin' : ''}`} />
      <span>{configuring ? 'Refreshing Config...' : 'Refresh Config'}</span>
    </button>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-dark"
    >
      {/* Header with refresh button */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">Network Overview</h2>
        <div className="flex items-center space-x-3">
          {testButton}
          {refreshConfigButton}
          {refreshButton}
          <Link
            href="/admin/network-monitoring"
            className="flex items-center space-x-2 text-blue-400 hover:text-blue-300 transition-colors"
          >
            <Eye className="w-4 h-4" />
            <span>View Details</span>
          </Link>
        </div>
      </div>
      {loading && (
        <div className="space-y-4 w-full">
          <Skeleton className="h-5 w-48" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-dark-300 rounded-lg p-4 border border-dark-400 space-y-4">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            ))}
          </div>
        </div>
      )}
  {!loading && (
  <>
  <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold gradient-text">Network Overview</h3>
        <Link 
          href="/admin/network"
          className="btn-secondary text-sm flex items-center space-x-2"
        >
          <Eye className="w-4 h-4" />
          <span>Detailed View</span>
        </Link>
  </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Orderer Status */}
        <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Server className="w-5 h-5 text-purple-400" />
              <span className="font-medium text-white">Orderer</span>
            </div>
            {getStatusIcon(networkStatus.orderer?.status)}
          </div>
          <div className="text-sm text-dark-600">
            <div className="flex justify-between">
              <span>Block Height:</span>
              <span className="text-white">{networkStatus.orderer?.blockHeight?.toLocaleString() || '0'}</span>
            </div>
            <div className="flex justify-between mt-1">
              <span>Status:</span>
              <span className="text-white">{networkStatus.orderer?.status || 'Unknown'}</span>
            </div>
          </div>
        </div>

        {/* Peers Status */}
        <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Network className="w-5 h-5 text-green-400" />
              <span className="font-medium text-white">Peers</span>
            </div>
            <div className="text-lg font-bold text-green-400">
              {connectedPeers}/{totalPeers}
            </div>
          </div>
          <div className="text-sm text-dark-600">
            <div className="flex justify-between">
              <span>Connected:</span>
              <span className="text-green-400">{connectedPeers}</span>
            </div>
            <div className="flex justify-between mt-1">
              <span>Organizations:</span>
              <span className="text-white">
                {new Set(networkStatus.peers?.map(p => p.organization)).size || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Channels Status */}
        <div className="bg-dark-300 rounded-lg p-4 border border-dark-400">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Database className="w-5 h-5 text-blue-400" />
              <span className="font-medium text-white">Channels</span>
            </div>
            <div className="text-lg font-bold text-blue-400">
              {activeChannels}
            </div>
          </div>
          <div className="text-sm text-dark-600">
            <div className="flex justify-between">
              <span>Active:</span>
              <span className="text-green-400">{activeChannels}</span>
            </div>
            <div className="flex justify-between mt-1">
              <span>Total Transactions:</span>
              <span className="text-white">
                {networkStatus.channels?.reduce((sum, c) => sum + (c.transaction_count || 0), 0).toLocaleString() || '0'}
              </span>
            </div>
          </div>
        </div>
      </div>

  {/* Network Health Summary */}
  <div className="mt-4 p-3 bg-dark-300 border border-dark-400 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-medium text-white">Network Health</span>
          </div>
          <div className="flex items-center space-x-4 text-xs">
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <span className="text-dark-600">Orderer: {networkStatus.orderer?.status || 'Unknown'}</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <span className="text-dark-600">Peers: {connectedPeers}/{totalPeers}</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
              <span className="text-dark-600">SDK: {networkStatus.fabric_sdk?.status || 'Unknown'}</span>
            </div>
          </div>
        </div>
  </div>
  </>
  )}
    </motion.div>
  )
}
