'use client'

import { useState } from 'react'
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
  Lock
} from 'lucide-react'
import ChannelCreateModal from './ChannelCreateModal'
import { channelAPI } from '../services/api'
import { showSuccess, showError } from '../utils/toast'

const channels = [
  {
    id: 1,
    name: 'ibnchannel',
    description: 'Main channel for IBN (Integrated Business Network) operations',
    organizations: ['IbnMSP', 'Partner1MSP', 'Partner2MSP'],
    peers: 6,
    chaincodes: 3,
    status: 'Active',
    blockHeight: 15432,
    transactions: 2847,
    createdAt: '2024-01-15',
    lastBlock: '2 minutes ago'
  },
  {
    id: 2,
    name: 'asset-transfer-channel',
    description: 'Channel for digital asset transfer and management',
    organizations: ['IbnMSP', 'Partner1MSP'],
    peers: 4,
    chaincodes: 2,
    status: 'Active',
    blockHeight: 8765,
    transactions: 1523,
    createdAt: '2024-01-12',
    lastBlock: '5 minutes ago'
  },
  {
    id: 3,
    name: 'voting-channel',
    description: 'Secure voting channel with privacy features',
    organizations: ['Partner1MSP', 'Partner2MSP'],
    peers: 3,
    chaincodes: 1,
    status: 'Maintenance',
    blockHeight: 3421,
    transactions: 756,
    createdAt: '2024-01-10',
    lastBlock: '1 hour ago'
  },
  {
    id: 4,
    name: 'healthcare-channel',
    description: 'Private channel for healthcare data management',
    organizations: ['IbnMSP', 'Partner2MSP'],
    peers: 5,
    chaincodes: 4,
    status: 'Active',
    blockHeight: 12098,
    transactions: 3456,
    createdAt: '2024-01-08',
    lastBlock: '30 seconds ago'
  }
]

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
  const [channelsList, setChannelsList] = useState(channels)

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
          <p className="text-dark-700">Manage blockchain channels and network configuration</p>
        </div>
        <motion.button
          onClick={() => setIsCreateModalOpen(true)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="btn-primary mt-4 sm:mt-0"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create New Channel
        </motion.button>
      </motion.div>

      {/* Network Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Total Channels</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">{channels.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-blue-400">
              <Network className="w-6 h-6" />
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
              <p className="text-dark-600 text-sm">Active Channels</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {channels.filter(c => c.status === 'Active').length}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-green-400">
              <Shield className="w-6 h-6" />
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
              <p className="text-dark-600 text-sm">Total Peers</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {channels.reduce((sum, c) => sum + c.peers, 0)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-gold-400">
              <Users className="w-6 h-6" />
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
              <p className="text-dark-600 text-sm">Total Transactions</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {channels.reduce((sum, c) => sum + c.transactions, 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-purple-400">
              <Activity className="w-6 h-6" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="card-dark"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-600 w-4 h-4" />
              <input
                type="text"
                placeholder="Search channels..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-dark pl-10 w-full sm:w-64"
              />
            </div>
            
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="input-dark w-full sm:w-auto"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Inactive">Inactive</option>
              <option value="Error">Error</option>
            </select>
          </div>

          <div className="flex items-center space-x-2 text-sm text-dark-700">
            <Network className="w-4 h-4" />
            <span>{filteredChannels.length} channels found</span>
          </div>
        </div>
      </motion.div>

      {/* Channels List */}
      <div className="space-y-4">
        {filteredChannels.map((channel, index) => (
          <motion.div
            key={channel.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 + index * 0.1 }}
            className="card-dark hover:border-gold-500 transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center space-x-4 mb-2">
                  <h3 className="text-xl font-semibold text-dark-900">{channel.name}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[channel.status]}`}>
                    {channel.status}
                  </span>
                  <div className="flex items-center space-x-1 text-xs text-dark-600">
                    <Lock className="w-3 h-3" />
                    <span>Private</span>
                  </div>
                </div>
                <p className="text-dark-700 mb-4">{channel.description}</p>

                {/* Channel Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="bg-dark-300 rounded-lg p-3 text-center">
                    <p className="text-lg font-semibold text-dark-900">{channel.blockHeight.toLocaleString()}</p>
                    <p className="text-xs text-dark-600">Block Height</p>
                  </div>
                  <div className="bg-dark-300 rounded-lg p-3 text-center">
                    <p className="text-lg font-semibold text-dark-900">{channel.transactions.toLocaleString()}</p>
                    <p className="text-xs text-dark-600">Transactions</p>
                  </div>
                  <div className="bg-dark-300 rounded-lg p-3 text-center">
                    <p className="text-lg font-semibold text-dark-900">{channel.peers}</p>
                    <p className="text-xs text-dark-600">Peers</p>
                  </div>
                  <div className="bg-dark-300 rounded-lg p-3 text-center">
                    <p className="text-lg font-semibold text-dark-900">{channel.chaincodes}</p>
                    <p className="text-xs text-dark-600">Chaincodes</p>
                  </div>
                </div>

                {/* Organizations */}
                <div className="mb-4">
                  <p className="text-sm text-dark-600 mb-2">Organizations:</p>
                  <div className="flex flex-wrap gap-2">
                    {channel.organizations.map((org, idx) => (
                      <span key={idx} className="px-3 py-1 bg-dark-300 rounded-full text-xs font-medium text-gold-400 border border-gold-500">
                        {org}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Channel Info */}
                <div className="flex flex-wrap items-center gap-4 text-sm text-dark-600">
                  <span>Created: {channel.createdAt}</span>
                  <span>Last Block: {channel.lastBlock}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2 ml-4">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 text-dark-600 hover:text-blue-400 hover:bg-dark-400 rounded-lg transition-colors"
                  title="View Details"
                >
                  <Eye className="w-4 h-4" />
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 text-dark-600 hover:text-green-400 hover:bg-dark-400 rounded-lg transition-colors"
                  title="Start/Stop Channel"
                >
                  {channel.status === 'Active' ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 text-dark-600 hover:text-gold-400 hover:bg-dark-400 rounded-lg transition-colors"
                  title="Edit Channel"
                >
                  <Edit3 className="w-4 h-4" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 text-dark-600 hover:text-gold-400 hover:bg-dark-400 rounded-lg transition-colors"
                  title="Channel Settings"
                >
                  <Settings className="w-4 h-4" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 text-dark-600 hover:text-red-400 hover:bg-dark-400 rounded-lg transition-colors"
                  title="Delete Channel"
                >
                  <Trash2 className="w-4 h-4" />
                </motion.button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="pt-4 border-t border-dark-400 flex flex-wrap gap-2">
              <button className="btn-secondary text-sm">
                View Blocks
              </button>
              <button className="btn-secondary text-sm">
                Monitor Peers
              </button>
              <button className="btn-secondary text-sm">
                Channel Config
              </button>
              <button className="btn-secondary text-sm">
                Add Organization
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Channel Create Modal */}
      <ChannelCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onChannelCreated={handleChannelCreated}
      />
    </div>
  )
}
