'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Plus,
  Search,
  Filter,
  MoreVertical,
  Edit3,
  Trash2,
  Shield,
  UserCheck,
  Clock,
  Loader2
} from 'lucide-react'
import { userAPI } from '../services/api'
import { useToast } from '../hooks/useToast'
import UserCreateModal from './UserCreateModal'
import { useWebSocket } from '../contexts/WebSocketContext'

// Moved users data to state - will be loaded from API

const roleColors = {
  Admin: 'text-red-400 bg-red-400/10',
  Leader: 'text-blue-400 bg-blue-400/10',
  Developer: 'text-green-400 bg-green-400/10'
}

const statusColors = {
  Active: 'text-green-400 bg-green-400/10',
  Inactive: 'text-gray-400 bg-gray-400/10'
}

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedRole, setSelectedRole] = useState('All')
  const [selectedStatus, setSelectedStatus] = useState('All')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState({})
  const { sendActivity } = useWebSocket()
  const { showError, showApiSuccess, showApiError } = useToast()

  // Load users on component mount
  useEffect(() => {
    loadUsers()
  }, [])

  // Listen for real-time user updates
  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleUserListChanged = (event) => {
      const { type, user } = event.detail

      switch (type) {
        case 'created':
          setUsers(prev => [user, ...prev])
          break
        case 'updated':
          setUsers(prev => prev.map(u => u.id === user.id ? user : u))
          break
        case 'deleted':
          setUsers(prev => prev.filter(u => u.id !== user.id))
          break
      }
    }

    window.addEventListener('userListChanged', handleUserListChanged)
    return () => window.removeEventListener('userListChanged', handleUserListChanged)
  }, [])

  const loadUsers = async () => {
    try {
      setLoading(true)
      const userData = await userAPI.getUsers()

      // Handle different response structures
      if (Array.isArray(userData)) {
        // Mock API returns array directly
        setUsers(userData)
      } else if (userData && Array.isArray(userData.users)) {
        // Real API returns object with users array
        setUsers(userData.users)
      } else {
        // Fallback to empty array
        console.warn('Unexpected user data structure:', userData)
        setUsers([])
      }

      // Send activity
      sendActivity('users_viewed', {
        message: 'viewed user management page',
        count: userData.length
      })
    } catch (error) {
      showError('Failed to load users')
      console.error('Error loading users:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteUser = async (userId) => {
    if (!confirm('Are you sure you want to delete this user?')) return

    const user = users.find(u => u.id === userId)

    try {
      setActionLoading(prev => ({ ...prev, [userId]: true }))

      // Use promise toast for better UX
      await showPromiseToast(
        userAPI.deleteUser(userId),
        {
          loading: `Deleting ${user?.name || 'user'}...`,
          success: `${user?.name || 'User'} deleted successfully!`,
          error: `Failed to delete ${user?.name || 'user'}`
        }
      )

      // Send activity
      sendActivity('user_deleted', {
        message: `deleted user ${user?.name || 'Unknown'}`,
        userId: userId
      })

      await loadUsers() // Reload users
    } catch (error) {
      await showApiError('delete', error, user?.name || 'user')
      console.error('Error deleting user:', error)
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: false }))
    }
  }

  const handleUserCreated = async (newUser) => {
    await loadUsers() // Reload users list
  }

  const getAvatarInitials = (name) => {
    if (!name) return 'U'
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  const filteredUsers = (Array.isArray(users) ? users : []).filter(user => {
    const matchesSearch = user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.role?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = selectedRole === 'All' || user.role === selectedRole
    const matchesStatus = selectedStatus === 'All' || user.status === selectedStatus
    return matchesSearch && matchesRole && matchesStatus
  })

  const clearFilters = () => {
    setSearchTerm('')
    setSelectedRole('All')
    setSelectedStatus('All')
  }

  const hasActiveFilters = searchTerm || selectedRole !== 'All' || selectedStatus !== 'All'

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold gradient-text mb-2">User Management</h1>
          <p className="text-dark-700">Manage blockchain network users and permissions</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsCreateModalOpen(true)}
          className="btn-primary mt-4 sm:mt-0"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add New User
        </motion.button>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card-dark"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-600 w-4 h-4" />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-dark pl-10 w-full sm:w-64"
              />
            </div>
            
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="input-dark w-full sm:w-auto"
            >
              <option value="All">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Leader">Leader</option>
              <option value="Developer">Developer</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="input-dark w-full sm:w-auto"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>

            {hasActiveFilters && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={clearFilters}
                className="px-3 py-2 text-sm text-dark-600 hover:text-gold-400 border border-dark-400 hover:border-gold-400 rounded-lg transition-colors"
              >
                Clear Filters
              </motion.button>
            )}
          </div>

          <div className="flex items-center space-x-2 text-sm text-dark-700">
            <UserCheck className="w-4 h-4" />
            <span>{filteredUsers.length} users found</span>
          </div>
        </div>
      </motion.div>

      {/* Users Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card-dark overflow-hidden"
      >
        {loading ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-400">
                  <th className="text-left py-4 px-6 text-dark-700 font-medium">User</th>
                  <th className="text-left py-4 px-6 text-dark-700 font-medium">Role</th>
                  <th className="text-left py-4 px-6 text-dark-700 font-medium">Status</th>
                  <th className="text-left py-4 px-6 text-dark-700 font-medium">Last Login</th>
                  <th className="text-right py-4 px-6 text-dark-700 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {/* Skeleton rows */}
                {Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="border-b border-dark-400/50 animate-pulse">
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-dark-400 rounded-full"></div>
                        <div>
                          <div className="h-4 bg-dark-400 rounded w-32 mb-2"></div>
                          <div className="h-3 bg-dark-400 rounded w-48"></div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-6 bg-dark-400 rounded-full w-20"></div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-6 bg-dark-400 rounded-full w-16"></div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 bg-dark-400 rounded w-24"></div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-end space-x-2">
                        <div className="w-8 h-8 bg-dark-400 rounded-lg"></div>
                        <div className="w-8 h-8 bg-dark-400 rounded-lg"></div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-400">
                  <th className="text-left py-4 px-6 text-dark-700 font-medium">User</th>
                  <th className="text-left py-4 px-6 text-dark-700 font-medium">Role</th>
                  <th className="text-left py-4 px-6 text-dark-700 font-medium">Status</th>
                  <th className="text-left py-4 px-6 text-dark-700 font-medium">Last Login</th>
                  <th className="text-left py-4 px-6 text-dark-700 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center">
                    <div className="flex flex-col items-center space-y-4">
                      <div className="w-16 h-16 bg-dark-400 rounded-full flex items-center justify-center">
                        <UserCheck className="w-8 h-8 text-dark-600" />
                      </div>
                      <div>
                        <h3 className="text-lg font-medium text-dark-900 mb-2">
                          {(Array.isArray(users) ? users : []).length === 0 ? 'No users found' : 'No matching users'}
                        </h3>
                        <p className="text-dark-600 mb-4">
                          {(Array.isArray(users) ? users : []).length === 0
                            ? 'Get started by adding your first user to the blockchain network.'
                            : 'Try adjusting your search criteria or filters.'
                          }
                        </p>
                        {(Array.isArray(users) ? users : []).length === 0 ? (
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setIsCreateModalOpen(true)}
                            className="btn-primary"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add First User
                          </motion.button>
                        ) : (
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={clearFilters}
                            className="btn-secondary"
                          >
                            Clear Filters
                          </motion.button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user, index) => (
                  <motion.tr
                    key={user.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                    className="border-b border-dark-400 hover:bg-dark-300 transition-colors"
                  >
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-gold rounded-full flex items-center justify-center text-dark-100 font-semibold">
                        {user.avatar || getAvatarInitials(user.name)}
                      </div>
                      <div>
                        <p className="font-medium text-dark-900">{user.name}</p>
                        <p className="text-sm text-dark-600">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${roleColors[user.role]}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[user.status]}`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-1 text-sm text-dark-700">
                      <Clock className="w-3 h-3" />
                      <span>{user.lastLogin}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-2">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-2 text-dark-600 hover:text-gold-400 hover:bg-dark-400 rounded-lg transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleDeleteUser(user.id)}
                        disabled={actionLoading[user.id]}
                        className="p-2 text-dark-600 hover:text-red-400 hover:bg-dark-400 rounded-lg transition-colors disabled:opacity-50"
                      >
                        {actionLoading[user.id] ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-2 text-dark-600 hover:text-gold-400 hover:bg-dark-400 rounded-lg transition-colors"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </td>
                  </motion.tr>
                ))
              )}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Total Users</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">{(Array.isArray(users) ? users : []).length}</p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-blue-400">
              <UserCheck className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Active Users</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {(Array.isArray(users) ? users : []).filter(u => u.status === 'Active').length}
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
          transition={{ delay: 0.6 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Admins</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {(Array.isArray(users) ? users : []).filter(u => u.role === 'Admin').length}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-gold-400">
              <Shield className="w-6 h-6" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* User Create Modal */}
      <UserCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onUserCreated={handleUserCreated}
      />
    </div>
  )
}
