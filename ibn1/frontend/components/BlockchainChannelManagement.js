'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Plus, 
  Search, 
  Network, 
  Users, 
  Settings, 
  Activity,
  Shield,
  Edit3,
  Trash2,
  Play,
  Pause,
  Eye,
  Lock,
  RefreshCw
} from 'lucide-react'
import ChannelCreateModal from './ChannelCreateModal'
import { channelAPI, apiClient } from '../services/api'
import { showSuccess, showError } from '../utils/toast'

const statusColors = {
  'Active': 'text-green-400 bg-green-400/10',
  'Maintenance': 'text-yellow-400 bg-yellow-400/10',
  'Inactive': 'text-gray-400 bg-gray-400/10',
  'Error': 'text-red-400 bg-red-400/10'
}

export default function BlockchainChannelManagement() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('All')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [channelsList, setChannelsList] = useState([])
  const [loading, setLoading] = useState(true)
  const [networkStatus, setNetworkStatus] = useState(null)

  // Fetch channels from backend (DB + Fabric enrichment) and augment with ledger hashes
  const fetchChannels = async () => {
    try {
      setLoading(true)
      // Optional: network overview from simple status
      try {
        const status = await apiClient.get('/fabric/network/status')
        setNetworkStatus(status)
      } catch (e) {
        setNetworkStatus(null)
      }

      const result = await channelAPI.getChannels({ page: 1, limit: 1000 })
      const base = (result?.channels || []).map((ch) => ({
        id: ch.id,
        name: ch.name,
        description: `Fabric channel: ${ch.name}`,
        organizations: ch.organizations || [],
        peers: ch.peer_count || (Array.isArray(ch.peers) ? ch.peers.length : 0),
        orderers: typeof ch.orderer_count === 'number' ? ch.orderer_count : 1,
        chaincodes: ch.chaincodes || 0,
        status: ch.status || 'Active',
        blockHeight: ch.block_height || 0,
        transactions: ch.total_transactions || 0,
        channelId: ch.channel_id || ch.name,
        creationBlock: typeof ch.creation_block === 'number' ? ch.creation_block : 0,
        // placeholders for ledger hashes
        currentBlockHash: null,
        previousBlockHash: null,
        createdAt: ch.created_at || '—',
        lastBlock: '—'
      }))

      // Fetch ledger summary for each channel in parallel (best-effort)
      const augmented = await Promise.all(base.map(async (ch) => {
        try {
          // Try to get real blockchain data first
          const ledger = await apiClient.get(`/fabric/channels/${ch.name}/ledger`)
          if (ledger?.data) {
            const d = ledger.data
            return {
              ...ch,
              blockHeight: d.height || ch.blockHeight,
              organizations: d.organizations || ch.organizations,
              peers: d.peers || ch.peers,
              orderers: d.orderers || ch.orderers,
              chaincodes: d.chaincode_count || ch.chaincodes,
              chaincodeList: d.chaincodes || [],
              currentBlockHash: d.current_block_hash || ch.currentBlockHash,
              previousBlockHash: d.previous_block_hash || ch.previousBlockHash,
              lastBlock: d.current_block_hash ? `#${(d.height || 0).toLocaleString()}` : ch.lastBlock,
              transactions: d.transactions || ch.transactions,
              status: d.status || ch.status
            }
          }
        } catch (e) {
          console.warn(`Could not get real ledger data for ${ch.name}:`, e)
        }
        return ch
      }))

      if (augmented.length === 0) {
        try {
          const status = networkStatus || await apiClient.get('/fabric/network/status')
          const channelsFromFabric = (status?.channels || ['ibnchannel']).map((channelName, index) => ({
            id: `fabric-${index}`,
            name: channelName,
            description: `Fabric channel: ${channelName}`,
            organizations: ['IbnMSP', 'Partner1MSP', 'Partner2MSP'],
            peers: (status?.peers || []).filter(p => p.status === 'active').length || 0,
            orderers: 1,
            chaincodes: 0,
            status: status?.status === 'running' ? 'Active' : 'Inactive',
            blockHeight: status?.block_height || 0,
            transactions: 0,
            channelId: channelName,
            creationBlock: 0,
            currentBlockHash: null,
            previousBlockHash: null,
            createdAt: '—',
            lastBlock: '—'
          }))
          setChannelsList(channelsFromFabric)
        } catch (_) {
          setChannelsList([])
        }
      } else {
        setChannelsList(augmented)
      }
    } catch (error) {
      console.error('Failed to fetch channels:', error)
      showError('Failed to load channels')
      setChannelsList([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchChannels()
  }, [])

  const filteredChannels = channelsList.filter(channel => {
    const matchesSearch = channel.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         channel.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = selectedStatus === 'All' || channel.status === selectedStatus
    return matchesSearch && matchesStatus
  })

  const handleChannelCreated = (newChannel) => {
    setChannelsList(prev => [newChannel, ...prev])
    showSuccess(`Channel "${newChannel.name}" created successfully!`)
  }

  const handleRefresh = () => {
    fetchChannels()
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
          <h1 className="text-3xl font-bold gradient-text mb-2">Blockchain Channels</h1>
          <p className="text-dark-700">
            {loading ? 'Loading channels from Fabric network...' : 
             `Manage blockchain channels and network configuration (${channelsList.length} channels)`}
          </p>
        </div>
        <div className="flex gap-3">
          <motion.button
            onClick={handleRefresh}
            disabled={loading}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-4 py-2 bg-dark-200 hover:bg-dark-300 text-dark-600 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </motion.button>
          <motion.button
            onClick={() => setIsCreateModalOpen(true)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="btn-primary mt-4 sm:mt-0"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create New Channel
          </motion.button>
        </div>
      </motion.div>

      {/* Network Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-200 p-6 rounded-xl border border-dark-300"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Total Channels</p>
              <p className="text-2xl font-bold text-white">{channelsList.length}</p>
            </div>
            <Network className="w-8 h-8 text-blue-400" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-200 p-6 rounded-xl border border-dark-300"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Active Channels</p>
              <p className="text-2xl font-bold text-white">
                {channelsList.filter(c => c.status === 'Active').length}
              </p>
            </div>
            <Activity className="w-8 h-8 text-green-400" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-200 p-6 rounded-xl border border-dark-300"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Total Peers</p>
              <p className="text-2xl font-bold text-white">
                {networkStatus?.peers?.length || 0}
              </p>
            </div>
            <Users className="w-8 h-8 text-purple-400" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-dark-200 p-6 rounded-xl border border-dark-300"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Block Height</p>
              <p className="text-2xl font-bold text-white">
                {networkStatus?.block_height || 0}
              </p>
            </div>
            <Shield className="w-8 h-8 text-yellow-400" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-dark-200 p-6 rounded-xl border border-dark-300"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Fabric Channels</p>
              <p className="text-2xl font-bold text-white">
                {channelsList.filter(c => c.deployment_mode === 'fabric').length}
              </p>
              <p className="text-xs text-green-400">
                On blockchain
              </p>
            </div>
            <div className="flex flex-col items-center">
              <Shield className="w-6 h-6 text-green-400" />
              <span className="text-xs text-dark-500 mt-1">
                {channelsList.filter(c => c.deployment_mode === 'database').length} DB
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Channels List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-400" />
            <span className="text-dark-600">Loading channels from Fabric network...</span>
          </div>
        </div>
      ) : filteredChannels.length === 0 ? (
        <div className="text-center py-12">
          <Network className="w-16 h-16 text-dark-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-dark-600 mb-2">No Channels Found</h3>
          <p className="text-dark-500 mb-6">
            {searchTerm || selectedStatus !== 'All' 
              ? 'No channels match your current filters.' 
              : 'No channels are currently available in the Fabric network.'}
          </p>
          {(!searchTerm && selectedStatus === 'All') && (
            <motion.button
              onClick={() => setIsCreateModalOpen(true)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create First Channel
            </motion.button>
          )}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6"
        >
          {filteredChannels.map((channel, index) => (
            <motion.div
              key={channel.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * index }}
              className="bg-dark-200 p-6 rounded-xl border border-dark-300 hover:border-dark-400 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-1">{channel.name}</h3>
                  <p className="text-dark-600 text-sm mb-3">{channel.description}</p>
                  <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusColors[channel.status]}`}>
                    {channel.status}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="p-2 hover:bg-dark-300 rounded-lg transition-colors">
                    <Eye className="w-4 h-4 text-dark-600" />
                  </button>
                  <button className="p-2 hover:bg-dark-300 rounded-lg transition-colors">
                    <Settings className="w-4 h-4 text-dark-600" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-dark-600">Channel ID:</span>
                  <span className="text-white truncate max-w-[60%] text-right">{channel.channelId}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-dark-600">Creation Block:</span>
                  <span className="text-white">{channel.creationBlock}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-dark-600">Organizations:</span>
                  <span className="text-white">{channel.organizations?.length || 0}</span>
                </div>
                {channel.organizations && channel.organizations.length > 0 && (
                  <div className="text-sm">
                    <span className="text-dark-600">Organization Details:</span>
                    <div className="mt-1 space-y-1">
                      {channel.organizations.map((org, idx) => (
                        <div key={idx} className="text-xs text-dark-500">
                          {org}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-dark-600">Peers:</span>
                  <span className="text-white">{channel.peers}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-dark-600">Orderers:</span>
                  <span className="text-white">{channel.orderers ?? 1}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-dark-600">Chaincodes:</span>
                  <span className="text-white">{channel.chaincodes}</span>
                </div>
                {channel.chaincodeList && channel.chaincodeList.length > 0 && (
                  <div className="text-sm">
                    <span className="text-dark-600">Chaincode Details:</span>
                    <div className="mt-1 space-y-1">
                      {channel.chaincodeList.map((cc, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs">
                          <span className="text-dark-500">{cc.name}</span>
                          <span className="text-blue-400">v{cc.version}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-dark-600">Block Height:</span>
                  <span className="text-white">{channel.blockHeight.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-dark-600">Transactions:</span>
                  <span className="text-white">{channel.transactions.toLocaleString()}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-dark-300">
                <div className="grid grid-cols-1 gap-1 text-xs text-dark-500">
                  <div className="flex items-center justify-between">
                    <span>Created: {channel.createdAt}</span>
                    <span>Last Block: {channel.lastBlock}</span>
                  </div>
                  {channel.currentBlockHash && (
                    <div className="flex items-center justify-between">
                      <span>Current Hash:</span>
                      <span className="truncate max-w-[60%] text-right">{channel.currentBlockHash}</span>
                    </div>
                  )}
                  {channel.previousBlockHash && (
                    <div className="flex items-center justify-between">
                      <span>Prev Hash:</span>
                      <span className="truncate max-w-[60%] text-right">{channel.previousBlockHash}</span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Create Channel Modal */}
      <ChannelCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onChannelCreated={handleChannelCreated}
      />
    </div>
  )
}

