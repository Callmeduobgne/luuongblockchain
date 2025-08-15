'use client'

import { useState, useEffect } from 'react'
import { apiClient } from '../services/api'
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
  Eye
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

  useEffect(() => {
    fetchNetworkOverview()
  }, [])

  const fetchNetworkOverview = async () => {
    try {
      const data = await apiClient.get('/network/status')
      setNetworkStatus(data.status || data)
    } catch (error) {
      console.error('Failed to fetch network overview:', error.message)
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-dark"
    >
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
